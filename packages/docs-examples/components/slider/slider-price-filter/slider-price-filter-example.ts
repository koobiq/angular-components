import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule, type NgModel } from '@angular/forms';
import { KbqDecimalPipe } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqInputModule } from '@koobiq/components/input';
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
    imports: [FormsModule, KbqFormFieldModule, KbqInputModule, KbqSlider],
    template: `
        <div class="example-price-fields">
            @for (index of bounds; track index) {
                <kbq-form-field>
                    <kbq-label>{{ t().bounds[index] }}</kbq-label>
                    <input
                        #editor="ngModel"
                        kbqNumberInput
                        integer
                        [ngModel]="priceRange()[index]"
                        [ngModelOptions]="{ updateOn: 'blur' }"
                        (ngModelChange)="setPriceBound(index, $event, editor)"
                    />
                    <span kbqSuffix>{{ t().currency }}</span>
                </kbq-form-field>
            }
        </div>

        <kbq-slider
            [aria-label]="t().range"
            [thumbAriaLabels]="t().bounds"
            [max]="maxPrice"
            [step]="null"
            [marks]="marks()"
            [scale]="scale"
            [displayWith]="formatPrice"
            [(value)]="priceRange"
        />
    `,
    styles: `
        :host {
            display: grid;
            align-content: center;
            gap: var(--kbq-size-xs);
            width: min(100%, 360px);
            margin: auto;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }

        .example-price-fields {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: var(--kbq-size-l);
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
    protected readonly bounds = [0, 1] as const;
    protected readonly maxPrice = largestZone.max;
    protected readonly priceRange = signal<[number, number]>([5_000, 150_000]);
    protected readonly marks = computed(() => priceStops.map((value) => ({ value, label: this.t().landmarks[value] })));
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

    protected readonly formatPrice = (value: number): string =>
        this.t().formatPrice(this.decimalPipe.transform(value) ?? String(value));

    protected setPriceBound(index: 0 | 1, value: number | null, editor: NgModel): void {
        const [low, high] = this.priceRange();
        const price = value ?? this.priceRange()[index];
        const snapped = priceStops.reduce((nearest, stop) =>
            Math.abs(stop - price) <= Math.abs(nearest - price) ? stop : nearest
        );
        const next = index === 0 ? Math.min(snapped, high) : Math.max(snapped, low);

        if (value !== next) editor.control.setValue(next, { emitViewToModelChange: false });

        this.priceRange.set(index === 0 ? [next, high] : [low, next]);
    }
}
