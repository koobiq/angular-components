import { ContentObserver } from '@angular/cdk/observers';
import {
    afterNextRender,
    afterRenderEffect,
    ApplicationRef,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    createComponent,
    DestroyRef,
    type ElementRef,
    EnvironmentInjector,
    inject,
    InjectionToken,
    Injector,
    input,
    type Provider,
    signal,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import type { MarkedOptions } from 'marked';
import { KbqNativeScrollbar, kbqNativeScrollbarOptionsProvider } from '@koobiq/components/scrollbar';
import { KbqMarkdownService } from './markdown.service';
import { KbqMarkdownScrollContainer } from './markdown-scroll-container';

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
        <div #output class="kbq-markdown__output" [innerHtml]="resultHtml()"></div>
    `,
    styleUrls: ['./markdown.scss', './markdown-tokens.scss'],
    // Keep native styling for the host and any other scrollable HTML supplied by the consumer.
    providers: [kbqNativeScrollbarOptionsProvider({ descendants: true })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-markdown',
        '[class.kbq-markdown_normal]': 'size() === "normal"',
        '[class.kbq-markdown_big]': 'size() === "big"',
        '[class.kbq-markdown_no-visited]': '!useVisited()'
    },
    hostDirectives: [KbqNativeScrollbar]
})
export class KbqMarkdown {
    private readonly markdownService = inject(KbqMarkdownService);
    private readonly sanitizer = inject(DomSanitizer);
    private readonly markedOptions =
        inject<MarkedOptions | undefined>(KBQ_MARKDOWN_MARKED_OPTIONS, { optional: true }) ?? undefined;
    private readonly contentObserver = inject(ContentObserver);
    private readonly destroyRef = inject(DestroyRef);
    private readonly application = inject(ApplicationRef);
    private readonly environment = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);

    /** `Markdown` text. Falls back to the projected content while it is empty. */
    readonly markdownText = input<string | null>(null);

    /** Typography and spacing of the article: `normal` (14/20) or `big` (16/24). Defaults to `normal`. */
    readonly size = input<'normal' | 'big'>('normal');

    /** Whether visited links are styled differently. Defaults to `true`. */
    readonly useVisited = input<boolean, boolean | string | null | undefined>(true, { transform: booleanAttribute });

    private readonly output = viewChild.required<ElementRef<HTMLElement>>('output');
    private readonly contentWrapper = viewChild.required<ElementRef<HTMLPreElement>>('contentWrapper');

    /** Text content projected into the component, re-read after every render that changes it. */
    private readonly projectedText = signal<string | null>(null);

    /** @docs-private */
    protected readonly resultHtml = computed<SafeHtml | null>(() => {
        const markdown = this.markdownText() || this.projectedText();

        return markdown ? this.getResultHTML(markdown) : null;
    });

    constructor() {
        afterRenderEffect({
            write: (onCleanup) => {
                this.resultHtml();
                // Angular does not instantiate directives inside innerHTML. Attach to the existing
                // table wrapper and pre after binding it, without introducing another scroll container.
                const blocks = this.output().nativeElement.querySelectorAll<HTMLElement>(
                    '.kbq-markdown__table-scroll, pre'
                );
                const views = untracked(() =>
                    Array.from(blocks, (hostElement) => {
                        const blockClasses = hostElement.className;
                        const view = createComponent(KbqMarkdownScrollContainer, {
                            hostElement,
                            projectableNodes: [Array.from(hostElement.childNodes)],
                            environmentInjector: this.environment,
                            elementInjector: this.injector
                        });

                        view.setInput('blockClasses', blockClasses);
                        this.application.attachView(view.hostView);

                        return view;
                    })
                );

                onCleanup(() => views.forEach((view) => view.destroy()));
            }
        });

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
        return this.sanitizer.bypassSecurityTrustHtml(this.markdownService.parseToHtml(markdown, this.markedOptions));
    }
}
