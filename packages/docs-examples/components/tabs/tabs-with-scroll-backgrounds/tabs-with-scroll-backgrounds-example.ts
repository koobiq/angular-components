import { ChangeDetectionStrategy, Component, computed, ViewEncapsulation } from '@angular/core';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tabs with scroll backgrounds
 */
@Component({
    selector: 'tabs-with-scroll-backgrounds-example',
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group transparent class="kbq-layout-padding-l example-tabs-with-scroll-backgrounds__row_bg">
            @for (tab of tabs(); track tab) {
                <kbq-tab [label]="tab" />
            }
        </kbq-tab-group>
        <kbq-tab-group transparent class="kbq-layout-padding-l example-tabs-with-scroll-backgrounds__row_bg-secondary">
            @for (tab of tabs(); track tab) {
                <kbq-tab [label]="tab" />
            }
        </kbq-tab-group>
        <kbq-tab-group transparent class="kbq-layout-padding-l example-tabs-with-scroll-backgrounds__row_theme-less">
            @for (tab of tabs(); track tab) {
                <kbq-tab [label]="tab" />
            }
        </kbq-tab-group>
        <kbq-tab-group transparent class="kbq-layout-padding-l example-tabs-with-scroll-backgrounds__row_error-less">
            @for (tab of tabs(); track tab) {
                <kbq-tab [label]="tab" />
            }
        </kbq-tab-group>
        <kbq-tab-group transparent class="kbq-layout-padding-l example-tabs-with-scroll-backgrounds__row_warning-less">
            @for (tab of tabs(); track tab) {
                <kbq-tab [label]="tab" />
            }
        </kbq-tab-group>
        <kbq-tab-group transparent class="kbq-layout-padding-l example-tabs-with-scroll-backgrounds__row_success-less">
            @for (tab of tabs(); track tab) {
                <kbq-tab [label]="tab" />
            }
        </kbq-tab-group>
    `,
    styleUrl: 'tabs-with-scroll-backgrounds-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-layout-column'
    }
})
export class TabsWithScrollBackgroundsExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly tabs = computed(() => [
        this.t().bruteforce,
        this.t().complexAttack,
        this.t().ddos,
        this.t().hipsAlert,
        this.t().idsIpsAlert,
        this.t().zeroDay,
        this.t().xss,
        this.t().malware,
        'Ransomware',
        'Phishing'
    ]);
}
