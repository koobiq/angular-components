import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { KbqFormField, KbqLabel } from '@koobiq/components/form-field';
import { KbqInlineEdit, KbqInlineEditText } from '@koobiq/components/inline-edit';
import { KbqInput } from '@koobiq/components/input';
import { E2eInlineEditStates } from '../../components/inline-edit/e2e';
import { InlineEditExamplesModule } from '../../docs-examples/components/inline-edit';
import { DevThemeToggle } from '../theme-toggle';

/** Sample of `kbqInlineEditText` on the input, with `formControlName` on that input. */
@Component({
    selector: 'dev-inline-edit-text-directive',
    imports: [ReactiveFormsModule, KbqFormField, KbqLabel, KbqInput, KbqInlineEdit, KbqInlineEditText],
    template: `
        <form [formGroup]="form">
            <kbq-inline-edit>
                <kbq-label>Имя</kbq-label>
                <kbq-form-field>
                    <input kbqInput kbqInlineEditText formControlName="name" placeholder="Имя" />
                </kbq-form-field>
            </kbq-inline-edit>
        </form>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class DevInlineEditTextDirective {
    readonly form = new FormGroup({
        name: new FormControl('Alpha', { nonNullable: true })
    });
}

@Component({
    selector: 'dev-examples',
    imports: [InlineEditExamplesModule, DevInlineEditTextDirective],
    template: `
        <dev-inline-edit-text-directive />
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
