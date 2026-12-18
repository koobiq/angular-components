import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from 'packages/docs-examples/components/markdown/markdown-hot-keys/l10n';
import { DEV_HOT_KEYS_TRANSLATIONS } from './l10n';

@Component({
    selector: 'dev-markdown-hot-keys',
    imports: [KbqMarkdown, FormsModule, KbqButtonToggleModule],
    templateUrl: './markdown-hot-keys-example.html',
    styleUrl: './markdown-hot-keys-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevMarkdownHotKeys {
    protected readonly t = injectTranslation(DEV_HOT_KEYS_TRANSLATIONS);
    protected readonly shortcuts = injectTranslation(TRANSLATIONS);
    protected readonly size = signal<KbqMarkdownSize>('normal');
}
