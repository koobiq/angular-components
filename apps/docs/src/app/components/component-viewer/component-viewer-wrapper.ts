import { ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';
import { KbqDividerModule } from '@koobiq/components/divider';
import { KbqLink } from '@koobiq/components/link';
import { DocsLocaleState } from '../../services/locale';
import { DocsAnchorsComponent } from '../anchors/anchors.component';

/** Layout of an article: the content projected as `[docs-article]`, the improvement callout and the anchors. */
@Component({
    selector: 'docs-component-viewer-wrapper',
    imports: [
        DocsAnchorsComponent,
        KbqDividerModule,
        KbqLink
    ],
    template: `
        <div class="docs-component-viewer__article">
            <ng-content select="[docs-article]" />

            <kbq-divider class="docs-article__divider" />

            <div class="kbq-callout kbq-callout_contrast">
                <div class="kbq-callout__header">
                    {{ t('improvementSuggestions') }}
                </div>

                <!-- prettier-ignore -->
                <div class="kbq-callout__content kbq-docs-element-last-child-margin-bottom-0">
                    @if (isRuLocale()) {
                        Если вы нашли ошибку или хотите доработать статью,
                        <a size="big" href="https://github.com/koobiq/angular-components/issues/new/choose" kbqLink>создайте запрос на&nbsp;GitHub</a>.
                    } @else {
                        If you found a mistake or want to improve the article,
                        <a size="big" href="https://github.com/koobiq/angular-components/issues/new/choose" kbqLink>create an issue on GitHub</a>.
                    }
                </div>
            </div>
        </div>

        @if (withAnchors()) {
            <div class="docs-component-viewer__sticky-wrapper">
                <docs-anchors headerSelectors=".docs-header-link" />
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'docs-component-overview',
        '[class.docs-component-overview_with-anchors]': 'withAnchors()'
    }
})
export class DocsComponentViewerWrapperComponent extends DocsLocaleState {
    /** Whether the article is accompanied by the anchors of its headings. */
    readonly withAnchors = input(true);

    private readonly anchors = viewChild(DocsAnchorsComponent);

    /** Builds the anchors from the rendered headings and scrolls to the one in the URL fragment. */
    scrollToSelectedContentSection(): void {
        this.anchors()?.setScrollPosition();
    }

    /** Scrolls an element of the article to the top of the page, the way a link to a heading does. */
    scrollToElement(target: HTMLElement): void {
        this.anchors()?.scrollToElement(target);
    }
}
