import { ApplicationRef, ChangeDetectionStrategy, Component, DebugElement, signal, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { KbqMarkdown } from '@koobiq/components/markdown';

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
    it('attaches custom scrollbars once and releases them when content is replaced or cleared', async () => {
        const fixture = createComponent(KbqMarkdown);
        const application = TestBed.inject(ApplicationRef);
        const initialViewCount = application.viewCount;
        const host: HTMLElement = fixture.nativeElement;

        fixture.componentRef.setInput(
            'markdownText',
            '| Name | Value |\n| --- | --- |\n| first | one |\n\n~~~\nfirst code\n~~~'
        );
        await fixture.whenStable();

        expect(host.querySelectorAll('.kbq-markdown__table-scroll.kbq-scrollbar-viewport')).toHaveLength(1);
        expect(host.querySelectorAll('pre.kbq-markdown__pre.kbq-scrollbar-viewport')).toHaveLength(1);
        expect(host.querySelectorAll('kbq-scrollbar-track')).toHaveLength(2);
        expect(host.querySelector('table')?.textContent).toContain('first');

        fixture.componentRef.setInput('size', 'big');
        await fixture.whenStable();
        expect(host.querySelectorAll('kbq-scrollbar-track')).toHaveLength(2);

        fixture.componentRef.setInput('markdownText', '~~~\nreplacement code\n~~~');
        await fixture.whenStable();
        expect(host.querySelector('table')).toBeNull();
        expect(host.querySelectorAll('kbq-scrollbar-track')).toHaveLength(1);
        expect(host.querySelector('code')?.textContent).toContain('replacement code');

        fixture.componentRef.setInput('markdownText', null);
        await renderProjectedChange(fixture);
        expect(host.querySelectorAll('kbq-scrollbar-track')).toHaveLength(0);
        expect(application.viewCount).toBe(initialViewCount);
    });

    it('destroys attached scrollbar views with the Markdown component', async () => {
        TestBed.configureTestingModule({ imports: [KbqMarkdown] });
        const application = TestBed.inject(ApplicationRef);
        const initialViewCount = application.viewCount;
        const fixture = TestBed.createComponent(KbqMarkdown);

        fixture.autoDetectChanges();
        fixture.componentRef.setInput('markdownText', '~~~\ncode\n~~~');
        await fixture.whenStable();
        expect(fixture.nativeElement.querySelector('kbq-scrollbar-track')).not.toBeNull();

        fixture.destroy();
        expect(application.viewCount).toBe(initialViewCount);
    });

    it('attaches scrollbars to changing projected Markdown', async () => {
        const fixture = createComponent(MarkdownWithChangingProjection);

        fixture.componentInstance.projected.set('~~~\nprojected code\n~~~');
        await renderProjectedChange(fixture);
        expect(fixture.nativeElement.querySelectorAll('pre.kbq-scrollbar-viewport')).toHaveLength(1);

        fixture.componentInstance.projected.set('# No code');
        await renderProjectedChange(fixture);
        expect(fixture.nativeElement.querySelectorAll('kbq-scrollbar-track')).toHaveLength(0);
    });

    it('can disable and restore visited styling without changing the links', async () => {
        const fixture = TestBed.createComponent(KbqMarkdown);

        fixture.componentRef.setInput('markdownText', '[Link](https://example.com)');
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const link = host.querySelector('a');

        expect(host.classList.contains('kbq-markdown_no-visited')).toBe(false);
        expect(link?.getAttribute('href')).toBe('https://example.com');

        fixture.componentRef.setInput('useVisited', false);
        fixture.detectChanges();
        expect(host.classList.contains('kbq-markdown_no-visited')).toBe(true);
        expect(host.querySelector('a')).toBe(link);

        fixture.componentRef.setInput('useVisited', '');
        fixture.detectChanges();
        expect(host.classList.contains('kbq-markdown_no-visited')).toBe(false);

        fixture.componentRef.setInput('useVisited', 'false');
        fixture.detectChanges();
        expect(host.classList.contains('kbq-markdown_no-visited')).toBe(true);
        await fixture.whenStable();
    });

    it('defaults to normal', async () => {
        const fixture = createComponent(MarkdownWithChangingText);

        await fixture.whenStable();

        expect(getMarkdownDebugElement(fixture.debugElement).nativeElement.classList).toContain('kbq-markdown_normal');
    });

    it('switches from normal to big and back', async () => {
        const fixture = createComponent(KbqMarkdown);
        const markdown: HTMLElement = fixture.nativeElement;

        fixture.componentRef.setInput('size', 'big');
        await fixture.whenStable();

        expect(markdown.classList).toContain('kbq-markdown_big');
        expect(markdown.classList).not.toContain('kbq-markdown_normal');

        fixture.componentRef.setInput('size', 'normal');
        await fixture.whenStable();

        expect(markdown.classList).toContain('kbq-markdown_normal');
        expect(markdown.classList).not.toContain('kbq-markdown_big');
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

        const snapshot = getMarkdownDebugElement(debugElement).nativeElement.cloneNode(true) as HTMLElement;

        snapshot.querySelectorAll('.kbq-scrollbar-viewport').forEach((element, index) => {
            element.id = `scroll-viewport-${index}`;
        });
        expect(new DebugElement(snapshot)).toMatchSnapshot();
    });

    it('should generate html from markdown inline template', () => {
        const { debugElement } = createComponent(GenerateHTMLFromMarkdownInlineTemplate);

        const snapshot = getMarkdownDebugElement(debugElement).nativeElement.cloneNode(true) as HTMLElement;

        snapshot.querySelectorAll('.kbq-scrollbar-viewport').forEach((element, index) => {
            element.id = `scroll-viewport-${index}`;
        });
        expect(new DebugElement(snapshot)).toMatchSnapshot();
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
