import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkScrollable } from '@angular/cdk/overlay';
import {
    type AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    signal,
    viewChild,
    type WritableSignal
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { auditTime, map } from 'rxjs';
import { KbqBadgeModule } from '@koobiq/components/badge';
import {
    type KbqButtonColor,
    KbqButtonModule,
    type KbqButtonStyleInput,
    KbqButtonStyles
} from '@koobiq/components/button';
import { KbqComponentColors, KbqFormattersModule, PopUpPlacements } from '@koobiq/components/core';
import { KbqDd, KbqDl, KbqDt } from '@koobiq/components/dl';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqOverflowItemsModule } from '@koobiq/components/overflow-items';
import { KbqNativeScrollbar } from '@koobiq/components/scrollbar';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { KbqTopBarModule } from '@koobiq/components/top-bar';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

type ExampleAction = {
    id: string;
    icon?: string;
    text?: string;
    ariaLabel?: string;
    action?: () => void;
    style: KbqButtonStyleInput;
    color: KbqButtonColor;
    alwaysVisible?: boolean;
};

/**
 * @title TopBar Overflow
 */
@Component({
    selector: 'top-bar-overflow-example',
    imports: [
        CdkScrollable,
        KbqTopBarModule,
        KbqButtonModule,
        KbqToolTipModule,
        KbqIconModule,
        KbqDl,
        KbqDt,
        KbqDd,
        KbqBadgeModule,
        KbqDropdownModule,
        KbqOverflowItemsModule,
        KbqNativeScrollbar,
        KbqFormattersModule
    ],
    template: `
        <kbq-top-bar [withShadow]="hasOverflow()">
            <div class="kbq-layout-align-center-center" kbqTopBarContainer placement="start">
                <div class="example-kbq-top-bar__title" kbqTopBarTitle>
                    <span class="kbq-truncate-line kbq-layout-margin-right-xs">{{ t().page }}</span>

                    <span class="example-kbq-top-bar__counter">{{ 13294 | kbqNumber: '' : 'en-US' }}</span>
                </div>
            </div>
            <div kbqTopBarSpacer></div>
            <div kbqTopBarContainer placement="end">
                <div #kbqOverflowItems="kbqOverflowItems" kbqOverflowItems>
                    @for (action of actions(); track action.id) {
                        <button
                            kbq-button
                            type="button"
                            [kbqOverflowItem]="action.id"
                            [kbqStyle]="action.style"
                            [color]="action.color"
                            [attr.aria-label]="action.text || action.ariaLabel"
                            [kbqPlacement]="PopUpPlacements.Bottom"
                            [kbqTooltipArrow]="false"
                            [kbqTooltipDisabled]="canTooltipBeAppied(action)"
                            [kbqTooltip]="action.text || action.ariaLabel"
                            [alwaysVisible]="action?.alwaysVisible"
                        >
                            @if (action.icon) {
                                <i kbq-icon="" [class]="action.icon"></i>
                            }
                            @if (canTooltipBeAppied(action)) {
                                {{ action.text }}
                            }
                        </button>
                    }

                    <div kbqOverflowItemsResult>
                        <button
                            kbq-button
                            type="button"
                            [attr.aria-label]="t().more"
                            [kbqStyle]="KbqButtonStyles.Transparent"
                            [color]="KbqComponentColors.Contrast"
                            [kbqDropdownTriggerFor]="appDropdown"
                        >
                            <i kbq-icon="kbq-ellipsis-horizontal_16"></i>
                        </button>

                        <kbq-dropdown #appDropdown="kbqDropdown">
                            @for (action of actions(); track action.id) {
                                @if (kbqOverflowItems.hiddenItemIDs().has(action.id)) {
                                    <button kbq-dropdown-item type="button">
                                        {{ action.text || action.ariaLabel }}
                                    </button>
                                }
                            }
                        </kbq-dropdown>
                    </div>
                </div>
            </div>
        </kbq-top-bar>
        <div kbqNativeScrollbar class="overflow-content-example" cdkScrollable>
            <div style="height: 600px">
                <kbq-dl>
                    <kbq-dt>{{ t().description }}</kbq-dt>
                    <kbq-dd>
                        NASA describes a case where a person accidentally ended up in an area close to a vacuum
                        (pressure below 1 Pa) due to an air leak from a spacesuit.
                    </kbq-dd>

                    <kbq-dt>{{ t().status }}</kbq-dt>
                    <kbq-dd>
                        <kbq-badge>{{ t().badge }}</kbq-badge>
                    </kbq-dd>

                    <kbq-dt>{{ t().additionalInformation }}</kbq-dt>
                    <kbq-dd>
                        Space is an endless expanse full of mysteries and wonders. It begins beyond our atmosphere and
                        stretches to the farthest corners of the Universe. In space, there are billions of stars,
                        planets, and galaxies, each with its own unique story and characteristics. Exploring space helps
                        us better understand not only the Universe itself but also our place within it.
                        <br />
                        <br />
                        One of the most fascinating aspects of space is its infinity. Scientists still cannot determine
                        exactly where the Universe ends. There are theories that it may be infinite or have certain
                        boundaries. This opens up many questions about what lies beyond the visible universe and what
                        forms of life might exist on other planets. Space research also plays a crucial role in the
                        development of technologies on Earth. Many inventions we use in everyday life were developed
                        thanks to space programs. For example, satellite navigation, communication systems, and even
                        some medical technologies have their roots in space exploration. This shows how studying space
                        can benefit humanity as a whole. Finally, space inspires creativity and dreams. Since childhood,
                        we have looked at the stars and wondered what might exist beyond our planet. Movies, books, and
                        art often draw inspiration from space, creating images that capture the imagination. This drive
                        for exploration and discovery makes space not only a scientific but also a cultural part of our
                        lives.
                    </kbq-dd>
                </kbq-dl>
            </div>
        </div>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: column;
            height: 400px;
            border-radius: var(--kbq-size-border-radius);
            border: 1px solid var(--kbq-line-contrast-less);
            background: var(--kbq-background-bg);

            .kbq-top-bar {
                border-radius: var(--kbq-size-border-radius) var(--kbq-size-border-radius) 0 0;
            }
        }

        .overflow-content-example {
            height: 100%;
            overflow-y: auto;
            scroll-behavior: smooth;
            padding: 0 var(--kbq-size-xxl);
        }

        .example-kbq-top-bar__counter {
            color: var(--kbq-foreground-contrast-tertiary);
            flex: 1;
        }

        .example-kbq-top-bar__title {
            display: inline-flex;
            white-space: nowrap;
            min-width: 100px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TopBarOverflowExample implements AfterViewInit {
    protected readonly scrollable = viewChild.required(CdkScrollable);

    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly isDesktop = toSignal(
        inject(BreakpointObserver)
            .observe('(min-width: 768px)')
            .pipe(
                takeUntilDestroyed(),
                map(({ matches }) => matches)
            ),
        { initialValue: true }
    );
    readonly hasOverflow: WritableSignal<boolean | undefined> = signal(false);
    readonly actions = computed<ExampleAction[]>(() => [
        {
            id: 'search',
            icon: 'kbq-magnifying-glass_16',
            ariaLabel: this.t().search,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent
        },
        {
            id: 'list',
            icon: 'kbq-list_16',
            ariaLabel: this.t().list,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent
        },
        {
            id: 'filter',
            icon: 'kbq-filter_16',
            ariaLabel: this.t().filter,
            color: KbqComponentColors.Contrast,
            style: KbqButtonStyles.Transparent
        },
        { id: 'button1', text: this.t().addObject, color: KbqComponentColors.Contrast, style: '', alwaysVisible: true },
        { id: 'button2', text: this.t().button, color: KbqComponentColors.ContrastFade, style: '' }
    ]);
    protected readonly PopUpPlacements = PopUpPlacements;
    protected readonly KbqComponentColors = KbqComponentColors;
    protected readonly KbqButtonStyles = KbqButtonStyles;

    ngAfterViewInit() {
        this.scrollable()
            .elementScrolled()
            .pipe(auditTime(300))
            .subscribe(() => this.hasOverflow.set(this.scrollable().measureScrollOffset('top') > 0));
    }

    // only show tooltip on button icon
    canTooltipBeAppied(action: ExampleAction): boolean {
        return (!!action.text && this.isDesktop()) || (!action.icon && !!action.text);
    }
}
