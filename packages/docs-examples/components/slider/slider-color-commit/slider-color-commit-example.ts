import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { delay, of, Subject, switchMap } from 'rxjs';
import { KbqSlider, type KbqSliderCommit } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Update the color on commit */
@Component({
    selector: 'slider-color-commit-example',
    imports: [KbqSlider],
    template: `
        <kbq-slider [max]="359" [aria-label]="t().hue" [(value)]="hue" (valueCommit)="updateColor($event)" />
        <output aria-hidden="true" [style.--example-hue]="appliedHue()">{{ hue() }}°</output>
    `,
    styles: `
        :host {
            display: flex;
            align-items: center;
            gap: var(--kbq-size-m);
            width: min(100%, 320px);
            margin: auto;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }
        output {
            display: grid;
            place-items: center;
            flex: 0 0 4ch;
            min-height: var(--kbq-size-3xl);
            padding-inline: var(--kbq-size-xs);
            border-radius: var(--kbq-size-border-radius);
            background-color: hsl(var(--example-hue) 65% 30%);
            color: white;
        }
        @media (prefers-reduced-motion: no-preference) {
            output {
                transition: background-color 200ms ease-out;
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SliderColorCommitExample {
    private readonly committedHue = new Subject<number>();

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly hue = signal(270);
    protected readonly appliedHue = toSignal(this.committedHue.pipe(switchMap((value) => of(value).pipe(delay(500)))), {
        initialValue: this.hue()
    });

    protected updateColor({ value }: KbqSliderCommit): void {
        if (typeof value === 'number') this.committedHue.next(value);
    }
}
