import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { type KbqButtonColor, KbqButtonModule, type KbqButtonStyle, KbqButtonStyles } from '@koobiq/components/button';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIcon } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Button group style
 */
@Component({
    selector: 'button-group-style-example',
    imports: [
        KbqButtonModule,
        KbqIcon
    ],
    template: `
        @for (style of buttonStyles; track style) {
            <div class="kbq-layout-row kbq-layout-gap-xl">
                <div kbq-button-group [color]="style.color" [kbqStyle]="style.appearance">
                    @for (item of data(); track item) {
                        <button kbq-button type="button">
                            {{ item }}
                        </button>
                    }
                </div>

                <div kbq-button-group [color]="style.color" [kbqStyle]="style.appearance">
                    @for (item of data(); track item) {
                        <button kbq-button type="button" [attr.aria-label]="t().diamondIcon">
                            <i kbq-icon="kbq-diamond_16"></i>
                        </button>
                    }
                </div>
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-xl'
    }
})
export class ButtonGroupStyleExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly data = computed(() => [this.t().archive, this.t().report, this.t().snooze]);
    protected readonly buttonStyles: { color: KbqButtonColor; appearance: KbqButtonStyle; gap?: boolean }[] = [
        { color: KbqComponentColors.Contrast, appearance: KbqButtonStyles.Filled },
        { color: KbqComponentColors.ContrastFade, appearance: KbqButtonStyles.Filled },
        { color: KbqComponentColors.ThemeFade, appearance: KbqButtonStyles.Outline },
        { color: KbqComponentColors.ContrastFade, appearance: KbqButtonStyles.Outline },
        { color: KbqComponentColors.Theme, appearance: KbqButtonStyles.Transparent },
        { color: KbqComponentColors.Contrast, appearance: KbqButtonStyles.Transparent }
    ];
}
