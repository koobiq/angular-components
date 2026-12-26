import { FocusMonitor } from '@angular/cdk/a11y';
import { Overlay, type ScrollStrategy } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, ElementRef, forwardRef, inject, signal } from '@angular/core';
import { KbqBadgeModule } from '@koobiq/components/badge';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqDividerModule } from '@koobiq/components/divider';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqPopoverModule, KbqPopoverTrigger } from '@koobiq/components/popover';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { KBQ_NAVBAR_ITEM_TRIGGER, type KbqNavbarItemTrigger } from './index';
import { KbqNavbarModule } from './navbar.module';

@Component({
    selector: 'e2e-horizontal-navbar-states',
    imports: [KbqNavbarModule, KbqBadgeModule, KbqButtonModule, KbqIconModule, KbqDividerModule, KbqDropdownModule],
    template: `
        <div data-testid="e2eScreenshotTarget">
            <kbq-dropdown #horizontalNavbarDropdownApps="kbqDropdown" />

            <kbq-navbar>
                <kbq-navbar-container>
                    <kbq-navbar-item
                        #horizontalNavbarDropdownAppsDropdownTrigger="kbqDropdownTrigger"
                        bento
                        [class.kbq-active]="horizontalNavbarDropdownAppsDropdownTrigger.opened"
                        [kbqDropdownTriggerFor]="horizontalNavbarDropdownApps"
                    >
                        <i kbq-icon="kbq-bento-menu_16"></i>
                    </kbq-navbar-item>

                    <a href="#" kbq-navbar-brand>
                        <kbq-navbar-logo>
                            <!-- prettier-ignore -->
                            <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><path clip-rule="evenodd" d="M0 25.6C0 28.4045 0 29.9635 1.01826 30.9817C2.03651 32 3.59554 32 6.4 32H25.6C28.4045 32 29.9635 32 30.9817 30.9817C32 29.9635 32 28.4045 32 25.6V6.4C32 3.59554 32 2.03651 30.9817 1.01826C29.9635 0 28.4045 0 25.6 0H6.4C3.59554 0 2.03651 0 1.01826 1.01826C0 2.03651 0 3.59554 0 6.4V25.6Z" fill="#FF0000" fill-rule="evenodd"/><path d="M14.9774 16L11.1933 19.7841L7.40918 16L11.1933 12.267L14.9774 16ZM19.7842 20.858L16.0512 24.5909L12.2671 20.858L16.0512 17.0739L19.7842 20.858ZM19.7842 11.1932L16.0512 14.9261L12.2671 11.1932L16.0512 7.40909L19.7842 11.1932ZM24.591 16L20.858 19.7841L17.1251 16L20.858 12.267L24.591 16Z" fill="white"/></svg>
                        </kbq-navbar-logo>
                        <kbq-navbar-title>App name</kbq-navbar-title>
                    </a>

                    <button kbq-navbar-item>
                        <i kbq-icon="kbq-folder_16"></i>
                    </button>

                    <kbq-navbar-item class="kbq-hovered">
                        <kbq-navbar-title>Задачи</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item class="kbq-active">
                        <kbq-navbar-title>Задачи</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item class="cdk-focused cdk-keyboard-focused">
                        <kbq-navbar-title>Задачи</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item class="kbq-disabled">
                        <kbq-navbar-title>Задачи</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item
                        #horizontalNavbarProjectsDropdownTrigger="kbqDropdownTrigger"
                        [class.kbq-active]="horizontalNavbarProjectsDropdownTrigger.opened"
                        [kbqDropdownTriggerFor]="horizontalNavbarDropdownApps"
                    >
                        <kbq-navbar-title>Проекты</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item>
                        <button kbq-button color="contrast">
                            <span>Новая задача</span>
                        </button>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <kbq-navbar-container>
                    <kbq-navbar-item>
                        <i kbq-icon="kbq-bell_16"></i>
                        <kbq-badge badgeColor="error" [compact]="true">5</kbq-badge>
                    </kbq-navbar-item>

                    <kbq-navbar-item>
                        <i kbq-icon="kbq-gear_16"></i>
                    </kbq-navbar-item>

                    <kbq-navbar-divider />

                    <kbq-navbar-item>
                        <i kbq-icon="kbq-magnifying-glass_16"></i>
                    </kbq-navbar-item>

                    <kbq-navbar-item>
                        <i kbq-icon="kbq-user_16"></i>
                    </kbq-navbar-item>
                </kbq-navbar-container>
            </kbq-navbar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarStates'
    }
})
export class E2eHorizontalNavbarStates {}

@Component({
    selector: 'e2e-vertical-navbar-states',
    imports: [
        KbqNavbarModule,
        KbqBadgeModule,
        KbqButtonModule,
        KbqIconModule,
        KbqDividerModule,
        KbqDropdownModule
    ],
    template: `
        <div
            data-testid="e2eScreenshotTarget"
            style="width: 700px; height: 600px; display: flex; flex-direction: row; gap: 20px"
        >
            <kbq-dropdown #verticalNavbarDropdown_1="kbqDropdown" />

            <kbq-vertical-navbar #verticalNavbar>
                <kbq-navbar-container>
                    <div
                        #verticalNavbarDropdownTrigger_1="kbqDropdownTrigger"
                        bento
                        kbq-navbar-item
                        [class.kbq-active]="verticalNavbarDropdownTrigger_1.opened"
                        [kbqDropdownTriggerFor]="verticalNavbarDropdown_1"
                    >
                        <i kbq-icon="kbq-bento-menu_16"></i>

                        <span kbq-navbar-title>
                            App NameApp NameApp NameApp NameApp NameApp NameApp NameApp NameApp NameApp Name
                        </span>
                    </div>

                    <a href="#" kbq-navbar-brand>
                        <div kbq-navbar-logo>
                            <!-- prettier-ignore -->
                            <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><path clip-rule="evenodd" d="M0 25.6C0 28.4045 0 29.9635 1.01826 30.9817C2.03651 32 3.59554 32 6.4 32H25.6C28.4045 32 29.9635 32 30.9817 30.9817C32 29.9635 32 28.4045 32 25.6V6.4C32 3.59554 32 2.03651 30.9817 1.01826C29.9635 0 28.4045 0 25.6 0H6.4C3.59554 0 2.03651 0 1.01826 1.01826C0 2.03651 0 3.59554 0 6.4V25.6Z" fill="#FF0000" fill-rule="evenodd"/><path d="M14.9774 16L11.1933 19.7841L7.40918 16L11.1933 12.267L14.9774 16ZM19.7842 20.858L16.0512 24.5909L12.2671 20.858L16.0512 17.0739L19.7842 20.858ZM19.7842 11.1932L16.0512 14.9261L12.2671 11.1932L16.0512 7.40909L19.7842 11.1932ZM24.591 16L20.858 19.7841L17.1251 16L20.858 12.267L24.591 16Z" fill="white"/></svg>
                        </div>

                        <div kbq-navbar-title>App NameA</div>
                    </a>

                    <button kbq-navbar-item class="kbq-hovered">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="kbq-active">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="cdk-focused cdk-keyboard-focused">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="kbq-disabled">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <kbq-navbar-item
                        #verticalNavbarDropdownTrigger_3="kbqDropdownTrigger"
                        [class.kbq-active]="verticalNavbarDropdownTrigger_3.opened"
                        [kbqDropdownTriggerFor]="verticalNavbarDropdown_1"
                    >
                        <i kbq-icon="kbq-ellipsis-vertical_16"></i>
                        <kbq-navbar-title>Еще</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item>
                        <button
                            kbq-button
                            color="contrast"
                            kbqStyle="filled"
                            [class.kbq-button-icon]="!verticalNavbar.expanded()"
                        >
                            <i kbq-icon="kbq-bell_16"></i>
                            @if (verticalNavbar.expanded()) {
                                <span>Новый инцидент</span>
                            }
                        </button>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <kbq-navbar-container>
                    <kbq-navbar-item>
                        <i kbq-icon="kbq-bell_16"></i>
                        <kbq-navbar-title>Уведомления</kbq-navbar-title>
                        <kbq-badge badgeColor="error" [compact]="true">2</kbq-badge>
                    </kbq-navbar-item>

                    <kbq-navbar-divider />

                    <kbq-navbar-item>
                        <i kbq-icon="kbq-gear_16"></i>
                        <kbq-navbar-title>Настройки</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>
                <button kbq-navbar-toggle></button>
            </kbq-vertical-navbar>

            <kbq-vertical-navbar #verticalNavbar_2 class="kbq-hovered">
                <kbq-navbar-container>
                    <div
                        #verticalNavbarDropdownTrigger_1="kbqDropdownTrigger"
                        bento
                        kbq-navbar-item
                        [class.kbq-active]="verticalNavbarDropdownTrigger_1.opened"
                        [kbqDropdownTriggerFor]="verticalNavbarDropdown_1"
                    >
                        <i kbq-icon="kbq-bento-menu_16"></i>

                        <span kbq-navbar-title>
                            App NameApp NameApp NameApp NameApp NameApp NameApp NameApp NameApp NameApp Name
                        </span>
                    </div>

                    <a href="#" kbq-navbar-brand>
                        <div kbq-navbar-logo>
                            <!-- prettier-ignore -->
                            <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><path clip-rule="evenodd" d="M0 25.6C0 28.4045 0 29.9635 1.01826 30.9817C2.03651 32 3.59554 32 6.4 32H25.6C28.4045 32 29.9635 32 30.9817 30.9817C32 29.9635 32 28.4045 32 25.6V6.4C32 3.59554 32 2.03651 30.9817 1.01826C29.9635 0 28.4045 0 25.6 0H6.4C3.59554 0 2.03651 0 1.01826 1.01826C0 2.03651 0 3.59554 0 6.4V25.6Z" fill="#FF0000" fill-rule="evenodd"/><path d="M14.9774 16L11.1933 19.7841L7.40918 16L11.1933 12.267L14.9774 16ZM19.7842 20.858L16.0512 24.5909L12.2671 20.858L16.0512 17.0739L19.7842 20.858ZM19.7842 11.1932L16.0512 14.9261L12.2671 11.1932L16.0512 7.40909L19.7842 11.1932ZM24.591 16L20.858 19.7841L17.1251 16L20.858 12.267L24.591 16Z" fill="white"/></svg>
                        </div>

                        <div kbq-navbar-title>App NameA</div>
                    </a>

                    <button kbq-navbar-item class="kbq-hovered">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="kbq-active">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="cdk-focused cdk-keyboard-focused">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="kbq-disabled">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <kbq-navbar-item
                        #verticalNavbarDropdownTrigger_3="kbqDropdownTrigger"
                        [class.kbq-active]="verticalNavbarDropdownTrigger_3.opened"
                        [kbqDropdownTriggerFor]="verticalNavbarDropdown_1"
                    >
                        <i kbq-icon="kbq-ellipsis-vertical_16"></i>
                        <kbq-navbar-title>Еще</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item>
                        <button
                            kbq-button
                            color="contrast"
                            kbqStyle="filled"
                            [class.kbq-button-icon]="!verticalNavbar_2.expanded()"
                        >
                            <i kbq-icon="kbq-bell_16"></i>
                            @if (verticalNavbar_2.expanded()) {
                                <span>Новый инцидент</span>
                            }
                        </button>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <kbq-navbar-container>
                    <kbq-navbar-item>
                        <i kbq-icon="kbq-bell_16"></i>
                        <kbq-navbar-title>Уведомления</kbq-navbar-title>
                        <kbq-badge badgeColor="error" [compact]="true">2</kbq-badge>
                    </kbq-navbar-item>

                    <kbq-navbar-divider />

                    <kbq-navbar-item>
                        <i kbq-icon="kbq-gear_16"></i>
                        <kbq-navbar-title>Настройки</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>
                <button kbq-navbar-toggle></button>
            </kbq-vertical-navbar>

            <kbq-vertical-navbar #verticalNavbar_3 [expanded]="true">
                <kbq-navbar-container>
                    <div
                        #verticalNavbarDropdownTrigger_1="kbqDropdownTrigger"
                        bento
                        kbq-navbar-item
                        [class.kbq-active]="verticalNavbarDropdownTrigger_1.opened"
                        [kbqDropdownTriggerFor]="verticalNavbarDropdown_1"
                    >
                        <i kbq-icon="kbq-bento-menu_16"></i>

                        <span kbq-navbar-title>
                            App NameApp NameApp NameApp NameApp NameApp NameApp NameApp NameApp NameApp Name
                        </span>
                    </div>

                    <a href="#" kbq-navbar-brand>
                        <div kbq-navbar-logo>
                            <!-- prettier-ignore -->
                            <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><path clip-rule="evenodd" d="M0 25.6C0 28.4045 0 29.9635 1.01826 30.9817C2.03651 32 3.59554 32 6.4 32H25.6C28.4045 32 29.9635 32 30.9817 30.9817C32 29.9635 32 28.4045 32 25.6V6.4C32 3.59554 32 2.03651 30.9817 1.01826C29.9635 0 28.4045 0 25.6 0H6.4C3.59554 0 2.03651 0 1.01826 1.01826C0 2.03651 0 3.59554 0 6.4V25.6Z" fill="#FF0000" fill-rule="evenodd"/><path d="M14.9774 16L11.1933 19.7841L7.40918 16L11.1933 12.267L14.9774 16ZM19.7842 20.858L16.0512 24.5909L12.2671 20.858L16.0512 17.0739L19.7842 20.858ZM19.7842 11.1932L16.0512 14.9261L12.2671 11.1932L16.0512 7.40909L19.7842 11.1932ZM24.591 16L20.858 19.7841L17.1251 16L20.858 12.267L24.591 16Z" fill="white"/></svg>
                        </div>

                        <div kbq-navbar-title>App NameA</div>
                    </a>

                    <button kbq-navbar-item class="kbq-hovered">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="kbq-active">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="cdk-focused cdk-keyboard-focused">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="kbq-disabled">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <kbq-navbar-item
                        #verticalNavbarDropdownTrigger_3="kbqDropdownTrigger"
                        [class.kbq-active]="verticalNavbarDropdownTrigger_3.opened"
                        [kbqDropdownTriggerFor]="verticalNavbarDropdown_1"
                    >
                        <i kbq-icon="kbq-ellipsis-vertical_16"></i>
                        <kbq-navbar-title>Еще</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item>
                        <button
                            kbq-button
                            color="contrast"
                            kbqStyle="filled"
                            [class.kbq-button-icon]="!verticalNavbar_3.expanded()"
                        >
                            <i kbq-icon="kbq-bell_16"></i>
                            @if (verticalNavbar_3.expanded()) {
                                <span>Новый инцидент</span>
                            }
                        </button>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <kbq-navbar-container>
                    <kbq-navbar-item>
                        <i kbq-icon="kbq-bell_16"></i>
                        <kbq-navbar-title>Уведомления</kbq-navbar-title>
                        <kbq-badge badgeColor="error" [compact]="true">2</kbq-badge>
                    </kbq-navbar-item>

                    <kbq-navbar-divider />

                    <kbq-navbar-item>
                        <i kbq-icon="kbq-gear_16"></i>
                        <kbq-navbar-title>Настройки</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>
                <button kbq-navbar-toggle></button>
            </kbq-vertical-navbar>

            <kbq-vertical-navbar #verticalNavbar_4 class="kbq-hovered" [expanded]="true">
                <kbq-navbar-container>
                    <div
                        #verticalNavbarDropdownTrigger_1="kbqDropdownTrigger"
                        bento
                        kbq-navbar-item
                        [class.kbq-active]="verticalNavbarDropdownTrigger_1.opened"
                        [kbqDropdownTriggerFor]="verticalNavbarDropdown_1"
                    >
                        <i kbq-icon="kbq-bento-menu_16"></i>

                        <span kbq-navbar-title>
                            App NameApp NameApp NameApp NameApp NameApp NameApp NameApp NameApp NameApp Name
                        </span>
                    </div>

                    <a href="#" kbq-navbar-brand>
                        <div kbq-navbar-logo>
                            <!-- prettier-ignore -->
                            <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><path clip-rule="evenodd" d="M0 25.6C0 28.4045 0 29.9635 1.01826 30.9817C2.03651 32 3.59554 32 6.4 32H25.6C28.4045 32 29.9635 32 30.9817 30.9817C32 29.9635 32 28.4045 32 25.6V6.4C32 3.59554 32 2.03651 30.9817 1.01826C29.9635 0 28.4045 0 25.6 0H6.4C3.59554 0 2.03651 0 1.01826 1.01826C0 2.03651 0 3.59554 0 6.4V25.6Z" fill="#FF0000" fill-rule="evenodd"/><path d="M14.9774 16L11.1933 19.7841L7.40918 16L11.1933 12.267L14.9774 16ZM19.7842 20.858L16.0512 24.5909L12.2671 20.858L16.0512 17.0739L19.7842 20.858ZM19.7842 11.1932L16.0512 14.9261L12.2671 11.1932L16.0512 7.40909L19.7842 11.1932ZM24.591 16L20.858 19.7841L17.1251 16L20.858 12.267L24.591 16Z" fill="white"/></svg>
                        </div>

                        <div kbq-navbar-title>App NameA</div>
                    </a>

                    <button kbq-navbar-item class="kbq-hovered">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="kbq-active">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="cdk-focused cdk-keyboard-focused">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <button kbq-navbar-item class="kbq-disabled">
                        <i kbq-icon="kbq-folder-open_16"></i>
                        <span kbq-navbar-title>Задачи</span>
                    </button>

                    <kbq-navbar-item
                        #verticalNavbarDropdownTrigger_3="kbqDropdownTrigger"
                        [class.kbq-active]="verticalNavbarDropdownTrigger_3.opened"
                        [kbqDropdownTriggerFor]="verticalNavbarDropdown_1"
                    >
                        <i kbq-icon="kbq-ellipsis-vertical_16"></i>
                        <kbq-navbar-title>Еще</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item>
                        <button
                            kbq-button
                            color="contrast"
                            kbqStyle="filled"
                            [class.kbq-button-icon]="!verticalNavbar_4.expanded()"
                        >
                            <i kbq-icon="kbq-bell_16"></i>
                            @if (verticalNavbar_4.expanded()) {
                                <span>Новый инцидент</span>
                            }
                        </button>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <kbq-navbar-container>
                    <kbq-navbar-item>
                        <i kbq-icon="kbq-bell_16"></i>
                        <kbq-navbar-title>Уведомления</kbq-navbar-title>
                        <kbq-badge badgeColor="error" [compact]="true">2</kbq-badge>
                    </kbq-navbar-item>

                    <kbq-navbar-divider />

                    <kbq-navbar-item>
                        <i kbq-icon="kbq-gear_16"></i>
                        <kbq-navbar-title>Настройки</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>
                <button kbq-navbar-toggle></button>
            </kbq-vertical-navbar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eVerticalNavbarStates'
    }
})
export class E2eVerticalNavbarStates {}

/**
 * Covers the brand's automatic two-line title detection, which only a real browser can exercise: it depends on
 * flexbox resolving the title's width and on the TT-Positive web font's metrics.
 *
 * The titles are chosen to hit each branch, including the oscillation band - lengths that overflow at the
 * default 18px but would fit on one line at the 14px the mode itself switches to. Measuring those in the
 * applied state would toggle the mode forever, so they are the regression this fixture exists for.
 *
 * The horizontal navbars at the bottom pin the other half of it: there the title is capped at 154px, and the
 * compact type is what keeps the navbar at its usual 48px instead of stretching it to 72px.
 */
@Component({
    selector: 'e2e-vertical-navbar-brand-auto-long-title',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <div data-testid="e2eScreenshotTarget" style="width: 1300px; display: flex; flex-direction: column; gap: 20px">
            <div style="height: 220px; display: flex; flex-direction: row; gap: 20px">
                @for (brand of brands; track brand.testId) {
                    <kbq-vertical-navbar [expanded]="true">
                        <kbq-navbar-container>
                            <a href="#" kbq-navbar-brand>
                                <div kbq-navbar-logo>
                                    <!-- prettier-ignore -->
                                    <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><rect fill="#FF0000" height="32" rx="6" width="32"/></svg>
                                </div>

                                <div kbq-navbar-title [attr.data-testid]="brand.testId">{{ brand.title }}</div>
                            </a>

                            <a href="#" kbq-navbar-item class="kbq-active">
                                <i kbq-icon="kbq-stop_16"></i>
                                <kbq-navbar-title>{{ brand.testId }}</kbq-navbar-title>
                            </a>
                        </kbq-navbar-container>
                    </kbq-vertical-navbar>
                }
            </div>

            @for (brand of horizontalBrands; track brand.testId) {
                <kbq-navbar>
                    <kbq-navbar-container>
                        <a href="#" kbq-navbar-brand>
                            <kbq-navbar-logo>
                                <!-- prettier-ignore -->
                                <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><rect fill="#FF0000" height="32" rx="6" width="32"/></svg>
                            </kbq-navbar-logo>

                            <kbq-navbar-title [attr.data-testid]="brand.testId">{{ brand.title }}</kbq-navbar-title>
                        </a>

                        <kbq-navbar-item>
                            <kbq-navbar-title>Проекты</kbq-navbar-title>
                        </kbq-navbar-item>
                    </kbq-navbar-container>
                </kbq-navbar>
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eVerticalNavbarBrandAutoLongTitle'
    }
})
export class E2eVerticalNavbarBrandAutoLongTitle {
    readonly brands: readonly { title: string; testId: string }[] = [
        // Fits on one line at 18px: stays in the default presentation.
        { title: 'Secret Notes', testId: 'short' },
        // Overflows at 18px, wraps to two lines at 14px.
        { title: 'User Management and Access Control', testId: 'wraps' },
        // Overflows even at 14px over two lines: clamped with an ellipsis, and must get a tooltip.
        {
            title: 'User Management, Access Control, Audit Trail and Compliance Reporting Suite',
            testId: 'clamped'
        },
        // The oscillation band: too wide at 18px, but would fit one line at 14px.
        { title: 'Knowledge Hub Portal', testId: 'band' }
    ];
    readonly horizontalBrands: readonly { title: string; testId: string }[] = [
        { title: 'Super Long Menu Title with Line Wrap and Ellipsis Truncation', testId: 'horizontal-long' },
        { title: 'Secret Notes', testId: 'horizontal-short' }
    ];
}

/**
 * Interaction states the screenshot fixtures above cannot reach: an open dropdown, an expanded/collapsed
 * toggle and roving keyboard focus, including the tooltip that stands in for a collapsed item's title.
 *
 * Kept a separate route so it owns no screenshot baseline of the settled states, and so the overlay it opens
 * cannot leak into the other fixtures' screenshots.
 */
@Component({
    selector: 'e2e-navbar-interactions',
    imports: [KbqNavbarModule, KbqIconModule, KbqDropdownModule],
    template: `
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>First action</button>
            <button kbq-dropdown-item>Second action</button>
        </kbq-dropdown>

        <div data-testid="e2eScreenshotTarget" style="width: 700px; height: 420px; display: flex; gap: 20px">
            <kbq-navbar aria-label="Horizontal" data-testid="horizontal">
                <kbq-navbar-container>
                    <kbq-navbar-item data-testid="horizontal-dropdown-trigger" [kbqDropdownTriggerFor]="dropdown">
                        <kbq-navbar-title>Projects</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item data-testid="horizontal-first">
                        <i kbq-icon="kbq-folder_16"></i>
                        <kbq-navbar-title>Tasks</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item data-testid="horizontal-second">
                        <i kbq-icon="kbq-gear_16"></i>
                        <kbq-navbar-title>Settings</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>
            </kbq-navbar>

            <kbq-vertical-navbar aria-label="Vertical" data-testid="vertical">
                <kbq-navbar-container>
                    <kbq-navbar-item data-testid="vertical-first">
                        <i kbq-icon="kbq-folder_16"></i>
                        <kbq-navbar-title>Tasks</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item data-testid="vertical-second">
                        <i kbq-icon="kbq-gear_16"></i>
                        <kbq-navbar-title>Settings</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <button kbq-navbar-toggle data-testid="vertical-toggle"></button>
            </kbq-vertical-navbar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarInteractions'
    }
})
export class E2eNavbarInteractions {}

/**
 * The collapsed bento item: hover shows its tooltip (All apps), and the open app list dropdown mutes it —
 * the tooltip would cover the very panel it anchors next to (#DS-5423). Kept a separate route so this overlay
 * cannot leak into the other fixtures' screenshots.
 */
@Component({
    selector: 'e2e-navbar-bento-tooltip',
    imports: [KbqNavbarModule, KbqIconModule, KbqDropdownModule],
    template: `
        <kbq-dropdown #verticalDropdown="kbqDropdown">
            <button kbq-dropdown-item>First app</button>
            <button kbq-dropdown-item>Second app</button>
        </kbq-dropdown>

        <div data-testid="e2eScreenshotTarget" style="width: 240px; height: 200px">
            <kbq-vertical-navbar aria-label="Vertical" data-testid="vertical">
                <kbq-navbar-container>
                    <kbq-navbar-item
                        bento
                        data-testid="vertical-bento-trigger"
                        [kbqDropdownTriggerFor]="verticalDropdown"
                    >
                        <i kbq-icon="kbq-bento-menu_16" color="contrast"></i>
                        <kbq-navbar-title>All apps</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <button kbq-navbar-toggle data-testid="vertical-toggle"></button>
            </kbq-vertical-navbar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarBentoTooltip'
    }
})
export class E2eNavbarBentoTooltip {}

/**
 * Starts collapsed, which `E2eVerticalNavbarBrandAutoLongTitle` deliberately does not: a collapsed title is
 * `display: none`, so it cannot be measured until the navbar expands, and the first expand is therefore the
 * only chance to get the presentation right before the user sees it (#DS-4477).
 *
 * Kept a separate route rather than another brand in the fixture above, so it owns no screenshot baseline.
 */
@Component({
    selector: 'e2e-vertical-navbar-brand-first-expand',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <div style="height: 320px; display: flex">
            <kbq-vertical-navbar>
                <kbq-navbar-container>
                    <a href="#" kbq-navbar-brand>
                        <div kbq-navbar-logo>
                            <!-- prettier-ignore -->
                            <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><rect fill="#FF0000" height="32" rx="6" width="32"/></svg>
                        </div>

                        <div kbq-navbar-title data-testid="first-expand">User Management and Access Control</div>
                    </a>

                    <a href="#" kbq-navbar-item class="kbq-active">
                        <i kbq-icon="kbq-stop_16"></i>
                        <kbq-navbar-title>Панель мониторинга</kbq-navbar-title>
                    </a>
                </kbq-navbar-container>

                <button kbq-navbar-toggle data-testid="first-expand-toggle"></button>
            </kbq-vertical-navbar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eVerticalNavbarBrandFirstExpand'
    }
})
export class E2eVerticalNavbarBrandFirstExpand {}

/** Enabled, disabled and decorative brands in each orientation. Has no screenshot baseline. */
@Component({
    selector: 'e2e-navbar-disabled-brand',
    imports: [KbqNavbarModule],
    template: `
        <kbq-navbar data-testid="horizontal">
            <kbq-navbar-container>
                @for (brand of brands; track brand.id) {
                    <a
                        kbq-navbar-brand
                        [attr.href]="brand.href"
                        [disabled]="brand.disabled"
                        [attr.data-testid]="brand.id"
                    >
                        <div kbq-navbar-logo data-testid="logo">
                            <!-- prettier-ignore -->
                            <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><rect fill="#FF0000" height="32" rx="6" width="32"/></svg>
                        </div>

                        <div kbq-navbar-title data-testid="title">App Name</div>
                    </a>
                }

                <div kbq-navbar-brand data-testid="decorative-brand">
                    <div kbq-navbar-title data-testid="title">App Name</div>
                </div>
            </kbq-navbar-container>
        </kbq-navbar>

        <div style="height: 320px; display: flex">
            <kbq-vertical-navbar data-testid="vertical" [expanded]="true">
                <kbq-navbar-container>
                    @for (brand of brands; track brand.id) {
                        <a
                            kbq-navbar-brand
                            [attr.href]="brand.href"
                            [disabled]="brand.disabled"
                            [attr.data-testid]="brand.id"
                        >
                            <div kbq-navbar-logo data-testid="logo">
                                <!-- prettier-ignore -->
                                <svg fill="none" height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><rect fill="#FF0000" height="32" rx="6" width="32"/></svg>
                            </div>

                            <div kbq-navbar-title data-testid="title">App Name</div>
                        </a>
                    }
                </kbq-navbar-container>
            </kbq-vertical-navbar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarDisabledBrand'
    }
})
export class E2eNavbarDisabledBrand {
    protected readonly brands = [
        { id: 'brand', href: '#', disabled: false },
        { id: 'disabled-brand', href: null, disabled: true },
        { id: 'disabled-link-brand', href: '#disabled-link-brand', disabled: true }
    ];
}

/** An icon after the title marked with `kbqNavbarItemSuffix`, next to dropdown items whose chevron it lines up with. */
@Component({
    selector: 'e2e-navbar-item-suffix',
    imports: [KbqNavbarModule, KbqIconModule, KbqDropdownModule],
    template: `
        <kbq-dropdown #dropdown="kbqDropdown" />

        <div data-testid="e2eScreenshotTarget" style="width: 1000px; display: flex; flex-direction: column; gap: 20px">
            <kbq-navbar>
                <kbq-navbar-container>
                    <a href="#" kbq-navbar-item data-testid="horizontal-suffix">
                        <kbq-navbar-title>Ссылка на внешний ресурс</kbq-navbar-title>
                        <i kbq-icon="kbq-arrow-up-right-from-square_16" kbqNavbarItemSuffix></i>
                    </a>

                    @for (state of states; track state) {
                        <a href="#" kbq-navbar-item [class]="state">
                            <i kbq-icon="kbq-book-open_16"></i>
                            <kbq-navbar-title>Документация</kbq-navbar-title>
                            <i kbq-icon="kbq-arrow-up-right-from-square_16" kbqNavbarItemSuffix></i>
                        </a>
                    }

                    <kbq-navbar-item [kbqDropdownTriggerFor]="dropdown">
                        <kbq-navbar-title>Проекты</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>
            </kbq-navbar>

            <div style="height: 160px; display: flex; gap: 20px">
                @for (expanded of [true, false]; track expanded) {
                    <kbq-vertical-navbar
                        [attr.data-testid]="expanded ? 'vertical-expanded' : 'vertical-collapsed'"
                        [expanded]="expanded"
                    >
                        <kbq-navbar-container>
                            <a href="#" kbq-navbar-item data-testid="vertical-suffix">
                                <i kbq-icon="kbq-book-open_16"></i>
                                <kbq-navbar-title>Документация</kbq-navbar-title>
                                <i kbq-icon="kbq-arrow-up-right-from-square_16" kbqNavbarItemSuffix></i>
                            </a>

                            <a href="#" kbq-navbar-item>
                                <i kbq-icon="kbq-book-open_16"></i>
                                <kbq-navbar-title>Ссылка на внешний ресурс с длинным названием</kbq-navbar-title>
                                <i kbq-icon="kbq-arrow-up-right-from-square_16" kbqNavbarItemSuffix></i>
                            </a>

                            <kbq-navbar-item data-testid="vertical-dropdown" [kbqDropdownTriggerFor]="dropdown">
                                <i kbq-icon="kbq-ellipsis-vertical_16"></i>
                                <kbq-navbar-title>Еще</kbq-navbar-title>
                            </kbq-navbar-item>
                        </kbq-navbar-container>
                    </kbq-vertical-navbar>
                }
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarItemSuffix'
    }
})
export class E2eNavbarItemSuffix {
    readonly states = ['kbq-hovered', 'kbq-active', 'kbq-disabled'];
}

/**
 * A horizontal navbar the spec narrows and widens through its frame. Collapsing frees more than the title: a suffix,
 * the dropdown chevron, the padding swap — and the content includes the gap between containers.
 */
@Component({
    selector: 'e2e-navbar-collapse',
    imports: [KbqNavbarModule, KbqIconModule, KbqDropdownModule],
    template: `
        <kbq-dropdown #dropdown="kbqDropdown" />

        <div data-testid="e2eNavbarCollapseFrame" style="width: 760px">
            <kbq-navbar>
                <kbq-navbar-container>
                    <a href="#" kbq-navbar-item>
                        <i kbq-icon="kbq-book-open_16"></i>
                        <kbq-navbar-title>Документация</kbq-navbar-title>
                        <i kbq-icon="kbq-arrow-up-right-from-square_16" kbqNavbarItemSuffix></i>
                    </a>

                    <kbq-navbar-item [kbqDropdownTriggerFor]="dropdown">
                        <i kbq-icon="kbq-folder_16"></i>
                        <kbq-navbar-title>Проекты</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item>
                        <i kbq-icon="kbq-gear_16"></i>
                        <kbq-navbar-title>Настройки</kbq-navbar-title>
                    </kbq-navbar-item>

                    <a href="#" kbq-navbar-item>
                        <i kbq-icon="kbq-book-open_16"></i>
                        <kbq-navbar-title>База знаний</kbq-navbar-title>
                        <i kbq-icon="kbq-arrow-up-right-from-square_16" kbqNavbarItemSuffix></i>
                    </a>
                </kbq-navbar-container>

                <kbq-navbar-container>
                    <kbq-navbar-item aria-label="Уведомления">
                        <i kbq-icon="kbq-bell_16"></i>
                    </kbq-navbar-item>

                    <kbq-navbar-item aria-label="Профиль">
                        <i kbq-icon="kbq-user_16"></i>
                    </kbq-navbar-item>
                </kbq-navbar-container>
            </kbq-navbar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarCollapse'
    }
})
export class E2eNavbarCollapse {}

/**
 * The third fit stage of a horizontal navbar: items that fit neither expanded nor as icons hide under the «Ещё»
 * trigger, and the original elements, a submenu among them, move into its panel while it is open.
 */
@Component({
    selector: 'e2e-navbar-more',
    imports: [KbqNavbarModule, KbqIconModule, KbqBadgeModule, KbqDropdownModule],
    template: `
        <kbq-dropdown #submenu="kbqDropdown">
            <a kbq-dropdown-item href="#">Nested link</a>
        </kbq-dropdown>

        <!-- Tall enough to hold the open panel below the navbar: the panel renders in the overlay, and the
             screenshot target of the panel states test is this frame, so the rows must land inside its box. -->
        <div data-testid="e2eNavbarMoreFrame" style="width: 330px; height: 400px">
            <div data-testid="e2eScreenshotTarget">
                <kbq-navbar>
                    <kbq-navbar-container>
                        <kbq-navbar-item>
                            <i kbq-icon="kbq-book-open_16"></i>
                            <kbq-navbar-title>Документация</kbq-navbar-title>
                        </kbq-navbar-item>

                        <kbq-navbar-item>
                            <i kbq-icon="kbq-folder_16"></i>
                            <kbq-navbar-title>Проекты</kbq-navbar-title>
                        </kbq-navbar-item>

                        <kbq-navbar-item>
                            <i kbq-icon="kbq-gear_16"></i>
                            <kbq-navbar-title>Настройки</kbq-navbar-title>
                        </kbq-navbar-item>

                        <kbq-navbar-divider />

                        <kbq-navbar-item>
                            <i kbq-icon="kbq-chart-bar-vertical_16"></i>
                            <kbq-navbar-title>Отчёты</kbq-navbar-title>
                        </kbq-navbar-item>

                        <kbq-navbar-item collapsedText="Уведомления" aria-label="Уведомления">
                            <i kbq-icon="kbq-bell_16"></i>
                        </kbq-navbar-item>

                        <!-- Icon-only with a name carried by its tooltip alone: the panel row takes the label
                             from there, and the badge rides the row's right corner. -->
                        <kbq-navbar-item tooltipText="Поиск">
                            <i kbq-icon="kbq-magnifying-glass_16"></i>
                            <kbq-badge badgeColor="error" [compact]="true">2</kbq-badge>
                        </kbq-navbar-item>

                        <kbq-navbar-item>
                            <i kbq-icon="kbq-user_16"></i>
                            <kbq-navbar-title>Профиль</kbq-navbar-title>
                        </kbq-navbar-item>

                        <kbq-navbar-item>
                            <i kbq-icon="kbq-puzzle-piece_16"></i>
                            <kbq-navbar-title>Интеграции</kbq-navbar-title>
                        </kbq-navbar-item>

                        <kbq-navbar-item [kbqDropdownTriggerFor]="submenu">
                            <i kbq-icon="kbq-circle-question_16"></i>
                            <kbq-navbar-title>Помощь</kbq-navbar-title>
                        </kbq-navbar-item>

                        <kbq-navbar-item alwaysVisible>
                            <i kbq-icon="kbq-circle-plus_16"></i>
                            <kbq-navbar-title>Создать</kbq-navbar-title>
                        </kbq-navbar-item>
                    </kbq-navbar-container>
                </kbq-navbar>
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarMore'
    }
})
export class E2eNavbarMore {}

/**
 * An item title too long for the expanded navbar, which only a real layout can clip. Kept a separate route so it
 * owns no screenshot baseline.
 */
@Component({
    selector: 'e2e-vertical-navbar-item-clipped-title',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <div style="height: 320px; display: flex; gap: 20px">
            <kbq-vertical-navbar data-testid="starts-collapsed">
                <kbq-navbar-container>
                    <kbq-navbar-item data-testid="starts-collapsed-item">
                        <i kbq-icon="kbq-folder_16"></i>
                        <kbq-navbar-title>User Management, Access Control and Audit</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <button kbq-navbar-toggle data-testid="starts-collapsed-toggle"></button>
            </kbq-vertical-navbar>

            <kbq-vertical-navbar [expanded]="true">
                <kbq-navbar-container>
                    <kbq-navbar-item data-testid="starts-expanded-item">
                        <i kbq-icon="kbq-folder_16"></i>
                        <kbq-navbar-title>User Management, Access Control and Audit</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>
            </kbq-vertical-navbar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eVerticalNavbarItemClippedTitle'
    }
})
export class E2eVerticalNavbarItemClippedTitle {}

/**
 * Geometry of the two tooltips a navbar can show around one item: the one the item owns and a `kbqTooltip`
 * nested inside it. Both inherit `offset: 0` and the `kbq-tooltip-panel_horizontal-navbar` panel class from
 * the navbar root, and the panel class's margin is what renders the 9px gap — a unit test can read the
 * inherited values, but only a real browser catches the nested tooltip keeping the stylesheet's own gap.
 *
 * The nested trigger is a `kbq-button`, like the `+` action buttons of the navbar examples: only a projected
 * `KbqButton` marks the item `kbq-navbar-item_has-nested`, and without that class the item's own `:after`
 * overlay covers the content and swallows its pointer events. It is right-placed like the collapsed item's
 * own tooltip, so both gaps read on the same axis.
 *
 * Kept a separate route so it owns no screenshot baseline.
 */
@Component({
    selector: 'e2e-navbar-tooltip-offset',
    imports: [KbqButtonModule, KbqNavbarModule, KbqIconModule, KbqToolTipModule],
    template: `
        <div style="height: 320px; display: flex">
            <kbq-vertical-navbar>
                <kbq-navbar-container>
                    <kbq-navbar-item data-testid="owned-tooltip-trigger">
                        <i kbq-icon="kbq-folder_16"></i>
                        <kbq-navbar-title>Owned tooltip</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item>
                        <button
                            type="button"
                            kbq-button
                            data-testid="nested-tooltip-trigger"
                            kbqTooltip="Nested tooltip"
                            kbqPlacement="right"
                            color="contrast"
                            kbqStyle="filled"
                        >
                            +
                        </button>
                    </kbq-navbar-item>
                </kbq-navbar-container>
            </kbq-vertical-navbar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarTooltipOffset'
    }
})
export class E2eNavbarTooltipOffset {}

@Component({
    selector: 'e2e-navbar-popup-arrow-centering',
    imports: [KbqNavbarModule, KbqButtonModule, KbqPopoverModule, KbqToolTipModule],
    template: `
        <div style="padding: 160px 160px 800px">
            <kbq-navbar aria-label="Popup arrow centering">
                <kbq-navbar-container>
                    <kbq-navbar-item alwaysVisible>
                        <button
                            type="button"
                            kbq-button
                            kbqPopover
                            kbqPopoverPlacement="bottomRight"
                            kbqPopoverContent="Popover content with a centered arrow."
                            kbqTrigger="click"
                            data-testid="popover-trigger"
                            style="width: 280px"
                            [kbqPopoverArrow]="true"
                            [kbqPopoverArrowCentered]="true"
                        >
                            Popover
                        </button>
                    </kbq-navbar-item>

                    <kbq-navbar-item alwaysVisible>
                        <button
                            type="button"
                            kbq-button
                            kbqPlacement="bottomRight"
                            kbqTooltip="Tooltip content with a centered arrow."
                            kbqTrigger="click"
                            data-testid="tooltip-trigger"
                            style="width: 280px"
                            [kbqTooltipArrow]="true"
                            [kbqTooltipArrowCentered]="true"
                            [kbqTooltipScrollStrategy]="tooltipScrollStrategy"
                        >
                            Tooltip
                        </button>
                    </kbq-navbar-item>
                </kbq-navbar-container>
            </kbq-navbar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarPopupArrowCentering'
    }
})
export class E2eNavbarPopupArrowCentering {
    private readonly overlay = inject(Overlay);

    // The default closes a tooltip on scroll; this scenario measures its repositioned geometry instead.
    protected readonly tooltipScrollStrategy = (): ScrollStrategy => this.overlay.scrollStrategies.reposition();
}
/**
 * Custom content marked with `kbqNavbarItemContent` in place of the item icon — a logo padded inside the reserved
 * square and one filling it edge to edge — next to a plain icon item, in the expanded and the collapsed navbar.
 */
@Component({
    selector: 'e2e-navbar-item-custom-content',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <div data-testid="e2eScreenshotTarget" style="height: 220px; display: flex; gap: 20px">
            @for (expanded of [true, false]; track expanded) {
                <kbq-vertical-navbar
                    [attr.data-testid]="expanded ? 'vertical-expanded' : 'vertical-collapsed'"
                    [expanded]="expanded"
                >
                    <kbq-navbar-container>
                        <a href="#" kbq-navbar-item data-testid="padded">
                            <div kbqNavbarItemContent>
                                <div class="e2e-custom-content-logo"></div>
                            </div>
                            <kbq-navbar-title>Orbit</kbq-navbar-title>
                        </a>

                        <a href="#" kbq-navbar-item data-testid="full-bleed">
                            <div kbqNavbarItemContent>
                                <div class="e2e-custom-content-logo e2e-custom-content-logo_full"></div>
                            </div>
                            <kbq-navbar-title>Orbit</kbq-navbar-title>
                        </a>

                        <a href="#" kbq-navbar-item class="kbq-active">
                            <i kbq-icon="kbq-folder_16"></i>
                            <kbq-navbar-title>Панель мониторинга</kbq-navbar-title>
                        </a>
                    </kbq-navbar-container>
                </kbq-vertical-navbar>
            }
        </div>
    `,
    styles: `
        .e2e-custom-content-logo {
            width: 32px;
            height: 32px;
            margin: 4px;
            border-radius: 8px;
            background: #ec2fa2;
        }

        .e2e-custom-content-logo_full {
            width: 40px;
            height: 40px;
            margin: 0;
            border-radius: 0;
            background: #b026ff;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarItemCustomContent'
    }
})
export class E2eNavbarItemCustomContent {}

/**
 * A custom interactive component provided as `KBQ_NAVBAR_ITEM_TRIGGER`: it owns a popover and the item's
 * keyboard focus, so the item forwards focus into it and adds no click or button behavior of its own.
 */
@Component({
    selector: 'e2e-notifications-trigger',
    imports: [KbqIconModule],
    template: `
        <i kbq-icon="kbq-bell_16" color="empty"></i>
    `,
    providers: [{ provide: KBQ_NAVBAR_ITEM_TRIGGER, useExisting: forwardRef(() => E2eNotificationsTrigger) }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        '[attr.tabindex]': '-1',
        '(focus)': 'hasFocusState.set(true)',
        '(blur)': 'hasFocusState.set(false)'
    },
    hostDirectives: [
        {
            directive: KbqPopoverTrigger,
            inputs: ['kbqPopoverContent', 'kbqPopoverHeader', 'kbqPopoverPlacement']
        }
    ]
})
class E2eNotificationsTrigger implements KbqNavbarItemTrigger {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly focusMonitor = inject(FocusMonitor);

    protected readonly hasFocusState = signal(false);

    get hasFocus(): boolean {
        return this.hasFocusState();
    }

    focus(): void {
        this.host.nativeElement.focus();
    }

    focusViaKeyboard(): void {
        this.focusMonitor.focusVia(this.host.nativeElement, 'keyboard');
    }
}

/**
 * A navbar item hosting a custom interactive component next to a plain item: roving keyboard focus reaches
 * the component, and its popover opens from the keyboard with no synthetic clicks getting in the way.
 */
@Component({
    selector: 'e2e-navbar-item-custom-component',
    imports: [KbqNavbarModule, KbqIconModule, KbqBadgeModule, E2eNotificationsTrigger],
    template: `
        <div data-testid="e2eScreenshotTarget" style="height: 180px; display: flex">
            <kbq-vertical-navbar [expanded]="true">
                <kbq-navbar-container>
                    <kbq-navbar-item data-testid="plain-item">
                        <i kbq-icon="kbq-folder_16"></i>
                        <kbq-navbar-title>Tasks</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-navbar-item data-testid="custom-item" class="e2e-navbar-item_compact-leading">
                        <e2e-notifications-trigger
                            kbqNavbarItemContent
                            kbqPopoverContent="Body of the popover"
                            kbqPopoverHeader="Notifications"
                            kbqPopoverPlacement="right"
                        />
                        <kbq-navbar-title>Notifications</kbq-navbar-title>
                        <kbq-badge badgeColor="error" [compact]="true">2</kbq-badge>
                    </kbq-navbar-item>

                    <kbq-navbar-item data-testid="plain-notifications" class="e2e-navbar-item_compact-leading">
                        <span kbqNavbarItemContent class="e2e-navbar-item-leading">
                            <i kbq-icon="kbq-bell_16" color="empty"></i>
                        </span>
                        <kbq-navbar-title>Notifications</kbq-navbar-title>
                        <kbq-badge badgeColor="error" [compact]="true">2</kbq-badge>
                    </kbq-navbar-item>
                </kbq-navbar-container>

                <button kbq-navbar-toggle></button>
            </kbq-vertical-navbar>
        </div>
    `,
    styles: `
        .e2e-navbar-item-leading {
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .kbq-expanded .e2e-navbar-item-leading {
            justify-content: flex-start;
        }

        /* A titled item has an icon-sized leading slot, so its title starts on the plain item's text axis. */
        .e2e-navbar-item_compact-leading.kbq-expanded {
            --kbq-navbar-item-size-custom-content-width: var(--kbq-size-l);
            --kbq-navbar-item-size-custom-content-height: var(--kbq-size-l);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eNavbarItemCustomComponent'
    }
})
export class E2eNavbarItemCustomComponent {}
