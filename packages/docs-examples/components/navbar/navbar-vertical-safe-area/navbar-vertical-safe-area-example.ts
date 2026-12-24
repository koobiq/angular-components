import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqComponentColors, KbqSafeArea, PopUpPlacements } from '@koobiq/components/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqNavbarModule } from '@koobiq/components/navbar';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Navbar Vertical with Safe Area
 */
@Component({
    selector: 'navbar-vertical-safe-area-example',
    imports: [KbqButtonModule, KbqDropdownModule, KbqIconModule, KbqNavbarModule, KbqSafeArea, KbqToolTipModule],
    template: `
        <div style="height: 480px" class="kbq-layout-row">
            <kbq-vertical-navbar #verticalNavbar>
                <kbq-navbar-container>
                    <a href="#" kbq-navbar-brand [collapsedText]="t().appName">
                        <div kbq-navbar-logo>
                            <!-- prettier-ignore -->
                            <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><path clip-rule="evenodd" d="M0 25.6C0 28.4045 0 29.9635 1.01826 30.9817C2.03651 32 3.59554 32 6.4 32H25.6C28.4045 32 29.9635 32 30.9817 30.9817C32 29.9635 32 28.4045 32 25.6V6.4C32 3.59554 32 2.03651 30.9817 1.01826C29.9635 0 28.4045 0 25.6 0H6.4C3.59554 0 2.03651 0 1.01826 1.01826C0 2.03651 0 3.59554 0 6.4V25.6Z" fill="#FF0000" fill-rule="evenodd"/><path d="M14.9774 16L11.1933 19.7841L7.40918 16L11.1933 12.267L14.9774 16ZM19.7842 20.858L16.0512 24.5909L12.2671 20.858L16.0512 17.0739L19.7842 20.858ZM19.7842 11.1932L16.0512 14.9261L12.2671 11.1932L16.0512 7.40909L19.7842 11.1932ZM24.591 16L20.858 19.7841L17.1251 16L20.858 12.267L24.591 16Z" fill="white"/></svg>
                        </div>

                        <div kbq-navbar-title>{{ t().appName }}</div>
                    </a>

                    @for (item of t().items; track item.title) {
                        <kbq-navbar-item
                            #trigger="kbqDropdownTrigger"
                            kbqSafeArea
                            [class.kbq-active]="trigger.opened"
                            [kbqDropdownTriggerFor]="dropdown"
                        >
                            <i color="contrast" [kbq-icon]="item.icon"></i>
                            <kbq-navbar-title>{{ item.title }}</kbq-navbar-title>
                        </kbq-navbar-item>

                        <kbq-dropdown #dropdown="kbqDropdown" [overlapTriggerX]="false" [overlapTriggerY]="true">
                            @for (action of item.actions; track action.title) {
                                @if (action.children) {
                                    <button kbq-dropdown-item type="button" [kbqDropdownTriggerFor]="nested">
                                        {{ action.title }}
                                    </button>
                                } @else {
                                    <button kbq-dropdown-item type="button">{{ action.title }}</button>
                                }
                            }
                        </kbq-dropdown>

                        <kbq-dropdown #nested="kbqDropdown">
                            @for (action of item.actions; track action.title) {
                                @if (action.children) {
                                    @for (child of action.children; track child) {
                                        <button kbq-dropdown-item type="button">{{ child }}</button>
                                    }
                                }
                            }
                        </kbq-dropdown>
                    }

                    <kbq-navbar-item>
                        <button
                            kbq-button
                            type="button"
                            kbqStyle="filled"
                            [class.kbq-button-icon]="!verticalNavbar.expanded()"
                            [color]="colors.Contrast"
                            [kbqPlacement]="popUpPlacements.Right"
                            [attr.aria-label]="t().newTask"
                            [kbqTooltip]="t().newTask"
                            [kbqTooltipDisabled]="verticalNavbar.expanded()"
                        >
                            <i kbq-icon="kbq-plus_16" color="empty"></i>
                            @if (verticalNavbar.expanded()) {
                                <span>{{ t().newTask }}</span>
                            }
                        </button>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <kbq-navbar-container>
                    <kbq-navbar-item>
                        <i kbq-icon="kbq-user_16" color="contrast"></i>
                        <kbq-navbar-title>{{ t().profile }}</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <button kbq-navbar-toggle type="button"></button>
            </kbq-vertical-navbar>

            <div style="overflow: auto; padding-left: 20px; padding-right: 20px" class="kbq-flex kbq-text-normal">
                <div>
                    @for (paragraph of t().pageText; track $index) {
                        <p>{{ paragraph }}</p>
                    }
                </div>
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavbarVerticalSafeAreaExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly popUpPlacements = PopUpPlacements;
    readonly colors = KbqComponentColors;
}
