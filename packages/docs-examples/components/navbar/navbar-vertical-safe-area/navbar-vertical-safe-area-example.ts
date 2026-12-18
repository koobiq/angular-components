import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqSafeArea } from '@koobiq/components/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqNavbarModule } from '@koobiq/components/navbar';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Navbar Vertical with Safe Area
 */
@Component({
    selector: 'navbar-vertical-safe-area-example',
    imports: [KbqDropdownModule, KbqIconModule, KbqNavbarModule, KbqSafeArea],
    template: `
        <div style="height: 480px" class="layout-row">
            <kbq-vertical-navbar>
                <kbq-navbar-container>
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
                            @for (action of item.actions; track action) {
                                <button kbq-dropdown-item type="button">{{ action }}</button>
                            }
                        </kbq-dropdown>
                    }
                </kbq-navbar-container>

                <button kbq-navbar-toggle type="button"></button>
            </kbq-vertical-navbar>

            <div style="overflow: auto; padding-left: 20px; padding-right: 20px" class="flex kbq-text-normal">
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
}
