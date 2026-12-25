import { ChangeDetectionStrategy, Component, type DebugElement, Injectable, signal, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Renderer } from 'marked';
import {
    KbqMarkdown,
    kbqMarkdownMarkedOptionsProvider,
    KbqMarkdownService,
    type KbqMarkdownSize
} from '@koobiq/components/markdown';

const createComponent = <T>(component: Type<T>): ComponentFixture<T> => {
    TestBed.configureTestingModule({ imports: [component] }).compileComponents();
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

/**
 * Renders a change to the projected content and what the component makes of it: the content observer reports the
 * new text from a mutation callback that runs after the render, and only then is the result rendered.
 */
const renderProjectedChange = async (fixture: ComponentFixture<unknown>): Promise<void> => {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
};

const getMarkdownDebugElement = (debugElement: DebugElement): DebugElement => {
    return debugElement.query(By.directive(KbqMarkdown));
};

@Component({
    selector: 'generate-html-from-markdown-string',
    imports: [KbqMarkdown],
    template: `
        <kbq-markdown [markdownText]="markdownText" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class GenerateHTMLFromMarkdownString {
    readonly markdownText: string = `
# H1

## H2

### H3

#### H4

##### H5

###### H6

**bold text**&#32;&#32;
__bold text__

_italic text_&#32;&#32;
*italic text*

***bold and italic text***&#32;&#32;
___bold and italic text___

> blockquote

1. First item
2. Second item
3. Third item

-   First item
-   Second item
-   Third item

\`inline code\`

First line&#32;&#32;
Second line

---

[title](https://www.koobiq.io)

![](https://www.koobiq.io)

![With caption text](https://www.koobiq.io)
_Image caption text_

| Syntax    | Description | Left-aligned | Center-aligned | Right-aligned |
| --------- | ----------- | :----------- | :------------: | ------------: |
| Header    | Title       | git status   |   git status   |    git status |
| Paragraph | Text        | git diff     |    git diff    |      git diff |

\`\`\`bash
npm install jquery
\`\`\`
    `;
}

@Component({
    selector: 'generate-html-from-markdown-inline-template',
    imports: [KbqMarkdown],
    // prettier-ignore
    template: `
<kbq-markdown ngPreserveWhitespaces>
# H1

## H2

### H3

#### H4

##### H5

###### H6

**bold text**&#32;&#32;
__bold text__

_italic text_&#32;&#32;
*italic text*

***bold and italic text***&#32;&#32;
___bold and italic text___

> blockquote

1. First item
2. Second item
3. Third item

-   First item
-   Second item
-   Third item

\`inline code\`

First line&#32;&#32;
Second line

---

[title](https://www.koobiq.io)

A [\`brute-force\` attack](#) is a cryptanalytic attack

![](https://koobiq.io/assets/images/koobiq-illustration-wip.png)

![With caption text](https://koobiq.io/assets/images/koobiq-illustration-wip.png)
_Image caption text_

| Syntax    | Description | Left-aligned | Center-aligned | Right-aligned |
| --------- | ----------- | :----------- | :------------: | ------------: |
| Header    | Title       | git status   |   git status   |    git status |
| Paragraph | Text        | git diff     |    git diff    |      git diff |

\`\`\`bash
npm install jquery
\`\`\`
</kbq-markdown>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class GenerateHTMLFromMarkdownInlineTemplate {}

@Component({
    selector: 'markdown-with-changing-text',
    imports: [KbqMarkdown],
    template: `
        <kbq-markdown [markdownText]="markdownText()" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class MarkdownWithChangingText {
    readonly markdownText = signal<string | null>('# from the input');
}

@Component({
    selector: 'markdown-with-text-and-projected-content',
    imports: [KbqMarkdown],
    // prettier-ignore
    template: `
<kbq-markdown ngPreserveWhitespaces [markdownText]="markdownText()"># from the projection</kbq-markdown>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class MarkdownWithTextAndProjectedContent {
    readonly markdownText = signal<string | null>('# from the input');
}

describe(KbqMarkdown.name, () => {
    it('keeps native scroll regions keyboard accessible as the content changes', async () => {
        const fixture = createComponent(MarkdownWithChangingProjection);
        const host: HTMLElement = fixture.nativeElement;

        fixture.componentInstance.projected.set('| Name | Value |\n| --- | --- |\n| first | one |\n\n~~~\ncode\n~~~');
        await renderProjectedChange(fixture);

        expect(host.querySelector('.kbq-markdown__table-scroll[tabindex="0"] > table')?.textContent).toContain('first');
        expect(host.querySelector('pre[tabindex="0"] > code')?.textContent).toContain('code');
        expect(host.querySelector('kbq-scrollbar-track')).toBeNull();

        fixture.componentInstance.projected.set('# Updated');
        await renderProjectedChange(fixture);

        expect(host.querySelector('.kbq-markdown__table-scroll, .kbq-markdown__pre')).toBeNull();
    });

    it('can disable and restore visited styling without changing the links', async () => {
        const fixture = TestBed.createComponent(KbqMarkdown);

        fixture.componentRef.setInput('markdownText', '[Link](https://example.com)');
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const link = host.querySelector('a');

        expect(host.classList).toContain('kbq-markdown_use-visited');
        expect(link?.getAttribute('href')).toBe('https://example.com');

        fixture.componentRef.setInput('useVisited', false);
        fixture.detectChanges();
        expect(host.classList).not.toContain('kbq-markdown_use-visited');
        expect(host.querySelector('a')).toBe(link);

        fixture.componentRef.setInput('useVisited', '');
        fixture.detectChanges();
        expect(host.classList).toContain('kbq-markdown_use-visited');

        fixture.componentRef.setInput('useVisited', 'false');
        fixture.detectChanges();
        expect(host.classList).not.toContain('kbq-markdown_use-visited');
        await fixture.whenStable();
    });

    it('defaults to normal', async () => {
        const fixture = createComponent(MarkdownWithChangingText);

        await fixture.whenStable();

        expect(getMarkdownDebugElement(fixture.debugElement).nativeElement.classList).toContain(
            'kbq-markdown_size_normal'
        );
    });

    it('switches from normal to big and back', async () => {
        const fixture = createComponent(KbqMarkdown);
        const markdown: HTMLElement = fixture.nativeElement;

        const sizes: KbqMarkdownSize[] = ['big', 'normal'];

        for (const size of sizes) {
            fixture.componentRef.setInput('size', size);
            await fixture.whenStable();

            expect(markdown.classList).toContain(`kbq-markdown_size_${size}`);
            expect(markdown.classList).not.toContain(`kbq-markdown_size_${size === 'big' ? 'normal' : 'big'}`);
        }
    });

    it('keeps markdown output when size changes', async () => {
        const fixture = createComponent(KbqMarkdown);

        fixture.componentRef.setInput('markdownText', '# from the input');

        await fixture.whenStable();

        const markdown: HTMLElement = fixture.nativeElement;
        const heading = markdown.querySelector('h1')!;

        fixture.componentRef.setInput('size', 'big');
        await fixture.whenStable();

        expect(markdown.querySelector('h1')).toBe(heading);
        expect(heading.textContent).toBe('from the input');
    });

    // The component is standalone, so the service it injects has to be reachable without `KbqMarkdownModule`
    it('should render when imported on its own, without the module or a provider for the service', async () => {
        const fixture = createComponent(MarkdownWithChangingText);

        await fixture.whenStable();

        expect(fixture.nativeElement.querySelector('.kbq-markdown__output .kbq-markdown__h1')).not.toBeNull();
    });

    it('should generate html from markdown string', () => {
        const { debugElement } = createComponent(GenerateHTMLFromMarkdownString);

        expect(getMarkdownDebugElement(debugElement)).toMatchSnapshot();
    });

    it('should generate html from markdown inline template', () => {
        const { debugElement } = createComponent(GenerateHTMLFromMarkdownInlineTemplate);

        expect(getMarkdownDebugElement(debugElement)).toMatchSnapshot();
    });

    it('should customize the scrollbars of the host and of the rendered content', () => {
        const { debugElement } = createComponent(GenerateHTMLFromMarkdownString);
        const { classList } = getMarkdownDebugElement(debugElement).nativeElement;

        expect(classList).toContain('kbq-native-scrollbar');
        expect(classList).toContain('kbq-native-scrollbar_descendants');
    });

    it('should clear the output when the text is cleared', async () => {
        const fixture = createComponent(MarkdownWithChangingText);
        const output: HTMLElement = fixture.nativeElement.querySelector('.kbq-markdown__output');

        await fixture.whenStable();

        expect(output.querySelector('.kbq-markdown__h1')).not.toBeNull();

        fixture.componentInstance.markdownText.set(null);
        await fixture.whenStable();

        expect(output.innerHTML).toBe('');
    });

    it('should fall back to the projected content when the text is cleared', async () => {
        const fixture = createComponent(MarkdownWithTextAndProjectedContent);
        const output: HTMLElement = fixture.nativeElement.querySelector('.kbq-markdown__output');

        await fixture.whenStable();

        expect(output.querySelector('.kbq-markdown__h1')!.textContent).toBe('from the input');

        fixture.componentInstance.markdownText.set(null);
        await fixture.whenStable();

        expect(output.querySelector('.kbq-markdown__h1')!.textContent).toBe('from the projection');
    });
    it('should re-render when the projected content changes', async () => {
        const fixture = createComponent(MarkdownWithChangingProjection);
        const output: HTMLElement = fixture.nativeElement.querySelector('.kbq-markdown__output');

        await fixture.whenStable();

        expect(output.querySelector('.kbq-markdown__h1')!.textContent).toBe('first');

        fixture.componentInstance.projected.set('# second');
        await renderProjectedChange(fixture);

        expect(output.querySelector('.kbq-markdown__h1')!.textContent).toBe('second');
    });

    it('should pick up projected content that only appears after the first render', async () => {
        const fixture = createComponent(MarkdownWithDeferredProjection);
        const output: HTMLElement = fixture.nativeElement.querySelector('.kbq-markdown__output');

        await fixture.whenStable();

        expect(output.querySelector('.kbq-markdown__h1')).toBeNull();

        // The content is empty at the first render, so a one-off snapshot would freeze the fallback at ''
        // and this would never render.
        fixture.componentInstance.ready.set(true);
        await renderProjectedChange(fixture);

        expect(output.querySelector('.kbq-markdown__h1')!.textContent).toBe('later');
    });

    describe('XSS protection', () => {
        const xssPayload = [
            '# Title',
            '<script>window.__xss = true</script>',
            '<img src="x" onerror="window.__xss = true" alt="Image">',
            '[bad js](javascript:alert(1))',
            '[bad data](data:text/html,<script>alert(1)</script>)',
            '<svg onload="window.__xss = true"></svg>',
            '- [x] Safe task'
        ].join('\n\n');

        const expectSanitizedOutput = (output: HTMLElement): void => {
            const links = output.querySelectorAll('a');

            expect(output.querySelector('script, svg')).toBeNull();
            expect(output.querySelector('img')?.getAttribute('onerror')).toBeNull();
            expect(links[0]?.getAttribute('href')).toBeNull();
            expect(links[1]?.getAttribute('href')).toBeNull();
            expect(output.querySelector('h1.kbq-markdown__h1')?.textContent).toBe('Title');
        };

        it('sanitizes untrusted markdownText input', async () => {
            const fixture = createComponent(MarkdownWithChangingText);

            fixture.componentInstance.markdownText.set(xssPayload);
            await fixture.whenStable();

            const output: HTMLElement = fixture.nativeElement.querySelector('.kbq-markdown__output');
            const checkbox = output.querySelector<HTMLInputElement>('input[type="checkbox"]');

            expectSanitizedOutput(output);
            expect(checkbox?.checked).toBe(true);
            expect(checkbox?.disabled).toBe(true);
        });

        it('sanitizes untrusted projected content and dynamic updates', async () => {
            const fixture = createComponent(MarkdownWithChangingProjection);

            fixture.componentInstance.projected.set(xssPayload);
            await renderProjectedChange(fixture);

            const output: HTMLElement = fixture.nativeElement.querySelector('.kbq-markdown__output');

            expectSanitizedOutput(output);
            expect(output.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(true);
        });

        it('sanitizes HTML produced by custom marked options provider', async () => {
            const fixture = createComponent(MarkdownWithCustomMarkedProvider);

            await fixture.whenStable();

            const output: HTMLElement = fixture.nativeElement.querySelector('.kbq-markdown__output');

            expect(output.querySelector('script')).toBeNull();
            expect(output.querySelector('p')?.getAttribute('onclick')).toBeNull();
            expect(output.querySelector('p > strong')?.textContent).toBe('Custom text');
        });

        it('sanitizes unfiltered HTML returned by an overridden KbqMarkdownService', async () => {
            TestBed.configureTestingModule({
                imports: [MarkdownWithChangingText],
                providers: [{ provide: KbqMarkdownService, useClass: UnsafeMarkdownServiceOverride }]
            }).compileComponents();

            const fixture = TestBed.createComponent(MarkdownWithChangingText);

            fixture.autoDetectChanges();
            await fixture.whenStable();

            const output: HTMLElement = fixture.nativeElement.querySelector('.kbq-markdown__output');

            expect(output.querySelector('script')).toBeNull();
            expect(output.querySelector('img')?.getAttribute('onerror')).toBeNull();
            expect(output.querySelector('p')?.textContent).toBe('Injected');
        });
    });

    it('gives task list checkboxes accessible names for nested and multiline items', async () => {
        const fixture = createComponent(KbqMarkdown);

        fixture.componentRef.setInput(
            'markdownText',
            '- [x] Dependencies installed\n  - [ ] Nested step\n- [ ] Multiline\n  description'
        );
        await fixture.whenStable();

        const host: HTMLElement = fixture.nativeElement;
        const checkboxes = Array.from(host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));

        expect(checkboxes).toHaveLength(3);
        expect(checkboxes.map((el) => el.getAttribute('aria-label'))).toEqual([
            'Dependencies installed',
            'Nested step',
            'Multiline description'
        ]);
        expect(checkboxes.map((el) => [el.checked, el.disabled])).toEqual([
            [true, true],
            [false, true],
            [false, true]
        ]);
        await expect(host).toHaveNoViolations();
    });
});

@Component({
    selector: 'markdown-with-changing-projection',
    imports: [KbqMarkdown],
    // prettier-ignore
    template: `
<kbq-markdown ngPreserveWhitespaces>{{ projected() }}</kbq-markdown>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class MarkdownWithChangingProjection {
    readonly projected = signal('# first');
}

@Component({
    selector: 'markdown-with-deferred-projection',
    imports: [KbqMarkdown],
    // prettier-ignore
    template: `
<kbq-markdown ngPreserveWhitespaces>@if (ready()) {# later}</kbq-markdown>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class MarkdownWithDeferredProjection {
    readonly ready = signal(false);
}

const createUnsafeRenderer = (): Renderer => {
    const renderer = new Renderer();

    renderer.paragraph = ({ text }) => `<p onclick="alert(1)"><strong>${text}</strong></p><script>alert(2)</script>`;

    return renderer;
};

@Component({
    selector: 'markdown-with-custom-marked-provider',
    imports: [KbqMarkdown],
    template: `
        <kbq-markdown markdownText="Custom text" />
    `,
    providers: [kbqMarkdownMarkedOptionsProvider({ renderer: createUnsafeRenderer() })],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class MarkdownWithCustomMarkedProvider {}

@Injectable()
class UnsafeMarkdownServiceOverride extends KbqMarkdownService {
    override parseToHtml(markdown: string): string {
        return `${super.parseToHtml(markdown)}<p>Injected</p><img src="x" onerror="alert(1)"><script>alert(2)</script>`;
    }
}
