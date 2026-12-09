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
        <kbq-slider
            [max]="359"
            [aria-label]="t().hue"
            [displayWith]="formatHue"
            [(value)]="hue"
            (valueCommit)="updateColor($event)"
        />
        <div class="example-value" aria-hidden="true">
            <output class="kbq-tabular-normal">{{ formatHue(hue()) }}</output>
            <span class="example-swatch" [style.--example-hue]="appliedHue()"></span>
        </div>
    `,
    styles: `
        :host {
            display: flex;
            align-items: center;
            gap: var(--kbq-size-l);
            inline-size: min(100%, 320px);
            margin: auto;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }
        kbq-slider {
            flex: 1;
        }
        .example-value {
            display: flex;
            flex: none;
            align-items: center;
            gap: var(--kbq-size-xxs);
        }
        output {
            width: 34px;
            text-align: end;
            white-space: nowrap;
            color: var(--kbq-foreground-contrast);
        }
        .example-swatch {
            width: var(--kbq-size-l);
            height: var(--kbq-size-l);
            border-radius: var(--kbq-size-xxs);
            background-color: oklch(65% 0.23 var(--example-hue));
            box-shadow: inset 0 0 0 1px var(--kbq-shadow-outline);
        }
        @media (prefers-reduced-motion: no-preference) {
            .example-swatch {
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

    protected readonly formatHue = (value: number): string => `${value}°`;

    protected updateColor({ value }: KbqSliderCommit): void {
        if (typeof value === 'number') this.committedHue.next(value);
    }
}
