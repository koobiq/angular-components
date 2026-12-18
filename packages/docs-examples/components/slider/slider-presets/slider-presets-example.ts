import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Preset slider values */
@Component({
    selector: 'slider-presets-example',
    imports: [KbqFormFieldModule, KbqSlider],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().interval }}</kbq-label>
            <kbq-slider [value]="2" [max]="5" [step]="null" [marks]="timeMarks()" [displayWith]="formatTime" />
        </kbq-form-field>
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
export class SliderPresetsExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly timeMarks = computed(() => this.t().times.map((label, value) => ({ value, label })));

    protected readonly formatTime = (value: number): string => this.t().times[value] ?? '';
}
