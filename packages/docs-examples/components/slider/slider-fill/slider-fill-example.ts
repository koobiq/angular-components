import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { DateTime } from 'luxon';
import { LuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { DateAdapter, KbqDecimalPipe } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Slider fill */
@Component({
    selector: 'slider-fill-example',
    imports: [KbqFormFieldModule, KbqSlider, LuxonDateModule, KbqDecimalPipe],
    template: `
        <kbq-form-field>
            <kbq-label class="example-heading">
                <span>{{ t().threshold }}</span>
                <output aria-hidden="true">{{ t().salaryFrom }}&nbsp;{{ salarySlider.value() | kbqNumber }}</output>
            </kbq-label>
            <kbq-slider #salarySlider="kbqSlider" fill="end" [max]="200000" [step]="5000" [value]="75000" />
        </kbq-form-field>
        <kbq-form-field>
            <kbq-label class="example-heading">
                <span>{{ t().quietHours }}</span>
                <output aria-hidden="true">
                    @let quietHours = quietSlider.value();
                    @if (typeof quietHours !== 'number') {
                        {{ time(quietHours[1]) }}‒{{ time(quietHours[0]) }}
                    }
                </output>
            </kbq-label>
            <kbq-slider
                #quietSlider="kbqSlider"
                fill="outside"
                [max]="24"
                [step]="0.25"
                [minDistance]="3"
                [value]="[7, 18]"
                [marks]="hours"
                [displayWith]="time"
                [thumbAriaLabels]="t().bounds"
            />
        </kbq-form-field>
        <div class="example-balance">
            <kbq-form-field>
                <kbq-label>{{ t().balance }}</kbq-label>
                <kbq-slider
                    #balanceSlider="kbqSlider"
                    fill="origin"
                    [min]="-1"
                    [max]="1"
                    [step]="0.01"
                    [value]="0.33"
                />
            </kbq-form-field>
            <div class="example-balance-values">
                <span>{{ t().left }}</span>
                <output class="kbq-tabular-normal">{{ signed(balanceSlider.value()) }}</output>
                <span>{{ t().right }}</span>
            </div>
        </div>
        <kbq-form-field>
            <kbq-label class="example-heading">
                <span>{{ t().thermal }}</span>
                <output aria-hidden="true">{{ formatTemperature(temperatureSlider.value()) }}</output>
            </kbq-label>
            <kbq-slider
                #temperatureSlider="kbqSlider"
                fill="origin"
                [min]="-20"
                [max]="80"
                [fillOrigin]="20"
                [value]="35"
                [marks]="temperatureMarks"
                [displayWith]="formatTemperature"
            />
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: column;
            gap: var(--kbq-size-l);
            width: 100%;
            max-width: 320px;
            margin: 0 auto;
            justify-content: center;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }
        .example-heading {
            display: grid;
            grid-template-columns: minmax(0, 1fr) max-content;
            align-items: baseline;
            column-gap: var(--kbq-size-s);
            width: 100%;
        }
        .example-heading span {
            overflow-wrap: anywhere;
        }
        output {
            white-space: nowrap;
        }
        .example-balance {
            display: grid;
        }
        .example-balance-values {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            gap: var(--kbq-size-s);
        }
        .example-balance-values span:last-child {
            text-align: end;
        }
    `,
    providers: [KbqDecimalPipe],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderFillExample {
    private readonly adapter = inject<DateAdapter<DateTime>>(DateAdapter);
    private readonly decimalPipe = inject(KbqDecimalPipe);

    protected readonly t = injectTranslation(TRANSLATIONS);

    protected readonly time = (value: number): string => {
        const hour = Math.floor(value) % 24;
        const minute = (value % 1) * 60;

        return this.adapter.format(this.adapter.createDateTime(2020, 0, 1, hour, minute, 0, 0), 'HH:mm');
    };

    private readonly formatMinus = (value: number | string): string => String(value).replace(/^-/, '−');

    protected readonly formatTemperature = (value: number): string => `${this.formatMinus(value)}\u00a0°C`;

    protected readonly signed = (value: number): string => {
        const formatted = this.decimalPipe.transform(value) ?? String(value);

        return value > 0 ? `+${formatted}` : this.formatMinus(formatted);
    };
    protected readonly hours = Array.from({ length: 9 }, (_, index) => ({
        value: index * 3,
        label: index % 2 === 0 ? this.time(index * 3) : undefined
    }));
    protected readonly temperatureMarks = [{ value: 20, label: '20\u00a0°C' }];
}
