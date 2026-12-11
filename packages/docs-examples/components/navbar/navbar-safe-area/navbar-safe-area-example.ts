import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqSafeArea } from '@koobiq/components/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqNavbarModule } from '@koobiq/components/navbar';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Navbar with Safe Area
 */
@Component({
    selector: 'navbar-safe-area-example',
    imports: [KbqDropdownModule, KbqNavbarModule, KbqSafeArea],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                @for (item of t().items; track item.title) {
                    <kbq-navbar-item
                        #trigger="kbqDropdownTrigger"
                        kbqSafeArea
                        [class.kbq-active]="trigger.opened"
                        [collapsable]="false"
                        [kbqDropdownTriggerFor]="dropdown"
                    >
                        <kbq-navbar-title>{{ item.title }}</kbq-navbar-title>
                    </kbq-navbar-item>

                    <kbq-dropdown #dropdown="kbqDropdown">
                        @for (action of item.actions; track action) {
                            <button kbq-dropdown-item type="button">{{ action }}</button>
                        }
                    </kbq-dropdown>
                }
            </kbq-navbar-container>
        </kbq-navbar>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavbarSafeAreaExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
