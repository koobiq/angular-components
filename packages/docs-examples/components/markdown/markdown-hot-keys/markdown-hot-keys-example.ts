import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Keyboard keys and shortcuts
 */
@Component({
    selector: 'markdown-hot-keys-example',
    imports: [KbqMarkdown, FormsModule, KbqButtonToggleModule],
    templateUrl: './markdown-hot-keys-example.html',
    styleUrl: './markdown-hot-keys-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownHotKeysExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly markdownSource = computed(() => [
            this.t().article,
            `#### ${this.t().wrappingLabel}`,
            this.t().wrapping,
            `#### ${this.t().tableLabel}`,
            this.t().table
        ].join('\n\n'));
    protected readonly size = signal<KbqMarkdownSize>('normal');
}
