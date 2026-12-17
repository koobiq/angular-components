import { TestBed } from '@angular/core/testing';
import { KbqMarkdownService } from '@koobiq/components/markdown';

describe(KbqMarkdownService.name, () => {
    let service: KbqMarkdownService;

    beforeEach(() => {
        service = TestBed.inject(KbqMarkdownService);
    });

    it.each(['textarea', 'title', 'xmp'])('leaves markup inside %s as text', (tag) => {
        const host = document.createElement('div');

        host.innerHTML = service.parseToHtml(`<${tag}>\n<table></table>\n</${tag}>`);

        expect(host.querySelector(tag)!.textContent?.trim()).toBe('<table></table>');
        expect(host.querySelector('.kbq-markdown__table-scroll')).toBeNull();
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
            `<table data-note="</table>"><tr><td>Cell</td></tr>${closing}\n\nAfter table.`
        );

        expect(host.querySelector('table')!.getAttribute('data-note')).toBe('</table>');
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

    // `marked` hands raw HTML through untouched, so an author's own markup is what reaches the tag
    // aliasing — including the spacing a generated document would never produce.
    it('should alias a whole tag written with whitespace before the closing bracket', () => {
        expect(service.parseToHtml('<p >spaced</p>')).toBe('<p class="kbq-markdown__p">spaced</p>');
        expect(service.parseToHtml('<table><tr><th\t>spaced</th></tr></table>')).toContain(
            '<th class="kbq-markdown__th">spaced</th>'
        );
    });

    it('should leave a tag whose name merely starts with a whole-tag name to its own alias', () => {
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
});
