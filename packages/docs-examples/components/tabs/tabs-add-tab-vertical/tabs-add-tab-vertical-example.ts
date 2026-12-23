import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    Injector,
    viewChildren
} from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { KbqTabLink, KbqTabsModule } from '@koobiq/components/tabs';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tabs add tab vertical
 */
@Component({
    selector: 'tabs-add-tab-vertical-example',
    imports: [KbqTabsModule, KbqButtonModule, KbqIconModule, KbqToolTipModule, KbqScrollbarViewport],
    template: `
        <div class="example-tab-nav-bar__wrapper">
            <nav kbqTabNavBar vertical class="example-tab-nav-bar" [tabNavPanel]="tabNavPanel">
                @for (tab of tabs; track tab) {
                    <a kbqTabLink class="example-tab-link" [active]="activeTab === tab" (click)="activeTab = tab">
                        {{ tab }}
                        @if (activeTab === tab) {
                            <div class="example-tab-close">
                                <button
                                    type="button"
                                    color="contrast-fade"
                                    kbq-icon-button="kbq-xmark-s_16"
                                    kbqTooltip="Remove tab"
                                    aria-label="Remove tab"
                                    (click)="removeTab(tab, $event)"
                                    (keydown)="$event.stopPropagation()"
                                ></button>
                            </div>
                        }
                    </a>
                }
            </nav>
            <button
                type="button"
                class="example-tab-add-button"
                color="contrast-fade"
                kbq-button
                aria-label="Add"
                kbqTooltip="Add tab"
                (click)="addTab()"
                (keydown)="$event.stopPropagation()"
            >
                <i kbq-icon="kbq-plus_16"></i>
            </button>
        </div>

        <div
            #tabNavPanel="kbqTabNavPanel"
            kbqScrollbarViewport
            kbqTabNavPanel
            class="example-tabs-add-tab-vertical__content"
        >
            <h2 [style.margin-top.px]="0">{{ activeTab }}</h2>
            <p>
                In cryptography, a brute-force attack consists of an attacker submitting many passwords or passphrases
                with the hope of eventually guessing correctly. The attacker systematically checks all possible
                passwords and passphrases until the correct one is found. Alternatively, the attacker can attempt to
                guess the key which is typically created from the password using a key derivation function. This is
                known as an exhaustive key search. This approach doesn't depend on intellectual tactics; rather, it
                relies on making several attempts.
            </p>
            <p>
                In cryptography, a brute-force attack consists of an attacker submitting many passwords or passphrases
                with the hope of eventually guessing correctly. The attacker systematically checks all possible
                passwords and passphrases until the correct one is found. Alternatively, the attacker can attempt to
                guess the key which is typically created from the password using a key derivation function. This is
                known as an exhaustive key search. This approach doesn't depend on intellectual tactics; rather, it
                relies on making several attempts.
            </p>
        </div>
    `,
    styleUrl: './tabs-add-tab-vertical-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TabsAddTabVerticalExample {
    private readonly injector = inject(Injector);

    private readonly tabLinks = viewChildren(KbqTabLink);

    protected readonly t = injectTranslation(TRANSLATIONS);

    private readonly defaultTabs = computed(() => [
        this.t().bruteforce,
        this.t().complexAttack,
        this.t().ddos,
        this.t().hipsAlert
    ]);
    private baseTabs: string[] = [];

    protected tabs: string[] = [];
    protected activeTab: string = '';

    constructor() {
        effect(() => {
            // Rebuild the localized tabs on a locale switch, keeping the tabs added at runtime.
            const base = this.defaultTabs();
            const added = this.tabs.filter((tab) => !this.baseTabs.includes(tab));

            this.baseTabs = base;
            this.tabs = [...base, ...added];

            if (!this.tabs.includes(this.activeTab)) {
                this.activeTab = this.tabs[0]!;
            }
        });
    }

    protected addTab(): void {
        const newTab = `${this.t().longTab} ${this.tabs.length + 1}`;

        this.tabs = [...this.tabs, newTab];
        this.activeTab = newTab;

        afterNextRender(() => this.tabLinks().at(-1)?.focus(), { injector: this.injector });
    }

    protected removeTab(tab: string, event: Event): void {
        event.stopPropagation();
        const index = this.tabs.indexOf(tab);

        this.tabs = this.tabs.filter((t) => t !== tab);

        if (this.tabs.length > 0) {
            this.activeTab = this.tabs[Math.max(0, index - 1)]!;
        }
    }
}
