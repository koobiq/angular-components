import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { KbqSlider, type KbqSliderCommit } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Update the color on commit */
@Component({
    selector: 'slider-color-commit-example',
    imports: [KbqSlider],
    template: `
        <kbq-slider [max]="359" [aria-label]="t().hue" [(value)]="hue" (valueCommit)="updateColor($event)" />
        <output aria-hidden="true" [style.--example-hue]="committedHue()">{{ hue() }}°</output>
    `,
    styles: `
        :host {
            display: flex;
            align-items: center;
            gap: var(--kbq-size-m);
            width: min(100%, 320px);
            margin: auto;
        }
        output {
            display: grid;
            place-items: center;
            flex: 0 0 4ch;
            min-height: var(--kbq-size-3xl);
            padding-inline: var(--kbq-size-xs);
            border-radius: var(--kbq-size-border-radius);
            background: hsl(var(--example-hue) 65% 30%);
            color: white;
            font-variant-numeric: tabular-nums;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderColorCommitExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly hue = signal(270);
    protected readonly committedHue = signal(this.hue());

    protected updateColor({ value }: KbqSliderCommit): void {
        if (typeof value === 'number') this.committedHue.set(value);
    }
}
