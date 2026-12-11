import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Slider states */
@Component({
    selector: 'slider-states-example',
    imports: [KbqFormFieldModule, KbqSlider],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().disabled }}</kbq-label>
            <kbq-slider disabled [value]="30" />
        </kbq-form-field>
        <kbq-form-field>
            <kbq-label>{{ t().readonly }}</kbq-label>
            <kbq-slider readonly showTooltip [value]="30" />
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderStatesExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
