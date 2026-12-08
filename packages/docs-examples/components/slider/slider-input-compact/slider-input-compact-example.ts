import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqInputSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Compact input slider */
@Component({
    selector: 'slider-input-compact-example',
    imports: [KbqFormFieldModule, KbqInputSlider],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().price }}</kbq-label>
            <kbq-input-slider [max]="100_000_000" [step]="1_000_000" [value]="50_000_000" [showStepper]="false" />
        </kbq-form-field>
        <kbq-form-field>
            <kbq-label>{{ t().range }}</kbq-label>
            <kbq-input-slider
                [max]="100_000_000"
                [step]="1"
                [value]="[20_000_000, 75_000_000]"
                [thumbAriaLabels]="t().bounds"
            />
        </kbq-form-field>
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderInputCompactExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
