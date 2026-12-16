import type { Rule } from '@angular-devkit/schematics';
import ts from 'typescript';
import type { Element } from '../../utils/ast';
import { logMessage } from '../../utils/messages';
import { resolveTargetDir } from '../../utils/package-config';
import { visitProjectFiles } from '../../utils/project-files';
import { parseTemplate } from '../../utils/typescript';
import type { Schema } from './schema';

const MESSAGE =
    'Markdown now defaults to normal. To keep the previous body text size, set size="big" on kbq-markdown ' +
    'or add kbq-markdown_size_big to prepared HTML. In prepared HTML, add kbq-markdown_use-visited to highlight visited links.';

function hasDefaultArticle(nodes: Element[]): boolean {
    return nodes.some((node) => {
        const attrs = node.attrs ?? [];
        const hasSize = attrs.some(({ name }) => name === 'size' || name === '[size]');
        const classes = attrs.find(({ name }) => name === 'class')?.value.split(/\s+/) ?? [];
        const dynamic = attrs.some(
            ({ name, value }) =>
                name === '[class.kbq-markdown]' ||
                ((name === '[ngClass]' || name === '[class]') && /\bkbq-markdown\b/.test(value))
        );
        const prepared =
            node.name !== 'kbq-markdown' &&
            classes.includes('kbq-markdown') &&
            !classes.some((name) => name === 'kbq-markdown_size_big' || name === 'kbq-markdown_size_normal');

        return (
            (node.name === 'kbq-markdown' && !hasSize) || prepared || dynamic || hasDefaultArticle(node.children ?? [])
        );
    });
}

/** Reports the new article size without opting consumers out of it. Never writes to the tree. */
export default function markdownSizeDefault(options: Schema): Rule {
    return async (tree, context) => {
        const root = await resolveTargetDir(options.project, tree);
        const files: { path: string; content: string }[] = [];

        visitProjectFiles(root, (path, entry) => {
            if (/\.(?:ts|html|scss|css)$/.test(path) && /\bkbq-markdown\b/.test(entry.content.toString())) {
                files.push({ path, content: entry.content.toString() });
            }
        });

        for (const { path, content } of files) {
            if (/\.(?:scss|css)$/.test(path)) {
                logMessage(context.logger, [
                    `[markdown-size-default] ${path}`,
                    `  Review article typography overrides. ${MESSAGE}`
                ]);
                continue;
            }

            const templates: string[] = [];

            if (path.endsWith('.ts')) {
                const source = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true);
                const visit = (node: ts.Node): void => {
                    if (ts.isStringLiteralLike(node) && node.text.includes('<') && /\bkbq-markdown\b/.test(node.text)) {
                        templates.push(node.text);
                    }

                    ts.forEachChild(node, visit);
                };

                visit(source);
            } else {
                templates.push(content);
            }

            let needsReview = templates.length === 0;

            for (const template of templates) {
                const parsed = await parseTemplate(template);

                needsReview ||= !parsed.tree || hasDefaultArticle(parsed.tree.rootNodes as Element[]);
            }

            if (needsReview) {
                logMessage(context.logger, [`[markdown-size-default] ${path}`, `  ${MESSAGE}`]);
            }
        }
    };
}
