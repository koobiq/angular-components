import { NgModule } from '@angular/core';
import { SidepanelCanCloseExample } from './sidepanel-can-close/sidepanel-can-close-example';
import { SidepanelDisableCloseExample } from './sidepanel-disable-close/sidepanel-disable-close-example';
import { SidepanelNormalModeExample } from './sidepanel-normal-mode/sidepanel-normal-mode-example';
import { SidepanelOverlayedExample } from './sidepanel-overlayed/sidepanel-overlayed-example';
import { SidepanelOverviewExample } from './sidepanel-overview/sidepanel-overview-example';
import { SidepanelResizableExample } from './sidepanel-resizable/sidepanel-resizable-example';
import { SidepanelSizesExample } from './sidepanel-sizes/sidepanel-sizes-example';
import { SidepanelStateSavingExample } from './sidepanel-state-saving/sidepanel-state-saving-example';
import { SidepanelWithCustomInjectorExample } from './sidepanel-with-custom-injector/sidepanel-with-custom-injector-example';
import { SidepanelWithDynamicConfigUpdateExample } from './sidepanel-with-dynamic-config-update/sidepanel-with-dynamic-config-update-example';

export {
    SidepanelCanCloseExample,
    SidepanelDisableCloseExample,
    SidepanelNormalModeExample,
    SidepanelOverlayedExample,
    SidepanelOverviewExample,
    SidepanelResizableExample,
    SidepanelSizesExample,
    SidepanelStateSavingExample,
    SidepanelWithCustomInjectorExample,
    SidepanelWithDynamicConfigUpdateExample
};

const EXAMPLES = [
    SidepanelOverviewExample,
    SidepanelNormalModeExample,
    SidepanelOverlayedExample,
    SidepanelResizableExample,
    SidepanelSizesExample,
    SidepanelStateSavingExample,
    SidepanelWithCustomInjectorExample,
    SidepanelWithDynamicConfigUpdateExample,
    SidepanelDisableCloseExample,
    SidepanelCanCloseExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class SidepanelExamplesModule {}
