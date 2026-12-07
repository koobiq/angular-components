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
            display: block;
            width: min(100%, 320px);
            margin: auto;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderRangeOverviewExample {}
