import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Thumb alignment */
@Component({
    selector: 'slider-alignment-example',
    imports: [KbqFormFieldModule, KbqSlider],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().contain }}</kbq-label>
            <kbq-slider [value]="[0, 100]" [marks]="marks" />
        </kbq-form-field>
        <kbq-form-field>
            <kbq-label>{{ t().center }}</kbq-label>
            <kbq-slider thumbAlignment="center" [value]="[0, 100]" [marks]="marks" />
        </kbq-form-field>
    `,
    styles: `
        :host {
            position: relative;
            width: 100%;
            max-width: 320px;
            margin: 0 auto;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }
        :host(:hover)::after,
        :host(:focus-within)::after {
            content: '';
            position: absolute;
            inset: 0;
            border-inline: 1px solid var(--kbq-line-error-fade);
            pointer-events: none;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'kbq-layout-column kbq-layout-align-center-stretch kbq-layout-gap-l' }
})
export class SliderAlignmentExample {
    protected readonly marks = [
        { value: 0, label: '0' },
        { value: 100, label: '100' }
    ];
    protected readonly t = injectTranslation(TRANSLATIONS);
}
