import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Markdown table
 */
@Component({
    selector: 'markdown-table-example',
    imports: [KbqMarkdown, FormsModule, KbqButtonToggleModule],
    templateUrl: './markdown-table-example.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownTableExample {
    readonly markdownSource = signal(
        '| Default    | Left align | Center align | Right align |\n| ---------- | :--------- | :----------: | ----------: |\n| Babable    | Zillya     |    ClamAV    |     Acronis |\n| Cybereason | McAfee     |    Cyren     |       Zoner |\n| ESET NOD32 | Alibaba    |    eScan     |      Dr.Web |'
    );
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly size = signal<KbqMarkdownSize>('normal');
}
