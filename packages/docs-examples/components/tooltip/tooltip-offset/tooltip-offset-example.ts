import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tooltip offset
 */
@Component({
    selector: 'tooltip-offset-example',
    imports: [
        KbqButtonModule,
        KbqToolTipModule
    ],
    template: `
        <button kbq-button type="button" [kbqTooltip]="t().tooltip">{{ t().default }}</button>
        <button kbq-button type="button" [kbqTooltip]="t().tooltip" [kbqTooltipArrow]="true">
            {{ t().defaultWithArrow }}
        </button>
        <button kbq-button type="button" [kbqTooltip]="t().tooltip" [kbqTooltipOffset]="0">0px</button>
        <button kbq-button type="button" [kbqTooltip]="t().tooltip" [kbqTooltipOffset]="32">32px</button>
        <button kbq-button type="button" [kbqTooltip]="t().tooltip" [kbqTooltipOffset]="-8">-8px</button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-row kbq-layout-align-center-center kbq-layout-gap-l'
    }
})
export class TooltipOffsetExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
