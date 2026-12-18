import { ChangeDetectionStrategy, Component, computed, inject, ViewEncapsulation } from '@angular/core';
import { KbqDecimalPipe } from '@koobiq/components/core';
import { KbqSlider } from '@koobiq/components/slider';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Custom slider appearance */
@Component({
    selector: 'slider-custom-example',
    imports: [KbqSlider],
    template: `
        <kbq-slider
            class="example-slider-wide"
            [value]="0.6"
            [min]="0"
            [max]="1"
            [step]="0.01"
            [marks]="marks()"
            [aria-label]="t().value"
        />
        <kbq-slider class="example-slider-round" [value]="[16, 67]" [thumbAriaLabels]="t().bounds" />
        <kbq-slider class="example-slider-dot" [value]="74" [aria-label]="t().value" />
    `,
    styles: `
        slider-custom-example {
            display: flex;
            flex-direction: column;
            gap: var(--kbq-size-l);
            inline-size: min(100%, 320px);
            margin: 0 auto;
            justify-content: center;
            min-height: 120px;
            box-sizing: border-box;
            padding-block: var(--kbq-size-l);
        }
        slider-custom-example .example-slider-wide.kbq-slider {
            --kbq-slider-track-size: var(--kbq-size-xxl);
            --kbq-slider-inset: var(--kbq-size-l);
            --kbq-slider-tick-size: var(--kbq-size-xxs);
            --kbq-slider-fill-extension: var(--kbq-size-l);
            --kbq-slider-track-radius: var(--kbq-size-border-radius);
            --kbq-slider-thumb-width: var(--kbq-size-xxl);
            --kbq-slider-thumb-height: var(--kbq-size-l);
            --kbq-slider-thumb-corner-shape: round;
            --kbq-slider-thumb-radius: var(--kbq-size-xxs);
            --kbq-slider-thumb-border: transparent;

            &.kbq-slider_with-labels {
                padding-block-end: var(--kbq-size-l);
            }
        }
        slider-custom-example .example-slider-wide.kbq-slider .kbq-slider__thumb-shape {
            border-radius: var(--kbq-slider-thumb-radius);
            transition: none;

            &::before,
            &::after {
                scale: 1;
                outline: none;
                transition: none;
            }

            &::after {
                border: 2px solid var(--kbq-slider-focus-color);
            }

            @media (forced-colors: none) {
                width: var(--kbq-size-3xl);
                height: var(--kbq-size-xxl);
                flex-shrink: 0;
                border-radius: var(--kbq-size-border-radius);
                background: transparent;

                &::before {
                    background: var(--kbq-slider-thumb-background);
                    opacity: 1;
                    clip-path: inset(var(--kbq-size-xxs) round var(--kbq-size-xxs));
                }

                @media (prefers-reduced-motion: no-preference) {
                    &:not(.kbq-animations-disabled)::before {
                        transition: clip-path var(--example-thumb-resize-duration, 100ms) cubic-bezier(0.23, 1, 0.32, 1);
                    }
                }
            }
        }
        slider-custom-example .example-slider-wide .kbq-slider__mark-label {
            top: calc(50% + var(--kbq-slider-track-size) / 2 + var(--kbq-size-xs));
        }
        slider-custom-example
            .example-slider-wide.kbq-slider_focus-visible
            .kbq-slider__input:focus
            ~ .kbq-slider__thumb-shape,
        slider-custom-example
            .example-slider-wide.kbq-slider_dragging
            .kbq-slider__thumb_active
            .kbq-slider__thumb-shape {
            @media (forced-colors: none) {
                --example-thumb-resize-duration: 120ms;

                &::before {
                    clip-path: inset(0 round var(--kbq-size-border-radius));
                }
            }

            @media (forced-colors: active) {
                --kbq-slider-thumb-width: var(--kbq-size-3xl);
                --kbq-slider-thumb-height: var(--kbq-size-xxl);
                --kbq-slider-thumb-radius: var(--kbq-size-border-radius);

                flex-shrink: 0;
            }
        }
        slider-custom-example .example-slider-round.kbq-slider {
            --kbq-slider-thumb-width: var(--kbq-size-l);
            --kbq-slider-thumb-height: var(--kbq-size-l);
            --kbq-slider-thumb-corner-shape: round;
            --kbq-slider-thumb-radius: 50%;
        }
        slider-custom-example .example-slider-dot.kbq-slider {
            --kbq-slider-track-size: var(--kbq-size-3xs);
            --kbq-slider-thumb-pressed-scale: 1.25;
            --kbq-slider-thumb-width: var(--kbq-size-l);
            --kbq-slider-thumb-height: var(--kbq-size-l);
            --kbq-slider-thumb-corner-shape: round;
            --kbq-slider-thumb-radius: 50%;
            --kbq-slider-thumb-border: transparent;
        }
        @media (forced-colors: none) {
            slider-custom-example :is(.example-slider-wide, .example-slider-dot).kbq-slider {
                --kbq-slider-fill:
                    linear-gradient(var(--kbq-background-theme), var(--kbq-background-theme)), var(--kbq-background-bg);
            }
            slider-custom-example .example-slider-wide.kbq-slider {
                --kbq-slider-thumb-background: var(--kbq-background-bg);
            }
            slider-custom-example .example-slider-wide.kbq-slider:not(.kbq-slider_focus-visible, .kbq-slider_dragging) {
                --kbq-slider-track-hover: var(--kbq-states-background-contrast-fade-hover);
                --kbq-slider-fill-hover:
                    linear-gradient(var(--kbq-states-background-theme-hover), var(--kbq-states-background-theme-hover)),
                    var(--kbq-background-bg);
            }
            slider-custom-example .example-slider-dot.kbq-slider {
                --kbq-slider-thumb-background: var(--kbq-slider-fill);
            }
            slider-custom-example .example-slider-dot .kbq-slider__thumb-shape {
                &::before,
                &::after {
                    content: none;
                }

                @media (prefers-reduced-motion: no-preference) {
                    transition: scale 100ms ease-out;
                }
            }
            slider-custom-example
                .example-slider-dot.kbq-slider_focus-visible
                .kbq-slider__input:focus
                ~ .kbq-slider__thumb-shape {
                scale: var(--kbq-slider-thumb-pressed-scale);
            }
        }
    `,
    providers: [KbqDecimalPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class SliderCustomExample {
    private readonly decimalPipe = inject(KbqDecimalPipe);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly marks = computed(() =>
        Array.from({ length: 9 }, (_, index) => {
            const value = index / 8;
            const label = index % 2 === 0 ? this.decimalPipe.transform(value) : null;

            return { value, label: label ?? undefined };
        })
    );
}
