import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqBadge } from '@koobiq/components/badge';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Dropdown items with right-aligned badges
 */
@Component({
    selector: 'dropdown-item-badge-example',
    imports: [KbqBadge, KbqButtonModule, KbqDropdownModule, KbqIconModule],
    template: `
        <button kbq-button type="button" [kbqDropdownTriggerFor]="dropdown">
            {{ t().projectType }}
            <i kbq-icon="kbq-chevron-down-s_16"></i>
        </button>

        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item type="button">
                <i kbq-icon="kbq-code_16"></i>
                <span class="layout-row layout-align-start-center layout-gap-s">
                    <span class="flex-auto kbq-truncate-line">{{ t().sourceCode }}</span>
                    <kbq-badge compact badgeColor="fade-theme">{{ t().new }}</kbq-badge>
                </span>
            </button>

            <button kbq-dropdown-item type="button" disabled>
                <i kbq-icon="kbq-node-tree_16"></i>
                <span class="layout-row layout-align-start-center layout-gap-s">
                    <span class="flex-auto kbq-truncate-line">{{ t().sbomFile }}</span>
                    <kbq-badge compact badgeColor="disabled">{{ t().unavailable }}</kbq-badge>
                </span>
            </button>

            <button kbq-dropdown-item type="button">
                <i kbq-icon="kbq-server_16"></i>
                <span class="layout-row layout-align-start-center layout-gap-s">
                    <span class="flex-auto kbq-truncate-line">{{ t().deployedApp }}</span>
                    <kbq-badge compact>{{ t().default }}</kbq-badge>
                    <i kbq-icon="kbq-check_16"></i>
                </span>
            </button>
        </kbq-dropdown>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'layout-margin-5xl layout-align-center-center layout-row'
    }
})
export class DropdownItemBadgeExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
