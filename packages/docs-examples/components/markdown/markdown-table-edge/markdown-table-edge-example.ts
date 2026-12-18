import { ChangeDetectionStrategy, Component, computed, signal, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Table scrolling to the panel edges */
@Component({
    selector: 'markdown-table-edge-example',
    imports: [FormsModule, KbqButtonToggleModule, KbqMarkdown],
    template: `
        <kbq-button-toggle-group class="kbq-layout-margin-bottom-l" [aria-label]="t().sizeLabel" [(ngModel)]="size">
            <kbq-button-toggle value="normal">Normal</kbq-button-toggle>
            <kbq-button-toggle value="big">Big</kbq-button-toggle>
        </kbq-button-toggle-group>
        <div class="example-markdown-table-edge">
            <kbq-markdown [size]="size()" [markdownText]="t().article" />
        </div>
    `,
    styleUrl: './markdown-table-edge-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class MarkdownTableEdgeExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly markdownSource = computed(() => this.t().article);
    protected readonly size = signal<KbqMarkdownSize>('normal');
}
