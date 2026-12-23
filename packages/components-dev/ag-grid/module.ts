import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import {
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
} from 'packages/docs-examples/components/ag-grid';
import { DevThemeToggle } from '../theme-toggle';

@Component({
    selector: 'dev-examples',
    imports: [
        AgGridSettingsMenuExample,
        AgGridRowDetailExample,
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
        AgGridLoadErrorExample,
        AgGridLoadTextExample
    ],
    template: `
        <ag-grid-load-error-example />
        <hr />
        <ag-grid-load-text-example />
        <hr />
        <ag-grid-settings-menu-example />
        <hr />
        <ag-grid-row-detail-example />
        <hr />
        <ag-grid-loading-overlay-example />
        <hr />
        <ag-grid-skeleton-cell-renderer-example />
        <hr />
        <ag-grid-infinite-selection-example />
        <hr />
        <ag-grid-external-filter-state-example />
        <hr />
        <ag-grid-quick-filter-state-example />
        <hr />
        <ag-grid-filter-state-example />
        <hr />
        <ag-grid-column-state-example />
        <hr />
        <ag-grid-row-selection-state-example />
        <hr />
        <ag-grid-row-focus-state-example />
        <hr />
        <ag-grid-overview-example />
        <hr />
        <ag-grid-row-dragging-example />
        <hr />
        <ag-grid-row-group-example />
        <hr />
        <ag-grid-tree-data-example />
        <hr />
        <ag-grid-copy-selected-example />
        <hr />
        <ag-grid-export-example />
        <hr />
        <ag-grid-status-bar-example />
        <hr />
        <ag-grid-row-actions-example />
        <hr />
        <ag-grid-and-actions-panel-example />
        <hr />
        <ag-grid-and-content-panel-example />
        <hr />
        <ag-grid-long-cell-content-example />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevDocsExamples {}

@Component({
    selector: 'dev-app',
    imports: [DevDocsExamples, DevThemeToggle],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DevApp {}
