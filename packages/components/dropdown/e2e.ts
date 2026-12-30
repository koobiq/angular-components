import { Directionality } from '@angular/cdk/bidi';
import { ChangeDetectionStrategy, Component, EventEmitter } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { KbqButtonModule } from '@koobiq/components/button';
import { KBQ_ANIMATIONS_CONFIG, KbqOptionModule } from '@koobiq/components/core';
import { KbqDividerModule } from '@koobiq/components/divider';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqTitleModule } from '@koobiq/components/title';
import { KbqDropdownModule } from './dropdown.module';

@Component({
    selector: 'e2e-dropdown-states',
    imports: [
        KbqDropdownModule,
        KbqButtonModule,
        KbqIconModule,
        KbqDividerModule,
        KbqTitleModule,
        KbqOptionModule
    ],
    template: `
        <button kbq-button data-testid="e2eDropdownTrigger" [kbqDropdownTriggerFor]="dropdown">
            Dropdown
            <i kbq-icon="kbq-chevron-down-s_16"></i>
        </button>

        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>

            <button kbq-dropdown-item class="kbq-active">Pressed item</button>

            <button kbq-dropdown-item class="kbq-active kbq-selected">Selected pressed item</button>

            <button kbq-dropdown-item>
                <i kbq-icon="kbq-bug_16" color="contrast"></i>
                Item with icon
            </button>

            <button kbq-dropdown-item data-testid="e2eSubmenuTrigger" [kbqDropdownTriggerFor]="submenu">
                Item with caption
                <div kbqDropdownItemCaption>Caption</div>
            </button>

            <button kbq-dropdown-item>
                <i kbq-icon="kbq-bug_16" color="contrast"></i>
                Item with icon and caption
                <div kbqDropdownItemCaption>Caption</div>
            </button>

            <button kbq-dropdown-item kbq-title>
                Item with kbq-title. In cryptography, a brute-force attack consists of an attacker submitting many
                passwords or passphrases with the hope of eventually guessing correctly. The attacker systematically
                checks all possible passwords and passphrases until the correct one is found.
            </button>

            <kbq-divider />

            <div kbqDropdownGroupHeader>Group header</div>

            <button kbq-dropdown-item>Item after header</button>

            <kbq-divider />

            <kbq-optgroup label="Subheading" />

            <button kbq-dropdown-item>Item after subheading</button>

            <kbq-divider />

            <button disabled kbq-dropdown-item>Disabled item</button>

            <button disabled kbq-dropdown-item>
                <i kbq-icon="kbq-bug_16" color="contrast"></i>
                Disabled with icon
            </button>

            <button kbq-dropdown-item progress>In progress</button>
            <button kbq-dropdown-item progress disabled>In progress and disabled</button>

            <kbq-dropdown-footer>Dropdown footer</kbq-dropdown-footer>
        </kbq-dropdown>

        <kbq-dropdown #submenu="kbqDropdown">
            <button kbq-dropdown-item>Submenu item</button>
            <button kbq-dropdown-item>
                Item with caption
                <div kbqDropdownItemCaption>Caption</div>
            </button>
            <kbq-divider />
            <kbq-optgroup label="Subheading" />
            <button kbq-dropdown-item data-testid="e2eSubmenu2Trigger" [kbqDropdownTriggerFor]="submenu2">
                <i kbq-icon="kbq-bug_16" color="contrast"></i>
                Item with icon
            </button>
            <button kbq-dropdown-item disabled>
                Disabled item
                <div kbqDropdownItemCaption>Caption</div>
            </button>
            <kbq-dropdown-footer>Dropdown footer</kbq-dropdown-footer>
        </kbq-dropdown>

        <kbq-dropdown #submenu2="kbqDropdown">
            <div kbqDropdownGroupHeader>Group header</div>
            <button kbq-dropdown-item disabled>Item disabled</button>
            <button kbq-dropdown-item data-testid="e2eSubmenu2ItemWithIcon">
                <i kbq-icon="kbq-bug_16" color="contrast"></i>
                Item with icon
            </button>
            <kbq-divider />
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: flex;
            height: 680px;
            width: 1020px;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownStates'
    }
})
export class E2eDropdownStates {}

@Component({
    selector: 'e2e-dropdown-motion',
    imports: [E2eDropdownStates],
    template: '<e2e-dropdown-states />',
    providers: [{ provide: KBQ_ANIMATIONS_CONFIG, useValue: { animationsDisabled: false } }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-testid': 'e2eDropdownMotion' }
})
export class E2eDropdownMotion {}

@Component({
    selector: 'e2e-dropdown-nested-ltr',
    imports: [KbqDropdownModule],
    template: `
        <div data-testid="dropdown_nested_ltr_default">
            <button
                id="dropdown_nested_ltr_default-trigger"
                style="position: fixed; left: 50px; top: 50px;"
                [kbqDropdownTriggerFor]="defaultRoot"
            >
                Toggle
            </button>
            <kbq-dropdown #defaultRoot="kbqDropdown">
                <button
                    id="dropdown_nested_ltr_default-level-one"
                    kbq-dropdown-item
                    [kbqDropdownTriggerFor]="defaultLevelOne"
                >
                    One
                </button>
                <button kbq-dropdown-item>Two</button>
            </kbq-dropdown>
            <kbq-dropdown #defaultLevelOne="kbqDropdown">
                <button kbq-dropdown-item>Four</button>
                <button kbq-dropdown-item>Five</button>
                <button kbq-dropdown-item>Six</button>
            </kbq-dropdown>
        </div>

        <div data-testid="dropdown_nested_ltr_fallback">
            <button
                id="dropdown_nested_ltr_fallback-trigger"
                style="position: fixed; right: 10px; top: 50%;"
                [kbqDropdownTriggerFor]="fallbackRoot"
            >
                Toggle
            </button>
            <kbq-dropdown #fallbackRoot="kbqDropdown">
                <button
                    id="dropdown_nested_ltr_fallback-level-one"
                    kbq-dropdown-item
                    [kbqDropdownTriggerFor]="fallbackLevelOne"
                >
                    One
                </button>
                <button kbq-dropdown-item>Two</button>
            </kbq-dropdown>
            <kbq-dropdown #fallbackLevelOne="kbqDropdown">
                <button kbq-dropdown-item>Four</button>
                <button kbq-dropdown-item>Five</button>
                <button kbq-dropdown-item>Six</button>
            </kbq-dropdown>
        </div>
    `,
    styles: `
        :host {
            display: block;
            position: relative;
            width: 100%;
            height: 720px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownNestedLtr'
    }
})
export class E2eDropdownNestedLtr {}

@Component({
    selector: 'e2e-dropdown-nested-rtl',
    imports: [KbqDropdownModule],
    template: `
        <div data-testid="dropdown_nested_rtl_default">
            <button
                id="dropdown_nested_rtl_default-trigger"
                style="position: fixed; left: 50%; top: 50%;"
                [kbqDropdownTriggerFor]="defaultRoot"
            >
                Toggle
            </button>
            <kbq-dropdown #defaultRoot="kbqDropdown">
                <button
                    id="dropdown_nested_rtl_default-level-one"
                    kbq-dropdown-item
                    [kbqDropdownTriggerFor]="defaultLevelOne"
                >
                    One
                </button>
                <button kbq-dropdown-item>Two</button>
            </kbq-dropdown>
            <kbq-dropdown #defaultLevelOne="kbqDropdown">
                <button kbq-dropdown-item>Four</button>
                <button kbq-dropdown-item>Five</button>
                <button kbq-dropdown-item>Six</button>
            </kbq-dropdown>
        </div>

        <div data-testid="dropdown_nested_rtl_fallback">
            <button
                id="dropdown_nested_rtl_fallback-trigger"
                style="position: fixed; left: 10px; top: 50%;"
                [kbqDropdownTriggerFor]="fallbackRoot"
            >
                Toggle
            </button>
            <kbq-dropdown #fallbackRoot="kbqDropdown">
                <button
                    id="dropdown_nested_rtl_fallback-level-one"
                    kbq-dropdown-item
                    [kbqDropdownTriggerFor]="fallbackLevelOne"
                >
                    One
                </button>
                <button kbq-dropdown-item>Two</button>
            </kbq-dropdown>
            <kbq-dropdown #fallbackLevelOne="kbqDropdown">
                <button kbq-dropdown-item>Four</button>
                <button kbq-dropdown-item>Five</button>
                <button kbq-dropdown-item>Six</button>
            </kbq-dropdown>
        </div>
    `,
    styles: `
        :host {
            display: block;
            position: relative;
            width: 100%;
            height: 720px;
        }
    `,
    providers: [{ provide: Directionality, useValue: { value: 'rtl', change: new EventEmitter() } }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownNestedRtl',
        dir: 'rtl'
    }
})
export class E2eDropdownNestedRtl {}

@Component({
    selector: 'e2e-dropdown-title-overflow',
    imports: [KbqDropdownModule, KbqTitleModule],
    template: `
        <button
            data-testid="dropdown_title_overflow_trigger"
            style="display: block; margin: 0 auto"
            [kbqDropdownTriggerFor]="dropdown"
        >
            Toggle
        </button>
        <kbq-dropdown #dropdown="kbqDropdown" [panelWidth]="150">
            <button data-testid="dropdown_title_overflow_plain" kbq-dropdown-item kbq-title>
                {{ longValue }}
            </button>
            <button data-testid="dropdown_title_overflow_complex" kbq-dropdown-item kbq-title>
                <div #kbqTitleContainer>
                    <div>Complex header</div>
                    <div #kbqTitleText>{{ longValue }}</div>
                </div>
            </button>
            <button data-testid="dropdown_title_overflow_explicit" kbq-dropdown-item kbq-title kbqPlacement="top">
                {{ longValue }}
            </button>
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: block;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownTitleOverflow'
    }
})
export class E2eDropdownTitleOverflow {
    protected readonly longValue =
        'Just a text and a long text and a long text and a long text and a long text and a long text and a long text';
}

@Component({
    selector: 'e2e-dropdown-title-overflow-right-edge',
    imports: [KbqDropdownModule, KbqTitleModule],
    template: `
        <div style="display: flex; justify-content: flex-end">
            <button data-testid="dropdown_title_right_edge_trigger" [kbqDropdownTriggerFor]="dropdown">Toggle</button>
        </div>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button data-testid="dropdown_title_right_edge_item" kbq-dropdown-item kbq-title>
                {{ longValue }}
            </button>
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: block;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownTitleOverflowRightEdge'
    }
})
export class E2eDropdownTitleOverflowRightEdge {
    protected readonly longValue =
        'Just a text and a long text and a long text and a long text and a long text and a long text and a long text';
}

@Component({
    selector: 'e2e-dropdown-item-action',
    imports: [KbqDropdownModule, KbqButtonModule, KbqIconModule, KbqTitleModule],
    template: `
        <button kbq-button data-testid="e2eDropdownItemActionTrigger" [kbqDropdownTriggerFor]="dropdown">
            Check
            <i kbq-icon="kbq-chevron-down-s_16"></i>
        </button>

        <kbq-dropdown #dropdown="kbqDropdown">
            <div kbq-dropdown-item data-testid="e2eDropdownItemActionDefault">
                Default with action
                <a kbq-icon-button kbqDropdownItemAction size="compact" aria-label="Settings" href="/settings">
                    <i kbq-icon="kbq-gear_16" color="contrast-fade"></i>
                </a>
            </div>

            <div kbq-dropdown-item class="kbq-active" data-testid="e2eDropdownItemActionPressed">
                Pressed row with action
                <a kbq-icon-button kbqDropdownItemAction size="compact" aria-label="Settings" href="/settings">
                    <i kbq-icon="kbq-gear_16" color="contrast-fade"></i>
                </a>
            </div>

            <div kbq-dropdown-item disabled data-testid="e2eDropdownItemActionDisabled">
                Disabled row and action
                <a disabled kbq-icon-button kbqDropdownItemAction size="compact" aria-label="Settings" href="/settings">
                    <i kbq-icon="kbq-gear_16" color="contrast-fade"></i>
                </a>
            </div>

            <div kbq-dropdown-item progress data-testid="e2eDropdownItemActionProgress">
                In progress row with action
                <a kbq-icon-button kbqDropdownItemAction size="compact" aria-label="Settings" href="/settings">
                    <i kbq-icon="kbq-gear_16" color="contrast-fade"></i>
                </a>
            </div>

            <div kbq-dropdown-item data-testid="e2eDropdownItemActionNested" [kbqDropdownTriggerFor]="nestedWithAction">
                Nested row with action
                <a kbq-icon-button kbqDropdownItemAction size="compact" aria-label="Settings" href="/settings">
                    <i kbq-icon="kbq-gear_16" color="contrast-fade"></i>
                </a>
            </div>

            <div
                kbq-dropdown-item
                kbq-title
                style="max-width: 250px; width: 250px"
                data-testid="e2eDropdownItemActionTruncated"
            >
                Row with a very long label that does not fit next to the action and gets truncated
                <a kbq-icon-button kbqDropdownItemAction size="compact" aria-label="Settings" href="/settings">
                    <i kbq-icon="kbq-gear_16" color="contrast-fade"></i>
                </a>
            </div>
        </kbq-dropdown>

        <kbq-dropdown #nestedWithAction="kbqDropdown">
            <button kbq-dropdown-item>Nested item</button>
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: flex;
            height: 250px;
            width: 270px;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownItemActionStates'
    }
})
export class E2eDropdownItemAction {}

@Component({
    selector: 'e2e-dropdown-scrollbar',
    imports: [KbqDropdownModule, KbqButtonModule],
    template: `
        <button kbq-button data-testid="e2eDropdownScrollbarTrigger" [kbqDropdownTriggerFor]="dropdown">
            Dropdown
        </button>

        <kbq-dropdown #dropdown="kbqDropdown">
            @for (item of items; track item) {
                <button kbq-dropdown-item>{{ item }}</button>
            }
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: flex;
            height: 400px;
            width: 400px;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownScrollbar'
    }
})
export class E2eDropdownScrollbar {
    protected readonly items = Array.from({ length: 40 }).map((_, i) => `Item #${i}`);
}

@Component({
    selector: 'e2e-dropdown-scrollbar-no-overflow',
    imports: [KbqDropdownModule, KbqButtonModule],
    template: `
        <button kbq-button data-testid="e2eDropdownNoOverflowTrigger" [kbqDropdownTriggerFor]="dropdown">
            Dropdown
        </button>

        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item 1</button>
            <button kbq-dropdown-item>Item 2</button>
            <button kbq-dropdown-item>Item 3</button>
            <kbq-dropdown-footer>Footer</kbq-dropdown-footer>
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: flex;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownScrollbarNoOverflow'
    }
})
export class E2eDropdownScrollbarNoOverflow {}

@Component({
    selector: 'e2e-dropdown-search',
    imports: [KbqDropdownModule, KbqButtonModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button kbq-button data-testid="e2eDropdownSearchTrigger" [kbqDropdownTriggerFor]="dropdown">Dropdown</button>

        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch>
                <input kbqInput placeholder="Search" [formControl]="control" />
            </kbq-form-field>

            <button kbq-dropdown-item>Item</button>
            <button kbq-dropdown-item class="kbq-selected">Selected item</button>
            <button kbq-dropdown-item disabled>Disabled item</button>
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: flex;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownSearchStates'
    }
})
export class E2eDropdownSearch {
    protected readonly control = new FormControl('');
}

@Component({
    selector: 'e2e-dropdown-safe-area',
    imports: [KbqDropdownModule, KbqButtonModule],
    template: `
        <button kbq-button data-testid="e2eDropdownSafeAreaTrigger" [kbqDropdownTriggerFor]="root">Dropdown</button>

        <kbq-dropdown #root="kbqDropdown">
            <button kbq-dropdown-item data-testid="e2eDropdownSafeAreaNested" [kbqDropdownTriggerFor]="submenu">
                Nested trigger
            </button>
            <button kbq-dropdown-item data-testid="e2eDropdownSafeAreaCrossed">Crossed sibling</button>
            <button kbq-dropdown-item data-testid="e2eDropdownSafeAreaNeutral">Untouched sibling</button>
        </kbq-dropdown>

        <kbq-dropdown #submenu="kbqDropdown">
            @for (item of submenuItems; track item) {
                <button kbq-dropdown-item>{{ item }}</button>
            }
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: flex;
            height: 400px;
            width: 500px;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownSafeAreaStates'
    }
})
export class E2eDropdownSafeArea {
    // A tall submenu widens the safe triangle, so the pointer can cross a sibling row while still
    // heading for the panel.
    protected readonly submenuItems = Array.from({ length: 6 }).map((_, i) => `Submenu item #${i}`);
}

@Component({
    selector: 'e2e-dropdown-panel-width',
    imports: [KbqDropdownModule, KbqButtonModule],
    template: `
        <button kbq-button data-testid="e2eDropdownPanelWidthTrigger" [kbqDropdownTriggerFor]="dropdown">
            Dropdown
        </button>

        <!-- Narrower than the default 200px panelMinWidth: the panel must not outgrow its own pane. -->
        <kbq-dropdown #dropdown="kbqDropdown" [panelWidth]="150">
            <button kbq-dropdown-item>Item</button>
            <button kbq-dropdown-item>Another item</button>
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: flex;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownPanelWidthStates'
    }
})
export class E2eDropdownPanelWidth {}

@Component({
    selector: 'e2e-dropdown-search-scoping',
    imports: [KbqDropdownModule, KbqButtonModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button kbq-button data-testid="e2eDropdownNestedTrigger" [kbqDropdownTriggerFor]="nestedDropdown">
            Nested
        </button>
        <kbq-dropdown #nestedDropdown="kbqDropdown">
            <button kbq-dropdown-item>
                <kbq-form-field noBorders data-testid="e2eNestedInItem">
                    <input kbqInput [formControl]="itemControl" />
                </kbq-form-field>
            </button>
            <div class="e2e-nested-wrapper">
                <kbq-form-field noBorders data-testid="e2eNestedInWrapper">
                    <input kbqInput [formControl]="wrapperControl" />
                </kbq-form-field>
            </div>
        </kbq-dropdown>

        <button kbq-button data-testid="e2eDropdownLegacyTrigger" [kbqDropdownTriggerFor]="legacyDropdown">
            Legacy
        </button>
        <kbq-dropdown #legacyDropdown="kbqDropdown">
            <kbq-form-field class="kbq-form-field_without-borders" data-testid="e2eLegacySearch">
                <input kbqInput placeholder="Search" [formControl]="legacyControl" />
            </kbq-form-field>
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>

        <button kbq-button data-testid="e2eDropdownNonFirstTrigger" [kbqDropdownTriggerFor]="nonFirstDropdown">
            NonFirst
        </button>
        <kbq-dropdown #nonFirstDropdown="kbqDropdown">
            <button kbq-dropdown-item>Header</button>
            <kbq-form-field noBorders data-testid="e2eNonFirstSearch">
                <input kbqInput placeholder="Filter" [formControl]="nonFirstControl" />
            </kbq-form-field>
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: flex;
            gap: var(--kbq-size-s);
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownSearchScoping'
    }
})
export class E2eDropdownSearchScoping {
    protected readonly itemControl = new FormControl('');
    protected readonly wrapperControl = new FormControl('');
    protected readonly legacyControl = new FormControl('');
    protected readonly nonFirstControl = new FormControl('');
}

@Component({
    selector: 'e2e-dropdown-icon-button-trigger',
    imports: [KbqDropdownModule, KbqIconModule],
    template: `
        <button
            type="button"
            kbq-icon-button="kbq-ellipsis-vertical_16"
            color="theme"
            data-testid="e2eDropdownIconButtonTrigger"
            aria-label="Open menu"
            [kbqDropdownTriggerFor]="dropdown"
        ></button>

        <button
            type="button"
            kbq-icon-button="kbq-ellipsis-vertical_16"
            color="theme"
            data-testid="e2eDropdownIconButtonDisabledTrigger"
            aria-label="Open menu"
            disabled
            [kbqDropdownTriggerFor]="disabledDropdown"
        ></button>

        <kbq-dropdown #dropdown="kbqDropdown" [panelWidth]="200">
            <button kbq-dropdown-item>Item</button>
            <button kbq-dropdown-item>Other item</button>
            <button kbq-dropdown-item>Third item</button>
        </kbq-dropdown>

        <kbq-dropdown #disabledDropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `,
    styles: `
        :host {
            display: flex;
            align-items: flex-start;
            gap: var(--kbq-size-m);
            height: 220px;
            width: 280px;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDropdownIconButtonTriggerStates'
    }
})
export class E2eDropdownIconButtonTrigger {}
