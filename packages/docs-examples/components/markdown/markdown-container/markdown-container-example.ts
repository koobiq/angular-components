import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqOverflowShadowContainer, KbqOverflowShadowTop } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Container-aware Markdown headings */
@Component({
    selector: 'markdown-container-example',
    imports: [
        KbqFormFieldModule,
        KbqMarkdown,
        KbqSlider,
        KbqScrollbarViewport,
        KbqOverflowShadowContainer,
        KbqOverflowShadowTop,
        FormsModule,
        KbqButtonToggleModule
    ],
    template: `
        <div class="example-markdown-container">
            <header class="example-markdown-controls" [kbqOverflowShadowTop]="articleScroll">
                <kbq-button-toggle-group
                    class="kbq-layout-margin-bottom-l"
                    [aria-label]="t().sizeLabel"
                    [(ngModel)]="size"
                >
                    <kbq-button-toggle value="normal">Normal</kbq-button-toggle>
                    <kbq-button-toggle value="big">Big</kbq-button-toggle>
                </kbq-button-toggle-group>
                <kbq-form-field class="example-markdown-width">
                    <kbq-label>
                        <span>{{ t().width }}</span>
                        <output aria-hidden="true">{{ formatWidth(width()) }}</output>
                    </kbq-label>
                    <kbq-slider
                        [min]="320"
                        [max]="650"
                        [step]="1"
                        [marks]="widthMarks"
                        [displayWith]="formatWidth"
                        [(value)]="width"
                    />
                </kbq-form-field>
            </header>
            <div
                #articleScroll="kbqOverflowShadowContainer"
                class="example-markdown-scrollbar"
                kbqOverflowShadowContainer
                kbqScrollbarViewport
                role="region"
                tabindex="0"
                [attr.aria-label]="t().articleLabel"
            >
                <div class="example-markdown-content">
                    <kbq-markdown
                        class="example-markdown-article"
                        [size]="size()"
                        [style.inline-size.px]="width()"
                        [markdownText]="t().article"
                    />
                </div>
            </div>
        </div>
    `,
    styleUrl: './markdown-container-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownContainerExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly markdownSource = computed(() => this.t().article);
    protected readonly width = signal(600);
    protected readonly size = signal<KbqMarkdownSize>('big');

    protected readonly formatWidth = (value: number): string => `${value} px`;
    protected readonly widthMarks = [{ value: 480, label: this.formatWidth(480) }];
}
