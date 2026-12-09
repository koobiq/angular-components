import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { KbqDecimalPipe } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSlider, type KbqSliderScale } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const priceZones = [
    { min: 0, max: 10_000, start: 0, end: 0.4, step: 500 },
    { min: 10_000, max: 100_000, start: 0.4, end: 0.75, step: 5_000 },
    { min: 100_000, max: 1_000_000, start: 0.75, end: 1, step: 50_000 }
] as const;
const largestZone = priceZones[2];

const priceStops = priceZones
    .flatMap(({ min, max, step }) => Array.from({ length: (max - min) / step }, (_, index) => min + index * step))
    .concat(largestZone.max);

/** @title Price filter with a piecewise-linear scale */
@Component({
    selector: 'slider-price-filter-example',
    imports: [KbqFormFieldModule, KbqSlider],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().priceLimit }}</kbq-label>
            <kbq-slider
                thumbAlignment="center"
                showTooltip
                [max]="maxPrice"
                [step]="null"
                [marks]="marks()"
                [scale]="scale"
                [displayWith]="formatPrice"
                [value]="150000"
            />
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: grid;
            align-content: center;
            inline-size: min(100%, 320px);
            margin: auto;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }

        kbq-slider {
            --kbq-slider-tick-size: 0px;
        }
    `,
    providers: [KbqDecimalPipe],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderPriceFilterExample {
    private readonly decimalPipe = inject(KbqDecimalPipe);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly maxPrice = largestZone.max;

    protected readonly formatPrice = (value: number): string => this.decimalPipe.transform(value) ?? String(value);
    protected readonly marks = computed(() =>
        priceStops.map((value) => ({
            value,
            label: value === 0 || priceZones.some((zone) => zone.max === value) ? this.formatPrice(value) : undefined
        }))
    );
    protected readonly scale: KbqSliderScale = {
        toPosition: (value) => {
            const { min, max, start, end } = priceZones.find((zone) => value <= zone.max) ?? largestZone;

            return start + ((value - min) / (max - min)) * (end - start);
        },
        toValue: (position) => {
            const { min, max, start, end } = priceZones.find((zone) => position <= zone.end) ?? largestZone;

            return min + ((position - start) / (end - start)) * (max - min);
        }
    };
}
