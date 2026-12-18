import { ChangeDetectionStrategy, Component, signal, viewChildren } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { timer } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    kbqErrorStateMatcherProvider,
    KbqFormsModule,
    ShowRequiredOnSubmitErrorStateMatcher
} from '@koobiq/components/core';
import { KbqFormField } from '@koobiq/components/form-field';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Validation on submit with custom matcher
 */
@Component({
    selector: 'validation-on-submit-custom-matcher-example',
    imports: [
        ReactiveFormsModule,
        KbqFormsModule,
        KbqInputModule,
        KbqButtonModule
    ],
    template: `
        <form class="kbq-form-vertical" [formGroup]="globalErrorForm" (ngSubmit)="submitForm()">
            <div class="kbq-form__fieldset">
                <div class="kbq-form__row">
                    <kbq-form-field>
                        <kbq-label>{{ t().name }}</kbq-label>
                        <input formControlName="firstName" kbqInput />
                    </kbq-form-field>
                </div>

                <div class="kbq-form__row kbq-layout-margin-bottom-xxl">
                    <kbq-form-field>
                        <kbq-label>{{ t().lastName }}</kbq-label>
                        <input formControlName="lastName" kbqInput />
                    </kbq-form-field>
                </div>

                <div class="kbq-form__row kbq-layout-align-start-start">
                    <button
                        color="contrast"
                        kbq-button
                        type="submit"
                        [class.kbq-progress]="inProgress()"
                        [disabled]="inProgress()"
                    >
                        Submit
                    </button>
                </div>
            </div>
        </form>
    `,
    styles: `
        form {
            width: 320px;
        }
    `,
    providers: [
        kbqErrorStateMatcherProvider(ShowRequiredOnSubmitErrorStateMatcher)
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-column'
    }
})
export class ValidationOnSubmitCustomMatcherExample {
    private readonly formFieldList = viewChildren(KbqFormField);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly inProgress = signal(false);
    protected readonly globalErrorForm = new FormGroup({
        firstName: new FormControl('', [Validators.minLength(5), Validators.required]),
        lastName: new FormControl('')
    });

    protected submitForm(): void {
        if (this.globalErrorForm.invalid) {
            this.focusFirstInvalidControl();

            return;
        }

        this.inProgress.set(true);
        timer(1000).subscribe(() => {
            this.inProgress.set(false);
        });
    }

    private focusFirstInvalidControl(): void {
        setTimeout(() => {
            const invalidControl = this.formFieldList().find((control) => control.invalid);

            invalidControl?.focus();
        });
    }
}
