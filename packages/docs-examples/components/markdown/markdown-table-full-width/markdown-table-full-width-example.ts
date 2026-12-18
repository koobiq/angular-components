import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { KbqMarkdown } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Full-width Markdown table */
@Component({
    selector: 'markdown-table-full-width-example',
    imports: [KbqMarkdown],
    template: `
        <kbq-markdown [markdownText]="t().article" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownTableFullWidthExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly markdownSource = computed(() => this.t().article);
}
