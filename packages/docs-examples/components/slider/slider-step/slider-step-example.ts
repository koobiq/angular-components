import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { KbqDecimalPipe } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Slider step and bounds */
@Component({
    selector: 'slider-step-example',
    imports: [KbqFormFieldModule, KbqSlider],
    template: `
        @for (example of examples; track example.step) {
            <kbq-form-field>
                <kbq-label>
                    {{ t().range(formatNumber(example.min), formatNumber(example.max), formatNumber(example.step)) }}
                </kbq-label>
                <kbq-slider
                    [min]="example.min"
                    [max]="example.max"
                    [step]="example.step"
                    [value]="example.value"
                    [displayWith]="formatNumber"
                />
            </kbq-form-field>
        }
    `,
    styles: `
        :host {
            display: grid;
            align-content: center;
            gap: var(--kbq-size-l);
            width: min(100%, 320px);
            margin: auto;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }
        kbq-form-field {
            --kbq-form-field-label-margin-bottom: 0;
        }
    `,
    providers: [KbqDecimalPipe],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderStepExample {
    private readonly decimalPipe = inject(KbqDecimalPipe);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly examples = [
        { min: 0, max: 10, step: 3, value: 6 },
        { min: 2.5, max: 5.5, step: 0.01, value: 4 }
    ];

    protected readonly formatNumber = (value: number): string => this.decimalPipe.transform(value) ?? String(value);
}
