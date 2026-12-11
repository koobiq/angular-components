import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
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
    alwaysVisible?: boolean;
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
        <kbq-top-bar>
            <div class="kbq-layout-row kbq-layout-align-center-center" kbqTopBarContainer placement="start">
                <span class="kbq-truncate-line" kbqTopBarTitle>{{ t().actions }}</span>
            </div>

            <div kbqTopBarSpacer></div>

            <div kbqTopBarContainer placement="end">
                <div #kbqOverflowItems="kbqOverflowItems" kbqOverflowItems>
                    @for (action of actions(); track action.id) {
                        <button
                            kbq-button
                            type="button"
                            [kbqOverflowItem]="action.id"
                            [alwaysVisible]="action?.alwaysVisible"
                            [kbqStyle]="action.style"
                            [color]="action.color"
                            [attr.aria-label]="action.text || action.ariaLabel"
                            [kbqPlacement]="PopUpPlacements.Bottom"
                            [kbqTooltipArrow]="false"
                            [kbqTooltipDisabled]="canTooltipBeAppied(action)"
                            [kbqTooltip]="action.text || action.ariaLabel"
                        >
                            @if (action.icon) {
                                <i kbq-icon="" [class]="action.icon"></i>
                            }
                            @if (canTooltipBeAppied(action)) {
                                {{ action.text }}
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
                                        {{ action.text || action.ariaLabel }}
                                    </button>
                                }
                            }
                        </kbq-dropdown>
                    </div>
                </div>
            </div>
        </kbq-top-bar>
    `,
    styles: `
        .kbq-overflow-items {
            max-width: 400px;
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
    readonly isDesktop = toSignal(
        inject(BreakpointObserver)
            .observe('(min-width: 900px)')
            .pipe(
                takeUntilDestroyed(),
                map(({ matches }) => matches)
            ),
        { initialValue: true }
    );
    readonly actions = computed<ExampleAction[]>(() => [
        {
            id: 'refresh',
            icon: 'kbq-arrow-rotate-right_16',
            text: this.t().reload,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent
        },
        {
            id: 'Search',
            icon: 'kbq-magnifying-glass_16',
            ariaLabel: this.t().search,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent
        },
        {
            id: 'List',
            icon: 'kbq-list_16',
            ariaLabel: this.t().list,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent
        },
        {
            id: 'Filter',
            icon: 'kbq-filter_16',
            ariaLabel: this.t().filter,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent
        },
        { id: 'Action', text: this.t().action, color: KbqComponentColors.ContrastFade, style: '' },
        {
            id: 'primary-action',
            text: this.t().primaryAction,
            color: KbqComponentColors.Contrast,
            style: '',
            alwaysVisible: true
        },
        ...Array.from({ length: 3 }, (_, i): ExampleAction => ({
            id: `action${i + 7}`,
            text: `${this.t().action} ${i + 7}`,
            color: KbqComponentColors.ContrastFade,
            style: ''
        }))
    ]);
    protected readonly KbqComponentColors = KbqComponentColors;
    protected readonly KbqButtonStyles = KbqButtonStyles;
    protected readonly PopUpPlacements = PopUpPlacements;

    // only show tooltip on button icon
    canTooltipBeAppied(action: ExampleAction): boolean {
        return (!!action.text && this.isDesktop()) || (!action.icon && !!action.text);
    }
}
