import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { KbqButtonModule } from '@koobiq/components/button';
import type { ErrorStateMatcher } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSelectModule } from '@koobiq/components/select';
import { KbqSlider } from '@koobiq/components/slider';
import { KbqToastService, KbqToastStyle } from '@koobiq/components/toast';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

type Plan = 'starter' | 'basic' | 'extended' | 'enterprise';

/** @title Slider with Angular forms */
@Component({
    selector: 'slider-forms-example',
    imports: [KbqSlider, KbqFormFieldModule, KbqSelectModule, KbqButtonModule, ReactiveFormsModule],
    template: `
        <form [formGroup]="settings" (ngSubmit)="save()">
            @let limit = limits[plan.value];
            <kbq-form-field>
                <kbq-label>{{ t().plan }}</kbq-label>
                <kbq-select formControlName="plan">
                    <kbq-option value="starter">{{ t().plans.starter }}</kbq-option>
                    <kbq-option value="basic">{{ t().plans.basic }}</kbq-option>
                    <kbq-option value="extended">{{ t().plans.extended }}</kbq-option>
                    <kbq-option value="enterprise">{{ t().plans.enterprise }}</kbq-option>
                </kbq-select>
            </kbq-form-field>
            <kbq-form-field>
                <kbq-label class="example-retention-label">
                    <span>{{ t().retention }}</span>
                    <output aria-hidden="true">{{ t().formatDays(retention.value) }}</output>
                </kbq-label>
                <kbq-slider
                    formControlName="retention"
                    [min]="1"
                    [max]="limits.enterprise"
                    [displayWith]="t().formatDays"
                    [errorStateMatcher]="showError"
                />
                <kbq-hint compact>{{ t().hint(limit) }}</kbq-hint>
                <kbq-error>{{ t().error(limit) }}</kbq-error>
            </kbq-form-field>
            <button color="contrast" kbq-button type="submit">{{ t().save }}</button>
        </form>
    `,
    styles: `
        :host {
            display: grid;
            align-content: center;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }
        form {
            display: flex;
            flex-direction: column;
            gap: var(--kbq-size-l);
            width: 100%;
            max-width: 320px;
            margin: 0 auto;
        }
        .example-retention-label {
            display: flex;
            justify-content: space-between;
            gap: var(--kbq-size-s);
            width: 100%;
        }
        kbq-form-field.kbq-form-field-type-slider {
            --kbq-form-field-label-margin-bottom: 0;
            --kbq-form-field-hint-size-margin-top: 0;
        }
        button {
            align-self: start;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderFormsExample {
    private readonly toastService = inject(KbqToastService);

    private readonly retentionSlider = viewChild.required(KbqSlider);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly limits: Record<Plan, number> = { starter: 7, basic: 30, extended: 90, enterprise: 180 };
    protected readonly plan = new FormControl<Plan>('basic', { nonNullable: true });
    protected readonly retention = new FormControl(60, {
        nonNullable: true,
        validators: (control) => (control.value > this.limits[this.plan.value] ? { retentionLimit: true } : null)
    });
    protected readonly settings = new FormGroup({ plan: this.plan, retention: this.retention });
    protected readonly showError: ErrorStateMatcher = { isErrorState: (control) => !!control?.invalid };

    constructor() {
        this.plan.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
            this.retention.updateValueAndValidity({ emitEvent: false });
        });
    }

    protected save(): void {
        if (this.settings.invalid) {
            this.retentionSlider().focus();

            return;
        }

        const { plan, retention } = this.settings.getRawValue();
        const { plans, formatDays, savedTitle, savedCaption } = this.t();

        this.toastService.show({
            style: KbqToastStyle.Success,
            title: savedTitle,
            caption: savedCaption(plans[plan], formatDays(retention)),
            closeButton: true
        });
    }
}
