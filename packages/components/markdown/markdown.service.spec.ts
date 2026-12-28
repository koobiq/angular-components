import { TestBed } from '@angular/core/testing';
import { Hooks, marked, type MarkedOptions, Renderer } from 'marked';
import { KbqMarkdownService } from '@koobiq/components/markdown';
import { sanitizeMarkdownHtml } from './markdown-sanitizer';

describe(KbqMarkdownService.name, () => {
    let service: KbqMarkdownService;

    const parse = (markdown: string): HTMLElement => {
        const host = document.createElement('div');

        host.innerHTML = service.parseToHtml(markdown);

        return host;
    };

    beforeEach(() => {
        service = TestBed.inject(KbqMarkdownService);
    });

    afterEach(() => {
        marked.setOptions(marked.getDefaults());
    });

    it.each(['textarea', 'title', 'xmp'])('drops %s subtrees without creating a table scroll wrapper', (tag) => {
        const host = document.createElement('div');

        host.innerHTML = service.parseToHtml(`<${tag}>\n<table></table>\n</${tag}>\n\nAfter`);

        expect(host.querySelector(tag)).toBeNull();
        expect(host.querySelector('table')).toBeNull();
        expect(host.querySelector('.kbq-markdown__table-scroll')).toBeNull();
        expect(host.querySelector('p')?.textContent).toBe('After');
    });

    it('does not close the surrounding element on a stray table end tag', () => {
        const host = document.createElement('div');

        host.innerHTML = service.parseToHtml('<div class="kbq-markdown-table-full-width"></table><p>After</p></div>');

        expect(host.querySelector('.kbq-markdown-table-full-width > p')?.textContent).toBe('After');
    });

    it('keeps content outside the scroll region when the table end tag is missing', () => {
        const host = document.createElement('div');

        host.innerHTML = service.parseToHtml('<table><tr><td>Cell</td></tr><p>After</p>');

        expect(host.querySelector(':scope > p')?.textContent).toBe('After');
        expect(host.querySelector('.kbq-markdown__table-scroll > table td')?.textContent).toBe('Cell');
    });

    it('preserves authored classes and does not wrap an already scrollable table twice', () => {
        const host = document.createElement('div');

        host.innerHTML = service.parseToHtml(
            '<div class="kbq-markdown__table-scroll" tabindex="-1"><table class="custom"></table></div>'
        );

        expect(host.querySelectorAll('.kbq-markdown__table-scroll')).toHaveLength(1);
        expect(
            host.querySelector('.kbq-markdown__table-scroll[tabindex="-1"] > table.custom.kbq-markdown__table')
        ).not.toBeNull();
    });

    it.each(['</table >', '</TABLE>'])('keeps content after a raw table outside its scroll wrapper: %s', (closing) => {
        const host = document.createElement('div');

        host.innerHTML = service.parseToHtml(
            `<table title="</table>"><tr><td>Cell</td></tr>${closing}\n\nAfter table.`
        );

        expect(host.querySelector('table')!.getAttribute('title')).toBe('</table>');
        expect(host.querySelector('p')!.parentElement).toBe(host);
        expect(host.querySelectorAll('.kbq-markdown__table-scroll')).toHaveLength(1);
    });

    it('renders standard Markdown tables inside a full-width wrapper without capturing the next table', () => {
        const host = document.createElement('div');

        host.innerHTML = service.parseToHtml(
            '<div class="kbq-markdown-table-full-width">\n\n| Service |\n| --- |\n| Directory |\n\n</div>\n\n| Other |\n| --- |\n| Storage |'
        );

        expect(host.querySelectorAll('table')).toHaveLength(2);
        expect(host.querySelectorAll('.kbq-markdown-table-full-width table')).toHaveLength(1);
        expect(host.querySelector('.kbq-markdown-table-full-width td')?.textContent).toBe('Directory');
        expect(host.querySelectorAll('.kbq-markdown__table-scroll')).toHaveLength(2);
        expect(host.lastElementChild?.querySelector('td')?.textContent).toBe('Storage');
    });

    it('makes generated code blocks focusable and preserves authored tabindex', () => {
        const host = document.createElement('div');

        host.innerHTML = service.parseToHtml('```\nlong code\n```\n\n<pre title="a > b" tabindex="-1">authored</pre>');

        expect(host.querySelectorAll('pre')[0].getAttribute('tabindex')).toBe('0');
        expect(host.querySelectorAll('pre')[1].getAttribute('tabindex')).toBe('-1');
    });

    it('wraps every table exactly once and preserves its column alignment', () => {
        const html = service.parseToHtml(
            '| Name | Value |\n| :--- | ---: |\n| One | 1 |\n\nText\n\n| Second |\n| --- |\n| Two |'
        );

        expect(html.match(/class="kbq-markdown__table-scroll"/g)).toHaveLength(2);
        expect(html).toContain(
            '<div class="kbq-markdown__table-scroll" tabindex="0"><table class="kbq-markdown__table">'
        );
        const host = document.createElement('div');

        host.innerHTML = html;
        expect(host.querySelector('td[align="right"]')?.textContent).toBe('1');
        expect(html).toContain('</table></div>');
    });

    it('wraps a table inside a list item without changing the item contents', () => {
        const html = service.parseToHtml('1. Package\n\n   | Name |\n   | --- |\n   | components |');

        expect(html).toContain('<li class="kbq-markdown__li"><p class="kbq-markdown__p">Package</p>');
        expect(html).toContain('<div class="kbq-markdown__table-scroll" tabindex="0"><table');
        expect(html).toContain('components</td>');
        expect(html.match(/class="kbq-markdown__table-scroll"/g)).toHaveLength(1);
    });

    it('should alias the tags marked emits itself', () => {
        expect(service.parseToHtml('paragraph')).toContain('<p class="kbq-markdown__p">');
        expect(service.parseToHtml('[title](https://koobiq.io)')).toContain('class="kbq-markdown__a"');
    });

    it('should alias th and p with authored attributes and keep them', () => {
        const host = parse('<p class="lead">lead</p><table><tr><th scope="col">h</th></tr></table>');

        expect(host.querySelector('p')?.className).toBe('lead kbq-markdown__p');
        expect(host.querySelector('th')?.className).toBe('kbq-markdown__th');
        expect(host.querySelector('th')?.getAttribute('scope')).toBe('col');
        expect(service.parseToHtml('<p >spaced</p>')).toBe('<p class="kbq-markdown__p">spaced</p>');
    });

    it('should alias th of an aligned marked table', () => {
        const host = parse('| a | b |\n| :-: | --: |\n| 1 | 2 |');

        expect(host.querySelectorAll('th.kbq-markdown__th')).toHaveLength(2);
        expect(host.querySelector('th')?.getAttribute('align')).toBe('center');
        expect(host.querySelectorAll('td.kbq-markdown__td')).toHaveLength(2);
    });

    it('should keep language class of a code block', () => {
        const code = parse('```bash\nnpm i\n```').querySelector('pre > code')!;

        expect([...code.classList]).toEqual(['language-bash', 'kbq-markdown__code']);
        expect(code.getAttributeNames().filter((name) => name === 'class')).toHaveLength(1);
    });

    it('should keep authored class of a link', () => {
        const link = parse('<a class="x" href="#">y</a>').querySelector('a')!;

        expect([...link.classList]).toEqual(['x', 'kbq-markdown__a']);
        expect(link.getAttribute('href')).toBe('#');
    });

    it('should not touch a tag inside an attribute value', () => {
        const div = parse('<div title="See <code> tag">text</div>').querySelector('div')!;

        expect(div.getAttribute('title')).toBe('See <code> tag');
        expect(div.textContent).toBe('text');
        expect(div.querySelector('code')).toBeNull();
    });

    it('should alias the output of a custom marked renderer once', () => {
        marked.use({ renderer: { heading: () => '<h2 class="custom">Test</h2>' } });

        const html = service.parseToHtml('## Test');
        const h2 = parse('## Test').querySelector('h2')!;

        expect(html.match(/class=/g)).toHaveLength(1);
        expect([...h2.classList]).toEqual(['custom', 'kbq-markdown__h2']);
    });

    it('should alias th and p without matching thead and pre', () => {
        const table = service.parseToHtml('| a |\n| - |\n| 1 |');

        expect(table).toContain('<thead class="kbq-markdown__thead">');
        expect(table).toContain('<th class="kbq-markdown__th">');
        expect(table).not.toContain('<thead class="kbq-markdown__th">');

        const code = service.parseToHtml('```\nx\n```');

        expect(code).toContain('<pre class="kbq-markdown__pre" tabindex="0">');
        expect(code).not.toContain('<pre class="kbq-markdown__p">');
    });

    it('should leave a tag whose name merely starts with an aliased name alone', () => {
        const html = service.parseToHtml('An <abbr title="HyperText Markup Language">HTML</abbr> page');

        expect(html).toContain('<abbr title="HyperText Markup Language">HTML</abbr>');
        expect(html).not.toContain('kbq-markdown__a');
    });

    it.each([
        'Before ![Icon](https://example.com/a.png) after',
        '<p class="lead"><img src="https://example.com/a.png" alt=""> Ready <em>now</em></p>',
        '<p>Status <img src="https://example.com/a.png" alt=""> <em>now</em></p>',
        '<p><img src="https://example.com/a.png" alt=""> <em>now</em> ready</p>',
        '<p><img src="https://example.com/a.png" alt=""><em>first</em><strong>second</strong></p>'
    ])('marks images in mixed-content paragraphs as inline: %s', (markdown) => {
        const img = parse(markdown).querySelector('img')!;

        expect(img.classList.contains('kbq-markdown__img_inline')).toBe(true);
    });

    it.each([
        '![Standalone](https://example.com/a.png)',
        '![Captioned](https://example.com/a.png)\n*Caption*',
        '<p class="lead"><img src="https://example.com/a.png" alt="">\n<em>Caption</em></p>'
    ])('keeps standalone and captioned images out of inline mode: %s', (markdown) => {
        const img = parse(markdown).querySelector('img')!;

        expect(img.classList.contains('kbq-markdown__img_inline')).toBe(false);
    });

    describe('HTML sanitization', () => {
        const render = (markdown: string, options?: MarkedOptions): HTMLDivElement => {
            const host = document.createElement('div');

            host.innerHTML = service.parseToHtml(markdown, options);

            return host;
        };

        it('drops executable, embedding, foreign-namespace, form and comment nodes with their subtrees', () => {
            const host = render(
                [
                    '<script>alert(1)</script>',
                    '<style>body { display: none; }</style>',
                    '<iframe src="https://evil.example">fallback</iframe>',
                    '<object data="https://evil.example"></object>',
                    '<embed src="https://evil.example">',
                    '<svg onload="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">svg</a></svg>',
                    '<math><mtext><img src="x" onerror="alert(1)"></mtext></math>',
                    '<noscript><img src="x" onerror="alert(1)"></noscript>',
                    '<template><script>alert(1)</script></template>',
                    '<form action="https://evil.example"><button>Submit</button><select><option>A</option></select></form>',
                    '<!-- <script>alert(1)</script> -->',
                    'Safe text'
                ].join('\n\n')
            );

            expect(
                host.querySelector(
                    'script, style, iframe, object, embed, svg, math, noscript, template, form, button, select, img'
                )
            ).toBeNull();
            expect(host.innerHTML).not.toContain('alert(1)');
            expect(host.innerHTML).not.toContain('<!--');
            expect(host.textContent?.trim()).toBe('Safe text');
        });

        it('strips event handlers and sensitive attributes while preserving safe content and aliases', () => {
            const host = render(
                '<p id="clobber" name="clobber" style="position:fixed" data-track="1" onclick="alert(1)">Hello</p>' +
                    '<img src="https://example.com/a.png" alt="Diagram" onerror="alert(1)" srcset="javascript:alert(1)" />' +
                    '<div tabindex="5" contenteditable="true" autofocus>Box</div>'
            );

            const paragraph = host.querySelector('p')!;
            const img = host.querySelector('img')!;
            const box = host.querySelector('div')!;

            expect(paragraph.className).toBe('kbq-markdown__p');
            expect(paragraph.getAttribute('id')).toBeNull();
            expect(paragraph.getAttribute('name')).toBeNull();
            expect(paragraph.getAttribute('style')).toBeNull();
            expect(paragraph.getAttribute('data-track')).toBeNull();
            expect(paragraph.getAttribute('onclick')).toBeNull();
            expect(paragraph.textContent).toBe('Hello');

            expect(img.getAttribute('src')).toBe('https://example.com/a.png');
            expect(img.getAttribute('alt')).toBe('Diagram');
            expect(img.getAttribute('onerror')).toBeNull();
            expect(img.getAttribute('srcset')).toBeNull();

            expect(box.getAttribute('tabindex')).toBeNull();
            expect(box.getAttribute('contenteditable')).toBeNull();
            expect(box.getAttribute('autofocus')).toBeNull();
        });

        it('strips valid tabindex values from ordinary elements while preserving them on allowed scroll containers', () => {
            const host = render(
                '<div tabindex="0">Box</div> <span tabindex="-1">Text</span> ' +
                    '<pre tabindex="-1">Code</pre> ' +
                    '<div class="kbq-markdown__table-scroll" tabindex="-1"><table></table></div>'
            );

            expect(host.querySelector('div:not(.kbq-markdown__table-scroll)')?.getAttribute('tabindex')).toBeNull();
            expect(host.querySelector('span')?.getAttribute('tabindex')).toBeNull();
            expect(host.querySelector('pre')?.getAttribute('tabindex')).toBe('-1');
            expect(host.querySelector('.kbq-markdown__table-scroll')?.getAttribute('tabindex')).toBe('-1');
        });

        it.each([
            'javascript:alert(1)',
            'JAVASCRIPT:alert(1)',
            '  javascript:alert(1)',
            '&#106;avascript:alert(1)',
            'java\tscript:alert(1)',
            'ht tps://example.com/docs',
            'vbscript:msgbox(1)',
            'data:text/html,<script>alert(1)</script>',
            'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
            'data:image/svg+xml,<svg onload=alert(1)>',
            'data:image/png;base64,iVBORw0KGgo=',
            'blob:https://example.com/123',
            'file:///etc/passwd'
        ])('strips dangerous link URL: %s', (href) => {
            const host = render(`<a href="${href}">Click</a>`);

            const link = host.querySelector('a')!;

            expect(link.getAttribute('href')).toBeNull();
            expect(link.textContent).toBe('Click');
        });

        it('strips dangerous Markdown-syntax link URLs including javascript: and data:', () => {
            const host = render(
                '[js](javascript:alert(1)) [entity](&#106;avascript:alert(1)) [data](data:text/html,<script>alert(1)</script>)'
            );

            const links = Array.from(host.querySelectorAll('a'));

            expect(links).toHaveLength(3);

            for (const link of links) {
                expect(link.getAttribute('href')).toBeNull();
            }
        });

        it('keeps empty link destinations without adding href to placeholders or keeping empty image sources', () => {
            const host = render('[Reload]() <a>Placeholder</a> <img src="" alt="Empty">');

            expect(host.querySelector('a')?.getAttribute('href')).toBe('');
            expect(host.querySelectorAll('a')[1].getAttribute('href')).toBeNull();
            expect(host.querySelector('img')?.getAttribute('src')).toBeNull();
        });

        it('preserves safe link schemes and enforces noopener noreferrer for target="_blank"', () => {
            const host = render(
                [
                    '<a href="https://koobiq.io" target="_blank" rel="nofollow opener">External</a>',
                    '<a href="https://koobiq.io" target="_blank">External without rel</a>',
                    '<a href="http://example.com" target="_self">Same</a>',
                    '<a href="mailto:test@example.com" target="namedFrame">Mail</a>',
                    '<a href="tel:+1234567890">Phone</a>',
                    '<a href="#section">Anchor</a>',
                    '<a href="/docs/markdown">Relative</a>',
                    '<a href="my file.pdf">Spaced relative</a>'
                ].join(' ')
            );

            const links = Array.from(host.querySelectorAll('a'));

            expect(links[0].getAttribute('href')).toBe('https://koobiq.io');
            expect(links[0].getAttribute('target')).toBe('_blank');
            expect(links[0].getAttribute('rel')).toBe('nofollow noopener noreferrer');

            expect(links[1].getAttribute('href')).toBe('https://koobiq.io');
            expect(links[1].getAttribute('target')).toBe('_blank');
            expect(links[1].getAttribute('rel')).toBe('noopener noreferrer');

            expect(links[2].getAttribute('target')).toBe('_self');
            expect(links[3].getAttribute('href')).toBe('mailto:test@example.com');
            expect(links[3].getAttribute('target')).toBeNull();
            expect(links[4].getAttribute('href')).toBe('tel:+1234567890');
            expect(links[5].getAttribute('href')).toBe('#section');
            expect(links[6].getAttribute('href')).toBe('/docs/markdown');
            expect(links[7].getAttribute('href')).toBe('my file.pdf');
        });

        it('allows safe raster data images on img[src] and blocks SVG/HTML data URLs', () => {
            const png =
                'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAADklEQVR42mNgGAWDEwAAAZoAAQDqGN4AAAAASUVORK5CYII=';
            const host = render(
                [
                    `![Valid PNG](${png})`,
                    `<img alt="Blocked SVG" src="data:image/svg+xml,%3Csvg onload='alert(1)'/%3E">`,
                    `<img alt="Blocked HTML" src="data:text/html,<script>alert(1)</script>">`,
                    `<img alt="Blocked JS" src="javascript:alert(1)">`
                ].join('\n\n')
            );

            const images = Array.from(host.querySelectorAll('img'));

            expect(images).toHaveLength(4);
            expect(images[0].getAttribute('src')).toBe(png);
            expect(images[1].getAttribute('src')).toBeNull();
            expect(images[1].getAttribute('alt')).toBe('Blocked SVG');
            expect(images[2].getAttribute('src')).toBeNull();
            expect(images[3].getAttribute('src')).toBeNull();
        });

        it('preserves GFM task list checkboxes inside list items and drops arbitrary inputs', () => {
            const host = render(
                [
                    '- [x] Checked task',
                    '- [ ] Unchecked task',
                    '',
                    '- [x] Loose task',
                    '',
                    '  Second paragraph',
                    '',
                    '<input type="checkbox" disabled>',
                    '<input type="text" value="phish">',
                    '<ul><li><input type="checkbox" checked onclick="alert(1)"> Enabled</li></ul>',
                    '<ul><li><input type="checkbox" disabled checked name="x" onclick="alert(1)"> Clean</li></ul>'
                ].join('\n')
            );

            const inputs = Array.from(host.querySelectorAll('input'));

            expect(inputs).toHaveLength(4);
            expect(inputs[0].type).toBe('checkbox');
            expect(inputs[0].disabled).toBe(true);
            expect(inputs[0].checked).toBe(true);

            expect(inputs[1].type).toBe('checkbox');
            expect(inputs[1].disabled).toBe(true);
            expect(inputs[1].checked).toBe(false);

            expect(inputs[2].type).toBe('checkbox');
            expect(inputs[2].disabled).toBe(true);
            expect(inputs[2].checked).toBe(true);

            expect(inputs[3].type).toBe('checkbox');
            expect(inputs[3].disabled).toBe(true);
            expect(inputs[3].checked).toBe(true);
            expect(inputs[3].getAttribute('name')).toBeNull();
            expect(inputs[3].getAttribute('onclick')).toBeNull();
        });

        it('preserves supported HTML elements, semantic attributes and raw pre leading newlines', () => {
            const host = render(
                [
                    '<kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd>',
                    '<figure><img alt="Sample" src="https://example.com/a.png" width="120" height="40" loading="lazy" decoding="async"><figcaption>Caption</figcaption></figure>',
                    '<ol reversed start="10"><li value="5">Item</li></ol>',
                    '<details open name="accordion"><summary>More</summary><time datetime="2026-01-01">Jan 1</time></details>',
                    '<div role="alert" aria-label="Notice">Important</div>',
                    '<pre>\n\nline after blank line</pre>',
                    '<pre>&#13;code after cr</pre>'
                ].join('\n\n')
            );

            expect(host.querySelectorAll('kbd.kbq-markdown__hot-key-button')).toHaveLength(2);
            expect(host.querySelector('figure > figcaption')?.textContent).toBe('Caption');
            expect(host.querySelector('figure > img')?.getAttribute('loading')).toBe('lazy');
            expect(host.querySelector('figure > img')?.getAttribute('decoding')).toBe('async');
            expect(host.querySelector('ol')?.hasAttribute('reversed')).toBe(true);
            expect(host.querySelector('ol')?.getAttribute('start')).toBe('10');
            expect(host.querySelector('ol > li')?.getAttribute('value')).toBe('5');
            expect(host.querySelector('details')?.hasAttribute('open')).toBe(true);
            expect(host.querySelector('details')?.getAttribute('name')).toBeNull();
            expect(host.querySelector('time')?.getAttribute('datetime')).toBe('2026-01-01');
            expect(host.querySelector('[role="alert"]')?.getAttribute('aria-label')).toBe('Notice');
            expect(host.querySelectorAll('pre')[0]?.textContent).toBe('\nline after blank line');
            expect(host.querySelectorAll('pre')[1]?.textContent).toBe('\ncode after cr');
        });

        it('unwraps benign unknown formatting containers without losing inner text', () => {
            const host = render('<p><custom-wrap>Inside</custom-wrap> <font>keep me</font></p>');

            expect(host.querySelector('custom-wrap, font')).toBeNull();
            expect(host.querySelector('p')?.textContent).toBe('Inside keep me');
        });

        it('sanitizes HTML returned by custom marked renderer and postprocess hooks', () => {
            const renderer = new Renderer();
            const hooks = new Hooks();

            renderer.paragraph = ({ text }) =>
                `<p onclick="alert(1)"><strong>${text}</strong></p><script>alert(2)</script>`;
            hooks.postprocess = (output) => `${output}<img src="x" onerror="alert(3)">`;

            const host = render('Hello', { renderer, hooks });

            expect(host.querySelector('script')).toBeNull();
            expect(host.querySelector('p')?.getAttribute('onclick')).toBeNull();
            expect(host.querySelector('p > strong')?.textContent).toBe('Hello');
            expect(host.querySelector('img')?.getAttribute('onerror')).toBeNull();
        });

        it('sanitizes the output of a globally registered marked extension', () => {
            const defaults = { ...marked.defaults };

            try {
                marked.use({
                    extensions: [
                        {
                            name: 'paragraph',
                            renderer: () => '<mark onclick="alert(1)">Extension</mark><script>alert(2)</script>'
                        }
                    ]
                });

                const host = render('Hello');

                expect(host.querySelector('mark')?.textContent).toBe('Extension');
                expect(host.querySelector('mark')?.getAttribute('onclick')).toBeNull();
                expect(host.querySelector('script')).toBeNull();
            } finally {
                marked.setOptions(defaults);
            }
        });

        it('returns only stable HTML after re-parsing transformed content', () => {
            const html = '<p>Text</p>';
            const unstable = sanitizeMarkdownHtml(document, html, (container) => {
                container.querySelector('p')!.classList.toggle('alternate');
            });

            expect(unstable).toBe('');
            expect(service.parseToHtml('Text').trim()).toBe('<p class="kbq-markdown__p">Text</p>');
        });

        it('fails closed when marked returns a Promise (async: true)', () => {
            expect(service.parseToHtml('# Async', { async: true })).toBe('');
        });
    });
});
