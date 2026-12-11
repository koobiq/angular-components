import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Slider */
@Component({
    selector: 'slider-overview-example',
    imports: [KbqSlider],
    template: `
        <kbq-slider [value]="30" [aria-label]="t().value" />
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: column;
            width: 100%;
            max-width: 320px;
            margin: 0 auto;
            justify-content: center;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderOverviewExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
