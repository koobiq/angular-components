import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Markdown headers
 */
@Component({
    selector: 'markdown-overview-example',
    imports: [KbqMarkdown, FormsModule, KbqButtonToggleModule],
    templateUrl: './markdown-overview-example.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownOverviewExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly markdownSource = computed(() => this.t().overview);
    protected readonly size = signal<KbqMarkdownSize>('normal');
}
