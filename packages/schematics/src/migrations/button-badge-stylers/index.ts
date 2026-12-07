import type { Rule } from '@angular-devkit/schematics';
import ts from 'typescript';
import { logMessage } from '../../utils/messages';
import { setupOptions } from '../../utils/package-config';
import { visitProjectFiles } from '../../utils/project-files';
import type { ReplacementMigrationOptions } from '../../utils/replacement-driver';
import {
    type Binding,
    collectAllReceivers,
    collectBindings,
    resolveBinding,
    resolveReceiver
} from '../../utils/signal-members-migration';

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

function isMetadataArray(node: ts.Node, bindings: Binding[]): node is ts.ArrayLiteralExpression {
    if (!ts.isArrayLiteralExpression(node)) return false;

    const property = node.parent;

    if (!ts.isPropertyAssignment(property) || (!ts.isIdentifier(property.name) && !ts.isStringLiteral(property.name)))
        return false;
    if (!['imports', 'exports'].includes(property.name.text)) return false;

    const call = property.parent.parent;

    if (!ts.isCallExpression(call) || call.arguments[0] !== property.parent) return false;

    if (ts.isDecorator(call.parent))
        return isImportedValue(call.expression, bindings, '@angular/core', 'Component', 'NgModule');

    return (
        ts.isPropertyAccessExpression(call.expression) &&
        call.expression.name.text === 'configureTestingModule' &&
        isImportedValue(call.expression.expression, bindings, '@angular/core/testing', 'TestBed')
    );
}

function reportIndirectUses(content: string, file: string, report: (message: string) => void): void {
    const checkSubclass = content.includes('@koobiq/components/button') && content.includes('styler');
    const checkNavbar = content.includes('@koobiq/components/navbar') && content.includes('KbqNavbarRectangleElement');

    if (!checkSubclass && !checkNavbar) return;

    const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
    const bindings = collectBindings(source);
    const rectangles = checkNavbar ? collectAllReceivers(source, ['KbqNavbarRectangleElement']) : [];
    const messages = new Set<string>();

    function visit(node: ts.Node): void {
        if (ts.isPropertyAccessExpression(node)) {
            if (checkSubclass && node.name.text === 'styler' && node.expression.kind === ts.SyntaxKind.ThisKeyword) {
                const owner = ts.findAncestor(node, ts.isClassLike);
                const base = owner?.heritageClauses?.find((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)
                    ?.types[0];

                if (base && isImportedValue(base.expression, bindings, '@koobiq/components/button', 'KbqButton')) {
                    messages.add(
                        'KbqButton.styler was removed. Replace this.styler.updateClassModifierForIcons() with super.projectContentChanged() and review other styler accesses.'
                    );
                }
            }

            if (checkNavbar && node.name.text === 'button') {
                const target = ts.isCallExpression(node.expression) ? node.expression.expression : node.expression;

                if (resolveReceiver(target, node, source, rectangles, bindings)) {
                    messages.add(
                        'KbqNavbarRectangleElement.button() now returns KbqButton. Use getHostElement() for its element and projectContentChanged() to refresh its icon classes.'
                    );
                }
            }
        }

        ts.forEachChild(node, visit);
    }

    visit(source);
    messages.forEach(report);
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

    if (!specifier) return { content, manual: content.includes(moduleName) };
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
                isMetadataArray(array, localBindings) &&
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
        ranges.push([declaration.getStart(), declaration.end]);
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

            reportIndirectUses(original, file, report);

            for (const [entryPoint, component] of [
                ['button', 'KbqButton'],
                ['badge', 'KbqBadge']
            ] as const) {
                const result = migrate(content, file, entryPoint, component);

                content = result.content;

                if (result.via) {
                    report(
                        `review ${component}CssStyler imported from ${result.via}. If it re-exports the Koobiq directive, remove the styler and use ${component}.`
                    );
                } else if (result.manual) {
                    report(
                        `replace ${component}CssStyler manually. Use ${component} for standalone imports, queries and injection.`
                    );
                }
            }

            if (content === original) return;

            if (fix) tree.overwrite(file, content);
            else logMessage(context.logger, [`[button-badge-stylers] would update ${file}`]);
        });
    };
}
