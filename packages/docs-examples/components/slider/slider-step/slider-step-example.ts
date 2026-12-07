import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqDecimalPipe } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Slider step and bounds */
@Component({
    selector: 'slider-step-example',
    imports: [KbqDecimalPipe, KbqFormFieldModule, KbqSlider],
    template: `
        @for (example of examples; track example.step) {
            <kbq-form-field>
                <kbq-label>
                    {{ t().min }} {{ example.min | kbqNumber }}, {{ t().max }} {{ example.max | kbqNumber }},
                    {{ t().step }} {{ example.step | kbqNumber }}
                </kbq-label>
                <kbq-slider
                    showTooltip
                    [min]="example.min"
                    [max]="example.max"
                    [step]="example.step"
                    [value]="example.value"
                />
            </kbq-form-field>
        }
    `,
    styles: `
        :host {
            display: grid;
            gap: var(--kbq-size-l);
            width: min(100%, 320px);
            margin: auto;
        }
        kbq-form-field {
            --kbq-form-field-label-margin-bottom: 0;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderStepExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly examples = [
        { min: 0, max: 10, step: 3, value: 6 },
        { min: 2.5, max: 5.5, step: 0.5, value: 4 }
    ];
}
