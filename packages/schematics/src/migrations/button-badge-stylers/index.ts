import type { Rule } from '@angular-devkit/schematics';
import ts from 'typescript';
import { logMessage } from '../../utils/messages';
import { setupOptions } from '../../utils/package-config';
import { visitProjectFiles } from '../../utils/project-files';
import type { ReplacementMigrationOptions } from '../../utils/replacement-driver';
import { type Binding, collectBindings, resolveBinding } from '../../utils/signal-members-migration';

/** Removes one list item with its separator, preserving the remaining source verbatim. */
function removalRange(items: readonly ts.Node[], item: ts.Node): [number, number] {
    const index = items.indexOf(item);
    const previous = items[index - 1];
    const next = items[index + 1];

    return previous ? [previous.end, item.end] : [item.getStart(), next?.getStart() ?? item.end];
}

function isImportedValue(node: ts.Node, bindings: Binding[], from: string, ...names: string[]): boolean {
    if (!ts.isIdentifier(node)) return false;

    const binding = resolveBinding(bindings, node.text, node.getStart());

    if (!binding || !ts.isImportSpecifier(binding) || binding.isTypeOnly) return false;

    const clause = binding.parent.parent;
    const module = clause.parent.moduleSpecifier;

    return (
        !clause.isTypeOnly &&
        ts.isStringLiteral(module) &&
        module.text === from &&
        names.includes((binding.propertyName ?? binding.name).text)
    );
}

function canPreserveExports(
    metadata: ts.ObjectLiteralExpression,
    imports: ts.ArrayLiteralExpression,
    bindings: Binding[]
): boolean {
    return metadata.properties.every((property) => {
        // A spread or a computed key may supply the module's exports.
        if (ts.isSpreadAssignment(property) || ts.isComputedPropertyName(property.name)) return false;
        if (property.name.text !== 'exports') return true;
        if (!ts.isPropertyAssignment(property) || !ts.isArrayLiteralExpression(property.initializer)) return false;

        return property.initializer.elements.every((item) => {
            if (!ts.isIdentifier(item)) return false;

            const declaration = resolveBinding(bindings, item.text, item.getStart());

            // An imported list can itself export the styler. It is safe if the list stays in imports too.
            return (
                (declaration && ts.isClassDeclaration(declaration)) ||
                imports.elements.some((imported) => ts.isIdentifier(imported) && imported.text === item.text)
            );
        });
    });
}

function isImportsArray(node: ts.Node, bindings: Binding[]): node is ts.ArrayLiteralExpression {
    if (!ts.isArrayLiteralExpression(node)) return false;

    const property = node.parent;

    if (!ts.isPropertyAssignment(property) || (!ts.isIdentifier(property.name) && !ts.isStringLiteral(property.name)))
        return false;
    if (property.name.text !== 'imports') return false;

    const call = property.parent.parent;

    if (!ts.isCallExpression(call) || call.arguments[0] !== property.parent) return false;

    if (ts.isDecorator(call.parent)) {
        if (isImportedValue(call.expression, bindings, '@angular/core', 'NgModule')) {
            return canPreserveExports(property.parent, node, bindings);
        }

        return isImportedValue(call.expression, bindings, '@angular/core', 'Component');
    }

    return (
        ts.isPropertyAccessExpression(call.expression) &&
        call.expression.name.text === 'configureTestingModule' &&
        isImportedValue(call.expression.expression, bindings, '@angular/core/testing', 'TestBed')
    );
}

function usesInheritedStyler(content: string, file: string): boolean {
    if (!content.includes('styler')) return false;

    const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);

    function visit(node: ts.Node): boolean {
        if (
            ts.isPropertyAccessExpression(node) &&
            node.name.text === 'styler' &&
            node.expression.kind === ts.SyntaxKind.ThisKeyword
        ) {
            const owner = ts.findAncestor(node, ts.isClassLike);

            return !!owner?.heritageClauses?.some((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword);
        }

        return !!ts.forEachChild(node, (child) => visit(child) || undefined);
    }

    return visit(source);
}

function referencesStyler(source: ts.SourceFile, bindings: Binding[], styler: string): boolean {
    function visit(node: ts.Node): boolean {
        if (ts.isExportSpecifier(node) && (node.propertyName ?? node.name).text === styler) return true;

        let namespace: ts.Node | undefined;

        if (ts.isPropertyAccessExpression(node) && node.name.text === styler) {
            namespace = node.expression;
        } else if (ts.isQualifiedName(node) && node.right.text === styler) {
            namespace = node.left;
        } else if (
            ts.isElementAccessExpression(node) &&
            ts.isStringLiteral(node.argumentExpression) &&
            node.argumentExpression.text === styler
        ) {
            namespace = node.expression;
        }

        if (namespace && ts.isIdentifier(namespace)) {
            const binding = resolveBinding(bindings, namespace.text, namespace.getStart());

            if (binding && ts.isNamespaceImport(binding)) return true;
        }

        return !!ts.forEachChild(node, (child) => visit(child) || undefined);
    }

    return visit(source);
}

function migrate(content: string, file: string, entryPoint: string, component: string) {
    const styler = component + 'CssStyler';
    const moduleName = '@koobiq/components/' + entryPoint;

    if (!content.includes(styler)) return { content, manual: false };

    const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
    const localBindings = collectBindings(source);
    const imports = localBindings
        .map(({ declaration }) => declaration)
        .filter(ts.isImportSpecifier)
        .filter((specifier) => (specifier.propertyName ?? specifier.name).text === styler);

    // Re-exports, namespace uses and multiple local names need individual review.
    const [specifier] = imports;

    if (!specifier) return { content, manual: referencesStyler(source, localBindings, styler) };
    if (imports.length !== 1) return { content, manual: true };

    const module = specifier.parent.parent.parent.moduleSpecifier;

    if (!ts.isStringLiteral(module) || module.text !== moduleName) {
        return { content, via: module.getText(source) };
    }

    const localName = specifier.name.text;
    const ranges: [number, number][] = [];
    let manual = false;

    function visit(node: ts.Node): void {
        if (manual || node === specifier) return;

        if (ts.isIdentifier(node) && (node.text === localName || node.text === styler)) {
            const array = node.parent;

            if (
                node.text === localName &&
                isImportsArray(array, localBindings) &&
                array.elements.some((item) => isImportedValue(item, localBindings, moduleName, component)) &&
                array.elements.filter((item) => ts.isIdentifier(item) && item.text === localName).length === 1
            ) {
                ranges.push(removalRange(array.elements, node));
            } else {
                manual = true;
            }
        }

        ts.forEachChild(node, visit);
    }

    visit(source);
    if (manual) return { content, manual };

    const bindings = specifier.parent;
    const declaration = bindings.parent.parent;

    if (bindings.elements.length > 1) {
        ranges.push(removalRange(bindings.elements, specifier));
    } else if (bindings.parent.name) {
        ranges.push([bindings.parent.name.end, bindings.end]);
    } else {
        const start = declaration.getStart();
        const lineStart = content.lastIndexOf('\n', start - 1) + 1;
        const lineBreak = /^[ \t]*\r?\n/.exec(content.slice(declaration.end));
        const wholeLine = lineBreak && /^[ \t]*$/.test(content.slice(lineStart, start));

        ranges.push(wholeLine ? [lineStart, declaration.end + lineBreak[0].length] : [start, declaration.end]);
    }

    // A separator can carry a comment about the neighbouring import. Leave that edit to its author.
    if (ranges.some(([start, end]) => /\/[*/]/.test(content.slice(start, end)))) return { content, manual: true };

    for (const [start, end] of ranges.sort(([a], [b]) => b - a)) {
        content = content.slice(0, start) + content.slice(end);
    }

    return { content, manual };
}

export default function (options: ReplacementMigrationOptions): Rule {
    return async (tree, context) => {
        const project = await setupOptions(options.project, tree);
        const fix = options.fix ?? true;

        visitProjectFiles(project?.root ? tree.getDir(project.root) : tree.root, (file, entry) => {
            if (!file.endsWith('.ts')) return;

            const original = entry.content.toString();
            let content = original;
            const report = (message: string) =>
                logMessage(context.logger, [`[button-badge-stylers] ${file}: ${message}`]);

            if (usesInheritedStyler(original, file)) {
                report(
                    'If this.styler is inherited from KbqButton, it is deprecated and will be removed in 22.0.0. Use super.projectContentChanged() to refresh icon classes.'
                );
            }

            for (const [entryPoint, component] of [
                ['button', 'KbqButton'],
                ['badge', 'KbqBadge']
            ] as const) {
                const result = migrate(content, file, entryPoint, component);

                content = result.content;

                if (result.via || result.manual) {
                    const reason = result.via
                        ? `imported from ${result.via}. Check whether it re-exports the Koobiq directive`
                        : 'before 22.0.0';
                    const subclassHint =
                        component === 'KbqButton'
                            ? ' For a button rendered by a KbqButton subclass, keep the subclass and remove only the styler from imports.'
                            : '';

                    report(
                        `review ${component}CssStyler ${reason}. Import ${component} for templates that render it.${subclassHint} Keep the styler in NgModule imports when it is re-exported, including through a shared list.`
                    );
                }
            }

            if (content === original) return;

            if (fix) tree.overwrite(file, content);
            else logMessage(context.logger, [`[button-badge-stylers] would update ${file}`]);
        });
    };
}
