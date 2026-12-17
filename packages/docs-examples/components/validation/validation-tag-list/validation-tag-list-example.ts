import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { ChangeDetectionStrategy, Component, inject, type OnInit } from '@angular/core';
import {
    type AbstractControl,
    FormBuilder,
    type FormGroup,
    ReactiveFormsModule,
    type ValidationErrors,
    type ValidatorFn,
    Validators
} from '@angular/forms';
import { KbqButtonModule } from '@koobiq/components/button';
import { kbqErrorStateMatcherProvider, ShowOnFormSubmitErrorStateMatcher } from '@koobiq/components/core';
import { KbqIcon } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { type KbqTagInputEvent, KbqTagsModule } from '@koobiq/components/tags';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const LATIN_PATTERN = /^[a-zA-Z]+$/;

/** Validators live on `<kbq-tag-list>`, so the control value is the whole tag array. */
const latinValidator = (): ValidatorFn => {
    return ({ value }: AbstractControl<string[] | null>): ValidationErrors | null => {
        const invalidTags = (value || []).filter((tag) => !LATIN_PATTERN.test(tag));

        return invalidTags.length ? { latin: { invalidTags } } : null;
    };
};

/**
 * @title Validation tag list
 */
@Component({
    selector: 'validation-tag-list-example',
    imports: [
        ReactiveFormsModule,
        KbqInputModule,
        KbqToolTipModule,
        KbqButtonModule,
        KbqIcon,
        KbqTagsModule
    ],
    template: `
        <form
            novalidate
            style="width: 320px"
            [formGroup]="reactiveForm"
            (ngSubmit)="onSubmitReactiveForm(reactiveForm)"
        >
            <kbq-form-field class="kbq-layout-margin-bottom-l">
                <kbq-tag-list #inputTagList formControlName="reactiveTypeaheadValue">
                    @for (tag of tags.value; track tag) {
                        <kbq-tag [value]="tag" (removed)="reactiveInputOnRemoveTag(tag)">
                            {{ tag }}
                            <button type="button" kbqTagRemove>
                                <i kbq-icon="kbq-xmark-s_16"></i>
                            </button>
                        </kbq-tag>
                    }
                    <input
                        autocomplete="off"
                        [placeholder]="t().newTag"
                        [kbqTagInputFor]="inputTagList"
                        [kbqTagInputSeparatorKeyCodes]="separatorKeysCodes"
                        (kbqTagInputTokenEnd)="reactiveInputOnCreate($event)"
                    />
                </kbq-tag-list>

                @if (inputTagList.errorState()) {
                    @if (tags.hasError('required')) {
                        <kbq-error>{{ t().required }}</kbq-error>
                    }

                    @if (tags.getError('latin'); as error) {
                        <kbq-error>{{ t().invalidTags }} {{ error.invalidTags.join(', ') }}</kbq-error>
                    }
                }

                <kbq-hint>{{ t().onlyLatinLetters }}</kbq-hint>
            </kbq-form-field>

            <button type="submit" kbq-button>{{ t().submit }}</button>
        </form>
    `,
    providers: [
        kbqErrorStateMatcherProvider(ShowOnFormSubmitErrorStateMatcher)
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-row'
    }
})
export class ValidationTagListExample implements OnInit {
    private readonly formBuilder = inject(FormBuilder);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly reactiveForm = this.formBuilder.group({
        reactiveTypeaheadValue: this.formBuilder.nonNullable.control<string[]>(
            [],
            [Validators.required, latinValidator()]
        )
    });
    protected readonly separatorKeysCodes: number[] = [ENTER, COMMA];

    protected get tags() {
        return this.reactiveForm.controls.reactiveTypeaheadValue;
    }

    ngOnInit(): void {
        setTimeout(() => {
            this.tags.setValue(['asd', 'efd']);
        });
    }

    reactiveInputOnCreate({ input, value }: KbqTagInputEvent): void {
        const control = this.tags;
        const updatedControlValue = control.value.slice();

        if ((value || '').trim()) {
            updatedControlValue.push(value.trim());
            control.patchValue(updatedControlValue);
            control.markAsDirty();
        }

        if (input) {
            input.value = '';
        }
    }

    reactiveInputOnRemoveTag(tag: string): void {
        const control = this.tags;
        const controlValue = control.value.slice();
        const index = controlValue.indexOf(tag);

        if (index >= 0) {
            controlValue.splice(index, 1);
            control.patchValue(controlValue);
            control.markAsDirty();
        }
    }

    onSubmitReactiveForm(form: FormGroup) {
        console.log('onSubmitReactiveForm: ', form);
    }
}
