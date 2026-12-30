import { NgModule } from '@angular/core';
import { ActionsPanelAdaptiveExample } from './actions-panel-adaptive/actions-panel-adaptive-example';
import { ActionsPanelCloseExample } from './actions-panel-close/actions-panel-close-example';
import { ActionsPanelCollapsibleButtonsExample } from './actions-panel-collapsible-buttons/actions-panel-collapsible-buttons-example';
import { ActionsPanelCustomCounterExample } from './actions-panel-custom-counter/actions-panel-custom-counter-example';
import { ActionsPanelGlobalExample } from './actions-panel-global/actions-panel-global-example';
import { ActionsPanelOverviewExample } from './actions-panel-overview/actions-panel-overview-example';
import { ActionsPanelWithDropdownAndPopoverExample } from './actions-panel-with-dropdown-and-popover/actions-panel-with-dropdown-and-popover-example';

export {
    ActionsPanelAdaptiveExample,
    ActionsPanelCloseExample,
    ActionsPanelCollapsibleButtonsExample,
    ActionsPanelCustomCounterExample,
    ActionsPanelGlobalExample,
    ActionsPanelOverviewExample,
    ActionsPanelWithDropdownAndPopoverExample
};

const EXAMPLES = [
    ActionsPanelAdaptiveExample,
    ActionsPanelCloseExample,
    ActionsPanelCollapsibleButtonsExample,
    ActionsPanelCustomCounterExample,
    ActionsPanelGlobalExample,
    ActionsPanelOverviewExample,
    ActionsPanelWithDropdownAndPopoverExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class ActionsPanelExamplesModule {}
