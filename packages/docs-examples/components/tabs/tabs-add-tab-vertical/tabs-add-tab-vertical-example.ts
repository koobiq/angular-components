import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    Injector,
    signal,
    viewChildren
} from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { PopUpPlacements } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { KbqTabLink, KbqTabsModule } from '@koobiq/components/tabs';
import { KbqTitleModule } from '@koobiq/components/title';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { type ExampleTranslation, TRANSLATIONS } from './l10n';

type TabSource = { key: keyof ExampleTranslation } | { added: number };

/**
 * @title Tabs add tab vertical
 */
@Component({
    selector: 'tabs-add-tab-vertical-example',
    imports: [KbqTabsModule, KbqButtonModule, KbqIconModule, KbqTitleModule, KbqToolTipModule, KbqScrollbarViewport],
    template: `
        <div class="example-tab-nav-bar__wrapper">
            <nav kbqTabNavBar vertical class="example-tab-nav-bar" [tabNavPanel]="tabNavPanel">
                @for (tab of tabs(); track tab.id) {
                    <a
                        kbqTabLink
                        kbq-title
                        class="example-tab-link"
                        [kbqPlacement]="PopUpPlacements.Right"
                        [active]="activeTabId() === tab.id"
                        (click)="activeTabId.set(tab.id)"
                    >
                        {{ tab.label }}
                        @if (activeTabId() === tab.id) {
                            <div class="example-tab-close">
                                <button
                                    type="button"
                                    color="contrast-fade"
                                    kbq-icon-button="kbq-xmark-s_16"
                                    kbqTooltip="Remove tab"
                                    aria-label="Remove tab"
                                    (click)="removeTab(tab.id, $event)"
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
            <h2 [style.margin-top.px]="0">{{ activeTab().label }}</h2>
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

    private readonly baseTabSources: readonly TabSource[] = [
        { key: 'bruteforce' },
        { key: 'complexAttack' },
        { key: 'ddos' },
        { key: 'hipsAlert' }
    ];
    private nextAddedTabNumber = this.baseTabSources.length + 1;
    private readonly tabSources = signal<TabSource[]>([...this.baseTabSources]);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly PopUpPlacements = PopUpPlacements;
    protected readonly tabs = computed(() =>
        this.tabSources().map((source) => {
            if ('key' in source) {
                return { id: source.key, label: this.t()[source.key] };
            }

            return { id: `added-${source.added}`, label: `${this.t().longTab} ${source.added}` };
        })
    );
    protected readonly activeTabId = signal<string>('bruteforce');
    protected readonly activeTab = computed(
        () => this.tabs().find((tab) => tab.id === this.activeTabId()) ?? { id: '', label: '' }
    );

    protected addTab(): void {
        const number = this.nextAddedTabNumber++;
        const id = `added-${number}`;

        this.tabSources.update((sources) => [...sources, { added: number }]);
        this.activeTabId.set(id);

        afterNextRender(() => this.tabLinks().at(-1)?.focus(), { injector: this.injector });
    }

    protected removeTab(id: string, event: Event): void {
        event.stopPropagation();

        const tabs = this.tabs();
        const index = tabs.findIndex((tab) => tab.id === id);

        if (index === -1) return;

        this.tabSources.update((sources) =>
            sources.filter((source) => ('key' in source ? source.key : `added-${source.added}`) !== id)
        );

        const remaining = this.tabs();

        if (remaining.length > 0) {
            this.activeTabId.set(remaining[Math.max(0, index - 1)]!.id);
        }
    }
}
