import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Reversed slider */
@Component({
    selector: 'slider-keyboard-example',
    imports: [KbqSlider],
    template: `
        <kbq-slider reversed [value]="65" [marks]="marks" [aria-label]="t().reversed" />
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
export class SliderKeyboardExample {
    protected readonly marks = [15, 50, 80].map((value) => ({ value, label: String(value) }));
    protected readonly t = injectTranslation(TRANSLATIONS);
}
