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
import { MarkdownQuoteExample } from './markdown-quote/markdown-quote-example';
import { MarkdownSelectionExample } from './markdown-selection/markdown-selection-example';
import { MarkdownSizesExample } from './markdown-sizes/markdown-sizes-example';
import { MarkdownSyntaxHighlightingExample } from './markdown-syntax-highlighting/markdown-syntax-highlighting-example';
import { MarkdownTableExample } from './markdown-table/markdown-table-example';
import { MarkdownTableEdgeExample } from './markdown-table-edge/markdown-table-edge-example';
import { MarkdownTableFullWidthExample } from './markdown-table-full-width/markdown-table-full-width-example';
import { MarkdownTableScrollExample } from './markdown-table-scroll/markdown-table-scroll-example';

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
    MarkdownQuoteExample,
    MarkdownSelectionExample,
    MarkdownSizesExample,
    MarkdownSyntaxHighlightingExample,
    MarkdownTableEdgeExample,
    MarkdownTableExample,
    MarkdownTableFullWidthExample,
    MarkdownTableScrollExample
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
    MarkdownQuoteExample,
    MarkdownSelectionExample,
    MarkdownSyntaxHighlightingExample,
    MarkdownTableEdgeExample,
    MarkdownTableExample,
    MarkdownTableFullWidthExample,
    MarkdownTableScrollExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class MarkdownExamplesModule {}
