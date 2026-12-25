import { ChangeDetectionStrategy, Component, computed, ViewEncapsulation } from '@angular/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconButton } from '@koobiq/components/icon';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tab action vertical
 */
@Component({
    selector: 'tabs-tab-action-vertical-example',
    imports: [KbqTabsModule, KbqIconButton, KbqDropdownModule],
    template: `
        <kbq-tab-group vertical>
            @for (tab of tabs(); track tab) {
                <kbq-tab [label]="tab">
                    <ng-template kbqTabAction>
                        <button
                            type="button"
                            tabindex="-1"
                            kbq-icon-button="kbq-ellipsis-vertical_16"
                            color="contrast-fade"
                            size="compact"
                            [attr.aria-label]="t().actions"
                            [kbqDropdownTriggerFor]="dropdown"
                        ></button>
                    </ng-template>
                    {{ tab }}
                </kbq-tab>
            }
        </kbq-tab-group>

        <kbq-dropdown #dropdown>
            <button kbq-dropdown-item type="button">{{ t().rename }}</button>
            <button kbq-dropdown-item type="button">{{ t().close }}</button>
        </kbq-dropdown>
    `,
    styleUrl: 'tabs-tab-action-vertical-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'tabs-tab-action-vertical-example' }
})
export class TabsTabActionVerticalExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly tabs = computed(() => [
        this.t().bruteforce,
        this.t().hipsAlert,
        this.t().idsAlert,
        this.t().spamAttack
    ]);
}
