import type { Path } from '@angular-devkit/core';
import type { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import ts from 'typescript';
import { type Element, getSimpleAttributeName, visitAll, type Visitor } from '../../utils/ast';
import { logMessage } from '../../utils/messages';
import { setupOptions } from '../../utils/package-config';
import { visitProjectFiles } from '../../utils/project-files';
import { forEachClass, parseTemplate } from '../../utils/typescript';

const LABEL = '[native-interactive-hosts]';
const GUIDE_URL = 'https://koobiq.io/en/guides/migration';

export interface NativeInteractiveHostsOptions {
    project?: string;
}

interface Finding {
    kind: 'icon-button' | 'link' | 'tag-remove' | 'tag-remove-icon-host';
    tagName: string;
    hasManualKeydown: boolean;
    /** 1-based line in the source file. */
    line: number;
}

interface TemplateToAnalyze {
    filePath: string;
    template: string;
    /** Maps a cooked-template line and offset to a 1-based line in the source file. */
    locate: (cookedLine: number, cookedOffset: number) => number;
}

function mentionsLegacyHost(content: string): boolean {
    const lower = content.toLowerCase();

    return (
        lower.includes('kbq-icon-button') ||
        lower.includes('kbqlink') ||
        lower.includes('kbq-link') ||
        lower.includes('kbqtagremove')
    );
}

const NON_NAVIGATION_PROTOCOLS = new Set(['javascript:', 'data:', 'vbscript:']);

/**
 * `href=""`, `href="#"` and script-scheme URLs (`javascript:`, `data:`, `vbscript:`) are not navigation.
 * The scheme comes from the URL parser so a prefix check cannot miss another script scheme.
 */
function isPlaceholderHref(value: string): boolean {
    const href = value.trim();

    if (href === '' || href === '#') return true;

    try {
        return NON_NAVIGATION_PROTOCOLS.has(new URL(href, 'https://koobiq.io').protocol);
    } catch {
        return false;
    }
}

function isBinding(name: string): boolean {
    const normalized = name.toLowerCase();

    return normalized.startsWith('[') || normalized.startsWith('bind-');
}

/** Attribute name without `[]`, a `bind-` prefix, or letter case. `bind-attr.href` becomes `attr.href`. */
function canonicalAttrName(name: string): string {
    let simple = getSimpleAttributeName(name).toLowerCase();

    if (simple.startsWith('bind-')) simple = simple.slice('bind-'.length);

    return simple;
}

/** `(click)` and `on-click` are the same listener. `on-keydown.enter` becomes `(keydown.enter)`. */
function normalizedEventName(name: string): string | null {
    const lower = name.toLowerCase();

    if (lower.startsWith('(') && lower.endsWith(')')) return lower;

    if (lower.startsWith('on-')) return `(${lower.slice('on-'.length)})`;

    return null;
}

function hasAttribute(element: Element, ...names: string[]): boolean {
    const targets = names.map((name) => canonicalAttrName(name));

    return element.attrs.some((attr) => targets.includes(canonicalAttrName(attr.name)));
}

function hasClickListener(element: Element): boolean {
    return element.attrs.some((attr) => normalizedEventName(attr.name) === '(click)');
}

function hasManualKeydownListener(element: Element): boolean {
    return element.attrs.some((attr) => {
        const name = normalizedEventName(attr.name);

        return (
            !!name &&
            (name === '(keydown)' || name.startsWith('(keydown.') || name === '(keyup)' || name.startsWith('(keyup.'))
        );
    });
}

const ACTIVATED_INPUT_TYPES = new Set(['submit', 'reset', 'button', 'image']);

/** `<input type="submit|reset|button|image">` already submits, resets, or clicks. A plain text input does not. */
function isNativeActivatedInput(element: Element): boolean {
    if (element.name.toLowerCase() !== 'input') return false;

    const typeAttr = element.attrs.find((attr) => canonicalAttrName(attr.name) === 'type' && !isBinding(attr.name));

    return !!typeAttr && ACTIVATED_INPUT_TYPES.has(typeAttr.value.trim().toLowerCase());
}

function isNavigationAnchor(element: Element): boolean {
    if (element.name.toLowerCase() !== 'a') return false;

    if (hasAttribute(element, 'routerLink')) return true;

    const href = element.attrs.find((attr) => {
        const simple = canonicalAttrName(attr.name);

        return simple === 'href' || simple === 'attr.href';
    });

    if (!href) return false;

    // A bound href is navigation: the static value is not known here.
    if (isBinding(href.name)) return true;

    return !isPlaceholderHref(href.value);
}

function elementLine(element: Element, locate: TemplateToAnalyze['locate']): number {
    const span = (element as { sourceSpan?: { start?: { line?: number; offset?: number } } }).sourceSpan;

    return locate(span?.start?.line ?? 0, span?.start?.offset ?? 0);
}

class LegacyHostCollector implements Visitor {
    readonly findings: Finding[] = [];

    constructor(private readonly locate: TemplateToAnalyze['locate']) {}

    visitElement(element: Element): void {
        // `ngNonBindable` disables binding on the element and everything inside it. Angular never
        // creates the directive there, so the markup is static text and must not be reported.
        if (hasAttribute(element, 'ngNonBindable')) return;

        const tagName = element.name.toLowerCase();
        const isNativeButton = tagName === 'button';
        const isLabel = tagName === 'label';
        const hasClick = hasClickListener(element);
        const hasManualKeydown = hasManualKeydownListener(element);
        const isInteractive = hasClick || hasManualKeydown;
        const line = elementLine(element, this.locate);

        if (hasAttribute(element, 'kbqTagRemove')) {
            if (!isNativeButton) {
                this.findings.push({ kind: 'tag-remove', tagName, hasManualKeydown, line });
            } else if (hasAttribute(element, 'kbq-icon')) {
                this.findings.push({ kind: 'tag-remove-icon-host', tagName, hasManualKeydown, line });
            }
        } else if (hasAttribute(element, 'kbq-icon-button')) {
            if (!isNativeButton && !isNativeActivatedInput(element) && !isNavigationAnchor(element) && isInteractive) {
                this.findings.push({ kind: 'icon-button', tagName, hasManualKeydown, line });
            }
        }

        if (hasAttribute(element, 'kbqLink', 'kbq-link')) {
            if (!isNativeButton && !isLabel && !isNavigationAnchor(element) && isInteractive) {
                this.findings.push({ kind: 'link', tagName, hasManualKeydown, line });
            }
        }

        visitAll(this, element.children);
    }

    visitBlock(block: { children?: unknown[] }): void {
        if (block.children) {
            visitAll(this, block.children);
        }
    }

    visitAttribute(): void {}

    visitText(): void {}

    visitComment(): void {}

    visitExpansion(expansion: { cases?: unknown[] }): void {
        if (expansion.cases) visitAll(this, expansion.cases);
    }

    visitExpansionCase(expansionCase: { expression?: unknown[] }): void {
        if (expansionCase.expression) visitAll(this, expansionCase.expression);
    }

    visitBlockParameter(): void {}

    visitLetDeclaration(): void {}
}

function formatFinding(finding: Finding): string {
    const manualKeyNote = finding.hasManualKeydown
        ? ' Remove manual Enter/Space handlers that only duplicate (click), keeping any independent container shortcuts.'
        : '';

    switch (finding.kind) {
        case 'icon-button':
            return (
                `Interactive <${finding.tagName} kbq-icon-button>: migrate to <button type="button" kbq-icon-button="..." aria-label="...">.` +
                `${manualKeyNote} See the 21.3.0 migration guide (${GUIDE_URL}).`
            );
        case 'link':
            return (
                `Interactive <${finding.tagName}> with kbqLink/kbq-link: migrate actions to <button kbqLink type="button" (click)="..."> (drop pseudo) ` +
                `or navigation to <a kbqLink href="...">.${manualKeyNote} See the 21.3.0 migration guide (${GUIDE_URL}).`
            );
        case 'tag-remove':
            return (
                `Legacy <${finding.tagName} kbqTagRemove>: migrate to <button type="button" kbqTagRemove><i kbq-icon="kbq-xmark-s_16"></i></button> ` +
                `(do not put kbq-icon on the <button> host itself).${manualKeyNote} See the 21.3.0 migration guide (${GUIDE_URL}).`
            );
        case 'tag-remove-icon-host':
            return (
                `<button kbq-icon kbqTagRemove>: kbq-icon sets aria-hidden="true" on its host, hiding the button from assistive technology. ` +
                `Move kbq-icon to a nested <i kbq-icon="kbq-xmark-s_16"></i> inside <button type="button" kbqTagRemove>.` +
                `${manualKeyNote} See the 21.3.0 migration guide (${GUIDE_URL}).`
            );
    }
}

async function analyzeTemplate(template: string, locate: TemplateToAnalyze['locate']): Promise<Finding[]> {
    const parsed = await parseTemplate(template);

    if (!parsed.tree) return [];

    const collector = new LegacyHostCollector(locate);

    visitAll(collector, parsed.tree.rootNodes);

    return collector.findings;
}

/** Local names of `Component` imported from `@angular/core`, including `NgComponent` and `ng.Component`. */
function componentDecoratorNames(sourceFile: ts.SourceFile): Set<string> {
    const names = new Set<string>();

    for (const statement of sourceFile.statements) {
        if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
        if (statement.moduleSpecifier.text !== '@angular/core') continue;

        const bindings = statement.importClause?.namedBindings;

        if (!bindings) continue;

        if (ts.isNamespaceImport(bindings)) {
            names.add(`${bindings.name.text}.Component`);
            continue;
        }

        for (const element of bindings.elements) {
            const imported = element.propertyName?.text ?? element.name.text;

            if (imported === 'Component') names.add(element.name.text);
        }
    }

    return names;
}

function isComponentDecorator(decorator: ts.Decorator, names: ReadonlySet<string>): boolean {
    if (!ts.isCallExpression(decorator.expression)) return false;

    const expression = decorator.expression.expression;

    if (ts.isIdentifier(expression)) return names.has(expression.text);

    return (
        ts.isPropertyAccessExpression(expression) &&
        ts.isIdentifier(expression.expression) &&
        expression.name.text === 'Component' &&
        names.has(`${expression.expression.text}.Component`)
    );
}

/**
 * One cooked string escape at `index` of the raw literal interior.
 * A line continuation (`\` before a real newline) produces no cooked character.
 */
function readStringEscape(raw: string, index: number): { cooked: string; next: number; continuation: boolean } | null {
    const next = raw[index + 1];

    if (raw[index] !== '\\' || next === undefined) return null;

    if (next === '\n') return { cooked: '', next: index + 2, continuation: true };

    if (next === '\r') {
        return { cooked: '', next: raw[index + 2] === '\n' ? index + 3 : index + 2, continuation: true };
    }

    const simple: Record<string, string> = {
        n: '\n',
        r: '\r',
        t: '\t',
        b: '\b',
        f: '\f',
        v: '\v',
        '0': '\0',
        '\\': '\\',
        "'": "'",
        '"': '"',
        '`': '`'
    };

    const simpleCooked = Object.prototype.hasOwnProperty.call(simple, next) ? simple[next] : undefined;

    if (simpleCooked !== undefined) {
        return { cooked: simpleCooked, next: index + 2, continuation: false };
    }

    if (next === 'u' && raw[index + 2] === '{') {
        const end = raw.indexOf('}', index + 3);

        if (end < 0) return null;

        const code = Number.parseInt(raw.slice(index + 3, end), 16);

        if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) return null;

        return { cooked: String.fromCodePoint(code), next: end + 1, continuation: false };
    }

    const hex4 = raw.slice(index + 2, index + 6);

    if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(hex4)) {
        return { cooked: String.fromCharCode(Number.parseInt(hex4, 16)), next: index + 6, continuation: false };
    }

    const hex2 = raw.slice(index + 2, index + 4);

    if (next === 'x' && /^[0-9a-fA-F]{2}$/.test(hex2)) {
        return { cooked: String.fromCharCode(Number.parseInt(hex2, 16)), next: index + 4, continuation: false };
    }

    return null;
}

/**
 * Source-line offset (0-based, within the literal) of every UTF-16 unit of the cooked text.
 *
 * `StringLiteralLike.text` turns `\n` into a real newline, so a parser line counted on the cooked
 * text is not a line of the TypeScript file. Returns null when the raw and cooked texts diverge.
 */
function sourceLinesForCookedText(raw: string, cooked: string): number[] | null {
    const lines: number[] = [];
    let rawIndex = 0;
    let cookedIndex = 0;
    let sourceLine = 0;

    while (cookedIndex < cooked.length) {
        if (rawIndex >= raw.length) return null;

        if (raw[rawIndex] === '\\') {
            const decoded = readStringEscape(raw, rawIndex);

            if (!decoded) return null;

            if (decoded.continuation) {
                sourceLine++;
                rawIndex = decoded.next;
                continue;
            }

            if (!cooked.startsWith(decoded.cooked, cookedIndex)) return null;

            for (let unit = 0; unit < decoded.cooked.length; unit++) lines.push(sourceLine);

            cookedIndex += decoded.cooked.length;
            rawIndex = decoded.next;
            continue;
        }

        if (raw[rawIndex] !== cooked[cookedIndex]) return null;

        lines.push(sourceLine);

        const rawChar = raw[rawIndex];

        rawIndex++;
        cookedIndex++;

        if (rawChar === '\n') {
            sourceLine++;
        } else if (rawChar === '\r') {
            sourceLine++;

            if (raw[rawIndex] === '\n' && cooked[cookedIndex] === '\n') {
                lines.push(sourceLine);
                rawIndex++;
                cookedIndex++;
            }
        }
    }

    return rawIndex === raw.length && lines.length === cooked.length ? lines : null;
}

function locateInlineTemplate(
    sourceFile: ts.SourceFile,
    initializer: ts.StringLiteralLike
): TemplateToAnalyze['locate'] {
    const textStart = initializer.getStart(sourceFile) + 1;
    const baseLine = sourceFile.getLineAndCharacterOfPosition(textStart).line;
    const raw = initializer.getText(sourceFile).slice(1, -1);
    const sourceLines = sourceLinesForCookedText(raw, initializer.text);

    return (cookedLine, cookedOffset) => {
        const sourceOffset = sourceLines?.[cookedOffset] ?? cookedLine;

        return baseLine + sourceOffset + 1;
    };
}

/**
 * Unescaped text of inline `@Component({ template })` literals.
 *
 * Slicing the source keeps `\"` escapes, and the HTML parser then drops the template.
 * A template literal with a `${…}` substitution is skipped — its text is not a template on its own.
 * The decorator is recognized by its import from `@angular/core`, so `@NgComponent` and `@ng.Component` count.
 */
function collectInlineTemplates(sourceFile: ts.SourceFile): TemplateToAnalyze[] {
    const names = componentDecoratorNames(sourceFile);
    const templates: TemplateToAnalyze[] = [];

    if (names.size === 0) return templates;

    forEachClass(sourceFile, (node) => {
        const decorator = ts.getDecorators(node)?.find((item) => isComponentDecorator(item, names));

        if (!decorator || !ts.isCallExpression(decorator.expression)) return;

        const [arg] = decorator.expression.arguments;

        if (!arg || !ts.isObjectLiteralExpression(arg)) return;

        for (const prop of arg.properties) {
            if (
                ts.isPropertyAssignment(prop) &&
                (ts.isIdentifier(prop.name) || ts.isStringLiteralLike(prop.name)) &&
                prop.name.text === 'template' &&
                ts.isStringLiteralLike(prop.initializer) &&
                prop.initializer.text
            ) {
                templates.push({
                    filePath: sourceFile.fileName,
                    template: prop.initializer.text,
                    locate: locateInlineTemplate(sourceFile, prop.initializer)
                });
            }
        }
    });

    return templates;
}

/**
 * Warn-only migration reporting legacy non-native interactive hosts for `kbq-icon-button`,
 * `kbqLink`/`kbq-link`, and `kbqTagRemove` so consumers can migrate to native `<button type="button">`
 * (for actions) or `<a href>` (for navigation) without auto-rewriting tags.
 */
export default function nativeInteractiveHosts(options: NativeInteractiveHostsOptions = {}): Rule {
    return async (tree: Tree, context: SchematicContext) => {
        const projectDefinition = await setupOptions(options.project, tree);
        const root = projectDefinition?.root ?? '';
        const rootDir = root ? tree.getDir(root as Path) : tree.root;

        const templatesToAnalyze: TemplateToAnalyze[] = [];

        visitProjectFiles(rootDir, (filePath, entry) => {
            if (filePath.endsWith('.html')) {
                const content = entry.content.toString();

                if (mentionsLegacyHost(content)) {
                    templatesToAnalyze.push({
                        filePath,
                        template: content,
                        locate: (cookedLine) => cookedLine + 1
                    });
                }

                return;
            }

            if (!filePath.endsWith('.ts') || filePath.endsWith('.d.ts')) return;

            const content = entry.content.toString();

            if (!mentionsLegacyHost(content)) return;

            const sourceFile = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true);

            for (const template of collectInlineTemplates(sourceFile)) {
                templatesToAnalyze.push({ ...template, filePath });
            }
        });

        let reported = 0;

        for (const { filePath, template, locate } of templatesToAnalyze) {
            const findings = await analyzeTemplate(template, locate);

            for (const finding of findings) {
                reported++;
                logMessage(context.logger, [`${LABEL} ${filePath}:${finding.line}`, `  ${formatFinding(finding)}`]);
            }
        }

        if (reported > 0) {
            logMessage(context.logger, [
                `${LABEL} reported ${reported} legacy interactive host(s) under "${root || '<workspace root>'}".`,
                '  Nothing was rewritten automatically: migrating the host element may affect template refs, CSS selectors, or custom handlers.',
                `  See the 21.3.0 migration guide (${GUIDE_URL}) for before/after examples.`
            ]);
        }
    };
}
