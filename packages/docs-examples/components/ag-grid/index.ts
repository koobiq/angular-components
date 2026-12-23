import { NgModule } from '@angular/core';
import { AgGridAndActionsPanelExample } from './ag-grid-and-actions-panel/ag-grid-and-actions-panel-example';
import { AgGridAndContentPanelExample } from './ag-grid-and-content-panel/ag-grid-and-content-panel-example';
import { AgGridColumnStateExample } from './ag-grid-column-state/ag-grid-column-state-example';
import { AgGridCopySelectedExample } from './ag-grid-copy-selected/ag-grid-copy-selected-example';
import { AgGridExportExample } from './ag-grid-export/ag-grid-export-example';
import { AgGridExternalFilterStateExample } from './ag-grid-external-filter-state/ag-grid-external-filter-state-example';
import { AgGridFilterStateExample } from './ag-grid-filter-state/ag-grid-filter-state-example';
import { AgGridInfiniteSelectionExample } from './ag-grid-infinite-selection/ag-grid-infinite-selection-example';
import { AgGridLoadErrorExample } from './ag-grid-load-error/ag-grid-load-error-example';
import { AgGridLoadTextExample } from './ag-grid-load-text/ag-grid-load-text-example';
import { AgGridLoadingOverlayExample } from './ag-grid-loading-overlay/ag-grid-loading-overlay-example';
import { AgGridLongCellContentExample } from './ag-grid-long-cell-content/ag-grid-long-cell-content-example';
import { AgGridOverviewExample } from './ag-grid-overview/ag-grid-overview-example';
import { AgGridQuickFilterStateExample } from './ag-grid-quick-filter-state/ag-grid-quick-filter-state-example';
import { AgGridRowActionsExample } from './ag-grid-row-actions/ag-grid-row-actions-example';
import { AgGridRowDetailExample } from './ag-grid-row-detail/ag-grid-row-detail-example';
import { AgGridRowDraggingExample } from './ag-grid-row-dragging/ag-grid-row-dragging-example';
import { AgGridRowFocusStateExample } from './ag-grid-row-focus-state/ag-grid-row-focus-state-example';
import { AgGridRowGroupExample } from './ag-grid-row-group/ag-grid-row-group-example';
import { AgGridRowSelectionStateExample } from './ag-grid-row-selection-state/ag-grid-row-selection-state-example';
import { AgGridSettingsMenuExample } from './ag-grid-settings-menu/ag-grid-settings-menu-example';
import { AgGridSkeletonCellRendererExample } from './ag-grid-skeleton-cell-renderer/ag-grid-skeleton-cell-renderer-example';
import { AgGridStatusBarExample } from './ag-grid-status-bar/ag-grid-status-bar-example';
import { AgGridTreeDataExample } from './ag-grid-tree-data/ag-grid-tree-data-example';

export {
    AgGridAndActionsPanelExample,
    AgGridAndContentPanelExample,
    AgGridColumnStateExample,
    AgGridCopySelectedExample,
    AgGridExportExample,
    AgGridExternalFilterStateExample,
    AgGridFilterStateExample,
    AgGridInfiniteSelectionExample,
    AgGridLoadErrorExample,
    AgGridLoadingOverlayExample,
    AgGridLoadTextExample,
    AgGridLongCellContentExample,
    AgGridOverviewExample,
    AgGridQuickFilterStateExample,
    AgGridRowActionsExample,
    AgGridRowDetailExample,
    AgGridRowDraggingExample,
    AgGridRowFocusStateExample,
    AgGridRowGroupExample,
    AgGridRowSelectionStateExample,
    AgGridSettingsMenuExample,
    AgGridSkeletonCellRendererExample,
    AgGridStatusBarExample,
    AgGridTreeDataExample
};

const EXAMPLES = [
    AgGridSettingsMenuExample,
    AgGridOverviewExample,
    AgGridRowDraggingExample,
    AgGridRowGroupExample,
    AgGridTreeDataExample,
    AgGridCopySelectedExample,
    AgGridExportExample,
    AgGridStatusBarExample,
    AgGridRowActionsExample,
    AgGridColumnStateExample,
    AgGridFilterStateExample,
    AgGridQuickFilterStateExample,
    AgGridExternalFilterStateExample,
    AgGridRowSelectionStateExample,
    AgGridRowFocusStateExample,
    AgGridLoadingOverlayExample,
    AgGridSkeletonCellRendererExample,
    AgGridInfiniteSelectionExample,
    AgGridAndActionsPanelExample,
    AgGridAndContentPanelExample,
    AgGridLongCellContentExample,
    AgGridRowDetailExample,
    AgGridLoadErrorExample,
    AgGridLoadTextExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class AgGridExamplesModule {}
