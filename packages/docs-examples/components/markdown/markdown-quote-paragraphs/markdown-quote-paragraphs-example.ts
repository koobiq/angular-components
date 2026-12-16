import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Blockquote with multiple paragraphs
 */
@Component({
    selector: 'markdown-quote-paragraphs-example',
    imports: [KbqMarkdown, FormsModule, KbqButtonToggleModule],
    templateUrl: './markdown-quote-paragraphs-example.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownQuoteParagraphsExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly markdownSource = computed(() => this.t().quote);
    protected readonly size = signal<KbqMarkdownSize>('normal');
}
