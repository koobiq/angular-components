import { NgModule } from '@angular/core';
import { TabsActionbarExample } from './tabs-actionbar/tabs-actionbar-example';
import { TabsActiveTabIdExample } from './tabs-active-tab-id/tabs-active-tab-id-example';
import { TabsActiveTabIndexExample } from './tabs-active-tab-index/tabs-active-tab-index-example';
import { TabsAddTabExample } from './tabs-add-tab/tabs-add-tab-example';
import { TabsAddTabVerticalExample } from './tabs-add-tab-vertical/tabs-add-tab-vertical-example';
import { TabsCustomLabelExample } from './tabs-custom-label/tabs-custom-label-example';
import { TabsDisabledExample } from './tabs-disabled/tabs-disabled-example';
import { TabsEmptyLabelExample } from './tabs-empty-label/tabs-empty-label-example';
import { TabsNavBarOverviewExample } from './tabs-nav-bar-overview/tabs-nav-bar-overview-example';
import { TabsOverviewExample } from './tabs-overview/tabs-overview-example';
import { TabsStateSavingExample } from './tabs-state-saving/tabs-state-saving-example';
import { TabsStretchExample } from './tabs-stretch/tabs-stretch-example';
import { TabsTabActionExample } from './tabs-tab-action/tabs-tab-action-example';
import { TabsTabActionVerticalExample } from './tabs-tab-action-vertical/tabs-tab-action-vertical-example';
import { TabsUnderlinedExample } from './tabs-underlined/tabs-underlined-example';
import { TabsVerticalExample } from './tabs-vertical/tabs-vertical-example';
import { TabsVerticalIconsExample } from './tabs-vertical-icons/tabs-vertical-icons-example';
import { TabsWithScrollExample } from './tabs-with-scroll/tabs-with-scroll-example';
import { TabsWithScrollVerticalExample } from './tabs-with-scroll-vertical/tabs-with-scroll-vertical-example';

export {
    TabsActionbarExample,
    TabsActiveTabIdExample,
    TabsActiveTabIndexExample,
    TabsAddTabExample,
    TabsAddTabVerticalExample,
    TabsCustomLabelExample,
    TabsDisabledExample,
    TabsEmptyLabelExample,
    TabsNavBarOverviewExample,
    TabsOverviewExample,
    TabsStateSavingExample,
    TabsStretchExample,
    TabsTabActionExample,
    TabsTabActionVerticalExample,
    TabsUnderlinedExample,
    TabsVerticalExample,
    TabsVerticalIconsExample,
    TabsWithScrollExample,
    TabsWithScrollVerticalExample
};

const EXAMPLES = [
    TabsActiveTabIdExample,
    TabsActiveTabIndexExample,
    TabsActionbarExample,
    TabsAddTabExample,
    TabsAddTabVerticalExample,
    TabsCustomLabelExample,
    TabsDisabledExample,
    TabsEmptyLabelExample,
    TabsNavBarOverviewExample,
    TabsOverviewExample,
    TabsStateSavingExample,
    TabsStretchExample,
    TabsTabActionExample,
    TabsTabActionVerticalExample,
    TabsUnderlinedExample,
    TabsVerticalExample,
    TabsVerticalIconsExample,
    TabsWithScrollExample,
    TabsWithScrollVerticalExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class TabsExamplesModule {}
