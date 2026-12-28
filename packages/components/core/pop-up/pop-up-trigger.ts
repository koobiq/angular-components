import { InputModalityDetector } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { ENTER, ESCAPE, SPACE } from '@angular/cdk/keycodes';
import {
    CdkScrollable,
    type ConnectedOverlayPositionChange,
    type ConnectionPositionPair,
    type FlexibleConnectedPositionStrategy,
    type FlexibleConnectedPositionStrategyOrigin,
    Overlay,
    type OverlayConfig,
    type OverlayRef,
    ScrollDispatcher,
    type ScrollStrategy
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { ViewportRuler } from '@angular/cdk/scrolling';
import {
    DestroyRef,
    Directive,
    ElementRef,
    type EventEmitter,
    inject,
    NgZone,
    type OnDestroy,
    type OnInit,
    type Signal,
    signal,
    type TemplateRef,
    type Type,
    untracked,
    ViewContainerRef
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { delay as rxDelay, distinctUntilChanged, type Observable, Subscription } from 'rxjs';
import { kbqGetOverlayOriginSize, type KbqOverlayOrigin, kbqResolveOverlayOrigin } from '../overlay/overlay-origin';
import {
    EXTENDED_OVERLAY_POSITIONS,
    POSITION_MAP,
    POSITION_PRIORITY_STRATEGY,
    POSITION_TO_CSS_MAP
} from '../overlay/overlay-position-map';
import { kbqIsWithinPopupOpenedAfter, type KbqSafeAreaTrigger } from '../overlay/safe-area-trigger';
import { KBQ_POINTER_INTERACTION } from '../pointer-interaction/pointer-interaction';
import {
    ARROW_BOTTOM_MARGIN_AND_HALF_HEIGHT,
    type KbqPopUpPlacementValues,
    type KbqSiblingPopup,
    type KbqStickToWindowPlacementValues,
    PopUpPlacements,
    PopUpTriggers
} from './constants';
import { kbqIsEventPreventHide } from './event-prevent-hide';
import type { KbqPopUp } from './pop-up';

type KbqPopupTriggerOffset = Pick<ConnectionPositionPair, 'offsetX' | 'offsetY'>;

/**
 * `triggerName` of an open made by `kbqSafeArea`. Not `mouseenter`, so that the pop-up binds no hide of its own on
 * `mouseleave`: the directive closes it.
 */
const SAFE_AREA_TRIGGER_NAME = 'safe-area';

const getOffset = (
    { originX, overlayX, originY, overlayY }: ConnectionPositionPair,
    { width, height }: { width: number; height: number }
): KbqPopupTriggerOffset => {
    const offset: KbqPopupTriggerOffset = {};
    const elementWidthHalf = width / 2;
    const elementHeightHalf = height / 2;

    // alignment should be applied only if the element is small
    if (ARROW_BOTTOM_MARGIN_AND_HALF_HEIGHT > elementWidthHalf) {
        const PADDING = ARROW_BOTTOM_MARGIN_AND_HALF_HEIGHT - elementWidthHalf;

        if (originX === overlayX) {
            if (originX === 'start') {
                offset.offsetX = -PADDING;
            }

            if (originX === 'end') {
                offset.offsetX = PADDING;
            }
        }
    }

    // alignment should be applied only if the element is small
    if (ARROW_BOTTOM_MARGIN_AND_HALF_HEIGHT > elementHeightHalf) {
        const PADDING = ARROW_BOTTOM_MARGIN_AND_HALF_HEIGHT - elementHeightHalf;

        if (originY === overlayY) {
            if (originY === 'top') {
                offset.offsetY = -PADDING;
            }

            if (originY === 'bottom') {
                offset.offsetY = PADDING;
            }
        }
    }

    return offset;
};

/**
 * Abstract base directive for hover/focus/click-triggered pop-ups (e.g. tooltip and popover). It manages the
 * CDK overlay lifecycle, binds the trigger event listeners, resolves placement via a flexible connected position
 * strategy, and controls show/hide timing. Concrete subclasses supply the pop-up component type, its content,
 * and the overlay configuration.
 */
@Directive({
    host: {
        '(mouseenter)': 'setHovered(true)',
        '(mouseleave)': 'setHovered(false)'
    }
})
export abstract class KbqPopUpTrigger<T> implements OnInit, OnDestroy, KbqSiblingPopup, KbqSafeAreaTrigger {
    private readonly pointerInteraction = inject(KBQ_POINTER_INTERACTION);

    private readonly hoveredState = signal(false);

    /**
     * Whether the pointer is over the trigger.
     *
     * @docs-private
     */
    readonly hovered: Signal<boolean> = this.hoveredState.asReadonly();

    /**
     * CDK Overlay service used to create and position the pop-up overlay.
     *
     * @docs-private
     */
    protected readonly overlay: Overlay = inject(Overlay);

    /**
     * Reference to the host element the pop-up is anchored to.
     *
     * @docs-private
     */
    protected readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    /**
     * Angular zone, used to run the hide timer outside Angular and re-enter when hiding.
     *
     * @docs-private
     */
    protected readonly ngZone: NgZone = inject(NgZone);

    /**
     * CDK ScrollDispatcher, used to track ancestor scroll containers so the pop-up repositions on scroll.
     *
     * @docs-private
     */
    protected readonly scrollDispatcher: ScrollDispatcher = inject(ScrollDispatcher);

    /**
     * CDK ViewportRuler, used to re-apply the stick-to-window position on window resize.
     *
     * @docs-private
     */
    protected readonly viewportRuler: ViewportRuler = inject(ViewportRuler);

    /**
     * View container the pop-up component portal is attached to.
     *
     * @docs-private
     */
    protected readonly hostView: ViewContainerRef = inject(ViewContainerRef);

    /**
     * Text direction (LTR/RTL) applied to the overlay when a `Directionality` is available.
     *
     * @docs-private
     */
    protected readonly direction = inject(Directionality, { optional: true });

    /**
     * Destroy reference used to auto-unsubscribe streams when the directive is destroyed.
     *
     * @docs-private
     */
    protected readonly destroyRef = inject(DestroyRef);

    /**
     * Nearest `CdkScrollable` ancestor, if any.
     *
     * @docs-private
     */
    protected readonly scrollable = inject(CdkScrollable, { optional: true });
    private readonly inputModalityDetector = inject(InputModalityDetector);

    /** Backing signal of `isOpen`, so that the host bindings and templates reading it follow it by themselves. */
    private readonly openState = signal(false);

    /** Handle of the queued `reapplyLastPosition` task, so repeated input updates schedule it only once. */
    private repositionTimeoutId: ReturnType<typeof setTimeout> | undefined;

    /** Handle of the deferred show scheduled by the `keydown` trigger. */
    private keydownShowTimeoutId: ReturnType<typeof setTimeout> | undefined;

    /** Whether the attached pop-up hides once the pointer has left both it and the trigger (`hideWithTimeout`). */
    private hoverHideArmed = false;

    /** Whether the pointer was over the trigger or the pop-up when the hover hide last looked. */
    private hoveredOverEither: boolean | undefined;

    /** Handle of the hide the hover hide has scheduled. */
    private hoverHideTimeoutId: ReturnType<typeof setTimeout> | undefined;

    /** Origin currently applied to the position strategy; `null` follows the configured origin or host. */
    private activeOrigin: FlexibleConnectedPositionStrategyOrigin | null = null;

    /** Whether `kbqSafeArea` on the same element handles the hover in place of the `hover` trigger. */
    private safeAreaDriven = false;

    /** Whether the host listeners are bound, so that a hand-over re-binds them, and never on a destroyed host. */
    private listenersBound = false;

    /** Whether `kbqSafeArea` opened the pop-up on screen. */
    private safeAreaOpen = false;

    /** Whether a hover-only trigger opened from a touch `click` while `kbqSafeArea` handles hover. */
    private tapOpened = false;

    /**
     * Whether the `show()` in progress is the one of `openProtectedPopup()`. `triggerName` cannot tell: nothing resets
     * it on close, and a programmatic open does not write it.
     */
    private openingForSafeArea = false;

    /**
     * Factory returning the overlay scroll strategy; provided by the concrete subclass.
     *
     * @docs-private
     */
    protected abstract scrollStrategy: () => ScrollStrategy;

    /**
     * Optional element used to anchor and measure the pop-up instead of the host element.
     *
     * @docs-private
     */
    protected externalNativeElement: HTMLElement | undefined;

    /**
     * Delay in milliseconds before the pop-up is shown.
     *
     * @docs-private
     */
    enterDelay: number = 0;

    /**
     * Delay in milliseconds before the pop-up is hidden.
     *
     * @docs-private
     */
    leaveDelay: number = 0;

    /**
     * Name of the DOM event that last triggered show/hide (e.g. `mouseenter`, `focus`, `click`). Empty until the
     * first one.
     *
     * @docs-private
     */
    triggerName: string = '';

    /**
     * Reference to the created overlay, or `null` when no overlay exists.
     *
     * @docs-private
     */
    overlayRef: OverlayRef | null = null;

    /**
     * Placement used to keep the pop-up stuck within the window bounds.
     *
     * @docs-private
     */
    stickToWindow: KbqStickToWindowPlacementValues | undefined;

    /**
     * Host container element of the pop-up.
     *
     * @docs-private
     */
    container: HTMLElement | undefined;

    /**
     * Whether the pop-up is disabled and therefore never shown; implemented by the subclass.
     *
     * @docs-private
     */
    abstract disabled: boolean;

    /**
     * Whether the arrow/pointer is rendered; implemented by the subclass.
     *
     * @docs-private
     */
    abstract arrow: boolean;

    /** Whether the arrow points at the origin center while the panel keeps its placement. Defaults to `false`. */
    arrowCentered = false;

    /**
     * Space/comma-separated list of trigger events (`hover`, `focus`, `click`, `keydown`); implemented by the subclass.
     *
     * @docs-private
     */
    abstract trigger: string;

    /**
     * Extra CSS class applied to the pop-up; implemented by the subclass.
     *
     * @docs-private
     */
    abstract customClass: string;

    /**
     * Pop-up content as a string or template; implemented by the subclass.
     *
     * @docs-private
     */
    abstract content: string | TemplateRef<unknown>;

    /**
     * Emits when the resolved placement changes; implemented by the subclass.
     *
     * @docs-private
     */
    abstract placementChange: EventEmitter<KbqPopUpPlacementValues>;

    /**
     * Emits when the pop-up visibility changes; implemented by the subclass.
     *
     * @docs-private
     */
    abstract visibleChange: EventEmitter<boolean>;

    /**
     * CSS selector of the element used as the overlay's transform origin; implemented by the subclass.
     *
     * @docs-private
     */
    protected abstract originSelector: string;

    /**
     * Base overlay configuration (panel classes, etc.); implemented by the subclass.
     *
     * @docs-private
     */
    protected abstract overlayConfig: OverlayConfig;

    /**
     * Current resolved placement of the pop-up.
     *
     * @docs-private
     */
    protected placement: KbqPopUpPlacementValues = PopUpPlacements.Top;

    /**
     * Ordered list of fallback placements to try before the default priority.
     *
     * @docs-private
     */
    protected placementPriority: string | string[] | null = null;

    /**
     * Whether the pop-up is currently visible.
     *
     * @docs-private
     */
    protected visible = false;

    /**
     * Backing field for the subclass `content` input.
     *
     * @docs-private
     */
    protected _content: string | TemplateRef<unknown> = '';

    /**
     * Backing field for the subclass `disabled` input.
     *
     * @docs-private
     */
    protected _disabled: boolean = false;

    /**
     * Backing field for the subclass `customClass` input.
     *
     * @docs-private
     */
    protected _customClass: string = '';

    /**
     * Component portal attached to the overlay to render the pop-up, created on the first show.
     *
     * @docs-private
     */
    protected portal: ComponentPortal<T> | undefined;

    /**
     * Currently attached pop-up component instance, or `null` when closed.
     *
     * @docs-private
     */
    protected instance: any | null;

    /**
     * Map of event name to the handler currently bound on the host element.
     *
     * @docs-private
     */
    protected listeners = new Map<string, EventListener>();

    /**
     * Subscription to the streams that should close the pop-up.
     *
     * @docs-private
     */
    protected closingActionsSubscription: Subscription = Subscription.EMPTY;

    /**
     * Map of placement name to its CDK connected position pair.
     *
     * @docs-private
     */
    protected readonly availablePositions: { [key: string]: ConnectionPositionPair } = POSITION_MAP;

    /** Whether to try only the physical right and left sides by default. @docs-private */
    protected preferSidePositions = false;

    /**
     * Last mouse event, used to position the pop-up relative to the cursor.
     *
     * @docs-private
     */
    protected mouseEvent?: MouseEvent;

    /**
     * Flexible connected position strategy driving the overlay, created together with it.
     *
     * @docs-private
     */
    protected strategy: FlexibleConnectedPositionStrategy | undefined;

    /**
     * What the pop-up is positioned against, or `null` while it follows the host element.
     *
     * @docs-private
     */
    protected origin: KbqOverlayOrigin | null = null;

    /**
     * Hide pop-up with timeout. Need if you want to show pop-up after leaving trigger
     *
     * @docs-private
     */
    protected hideWithTimeout: boolean = false;

    /**
     * prevents closure by any event
     *
     * @docs-private
     */
    protected preventClose: boolean = false;

    // CDK mirrors start/end in RTL, but the placement classes and arrows are physical.
    private get positionMap(): Record<string, ConnectionPositionPair> {
        if (this.preferSidePositions && !this.placementPriority && this.direction?.value === 'rtl') {
            return { right: POSITION_MAP.left, left: POSITION_MAP.right };
        }

        return this.availablePositions;
    }

    /** Whether the pop-up overlay is currently open. */
    get isOpen(): boolean {
        return this.openState();
    }

    set isOpen(value: boolean) {
        this.openState.set(value);
    }

    /**
     * Whether the pop-up overlay is currently attached.
     *
     * Unlike `isOpen`, which follows the visibility of the pop-up component and therefore lags a task behind
     * `show()`/`hide()`, this flips synchronously — it is the window during which the overlay (and its
     * backdrop) is present in the DOM. Part of the {@link KbqSiblingPopup} contract.
     */
    get isAttached(): boolean {
        return !!this.instance;
    }

    /** Emits `true` when the pop-up opens and `false` when it closes. Part of the {@link KbqSiblingPopup} contract. */
    get openedChange(): Observable<boolean> {
        return this.visibleChange;
    }

    /**
     * Whether `kbqSafeArea` opened the pop-up on screen, so that it neither captures nor restores focus.
     *
     * @docs-private
     */
    protected get openedBySafeArea(): boolean {
        return this.safeAreaOpen;
    }

    /**
     * Whether a hover-only pop-up was opened by a tap while `kbqSafeArea` handles hover.
     *
     * @docs-private
     */
    protected get openedByTapOnHoverOnly(): boolean {
        return this.tapOpened;
    }

    /** Binds the DOM event listeners for the configured triggers. */
    ngOnInit(): void {
        this.initListeners();
    }

    /** Disposes the overlay, cancels the pending timers and removes all bound event listeners. */
    ngOnDestroy(): void {
        clearTimeout(this.repositionTimeoutId);
        clearTimeout(this.keydownShowTimeoutId);
        this.disarmHoverHide();

        this.overlayRef?.dispose();
        // Nulled so a later `createOverlay()` — `updatePosition()` reaches it from an input setter — cannot
        // hand out the disposed reference.
        this.overlayRef = null;

        this.closingActionsSubscription.unsubscribe();

        this.listeners.forEach(this.removeEventListener);

        this.listeners.clear();
        this.listenersBound = false;
    }

    /**
     * Hands the hover over to `kbqSafeArea` or back to the `hover` trigger. Part of the {@link KbqSafeAreaTrigger}
     * contract.
     *
     * @docs-private
     */
    setSafeAreaDriven(driven: boolean): boolean {
        if (this.safeAreaDriven !== driven) {
            this.safeAreaDriven = driven;

            // `kbqSafeArea` hands it over before the inputs bind any listener, and back as it is destroyed, which can
            // come after this trigger's own destroy.
            if (this.listenersBound) this.initListeners();
        }

        return true;
    }

    /**
     * Opens the pop-up for the pointer at once, without the enter delay. Part of the {@link KbqSafeAreaTrigger}
     * contract.
     *
     * @docs-private
     */
    openProtectedPopup(): void {
        this.triggerName = SAFE_AREA_TRIGGER_NAME;
        this.openingForSafeArea = true;

        try {
            this.show(0);
        } finally {
            this.openingForSafeArea = false;
        }
    }

    /**
     * Closes the pop-up at once. Part of the {@link KbqSafeAreaTrigger} contract.
     *
     * @docs-private
     */
    closeProtectedPopup(): void {
        this.hide(0);
    }

    /**
     * The overlay element of the pop-up, `null` while it is closed. Part of the {@link KbqSafeAreaTrigger} contract.
     *
     * @docs-private
     */
    getProtectedPopup(): HTMLElement | null {
        return this.instance ? (this.overlayRef?.overlayElement ?? null) : null;
    }

    /**
     * Whether `target` is inside the pop-up, or inside an overlay attached after it — a pop-up opened from its
     * content, such as a select or a dropdown. Part of the {@link KbqSafeAreaTrigger} contract.
     *
     * @docs-private
     */
    isWithinProtectedPopup(target: Node): boolean {
        const popup = this.getProtectedPopup();

        if (!popup || !this.overlayRef) return false;

        return popup.contains(target) || kbqIsWithinPopupOpenedAfter(this.overlayRef.hostElement, target);
    }

    /**
     * Applies the placement (and modifier) CSS classes to the open pop-up; implemented by the subclass.
     *
     * @docs-private
     */
    abstract updateClassMap(newPlacement?: string): void;

    /**
     * Pushes the current inputs (content, arrow, offset, …) into the open pop-up; implemented by the subclass.
     *
     * @docs-private
     */
    abstract updateData(): void;

    /**
     * Returns the stream of events that should close the pop-up; implemented by the subclass.
     *
     * @docs-private
     */
    abstract closingActions(): Observable<unknown>;

    /**
     * Returns the component type to attach as the pop-up overlay; implemented by the subclass.
     *
     * @docs-private
     */
    abstract getOverlayHandleComponentType(): Type<T>;

    /**
     * Sets the placement (falling back to `Top` on an unknown value) and refreshes the classes and position.
     *
     * @docs-private
     */
    updatePlacement(value: KbqPopUpPlacementValues) {
        if (POSITION_TO_CSS_MAP[value]) {
            this.placement = value;

            this.updateClassMap();
        } else {
            this.placement = PopUpPlacements.Top;

            // eslint-disable-next-line no-console
            console.warn(`Unknown position: ${value}. Will used default position: ${this.placement}`);
        }

        if (this.visible) {
            this.updatePosition();
        }
    }

    /**
     * Sets the ordered list of fallback placements, or clears it when the value is empty.
     *
     * @docs-private
     */
    updatePlacementPriority(value: string | string[] | null | undefined) {
        if (value && value.length > 0) {
            this.placementPriority = value;
        } else {
            this.placementPriority = null;
        }
    }

    /**
     * Coerces and applies an external visibility value by showing or hiding the pop-up when it changes.
     *
     * @docs-private
     */
    updateVisible(externalValue: boolean) {
        const value = coerceBooleanProperty(externalValue);

        if (this.visible !== value) {
            this.visible = value;

            if (value) {
                this.show();
            } else {
                this.hide();
            }
        }
    }

    /**
     * Closes the pop-up when `Escape` is pressed while it is open. Bound to the host `keydown` event.
     *
     * @docs-private
     */
    keydownHandler(event: KeyboardEvent) {
        // An Escape already spent, by an open tooltip or by a control on the host closing a popup of its own, closes
        // nothing more.
        if (event.keyCode !== ESCAPE || event.defaultPrevented || !this.isOpen || !this.canHide()) return;

        // Spent only when the pop-up closes, so that a container closing on Escape, such as a modal, stays open.
        event.preventDefault();
        this.hide();
    }

    /**
     * Hides the pop-up. Bound to the host `touchend` event.
     *
     * @docs-private
     */
    touchendHandler() {
        this.hide();
    }

    /**
     * Creates the overlay (if needed) and shows the pop-up after `delay` ms, wiring its visibility stream.
     *
     * @docs-private
     */
    show(delay: number = this.enterDelay): void {
        // Untracked: called from a consumer's `effect()`, the state read on the way — `isOpen` in `detach()` and in
        // the subclasses' `updateData()`, their input signals — would make the effect run again on every open and
        // close.
        untracked(() => this.attachAndShow(delay));
    }

    /** Body of `show()`. */
    private attachAndShow(delay: number): void {
        if (this.disabled || (this.triggerName === 'mouseenter' && this.pointerInteraction.active())) {
            return;
        }

        if (this.instance) {
            // A pointer that comes back during the leave delay has to cancel the pending hide, and
            // `KbqPopUp.show()` is the only thing that clears that timer. The wiring below stays untouched —
            // the visibility mirror is `distinctUntilChanged`, so re-showing a pop-up that is already visible
            // emits nothing and neither the single-instance registry nor `kbqVisibleChange` sees a second open.
            if (this.triggerName === 'mouseenter' || this.triggerName === SAFE_AREA_TRIGGER_NAME) {
                this.ngZone.run(() => this.instance.show(delay));
            }

            return;
        }

        this.overlayRef = this.createOverlay();
        this.detach();

        this.portal = this.portal || new ComponentPortal(this.getOverlayHandleComponentType(), this.hostView);

        // Read by the overlay as it attaches. A backdrop would cover the trigger under the pointer and end the hover
        // at once, so a pop-up `kbqSafeArea` opens has none.
        const overlayConfig = this.overlayRef.getConfig();
        const hasBackdrop = overlayConfig.hasBackdrop;

        if (this.openingForSafeArea) overlayConfig.hasBackdrop = false;

        try {
            this.instance = this.overlayRef.attach(this.portal).instance as KbqPopUp;
        } finally {
            overlayConfig.hasBackdrop = hasBackdrop;
        }

        this.safeAreaOpen = this.openingForSafeArea;

        // Subscribed once per attach and torn down by `detach`, so a closed pop-up keeps no document-level
        // listener alive and a reopened one does not stack a second subscription.
        this.subscribeOnClosingActions();

        this.instance.trigger = this;

        // Capture on the body makes even the panel that owns the drag receive a mouseleave.
        if (this.triggerName === 'mouseenter') {
            this.pointerInteraction.changes.pipe(takeUntilDestroyed(this.instance.destroyRef)).subscribe((origin) => {
                if (!origin) {
                    this.armHoverHide();

                    return;
                }

                const panel = this.overlayRef?.overlayElement;

                if (!panel?.contains(origin) && !panel?.matches(':focus-within')) {
                    this.hide(0);

                    return;
                }

                this.disarmHoverHide();
                // A first move outside the panel can queue a hide before CDK emits started.
                if (this.instance?.isVisible() && !this.instance.hovered()) this.instance.show(0);
            });
        }

        this.instance.afterHidden().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(this.detach);

        this.updateClassMap();

        this.updateData();

        this.instance.visibleChange
            .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
            .subscribe((value: boolean) => {
                this.visible = value;
                this.visibleChange.emit(value);
                this.isOpen = value;
            });

        this.updatePosition();

        this.instance.show(delay);

        // The position strategy re-applies the overlay position on window resize (its ViewportRuler
        // subscription is created inside OverlayRef.attach(), i.e. before this one), wiping the manual
        // styles written by setStickPosition. Re-apply them after the strategy has run.
        // No-op when stickToWindow is not set.
        this.viewportRuler
            .change()
            .pipe(takeUntilDestroyed(this.instance.destroyRef))
            .subscribe(() => this.instance?.setStickPosition());

        this.armHoverHide();
    }

    private armHoverHide(): void {
        if (this.hideWithTimeout && this.trigger.includes(PopUpTriggers.Hover) && !this.safeAreaDriven) {
            // Driven by the hover events of the trigger and the pop-up rather than by polling: a cursor that
            // returns to the trigger — or moves onto the pop-up itself — cancels a hide that is still pending.
            this.hoverHideArmed = true;
            this.hoveredOverEither = undefined;
            this.handleHoverChange();
        }
    }

    /**
     * Hides the pop-up after `delay` ms, honoring `preventClose` and the hover state on mouseleave.
     *
     * @docs-private
     */
    hide(delay: number = this.leaveDelay) {
        if (this.canHide()) {
            this.ngZone.run(() => this.instance?.hide(delay));
        }
    }

    /**
     * Whether `hide()` hides the pop-up: not under `preventClose`, nor while the pointer that left the trigger rests
     * on the pop-up.
     */
    private canHide(): boolean {
        if (this.preventClose || !this.instance) return false;

        // Untracked for the same reason as in `show()`.
        return this.triggerName !== 'mouseleave' || !untracked(() => this.instance!.hovered());
    }

    /**
     * Re-evaluates the delayed hide of `hideWithTimeout` after the pointer has entered or left the trigger or the
     * pop-up. Called by the pop-up, a separate class.
     *
     * @docs-private
     */
    handleHoverChange(): void {
        if (!this.hoverHideArmed) return;

        const hovered = this.hovered() || !!this.instance?.hovered();

        if (hovered === this.hoveredOverEither) return;

        this.hoveredOverEither = hovered;

        clearTimeout(this.hoverHideTimeoutId);
        this.hoverHideTimeoutId = undefined;

        if (hovered) return;

        // Outside the zone: `hide()` re-enters it itself.
        this.ngZone.runOutsideAngular(() => {
            this.hoverHideTimeoutId = setTimeout(() => {
                this.hoverHideTimeoutId = undefined;
                // `hide(0)` because the leave delay has already been waited out here; letting `hide()` apply
                // its default would make the pop-up linger for twice the configured delay.
                this.hide(0);
            }, this.leaveDelay);
        });
    }

    /** Records whether the pointer is over the trigger. */
    protected setHovered(value: boolean): void {
        this.hoveredState.set(value);
        this.handleHoverChange();
    }

    /**
     * Detaches the overlay (if attached) and clears the current pop-up instance.
     *
     * @docs-private
     */
    detach = (): void => {
        clearTimeout(this.repositionTimeoutId);
        this.repositionTimeoutId = undefined;

        this.closingActionsSubscription.unsubscribe();
        this.disarmHoverHide();

        const wasAttached = !!this.overlayRef?.hasAttached();

        if (wasAttached) {
            this.overlayRef?.detach();
        }

        this.instance = null;
        this.safeAreaOpen = false;

        // Keep `tapOpened` through the pre-attach cleanup on first `show()` so click closing actions still wire up.
        if (wasAttached) {
            this.tapOpened = false;
        }

        // A scroll strategy detaches the overlay without going through `hide()`, and a pop-up destroyed that
        // way completes its visibility stream instead of emitting `false`. Without this the trigger stays
        // `isOpen` for good, and a consumer that guards `show()` with it never opens the pop-up again.
        // Keyed on `isOpen` rather than on `visible`: the latter mirrors the requested state, which `show()`
        // has already set by the time it detaches a previous overlay.
        if (this.isOpen) {
            this.visible = false;
            this.isOpen = false;
            this.visibleChange.emit(false);
        }
    };

    /**
     * Create the overlay config and position strategy
     *
     * @docs-private
     */
    createOverlay(): OverlayRef {
        if (this.overlayRef) {
            return this.overlayRef;
        }

        // Create connected position strategy that listens for scroll events to reposition.
        this.strategy = this.overlay
            .position()
            .flexibleConnectedTo(this.getActiveOrigin())
            .withTransformOriginOn(this.originSelector)
            .withFlexibleDimensions(false)
            .withPositions([...EXTENDED_OVERLAY_POSITIONS])
            .withLockedPosition()
            .withScrollableContainers(this.scrollDispatcher.getAncestorScrollContainers(this.getNativeElement()));

        this.strategy.positionChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(this.onPositionChange);

        this.overlayRef = this.overlay.create({
            ...this.overlayConfig,
            direction: this.direction || undefined,
            positionStrategy: this.strategy,
            scrollStrategy: this.scrollStrategy()
        });

        this.overlayRef.detachments().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(this.detach);

        return this.overlayRef;
    }

    /**
     * Resets the overlay position origin back to the configured origin, the host element by default.
     *
     * @docs-private
     */
    resetOrigin() {
        this.setOrigin(null);
    }

    /**
     * Positions the pop-up against `origin` — an element, or a rectangle in viewport coordinates such as the one
     * {@link kbqCreateCaretOrigin} keeps on the caret — instead of the host element; `null` restores the host
     * element. An open pop-up moves to the new origin at once.
     *
     * This moves the position origin only. {@link setExternalNativeElement} moves the host itself, and with it
     * the trigger's event listeners, its focus target and the scroll containers the pop-up follows.
     */
    updateOrigin(origin: KbqOverlayOrigin | null): void {
        this.origin = origin;

        // Told to the strategy even while the pop-up is closed: the overlay is created once and reused, so an
        // origin bound between two opens would otherwise never reach it.
        this.setOrigin(this.getResolvedOrigin());

        if (!this.strategy || !this.overlayRef?.hasAttached()) return;

        // Through `updatePosition()`, because the new positions it applies clear the position locked in by
        // `withLockedPosition()`. Re-applying the last position instead would keep the pop-up on the placement
        // picked for the previous origin, with no chance to flip.
        this.updatePosition();
        this.overlayRef.updatePosition();
    }

    /** Sets and records the origin applied to the position strategy. @docs-private */
    protected setOrigin(origin: FlexibleConnectedPositionStrategyOrigin | null): void {
        this.activeOrigin = origin;

        if (this.strategy) {
            this.strategy.setOrigin(origin ?? this.getResolvedOrigin());
        }
    }

    /**
     * The origin currently applied to the position strategy, or the configured origin while none was set.
     *
     * @docs-private
     */
    protected getActiveOrigin(): FlexibleConnectedPositionStrategyOrigin {
        return this.activeOrigin ?? this.getResolvedOrigin();
    }

    /**
     * The origin the position strategy is connected to.
     *
     * @docs-private
     */
    protected getResolvedOrigin(): FlexibleConnectedPositionStrategyOrigin {
        return this.origin ? kbqResolveOverlayOrigin(this.origin) : this.getNativeElement();
    }

    /**
     * Maps the CDK connection position back to a placement name, emits `placementChange`, and updates classes.
     *
     * @docs-private
     */
    onPositionChange = ($event: ConnectedOverlayPositionChange): void => {
        if (!this.instance) return;

        let newPlacement = this.placement;

        const { originX, originY, overlayX, overlayY } = $event.connectionPair;

        Object.entries(this.positionMap).some(([key, position]) => {
            if (
                originX === position.originX &&
                originY === position.originY &&
                overlayX === position.overlayX &&
                overlayY === position.overlayY
            ) {
                newPlacement = key as PopUpPlacements;

                return true;
            }

            return false;
        });

        this.placementChange.emit(newPlacement);

        this.updateClassMap(newPlacement);

        // CDK rewrites all four inset styles of the pane every time it applies a position — on ancestor
        // scroll, on resize and on `reapplyLastPosition` — wiping the manual insets written by
        // `setStickPosition`. Re-applying them here, after the strategy has run, is what keeps a
        // `stickToWindow` pop-up on its window edge. No-op when `stickToWindow` is unset.
        this.instance.setStickPosition();

        this.instance.detectChanges();
        this.instance.updateArrowPosition();
    };

    /**
     * Rebinds the host DOM listeners (click/hover/focus/keydown) according to the configured triggers.
     *
     * @docs-private
     */
    initListeners() {
        this.clearListeners();

        if (this.trigger.includes(PopUpTriggers.Click)) {
            this.listeners.set(...this.createListener('click', this.show));
        }

        if (this.trigger.includes(PopUpTriggers.Hover) && !this.safeAreaDriven) {
            this.listeners
                .set(...this.createListener('mouseenter', this.show))
                .set(...this.createListener('mouseleave', this.getMouseLeaveListener()));
        }

        if (
            this.trigger.includes(PopUpTriggers.Hover) &&
            !this.trigger.includes(PopUpTriggers.Click) &&
            this.safeAreaDriven
        ) {
            // `kbqSafeArea` ignores the mouse events a browser emulates after a tap, so a tap opens the pop-up as a
            // click does, and the pop-up is left to this trigger. A mouse click changes nothing.
            const [, showOnTap] = this.createListener('click', this.show);

            this.listeners.set('click', (event) => {
                if (this.inputModalityDetector.mostRecentModality === 'touch') {
                    this.tapOpened = true;
                    showOnTap(event);
                }
            });
        }

        if (this.trigger.includes(PopUpTriggers.Focus)) {
            this.listeners
                .set(...this.createListener('focus', this.show))
                .set(...this.createListener('blur', this.hide));
        }

        if (this.trigger.includes(PopUpTriggers.Keydown)) {
            this.listeners.set('keydown', (event) => {
                // With a click listener, a native button activates itself for Enter/Space. Opening here as well
                // can make CDK treat that click as outside the panel that the timer just opened and close it again.
                const opensNatively =
                    this.getNativeElement().tagName === 'BUTTON' && this.trigger.includes(PopUpTriggers.Click);

                if (event instanceof KeyboardEvent && [ENTER, SPACE].includes(event.keyCode) && !opensNatively) {
                    // Recorded the way `createListener` does it for every other trigger. Without it the show
                    // is still attributed to whichever event ran last, and a stale `focus` there makes the
                    // tooltip's keyboard-origin gate swallow the show outright. The event itself carries the
                    // key code, so this listener cannot go through `createListener`, which drops it.
                    this.triggerName = 'keydown';

                    this.keydownShowTimeoutId = setTimeout(() => this.show());
                }
            });
        }

        this.listeners.forEach(this.addEventListener);
        this.listenersBound = true;
    }

    /**
     * Returns the `mouseleave` handler — an immediate hide unless `hideWithTimeout` hands that job to the watchdog.
     *
     * @docs-private
     */
    getMouseLeaveListener(): () => void {
        return () => {
            // With `hideWithTimeout` the hide is owned by the hover watchdog armed in `show()`: it waits for
            // the pointer to leave both the trigger and the pop-up, and re-entering either one cancels it.
            // Hiding from here as well would race that watchdog with an untracked timer and close the pop-up
            // under a returning cursor.
            if (this.hideWithTimeout) return;

            this.hide();
        };
    }

    /**
     * Updates the position of the current popover.
     *
     * @docs-private
     */
    updatePosition(reapplyPosition: boolean = false) {
        this.overlayRef = this.createOverlay();

        const position = (this.overlayRef.getConfig().positionStrategy as FlexibleConnectedPositionStrategy)
            .withPositions(this.getAdjustedPositions())
            .withPush(true);

        // Coalesced and tracked: content, context and header each push their own `updateData()` in a single
        // change-detection cycle, and every reposition re-enters `onPositionChange`. One queued task per
        // cycle is enough, and it must not outlive the overlay it repositions.
        if (reapplyPosition && this.repositionTimeoutId === undefined) {
            this.repositionTimeoutId = setTimeout(() => {
                this.repositionTimeoutId = undefined;

                if (this.overlayRef?.hasAttached()) {
                    position.reapplyLastPosition();
                }
            });
        }
    }

    /**
     * Moves browser focus to the pop-up's native element.
     *
     * @docs-private
     */
    focus() {
        this.getNativeElement().focus();
    }

    /**
     * Returns the element the pop-up is bound to: the external element when set, otherwise the host element.
     *
     * @docs-private
     */
    getNativeElement(): HTMLElement {
        return this.externalNativeElement || this.elementRef.nativeElement;
    }

    /** Point the arrow should follow, or `null` when trigger-centered arrows are disabled. @docs-private */
    getArrowPoint(): { x: number; y: number } | null {
        return this.arrowCentered ? this.getOriginCenter() : null;
    }

    /** Center of the active origin in viewport coordinates. @docs-private */
    protected getOriginCenter(): { x: number; y: number } {
        const { x, y, width, height } = kbqGetOverlayOriginSize(this.getActiveOrigin());

        return { x: x + width / 2, y: y + height / 2 };
    }

    /**
     * Sets an external element to anchor and measure the pop-up against instead of the host element.
     *
     * @docs-private
     */
    setExternalNativeElement(value: HTMLElement) {
        this.externalNativeElement = value;
    }

    /**
     * Returns a list of positions that are aligned with the element's dimensions and offsets.
     *
     * @docs-private
     */
    protected getAdjustedPositions(): ConnectionPositionPair[] {
        const res: ConnectionPositionPair[] = [];
        // Measured once instead of once per candidate position: every read forces a synchronous layout, and
        // `updateData()` reaches this method on every content, context, header, arrow and offset change.
        const anchorSize = this.arrow ? this.getAnchorSize() : null;

        for (const pos of this.getPrioritizedPositions()) {
            const offset: KbqPopupTriggerOffset = anchorSize ? getOffset(pos, anchorSize) : {};

            res.push({
                ...pos,
                ...offset
            });
        }

        return res;
    }

    /**
     * Size of what the pop-up is positioned against: a corner placement shifts the pop-up so that its arrow still
     * points at an anchor narrower than the arrow's inset. The active origin by default.
     *
     * @docs-private
     */
    protected getAnchorSize(): { width: number; height: number } {
        return kbqGetOverlayOriginSize(this.getActiveOrigin());
    }

    /**
     * Maps a priority placement value (or array of values) to the matching connected position pairs.
     *
     * @docs-private
     */
    protected getPriorityPlacementStrategy(value: string | string[]): ConnectionPositionPair[] {
        const result: ConnectionPositionPair[] = [];
        const possiblePositions = new Map(Object.entries(this.positionMap));

        for (const position of Array.isArray(value) ? value : [value]) {
            const pair = possiblePositions.get(position);

            if (pair) result.push(pair);
        }

        return result;
    }

    /**
     * Returns the positions to try: the custom `placementPriority` when set, otherwise the default strategy.
     *
     * @docs-private
     */
    protected getPrioritizedPositions(): ConnectionPositionPair[] {
        if (this.placementPriority) {
            return this.getPriorityPlacementStrategy(this.placementPriority);
        }

        if (this.preferSidePositions) {
            return this.getPriorityPlacementStrategy([PopUpPlacements.Right, PopUpPlacements.Left]);
        }

        return POSITION_PRIORITY_STRATEGY[this.placement];
    }

    /**
     * Removes all bound host event listeners and clears the listener map.
     *
     * @docs-private
     */
    protected clearListeners() {
        this.listeners.forEach(this.removeEventListener);

        this.listeners.clear();
    }

    /** Stops the delayed hide while the pointer is captured or the pop-up is detached. */
    private disarmHoverHide(): void {
        this.hoverHideArmed = false;
        clearTimeout(this.hoverHideTimeoutId);
        this.hoverHideTimeoutId = undefined;
    }

    /** Wraps a trigger handler so it records the active trigger name and mouse event before running. */
    private createListener(name: string, listener: () => void): [string, (event: unknown) => void] {
        return [
            name,
            (event: unknown) => {
                this.triggerName = name;
                this.saveMouseEvent(event as MouseEvent);

                return listener.call(this);
            }
        ];
    }

    /** Remembers the last mouse event used for cursor-relative positioning. */
    private saveMouseEvent(event: MouseEvent) {
        if (this.triggerName === 'mouseenter' || this.triggerName === 'click') {
            this.mouseEvent = event;
        }
    }

    /** Binds a single event listener to the pop-up's native element. */
    private addEventListener = (listener: EventListener, event: string) => {
        this.getNativeElement().addEventListener(event, listener);
    };

    /** Unbinds a single event listener from the pop-up's native element. */
    private removeEventListener = (listener: EventListener, event: string) => {
        this.getNativeElement().removeEventListener(event, listener);
    };

    /** (Re)subscribes to the closing-action streams and hides the pop-up, ignoring prevented click events. */
    private subscribeOnClosingActions() {
        this.closingActionsSubscription.unsubscribe();

        // `rxDelay(0)` is load-bearing: the stream emits a click from CDK's capture-phase
        // document listener, before the bubble-phase handlers that mark the event run, so the
        // mark is only visible after the dispatch completes.
        this.closingActionsSubscription = this.closingActions()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .pipe(rxDelay(0))
            .subscribe((event) => {
                if (event instanceof Event && event.type === PopUpTriggers.Click && kbqIsEventPreventHide(event)) {
                    return;
                }

                this.hide();
            });
    }
}
