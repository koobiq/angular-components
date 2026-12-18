import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { KbqMarkdown } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Horizontal scrolling in a Markdown table */
@Component({
    selector: 'markdown-table-scroll-example',
    imports: [KbqMarkdown],
    template: `
        <kbq-markdown [markdownText]="t().article" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownTableScrollExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly markdownSource = computed(() => this.t().article);
}
