import { NgModule } from '@angular/core';
import { MarkdownArticleExample } from './markdown-article/markdown-article-example';
import { MarkdownCodeExample } from './markdown-code/markdown-code-example';
import { MarkdownCodeBlockExample } from './markdown-code-block/markdown-code-block-example';
import { MarkdownContainerExample } from './markdown-container/markdown-container-example';
import { MarkdownDividerExample } from './markdown-divider/markdown-divider-example';
import { MarkdownHeadersCombinationsExample } from './markdown-headers-combinations/markdown-headers-combinations-example';
import { MarkdownHotKeysExample } from './markdown-hot-keys/markdown-hot-keys-example';
import { MarkdownImageExample } from './markdown-image/markdown-image-example';
import { MarkdownLineBreakExample } from './markdown-line-break/markdown-line-break-example';
import { MarkdownLineBreakWithMarkdownTextInputExample } from './markdown-line-break-with-markdown-text-input/markdown-line-break-with-markdown-text-input-example';
import { MarkdownLinkExample } from './markdown-link/markdown-link-example';
import { MarkdownListExample } from './markdown-list/markdown-list-example';
import { MarkdownOverviewExample } from './markdown-overview/markdown-overview-example';
import { MarkdownParagraphExample } from './markdown-paragraph/markdown-paragraph-example';
import { MarkdownPreparedHtmlExample } from './markdown-prepared-html/markdown-prepared-html-example';
import { MarkdownQuoteExample } from './markdown-quote/markdown-quote-example';
import { MarkdownQuoteNestedExample } from './markdown-quote-nested/markdown-quote-nested-example';
import { MarkdownQuoteParagraphsExample } from './markdown-quote-paragraphs/markdown-quote-paragraphs-example';
import { MarkdownSelectionExample } from './markdown-selection/markdown-selection-example';
import { MarkdownSizesExample } from './markdown-sizes/markdown-sizes-example';
import { MarkdownTableExample } from './markdown-table/markdown-table-example';
import { MarkdownTableEdgeExample } from './markdown-table-edge/markdown-table-edge-example';
import { MarkdownTableFullWidthExample } from './markdown-table-full-width/markdown-table-full-width-example';

export {
    MarkdownArticleExample,
    MarkdownCodeBlockExample,
    MarkdownCodeExample,
    MarkdownContainerExample,
    MarkdownDividerExample,
    MarkdownHeadersCombinationsExample,
    MarkdownHotKeysExample,
    MarkdownImageExample,
    MarkdownLineBreakExample,
    MarkdownLineBreakWithMarkdownTextInputExample,
    MarkdownLinkExample,
    MarkdownListExample,
    MarkdownOverviewExample,
    MarkdownParagraphExample,
    MarkdownPreparedHtmlExample,
    MarkdownQuoteExample,
    MarkdownQuoteNestedExample,
    MarkdownQuoteParagraphsExample,
    MarkdownSelectionExample,
    MarkdownSizesExample,
    MarkdownTableEdgeExample,
    MarkdownTableExample,
    MarkdownTableFullWidthExample
};

const EXAMPLES = [
    MarkdownSizesExample,
    MarkdownContainerExample,
    MarkdownArticleExample,
    MarkdownCodeBlockExample,
    MarkdownCodeExample,
    MarkdownDividerExample,
    MarkdownHeadersCombinationsExample,
    MarkdownOverviewExample,
    MarkdownHotKeysExample,
    MarkdownImageExample,
    MarkdownLineBreakExample,
    MarkdownLineBreakWithMarkdownTextInputExample,
    MarkdownLinkExample,
    MarkdownListExample,
    MarkdownParagraphExample,
    MarkdownPreparedHtmlExample,
    MarkdownQuoteExample,
    MarkdownQuoteParagraphsExample,
    MarkdownQuoteNestedExample,
    MarkdownSelectionExample,
    MarkdownTableEdgeExample,
    MarkdownTableExample,
    MarkdownTableFullWidthExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class MarkdownExamplesModule {}
