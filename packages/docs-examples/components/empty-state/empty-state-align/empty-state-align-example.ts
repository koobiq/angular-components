import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule, KbqButtonStyles } from '@koobiq/components/button';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqEmptyStateModule } from '@koobiq/components/empty-state';
import { KbqIconModule } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Empty-state align
 */
@Component({
    selector: 'empty-state-align-example',
    imports: [
        KbqEmptyStateModule,
        KbqButtonModule,
        KbqIconModule
    ],
    template: `
        <div class="kbq-layout-row kbq-layout-wrap">
            <kbq-empty-state class="kbq-flex" style="min-height: 216px">
                <h2 kbq-empty-state-title>{{ t().noGroups }}</h2>
                <div kbq-empty-state-text>{{ t().agentsGroupText }}</div>
                <div kbq-empty-state-actions>
                    <button kbq-button type="button" [color]="colors.Theme" [kbqStyle]="styles.Transparent">
                        <i kbq-icon="kbq-plus_16" color="theme"></i>
                        {{ t().createGroup }}
                    </button>
                </div>
            </kbq-empty-state>

            <kbq-empty-state class="kbq-flex" style="min-height: 216px" [alignTop]="true">
                <h2 kbq-empty-state-title>{{ t().noGroups }}</h2>
                <div kbq-empty-state-text>{{ t().agentsGroupText }}</div>
                <div kbq-empty-state-actions>
                    <button kbq-button type="button" [color]="colors.Theme" [kbqStyle]="styles.Transparent">
                        <i kbq-icon="kbq-plus_16" color="theme"></i>
                        {{ t().createGroup }}
                    </button>
                </div>
            </kbq-empty-state>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmptyStateAlignExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly colors = KbqComponentColors;
    readonly styles = KbqButtonStyles;
}
