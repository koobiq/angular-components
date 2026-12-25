import { ChangeDetectionStrategy, Component, computed, ViewEncapsulation } from '@angular/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconButton } from '@koobiq/components/icon';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tab action
 */
@Component({
    selector: 'tabs-tab-action-example',
    imports: [KbqTabsModule, KbqIconButton, KbqDropdownModule],
    template: `
        <kbq-tab-group>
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

        <kbq-tab-group underlined class="tabs-tab-action-example__underlined">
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
    styles: `
        .tabs-tab-action-example .kbq-tab-label {
            max-width: 7.5rem;
        }

        .tabs-tab-action-example__underlined {
            margin-top: var(--kbq-size-l);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'tabs-tab-action-example' }
})
export class TabsTabActionExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly tabs = computed(() => [
        this.t().bruteforce,
        this.t().hipsAlert,
        this.t().idsAlert,
        this.t().spamAttack,
        this.t().miscellaneous
    ]);
}
