import { ContentObserver } from '@angular/cdk/observers';
import {
    afterNextRender,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    DOCUMENT,
    type ElementRef,
    inject,
    InjectionToken,
    input,
    type Provider,
    signal,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import type { MarkedOptions } from 'marked';
import type { KbqDefaultSizes } from '@koobiq/components/core';
import { KbqNativeScrollbar, kbqNativeScrollbarOptionsProvider } from '@koobiq/components/scrollbar';
import { KbqMarkdownService } from './markdown.service';
import { consumeVerifiedMarkdownHtml, sanitizeMarkdownHtml } from './markdown-sanitizer';

/** Available sizes for a Markdown article. */
export type KbqMarkdownSize = Exclude<KbqDefaultSizes, 'compact'>;

/** List of options for `marked` library. */
export const KBQ_MARKDOWN_MARKED_OPTIONS = new InjectionToken<MarkedOptions>('KBQ_MARKDOWN_MARKED_OPTIONS');

/** Utility provider for `KBQ_MARKDOWN_MARKED_OPTIONS`. */
export const kbqMarkdownMarkedOptionsProvider = (options: MarkedOptions): Provider => ({
    provide: KBQ_MARKDOWN_MARKED_OPTIONS,
    useValue: options
});

/** Component which allows to convert `Markdown` into `HTML` */
@Component({
    selector: 'kbq-markdown',
    // no need format line with ng-content it's broke textContent for markdownService.parseToHtml()
    template: `
        <pre #contentWrapper class="kbq-markdown__input" ngPreserveWhitespaces><ng-content /></pre>
        <div class="kbq-markdown__output" [innerHtml]="resultHtml()"></div>
    `,
    styleUrls: ['./markdown.scss', './markdown-tokens.scss'],
    // The table wrappers and code blocks come from innerHTML, so style their native scrollbars from the host.
    providers: [kbqNativeScrollbarOptionsProvider({ descendants: true })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-markdown',
        '[class.kbq-markdown_size_normal]': 'size() === "normal"',
        '[class.kbq-markdown_size_big]': 'size() === "big"',
        '[class.kbq-markdown_use-visited]': 'useVisited()'
    },
    hostDirectives: [KbqNativeScrollbar]
})
export class KbqMarkdown {
    private readonly document = inject(DOCUMENT);
    private readonly markdownService = inject(KbqMarkdownService);
    private readonly sanitizer = inject(DomSanitizer);
    private readonly markedOptions =
        inject<MarkedOptions | undefined>(KBQ_MARKDOWN_MARKED_OPTIONS, { optional: true }) ?? undefined;
    private readonly contentObserver = inject(ContentObserver);
    private readonly destroyRef = inject(DestroyRef);

    /** `Markdown` text. Falls back to the projected content while it is empty. */
    readonly markdownText = input<string | null>(null);

    /** Typography and spacing of the article. Defaults to `normal`. */
    readonly size = input<KbqMarkdownSize>('normal');

    /** Whether visited links are styled differently. Defaults to `true`. */
    readonly useVisited = input<boolean, boolean | string | null | undefined>(true, { transform: booleanAttribute });

    private readonly contentWrapper = viewChild.required<ElementRef<HTMLPreElement>>('contentWrapper');

    /** Text content projected into the component, re-read after every render that changes it. */
    private readonly projectedText = signal<string | null>(null);

    /** @docs-private */
    protected readonly resultHtml = computed<SafeHtml | null>(() => {
        const markdown = this.markdownText() || this.projectedText();

        return markdown ? this.getResultHTML(markdown) : null;
    });

    constructor() {
        afterNextRender(() => {
            const host = this.contentWrapper().nativeElement;

            this.readProjectedText(host);

            // The projected content is a standing fallback, not a one-off snapshot: a `@if` that has not
            // resolved by the first render would otherwise freeze it at '' for the life of the component.
            this.contentObserver
                .observe(host)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe(() => this.readProjectedText(host));
        });
    }

    /** The content observer fires on any mutation, so only a real text change is worth a re-render. */
    private readProjectedText(host: HTMLElement): void {
        const text = host.textContent;

        if (text !== this.projectedText()) {
            this.projectedText.set(text);
        }
    }

    private getResultHTML(markdown: string): SafeHtml {
        const html = this.markdownService.parseToHtml(markdown, this.markedOptions);
        const safeHtml = consumeVerifiedMarkdownHtml(this.markdownService, html)
            ? html
            : sanitizeMarkdownHtml(this.document, html);

        return this.sanitizer.bypassSecurityTrustHtml(safeHtml);
    }
}
