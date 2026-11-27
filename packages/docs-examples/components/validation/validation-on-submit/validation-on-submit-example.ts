import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import {
    type AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    type ElementRef,
    inject,
    type OnDestroy,
    signal,
    viewChild,
    viewChildren
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { KbqAlertModule } from '@koobiq/components/alert';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    kbqErrorStateMatcherProvider,
    KbqFormsModule,
    ShowOnFormSubmitErrorStateMatcher
} from '@koobiq/components/core';
import { KbqFormField } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Validation on submit
 */
@Component({
    selector: 'validation-on-submit-example',
    imports: [
        KbqAlertModule,
        KbqIconModule,
        ReactiveFormsModule,
        KbqInputModule,
        KbqButtonModule,
        KbqFormsModule
    ],
    template: `
        <div class="example-container">
            <div
                #alertContainer
                class="example-alert__container"
                tabindex="0"
                [class.example-alert__container_hidden]="!showServerErrors()"
                [class.kbq-layout-margin-bottom-l]="showServerErrors()"
            >
                <kbq-alert class="example-alert" alertColor="error" alertStyle="colored" [compact]="true">
                    <i color="error" kbq-icon="kbq-circle-info_16"></i>
                    {{ t().serverError }}
                </kbq-alert>
            </div>

            <form
                class="kbq-form-vertical"
                novalidate
                [formGroup]="globalErrorForm"
                (input)="showServerErrors.set(false)"
                (ngSubmit)="submitForm()"
            >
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
                            #submitButton
                            color="contrast"
                            kbq-button
                            type="submit"
                            [class.kbq-progress]="inProgress()"
                            [disabled]="inProgress()"
                            (keydown.enter)="submitOrigin = 'keyboard'"
                            (keydown.space)="submitOrigin = 'keyboard'"
                            (mouseleave)="submitOrigin = 'mouse'"
                        >
                            {{ t().submit }}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    `,
    styles: `
        .example-alert {
            transition: opacity var(--kbq-animation-duration-minimal) var(--kbq-animation-easing-standard);
        }

        .example-alert.example-alert_in-progress {
            opacity: var(--kbq-opacity-disabled);
        }

        .example-container {
            width: 320px;
        }

        form {
            width: 100%;
            padding: 1px;
        }

        .example-alert__container {
            border: 2px solid transparent;
            border-radius: 14px;
        }

        .example-alert__container_hidden {
            border: 0;
            overflow: hidden;
            height: 0;
        }

        .example-alert__container.cdk-mouse-focused:focus-visible {
            border-color: transparent;
            outline: none;
        }

        .example-alert__container.cdk-keyboard-focused:focus-visible {
            border-color: var(--kbq-states-line-focus);
            outline: none;
        }
    `,
    providers: [
        kbqErrorStateMatcherProvider(ShowOnFormSubmitErrorStateMatcher)
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-column'
    }
})
export class ValidationOnSubmitExample implements AfterViewInit, OnDestroy {
    protected readonly focusMonitor = inject(FocusMonitor);

    protected readonly alertContainer = viewChild<ElementRef<HTMLDivElement>>('alertContainer');
    private readonly formFieldList = viewChildren(KbqFormField);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly showServerErrors = signal(false);
    protected readonly inProgress = signal(false);
    protected readonly globalErrorForm = new FormGroup({
        firstName: new FormControl('', [Validators.required]),
        lastName: new FormControl('')
    });
    protected submitOrigin: FocusOrigin | null = null;

    ngAfterViewInit() {
        const alert = this.alertContainer();

        if (alert) {
            void this.focusMonitor.monitor(alert.nativeElement);
        }
    }

    ngOnDestroy(): void {
        const alert = this.alertContainer();

        if (alert) {
            this.focusMonitor.stopMonitoring(alert.nativeElement);
        }
    }

    submitForm(): void {
        if (this.globalErrorForm.invalid) {
            this.focusFirstInvalidControl();

            return;
        }

        this.inProgress.set(true);

        setTimeout(() => {
            this.inProgress.set(false);
            this.showServerErrors.set(Math.random() > 0.5);

            const alert = this.alertContainer();

            if (this.showServerErrors() && alert) {
                this.focusMonitor.focusVia(alert.nativeElement, this.submitOrigin);
                this.submitOrigin = null;
            }
        }, 1000);
    }

    private focusFirstInvalidControl(): void {
        setTimeout(() => {
            const invalidControl = this.formFieldList().find((control) => control.invalid);

            invalidControl?.focus();
        });
    }
}
