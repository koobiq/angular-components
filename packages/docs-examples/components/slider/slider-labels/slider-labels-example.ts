import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Slider label and selected value */
@Component({
    selector: 'slider-labels-example',
    imports: [KbqSlider, KbqFormFieldModule],
    template: `
        <kbq-form-field>
            <kbq-label>
                <span>{{ t().limit }}</span>
                <output aria-hidden="true">{{ formatLimit(limit()) }}</output>
            </kbq-label>
            <kbq-slider [max]="1000" [step]="10" [displayWith]="formatLimit" [(value)]="limit" />
            <kbq-hint compact>{{ t().hint }}</kbq-hint>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: grid;
            align-content: center;
            width: 100%;
            max-width: 320px;
            margin: 0 auto;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }
        kbq-form-field {
            --kbq-form-field-label-margin-bottom: 0;
            --kbq-form-field-hint-size-margin-top: 0;
        }
        kbq-label {
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            gap: var(--kbq-size-s);
            width: 100%;
        }
        output {
            text-align: end;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderLabelsExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly limit = signal(700);

    protected readonly formatLimit = (value: number): string => `${value}\u00a0${this.t().unit}`;
}
