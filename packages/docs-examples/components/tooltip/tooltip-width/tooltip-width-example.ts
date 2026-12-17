import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { PopUpPlacements } from '@koobiq/components/core';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tooltip width
 */
@Component({
    selector: 'tooltip-width-example',
    imports: [
        KbqButtonModule,
        KbqToolTipModule
    ],
    template: `
        <button kbq-button type="button" [kbqTooltip]="t().tooltip">Tooltip</button>
        <button kbq-button type="button" [kbqTooltip]="t().longTooltip">Max Width</button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-row kbq-layout-align-center-center kbq-layout-gap-l'
    }
})
export class TooltipWidthExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    placement: PopUpPlacements = PopUpPlacements.Top;
}
