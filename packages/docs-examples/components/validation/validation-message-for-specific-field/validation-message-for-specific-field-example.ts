import { ChangeDetectionStrategy, Component, viewChildren } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    kbqErrorStateMatcherProvider,
    KbqFormsModule,
    ShowOnFormSubmitErrorStateMatcher
} from '@koobiq/components/core';
import { KbqFormField } from '@koobiq/components/form-field';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Validation message for specific field
 */
@Component({
    selector: 'validation-message-for-specific-field-example',
    imports: [
        ReactiveFormsModule,
        KbqInputModule,
        KbqButtonModule,
        KbqFormsModule
    ],
    template: `
        <form class="kbq-form-vertical" novalidate [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="kbq-form__fieldset">
                <div class="kbq-form__row">
                    <kbq-form-field>
                        <kbq-label>{{ t().errorAboveHint }}</kbq-label>
                        <input formControlName="first" kbqInput />

                        <kbq-error>{{ t().required }}</kbq-error>

                        <kbq-hint>{{ t().hintUnderField }}</kbq-hint>
                    </kbq-form-field>
                </div>

                <div class="kbq-form__row kbq-layout-margin-bottom-xxl">
                    <kbq-form-field>
                        <kbq-label>{{ t().errorReplacesHint }}</kbq-label>
                        <input #input="kbqInput" formControlName="last" kbqInput />

                        @if (input.errorState()) {
                            <kbq-error>{{ t().required }}</kbq-error>
                        } @else {
                            <kbq-hint>{{ t().hintUnderField }}</kbq-hint>
                        }
                    </kbq-form-field>
                </div>

                <div class="kbq-form__row kbq-layout-align-start-start">
                    <button color="contrast" kbq-button type="submit">{{ t().submit }}</button>
                </div>
            </div>
        </form>
    `,
    styles: `
        form {
            width: 320px;
            padding: 1px;
        }
    `,
    providers: [
        kbqErrorStateMatcherProvider(ShowOnFormSubmitErrorStateMatcher)
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-row'
    }
})
export class ValidationMessageForSpecificFieldExample {
    private readonly formFieldList = viewChildren(KbqFormField);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly form = new FormGroup({
        first: new FormControl('', [Validators.required]),
        last: new FormControl('', [Validators.required])
    });

    onSubmit(): void {
        this.focusFirstInvalidControl();
    }

    private focusFirstInvalidControl(): void {
        setTimeout(() => {
            const invalidControl = this.formFieldList().find((control) => control.invalid);

            invalidControl?.focus();
        });
    }
}
