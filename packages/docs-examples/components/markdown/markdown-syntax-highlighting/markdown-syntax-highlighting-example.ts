import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
    KbqCodeBlock,
    type KbqCodeBlockFile,
    kbqCodeBlockHighlightJsConfigProvider
} from '@koobiq/components/code-block';
import { KbqMarkdown } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Markdown with syntax highlighting */
@Component({
    selector: 'markdown-syntax-highlighting-example',
    imports: [KbqMarkdown, KbqCodeBlock],
    template: `
        <kbq-markdown class="kbq-layout-margin-bottom-l" [markdownText]="t().description" />
        <kbq-code-block [files]="files" />
    `,
    providers: [
        kbqCodeBlockHighlightJsConfigProvider({
            languages: {
                typescript: () => import('highlight.js/lib/languages/typescript')
            }
        })
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownSyntaxHighlightingExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly files: KbqCodeBlockFile[] = [
        {
            language: 'typescript',
            content: `function readingTime(wordCount: number): number {
    return Math.ceil(wordCount / 200);
}`
        }
    ];
}
