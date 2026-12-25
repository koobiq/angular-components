import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { KbqMarkdown, kbqMarkdownMarkedOptionsProvider } from './markdown.component';

@Component({
    selector: 'e2e-markdown-line-break-with-markdown-text-input',
    imports: [KbqMarkdown],
    // prettier-ignore
    template: `
        <kbq-markdown markdownText="First line\nSecond line" />
    `,
    providers: [kbqMarkdownMarkedOptionsProvider({ breaks: true })],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class MarkdownLineBreakWithMarkdownTextInput {}

@Component({
    selector: 'e2e-markdown-states',
    imports: [
        KbqMarkdown,
        MarkdownLineBreakWithMarkdownTextInput
    ],
    templateUrl: './e2e.html',
    styles: `
        :host {
            display: inline-flex;
            flex-direction: column;
            width: 500px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eMarkdownStates'
    }
})
export class E2eMarkdownStates {}

@Component({
    selector: 'e2e-markdown-list-content',
    imports: [KbqMarkdown],
    template: `
        <div class="e2e-list-content" data-testid="e2eScreenshotTarget">
            <kbq-markdown [markdownText]="ordered" />
            <kbq-markdown [markdownText]="unordered" />
        </div>
        <kbq-markdown data-testid="task-list" [markdownText]="taskList" />
    `,
    styles: `
        .e2e-list-content {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 24px;
            max-width: 720px;
            overflow: clip;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-testid': 'e2eMarkdownListContent' }
})
export class E2eMarkdownListContent {
    protected readonly ordered = `98. ### Release checks

    Read the [guide](#checks) before starting.

    Replace ~~beta~~ with **stable** and keep the *defaults*.

    ~~~bash
    node --version
    ~~~

    > Run both checks.
    >
    > Save the results.

99. Package status

    | Package | Status |
    | --- | --- |
    | components-experimental | Ready |

    ***

100. [x] Dependencies installed

     - Run \`yarn why marked\`.
     - Keep the log.

     1. Run \`yarn test\`.
     2. Review output.`;

    // Keep continuation lines aligned when replacing each top-level number with a bullet.
    protected readonly unordered = this.ordered.replace(/^\d+\./gm, (marker) => '-'.padEnd(marker.length));
    protected readonly taskList = `- [x] Parent task
  - [ ] Nested unchecked task
  - [x] Nested checked task
- [ ] Multiline
  task item`;
}

@Component({
    selector: 'e2e-markdown-sizes',
    imports: [KbqMarkdown],
    template: `
        <div>
            @for (value of widths; track value) {
                <button type="button" (click)="width.set(value)">{{ value }} px</button>
            }
        </div>
        <div class="e2e-markdown-sizes">
            <kbq-markdown data-testid="normal" [style.width.px]="width()" [markdownText]="article" />
            <kbq-markdown data-testid="big" size="big" [style.width.px]="width()" [markdownText]="article" />
            <div class="kbq-markdown kbq-markdown_size_big" data-testid="prepared" [style.width.px]="width()">
                <h1 class="kbq-markdown__h1">Prepared article</h1>
                <p class="kbq-markdown__p">Prepared HTML uses the same typography.</p>
                <div class="kbq-markdown__table-scroll" tabindex="0">
                    <table class="kbq-markdown__table">
                        <tbody class="kbq-markdown__tbody">
                            <tr>
                                <td style="white-space: nowrap">
                                    A prepared table with a long row that remains reachable inside its own scroll
                                    region.
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <kbq-markdown
                data-testid="custom"
                size="big"
                style="width: 320px; --kbq-markdown-h1-font-size: 31px; --kbq-markdown-h1-line-height: 39px"
                [markdownText]="article"
            />
            <div class="kbq-markdown kbq-markdown_size_big" style="width: 650px">
                <kbq-markdown data-testid="nested" style="width: 320px" [markdownText]="article" />
            </div>
            <kbq-markdown
                data-testid="author-css"
                class="e2e-markdown-author-heading"
                size="big"
                style="width: 320px"
                [markdownText]="article"
            />
            <div class="e2e-markdown-flex">
                <span>Sibling</span>
                <kbq-markdown data-testid="flex-normal" markdownText="An article in a flex row." />
            </div>
            <div class="e2e-markdown-flex">
                <span>Sibling</span>
                <kbq-markdown data-testid="flex-big" size="big" markdownText="An article in a flex row." />
            </div>
        </div>
    `,
    styles: `
        .e2e-markdown-sizes {
            display: grid;
            grid-template-columns: repeat(2, max-content);
            gap: 24px;
        }

        .e2e-markdown-author-heading {
            --kbq-markdown-h1-font-size: 20px;
            --kbq-markdown-h1-line-height: 28px;
        }

        .e2e-markdown-flex {
            display: flex;
            width: 650px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class E2eMarkdownSizes {
    protected readonly widths = [320, 479, 480, 481, 650];
    protected readonly width = signal(650);
    protected readonly article = `# Heading **one**

## Heading **two**

### Heading **three**

#### Heading **four**

##### Heading **five**

Article **paragraph**.

###### Heading **six**`;
}

@Component({
    selector: 'e2e-markdown-article-blocks',
    imports: [KbqMarkdown],
    template: `
        <button type="button" (click)="replaceArticle()">Replace article</button>
        <button type="button" (click)="width.set(320)">Narrow articles</button>
        <div class="e2e-markdown-articles" data-testid="e2eScreenshotTarget">
            <kbq-markdown data-testid="normal" [markdownText]="article()" />
            <kbq-markdown data-testid="big" size="big" [style.width.px]="width()" [markdownText]="article()" />
        </div>
    `,
    styles: `
        .e2e-markdown-articles {
            display: grid;
            grid-template-columns: 320px 650px;
            gap: 24px;
            width: max-content;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class E2eMarkdownArticleBlocks {
    protected readonly width = signal(650);
    protected readonly article = signal(`# Release notes

## Review the draft

Read the [release guide](#guide). Use **clear descriptions** and save with <kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd>.

> Check the result in the product.
>
> Keep the incident open for another cycle.

Save the file as \`release-notes-with-a-long-file-name.md\`.

~~~json
{"release": "21.3", "description": "a long line that must remain reachable without scrolling the article"}
~~~

### Verify the details

##### Small heading
###### Last heading

Read [\`the release file\`](#file).

~~~text
First block
~~~

> A quote after code.

98. Read the article.
99. Check the table.
100. Publish the release.

| Package | Status | Description | Last column |
| --- | --- | --- | --- |
| components-experimental | Ready | Detailed-release-verification-with-a-long-unbroken-value | Reachable |

<figure><img alt="Release illustration" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAARgAAAAwCAIAAABFZPI0AAAAfUlEQVR42u3TMQ0AAAgEsffvDw8YYMcDrE2q4JJL9QBPkQCMBEYCIwFGAiOBkcBIgJHASGAkMBJgJDASGAmMBBgJjARGAiMBRgIjgZHASICRwEhgJMBIYCQwEhgJMBIYCYwERgKMBEYCI4GRACOBkcBIYCTASGAkMBIYCbhYwhaJRGRx5vwAAAAASUVORK5CYII="><figcaption>Review before publishing.</figcaption></figure>

https://example.com/a-very-long-path-that-must-wrap-without-widening-the-article`);

    protected replaceArticle(): void {
        this.article.set('# Updated article\n\n| Result |\n| --- |\n| Replaced |');
    }
}

// Keep this route free of KbqMarkdown so only the consumer's theme can supply the layout.
@Component({
    selector: 'e2e-markdown-prepared-html',
    template: `
        <div class="kbq-markdown kbq-markdown_size_big" style="width: 320px" data-testid="article">
            <h1 class="kbq-markdown__h1">Prepared article</h1>
            <div class="kbq-markdown__table-scroll" tabindex="0">
                <table class="kbq-markdown__table" style="min-width: 640px">
                    <tbody>
                        <tr><td>Wide table</td></tr>
                    </tbody>
                </table>
            </div>
            <div class="kbq-markdown-table-full-width">
                <table class="kbq-markdown__table" data-testid="full-width">
                    <tbody>
                        <tr><td>Short</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
        @for (size of ['normal', 'big']; track size) {
            <div class="kbq-markdown" [class.kbq-markdown_size_big]="size === 'big'" [attr.data-testid]="size">
                <h1 class="kbq-markdown__h1">Prepared article</h1>
                <ol class="kbq-markdown__ol" reversed start="10000">
                    <li>First</li>
                    <li>Second</li>
                </ol>
                <ol class="kbq-markdown__ol">
                    <li>First</li>
                    <li value="123456">Custom number</li>
                    <li value="2">Last</li>
                </ol>
                <h6 class="kbq-markdown__h6">Closing heading</h6>
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class E2eMarkdownPreparedHtml {}

@Component({
    selector: 'e2e-markdown-block-spacing',
    imports: [KbqMarkdown],
    template: `
        @for (size of sizes; track size) {
            <div [attr.data-testid]="size">
                @for (article of articles; track article) {
                    <kbq-markdown data-testid="edges" [size]="size" [markdownText]="article" />
                }
                <kbq-markdown data-testid="code" [size]="size" [markdownText]="codeAndImages" />
                <kbq-markdown data-testid="group" [size]="size" [markdownText]="group" />
                <kbq-markdown data-testid="inline" [size]="size" [markdownText]="inline" />
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class E2eMarkdownBlockSpacing {
    private readonly src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
    private readonly image = `![Example](${this.src})`;
    private readonly figure = `<img alt="Example" src="${this.src}">`;
    private readonly code = '~~~text\nCode\n~~~';
    private readonly images = [
        this.image,
        `<figure>${this.figure}</figure>`,
        `${this.image}\n*Caption*`,
        `<figure>${this.figure}<figcaption>Caption</figcaption></figure>`
    ];

    protected readonly sizes = ['normal', 'big'] as const;
    protected readonly articles = [...this.images, this.code, '> Quote'].map((block) =>
        [block, 'Before', block, 'After', block].join('\n\n')
    );
    protected readonly codeAndImages = [this.code, ...this.images.flatMap((image) => [image, this.code])].join('\n\n');
    protected readonly group = ['Before', '> Quote', `${this.image}\n*Caption*`, this.code, 'After'].join('\n\n');
    protected readonly inline = `Before ${this.image} after`;
}

@Component({
    selector: 'e2e-markdown-nested-articles',
    imports: [KbqMarkdown],
    template: `
        <div class="kbq-markdown kbq-markdown_size_big kbq-markdown_use-visited">
            <kbq-markdown data-testid="nested-normal" [markdownText]="article" [useVisited]="false" />
        </div>
        <div class="kbq-markdown">
            <kbq-markdown data-testid="nested-big" size="big" [markdownText]="article" />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class E2eMarkdownNestedArticles {
    protected readonly article = `##### Heading five

###### Heading six

~~~text
First code block
~~~

~~~text
Second code block
~~~

[Visited link](#visited) and [unvisited link](#unvisited).

<figure><img alt="Illustration" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAADklEQVR42mNgGAWDEwAAAZoAAQDqGN4AAAAASUVORK5CYII="></figure>

~~~text
Following block
~~~`;
}
