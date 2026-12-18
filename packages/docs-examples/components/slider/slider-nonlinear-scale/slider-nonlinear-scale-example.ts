import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSlider, type KbqSliderScale } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Nonlinear slider scale */
@Component({
    selector: 'slider-nonlinear-scale-example',
    imports: [KbqFormFieldModule, KbqSlider],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().zoom }}</kbq-label>
            <kbq-slider
                [min]="1"
                [max]="16"
                [value]="4"
                [marks]="zoomMarks"
                [scale]="zoomScale"
                [displayWith]="formatZoom"
            />
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: grid;
            align-content: center;
            width: min(100%, 320px);
            margin: auto;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderNonlinearScaleExample {
    protected readonly t = injectTranslation(TRANSLATIONS);

    protected readonly formatZoom = (value: number): string => `${value}×`;
    protected readonly zoomMarks = [1, 2, 4, 8, 16].map((value) => ({ value, label: this.formatZoom(value) }));
    protected readonly zoomScale: KbqSliderScale = {
        toPosition: (value) => Math.log2(value) / 4,
        toValue: (position) => 2 ** (position * 4)
    };
}
