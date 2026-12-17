import type { ParseTreeResult } from '@angular/compiler';
import type { Rule } from '@angular-devkit/schematics';
import ts from 'typescript';
import { logMessage } from '../../utils/messages';
import { resolveTargetDir } from '../../utils/package-config';
import { visitProjectFiles } from '../../utils/project-files';
import { parseTemplate } from '../../utils/typescript';
import type { Schema } from './schema';

const MESSAGE =
    'Markdown now defaults to normal. To keep the previous body text size, set size="big" on kbq-markdown ' +
    'or add kbq-markdown_size_big to prepared HTML. In prepared HTML, add kbq-markdown_use-visited to highlight visited links.';

const MARKDOWN_REFERENCE = /\bkbq-markdown(?=\b|_)/;
const CLASS_BINDINGS = new Set(['[class]', '[attr.class]', '[className]', '[ngClass]', 'ngClass']);

function hasDefaultArticle(nodes: ParseTreeResult['rootNodes']): boolean {
    return nodes.some((node) => {
        if ('cases' in node) {
            return node.cases.some(({ expression }) => hasDefaultArticle(expression));
        }

        if ('children' in node && hasDefaultArticle(node.children)) return true;
        if (!('attrs' in node && 'name' in node)) return false;

        const { attrs } = node;
        const hasSize = attrs.some(({ name }) => name === 'size' || name === '[size]');
        const classes = attrs.find(({ name }) => name === 'class')?.value.split(/\s+/) ?? [];
        const dynamic = attrs.some(
            ({ name, value }) =>
                name === '[class.kbq-markdown]' || (CLASS_BINDINGS.has(name) && /\bkbq-markdown\b/.test(value))
        );
        const prepared =
            node.name !== 'kbq-markdown' &&
            classes.includes('kbq-markdown') &&
            !classes.some((name) => name === 'kbq-markdown_size_big' || name === 'kbq-markdown_size_normal');

        return (node.name === 'kbq-markdown' && !hasSize) || prepared || dynamic;
    });
}

function getMarkdownReferences(path: string, content: string): string[] {
    const references: string[] = [];
    const source = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true);

    function visit(node: ts.Node): void {
        let text: string | undefined;

        if (ts.isStringLiteralLike(node)) {
            text = node.text;
        } else if (ts.isTemplateExpression(node)) {
            // Keep tags and attributes intact across substitutions without evaluating consumer code.
            text = node.head.text + node.templateSpans.map(({ literal }) => 'EXPRESSION' + literal.text).join('');
        }

        if (text && MARKDOWN_REFERENCE.test(text)) references.push(text);
        ts.forEachChild(node, visit);
    }

    visit(source);

    return references;
}

async function needsReview(path: string, content: string): Promise<boolean> {
    const isTypeScript = path.endsWith('.ts');
    const references = isTypeScript ? getMarkdownReferences(path, content) : [content];

    for (const reference of references) {
        // A host class or a programmatic reference needs review independently of any inline template.
        if (isTypeScript && !reference.includes('<')) return true;

        const parsed = await parseTemplate(reference);

        if (!parsed.tree || hasDefaultArticle(parsed.tree.rootNodes as ParseTreeResult['rootNodes'])) return true;
    }

    return references.length === 0;
}

/** Reports the new article size without opting consumers out of it. Never writes to the tree. */
export default function markdownSizeDefault(options: Schema): Rule {
    return async (tree, context) => {
        const root = await resolveTargetDir(options.project, tree);
        const files: { path: string; content: string }[] = [];

        visitProjectFiles(root, (path, entry) => {
            if (!/\.(?:ts|html|scss|css)$/.test(path)) return;

            const content = entry.content.toString();

            if (MARKDOWN_REFERENCE.test(content)) files.push({ path, content });
        });

        for (const { path, content } of files) {
            if (/\.(?:scss|css)$/.test(path)) {
                logMessage(context.logger, [
                    `[markdown-size-default] ${path}`,
                    `  Review article typography overrides. ${MESSAGE}`
                ]);
                continue;
            }

            if (await needsReview(path, content)) {
                logMessage(context.logger, [`[markdown-size-default] ${path}`, `  ${MESSAGE}`]);
            }
        }
    };
}
