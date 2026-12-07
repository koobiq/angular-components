import { NgModule } from '@angular/core';
import { SelectAddNewOptionExample } from './select-add-new-option/select-add-new-option-example';
import { SelectAutoHideScrollStrategyExample } from './select-auto-hide-scroll-strategy/select-auto-hide-scroll-strategy-example';
import { SelectCleanerWithDisabledExample } from './select-cleaner-with-disabled/select-cleaner-with-disabled-example';
import { SelectCustomMatcherExample } from './select-custom-matcher/select-custom-matcher-example';
import { SelectCustomOptionExample } from './select-custom-option/select-custom-option-example';
import { SelectCustomTagContentExample } from './select-custom-tag-content/select-custom-tag-content-example';
import { SelectCustomTriggerExample } from './select-custom-trigger/select-custom-trigger-example';
import { SelectDisabledExample } from './select-disabled/select-disabled-example';
import { SelectFooterExample } from './select-footer/select-footer-example';
import { SelectGroupsExample } from './select-groups/select-groups-example';
import { SelectGroupsLabelExample } from './select-groups-label/select-groups-label-example';
import { SelectHeightExample } from './select-height/select-height-example';
import { SelectIconExample } from './select-icon/select-icon-example';
import { SelectLoadingExample } from './select-loading/select-loading-example';
import { SelectLoadingErrorExample } from './select-loading-error/select-loading-error-example';
import { SelectLoadingErrorCustomExample } from './select-loading-error-custom/select-loading-error-custom-example';
import { SelectLocaleConfigurationExample } from './select-locale-configuration/select-locale-configuration-example';
import { SelectMultipleExample } from './select-multiple/select-multiple-example';
import { SelectNoVariantsExample } from './select-no-variants/select-no-variants-example';
import { SelectOverviewExample } from './select-overview/select-overview-example';
import { SelectPagingExample } from './select-paging/select-paging-example';
import { SelectPagingErrorExample } from './select-paging-error/select-paging-error-example';
import { SelectPreselectedValuesExample } from './select-preselected-values/select-preselected-values-example';
import { SelectPrioritizedSelectedExample } from './select-prioritized-selected/select-prioritized-selected-example';
import { SelectScrollingAndLayeringExample } from './select-scrolling-and-layering/select-scrolling-and-layering-example';
import { SelectScrollingAndLayeringPageExample } from './select-scrolling-and-layering-page/select-scrolling-and-layering-page-example';
import { SelectSearchExample } from './select-search/select-search-example';
import { SelectSelectAllExample } from './select-select-all/select-select-all-example';
import { SelectSelectAllLabelExample } from './select-select-all-label/select-select-all-label-example';
import { SelectTwoLineOptionExample } from './select-two-line-option/select-two-line-option-example';
import { SelectValidationExample } from './select-validation/select-validation-example';
import { SelectVirtualScrollExample } from './select-virtual-scroll/select-virtual-scroll-example';
import { SelectWithMultilineMatcherExample } from './select-with-multiline-matcher/select-with-multiline-matcher-example';
import { SelectWithPanelMinWidthExample } from './select-with-panel-min-width/select-with-panel-min-width-example';
import { SelectWithPanelWidthAutoExample } from './select-with-panel-width-auto/select-with-panel-width-auto-example';
import { SelectWithPanelWidthDefaultExample } from './select-with-panel-width-default/select-with-panel-width-default-example';
import { SelectWithPanelWidthFixedExample } from './select-with-panel-width-fixed/select-with-panel-width-fixed-example';

export {
    SelectAddNewOptionExample,
    SelectAutoHideScrollStrategyExample,
    SelectCleanerWithDisabledExample,
    SelectCustomMatcherExample,
    SelectCustomOptionExample,
    SelectCustomTagContentExample,
    SelectCustomTriggerExample,
    SelectDisabledExample,
    SelectFooterExample,
    SelectGroupsExample,
    SelectGroupsLabelExample,
    SelectHeightExample,
    SelectIconExample,
    SelectLoadingErrorCustomExample,
    SelectLoadingErrorExample,
    SelectLoadingExample,
    SelectLocaleConfigurationExample,
    SelectMultipleExample,
    SelectNoVariantsExample,
    SelectOverviewExample,
    SelectPagingErrorExample,
    SelectPagingExample,
    SelectPreselectedValuesExample,
    SelectPrioritizedSelectedExample,
    SelectScrollingAndLayeringExample,
    SelectScrollingAndLayeringPageExample,
    SelectSearchExample,
    SelectSelectAllExample,
    SelectSelectAllLabelExample,
    SelectTwoLineOptionExample,
    SelectValidationExample,
    SelectVirtualScrollExample,
    SelectWithMultilineMatcherExample,
    SelectWithPanelMinWidthExample,
    SelectWithPanelWidthAutoExample,
    SelectWithPanelWidthDefaultExample,
    SelectWithPanelWidthFixedExample
};

const EXAMPLES = [
    SelectAutoHideScrollStrategyExample,
    SelectCleanerWithDisabledExample,
    SelectDisabledExample,
    SelectOverviewExample,
    SelectMultipleExample,
    SelectSearchExample,
    SelectSelectAllExample,
    SelectLocaleConfigurationExample,
    SelectSelectAllLabelExample,
    SelectPreselectedValuesExample,
    SelectGroupsExample,
    SelectGroupsLabelExample,
    SelectHeightExample,
    SelectIconExample,
    SelectFooterExample,
    SelectValidationExample,
    SelectVirtualScrollExample,
    SelectWithPanelWidthDefaultExample,
    SelectCustomMatcherExample,
    SelectCustomOptionExample,
    SelectCustomTriggerExample,
    SelectCustomTagContentExample,
    SelectWithMultilineMatcherExample,
    SelectWithPanelWidthAutoExample,
    SelectWithPanelWidthFixedExample,
    SelectPrioritizedSelectedExample,
    SelectWithPanelMinWidthExample,
    SelectScrollingAndLayeringExample,
    SelectScrollingAndLayeringPageExample,
    SelectLoadingExample,
    SelectLoadingErrorExample,
    SelectNoVariantsExample,
    SelectAddNewOptionExample,
    SelectLoadingErrorCustomExample,
    SelectPagingExample,
    SelectPagingErrorExample,
    SelectTwoLineOptionExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class SelectExamplesModule {}
