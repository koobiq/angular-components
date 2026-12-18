import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { DEV_QUOTE_TRANSLATIONS } from './l10n';

@Component({
    selector: 'dev-markdown-quote-nested',
    imports: [KbqMarkdown, FormsModule, KbqButtonToggleModule],
    templateUrl: './markdown-quote-nested-example.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevMarkdownQuoteNested {
    protected readonly t = injectTranslation(DEV_QUOTE_TRANSLATIONS);
    protected readonly size = signal<KbqMarkdownSize>('normal');
}
