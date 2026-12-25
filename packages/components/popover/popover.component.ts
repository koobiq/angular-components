import {
    CdkTrapFocus,
    ConfigurableFocusTrapFactory,
    FOCUS_TRAP_INERT_STRATEGY,
    FocusMonitor,
    type FocusOrigin,
    FocusTrapFactory
} from '@angular/cdk/a11y';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import {
    type CdkScrollable,
    type FlexibleConnectedPositionStrategy,
    type OverlayConfig,
    type OverlayRef,
    ScrollDispatcher,
    type ScrollStrategy
} from '@angular/cdk/overlay';
import { _getEventTarget } from '@angular/cdk/platform';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
    type AfterContentInit,
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    type DestroyRef,
    Directive,
    type ElementRef,
    EventEmitter,
    inject,
    InjectionToken,
    input,
    type InputSignal,
    type OnChanges,
    type OnInit,
    type Provider,
    type SimpleChanges,
    type TemplateRef,
    type Type,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { outputFromObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { defer, filter, merge, NEVER, take } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    applyPopupMargins,
    EmptyFocusTrapStrategy,
    ESCAPE,
    KBQ_OVERLAY_LAYERS,
    kbqAnimationsDisabled,
    type KbqCaretRect,
    KbqComponentColors,
    kbqCreateCaretOrigin,
    kbqInjectA11yLocaleConfiguration,
    kbqMarkEventPreventHide,
    kbqOptionalNumberAttribute,
    KbqOverflowShadowBottom,
    KbqOverflowShadowContainer,
    KbqOverflowShadowTop,
    type KbqOverlayOrigin,
    KbqPopUp,
    type KbqPopUpPlacementValues,
    type KbqPopUpSizeValues,
    KbqPopUpTrigger,
    kbqRepositionScrollStrategyFactory,
    kbqSafeAreaTriggerProvider,
    kbqSiblingPopupProvider,
    type KbqStickToWindowPlacementValues,
    KbqTestId,
    PopUpPlacements,
    PopUpSizes,
    PopUpTriggers,
    PopUpVisibility,
    POSITION_TO_CSS_MAP
} from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';

export const defaultOffsetYWithArrow = 8;

/** Leave delay applied to a hover-triggered popover when `kbqLeaveDelay` is not bound. */
export const defaultHoverLeaveDelay = 500;

/** Default `kbqPopoverBackdropClass`. */
const defaultBackdropClass = 'cdk-overlay-transparent-backdrop';

/** Debounce of the scroll-shadow container's scroll handling, in milliseconds. */
const contentObserverDebounce = 15;

/** DOM event names the shared pop-up base records right before opening on a pointer or focus event. */
const passiveOpenEvents = ['mouseenter', 'focus'];

let nextUniqueId = 0;

/**
 * Focus-trap wiring of a popover panel.
 *
 * Provided on the panel components rather than on `KbqPopoverModule`: both entries are injector-wide, so at
 * module level they replaced the CDK inert strategy for every other focus trap in the importing injector.
 *
 * @docs-private
 */
export const KBQ_POPOVER_FOCUS_TRAP_PROVIDERS: Provider[] = [
    { provide: FocusTrapFactory, useClass: ConfigurableFocusTrapFactory },
    { provide: FOCUS_TRAP_INERT_STRATEGY, useClass: EmptyFocusTrapStrategy }
];

@Component({
    selector: 'kbq-popover-component',
    imports: [
        NgTemplateOutlet,
        KbqButtonModule,
        KbqIconModule,
        KbqScrollbarViewport,
        CdkTrapFocus,
        KbqOverflowShadowContainer,
        KbqOverflowShadowTop,
        KbqOverflowShadowBottom,
        KbqTestId
    ],
    templateUrl: './popover.component.html',
    styleUrls: ['./popover.scss', './popover-tokens.scss'],
    providers: KBQ_POPOVER_FOCUS_TRAP_PROVIDERS,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        '(keydown.esc)': 'onEscape($event)'
    },
    preserveWhitespaces: false
})
export class KbqPopoverComponent extends KbqPopUp implements AfterViewInit {
    /** Accessible name for the icon-only close button. */
    protected readonly a11yLocaleConfiguration = kbqInjectA11yLocaleConfiguration();

    private readonly popoverElement = viewChild<ElementRef<HTMLElement>>('popover');
    readonly cdkTrapFocus = viewChild.required(CdkTrapFocus);

    /** @docs-private */
    readonly overflowContainer = viewChild(KbqOverflowShadowContainer);
    private readonly scrollbarViewport = viewChild(KbqScrollbarViewport);

    private dismissedWithEscape = false;

    /** @docs-private */
    protected override readonly animationsDisabled = kbqAnimationsDisabled({ includeReducedMotion: false });

    /** Debounce of the scroll-shadow container's scroll handling, in milliseconds. */
    protected readonly contentObserverDebounce = contentObserverDebounce;
    override prefix = 'kbq-popover';

    // Safe arrow inset from popover.scss: the 24px arrow padding plus half of its 12px square.
    protected override arrowCenterInset = 30;
    override header: string | TemplateRef<any> = '';
    footer: string | TemplateRef<any> = '';

    /** The trigger that opened the panel; a panel rendered on its own has none. */
    override trigger: KbqPopoverTrigger | undefined;
    isTrapFocus: boolean = false;
    hasCloseButton: boolean = false;

    /** Id of the panel element, referenced by the trigger's `aria-controls`. Written by the trigger. */
    panelId: string | undefined;

    /** Accessible name of the panel, used when there is no header to label it. Written by the trigger. */
    ariaLabel: string | undefined;
    protected readonly componentColors = KbqComponentColors;

    /**
     * Panel element (`.kbq-popover`), not the component host.
     *
     * Deliberately shadows the injected `KbqPopUp.elementRef`: the base measures and decorates the visible
     * panel, so both `applyPopupMargins` here and `setStickPosition`/`addEventListenerForHide` in the base
     * must resolve to the same element. The confirm template carries the matching `#popover` reference.
     */
    override get elementRef(): ElementRef<HTMLElement> {
        return this.popoverElement()!;
    }

    /** Id of the header text node, referenced by the panel's `aria-labelledby`. */
    get headerId(): string {
        return `${this.panelId}-header`;
    }

    /**
     * Whether the header can name the dialog. Only a string header renders a text node with an id to point
     * `aria-labelledby` at; a template header is arbitrary markup, so those panels fall back to `ariaLabel`.
     */
    protected get labelledByHeader(): boolean {
        return !!this.header && !this.isTemplateRef(this.header);
    }

    ngAfterViewInit() {
        let reopening = false;

        this.visibleChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((state) => {
            if (this.offset !== null && state && this.elementRef) {
                applyPopupMargins(
                    this.renderer,
                    this.elementRef.nativeElement,
                    this.prefix,
                    `${this.offset!.toString()}px`
                );

                this.setStickPosition();
            }

            if (state) {
                this.detectChanges();
                this.updateArrowPosition();

                if (reopening && this.trigger?.capturesFocusOnOpen) {
                    this.cdkTrapFocus().focusTrap.focusInitialElement();
                }

                reopening = false;
            }

            // Every closing path ends here, and the panel is still in the DOM at this point, so this is the
            // one place where focus can be handed back to the trigger instead of falling to `<body>`.
            if (!state) {
                this.trigger?.restoreFocus(this.dismissedWithEscape ? 'keyboard' : 'program');
                this.dismissedWithEscape = false;
                reopening = true;
            }
        });

        // A hover- or focus-triggered popover is dismissed by the pointer leaving it, so capturing the
        // keyboard would strand focus on `<body>` when it auto-hides.
        if (this.trigger?.capturesFocusOnOpen ?? true) {
            this.cdkTrapFocus().focusTrap.focusInitialElement();
        }
    }

    override updateClassMap(placement: string, customClass: string, size: KbqPopUpSizeValues) {
        super.updateClassMap(placement, customClass, { [`${this.prefix}_${size}`]: !!size });
    }

    updateTrapFocus(isTrapFocus: boolean): void {
        this.isTrapFocus = isTrapFocus;
    }

    /** Closes the panel on `Escape` inside it, unless a control there spent the key closing a popup of its own. */
    onEscape(event?: Event) {
        if (event?.defaultPrevented || this.trigger?.preventClose) return;

        // Spent, so that a container closing on Escape, such as a modal around an overlay layer, stays open.
        event?.preventDefault();
        this.dismissedWithEscape = !!event;

        if (this.trigger) {
            this.trigger.suppressMotion();
        } else {
            this.classMap = { ...this.classMap, 'kbq-popover_motion-disabled': true };
        }

        this.requestClose();
    }

    /** Handles a click on the close button. */
    protected onClose(): void {
        this.requestClose();
    }

    /**
     * Closes the panel through its trigger, so that `kbqPopoverPreventClose` is honored and focus is restored
     * the same way as on every other closing path.
     *
     * The component is exported and can be rendered without a trigger — `ngAfterViewInit` already allows for
     * that — and such a panel has no `preventClose` to honor and no trigger to hand focus back to, so it hides
     * itself rather than throwing on a keypress.
     */
    private requestClose(): void {
        if (this.trigger) {
            this.trigger.close();
        } else {
            this.hide(0);
        }
    }

    /**
     * Whether the scrollable content region needs its own tab stop and landmark (AXE
     * `scrollable-region-focusable`). An unconditional `tabindex` would add a stop to every popover.
     */
    protected isScrollableRegion(container: KbqOverflowShadowContainer): boolean {
        const { top, bottom } = container.overflow();

        return top || bottom;
    }

    protected override afterShowAnimation(): void {
        this.scrollbarViewport()?.flashScrollIndicators();
    }
}

export const KBQ_POPOVER_SCROLL_STRATEGY = new InjectionToken<() => ScrollStrategy>('kbq-popover-scroll-strategy', {
    providedIn: 'root',
    factory: () => kbqPopoverScrollStrategyFactory(inject(ScrollDispatcher))
});

/** @docs-private */
export function kbqPopoverScrollStrategyFactory(scrollDispatcher: ScrollDispatcher): () => ScrollStrategy {
    return kbqRepositionScrollStrategyFactory(scrollDispatcher, { scrollThrottle: 20 });
}

/**
 * Redundant to the root factory of the token; kept so an app can restore the default under its own override (#DS-2196).
 *
 * @docs-private
 */
export const KBQ_POPOVER_SCROLL_STRATEGY_FACTORY_PROVIDER = {
    provide: KBQ_POPOVER_SCROLL_STRATEGY,
    deps: [ScrollDispatcher],
    useFactory: kbqPopoverScrollStrategyFactory
};

@Directive({
    selector: '[kbqPopover]',
    providers: [kbqSiblingPopupProvider(KbqPopoverTrigger), kbqSafeAreaTriggerProvider(KbqPopoverTrigger)],
    host: {
        '[class.kbq-popover_open]': 'isOpen',
        '[class.kbq-active]': 'hasClickTrigger && isOpen',
        '[attr.aria-expanded]': 'hasClickTrigger ? isOpen : null',
        '[attr.aria-haspopup]': 'hasClickTrigger ? "dialog" : null',
        '[attr.aria-controls]': 'hasClickTrigger && isOpen ? panelId : null',
        '(keydown)': 'keydownHandler($event)',
        '(touchend)': 'touchendHandler()'
    },
    exportAs: 'kbqPopover'
})
export class KbqPopoverTrigger
    extends KbqPopUpTrigger<KbqPopoverComponent>
    implements OnChanges, AfterContentInit, OnInit
{
    protected scrollStrategy: () => ScrollStrategy = inject(KBQ_POPOVER_SCROLL_STRATEGY);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly document = inject(DOCUMENT);
    private readonly overlayLayers = inject(KBQ_OVERLAY_LAYERS);

    /**
     * Input (`kbqPopoverHideIfNotInViewPort`) — whether the popover closes once its trigger scrolls out of the
     * nearest scrollable ancestor. A bound `null` or `undefined` restores the default, `true`.
     */
    readonly popoverHideIfNotInViewPort = input<boolean, unknown>(true, {
        alias: 'kbqPopoverHideIfNotInViewPort',
        transform: (value) => (value == null ? true : booleanAttribute(value))
    });

    /**
     * Emits the resolved placement whenever the panel is repositioned.
     *
     * Declared as `string` to match the abstract member on `KbqPopUpTrigger`: `EventEmitter` is invariant,
     * so a narrower emitter cannot override a wider one. Narrowing both is a change to the shared pop-up
     * base and belongs to the branch that owns it.
     */
    readonly placementChange = new EventEmitter<KbqPopUpPlacementValues>();

    /** @docs-private */
    readonly placementChangeOutput = outputFromObservable(this.placementChange, { alias: 'kbqPopoverPlacementChange' });

    /** Emits `true` when the panel opens and `false` when it closes. */
    readonly visibleChange = new EventEmitter<boolean>();

    /** @docs-private */
    readonly visibleChangeOutput = outputFromObservable(this.visibleChange, { alias: 'kbqPopoverVisibleChange' });

    private _hasBackdrop: boolean = false;
    private _header: string | TemplateRef<any> = '';
    private _footer: string | TemplateRef<any> = '';
    private _trigger: string = `${PopUpTriggers.Click}, ${PopUpTriggers.Keydown}`;
    private _size: KbqPopUpSizeValues = PopUpSizes.Medium;
    private _context: unknown = null;
    private _ariaLabel: string | undefined;
    private _hasCloseButton = false;
    private _closeOnScroll: boolean | null = null;
    private _backdropClass: string = defaultBackdropClass;
    private leaveDelayBound = false;

    /** Whether a position re-apply is already queued for this turn. */
    private repositionScheduled = false;
    private pointerOffset: { x: number; y: number } | null = null;

    /** Id of the panel this trigger controls, shared with `aria-controls`. */
    readonly panelId: string = `kbq-popover-${nextUniqueId++}`;

    /** prevents closure by any event */
    override preventClose: boolean = false;

    /** Whether the header, content and footer keep their default paddings. Bound with `kbqPopoverDefaultPaddings`. */
    defaultPaddings = true;

    /**
     * Additionally positions the element relative to the window side (Top, Right, Bottom and Left).
     * If container is specified, the positioning will be relative to it.
     * */
    override stickToWindow: KbqStickToWindowPlacementValues | undefined;

    /** Container for additional positioning, used with `kbqPopoverStickToWindow`. Bound with `kbqPopoverContainer`. */
    override container: HTMLElement | undefined;

    /** Input (`kbqPopoverArrow`) — renders the arrow pointing at the trigger. */
    arrow: boolean = true;

    /**
     * Input (`kbqPopoverArrowCentered`) — centers the arrow on the trigger while preserving the panel placement.
     * Defaults to `false`.
     */
    override arrowCentered = false;

    /** Input (`kbqPopoverOffset`) — distance between the trigger and the panel, in pixels. */
    offset: number | null = defaultOffsetYWithArrow;

    /**
     * Input (`kbqPopoverAutoFocus`) — whether opening the popover moves the keyboard focus into the panel. Turn it
     * off for a panel that must not disturb what the reader is doing: taking focus away from a text selection
     * collapses it. Focus then never enters the panel, so its content has to be reachable some other way.
     */
    autoFocus: boolean = true;

    /**
     * Input (`kbqRelativeToPointer`) — positions a click-opened popover at the click point. Keyboard and
     * programmatic opens stay on the trigger. An explicit `kbqPopoverOrigin` takes precedence. Defaults to `false`.
     */
    relativeToPointer: boolean = false;

    /** Input (`kbqEnterDelay`) — delay before opening, in milliseconds. Defaults to `0`. */
    override enterDelay: number = 0;
    protected originSelector = '.kbq-popover';

    private readonly pointerOrigin = kbqCreateCaretOrigin((): KbqCaretRect => {
        const { left, top } = this.getNativeElement().getBoundingClientRect();
        const offset = this.pointerOffset!;

        return { x: left + offset.x, y: top + offset.y, width: 0, height: 0 };
    });

    /** @docs-private */
    readonly triggerInput = input<string | undefined>(undefined, { alias: 'kbqTrigger' });

    /** @docs-private */
    readonly kbqLeaveDelayInput = input<number | undefined, number | string | null | undefined>(undefined, {
        alias: 'kbqLeaveDelay',
        transform: kbqOptionalNumberAttribute
    });

    /** @docs-private */
    readonly enterDelayInput = input<number | undefined, number | string | null | undefined>(undefined, {
        alias: 'kbqEnterDelay',
        transform: kbqOptionalNumberAttribute
    });

    /** @docs-private */
    readonly preventCloseInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqPopoverPreventClose',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly stickToWindowInput = input<KbqStickToWindowPlacementValues | undefined>(undefined, {
        alias: 'kbqPopoverStickToWindow'
    });

    /** @docs-private */
    readonly popoverContainerInput = input<HTMLElement | undefined>(undefined, { alias: 'kbqPopoverContainer' });

    /** @docs-private */
    readonly popoverHasBackdropInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqPopoverHasBackdrop',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly popoverBackdropClassInput = input<string | undefined>(undefined, { alias: 'kbqPopoverBackdropClass' });

    /** @docs-private */
    readonly popoverDefaultPaddingsInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqPopoverDefaultPaddings',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly sizeInput = input<KbqPopUpSizeValues | undefined>(undefined, { alias: 'kbqPopoverSize' });

    /** @docs-private */
    readonly customClassInput = input<string | undefined>(undefined, { alias: 'kbqPopoverClass' });

    /** @docs-private */
    readonly headerInput: InputSignal<KbqPopoverTrigger['header'] | undefined> = input<
        KbqPopoverTrigger['header'] | undefined
    >(undefined, {
        alias: 'kbqPopoverHeader'
    });

    /** @docs-private */
    readonly contentInput: InputSignal<KbqPopoverTrigger['content'] | undefined> = input<
        KbqPopoverTrigger['content'] | undefined
    >(undefined, {
        alias: 'kbqPopoverContent'
    });

    /** @docs-private */
    readonly footerInput: InputSignal<KbqPopoverTrigger['footer'] | undefined> = input<
        KbqPopoverTrigger['footer'] | undefined
    >(undefined, {
        alias: 'kbqPopoverFooter'
    });

    /** @docs-private */
    readonly contextInput = input<NonNullable<unknown> | null | undefined>(undefined, { alias: 'kbqPopoverContext' });

    /** @docs-private */
    readonly ariaLabelInput = input<string | undefined>(undefined, { alias: 'kbqPopoverAriaLabel' });

    /** @docs-private */
    readonly popoverHasCloseButtonInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqPopoverHasCloseButton',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly popoverCloseOnScrollInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqPopoverCloseOnScroll',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly arrowInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqPopoverArrow',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly arrowCenteredInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqPopoverArrowCentered',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly offsetInput = input<number | undefined, number | string | null | undefined>(undefined, {
        alias: 'kbqPopoverOffset',
        transform: kbqOptionalNumberAttribute
    });

    /** @docs-private */
    readonly autoFocusInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqPopoverAutoFocus',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly relativeToPointerInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqRelativeToPointer',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly popoverOriginInput = input<KbqOverlayOrigin | null | undefined>(undefined, { alias: 'kbqPopoverOrigin' });

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqPopoverDisabled',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly popoverPlacementPriorityInput = input<string | string[] | null | undefined>(undefined, {
        alias: 'kbqPopoverPlacementPriority'
    });

    /** @docs-private */
    readonly popoverPlacementInput = input<KbqPopUpPlacementValues | undefined>(undefined, {
        alias: 'kbqPopoverPlacement'
    });

    /** @docs-private */
    readonly popoverVisibleInput = input<boolean | undefined>(undefined, { alias: 'kbqPopoverVisible' });

    /**
     * Whether the open currently on screen was a deliberate one rather than a pointer or focus one.
     *
     * The shared base records the event that opened the pop-up in `triggerName`, but its keyboard opener is
     * the one listener registered without that bookkeeping, and it defers the open to a task of its own —
     * by then `triggerName` still holds whatever the pointer last did. Frozen on every `show()`, which the
     * pointer and focus listeners reach with the name they have just written.
     */
    private deliberateOpen = true;
    private motionDisabled = false;
    private handlingEscapeKeydown = false;
    private overlayInvalidationPending = false;

    /** Input (`kbqPopoverDefaultPaddings`) — sets {@link defaultPaddings}. */
    set popoverDefaultPaddings(value: boolean) {
        this.defaultPaddings = value;
    }

    /** Input (`kbqPopoverVisible`) — opens the popover when set to `true` and closes it when set to `false`. */
    get popoverVisible(): boolean {
        return this.visible;
    }

    set popoverVisible(value: boolean) {
        super.updateVisible(value);
    }

    /** Input (`kbqPopoverPlacement`) — preferred placement of the panel relative to the trigger. */
    get popoverPlacement(): KbqPopUpPlacementValues {
        return this.placement;
    }

    set popoverPlacement(value: KbqPopUpPlacementValues) {
        super.updatePlacement(value);
    }

    /** Input (`kbqPopoverPlacementPriority`) — ordered placements tried before the default strategy. */
    get popoverPlacementPriority() {
        return this.placementPriority;
    }

    set popoverPlacementPriority(value) {
        super.updatePlacementPriority(value);
    }

    /** Input (`kbqPopoverContainer`) — sets {@link container}. */
    set popoverContainer(value: HTMLElement | undefined) {
        this.container = value;
    }

    /**
     * Whether a backdrop is rendered behind the panel. With a backdrop the popover closes on a backdrop click
     * instead of on any outside pointer event. Bound with `kbqPopoverHasBackdrop`.
     */
    get hasBackdrop(): boolean {
        return this._hasBackdrop;
    }

    set hasBackdrop(value: boolean) {
        this._hasBackdrop = coerceBooleanProperty(value);

        this.invalidateOverlay();
    }

    /** Input (`kbqPopoverHasBackdrop`) — sets {@link hasBackdrop}. */
    set popoverHasBackdrop(value: boolean) {
        this.hasBackdrop = value;
    }

    /** Input (`kbqPopoverHeader`) — header of the panel, as a string or a template. */
    get header(): string | TemplateRef<any> {
        return this._header;
    }

    set header(value: string | TemplateRef<any>) {
        this._header = value;

        this.updateData();
    }

    /** Input (`kbqPopoverContent`) — content of the panel, as a string or a template. */
    get content(): string | TemplateRef<any> {
        return this._content;
    }

    set content(value: string | TemplateRef<any>) {
        this._content = value;

        this.updateData();
    }

    /** Input (`kbqPopoverFooter`) — footer of the panel, as a string or a template. */
    get footer(): string | TemplateRef<any> {
        return this._footer;
    }

    set footer(value: string | TemplateRef<any>) {
        this._footer = value;

        this.updateData();
    }

    /** Input (`kbqPopoverDisabled`) — disables the trigger and closes an open popover. */
    get disabled(): boolean {
        return this._disabled;
    }

    set disabled(value) {
        this._disabled = coerceBooleanProperty(value);

        if (this._disabled) {
            this.hide();
        }
    }

    /**
     * Input (`kbqTrigger`) with the comma-separated trigger events. An empty value resets to click + keydown
     * and rebinds listeners. The alias is shared with `kbqTooltip`, so binding it on an element that carries
     * both reconfigures both.
     */
    get trigger(): string {
        return this._trigger;
    }

    set trigger(value: string) {
        if (value) {
            this._trigger = value;

            if (this.trigger.includes(PopUpTriggers.Hover)) {
                this.hideWithTimeout = true;
            }
        } else {
            this._trigger = `${PopUpTriggers.Click}, ${PopUpTriggers.Keydown}`;
        }

        // Re-derived from the trigger on every change rather than applied once to an unset delay: a popover
        // switched to `hover` later closes on the 0 it was born with otherwise, leaving no time to cross the
        // gap between the trigger and the panel.
        if (!this.leaveDelayBound) {
            this.leaveDelay = this.defaultLeaveDelay;
        }

        this.initListeners();
    }

    /** Leave delay while `kbqLeaveDelay` is not bound. */
    private get defaultLeaveDelay(): number {
        return this._trigger.includes(PopUpTriggers.Hover) ? defaultHoverLeaveDelay : 0;
    }

    /** Input (`kbqPopoverSize`) — preset width of the panel. An unknown value falls back to `medium`. */
    get size(): KbqPopUpSizeValues {
        return this._size;
    }

    set size(value: KbqPopUpSizeValues) {
        if ([PopUpSizes.Small, PopUpSizes.Medium, PopUpSizes.Large, PopUpSizes.Custom].includes(value as PopUpSizes)) {
            this._size = value;

            this.updateClassMap();
        } else {
            this._size = PopUpSizes.Medium;

            // eslint-disable-next-line no-console
            console.warn(`Unknown size: ${value}. Will use the default size: ${this._size}`);
        }
    }

    /** Input (`kbqPopoverClass`) with extra CSS classes applied to the panel. */
    get customClass() {
        return this._customClass;
    }

    set customClass(value: string) {
        this._customClass = value;

        this.updateClassMap();
    }

    /** Context for popover templates (kbqPopoverHeader, kbqPopoverContent and kbqPopoverFooter). */
    get context() {
        return this._context;
    }

    set context(ctx) {
        this._context = ctx;
        this.updateData();
    }

    /**
     * Accessible name of the panel. Ignored while a string `kbqPopoverHeader` is set — the header labels the
     * dialog then — and recommended for every header-less popover.
     */
    get ariaLabel(): string | undefined {
        return this._ariaLabel;
    }

    set ariaLabel(value: string | undefined) {
        this._ariaLabel = value;

        this.updateData();
    }

    /** Renders the icon-only close button in the top corner of the panel. Bound with `kbqPopoverHasCloseButton`. */
    get hasCloseButton(): boolean {
        return this._hasCloseButton;
    }

    set hasCloseButton(value: boolean) {
        this._hasCloseButton = value;
        this.updateData();
    }

    /** Input (`kbqPopoverHasCloseButton`) — sets {@link hasCloseButton}. */
    set popoverHasCloseButton(value: boolean) {
        this.hasCloseButton = value;
    }

    /**
     * Controls the behavior of closing the component on scroll. Bound with `kbqPopoverCloseOnScroll`. Three
     * states:
     * - `null` (default) — the popover survives a scroll, except when it scrolls out of a
     *   `.kbq-hide-nested-popup` container, which closes it;
     * - `true` — any scroll closes the popover;
     * - `false` — no scroll closes the popover, not even a `.kbq-hide-nested-popup` one.
     *
     * Use CloseScrollStrategy as alternative
     */
    get closeOnScroll(): boolean | null {
        return this._closeOnScroll;
    }

    set closeOnScroll(value: boolean) {
        this._closeOnScroll = coerceBooleanProperty(value);
    }

    /** Input (`kbqPopoverCloseOnScroll`) — sets {@link closeOnScroll}. */
    set popoverCloseOnScroll(value: boolean) {
        this.closeOnScroll = value;
    }

    /** Whether the trigger opens the popover on click, which is also what makes it a labelled dialog opener. */
    get hasClickTrigger(): boolean {
        return this.trigger.includes(PopUpTriggers.Click);
    }

    /**
     * Whether opening the popover should move the keyboard focus into the panel. Only deliberate opens
     * (click, keyboard, programmatic) do — a hover- or focus-triggered popover must not steal focus, nor does one
     * that `kbqSafeArea` opened.
     */
    get capturesFocusOnOpen(): boolean {
        return this.autoFocus && !this.openedBySafeArea && (this.hasClickTrigger || this.deliberateOpen);
    }

    /** @docs-private */
    get instanceDestroyRef(): DestroyRef {
        return this.instance.destroyRef;
    }

    /** CSS class applied to the backdrop, when there is one. Bound with `kbqPopoverBackdropClass`. */
    get backdropClass(): string {
        return this._backdropClass;
    }

    set backdropClass(value: string) {
        this._backdropClass = value;

        this.invalidateOverlay();
    }

    /** Input (`kbqPopoverBackdropClass`) — sets {@link backdropClass}. */
    set popoverBackdropClass(value: string) {
        this.backdropClass = value;
    }

    /**
     * Input (`kbqPopoverOrigin`) — what the panel is positioned against: an element, or a rectangle in viewport
     * coordinates such as the one `kbqCreateCaretOrigin` keeps on the caret. `null` anchors it to the trigger.
     *
     * Bind it before `kbqPopoverVisible`, which opens the panel as it is written.
     */
    get popoverOrigin(): KbqOverlayOrigin | null {
        return this.origin;
    }

    set popoverOrigin(value: KbqOverlayOrigin | null) {
        this.updateOrigin(value);
    }

    /**
     * Input (`kbqLeaveDelay`) — delay before closing, in milliseconds. Defaults to `0`, and to
     * {@link defaultHoverLeaveDelay} when `kbqTrigger` includes `hover`.
     */
    // A write-only input rather than an accessor over `leaveDelay`: the base declares that member as a
    // plain field, and TypeScript refuses to override a property with an accessor (TS2611).
    set kbqLeaveDelay(value: number) {
        this.leaveDelay = value;
        // Tracked instead of comparing the delay against a sentinel: an explicit `kbqLeaveDelay="0"` and an
        // unbound one are indistinguishable by value, and only the latter takes the hover default.
        this.leaveDelayBound = true;
    }

    // NB: the trigger↔popover gap is a CSS `margin` on `.kbq-popover` (see `applyPopupMargins`), which sits inside
    // this `pointer-events: auto` pane, so the gap band is already covered and not click/hover-through. This is why
    // the connected-overlay `offsetY`→in-pane-padding fix (KBQ_CONNECTED_OVERLAY_* / --kbq-connected-overlay-gap,
    // used by select/tree-select/autocomplete/datepicker) intentionally does NOT apply here — do not "port" it.
    // Guarded by the "trigger↔panel gap is not click-through" e2e tests in e2e.playwright-spec.ts.
    protected get overlayConfig(): OverlayConfig {
        return {
            panelClass: 'kbq-popover__panel',
            hasBackdrop: this.hasBackdrop,
            backdropClass: this.backdropClass
        };
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member, a bound `undefined` restoring the
        // member's default; unbound, it leaves what code wrote. The `booleanAttribute` inputs are the exception:
        // the transform reads a bound `undefined` as `false`.
        if (changes['triggerInput']) {
            this.trigger = this.triggerInput() ?? '';
        }

        if (changes['kbqLeaveDelayInput']) {
            const kbqLeaveDelay = this.kbqLeaveDelayInput();

            if (kbqLeaveDelay === undefined) {
                // Counts as unbound, so that a hover popover gets its default delay back.
                this.leaveDelayBound = false;
                this.leaveDelay = this.defaultLeaveDelay;
            } else {
                this.kbqLeaveDelay = kbqLeaveDelay;
            }
        }

        if (changes['enterDelayInput']) {
            this.enterDelay = this.enterDelayInput() ?? 0;
        }

        if (changes['preventCloseInput']) {
            const preventClose = this.preventCloseInput();

            if (preventClose !== undefined) this.preventClose = preventClose;
        }

        if (changes['stickToWindowInput']) {
            this.stickToWindow = this.stickToWindowInput();
        }

        if (changes['popoverContainerInput']) {
            this.popoverContainer = this.popoverContainerInput();
        }

        if (changes['popoverHasBackdropInput']) {
            const popoverHasBackdrop = this.popoverHasBackdropInput();

            if (popoverHasBackdrop !== undefined) this.popoverHasBackdrop = popoverHasBackdrop;
        }

        if (changes['popoverBackdropClassInput']) {
            this.popoverBackdropClass = this.popoverBackdropClassInput() ?? defaultBackdropClass;
        }

        if (changes['popoverDefaultPaddingsInput']) {
            const popoverDefaultPaddings = this.popoverDefaultPaddingsInput();

            if (popoverDefaultPaddings !== undefined) this.popoverDefaultPaddings = popoverDefaultPaddings;
        }

        if (changes['sizeInput']) {
            this.size = this.sizeInput() ?? PopUpSizes.Medium;
        }

        if (changes['customClassInput']) {
            this.customClass = this.customClassInput() ?? '';
        }

        if (changes['headerInput']) {
            this.header = this.headerInput() ?? '';
        }

        if (changes['contentInput']) {
            this.content = this.contentInput() ?? '';
        }

        if (changes['footerInput']) {
            this.footer = this.footerInput() ?? '';
        }

        if (changes['contextInput']) {
            this.context = this.contextInput();
        }

        if (changes['ariaLabelInput']) {
            this.ariaLabel = this.ariaLabelInput();
        }

        if (changes['popoverHasCloseButtonInput']) {
            const popoverHasCloseButton = this.popoverHasCloseButtonInput();

            if (popoverHasCloseButton !== undefined) this.popoverHasCloseButton = popoverHasCloseButton;
        }

        if (changes['popoverCloseOnScrollInput']) {
            const popoverCloseOnScroll = this.popoverCloseOnScrollInput();

            if (popoverCloseOnScroll !== undefined) this.popoverCloseOnScroll = popoverCloseOnScroll;
        }

        if (changes['arrowInput']) {
            const arrow = this.arrowInput();

            if (arrow !== undefined) this.arrow = arrow;
        }

        if (changes['arrowCenteredInput']) {
            this.arrowCentered = this.arrowCenteredInput() ?? false;
            this.updateData();
        }

        if (changes['offsetInput']) {
            this.offset = this.offsetInput() ?? defaultOffsetYWithArrow;
        }

        if (changes['autoFocusInput']) {
            const autoFocus = this.autoFocusInput();

            if (autoFocus !== undefined) this.autoFocus = autoFocus;
        }

        if (changes['relativeToPointerInput']) {
            const relativeToPointer = this.relativeToPointerInput();

            if (relativeToPointer !== undefined) this.relativeToPointer = relativeToPointer;
        }

        if (changes['popoverOriginInput']) {
            this.popoverOrigin = this.popoverOriginInput() ?? null;
        }

        if (changes['disabledInput']) {
            const disabled = this.disabledInput();

            if (disabled !== undefined) this.disabled = disabled;
        }

        if (changes['popoverPlacementPriorityInput']) {
            this.popoverPlacementPriority = this.popoverPlacementPriorityInput() ?? null;
        }

        if (changes['popoverPlacementInput']) {
            this.popoverPlacement = this.popoverPlacementInput() ?? PopUpPlacements.Top;
        }

        if (changes['popoverVisibleInput']) {
            this.popoverVisible = this.popoverVisibleInput() ?? false;
        }
    }

    override ngOnInit(): void {
        super.ngOnInit();

        this.scrollable
            ?.elementScrolled()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(this.hideIfScrolledOutOfView);
    }

    ngAfterContentInit(): void {
        if (this.closeOnScroll === null) {
            this.scrollDispatcher
                .scrolled()
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe(this.hideIfNestedPopupScrolledAway);
        }
    }

    /** @docs-private */
    override show(delay: number = this.enterDelay): void {
        if (this.disabled) return;

        if (this.overlayInvalidationPending && untracked(() => this.instance?.visibility === PopUpVisibility.Hidden)) {
            this.detach();
        }

        const event = this.mouseEvent;
        const pointerEvent =
            this.relativeToPointer && this.triggerName === PopUpTriggers.Click && event?.detail ? event : null;
        const keyboardInitiated =
            this.triggerName === PopUpTriggers.Keydown ||
            (this.triggerName === PopUpTriggers.Click && event?.detail === 0);
        const wasAttached = !!this.instance;
        const wasHiding = untracked(() => this.instance?.visibility === PopUpVisibility.Hidden);

        this.mouseEvent = undefined;

        if (pointerEvent) {
            const { left, top } = this.getNativeElement().getBoundingClientRect();

            this.pointerOffset = { x: pointerEvent.clientX - left, y: pointerEvent.clientY - top };
        } else if (!wasAttached) {
            this.pointerOffset = null;
        }

        if (event && this.triggerName === PopUpTriggers.Click && (wasHiding || (pointerEvent && wasAttached))) {
            kbqMarkEventPreventHide(event);
        }

        if (pointerEvent || !wasAttached) {
            this.strategy?.setOrigin(this.getResolvedOrigin());
        }

        this.deliberateOpen = !passiveOpenEvents.includes(this.triggerName);
        this.motionDisabled = keyboardInitiated;

        super.show(delay);

        if ((wasHiding && this.triggerName !== 'mouseenter') || (pointerEvent && wasAttached)) {
            this.ngZone.run(() => this.instance?.show(delay));
        }

        if (pointerEvent && wasAttached) {
            this.updatePosition();
            this.strategy?.withLockedPosition(false);
            this.overlayRef?.updatePosition();
            this.strategy?.withLockedPosition(true);
            this.instance?.updateArrowPosition();
        }

        this.updateMotionDisabledClass();

        if (keyboardInitiated) this.triggerName = PopUpTriggers.Program;
    }

    /** @docs-private */
    suppressMotion(): void {
        this.motionDisabled = true;
        this.updateMotionDisabledClass();
    }

    /** @docs-private */
    override keydownHandler(event: KeyboardEvent): void {
        this.handlingEscapeKeydown = event.keyCode === ESCAPE && !event.defaultPrevented;

        try {
            super.keydownHandler(event);
        } finally {
            this.handlingEscapeKeydown = false;
        }
    }

    /** @docs-private */
    override hide(delay: number = this.leaveDelay): void {
        if (this.handlingEscapeKeydown) this.suppressMotion();

        super.hide(delay);
    }

    /** Current click point in viewport coordinates, or `null` when the host or an explicit origin is used. @docs-private */
    getPointerPoint(): { x: number; y: number } | null {
        if (!this.pointerOffset || this.origin) return null;

        return { x: this.pointerOrigin.x, y: this.pointerOrigin.y };
    }

    /** Click point when pointer-relative positioning is active, otherwise the shared origin point. @docs-private */
    override getArrowPoint(): { x: number; y: number } | null {
        return this.getPointerPoint() ?? super.getArrowPoint();
    }

    /** @docs-private */
    protected override getResolvedOrigin() {
        return this.pointerOffset && !this.origin ? this.pointerOrigin : super.getResolvedOrigin();
    }

    /** @docs-private */
    protected override getAnchorSize(): { width: number; height: number } {
        return this.pointerOffset && !this.origin ? { width: 0, height: 0 } : super.getAnchorSize();
    }

    /** @docs-private */
    updateData() {
        // Untracked: an input written from a consumer's `effect()` lands here, and `isOpen` read on the way would make
        // the effect run again on every open and close.
        untracked(() => this.pushData());
    }

    /** Body of `updateData()`. */
    private pushData(): void {
        if (!this.instance) return;

        this.instance.header = this.header;
        this.instance.content = this.content;
        // `!= null` rather than a truthy check: `0`, `''` and `false` are legitimate template contexts, and
        // dropping them left the template rendering the previous context instead.
        this.instance.context = this.context != null ? { $implicit: this.context } : null;
        // `setStickPosition` drops the arrow because a stuck panel no longer points at its trigger; copying
        // the input back would resurrect a detached rotated square on the next update.
        this.instance.arrow = this.stickToWindow ? false : this.arrow;
        this.instance.arrowCentered = this.arrowCentered;
        this.instance.offset = this.offset;
        this.instance.footer = this.footer;
        this.instance.hasCloseButton = this.hasCloseButton;
        this.instance.defaultPaddings = this.defaultPaddings;
        this.instance.panelId = this.panelId;
        this.instance.ariaLabel = this.ariaLabel;

        this.instance.updateTrapFocus(this.trigger !== PopUpTriggers.Focus);
        // As the tooltip does: this mostly runs from an input setter, while the trigger's view is being checked,
        // and the panel renders in an overlay of its own that nothing else would check.
        this.instance.detectChanges();

        if (this.isOpen) {
            this.scheduleReposition();
        }
    }

    /** @docs-private */
    override createOverlay(): OverlayRef {
        const overlayRef = super.createOverlay();

        // Read on every attach: a popover stuck to a window edge stays above the bars.
        this.overlayLayers.adopt(overlayRef, () => (this.stickToWindow ? null : this.getNativeElement()));

        return overlayRef;
    }

    /**
     * Re-applies the overlay position.
     *
     * Deliberately narrower than the inherited one, which also rebuilds the closing-action subscription:
     * that stream carries a `delay(0)`, so a reposition coalesced into the same task as an outside click —
     * which is the task in which that click's change detection writes a popover input — would drop the
     * close the click had already scheduled.
     */
    override updatePosition(reapplyPosition: boolean = false) {
        this.overlayRef = this.createOverlay();

        const position = (this.overlayRef.getConfig().positionStrategy as FlexibleConnectedPositionStrategy)
            .withPositions(this.getAdjustedPositions())
            .withPush(true);

        if (reapplyPosition) {
            setTimeout(() => position.reapplyLastPosition());
        }
    }

    /** @docs-private */
    getOverlayHandleComponentType(): Type<KbqPopoverComponent> {
        return KbqPopoverComponent;
    }

    /** @docs-private */
    updateClassMap(newPlacement: string = this.placement) {
        if (!this.instance) {
            return;
        }

        this.instance.updateClassMap(POSITION_TO_CSS_MAP[newPlacement], this.customClass, this.size);
        this.updateMotionDisabledClass();
    }

    private updateMotionDisabledClass(): void {
        const instance = this.instance;

        if (!instance) return;

        const classes = untracked(() => instance.classMap);
        const motionDisabledClass = 'kbq-popover_motion-disabled';

        if (!!classes[motionDisabledClass] !== this.motionDisabled) {
            instance.classMap = { ...classes, [motionDisabledClass]: this.motionDisabled };
        }
    }

    /** @docs-private */
    closingActionsForClick() {
        if (this.hasClickTrigger || this.openedByTapOnHoverOnly) {
            return this.defaultClosingActions();
        }

        return [];
    }

    /** @docs-private */
    defaultClosingActions() {
        // A click on the trigger of a popover that `kbqSafeArea` opened lands while the pointer rests on it, and must
        // not toggle it shut: the directive closes it once the pointer leaves. The trigger does not handle
        // `contextmenu` and `auxclick`, so those close it as they do anywhere else.
        const outsidePointerEvents = this.overlayRef!.outsidePointerEvents().pipe(
            filter(
                (event) =>
                    !this.openedBySafeArea ||
                    event.type !== 'click' ||
                    !this.getNativeElement().contains(_getEventTarget<Node>(event))
            )
        );
        // A popover that `kbqSafeArea` opened has no backdrop to click.
        const backdrop = this.hasBackdrop && !this.openedBySafeArea;

        return [this.overlayRef!.backdropClick(), backdrop ? NEVER : outsidePointerEvents];
    }

    /** @docs-private */
    closingActions() {
        // Inner panel scrolling must not trigger closeOnScroll.
        const scrolled = this.closeOnScroll ? this.scrollDispatcher.ancestorScrolled(this.getNativeElement()) : NEVER;

        return merge(
            defer(() => merge(...this.closingActionsForClick())),
            scrolled
        );
    }

    /**
     * Returns focus to the trigger when the popover is closed while focus is still inside its panel.
     *
     * The focus origin lets the trigger display the keyboard focus indicator after Escape.
     */
    restoreFocus(origin: FocusOrigin = 'program'): void {
        const focused = this.document.activeElement;
        // A popover that `kbqSafeArea` opened also gives focus back from a pop-up opened from its content, which closes
        // with it.
        const focusInside = this.openedBySafeArea
            ? !!focused && this.isWithinProtectedPopup(focused)
            : !!this.overlayRef?.overlayElement?.contains(focused);

        if (!focusInside) return;

        this.focusMonitor.focusVia(this.getNativeElement(), origin);
    }

    /**
     * Closes the popover on a deliberate action — the panel's close button, or `Escape` inside the panel.
     *
     * `hide()` keeps a hover popover open while the pointer rests on the panel, so that the pointer can
     * travel from the trigger to the content; that is exactly where the pointer is when the close button is
     * clicked, so a deliberate close answers to `kbqPopoverPreventClose` and to nothing else.
     */
    close(): void {
        if (this.preventClose) return;

        this.instance?.hide(0);
    }

    /**
     * Coalesces the position re-apply: a burst of input writes — or a parent change-detection pass that
     * recreates the object bound to `kbqPopoverContext` — schedules one reposition per turn instead of one
     * per write, each of which costs a forced layout read per candidate position.
     */
    private scheduleReposition(): void {
        if (this.repositionScheduled) return;

        this.repositionScheduled = true;

        queueMicrotask(() => {
            this.repositionScheduled = false;

            if (this.isOpen && this.overlayRef?.hasAttached()) {
                this.updatePosition(true);
            }
        });
    }

    /**
     * Drops a closed overlay so the next `show()` rebuilds it. The backdrop and its class are baked into the
     * overlay when it is created, and CDK does not re-render them from the config afterwards. Input changes
     * during the exit animation must wait until the still-attached panel has detached.
     */
    private invalidateOverlay(): void {
        const overlayRef = this.overlayRef;

        if (!overlayRef || this.overlayInvalidationPending) return;

        if (overlayRef.hasAttached()) {
            this.overlayInvalidationPending = true;
            overlayRef
                .detachments()
                .pipe(take(1), takeUntilDestroyed(this.destroyRef))
                .subscribe(() => {
                    this.overlayInvalidationPending = false;
                    this.invalidateOverlay();
                });

            return;
        }

        this.overlayRef = null;
        overlayRef.dispose();
    }

    /** Closes the popover once it has scrolled out of its nearest scrollable ancestor. */
    private hideIfScrolledOutOfView = () => {
        if (!this.instance || !this.scrollable || !this.popoverHideIfNotInViewPort()) return;

        const rect = this.elementRef.nativeElement.getBoundingClientRect();
        const containerRect = this.scrollable.getElementRef().nativeElement.getBoundingClientRect();

        const intersectsContainer =
            rect.bottom >= containerRect.top &&
            rect.right >= containerRect.left &&
            rect.top <= containerRect.bottom &&
            rect.left <= containerRect.right;

        if (!intersectsContainer) {
            this.hide();
        }
    };

    /** Closes the popover once its trigger has scrolled out of a `.kbq-hide-nested-popup` container. */
    private hideIfNestedPopupScrolledAway = (scrollable: CdkScrollable | void) => {
        if (!this.instance) return;

        if (!scrollable?.getElementRef().nativeElement.classList.contains('kbq-hide-nested-popup')) return;

        const parentRects = scrollable.getElementRef().nativeElement.getBoundingClientRect();
        const childRects = this.elementRef.nativeElement.getBoundingClientRect();

        if (childRects.bottom < parentRects.top || childRects.top > parentRects.bottom) {
            this.hide();
        }
    };
}
