import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { ActionsPanelCollapsibleButtonsExample } from 'packages/docs-examples/components/actions-panel';
import { OverflowItemsExamplesModule } from 'packages/docs-examples/components/overflow-items';
import { TopBarActionsExample } from 'packages/docs-examples/components/top-bar';

@Component({
    selector: 'dev-examples',
    imports: [
        ActionsPanelCollapsibleButtonsExample,
        OverflowItemsExamplesModule,
        TopBarActionsExample
    ],
    template: `
        <actions-panel-collapsible-buttons-example />
        <hr />
        <top-bar-actions-example />
        <hr />
        <overflow-items-with-vertical-orientation-example />
        <hr />
        <overflow-items-overview-example />
        <hr />
        <overflow-items-with-always-visible-item-example />
        <hr />
        <overflow-items-with-order-example />
        <hr />
        <overflow-items-justify-content-example />
        <hr />
        <overflow-items-as-clamped-list-example />
        <hr />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevDocsExamples {}

@Component({
    selector: 'dev-app',
    imports: [
        DevDocsExamples
    ],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DevApp {}
