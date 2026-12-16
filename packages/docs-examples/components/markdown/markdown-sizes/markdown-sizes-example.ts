import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqOverflowShadowContainer, KbqOverflowShadowTop } from '@koobiq/components/core';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Markdown sizes */
@Component({
    selector: 'markdown-sizes-example',
    imports: [
        FormsModule,
        KbqButtonToggleModule,
        KbqMarkdown,
        KbqScrollbarViewport,
        KbqOverflowShadowContainer,
        KbqOverflowShadowTop
    ],
    template: `
        <div class="example-markdown-sizes">
            <header class="example-markdown-controls" [kbqOverflowShadowTop]="articleScroll">
                <kbq-button-toggle-group [aria-label]="t().sizeLabel" [(ngModel)]="size">
                    <kbq-button-toggle value="normal">Normal</kbq-button-toggle>
                    <kbq-button-toggle value="big">Big</kbq-button-toggle>
                </kbq-button-toggle-group>
            </header>
            <div
                #articleScroll="kbqOverflowShadowContainer"
                class="example-markdown-article"
                kbqOverflowShadowContainer
                kbqScrollbarViewport
                role="region"
                tabindex="0"
                [attr.aria-label]="t().articleLabel"
            >
                <div class="example-markdown-content">
                    <kbq-markdown [size]="size()" [markdownText]="t().article" />
                </div>
            </div>
        </div>
    `,
    styleUrl: './markdown-sizes-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownSizesExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly markdownSource = computed(() => this.t().article);
    protected readonly size = signal<KbqMarkdownSize>('normal');
}
