import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule, KbqButtonStyles } from '@koobiq/components/button';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqEmptyStateModule } from '@koobiq/components/empty-state';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqVisualModule } from '@koobiq/components/visual';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Empty-state content
 */
@Component({
    selector: 'empty-state-content-example',
    imports: [
        KbqEmptyStateModule,
        KbqButtonModule,
        KbqIconModule,
        KbqVisualModule
    ],
    template: `
        <div class="layout-row layout-wrap">
            <kbq-empty-state class="flex" size="big" style="min-height: 216px">
                <div kbq-empty-state-icon>
                    <kbq-visual
                        name="empty"
                        size="192"
                        basePath="https://koobiq.io/assets/images"
                        [alt]="t().altEmptyState"
                    />
                </div>
                <h2 kbq-empty-state-title>{{ t().noGroups }}</h2>
                <div kbq-empty-state-text>{{ t().agentsGroupText }}</div>
                <div kbq-empty-state-actions>
                    <button kbq-button type="button" [color]="colors.Theme" [kbqStyle]="styles.Transparent">
                        <i kbq-icon="kbq-plus_16" color="theme"></i>
                        {{ t().createGroup }}
                    </button>
                </div>
            </kbq-empty-state>

            <kbq-empty-state class="flex" style="min-height: 216px">
                <div kbq-empty-state-icon>
                    <kbq-visual
                        name="empty"
                        size="192"
                        basePath="https://koobiq.io/assets/images"
                        style="inline-size: 80px"
                        [alt]="t().altEmptyState"
                    />
                </div>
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
export class EmptyStateContentExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly colors = KbqComponentColors;
    readonly styles = KbqButtonStyles;
}
