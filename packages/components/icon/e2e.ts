import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqFileUploadModule } from '@koobiq/components/file-upload';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import {
    KbqIcon,
    KbqIconButton,
    KbqIconItem,
    KbqIconModule,
    KbqIconRegistry,
    kbqIconsResolverProvider
} from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqLink, KbqLinkPrefix, KbqLinkSuffix } from '@koobiq/components/link';
import { KbqNavbarModule } from '@koobiq/components/navbar';
import { KbqSplitButtonModule } from '@koobiq/components/split-button';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { KbqTagsModule } from '@koobiq/components/tags';

type IconStates = {
    color: KbqComponentColors;
};

type IconItemStates = IconStates & {
    state?: 'big' | 'fade';
};

type IconButtonStates = IconStates & {
    state: 'disabled' | 'compact' | 'focused' | 'hover';
};

@Component({
    selector: 'e2e-icon-state-and-style',
    imports: [
        KbqIconButton,
        KbqIconItem,
        KbqIcon
    ],
    template: `
        <div>
            <table data-testid="e2eIconTable">
                @for (row of iconStates; track $index) {
                    <tr>
                        @for (cell of row; track $index) {
                            <td>
                                <i kbq-icon="kbq-chevron-down-s_16" [color]="cell.color"></i>
                            </td>
                        }
                    </tr>
                }

                @for (row of iconItemStates; track $index) {
                    <tr>
                        @for (cell of row; track $index) {
                            <td>
                                <i
                                    kbq-icon-item="kbq-chevron-down-s_16"
                                    [color]="cell.color"
                                    [big]="cell.state === 'big'"
                                    [fade]="cell.state === 'fade'"
                                ></i>
                            </td>
                        }
                    </tr>
                }

                @for (row of iconButtonStates; track $index) {
                    <tr class="e2e-icon-button-row">
                        @for (cell of row; track $index) {
                            <td>
                                <i
                                    kbq-icon-button="kbq-chevron-down-s_16"
                                    [color]="cell.color"
                                    [size]="cell.state === 'compact' ? 'compact' : 'normal'"
                                    [disabled]="cell.state === 'disabled'"
                                    [class.kbq-hovered]="cell.state === 'hover'"
                                    [class.cdk-keyboard-focused]="cell.state === 'focused'"
                                ></i>
                            </td>
                        }
                    </tr>
                }

                @for (row of iconButtonStates; track $index) {
                    <tr class="e2e-icon-button-row">
                        @for (cell of row; track $index) {
                            <td>
                                <button
                                    kbq-icon-button="kbq-chevron-down-s_16"
                                    [color]="cell.color"
                                    [size]="cell.state === 'compact' ? 'compact' : 'normal'"
                                    [disabled]="cell.state === 'disabled'"
                                    [class.kbq-hovered]="cell.state === 'hover'"
                                    [class.cdk-keyboard-focused]="cell.state === 'focused'"
                                ></button>
                            </td>
                        }
                    </tr>
                }
            </table>

            <!--
                The --kbq-icon-*-color tokens are consumed with a var() fallback instead of being
                declared on .kbq-icon, so a container can re-theme the icons inside it. The second row
                must not match the first.
            -->
            <table data-testid="e2eIconTokenOverrideTable">
                <tr>
                    <td>
                        <i kbq-icon="kbq-chevron-down-s_16" [color]="warningColor"></i>
                    </td>
                    <td>
                        <i kbq-icon="kbq-chevron-down-s_16" [color]="errorColor"></i>
                    </td>
                </tr>
                <tr class="e2e-icon-token-override">
                    <td>
                        <i kbq-icon="kbq-chevron-down-s_16" [color]="warningColor"></i>
                    </td>
                    <td>
                        <i kbq-icon="kbq-chevron-down-s_16" [color]="errorColor"></i>
                    </td>
                </tr>
            </table>
        </div>
    `,
    styles: `
        :host {
            td {
                vertical-align: top;
                width: 50px;
            }

            .e2e-icon-token-override {
                --kbq-icon-warning-color: var(--kbq-foreground-success);
                --kbq-icon-error-color: var(--kbq-foreground-theme);
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l kbq-layout-margin-bottom-l kbq-layout-column',
        'data-testid': 'e2eIconStateAndStyle'
    }
})
export class E2eIconStateAndStyle {
    protected readonly colors: KbqComponentColors[] = Array.from(
        new Set(Object.values(KbqComponentColors)).values()
    ).filter((color) => color !== KbqComponentColors.ThemeFade);
    protected readonly warningColor = KbqComponentColors.Warning;
    protected readonly errorColor = KbqComponentColors.Error;
    iconStates: IconStates[][] = [
        this.colors.map((color) => ({ color }))
    ];
    iconItemStates: IconItemStates[][] = [
        this.colors.map((color) => ({ color })),

        this.colors.map((color) => ({
            color,
            state: 'big'
        })),

        this.colors.map((color) => ({
            color,
            state: 'fade'
        }))
    ];
    iconButtonStates: IconButtonStates[][] = [
        this.colors.map((color) => ({
            color,
            state: 'hover'
        })),

        this.colors.map((color) => ({
            color,
            state: 'compact'
        })),

        this.colors.map((color) => ({
            color,
            state: 'disabled'
        })),

        this.colors.map((color) => ({
            color,
            state: 'focused'
        }))
    ];
}

@Component({
    selector: 'e2e-icon-svg',
    imports: [
        KbqIconModule,
        KbqTagsModule,
        KbqButtonModule,
        KbqSplitButtonModule,
        KbqFileUploadModule,
        KbqLink,
        KbqLinkPrefix,
        KbqLinkSuffix,
        KbqFormFieldModule,
        KbqInputModule,
        FormsModule,
        KbqNavbarModule,
        KbqTabsModule
    ],
    template: `
        <table style="max-width: 120px">
            <tr>
                <td><i kbq-icon="kbq-chevron-down-s_16"></i></td>

                <td><i kbq-icon="kbq-arrow-up-from-line_24"></i></td>

                <td><i kbq-icon="kbq-chevron-up_32"></i></td>

                <td><i kbq-icon="kbq-file-pdf-o_48"></i></td>

                <td><i kbq-icon="kbq-play_64"></i></td>
            </tr>
        </table>

        <div class="kbq-layout-column kbq-layout-gap-xs">
            <div class="kbq-layout-row kbq-layout-gap-xs">
                <kbq-tag>
                    <i kbqTagPrefix kbq-icon="kbq-circle-check_16"></i>
                    Tag
                    <i kbqTagRemove kbq-icon-button="kbq-xmark-s_16"></i>
                </kbq-tag>
                <kbq-tag>
                    <i kbqTagPrefix kbq-icon="kbq-circle-check_16"></i>
                    Tag
                    <i kbqTagRemove kbq-icon-button="kbq-xmark-s_16"></i>
                </kbq-tag>
            </div>

            <div class="kbq-layout-row kbq-layout-gap-xs">
                <button kbq-button>
                    <i kbq-icon="kbq-play_16"></i>
                    Button
                </button>
                <button kbq-button>
                    Button
                    <i kbq-icon="kbq-chevron-down-s_16"></i>
                </button>
            </div>

            <div class="kbq-layout-row kbq-layout-gap-xs">
                <kbq-split-button>
                    <button kbq-button>
                        <i kbq-icon="kbq-play_16"></i>
                        Split button
                    </button>
                    <button kbq-button aria-label="More options">
                        <i kbq-icon="kbq-chevron-down-s_16"></i>
                    </button>
                </kbq-split-button>

                <kbq-split-button>
                    <button kbq-button>
                        <i kbq-icon="kbq-play_16"></i>
                        Split button
                    </button>
                    <button kbq-button aria-label="More options">
                        <i kbq-icon="kbq-chevron-down-s_16"></i>
                    </button>
                </kbq-split-button>
            </div>

            <div class="kbq-layout-row kbq-layout-gap-xs">
                <kbq-multiple-file-upload>
                    <ng-template #kbqFileIcon>
                        <i kbq-icon="kbq-file-o_16"></i>
                    </ng-template>
                </kbq-multiple-file-upload>

                <kbq-multiple-file-upload>
                    <ng-template #kbqFileIcon>
                        <i kbq-icon="kbq-file-o_16"></i>
                    </ng-template>
                </kbq-multiple-file-upload>
            </div>

            <div class="kbq-layout-row kbq-layout-gap-xs">
                <kbq-file-upload>
                    <i kbq-icon="kbq-file-o_16"></i>
                </kbq-file-upload>
                <kbq-file-upload>
                    <i kbq-icon="kbq-file-o_16"></i>
                </kbq-file-upload>
            </div>

            <div class="kbq-layout-row kbq-layout-align-start-end">
                <p class="kbq-layout-margin-top-3xs kbq-layout-margin-bottom-3xs">
                    Text
                    <a kbqLink size="big">
                        <i kbq-icon="kbq-calendar-o_16" kbqLinkPrefix></i>
                        both icons
                        <i kbq-icon="kbq-arrow-right_16" kbqLinkSuffix></i>
                    </a>
                    text.
                </p>

                <p class="kbq-layout-margin-top-3xs kbq-layout-margin-bottom-3xs">
                    Text
                    <a kbqLink>
                        <i kbq-icon="kbq-calendar-o_16" kbqLinkPrefix></i>
                        both icons
                        <i kbq-icon="kbq-arrow-right_16" kbqLinkSuffix></i>
                    </a>
                    text.
                </p>

                <p class="kbq-layout-margin-top-3xs kbq-layout-margin-bottom-3xs">
                    Text
                    <a kbqLink external>external with icon</a>
                    text.
                </p>
            </div>

            <div class="kbq-layout-row">
                <div>
                    <kbq-form-field style="width: 200px">
                        <input
                            kbqInputPassword
                            placeholder="kbqInputPassword"
                            [ngModel]="inputMonoValue()"
                            (ngModelChange)="inputMonoValue.set($event)"
                        />

                        <kbq-password-toggle />

                        <kbq-reactive-password-hint>8 - 15 symbols</kbq-reactive-password-hint>

                        <kbq-reactive-password-hint [hasError]="true">Min length</kbq-reactive-password-hint>
                    </kbq-form-field>
                </div>

                <div style="height: 80px">
                    <kbq-vertical-navbar class="kbq-hovered">
                        <kbq-navbar-container>
                            <kbq-navbar-item>
                                <i kbq-icon="kbq-diamond_16"></i>
                                <kbq-navbar-title>Issues</kbq-navbar-title>
                            </kbq-navbar-item>
                        </kbq-navbar-container>
                        <kbq-navbar-toggle />
                    </kbq-vertical-navbar>
                </div>

                <div>
                    <kbq-tab-group [(activeTab)]="selectedTabId">
                        @for (tab of tabs; track tab) {
                            <kbq-tab [tabId]="tab.tabId">
                                <ng-template kbq-tab-label>
                                    <i [kbq-icon]="tab.icon"></i>
                                    {{ tab.tabId }}
                                </ng-template>
                                id: {{ selectedTabId }}
                            </kbq-tab>
                        }
                    </kbq-tab-group>

                    <kbq-form-field style="width: 200px">
                        <input kbqInput [ngModel]="inputMonoValue()" (ngModelChange)="inputMonoValue.set($event)" />

                        <kbq-cleaner />
                    </kbq-form-field>
                </div>
            </div>
        </div>
    `,
    styles: `
        :host {
            height: 570px;
            max-width: 660px;
        }
    `,
    providers: [
        KbqIconRegistry,
        kbqIconsResolverProvider((name) => `/assets/SVGIcons/${name.replace(/^kbq-/, '')}.svg`)
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l kbq-layout-margin-bottom-l kbq-layout-column',
        'data-testid': 'e2eIconSvg'
    }
})
export class E2eIconSvg {
    readonly inputMonoValue = signal('P@a$$w0rd');
    readonly tabs = [
        { tabId: 'files', icon: 'kbq-folder-open_16' },
        { tabId: 'settings', icon: 'kbq-gear_16' },
        { tabId: 'tasks', icon: 'kbq-bars-horizontal_16' }
    ];
    selectedTabId: string = 'settings';
}

/**
 * SVG icons inside a real dropdown overlay. The fixture used to fake the panel with dropdown styles
 * borrowed into `E2eIconSvg`, because screenshotting the fixture host with the overlay open was
 * unstable; the overlay pane itself is a stable target and needs no borrowed CSS.
 */
@Component({
    selector: 'e2e-icon-svg-dropdown',
    imports: [KbqIconModule, KbqButtonModule, KbqDropdownModule],
    template: `
        <button kbq-button data-testid="e2eIconSvgDropdownTrigger" [kbqDropdownTriggerFor]="dropdown">Dropdown</button>

        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>
                <i kbq-icon="kbq-circle-check_16"></i>
                Item with icon
            </button>

            <button kbq-dropdown-item>
                <i kbq-icon="kbq-play_16"></i>
                Another item
            </button>
        </kbq-dropdown>
    `,
    providers: [
        KbqIconRegistry,
        kbqIconsResolverProvider((name) => `/assets/SVGIcons/${name.replace(/^kbq-/, '')}.svg`)
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        // `kbq-layout-column` without a cross-axis alignment stretches the flex-item trigger button to the
        // host's full width — and the dropdown matches its trigger's width — which is what blew the
        // `04-*.png` baselines out to the viewport width over two short items.
        class: 'kbq-layout-margin-top-l kbq-layout-margin-bottom-l kbq-layout-column kbq-layout-align-start-start',
        'data-testid': 'e2eIconSvgDropdown'
    }
})
export class E2eIconSvgDropdown {}

/** An unregistered icon name next to a literal projected `<svg>` — the docs navbar's GitHub-link pattern. */
@Component({
    selector: 'e2e-icon-unresolved-name',
    imports: [KbqIcon],
    template: `
        <i kbq-icon="kbq-unregistered-name_16" data-testid="e2eIconUnresolvedName">
            <svg data-testid="e2eIconProjectedSvg" viewBox="0 0 16 16"><path d="M0 0h16v16H0z" /></svg>
        </i>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l kbq-layout-margin-bottom-l',
        'data-testid': 'e2eIconUnresolvedNameHost'
    }
})
export class E2eIconUnresolvedName {}

/** A recommended icon action: one click per pointer, Enter and Space activation. */
@Component({
    selector: 'e2e-icon-button-native-activation',
    imports: [KbqIconButton],
    template: `
        <a href="#next">Next</a>
        <button
            type="button"
            kbq-icon-button="kbq-plus_16"
            aria-label="Add"
            (click)="clicks.update((count) => count + 1)"
        ></button>
        <span data-testid="e2eIconButtonClicks">{{ clicks() }}</span>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eIconButtonNativeActivation'
    }
})
export class E2eIconButtonNativeActivation {
    readonly clicks = signal(0);
}

/** Icon size stays from the icon name; size only changes the padding/hit area. */
@Component({
    selector: 'e2e-icon-button-size',
    imports: [KbqIconButton],
    template: `
        <button
            type="button"
            kbq-icon-button="kbq-chevron-down-s_16"
            data-testid="e2eIconButtonNormalButton"
            aria-label="Normal button"
        ></button>
        <i kbq-icon-button="kbq-chevron-down-s_16" data-testid="e2eIconButtonNormalIcon" aria-label="Normal icon"></i>
        <button
            type="button"
            kbq-icon-button="kbq-chevron-down-s_16"
            size="compact"
            data-testid="e2eIconButtonCompactButton"
            aria-label="Compact button"
        ></button>
        <i
            kbq-icon-button="kbq-chevron-down-s_16"
            size="compact"
            data-testid="e2eIconButtonCompactIcon"
            aria-label="Compact icon"
        ></i>
        <i kbq-icon-button="kbq-magnifying-glass_24" data-testid="e2eIconButtonWideIcon" aria-label="Wide icon"></i>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        // Without a cross-axis alignment the row stretches every item to the tallest one (the 24px icon),
        // and the geometry assertions would measure the stretch, not the padding.
        class: 'kbq-layout-row kbq-layout-align-start-start kbq-layout-gap-s',
        'data-testid': 'e2eIconButtonSize'
    }
})
export class E2eIconButtonSize {}
