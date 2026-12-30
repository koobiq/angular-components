/**
 * Compiles the MDX pages the unified docs prototype (`apps/docs-next`) shows into static JSON under
 * `dist/docs-next-content`, which the app loads at runtime. The app loads each example component by id.
 * The source files of the examples go to a file of their own next to the
 * page (`<page>.sources.json`): they are most of the weight of a page and are only needed when the code is opened.
 */
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'fs';
import { globSync } from 'glob';
import { dirname, join } from 'path';
import type { DocsApiEntryPoints } from '../../apps/docs/src/app/components/api-page/api-page.types';
import { DOCS_NEXT_COMPONENTS } from '../../apps/docs-next/src/app/data/components';
import { DOCS_NEXT_EXAMPLES } from '../../apps/docs-next/src/app/data/examples';
import { DOCS_NEXT_GUIDE_API, DOCS_NEXT_GUIDE_SOURCES } from '../../apps/docs-next/src/app/data/sections';
import { EXAMPLE_COMPONENTS, type LiveExample } from '../../packages/docs-examples/example-module';
import { type CompiledBlock, compilePage, renderCodeBlockElement } from '../docs-pages/compile-page';
import { buildIconCatalog } from './icons';

const OUTPUT_DIR = join('dist', 'docs-next-content');
const LOCALES = ['ru', 'en'];

type ContentBlock =
    | { kind: 'html'; html: string }
    | { kind: 'code'; language: string; content: string }
    | { kind: 'example'; id: string; title: string; sources: string };

type ExampleFiles = { name: string; content: string }[];

const readExampleFiles = (example: LiveExample): ExampleFiles =>
    [...example.files, ...example.localImportFiles.filter((file) => file === 'l10n.ts')].map((name) => ({
        name,
        content: readFileSync(join('packages', 'docs-examples', example.packagePath, name), 'utf8')
    }));

const escapeHtml = (text: string): string =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const GUIDE_ROUTES: Record<string, string> = {
    'main/installation': 'development/install',
    'main/ai-agents': 'development/agents',
    'main/migration': 'development/migrations',
    'main/typography': 'development/fonts',
    'main/icons': 'development/icons-setup',
    'main/theming': 'development/theming',
    'main/localization': 'development/localization',
    'main/versioning': 'development/versioning',
    'main/schematics': 'development/schematics',
    'components/core': 'development/core',
    'other/date-formatter': 'development/formatter-date',
    'other/number-formatter': 'development/formatter-number',
    'other/filesize-formatter': 'development/formatter-file-size',
    'other/validation': 'patterns/form-validation',
    'other/search-smart': 'patterns/smart-search'
};

const articlePath = (path: string): string => {
    const [section, name, tab] = path.split('/');
    const guide = GUIDE_ROUTES[`${section}/${name}`];

    if (guide) return tab === 'api' || tab === 'examples' ? `${guide}/${tab}` : guide;

    const component = DOCS_NEXT_COMPONENTS.find((item) => item.angular === name);

    return component ? `components/${component.id}/${tab || 'overview'}` : path;
};

const articleLinks = (html: string): string =>
    html.replace(/href="\/(ru|en)\/((?:main|other|components)\/[^"#?]+)/g, (href, locale: string, path: string) => {
        // Markdown downloads are copied from dist/docs-llms at their existing URLs.
        if (path.endsWith('.md')) return href;

        const target = articlePath(path);

        return target === path && !target.startsWith('components/')
            ? `href="https://koobiq.io/${locale}/${path}`
            : `href="/${locale}/angular/${target}`;
    });

/**
 * Code nested in a block of HTML, such as a note, stays in that HTML: the compiled page binds it by index, which the
 * prototype cannot do. It is shown there as plain preformatted text instead, without the highlighting of a code block.
 */
const withPlainCode = (template: string, codeBlocks: { content: string; language: string }[]): string =>
    codeBlocks.reduce(
        (html, { content, language }, index) =>
            html.replace(
                renderCodeBlockElement(index),
                () =>
                    `<pre class="kbq-markdown__pre"><code class="kbq-markdown__code language-${escapeHtml(language)}">${escapeHtml(content)}</code></pre>`
            ),
        template
    );

/**
 * The blocks of a page. The source files of its examples are added to `sources` by example id, and the blocks name the
 * file they will be in by `sourcesKey`, the address of the page without the extension.
 */
const compileBlocks = (path: string, sourcesKey: string, sources: Record<string, ExampleFiles>): ContentBlock[] => {
    let topLevel: CompiledBlock[] = [];
    const { codeBlocks } = compilePage(readFileSync(path, 'utf8'), {
        path,
        examples: EXAMPLE_COMPONENTS,
        url: null,
        output: 'html',
        normalizeHeadingDepth: true,
        layout: (blocks) => {
            topLevel = blocks;

            return '';
        }
    });

    const blocks: ContentBlock[] = [];

    for (const { node, template } of topLevel) {
        if (node.type === 'code') {
            blocks.push({ kind: 'code', content: node.value, language: node.lang ?? 'plaintext' });
        } else if (node.type === 'mdxJsxFlowElement' && node.name === 'Example') {
            const id = String(
                node.attributes.find((attribute) => 'name' in attribute && attribute.name === 'id')?.value
            );
            const example = EXAMPLE_COMPONENTS[id];

            sources[id] = readExampleFiles(example);
            blocks.push({ kind: 'example', id, title: example.title, sources: sourcesKey });
        } else if (template) {
            const html = articleLinks(withPlainCode(template, codeBlocks));
            const last = blocks.at(-1);

            if (last?.kind === 'html') {
                last.html += html;
            } else {
                blocks.push({ kind: 'html', html });
            }
        }
    }

    if (!blocks.length) throw new Error(`${path}: the article has no content`);

    return blocks;
};

const findComponentSource = (name: string, locale: string, examples: boolean): string | undefined =>
    globSync(`packages/components/**/${examples ? 'examples.' : ''}${name}.${locale}.mdx`, { posix: true })[0];

const write = (path: string, blocks: ContentBlock[], sources: Record<string, ExampleFiles>): void => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(`${path}.json`, JSON.stringify(blocks));

    if (Object.keys(sources).length) writeFileSync(`${path}.sources.json`, JSON.stringify(sources));
};

const generate = async (outputDir: string): Promise<number> => {
    const registry = '../../dist/docs-pages-api/index.ts';
    const { DOCS_COMPILED_API_PAGES }: { DOCS_COMPILED_API_PAGES: DocsApiEntryPoints } = await import(registry);

    const icons = buildIconCatalog();

    let count = 0;

    mkdirSync(join(outputDir, 'api'), { recursive: true });

    writeFileSync(join(outputDir, 'icons.json'), JSON.stringify(icons));

    for (const [name, load] of Object.entries(DOCS_COMPILED_API_PAGES)) {
        const id =
            DOCS_NEXT_COMPONENTS.find((item) => item.angular === name)?.id ??
            Object.keys(DOCS_NEXT_GUIDE_API).find((key) => DOCS_NEXT_GUIDE_API[key] === name);

        if (!id || !load) continue;

        const api = (await load()).default;

        // DocsApiType prepends the locale to the page of a linked type.
        const json = JSON.stringify(api, (key, value) =>
            key === 'page' && typeof value === 'string' ? 'angular/' + articlePath(value) : value
        );

        writeFileSync(join(outputDir, 'api', id + '.json'), json);
    }

    for (const component of DOCS_NEXT_COMPONENTS) {
        if (!component.angular) continue;

        for (const locale of LOCALES) {
            const overview = findComponentSource(component.angular, locale, false);
            const key = `components/${component.id}.${locale}`;
            const exampleFiles: Record<string, ExampleFiles> = {};

            if (!overview) throw new Error(`Missing overview for ${key}`);

            const blocks = compileBlocks(overview, key, exampleFiles);

            write(join(outputDir, key), blocks, exampleFiles);
            count++;
        }
    }

    for (const [pageId, name] of DOCS_NEXT_EXAMPLES) {
        for (const locale of LOCALES) {
            const path = findComponentSource(name, locale, true);
            const key = `examples/${pageId}.${locale}`;

            if (!path) throw new Error(`Missing examples article for ${key}`);

            const files: Record<string, ExampleFiles> = {};

            write(join(outputDir, key), compileBlocks(path, key, files), files);
            count++;
        }
    }

    for (const [pageId, pattern] of Object.entries(DOCS_NEXT_GUIDE_SOURCES)) {
        for (const locale of LOCALES) {
            const path = pattern.replace('{locale}', locale);
            const key = `pages/${pageId}.${locale}`;
            const exampleFiles: Record<string, ExampleFiles> = {};

            write(join(outputDir, key), compileBlocks(path, key, exampleFiles), exampleFiles);
            count++;
        }
    }

    return count;
};

const main = async (): Promise<void> => {
    mkdirSync(dirname(OUTPUT_DIR), { recursive: true });
    const staged = mkdtempSync(`${OUTPUT_DIR}-`);

    try {
        const count = await generate(staged);

        rmSync(OUTPUT_DIR, { recursive: true, force: true });
        renameSync(staged, OUTPUT_DIR);
        console.log(`docs-next: compiled ${count} pages into ${OUTPUT_DIR}`);
    } finally {
        rmSync(staged, { recursive: true, force: true });
    }
};

void main();
