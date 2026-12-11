import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type KbqButtonColor, KbqButtonModule, type KbqButtonStyle, KbqButtonStyles } from '@koobiq/components/button';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIcon } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Button group vertical
 */
@Component({
    selector: 'button-group-vertical-example',
    imports: [
        KbqButtonModule,
        KbqIcon
    ],
    template: `
        @for (style of buttonStyles; track style) {
            <div class="kbq-layout-row kbq-layout-gap-xl">
                <div kbq-button-group orientation="vertical" [color]="style.color" [kbqStyle]="style.appearance">
                    <button kbq-button type="button" [attr.aria-label]="t().plus">
                        <i kbq-icon="kbq-plus_16"></i>
                    </button>
                    <button kbq-button type="button" [attr.aria-label]="t().minus">
                        <i kbq-icon="kbq-minus_16"></i>
                    </button>
                </div>
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-align-center-center kbq-layout-gap-xl'
    }
})
export class ButtonGroupVerticalExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly buttonStyles: { color: KbqButtonColor; appearance: KbqButtonStyle; gap?: boolean }[] = [
        { color: KbqComponentColors.Contrast, appearance: KbqButtonStyles.Filled },
        { color: KbqComponentColors.ContrastFade, appearance: KbqButtonStyles.Filled },
        { color: KbqComponentColors.ThemeFade, appearance: KbqButtonStyles.Outline },
        { color: KbqComponentColors.ContrastFade, appearance: KbqButtonStyles.Outline },
        { color: KbqComponentColors.Theme, appearance: KbqButtonStyles.Transparent },
        { color: KbqComponentColors.Contrast, appearance: KbqButtonStyles.Transparent }
    ];
}
