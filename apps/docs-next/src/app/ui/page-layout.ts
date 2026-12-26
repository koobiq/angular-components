import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    inject,
    InjectionToken,
    input,
    type Signal,
    signal,
    viewChild
} from '@angular/core';
import { KBQ_WINDOW } from '@koobiq/components/core';
import { DocsNextToc } from '../layout/toc';
import { DocsNextTocRail } from '../layout/toc-rail';
import { DocsNextPageBar } from '../mobile/page-bar';
import { DocsNextTocSheet } from '../mobile/toc-sheet';
import { DocsNextPageOutline } from '../services/page-outline';
import { DocsNextSiteState } from '../services/site-state';

/** Width of the article column, which the header of the article reads to show "Expand". */
export const DOCS_NEXT_ARTICLE_WIDTH = new InjectionToken<{ readonly canExpand: Signal<boolean> }>(
    'DOCS_NEXT_ARTICLE_WIDTH'
);

/**
 * Column of an article with the table of contents to its right (Figma: Main, node 17:4929). Text pages keep about
 * 80 characters a line; wide ones, such as the icons, take the room (spec/text-width.md). "Expand" in the header
 * of the article lifts the limit, and the article takes the whole width next to the contents; the button is there only
 * when the room is wider than the limit.
 *
 * On a tablet the contents shrink to a rail of ticks that opens a panel, and the text takes the room they gave up. On a
 * phone they move into the "On this page" island floating at the bottom of the screen (Figma: 122:35907).
 */
@Component({
    selector: 'docs-next-page-layout',
    imports: [DocsNextToc, DocsNextTocRail, DocsNextPageBar, DocsNextTocSheet],
    template: `
        @if (state.isMobile() && withActions()) {
            <docs-next-page-bar class="docs-next-page-layout__bar" [githubUrl]="githubUrl()" />
        }
        <article #article class="docs-next-page-layout__article">
            <div class="docs-next-page-layout__column">
                <ng-content />
            </div>
        </article>
        @if (withToc()) {
            @if (state.isMobile()) {
                <docs-next-toc-sheet />
            } @else if (state.isTablet()) {
                <docs-next-toc-rail class="docs-next-page-layout__toc" />
            } @else {
                <docs-next-toc class="docs-next-page-layout__toc" />
            }
        }
    `,
    styles: `
        :host {
            display: flex;
            align-items: flex-start;
            /* The panel of the contents rail on a tablet slides in from beyond the right edge: what is past it is cut, and
               does not give the page a scrollbar. Clipping, not hiding, so the rail still sticks to the header. */
            overflow-x: clip;
        }

        .docs-next-page-layout__article {
            flex: 1;
            min-width: 0;
            /* Figma: Page, 40px under the header, on the line of the side menu and the contents. */
            padding: 40px var(--docs-next-page-padding-inline, 64px) 96px;
        }

        .docs-next-page-layout__column {
            max-width: var(--docs-next-text-width);
            margin: 0 auto;
        }

        :host(.docs-next-page-layout_wide) .docs-next-page-layout__column {
            max-width: var(--docs-next-wide-width);
        }

        :host(.docs-next-page-layout_expanded) .docs-next-page-layout__column {
            max-width: none;
        }

        /* A tablet with a rail of contents (40px): the article keeps less at its sides. Without one it keeps them. */
        @media (min-width: 720px) and (max-width: 1024px) {
            :host(.docs-next-page-layout_with-rail) .docs-next-page-layout__article {
                padding: 40px var(--kbq-size-l) 96px var(--kbq-size-xxl);
            }
        }

        @media (max-width: 719.98px) {
            :host {
                flex-direction: column;
                align-items: stretch;
            }

            .docs-next-page-layout__article {
                padding: var(--kbq-size-xxl) var(--kbq-size-l) var(--kbq-size-5xl);
            }

            /* The "On this page" island floats over the end of the article (48 high, 24px from the bottom). */
            :host(.docs-next-page-layout_with-toc) .docs-next-page-layout__article {
                padding-bottom: 96px;
            }
        }
    `,
    providers: [{ provide: DOCS_NEXT_ARTICLE_WIDTH, useExisting: DocsNextPageLayout }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        '[class.docs-next-page-layout_wide]': 'wide()',
        '[class.docs-next-page-layout_with-toc]': 'withToc()',
        '[class.docs-next-page-layout_with-rail]': 'withToc() && state.isTablet() && outline.items().length > 0',
        '[class.docs-next-page-layout_expanded]': 'state.articleExpanded() && !state.isMobile()'
    }
})
export class DocsNextPageLayout {
    protected readonly state = inject(DocsNextSiteState);
    protected readonly outline = inject(DocsNextPageOutline);

    readonly wide = input(false);
    readonly withToc = input(true);

    /** Whether the page has "Copy" and the other page actions; on a phone they sit in the row over the article. */
    readonly withActions = input(true);

    /** Source of a component, which the actions link on a phone. */
    readonly githubUrl = input<string>();

    readonly article = viewChild.required<ElementRef<HTMLElement>>('article');

    /** Whether the room for the text is wider than its limit, so that "Expand" changes something. */
    readonly canExpand = signal(false);

    constructor() {
        const outline = this.outline;
        const destroyRef = inject(DestroyRef);
        const window = inject(KBQ_WINDOW);
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

        afterNextRender(() => {
            const article = this.article().nativeElement;
            // The article keeps its width in both modes, so its content box is the room the column can take.
            const observer = new ResizeObserver(([entry]) => {
                if (!entry) return;

                const limit = window
                    .getComputedStyle(host)
                    .getPropertyValue(this.wide() ? '--docs-next-wide-width' : '--docs-next-text-width');

                this.canExpand.set(entry.contentRect.width > parseFloat(limit));
            });

            observer.observe(article);
            destroyRef.onDestroy(outline.observe(article));
            destroyRef.onDestroy(() => observer.disconnect());
        });
    }
}
