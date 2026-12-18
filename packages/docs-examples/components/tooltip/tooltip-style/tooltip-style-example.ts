import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tooltip style
 */
@Component({
    selector: 'tooltip-style-example',
    imports: [
        KbqButtonModule,
        KbqToolTipModule
    ],
    template: `
        <button kbq-button type="button" [kbqTooltip]="t().tooltip" [kbqTooltipColor]="KbqComponentColors.Contrast">
            Contrast (default)
        </button>

        <button kbq-button type="button" [kbqTooltip]="t().tooltip" [kbqTooltipColor]="KbqComponentColors.ContrastFade">
            Contrast Fade
        </button>

        <button kbq-button type="button" [kbqTooltip]="t().tooltip" [kbqTooltipColor]="KbqComponentColors.Error">
            Error
        </button>

        <button kbq-button type="button" [kbqTooltip]="t().tooltip" [kbqTooltipColor]="KbqComponentColors.Warning">
            Warning
        </button>

        <button kbq-button type="button" [kbqTooltip]="t().tooltip" [kbqTooltipColor]="KbqComponentColors.Theme">
            Theme
        </button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-row kbq-layout-align-center-center kbq-layout-gap-l'
    }
})
export class TooltipStyleExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    KbqComponentColors = KbqComponentColors;
}
