import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqSlider } from '@koobiq/components/slider';

/** @title Select a range */
@Component({
    selector: 'slider-range-overview-example',
    imports: [KbqSlider],
    template: `
        <kbq-slider [value]="[25, 75]" />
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
export class SliderRangeOverviewExample {}
