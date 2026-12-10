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
    /** 0-based line of the template's first character in the source file. */
    startLine: number;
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

function hasAttribute(element: Element, ...names: string[]): boolean {
    const targets = names.map((name) => name.toLowerCase());

    return element.attrs.some((attr) => {
        const raw = attr.name.toLowerCase();
        const simple = getSimpleAttributeName(attr.name).toLowerCase();

        return targets.includes(raw) || targets.includes(simple);
    });
}

function hasClickListener(element: Element): boolean {
    return element.attrs.some((attr) => attr.name.toLowerCase() === '(click)');
}

function hasManualKeydownListener(element: Element): boolean {
    return element.attrs.some((attr) => {
        const name = attr.name.toLowerCase();

        return name === '(keydown)' || name.startsWith('(keydown.') || name === '(keyup)' || name.startsWith('(keyup.');
    });
}

function isNavigationAnchor(element: Element): boolean {
    if (element.name.toLowerCase() !== 'a') return false;

    if (hasAttribute(element, 'routerLink')) return true;

    const href = element.attrs.find((attr) => {
        const simple = getSimpleAttributeName(attr.name).toLowerCase();

        return simple === 'href' || simple === 'attr.href';
    });

    if (!href) return false;

    // A bound href is navigation: the static value is not known here.
    if (isBinding(href.name)) return true;

    return !isPlaceholderHref(href.value);
}

function elementLine(element: Element, startLine: number): number {
    const span = (element as { sourceSpan?: { start?: { line?: number } } }).sourceSpan;

    return startLine + (span?.start?.line ?? 0) + 1;
}

class LegacyHostCollector implements Visitor {
    readonly findings: Finding[] = [];

    constructor(private readonly startLine: number) {}

    visitElement(element: Element): void {
        const tagName = element.name.toLowerCase();
        const isNativeButton = tagName === 'button';
        const isLabel = tagName === 'label';
        const hasClick = hasClickListener(element);
        const hasManualKeydown = hasManualKeydownListener(element);
        const isInteractive = hasClick || hasManualKeydown;
        const line = elementLine(element, this.startLine);

        if (hasAttribute(element, 'kbqTagRemove')) {
            if (!isNativeButton) {
                this.findings.push({ kind: 'tag-remove', tagName, hasManualKeydown, line });
            } else if (hasAttribute(element, 'kbq-icon')) {
                this.findings.push({ kind: 'tag-remove-icon-host', tagName, hasManualKeydown, line });
            }
        } else if (hasAttribute(element, 'kbq-icon-button')) {
            if (!isNativeButton && !isNavigationAnchor(element) && isInteractive) {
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

    visitExpansion(): void {}

    visitExpansionCase(): void {}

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
                `(do not put kbq-icon on the <button> host itself). See the 21.3.0 migration guide (${GUIDE_URL}).`
            );
        case 'tag-remove-icon-host':
            return (
                `<button kbq-icon kbqTagRemove>: kbq-icon sets aria-hidden="true" on its host, hiding the button from assistive technology. ` +
                `Move kbq-icon to a nested <i kbq-icon="kbq-xmark-s_16"></i> inside <button type="button" kbqTagRemove>. ` +
                `See the 21.3.0 migration guide (${GUIDE_URL}).`
            );
    }
}

async function analyzeTemplate(template: string, startLine = 0): Promise<Finding[]> {
    const parsed = await parseTemplate(template);

    if (!parsed.tree) return [];

    const collector = new LegacyHostCollector(startLine);

    visitAll(collector, parsed.tree.rootNodes);

    return collector.findings;
}

/**
 * Unescaped text of inline `@Component({ template })` literals.
 *
 * Slicing the source keeps `\"` escapes, and the HTML parser then drops the template.
 * A template literal with a `${…}` substitution is skipped — its text is not a template on its own.
 */
function collectInlineTemplates(sourceFile: ts.SourceFile): Array<{ template: string; startLine: number }> {
    const templates: Array<{ template: string; startLine: number }> = [];

    forEachClass(sourceFile, (node) => {
        const decorator = ts
            .getDecorators(node)
            ?.find(
                (dec) =>
                    ts.isCallExpression(dec.expression) &&
                    ts.isIdentifier(dec.expression.expression) &&
                    dec.expression.expression.text === 'Component'
            );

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
                const textStart = prop.initializer.getStart(sourceFile) + 1;

                templates.push({
                    template: prop.initializer.text,
                    startLine: sourceFile.getLineAndCharacterOfPosition(textStart).line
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
                    templatesToAnalyze.push({ filePath, template: content, startLine: 0 });
                }

                return;
            }

            if (!filePath.endsWith('.ts') || filePath.endsWith('.d.ts')) return;

            const content = entry.content.toString();

            if (!mentionsLegacyHost(content)) return;

            const sourceFile = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true);

            for (const { template, startLine } of collectInlineTemplates(sourceFile)) {
                templatesToAnalyze.push({ filePath, template, startLine });
            }
        });

        let reported = 0;

        for (const { filePath, template, startLine } of templatesToAnalyze) {
            const findings = await analyzeTemplate(template, startLine);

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
