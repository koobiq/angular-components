import { afterNextRender, ChangeDetectionStrategy, Component, inject, Injector, signal } from '@angular/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { kbqScrollbarOptionsProvider } from '@koobiq/components/scrollbar';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { KbqTitleModule } from '@koobiq/components/title';

/**
 * Applies visual-state classes to the tab labels of the group marked with `testid`.
 *
 * Throws on an index the group doesn't have, rather than letting an out-of-range access quietly drop the
 * state and rewrite a screenshot baseline the next time the group's tab count changes.
 */
const e2eTabLabelStateSetter = (testid: string) => {
    const labels = document.querySelectorAll(`[data-testid="${testid}"] .kbq-tab-label`);

    return (index: number, ...classes: string[]): void => {
        const label = labels[index];

        if (!label) {
            throw new Error(`[${testid}] no .kbq-tab-label at index ${index}, the group has ${labels.length}`);
        }

        label.classList.add(...classes);
    };
};

@Component({
    selector: 'e2e-tabs-states',
    imports: [KbqTabsModule, KbqIconModule],
    template: `
        <!--
            Rendered on demand rather than with the page, so that a spec can load the fonts first: the paginated
            strips scroll their selected tab into view from a measurement of the labels — see e2eWaitForFonts.
        -->
        @if (shown()) {
            <!-- base -->
            <kbq-tab-group>
                @for (tab of tabs.slice(0, 2); track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$index === 1" [label]="tab">Active tab is {{ tab }}</kbq-tab>
                }
            </kbq-tab-group>

            <!-- base with icons -->
            <kbq-tab-group data-testid="e2eTabsWithIcons" [activeTab]="tabs[5]">
                @for (tab of tabs; track tab) {
                    <kbq-tab [tabId]="tab">
                        <ng-template kbq-tab-label>
                            <i kbq-icon="kbq-bug_16"></i>
                            {{ tab }}
                        </ng-template>
                        Active tab is {{ tab }}
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- underlined with icons only -->
            <kbq-tab-group underlined data-testid="e2eTabsUnderlinedIconsOnly">
                @for (tab of tabs.slice(0, 5); track tab) {
                    <kbq-tab>
                        <ng-template kbqTabLabel iconOnly>
                            <i kbq-icon="kbq-bug_16"></i>
                        </ng-template>
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- underlined -->
            <kbq-tab-group underlined data-testid="e2eTabsUnderlined">
                @for (tab of tabs; track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$index === 1">
                        <ng-template kbq-tab-label>
                            <i kbq-icon="kbq-bug_16"></i>
                            {{ tab }}
                        </ng-template>
                        Active tab is {{ tab }}
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- stretched -->
            <kbq-tab-group kbq-stretch-tabs [activeTab]="tabs[2]">
                @for (tab of tabs.slice(0, 2); track tab) {
                    <kbq-tab [disabled]="$first" [tabId]="tab" [label]="tab">Active tab is {{ tab }}</kbq-tab>
                }
            </kbq-tab-group>

            <!-- underlined with text and icon states -->
            <kbq-tab-group underlined data-testid="e2eTabsUnderlinedTextIcon">
                @for (tab of tabs.slice(0, 4); track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$index === 3">
                        <ng-template kbq-tab-label>
                            <i kbq-icon="kbq-bug_16"></i>
                            Text {{ $index }}
                        </ng-template>
                        Active tab is {{ tab }}
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- stretched with icons -->
            <kbq-tab-group kbq-stretch-tabs>
                @for (tab of tabs.slice(0, 2); track tab) {
                    <kbq-tab [tabId]="tab">
                        <ng-template kbq-tab-label>
                            <i kbq-icon="kbq-bug_16"></i>
                            {{ tab }}
                        </ng-template>
                        Active tab is {{ tab }}
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- stretched and underlined -->
            <kbq-tab-group kbq-stretch-tabs underlined>
                @for (tab of tabs.slice(0, 2); track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$last">
                        <ng-template kbq-tab-label>
                            <i kbq-icon="kbq-bug_16"></i>
                            {{ tab }}
                        </ng-template>
                        Active tab is {{ tab }}
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- underlined with text and icon disabled -->
            <kbq-tab-group underlined data-testid="e2eTabsUnderlinedTextIconDisabled" [onSurface]="true">
                @for (tab of tabs.slice(0, 1); track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$first">
                        <ng-template kbq-tab-label>
                            <i kbq-icon="kbq-bug_16"></i>
                            Text {{ $index }}
                        </ng-template>
                        Active tab is {{ tab }}
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- vertical -->
            <kbq-tab-group vertical [style.height.px]="100">
                @for (tab of tabs; track tab) {
                    <kbq-tab [disabled]="$index === 1" [tabId]="tab" [label]="tab">Active tab is {{ tab }}</kbq-tab>
                }
            </kbq-tab-group>

            <!-- vertical with icons -->
            <kbq-tab-group vertical [style.height.px]="100" [activeTab]="tabs[2]">
                @for (tab of tabs; track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$index === 1">
                        <ng-template kbq-tab-label>
                            <i kbq-icon="kbq-bug_16"></i>
                            {{ tab }}
                        </ng-template>
                        Active tab is {{ tab }}
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- vertical with icons only -->
            <kbq-tab-group
                vertical
                data-testid="e2eTabsVerticalIconsOnly"
                [style.height.px]="130"
                [activeTab]="tabs[2]"
            >
                @for (tab of tabs; track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$index === 1">
                        <ng-template kbqTabLabel iconOnly>
                            <i kbq-icon="kbq-bug_16"></i>
                        </ng-template>
                        Active tab is {{ tab }}
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- base on-surface -->
            <kbq-tab-group [onSurface]="true">
                @for (tab of tabs.slice(0, 2); track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$index === 1" [label]="tab">Active tab is {{ tab }}</kbq-tab>
                }
            </kbq-tab-group>

            <!-- base with icons on-surface -->
            <kbq-tab-group data-testid="e2eTabsWithIconsOnSurface" [onSurface]="true" [activeTab]="tabs[5]">
                @for (tab of tabs; track tab) {
                    <kbq-tab [tabId]="tab">
                        <ng-template kbq-tab-label>
                            <i kbq-icon="kbq-bug_16"></i>
                            {{ tab }}
                        </ng-template>
                        Active tab is {{ tab }}
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- underlined on-surface -->
            <kbq-tab-group underlined data-testid="e2eTabsUnderlinedOnSurface" [onSurface]="true">
                @for (tab of tabs; track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$index === 1">
                        <ng-template kbq-tab-label>
                            <i kbq-icon="kbq-bug_16"></i>
                            {{ tab }}
                        </ng-template>
                        Active tab is {{ tab }}
                    </kbq-tab>
                }
            </kbq-tab-group>

            <!-- vertical on-surface -->
            <kbq-tab-group vertical [onSurface]="true" [style.height.px]="100">
                @for (tab of tabs; track tab) {
                    <kbq-tab [disabled]="$index === 1" [tabId]="tab" [label]="tab">Active tab is {{ tab }}</kbq-tab>
                }
            </kbq-tab-group>

            <!-- transparent -->
            <kbq-tab-group [transparent]="true">
                @for (tab of tabs.slice(0, 2); track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$index === 1" [label]="tab">Active tab is {{ tab }}</kbq-tab>
                }
            </kbq-tab-group>

            <!-- transparent on-surface -->
            <kbq-tab-group [transparent]="true" [onSurface]="true">
                @for (tab of tabs.slice(0, 2); track tab) {
                    <kbq-tab [tabId]="tab" [disabled]="$index === 1" [label]="tab">Active tab is {{ tab }}</kbq-tab>
                }
            </kbq-tab-group>

            <!-- vertical bound to false: the layout must follow the binding, not the attribute -->
            <kbq-tab-group data-testid="e2eTabsVerticalBoundFalse" [vertical]="false">
                @for (tab of tabs.slice(0, 2); track tab) {
                    <kbq-tab [tabId]="tab" [label]="tab">Active tab is {{ tab }}</kbq-tab>
                }
            </kbq-tab-group>

            <!-- nav bar on-surface -->
            <nav kbqTabNavBar [onSurface]="true">
                @for (tab of tabs.slice(0, 3); track tab) {
                    <a kbqTabLink [active]="$first" [disabled]="$index === 1">{{ tab }}</a>
                }
            </nav>

            <!-- nav bar transparent on-surface -->
            <nav kbqTabNavBar [transparent]="true" [onSurface]="true">
                @for (tab of tabs.slice(0, 3); track tab) {
                    <a kbqTabLink [active]="$first" [disabled]="$index === 1">{{ tab }}</a>
                }
            </nav>
        } @else {
            <button type="button" data-testid="e2eTabsStatesTrigger" (click)="show()">Show tabs</button>
        }
    `,
    styles: `
        :host {
            display: inline-grid;
            grid-template-columns: repeat(3, 400px);
            gap: var(--kbq-size-m);
            padding: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTabsStates'
    }
})
export class E2eTabsStates {
    private readonly injector = inject(Injector);

    protected readonly tabs = [
        'BruteForce',
        'Complex Attack',
        'DDoS',
        'HIPS alert',
        'IDS/IPS Alert',
        'Zero-Day Exploit',
        'XSS',
        'Malware',
        'Ransomware',
        'Phishing'
    ] as const;
    protected readonly shown = signal(false);

    protected show(): void {
        this.shown.set(true);

        // Registered separately rather than as one callback: an index that drifts out of range throws,
        // and a shared callback would let that failure silently skip every setup after it — which is
        // how a stale index once emptied two groups' states without any test noticing.
        afterNextRender(() => this.setupTabsUnderlinedIconsOnlyStates(), { injector: this.injector });
        afterNextRender(() => this.setupTabsUnderlinedTextIconStates(), { injector: this.injector });
        afterNextRender(() => this.setupTabsVerticalIconsOnlyStates(), { injector: this.injector });
    }

    private setupTabsUnderlinedIconsOnlyStates(): void {
        const setState = e2eTabLabelStateSetter('e2eTabsUnderlinedIconsOnly');

        setState(0, 'kbq-hover', 'cdk-keyboard-focused');
        setState(1, 'kbq-hover');
        setState(2, 'kbq-hover', 'cdk-keyboard-focused');
        setState(4, 'cdk-keyboard-focused');
    }

    private setupTabsUnderlinedTextIconStates(): void {
        const setState = e2eTabLabelStateSetter('e2eTabsUnderlinedTextIcon');

        // The focused state goes on the group's last, disabled tab: a fifth tab to carry it on its own
        // would push the group past the 400px grid column and clip its focus ring out of the shot.
        setState(0, 'kbq-hover', 'cdk-keyboard-focused');
        setState(1, 'kbq-hover');
        setState(2, 'kbq-hover', 'cdk-keyboard-focused');
        setState(3, 'cdk-keyboard-focused');
    }

    private setupTabsVerticalIconsOnlyStates(): void {
        const setState = e2eTabLabelStateSetter('e2eTabsVerticalIconsOnly');

        setState(0, 'cdk-keyboard-focused');
        setState(2, 'cdk-keyboard-focused');
    }
}

type TabNavBarScenario = { testid: string; disabled: boolean };

@Component({
    selector: 'e2e-tab-nav-bar',
    imports: [KbqTabsModule],
    template: `
        @for (s of scenarios; track s.testid) {
            <div [attr.data-testid]="s.testid">
                <nav kbqTabNavBar>
                    <a kbqTabLink [disabled]="s.disabled">Tab link</a>
                </nav>
            </div>
        }
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: column;
            gap: var(--kbq-size-l);
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTabNavBar'
    }
})
export class E2eTabNavBar {
    protected readonly scenarios: TabNavBarScenario[] = [
        { testid: 'tabNavBar_default', disabled: false },
        { testid: 'tabNavBar_disabled', disabled: true }
    ];
}

@Component({
    selector: 'e2e-tabs-scrollbar-flash',
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group vertical class="e2e-tab-group" data-testid="e2eTabsFlashOverflowing">
            @for (tab of manyTabs; track tab) {
                <kbq-tab [tabId]="tab" [label]="tab">Active tab is {{ tab }}</kbq-tab>
            }
        </kbq-tab-group>

        <kbq-tab-group vertical class="e2e-tab-group" data-testid="e2eTabsFlashFitting">
            @for (tab of fewTabs; track tab) {
                <kbq-tab [tabId]="tab" [label]="tab">Active tab is {{ tab }}</kbq-tab>
            }
        </kbq-tab-group>
    `,
    styles: `
        :host {
            display: flex;
            gap: var(--kbq-size-l);
            padding: var(--kbq-size-m);
        }

        /* The strip only scrolls against a height cap, and a vertical group's height is its own. */
        .e2e-tab-group {
            width: 240px;
            height: 120px;
        }
    `,
    providers: [
        // The reveal lasts hideDelay and nothing brings it back, so the default second would make this
        // a race against page load rather than a test of the behaviour.
        kbqScrollbarOptionsProvider({ hideDelay: 5000 })
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTabsScrollbarFlash'
    }
})
export class E2eTabsScrollbarFlash {
    // Against the 120px cap the fixture sets: this many labels overflow the strip, three do not.
    protected readonly manyTabs: string[] = Array.from({ length: 12 }, (_, index) => `Tab ${index + 1}`);
    protected readonly fewTabs: string[] = ['Tab 1', 'Tab 2', 'Tab 3'];
}

@Component({
    selector: 'e2e-tabs-vertical-scroll-mask',
    imports: [KbqTabsModule],
    template: `
        @for (testid of groups; track testid) {
            <kbq-tab-group vertical class="e2e-tabs-vertical-scroll-mask" [attr.data-testid]="testid">
                @for (tab of tabs; track tab) {
                    <kbq-tab [tabId]="tab" [label]="tab">{{ tab }}</kbq-tab>
                }
            </kbq-tab-group>
        }

        <nav
            kbqTabNavBar
            vertical
            dir="rtl"
            class="e2e-tabs-vertical-scroll-mask"
            data-testid="e2eTabNavBarScrollMaskRtl"
            [tabNavPanel]="tabNavPanel"
        >
            @for (tab of tabs; track tab) {
                <a kbqTabLink [active]="$first">{{ tab }}</a>
            }
        </nav>
        <div #tabNavPanel="kbqTabNavPanel" kbqTabNavPanel></div>

        <!-- A transparent strip over two coloured halves: the mask must fade into whatever is behind it. -->
        <div class="e2e-tabs-vertical-scroll-mask_on-color" data-testid="e2eTabNavBarScrollMaskOnColor">
            <div
                class="e2e-tabs-vertical-scroll-mask_on-color__backdrop e2e-tabs-vertical-scroll-mask_on-color__backdrop_theme"
            ></div>
            <div
                class="e2e-tabs-vertical-scroll-mask_on-color__backdrop e2e-tabs-vertical-scroll-mask_on-color__backdrop_error"
            ></div>
            <nav kbqTabNavBar vertical class="e2e-tabs-vertical-scroll-mask_on-color__nav-bar" [transparent]="true">
                @for (tab of tabs; track tab) {
                    <a kbqTabLink [active]="$first">{{ tab }}</a>
                }
            </nav>
        </div>
    `,
    styles: `
        :host {
            display: inline-flex;
            gap: var(--kbq-size-l);
            padding: var(--kbq-size-m);
        }

        /* The strip only scrolls against a height cap, and a vertical group's height is its own. */
        .e2e-tabs-vertical-scroll-mask {
            width: 120px;
            height: 160px;
        }

        /* The coloured halves sit behind the transparent strip, so the mask fades into them rather
         * than the default background. */
        .e2e-tabs-vertical-scroll-mask_on-color {
            position: relative;
            width: 120px;
            height: 160px;
        }

        .e2e-tabs-vertical-scroll-mask_on-color__backdrop {
            position: absolute;
            left: 0;
            right: 0;
            height: 50%;
        }

        .e2e-tabs-vertical-scroll-mask_on-color__backdrop_theme {
            top: 0;
            background: var(--kbq-background-theme-less);
        }

        .e2e-tabs-vertical-scroll-mask_on-color__backdrop_error {
            bottom: 0;
            background: var(--kbq-background-error-less);
        }

        .e2e-tabs-vertical-scroll-mask_on-color__nav-bar {
            position: relative;
            width: 100%;
            height: 100%;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTabsVerticalScrollMask'
    }
})
export class E2eTabsVerticalScrollMask {
    // The spec scrolls each strip to the edge its name says is faded out.
    protected readonly groups = ['e2eTabsScrollMaskAfter', 'e2eTabsScrollMaskBoth', 'e2eTabsScrollMaskBefore'];
    protected readonly tabs: string[] = Array.from({ length: 10 }, (_, index) => `Tab ${index + 1}`);
}

@Component({
    selector: 'e2e-tabs-sizing',
    imports: [KbqTabsModule, KbqIconModule, KbqTitleModule],
    template: `
        <div class="e2e-tabs-sizing" data-testid="e2eScreenshotTarget">
            <div class="e2e-tabs-sizing__vertical">
                <div class="e2e-tabs-sizing__cap" data-testid="e2eTabsSizingVerticalShort">
                    <kbq-tab-group vertical class="e2e-tabs-sizing__stack">
                        <kbq-tab [tabId]="shortTab" [label]="shortTab">{{ shortTab }}</kbq-tab>
                    </kbq-tab-group>
                </div>

                <div class="e2e-tabs-sizing__cap" data-testid="e2eTabsSizingVerticalLong">
                    <kbq-tab-group vertical class="e2e-tabs-sizing__stack">
                        <kbq-tab [tabId]="longTab" [label]="longTab">{{ longTab }}</kbq-tab>
                    </kbq-tab-group>
                </div>

                <div class="e2e-tabs-sizing__cap" data-testid="e2eTabsSizingVerticalNavBarShort">
                    <nav kbqTabNavBar vertical class="e2e-tabs-sizing__stack">
                        <a kbqTabLink [active]="true">{{ shortTab }}</a>
                    </nav>
                </div>

                <div class="e2e-tabs-sizing__cap" data-testid="e2eTabsSizingVerticalNavBarLong">
                    <nav kbqTabNavBar vertical class="e2e-tabs-sizing__stack">
                        <a kbqTabLink [active]="true">{{ longTab }}</a>
                    </nav>
                </div>
            </div>

            <div class="e2e-tabs-sizing__horizontal">
                <kbq-tab-group class="e2e-tabs-sizing__min" data-testid="e2eTabsSizingHorizontalMin">
                    @for (tab of shortTabs; track tab) {
                        <kbq-tab [label]="tab">{{ tab }}</kbq-tab>
                    }
                </kbq-tab-group>

                <kbq-tab-group
                    underlined
                    class="e2e-tabs-sizing__min"
                    data-testid="e2eTabsSizingHorizontalMinUnderlined"
                >
                    @for (tab of shortTabs; track tab) {
                        <kbq-tab [label]="tab">{{ tab }}</kbq-tab>
                    }
                </kbq-tab-group>

                <kbq-tab-group class="e2e-tabs-sizing__max" data-testid="e2eTabsSizingHorizontalMax">
                    @for (tab of longTabs; track $index) {
                        <kbq-tab [label]="tab">{{ tab }}</kbq-tab>
                    }
                </kbq-tab-group>

                <kbq-tab-group underlined class="e2e-tabs-sizing__max" data-testid="e2eTabsSizingHorizontalMaxIcons">
                    @for (tab of longTabs; track $index) {
                        <kbq-tab>
                            <ng-template kbqTabLabel>
                                <i kbq-icon="kbq-bug_16"></i>
                                <span class="e2e-tabs-sizing__label" kbq-title>{{ tab }}</span>
                            </ng-template>
                            {{ tab }}
                        </kbq-tab>
                    }
                </kbq-tab-group>
            </div>
        </div>
    `,
    styles: `
        :host {
            display: block;
        }

        .e2e-tabs-sizing {
            display: flex;
            flex-direction: column;
            gap: var(--kbq-size-l);
            box-sizing: border-box;
            width: 860px;
            padding: var(--kbq-size-m);
        }

        .e2e-tabs-sizing__vertical {
            display: flex;
            gap: var(--kbq-size-l);
        }

        .e2e-tabs-sizing__cap {
            width: 120px;
        }

        .e2e-tabs-sizing__cap .e2e-tabs-sizing__stack {
            --kbq-tabs-size-tab-stack-vertical-max-width: max-content;

            width: 100%;
            height: 160px;
        }

        .e2e-tabs-sizing__horizontal {
            display: flex;
            flex-direction: column;
            gap: var(--kbq-size-l);
        }

        .e2e-tabs-sizing__min {
            --kbq-tabs-size-tab-item-min-width: 96px;
        }

        .e2e-tabs-sizing__max {
            --kbq-tabs-size-tab-item-max-width: 160px;
        }

        .e2e-tabs-sizing__label {
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTabsSizing'
    }
})
export class E2eTabsSizing {
    protected readonly shortTab = 'Short';
    protected readonly longTab = 'A very very very very long label that overflows the capped column';
    protected readonly shortTabs = ['One', 'Two', 'Three', 'Four'];
    protected readonly longTabs = Array.from({ length: 8 }, (_, index) => `Long tab label ${index + 1} that overflows`);
}
