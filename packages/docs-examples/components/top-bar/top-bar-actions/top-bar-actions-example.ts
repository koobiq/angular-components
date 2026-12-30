import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
    type KbqButtonColor,
    KbqButtonModule,
    type KbqButtonStyleInput,
    KbqButtonStyles
} from '@koobiq/components/button';
import { KbqComponentColors, PopUpPlacements } from '@koobiq/components/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqOverflowItemsModule } from '@koobiq/components/overflow-items';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { KbqTopBarModule } from '@koobiq/components/top-bar';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

type ExampleAction = {
    id: string;
    icon?: string;
    text?: string;
    ariaLabel?: string;
    action?: () => void;
    style: KbqButtonStyleInput;
    color: KbqButtonColor;
    order?: number;
};

/**
 * @title TopBar Actions
 */
@Component({
    selector: 'top-bar-actions-example',
    imports: [
        KbqTopBarModule,
        KbqButtonModule,
        KbqToolTipModule,
        KbqIconModule,
        KbqDropdownModule,
        KbqOverflowItemsModule
    ],
    template: `
        <div class="example-resizable-container">
            <kbq-top-bar>
                <div class="kbq-layout-row kbq-layout-align-center-center" kbqTopBarContainer placement="start">
                    <span class="kbq-truncate-line" kbqTopBarTitle>{{ t().actions }}</span>
                </div>

                <div kbqTopBarSpacer></div>

                <div kbqTopBarContainer placement="end">
                    <div #kbqOverflowItems="kbqOverflowItems" kbqOverflowItems collapsible>
                        @for (action of actions(); track action.id) {
                            <button
                                #overflowItem="kbqOverflowItem"
                                kbq-button
                                type="button"
                                [kbqOverflowItem]="action.id"
                                [order]="action.order"
                                [kbqStyle]="action.style"
                                [color]="action.color"
                                [attr.aria-label]="action.text || action.ariaLabel"
                                [kbqPlacement]="PopUpPlacements.Bottom"
                                [kbqTooltipArrow]="false"
                                [kbqTooltipDisabled]="!!action.text && !overflowItem.collapsed()"
                                [kbqTooltip]="action.text || action.ariaLabel"
                            >
                                @if (action.icon) {
                                    <i kbqButtonPrefix [kbq-icon]="action.icon"></i>
                                }
                                @if (action.text) {
                                    <span kbqOverflowItemCollapse>{{ action.text }}</span>
                                }
                            </button>
                        }

                        <div kbqOverflowItemsResult>
                            <button
                                kbq-button
                                type="button"
                                [attr.aria-label]="t().more"
                                [kbqStyle]="KbqButtonStyles.Transparent"
                                [color]="KbqComponentColors.Contrast"
                                [kbqDropdownTriggerFor]="appDropdown"
                            >
                                <i kbq-icon="kbq-ellipsis-horizontal_16"></i>
                            </button>

                            <kbq-dropdown #appDropdown="kbqDropdown">
                                @for (action of actions(); track action.id) {
                                    @if (kbqOverflowItems.hiddenItemIDs().has(action.id)) {
                                        <button kbq-dropdown-item type="button">
                                            @if (action.icon) {
                                                <i [kbq-icon]="action.icon"></i>
                                            }
                                            {{ action.text || action.ariaLabel }}
                                        </button>
                                    }
                                }
                            </kbq-dropdown>
                        </div>
                    </div>
                </div>
            </kbq-top-bar>
        </div>
    `,
    styles: `
        .example-resizable-container {
            overflow: hidden;
            resize: horizontal;
            min-width: 240px;
            max-width: 100%;
            border: var(--kbq-size-border-width) dashed var(--kbq-line-contrast-less);
            border-radius: var(--kbq-size-border-radius);
        }

        :host {
            .kbq-top-bar-container_start {
                --kbq-top-bar-container-start-min-width: 55px;
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TopBarActionsExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly actions = computed<ExampleAction[]>(() => [
        {
            id: 'refresh',
            icon: 'kbq-arrow-rotate-right_16',
            text: this.t().reload,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent,
            order: 1
        },
        {
            id: 'Search',
            icon: 'kbq-magnifying-glass_16',
            ariaLabel: this.t().search,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent,
            order: 2
        },
        {
            id: 'List',
            icon: 'kbq-list_16',
            ariaLabel: this.t().list,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent,
            order: 3
        },
        {
            id: 'Filter',
            icon: 'kbq-filter_16',
            ariaLabel: this.t().filter,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent,
            order: 4
        },
        {
            id: 'actionA',
            text: `${this.t().action} A`,
            color: KbqComponentColors.Contrast,
            style: '',
            order: 0
        },
        {
            id: 'actionB',
            text: `${this.t().action} B`,
            color: KbqComponentColors.ContrastFade,
            style: '',
            order: 5
        }
    ]);
    protected readonly KbqComponentColors = KbqComponentColors;
    protected readonly KbqButtonStyles = KbqButtonStyles;
    protected readonly PopUpPlacements = PopUpPlacements;
}
