import type { AST, Attribute, Element, ParseSpan } from '@angular/compiler';
import type { Rule } from '@angular-devkit/schematics';
import ts from 'typescript';
import { setupOptions } from '../../utils/package-config';
import { visitProjectFiles } from '../../utils/project-files';
import type { ReplacementMigrationOptions } from '../../utils/replacement-driver';
import { layoutClasses } from './layout-classes';

function prefix(name: string): string {
    return layoutClasses.has(name) ? `kbq-${name}` : name;
}

function classList(value: string): string {
    return value.replace(/\S+/g, prefix);
}

function classBinding(key: string): string {
    return key.replace(/^\[class\.([\w-]+)\]$/, (_, name: string) => `[class.${prefix(name)}]`);
}

interface Edit {
    start: number;
    end: number;
    value: string;
}

function applyEdits(source: string, edits: Edit[]): string {
    for (const { start, end, value } of edits.sort((a, b) => b.start - a.start)) {
        source = source.slice(0, start) + value + source.slice(end);
    }

    return source;
}

function angularDecorators(ast: ts.SourceFile): Set<string> {
    const decorators = new Set<string>();

    for (const statement of ast.statements) {
        if (
            !ts.isImportDeclaration(statement) ||
            !ts.isStringLiteral(statement.moduleSpecifier) ||
            statement.moduleSpecifier.text !== '@angular/core'
        )
            continue;
        const bindings = statement.importClause?.namedBindings;

        if (!bindings) continue;

        if (ts.isNamespaceImport(bindings)) {
            decorators.add(`${bindings.name.text}.Component`);
            decorators.add(`${bindings.name.text}.Directive`);
        } else {
            for (const { name, propertyName } of bindings.elements) {
                if (['Component', 'Directive'].includes((propertyName ?? name).text)) decorators.add(name.text);
            }
        }
    }

    return decorators;
}

// A generic class such as .flex may belong to another stylesheet in the same application.
export function onUpdate(): Rule {
    return (_tree, context) => {
        context.logger.info(
            'Koobiq layout users can run ng g @koobiq/components:layout-class-prefix to prefix static classes. Review custom CSS and dynamic classes before removing their old names.'
        );
    };
}

export default function (options: ReplacementMigrationOptions): Rule {
    return async (tree, context) => {
        const ng = await import('@angular/compiler');
        const project = await setupOptions(options.project, tree);
        const parser = new ng.HtmlParser();
        const expressions = new ng.Parser(new ng.Lexer());

        function boundClassList(expression: string, outerQuote?: string): string {
            const start = new ng.ParseLocation(new ng.ParseSourceFile(expression, ''), 0, 0, 0);
            const span = new ng.ParseSourceSpan(start, start.moveBy(expression.length));
            const parsed = expressions.parseBinding(expression, span, 0);

            if (parsed.errors.length) return expression;
            const changes: Edit[] = [];

            function editQuoted({ start, end }: ParseSpan) {
                const raw = expression.slice(start + 1, end - 1);
                const value = classList(raw);

                if (raw !== value) changes.push({ start: start + 1, end: end - 1, value });
            }

            function visit(node: AST) {
                if (node instanceof ng.ParenthesizedExpression) {
                    visit(node.expression);
                } else if (node instanceof ng.LiteralPrimitive && typeof node.value === 'string') {
                    editQuoted(node.span);
                } else if (node instanceof ng.LiteralArray) {
                    node.expressions.forEach(visit);
                } else if (node instanceof ng.LiteralMap) {
                    for (const key of node.keys) {
                        if (key.kind !== 'property') continue;

                        if (key.quoted) {
                            editQuoted(key.span);
                        } else if (layoutClasses.has(key.key)) {
                            // A prefixed key needs quotes. Keep the original variable in a shorthand property.
                            const quote = outerQuote === "'" ? '"' : "'";
                            const value =
                                quote + prefix(key.key) + quote + (key.isShorthandInitialized ? ': ' + key.key : '');

                            changes.push({ start: key.span.start, end: key.span.end, value });
                        }
                    }
                }
            }

            visit(parsed.ast);

            return applyEdits(expression, changes);
        }

        visitProjectFiles(tree.getDir(project?.root || '/'), (file, entry) => {
            if (!/\.(?:html|ts)$/.test(file)) return;
            const source = entry.content.toString();

            if (!/(?:layout|flex|offset)/.test(source)) return;
            const edits: Edit[] = [];

            function template(value: string): string {
                const parsed = parser.parse(value, file, { preserveLineEndings: true });
                const changes: Edit[] = [];

                function edit(start: number, end: number, replacement: string) {
                    if (value.slice(start, end) !== replacement) changes.push({ start, end, value: replacement });
                }

                class ClassVisitor extends ng.RecursiveVisitor {
                    override visitElement(element: Element) {
                        super.visitElement(element, element.name);
                    }

                    override visitAttribute(attr: Attribute, elementName: string) {
                        const { keySpan, valueSpan } = attr;
                        const name = attr.name.replace(/^bind-(.+)$/, '[$1]');
                        const binding = classBinding(name);

                        if (keySpan && binding !== name) {
                            const key = name === attr.name ? binding : 'bind-' + binding.slice(1, -1);

                            edit(keySpan.start.offset, keySpan.end.offset, key);
                        }

                        if (!valueSpan) return;
                        const start = valueSpan.start.offset;
                        const end = valueSpan.end.offset;
                        const raw = value.slice(start, end);
                        const formFieldClass =
                            ['kbq-form-field', 'kbq-skeleton-form-field'].includes(elementName) &&
                            ['labelClass', 'contentClass'].includes(name);

                        if ((name === 'class' || name === 'ngClass' || formFieldClass) && !raw.includes('{{')) {
                            edit(start, end, classList(raw));
                        } else if (['[ngClass]', '[class]', '[attr.class]'].includes(name)) {
                            edit(start, end, boundClassList(raw, value[start - 1]));
                        }
                    }
                }

                ng.visitAll(new ClassVisitor(), parsed.rootNodes);

                return applyEdits(value, changes);
            }

            if (file.endsWith('.html')) {
                const value = template(source);

                if (value !== source) edits.push({ start: 0, end: source.length, value });
            } else {
                const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
                const decorators = angularDecorators(ast);

                function rewriteLiteral(node: ts.StringLiteralLike, value: string) {
                    if (node.text === value) return;
                    const start = node.getStart(ast);
                    const delimiter = source[start];

                    if (
                        delimiter &&
                        !value.includes(delimiter) &&
                        source.slice(start + 1, node.end - 1) === node.text
                    ) {
                        edits.push({ start: start + 1, end: node.end - 1, value });
                    } else {
                        // Offsets in decoded HTML differ from those in an escaped TypeScript literal.
                        const literal = ts.isNoSubstitutionTemplateLiteral(node)
                            ? ts.factory.createNoSubstitutionTemplateLiteral(value)
                            : ts.factory.createStringLiteral(value, delimiter === "'");

                        ts.setEmitFlags(literal, ts.EmitFlags.NoAsciiEscaping);
                        const encoded = ts.createPrinter().printNode(ts.EmitHint.Expression, literal, ast);

                        edits.push({ start, end: node.end, value: encoded });
                    }
                }

                function visitMetadata(metadata: ts.ObjectLiteralExpression) {
                    for (const prop of metadata.properties) {
                        if (
                            !ts.isPropertyAssignment(prop) ||
                            !(ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name))
                        )
                            continue;
                        const value = prop.initializer;

                        if (prop.name.text === 'template' && ts.isStringLiteralLike(value)) {
                            rewriteLiteral(value, template(value.text));
                        }

                        if (prop.name.text !== 'host' || !ts.isObjectLiteralExpression(value)) continue;

                        for (const entry of value.properties) {
                            if (
                                !ts.isPropertyAssignment(entry) ||
                                !(ts.isIdentifier(entry.name) || ts.isStringLiteral(entry.name))
                            )
                                continue;

                            const { name, initializer } = entry;

                            if (ts.isStringLiteral(name)) rewriteLiteral(name, classBinding(name.text));
                            if (!ts.isStringLiteralLike(initializer)) continue;

                            if (name.text === 'class') {
                                rewriteLiteral(initializer, classList(initializer.text));
                            } else if (name.text === '[class]' || name.text === '[attr.class]') {
                                rewriteLiteral(initializer, boundClassList(initializer.text));
                            }
                        }
                    }
                }

                ast.forEachChild(function visit(node) {
                    node.forEachChild(visit);
                    if (!ts.isClassLike(node)) return;

                    for (const { expression } of ts.getDecorators(node) ?? []) {
                        if (!ts.isCallExpression(expression) || !decorators.has(expression.expression.getText(ast)))
                            continue;
                        const [metadata] = expression.arguments;

                        if (metadata && ts.isObjectLiteralExpression(metadata)) visitMetadata(metadata);
                    }
                });
            }

            if (!edits.length) return;

            if (options.fix === false) {
                context.logger.info(`[layout-class-prefix] Would update ${file}`);

                return;
            }

            tree.overwrite(file, applyEdits(source, edits));
        });
    };
}
