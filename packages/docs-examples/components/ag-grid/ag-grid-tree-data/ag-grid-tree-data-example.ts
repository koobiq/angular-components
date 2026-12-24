import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { AgGridModule } from 'ag-grid-angular';
import { AllCommunityModule, type ColDef, type GetRowIdFunc, ModuleRegistry } from 'ag-grid-community';
import {
    KBQ_AG_GRID_COLUMN_MENU_LABELS,
    type KbqAgGridColumnMenuLabels,
    KbqAgGridThemeModule
} from '@koobiq/ag-grid-angular-theme';
import { KbqLink } from '@koobiq/components/link';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { ExampleIncidentBadge, ExampleIncidentBadgeCell } from '../incident-cells';
import { exampleGetIncidents, type ExampleSecurityIncident, type ExampleSeverity } from '../security-incidents';
import { TRANSLATIONS } from './l10n';

ModuleRegistry.registerModules([AllCommunityModule]);

type IncidentRow = Pick<ExampleSecurityIncident, 'id' | 'severity'> &
    Partial<Pick<ExampleSecurityIncident, 'event' | 'status' | 'affectedHost'>> & { parentId?: string };

const severityOrder: ExampleSeverity[] = ['Critical', 'High', 'Medium', 'Low'];

/**
 * @title AG Grid with `KbqAgGridTreeData` directive
 */
@Component({
    selector: 'ag-grid-tree-data-example',
    imports: [AgGridModule, KbqAgGridThemeModule, KbqLink, ExampleIncidentBadge],
    template: `
        <ng-template #branchLabel let-row let-expanded="expanded">
            <button kbqLink type="button" [attr.aria-expanded]="expanded" (click)="tree.setExpanded(row.id, !expanded)">
                <example-incident-badge compact [value]="row.severity" />
            </button>
        </ng-template>

        <ag-grid-angular
            #tree="kbqAgGridTreeData"
            kbqAgGridTheme
            kbqAgGridThemeDisableCellFocusStyles
            kbqAgGridSettingsMenu
            [style.height.px]="300"
            [kbqAgGridSettingsMenuLabels]="t().settingsMenu"
            [kbqAgGridTreeData]="getParentId"
            [kbqAgGridTreeDataBranchLabelTemplate]="branchLabel"
            [getRowId]="getRowId"
            [rowData]="rowData"
            [rowSelection]="{ mode: 'multiRow' }"
            [columnDefs]="columnDefs()"
            (gridReady)="tree.setExpanded('severity-Critical', true)"
        />
    `,
    providers: [
        {
            provide: KBQ_AG_GRID_COLUMN_MENU_LABELS,
            useFactory: () => {
                const translation = injectTranslation(TRANSLATIONS);

                return new Proxy(translation().columnMenu, {
                    get: (_labels, key: keyof KbqAgGridColumnMenuLabels) => translation().columnMenu[key]
                });
            }
        }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgGridTreeDataExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly columnDefs = computed<ColDef<IncidentRow>[]>(() => {
        const { id, event, status, affectedHost } = this.t().headers;

        return [
            {
                colId: 'incident',
                headerName: id,
                valueGetter: ({ data }) => (data?.parentId ? data.id : data?.severity),
                type: 'kbqTreeData',
                lockVisible: true,
                minWidth: 180
            },
            { field: 'event', headerName: event, width: 220 },
            { field: 'status', headerName: status, cellRenderer: ExampleIncidentBadgeCell },
            { field: 'affectedHost', headerName: affectedHost, width: 220 }
        ];
    });
    protected readonly rowData: IncidentRow[] = [
        ...severityOrder.map((severity) => ({ id: `severity-${severity}`, severity })),
        ...exampleGetIncidents(0, 24).map((incident) => ({ ...incident, parentId: `severity-${incident.severity}` }))
    ];

    protected readonly getRowId: GetRowIdFunc<IncidentRow> = ({ data }) => data.id;

    protected readonly getParentId = (row: IncidentRow) => row.parentId;
}
