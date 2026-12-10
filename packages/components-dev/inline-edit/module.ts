import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { E2eInlineEditStates } from '../../components/inline-edit/e2e';
import { InlineEditExamplesModule } from '../../docs-examples/components/inline-edit';
import { DevThemeToggle } from '../theme-toggle';

@Component({
    selector: 'dev-examples',
    imports: [InlineEditExamplesModule],
    template: `
        <inline-edit-overview-example />
        <inline-edit-unfilled-example />
        <inline-edit-menu-example />
        <inline-edit-disabled-example />
        <inline-edit-horizontal-list-example />
        <inline-edit-on-clean-example />
        <inline-edit-validation-example />
        <inline-edit-save-progress-example />
        <inline-edit-save-error-example />
        <inline-edit-save-invalid-items-example />
        <inline-edit-custom-handler-example />
        <inline-edit-vertical-list-example />
        <inline-edit-without-label-example />
        <inline-edit-controls-example />
        <inline-edit-presets-example />
        <inline-edit-preset-async-example />
        <inline-edit-select-basic-example />
        <inline-edit-select-multiline-example />
        <inline-edit-select-example />
        <inline-edit-editable-header-example />
        <inline-edit-customized-design-example />
        <inline-edit-date-time-example />
        <inline-edit-content-alignment-example />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevDocsExamples {}

@Component({
    selector: 'dev-app',
    imports: [
        DevDocsExamples,
        DevThemeToggle,
        E2eInlineEditStates
    ],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    providers: [],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DevApp {}
