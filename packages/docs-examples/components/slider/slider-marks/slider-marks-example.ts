import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSlider, type KbqSliderScale } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const brightnessMarkInterval = 25;

/** Adjusts the width of the pointer target around each mark without removing nearby values. */
function remapNearBrightnessMark(value: number, fromRadius: number, toRadius: number): number {
    const mark = Math.round(value / brightnessMarkInterval) * brightnessMarkInterval;
    const offset = value - mark;
    const distance = Math.abs(offset);
    const midpoint = brightnessMarkInterval / 2;
    const mappedDistance =
        distance <= fromRadius
            ? (distance / fromRadius) * toRadius
            : toRadius + ((distance - fromRadius) / (midpoint - fromRadius)) * (midpoint - toRadius);

    return mark + Math.sign(offset) * mappedDistance;
}

/** @title Steps and marks */
@Component({
    selector: 'slider-marks-example',
    imports: [KbqFormFieldModule, KbqSlider],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().temperature }}</kbq-label>
            <kbq-slider
                showTooltip
                [min]="12"
                [max]="32"
                [value]="23"
                [marks]="temperatureMarks"
                [displayWith]="formatTemperature"
            />
        </kbq-form-field>
        <kbq-form-field>
            <kbq-label>{{ t().value }}</kbq-label>
            <kbq-slider
                showTooltip
                [value]="50"
                [step]="1"
                [marks]="percentMarks"
                [scale]="brightnessScale"
                [displayWith]="formatPercent"
            />
        </kbq-form-field>
        <kbq-form-field>
            <kbq-label>{{ t().interval }}</kbq-label>
            <kbq-slider
                showTooltip
                [value]="2"
                [max]="5"
                [step]="null"
                [marks]="timeMarks()"
                [displayWith]="formatTime"
            />
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: column;
            gap: var(--kbq-size-xxl);
            width: 100%;
            max-width: 320px;
            margin: 0 auto;
            justify-content: center;
            min-height: 96px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderMarksExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly temperatureMarks = [{ value: 16 }, { value: 21 }, { value: 28 }];

    protected readonly formatPercent = (value: number): string => `${value}%`;
    protected readonly percentMarks = Array.from({ length: 5 }, (_, index) => {
        const value = index * brightnessMarkInterval;

        return { value, label: this.formatPercent(value) };
    });
    protected readonly brightnessScale: KbqSliderScale = {
        toPosition: (value) => remapNearBrightnessMark(value, 1, 2) / 100,
        toValue: (position) => remapNearBrightnessMark(position * 100, 2, 1)
    };
    protected readonly timeMarks = computed(() => this.t().times.map((label, value) => ({ value, label })));

    protected readonly formatTime = (value: number): string => this.t().times[value] ?? '';

    protected readonly formatTemperature = (value: number): string => `${value}\u00a0°C`;
}
