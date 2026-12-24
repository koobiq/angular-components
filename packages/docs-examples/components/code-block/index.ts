import { NgModule } from '@angular/core';
import { CodeBlockHeaderPinnedExample } from './code-block-header-pinned/code-block-header-pinned-example';
import { CodeBlockLineNumbersExample } from './code-block-line-numbers/code-block-line-numbers-example';
import { CodeBlockOverviewExample } from './code-block-overview/code-block-overview-example';
import { CodeBlockWithCustomLocaleConfigurationExample } from './code-block-with-custom-locale-configuration/code-block-with-custom-locale-configuration-example';
import { CodeBlockWithFilledExample } from './code-block-with-filled/code-block-with-filled-example';
import { CodeBlockWithLineLinkExample } from './code-block-with-line-link/code-block-with-line-link-example';
import { CodeBlockWithLineSelectionExample } from './code-block-with-line-selection/code-block-with-line-selection-example';
import { CodeBlockWithLinkExample } from './code-block-with-link/code-block-with-link-example';
import { CodeBlockWithMarksExample } from './code-block-with-marks/code-block-with-marks-example';
import { CodeBlockWithMaxHeightExample } from './code-block-with-max-height/code-block-with-max-height-example';
import { CodeBlockWithNoBorderExample } from './code-block-with-no-border/code-block-with-no-border-example';
import { CodeBlockWithSoftWrapExample } from './code-block-with-soft-wrap/code-block-with-soft-wrap-example';
import { CodeBlockWithTabsExample } from './code-block-with-tabs/code-block-with-tabs-example';
import { CodeBlockWithTabsAndShadowExample } from './code-block-with-tabs-and-shadow/code-block-with-tabs-and-shadow-example';

export {
    CodeBlockHeaderPinnedExample,
    CodeBlockLineNumbersExample,
    CodeBlockOverviewExample,
    CodeBlockWithCustomLocaleConfigurationExample,
    CodeBlockWithFilledExample,
    CodeBlockWithLineLinkExample,
    CodeBlockWithLineSelectionExample,
    CodeBlockWithLinkExample,
    CodeBlockWithMarksExample,
    CodeBlockWithMaxHeightExample,
    CodeBlockWithNoBorderExample,
    CodeBlockWithSoftWrapExample,
    CodeBlockWithTabsAndShadowExample,
    CodeBlockWithTabsExample
};

const EXAMPLES = [
    CodeBlockWithSoftWrapExample,
    CodeBlockWithTabsExample,
    CodeBlockWithMaxHeightExample,
    CodeBlockWithFilledExample,
    CodeBlockWithNoBorderExample,
    CodeBlockOverviewExample,
    CodeBlockLineNumbersExample,
    CodeBlockWithMarksExample,
    CodeBlockWithLineSelectionExample,
    CodeBlockWithLineLinkExample,
    CodeBlockWithCustomLocaleConfigurationExample,
    CodeBlockWithTabsAndShadowExample,
    CodeBlockWithLinkExample,
    CodeBlockHeaderPinnedExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class CodeBlockExamplesModule {}
