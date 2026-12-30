import { parseTemplate, TmplAstElement, type TmplAstNode, TmplAstText } from '@angular/compiler';
import type { LiveExample } from '../../packages/docs-examples/example-module';
import { compilePage } from './compile-page';

const example = (componentName: string, importPath = 'components/alert') =>
    ({ componentName, importPath }) as LiveExample;

const EXAMPLES: Record<string, LiveExample> = {
    'alert-overview': example('AlertOverviewExample'),
    'alert-status': example('AlertStatusExample'),
    'ag-grid-overview': example('AgGridOverviewExample', 'components/ag-grid')
};

const LINK_CLASS = 'kbq-markdown__a';

const compile = (source: string, url: string | null = '/en/components/alert/overview') =>
    compilePage(source, { path: 'alert.en.mdx', examples: EXAMPLES, url });

/** Text of the template as Angular reads it; throws on anything that is not a static element or text. */
const readStaticText = (nodes: TmplAstNode[]): string =>
    nodes
        .map((node) => {
            if (node instanceof TmplAstText) return node.value;
            if (node instanceof TmplAstElement) return readStaticText(node.children);

            throw new Error(`Angular parsed ${node.constructor.name} out of the page text`);
        })
        .join('');

describe(compilePage.name, () => {
    it('renders Markdown with the classes of the documentation typography', () => {
        expect(compile('An intro with **bold**, _stress_ and `code`.').template).toBe(
            '<p class="kbq-markdown__p" data-docsearch-content>An intro with <strong>bold</strong>, <em>stress</em> and <code class="kbq-markdown__code">code</code>.</p>'
        );
    });

    it('gives the linked heading levels an id derived from their text', () => {
        expect(compile('# Alert\n\n### Size\n\n#### Размер шрифта').template).toBe(
            [
                '<h1 class="docs-header-link kbq-markdown__h1">Alert</h1>',
                '<h3 id="size" class="docs-header-link kbq-markdown__h3" data-docsearch-lvl2>Size</h3>',
                '<h4 id="размер-шрифта" class="docs-header-link kbq-markdown__h4" data-docsearch-lvl2>Размер шрифта</h4>'
            ].join('\n')
        );
    });

    it('leaves the comments of a heading out of its id', () => {
        expect(compile('### Size {/* cspell:ignore sz */}').template).toBe(
            '<h3 id="size" class="docs-header-link kbq-markdown__h3" data-docsearch-lvl2>Size </h3>'
        );
    });

    it('turns {isNew} and {isUpdated} in a heading into a badge and keeps them out of its id', () => {
        expect(compile('### Size {isNew}').template).toBe(
            '<h3 id="size" class="docs-header-link kbq-markdown__h3" data-docsearch-lvl2>Size <span class="docs-header-badge" data-badge="new"></span></h3>'
        );
        expect(compile('## Usage {isUpdated}').template).toContain('data-badge="updated"');
    });

    it('turns {isNew} in a heading at a given depth into a badge too', () => {
        expect(
            compilePage('## Usage {isNew}', { path: 'KbqAlert', examples: {}, url: null, headingDepth: 4 }).template
        ).toBe(
            '<h4 class="kbq-markdown__h4" data-docsearch-lvl2>Usage <span class="docs-header-badge" data-badge="new"></span></h4>'
        );
    });

    it('keeps a heading made of a badge alone', () => {
        expect(compile('## {isUpdated}').template).toBe(
            '<h2 id="" class="docs-header-link kbq-markdown__h2"><span class="docs-header-badge" data-badge="updated"></span></h2>'
        );
    });

    it('does not accept {isNew} outside of a heading', () => {
        expect(() => compile('Text {isNew}')).toThrow('{expressions} are not supported');
    });

    // The search crawler reads a page by these attributes: `apps/docs/src/app/components/docsearch/docsearch.ts`.
    it('marks the headings of the sections and the paragraphs for the search', () => {
        expect(compile('## Usage\n\n### Size\n\n#### Small\n\n##### Note\n\nText.').template).toBe(
            [
                '<h2 id="usage" class="docs-header-link kbq-markdown__h2">Usage</h2>',
                '<h3 id="size" class="docs-header-link kbq-markdown__h3" data-docsearch-lvl2>Size</h3>',
                '<h4 id="small" class="docs-header-link kbq-markdown__h4" data-docsearch-lvl2>Small</h4>',
                '<h5 id="note" class="docs-header-link kbq-markdown__h5">Note</h5>',
                '<p class="kbq-markdown__p" data-docsearch-content>Text.</p>'
            ].join('\n')
        );
    });

    // Text nested under a heading of the page, compiled piece by piece, would repeat its ids.
    it('renders every heading at the given depth without an anchor', () => {
        expect(
            compilePage('## Usage\n\n### Usage', { path: 'KbqAlert', examples: {}, url: null, headingDepth: 4 })
                .template
        ).toBe(
            [
                '<h4 class="kbq-markdown__h4" data-docsearch-lvl2>Usage</h4>',
                '<h4 class="kbq-markdown__h4" data-docsearch-lvl2>Usage</h4>'
            ].join('\n')
        );
    });

    it('starts article sections at h2 while preserving their styles and anchors', () => {
        const { template } = compilePage('### Usage\n\n#### Details\n\n### Usage', {
            path: 'KbqAlert',
            examples: {},
            url: null,
            normalizeHeadingDepth: true
        });

        expect(template).toBe(
            [
                '<h2 id="usage" class="docs-header-link kbq-markdown__h3" data-docsearch-lvl2>Usage</h2>',
                '<h3 id="details" class="docs-header-link kbq-markdown__h4" data-docsearch-lvl2>Details</h3>',
                '<h2 id="usage-2" class="docs-header-link kbq-markdown__h3" data-docsearch-lvl2>Usage</h2>'
            ].join('\n')
        );
    });

    // Angular drops a text node of whitespace alone, which would join the words around it.
    it('keeps the space between inline elements', () => {
        const { nodes, errors } = parseTemplate(compile('`disabled` _and_ `aria-disabled`').template, 'page.html');

        expect(errors).toBeNull();
        expect(readStaticText(nodes)).toBe('disabled and aria-disabled');
    });

    // Unescaped, Angular parsed `{{ value }}` into a binding and `@for` into a real loop.
    it('keeps interpolations, control flow blocks and markup in the text as text', () => {
        const text = '{{ value }}, @for (item of items; track item) {} and <span class="x">';
        const { template } = compile(`\`${text}\``);
        const { nodes, errors } = parseTemplate(template, 'alert.en.page.html');

        expect(errors).toBeNull();
        expect(readStaticText(nodes)).toBe(text);
    });

    // `[innerHTML]` shows the character references of a template as they are, and `&ngsp;` is no entity at all.
    it('compiles into HTML, which escapes the text for HTML alone', () => {
        const { template } = compilePage('`{{ value }}` _and_ `@for`: "a" & [b](/b "{{ b }}")', {
            path: 'KbqAlert',
            examples: {},
            url: null,
            output: 'html'
        });

        expect(template).toBe(
            '<p class="kbq-markdown__p" data-docsearch-content><code class="kbq-markdown__code">{{ value }}</code> <em>and</em> ' +
                '<code class="kbq-markdown__code">@for</code>: &#34;a&#34; &#38; ' +
                `<a class="${LINK_CLASS}" href="/b" title="{{ b }}">b</a></p>`
        );
    });

    it('renders the items of a tight list without paragraphs', () => {
        expect(compile('- one\n- two').template).toBe(
            '<ul class="kbq-markdown__ul"><li class="kbq-markdown__li">one</li><li class="kbq-markdown__li">two</li></ul>'
        );
    });

    it('keeps the paragraphs of a loose list', () => {
        expect(compile('3. one\n\n4. two').template).toBe(
            '<ol start="3" class="kbq-markdown__ol">' +
                '<li class="kbq-markdown__li"><p class="kbq-markdown__p" data-docsearch-content>one</p></li>' +
                '<li class="kbq-markdown__li"><p class="kbq-markdown__p" data-docsearch-content>two</p></li>' +
                '</ol>'
        );
    });

    it('renders tables with the alignment of their columns', () => {
        expect(compile('| Key | Action |\n| :-: | --- |\n| Esc | Close |').template).toBe(
            '<div class="kbq-markdown__table-scroll" tabindex="0"><table class="kbq-markdown__table"><thead class="kbq-markdown__thead"><tr class="kbq-markdown__tr">' +
                '<th class="kbq-markdown__th" align="center">Key</th><th class="kbq-markdown__th">Action</th>' +
                '</tr></thead><tbody class="kbq-markdown__tbody"><tr class="kbq-markdown__tr">' +
                '<td class="kbq-markdown__td" align="center">Esc</td><td class="kbq-markdown__td">Close</td>' +
                '</tr></tbody></table></div>'
        );
    });

    it('renders a standard Markdown table inside the full-width MDX wrapper', () => {
        const { template } = compile(
            '<div class="kbq-markdown-table-full-width">\n\n| Service |\n| --- |\n| Directory |\n\n</div>'
        );

        expect(template).toBe(
            '<div class="kbq-markdown-table-full-width"><div class="kbq-markdown__table-scroll" tabindex="0">' +
                '<table class="kbq-markdown__table"><thead class="kbq-markdown__thead"><tr class="kbq-markdown__tr">' +
                '<th class="kbq-markdown__th">Service</th></tr></thead><tbody class="kbq-markdown__tbody">' +
                '<tr class="kbq-markdown__tr"><td class="kbq-markdown__td">Directory</td></tr></tbody></table></div></div>'
        );
    });

    it('renders quotes, rules and hard line breaks', () => {
        expect(compile('> Quoted  \nline\n\n---').template).toBe(
            '<blockquote class="kbq-markdown__blockquote"><p class="kbq-markdown__p" data-docsearch-content>Quoted<br>line</p></blockquote>\n' +
                '<hr class="kbq-markdown__hr">'
        );
    });

    it('sets the text after an image in italics, as its caption', () => {
        expect(compile('![Button states](./assets/button.png)\nBasic states').template).toBe(
            '<p class="kbq-markdown__p" data-docsearch-content><img class="kbq-markdown__img" src="./assets/button.png" alt="Button states">' +
                '<em>\nBasic states</em></p>'
        );
    });

    // With a base href of `/`, a bare `#size` would lead to the start page.
    it('resolves links to a fragment of the page against its URL', () => {
        expect(compile('[Size](#size), [button](/en/components/button/overview)').template).toBe(
            `<p class="kbq-markdown__p" data-docsearch-content><a class="${LINK_CLASS}" href="/en/components/alert/overview#size">Size</a>, ` +
                `<a class="${LINK_CLASS}" href="/en/components/button/overview">button</a></p>`
        );
        expect(compile('[Size](#size)', null).template).toContain('href="#size"');
    });

    // GFM turns the URL in the text into a link of its own, which would nest one link in another.
    it('renders a URL inside a link as text', () => {
        expect(compile('See <a href="https://koobiq.io">www.koobiq.io</a>.').template).toBe(
            `<p class="kbq-markdown__p" data-docsearch-content>See <a class="${LINK_CLASS}" href="https://koobiq.io">www.koobiq.io</a>.</p>`
        );
    });

    it('renders HTML with the classes of the documentation typography', () => {
        expect(compile('Press <kbd>Esc</kbd> or <a href="#close" target="_self">close</a>.').template).toBe(
            `<p class="kbq-markdown__p" data-docsearch-content>Press <kbd>Esc</kbd> or <a class="${LINK_CLASS}" href="/en/components/alert/overview#close" target="_self">close</a>.</p>`
        );
        expect(compile('<ul class="tokens">\n<li>alert</li>\n</ul>').template).toBe(
            '<ul class="kbq-markdown__ul tokens"><li class="kbq-markdown__li">alert</li></ul>'
        );
        // A paragraph written in HTML is text the search reads as well.
        expect(compile('<div>\n<p class="lead" title="Lead">An alert</p>\n</div>').template).toBe(
            '<div><p class="kbq-markdown__p lead" data-docsearch-content title="Lead">An alert</p></div>'
        );
    });

    // An HTML block runs until a blank line in Markdown, so only what follows a blank line is a paragraph.
    it('keeps a paragraph inside HTML only after a blank line', () => {
        expect(
            compile(
                '<div class="callout">\n<div class="header">Note</div>\n<div class="content">\n\nRequired.\n\n</div>\n</div>'
            ).template
        ).toBe(
            '<div class="callout"><div class="header">Note</div><div class="content"><p class="kbq-markdown__p" data-docsearch-content>Required.</p></div></div>'
        );
        expect(
            compile(
                '<details>\n    <summary>Tokens</summary>\n    <a href="https://koobiq.io">\n        alert\n    </a>\n</details>'
            ).template
        ).toBe(
            `<details><summary>Tokens</summary><a class="${LINK_CLASS}" href="https://koobiq.io">alert</a></details>`
        );
    });

    it('skips comments, which are meant for the tools', () => {
        expect(
            compile('{/* cspell:ignore arrowless */}\n\nThe arrowless popover {/* prettier-ignore */}.').template
        ).toBe('\n<p class="kbq-markdown__p" data-docsearch-content>The arrowless popover .</p>');
    });

    // The migration guide wraps its steps in sections, and reads its tool comments to tag them.
    it('lets a page lay its top-level blocks out, comments included', () => {
        const page = compilePage('{/* first */}\n\n### Size\n\nText', {
            path: 'alert.en.mdx',
            examples: EXAMPLES,
            url: null,
            layout: (blocks) =>
                blocks.map(({ node, template }) => `<div title="${node.type}">${template}</div>`).join('')
        });

        expect(page.template).toBe(
            '<div title="mdxFlowExpression"></div>' +
                '<div title="heading"><h3 id="size" class="docs-header-link kbq-markdown__h3" data-docsearch-lvl2>Size</h3></div>' +
                '<div title="paragraph"><p class="kbq-markdown__p" data-docsearch-content>Text</p></div>'
        );
    });

    it('binds fenced code from the component rather than writing it into the template', () => {
        const page = compile('```html\n<p>{{ value }}</p>\n```\n\n```\nplain\n```');

        expect(page.template).toBe(
            [
                '<kbq-code-block class="docs-code-block" filled [files]="[codeBlocks[0]]" />',
                '<kbq-code-block class="docs-code-block" filled [files]="[codeBlocks[1]]" />'
            ].join('\n')
        );
        expect(page.codeBlocks).toEqual([
            { content: '<p>{{ value }}</p>', language: 'html' },
            { content: 'plain', language: 'plaintext' }
        ]);
    });

    it('renders an example with its class and lists every example once', () => {
        const page = compile(
            '<Example id="alert-status" />\n\n<Example id="alert-overview" />\n\n<Example id="alert-status" />'
        );

        expect(page.template).toBe(
            [
                '<docs-live-example-viewer example="alert-status" [component]="examples.AlertStatusExample" />',
                '<docs-live-example-viewer example="alert-overview" [component]="examples.AlertOverviewExample" />',
                '<docs-live-example-viewer example="alert-status" [occurrence]="2" [component]="examples.AlertStatusExample" />'
            ].join('\n')
        );
        expect(page.examples).toEqual([EXAMPLES['alert-status'], EXAMPLES['alert-overview']]);
        expect(page.browserExamples).toEqual([]);
    });

    it('lists an example that cannot render on the server apart, for the page to load it in the browser', () => {
        const page = compile('<Example id="ag-grid-overview" />');

        expect(page.template).toBe(
            '<docs-live-example-viewer example="ag-grid-overview" [component]="examples.AgGridOverviewExample" />'
        );
        expect(page.examples).toEqual([]);
        expect(page.browserExamples).toEqual([EXAMPLES['ag-grid-overview']]);
    });

    describe('marks of an example', () => {
        const SOURCES = ['<kbq-code-block [lineNumbers]="true" />', 'readonly files = [];'];
        const compileWithSources = (source: string) =>
            compilePage(source, {
                path: 'alert.en.mdx',
                examples: EXAMPLES,
                readExampleSources: () => SOURCES,
                url: '/en/components/alert/overview'
            });

        it('binds the code to mark by its index, so that code never becomes template text', () => {
            const page = compileWithSources(
                '<Example id="alert-status" marks="[lineNumbers]  files" />\n\n<Example id="alert-overview" marks=\'[lineNumbers]="true"\' />'
            );

            expect(page.template).toBe(
                [
                    '<docs-live-example-viewer example="alert-status" [marks]="exampleMarks[0]" [component]="examples.AlertStatusExample" />',
                    '<docs-live-example-viewer example="alert-overview" [marks]="exampleMarks[1]" [component]="examples.AlertOverviewExample" />'
                ].join('\n')
            );
            expect(page.exampleMarks).toEqual([['[lineNumbers]', 'files'], ['[lineNumbers]="true"']]);
        });

        it('validates marks against the static files for the requested source mode', () => {
            const readExampleSources = (_example: LiveExample, showMarkdown: boolean) =>
                showMarkdown ? ['exampleStyles'] : ['localizedLabel'];
            const page = compilePage(
                '<Example id="alert-status" marks="localizedLabel" />\n\n' +
                    '<Example id="alert-status" marks="exampleStyles" source="markdown" />',
                { path: 'alert.en.mdx', examples: EXAMPLES, readExampleSources, url: null }
            );

            expect(page.exampleMarks).toEqual([['localizedLabel'], ['exampleStyles']]);
        });

        it.each([
            [
                'code the source lacks',
                '<Example id="alert-status" marks="[filled]" />',
                'the source of the example "alert-status" has no "[filled]" to mark'
            ],
            ['no code', '<Example id="alert-status" marks=" " />', '<Example marks> names no code to mark'],
            [
                'marks twice',
                '<Example id="alert-status" marks="files" marks="files" />',
                '<Example> takes a string id and optional marks and source="markdown" attributes'
            ]
        ])('fails on marks of %s', (_name, source, message) => {
            expect(() => compileWithSources(source)).toThrow(`alert.en.mdx:1:1: ${message}`);
        });
    });

    it('reports the position of what it cannot compile', () => {
        expect(() => compile('Intro.\n\n  <Example id="alert-missing" />')).toThrow(
            'alert.en.mdx:3:3: there is no example "alert-missing" in packages/docs-examples'
        );
    });

    it('reports the position of a syntax error', () => {
        expect(() => compile('Intro.\n\n<!-- a comment -->')).toThrow('alert.en.mdx:3:2: Unexpected character `!`');
    });

    it('keeps marks and the occurrence number when a repeated example requests Markdown source', () => {
        const page = compile(
            '<Example id="alert-overview" />\n\n<Example source="markdown" marks="files" id="alert-overview" />'
        );

        expect(page.exampleMarks).toEqual([['files']]);
        expect(page.template).toContain(
            '<docs-live-example-viewer example="alert-overview" [occurrence]="2" [marks]="exampleMarks[0]" [component]="examples.AlertOverviewExample" [showMarkdownSource]="true" />'
        );
    });

    it('opts into Markdown source only when the page requests it', () => {
        expect(compile('<Example id="alert-overview" source="markdown" />').template).toBe(
            '<docs-live-example-viewer example="alert-overview" [component]="examples.AlertOverviewExample" [showMarkdownSource]="true" />'
        );
        expect(compile('<Example source="markdown" id="alert-overview" />').template).toBe(
            compile('<Example id="alert-overview" source="markdown" />').template
        );
        expect(compile('<Example id="alert-overview" />').template).not.toContain('showMarkdownSource');
    });

    it('passes the source options of each example occurrence to an HTML layout', () => {
        const layout = vi.fn(() => '');

        compilePage(
            '<Example id="alert-overview" />\n\n<Example id="alert-overview" source="markdown" marks="a  b" />',
            {
                path: 'alert.en.mdx',
                examples: EXAMPLES,
                url: null,
                output: 'html',
                layout
            }
        );

        expect(layout).toHaveBeenCalledWith([
            expect.objectContaining({ example: { id: 'alert-overview' } }),
            expect.objectContaining({ example: { id: 'alert-overview', marks: ['a', 'b'], showMarkdownSource: true } })
        ]);
    });

    it.each([
        '<Example />',
        '<Example id="alert-overview" id="alert-overview" />',
        '<Example source="markdown" id="alert-overview" source="markdown" />',
        '<Example id={value} />',
        '<Example id="alert-overview" source={value} />',
        '<Example source="html" id="alert-overview" />',
        '<Example source="markdown" />',
        '<Example id="alert-overview" open />',
        '<Example {...props} id="alert-overview" />'
    ])('rejects invalid attributes in %s', (source) => {
        expect(() => compile(source)).toThrow(
            '<Example> takes a string id and optional marks and source="markdown" attributes'
        );
    });

    it.each([
        [
            'an example with content',
            '<Example id="alert-status">\n  Text\n</Example>',
            '<Example> does not take content'
        ],
        ['an example inside text', 'See <Example id="alert-status" />', '<Example> has to stand on a line of its own'],
        ['an unknown component', '<Callout />', 'unknown component <Callout>'],
        ['an element Angular does not know', 'Keep <nobr>together</nobr>', '<nobr> is not supported'],
        ['a block element inside a paragraph', 'Text <div>block</div>', '<div> cannot be inside a paragraph'],
        [
            'an example inside <p>',
            '<p>\n<Example id="alert-status" />\n</p>',
            '<Example> cannot be inside a paragraph'
        ],
        ['a list inside <p>', '<p>\n\n- item\n\n</p>', '"list" cannot be inside a paragraph'],
        ['a link inside a link', '[<a href="/a">a</a>](/b)', '<a> cannot be inside a link'],
        [
            'an attribute with an expression',
            '<span class={name}>x</span>',
            'the attributes of <span> must be plain strings'
        ],
        ['an attribute Angular would interpolate', '<span title="{{ x }}">x</span>', 'cannot contain "{{" or "}}"'],
        ['an import', "import { Callout } from './callout';", 'imports, exports and {expressions} are not supported'],
        ['an expression', '{1 + 1}', 'imports, exports and {expressions} are not supported'],
        ['a task list', '- [x] done', 'task lists are not supported yet'],
        ['Markdown the site does not render yet', '[^1]: A footnote', '"footnoteDefinition" is not supported yet']
    ])('fails on %s', (_name, source, message) => {
        expect(() => compile(source)).toThrow(message);
    });
});
