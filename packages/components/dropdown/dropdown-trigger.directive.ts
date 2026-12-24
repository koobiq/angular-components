import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import { type Direction, Directionality } from '@angular/cdk/bidi';
import { DOWN_ARROW, ENTER, LEFT_ARROW, RIGHT_ARROW, SPACE } from '@angular/cdk/keycodes';
import {
    type FlexibleConnectedPositionStrategy,
    type FlexibleConnectedPositionStrategyOrigin,
    type HorizontalConnectionPos,
    Overlay,
    OverlayConfig,
    type OverlayRef,
    ScrollDispatcher,
    type ScrollStrategy,
    type VerticalConnectionPos
} from '@angular/cdk/overlay';
import { _getEventTarget, normalizePassiveListenerOptions, Platform } from '@angular/cdk/platform';
import { TemplatePortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import {
    type AfterContentInit,
    afterNextRender,
    type AfterRenderRef,
    booleanAttribute,
    Directive,
    effect,
    ElementRef,
    inject,
    InjectionToken,
    Injector,
    input,
    MAX_ANIMATION_TIMEOUT,
    model,
    numberAttribute,
    type OnDestroy,
    output,
    signal,
    untracked,
    ViewContainerRef
} from '@angular/core';
import { outputToObservable } from '@angular/core/rxjs-interop';
import { asapScheduler, delay, filter, map, merge, type Observable, of as observableOf, Subscription } from 'rxjs';
import {
    defaultOffsetY,
    KBQ_OVERLAY_LAYERS,
    kbqAnimationsSettled,
    kbqConnectedOverlayExit,
    kbqGetPanelWidthOrigin,
    kbqIsElementOrigin,
    kbqIsInPeerDropdownPanel,
    kbqIsWithinPopupOpenedAfter,
    type KbqOverlayOrigin,
    type KbqPanelWidthOrigin,
    kbqRepositionScrollStrategyFactory,
    type KbqResolvedPanelWidth,
    kbqResolveOverlayOrigin,
    kbqResolvePanelWidth,
    type KbqSafeAreaTrigger,
    kbqSafeAreaTriggerProvider,
    type KbqSiblingPopup,
    kbqSiblingPopupProvider
} from '@koobiq/components/core';
import { KbqDropdown } from './dropdown.component';
import type {
    DropdownCloseReason,
    KbqDropdownPanel,
    KbqDropdownPositionX,
    KbqDropdownPositionY
} from './dropdown.types';
import { throwKbqDropdownMissingError } from './dropdown-errors';
import { KbqDropdownItem } from './dropdown-item.component';

/**
 * Injection token that determines the scroll handling while the dropdown is open. The root default keeps the
 * trigger usable outside `KbqDropdownModule`'s injector; providing the token anywhere still wins over it.
 */
export const KBQ_DROPDOWN_SCROLL_STRATEGY = new InjectionToken<() => ScrollStrategy>('kbq-dropdown-scroll-strategy', {
    providedIn: 'root',
    factory: () => KBQ_DROPDOWN_SCROLL_STRATEGY_FACTORY(inject(ScrollDispatcher))
});

/** @docs-private */
export function KBQ_DROPDOWN_SCROLL_STRATEGY_FACTORY(scrollDispatcher: ScrollDispatcher): () => ScrollStrategy {
    return kbqRepositionScrollStrategyFactory(scrollDispatcher);
}

/**
 * Redundant to the root factory of the token; kept so an app can restore the default under its own override (#DS-2196).
 *
 * @docs-private
 */
export const KBQ_DROPDOWN_SCROLL_STRATEGY_FACTORY_PROVIDER = {
    provide: KBQ_DROPDOWN_SCROLL_STRATEGY,
    deps: [ScrollDispatcher],
    useFactory: KBQ_DROPDOWN_SCROLL_STRATEGY_FACTORY
};

/** Default top padding of the nested dropdown panel. */
export const NESTED_PANEL_TOP_PADDING = 4;
export const NESTED_PANEL_LEFT_PADDING = 8;

/** Options for binding a passive event listener. */
const passiveEventListenerOptions = normalizePassiveListenerOptions({ passive: true });

/** Tags whose implicit role always allows `aria-expanded`; `a[href]` is checked separately. */
const NATIVELY_EXPANDABLE_TAGS = new Set(['BUTTON', 'SUMMARY']);

/** The triggers bound to a panel and their one subscription to its `closed`, see `KbqDropdownTrigger.bindToPanel`. */
const panelBindings = new WeakMap<
    KbqDropdownPanel,
    { readonly triggers: Set<KbqDropdownTrigger>; readonly subscription: Subscription }
>();

const positionMap = {
    /** Maps CDK overlay x-anchor back to a dropdown x-position label. */
    overlayXToPosX: {
        start: 'after',
        center: 'center',
        end: 'before'
    } as Record<HorizontalConnectionPos, KbqDropdownPositionX>,

    /** Primary (overlapping) X positions: [originX, originFallbackX, overlayX, overlayFallbackX]. */
    xPositions: {
        before: ['end', 'start', 'end', 'start'],
        center: ['center', 'start', 'center', 'end'],
        after: ['start', 'end', 'start', 'end']
    } as Record<
        KbqDropdownPositionX,
        [HorizontalConnectionPos, HorizontalConnectionPos, HorizontalConnectionPos, HorizontalConnectionPos]
    >,

    /** Non-overlapping X positions: [originX, originFallbackX, overlayX, overlayFallbackX]. */
    nonOverlapXPositions: {
        before: ['start', 'end', 'end', 'start'],
        center: ['center', 'start', 'center', 'end'],
        after: ['end', 'start', 'start', 'end']
    } as Record<
        KbqDropdownPositionX,
        [HorizontalConnectionPos, HorizontalConnectionPos, HorizontalConnectionPos, HorizontalConnectionPos]
    >
};

/**
 * This directive is intended to be used in conjunction with an kbq-dropdown tag.  It is
 * responsible for toggling the display of the provided dropdown instance.
 */
@Directive({
    selector: `[kbqDropdownTriggerFor]`,
    providers: [kbqSiblingPopupProvider(KbqDropdownTrigger), kbqSafeAreaTriggerProvider(KbqDropdownTrigger)],
    host: {
        class: 'kbq-dropdown-trigger',
        '[class.kbq-pressed]': 'opened',
        // No `aria-haspopup` here: the panel carries neither `role="menu"` nor `role="menuitem"`, and
        // `aria-haspopup="true"` is a synonym for `menu` — it would announce a menu that does not
        // exist. Hosts that do build menu semantics on top (e.g. `KbqAppSwitcherDropdownSite`) set the
        // attribute themselves.
        '[attr.aria-expanded]': 'ariaExpanded',
        '(mousedown)': 'handleMousedown($event)',
        '(mouseleave)': 'handleMouseLeave($event)',
        '(keydown)': 'handleKeydown($event)',
        '(click)': 'handleClick($event)'
    },
    exportAs: 'kbqDropdownTrigger'
})
export class KbqDropdownTrigger implements AfterContentInit, OnDestroy, KbqSiblingPopup, KbqSafeAreaTrigger {
    private overlay = inject(Overlay);
    private readonly overlayLayers = inject(KBQ_OVERLAY_LAYERS);
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private viewContainerRef = inject(ViewContainerRef);
    private scrollStrategy = inject(KBQ_DROPDOWN_SCROLL_STRATEGY);
    private parent = inject(KbqDropdown, { optional: true })!;
    private dropdownItemInstance = inject(KbqDropdownItem, { optional: true, self: true })!;
    private _dir = inject(Directionality, { optional: true });
    private focusMonitor = inject(FocusMonitor);
    private readonly document = inject(DOCUMENT);
    private readonly injector = inject(Injector);
    protected readonly isBrowser = inject(Platform).isBrowser;

    /** Position offset of the dropdown in the X axis. */
    // `model()` because `kbq-navbar-item` writes it.
    readonly offsetX = model<number | undefined>(undefined);

    /** Position offset of the dropdown in the Y axis. */
    // `undefined` means "use the computed offset", so it must not be coerced to `NaN`.
    readonly offsetY = input<number | undefined, unknown>(undefined, {
        transform: (value) => (value == null ? undefined : numberAttribute(value))
    });

    /** Data to be passed along to any lazily-rendered content. */
    readonly data = input<any>(undefined, { alias: 'kbqDropdownTriggerData' });

    /** Whether the Down Arrow opens the dropdown when the trigger is focused. Written by `kbq-navbar-item`. */
    readonly openByArrowDown = model<boolean>(true);

    /**
     * What the panel is positioned against: an element, or a rectangle in viewport coordinates such as the one
     * `kbqCreateCaretOrigin` keeps on the caret. `null` anchors the panel to the trigger element.
     *
     * Call {@link updatePosition} to move an open panel to a new origin.
     */
    readonly origin = input<KbqOverlayOrigin | null>(null, { alias: 'kbqDropdownTriggerOrigin' });

    /**
     * Whether opening the dropdown moves the keyboard focus into the panel. Turn it off to leave focus where it
     * is — in the editor the panel is anchored to, for instance — and pair it with `activeDescendantNavigation`
     * on the panel so the arrow keys still work.
     */
    readonly autoFocus = input(true, { alias: 'kbqDropdownTriggerAutoFocus', transform: booleanAttribute });

    /**
     * Whether focus should be restored when the menu is closed.
     * Note that disabling this option can have accessibility implications
     * and it's up to you to manage focus, if you decide to turn it off.
     */
    // `model()` because `KbqOptionActionComponent` writes it.
    readonly restoreFocus = model(true, { alias: 'kbqDropdownTriggerRestoreFocus' });

    /** References the dropdown instance that the trigger is associated with. */
    // Not `input.required`, so that `throwKbqDropdownMissingError` reports a missing panel.
    readonly dropdown = input<KbqDropdownPanel>(undefined as unknown as KbqDropdownPanel, {
        alias: 'kbqDropdownTriggerFor'
    });

    /** Event emitted when the associated dropdown is opened. */
    readonly dropdownOpened = output<void>();

    /** Event emitted when the associated dropdown is closed. */
    readonly dropdownClosed = output<void>();

    private safeAreaHoverRelease: (() => void) | null = null;

    lastDestroyReason: DropdownCloseReason = undefined;

    /**
     * Element whose width the panel should match. Defaults to the trigger itself.
     * Useful when the trigger is only a part of a larger control, e.g. `kbq-split-button`.
     *
     * @docs-private
     */
    widthOrigin?: KbqPanelWidthOrigin;

    /** Emits `true` when the dropdown opens and `false` when it closes. Part of the `KbqSiblingPopup` contract. */
    readonly openedChange: Observable<boolean> = merge(
        outputToObservable(this.dropdownOpened).pipe(map(() => true)),
        outputToObservable(this.dropdownClosed).pipe(map(() => false))
    );

    private readonly openedState = signal(false);
    private portal?: TemplatePortal;
    private overlayRef: OverlayRef | null = null;
    private readonly overlayExit = kbqConnectedOverlayExit();
    private enterMotionRenderRef: AfterRenderRef | null = null;
    private enterMotionRun = 0;
    private keyboardCloseRequested = false;
    private keyboardClick = false;

    /** Per-session subscription to `closingActions()`; torn down on every close. */
    private closingActionsSubscription = Subscription.EMPTY;
    private hoverSubscription = Subscription.EMPTY;
    private widthLockRef: AfterRenderRef | null = null;

    /** Whether `kbqSafeArea` on the same element handles the hover. */
    private safeAreaDriven = false;

    /**
     * Whether `kbqSafeArea` opened the panel on screen: no item takes focus, and focus goes back to the trigger only
     * from inside the panel. Cleared when the keyboard takes the panel over.
     */
    private openedBySafeArea = false;

    /** Whether the `open()` in progress is the one of `openProtectedPopup()`. */
    private openingForSafeArea = false;

    // Tracking input type is necessary so it's possible to only auto-focus
    // the first item of the list when the dropdown is opened via the keyboard
    openedBy: Exclude<FocusOrigin, 'program' | null> | undefined;

    /** The text direction of the containing app. */
    get dir(): Direction {
        return this._dir?.value === 'rtl' ? 'rtl' : 'ltr';
    }

    /** Whether the dropdown is open. */
    get opened(): boolean {
        return this.openedState();
    }

    /**
     * `aria-expanded` only where a role allows it: on a generic `<div>`/`<span>` it fails `aria-allowed-attr`.
     *
     * @docs-private
     */
    protected get ariaExpanded(): boolean | null {
        return this.hasExpandableRole ? this.opened : null;
    }

    // Not cached: a co-located `[attr.role]` binding (e.g. `KbqNavbarItem`) lands during change detection.
    private get hasExpandableRole(): boolean {
        const element = this.elementRef.nativeElement;

        return (
            NATIVELY_EXPANDABLE_TAGS.has(element.tagName) ||
            (element.tagName === 'A' && element.hasAttribute('href')) ||
            element.hasAttribute('role')
        );
    }

    /**
     * Whether the dropdown overlay is currently attached. Part of the `KbqSiblingPopup` contract.
     *
     * Set right after the overlay is attached and cleared right after it is detached, once `destroy()` has
     * restored focus to the trigger, so a tooltip on the trigger stays muted for that focus.
     */
    get isAttached(): boolean {
        return this.openedState();
    }

    /** Whether the panel is anchored to a rectangle in viewport coordinates rather than to an element. */
    private get hasPointOrigin(): boolean {
        const origin = this.origin();

        return !!origin && !kbqIsElementOrigin(origin);
    }

    /** Whether the panel should be at least as wide as its trigger. */
    private get shouldMatchTriggerWidth(): boolean {
        const isVerticalTrigger = this.dropdown().overlapTriggerY() && !this.dropdown().overlapTriggerX();

        return !this.isNested() && !isVerticalTrigger;
    }

    constructor() {
        const elementRef = this.elementRef;
        const dropdownItemInstance = this.dropdownItemInstance;

        elementRef.nativeElement.addEventListener('touchstart', this.handleTouchStart, passiveEventListenerOptions);

        if (dropdownItemInstance) {
            dropdownItemInstance.isNested = this.isNested();
        }

        effect((onCleanup) => {
            const dropdown = this.dropdown();

            if (!dropdown) return;

            onCleanup(KbqDropdownTrigger.bindToPanel(dropdown, this));
        });
    }

    ngAfterContentInit() {
        this.check();
        this.handleHover();
    }

    ngOnDestroy() {
        this.cancelEnterMotion();
        this.overlayExit.finish();
        this.overlayRef?.dispose();
        this.overlayRef = null;

        this.elementRef.nativeElement.removeEventListener(
            'touchstart',
            this.handleTouchStart,
            passiveEventListenerOptions
        );

        this.cleanUpSubscriptions();
    }

    /**
     * Subscribes the triggers of a panel to its `closed` once, so that an emission closes the triggers that had the
     * panel open when it began: a trigger that a `dropdownClosed` handler opens on the way stays open.
     *
     * @returns Teardown that unbinds the trigger.
     */
    private static bindToPanel(dropdown: KbqDropdownPanel, trigger: KbqDropdownTrigger): () => void {
        let binding = panelBindings.get(dropdown);

        if (!binding) {
            const triggers = new Set<KbqDropdownTrigger>();
            const subscription = outputToObservable(dropdown.closed).subscribe((reason) => {
                const open = [...triggers].filter((candidate) => candidate.openedState());

                for (const candidate of open) {
                    // Checked again: closing the chain of one trigger can close another one first.
                    if (candidate.openedState()) candidate.closeFromPanel(dropdown, reason);
                }
            });

            binding = { triggers, subscription };
            panelBindings.set(dropdown, binding);
        }

        const { triggers, subscription } = binding;

        triggers.add(trigger);

        return () => {
            // Its exit still owns this panel's lazy content until it detaches.
            trigger.overlayExit.finish();
            triggers.delete(trigger);

            if (triggers.size) return;

            subscription.unsubscribe();
            panelBindings.delete(dropdown);
        };
    }

    /** Closes the panel this trigger has open on its `closed`, and the chain of panels it is nested in. */
    private closeFromPanel(dropdown: KbqDropdownPanel, reason: DropdownCloseReason): void {
        // A click, Tab or an activated item closes the entire chain of nested dropdowns.
        const closesChain =
            reason === 'click' || reason === 'tab' || (dropdown instanceof KbqDropdown && dropdown.closingChain);

        this.destroy(reason, closesChain);

        if (closesChain && this.parent) {
            untracked(() => this.parent.closeChain(reason));
        }
    }

    /** Whether the dropdown triggers a nested dropdown or a top-level one. */
    isNested(): boolean {
        return !!(this.dropdownItemInstance && this.parent);
    }

    /** Toggles the dropdown between the open and closed states. */
    toggle(): void {
        return untracked(this.openedState) ? this.close() : this.open();
    }

    /** Moves an open panel to the current origin and re-applies its position. */
    updatePosition(): void {
        untracked(() => {
            if (!this.openedState() || !this.overlayRef) return;

            this.setPosition(this.overlayRef.getConfig().positionStrategy as FlexibleConnectedPositionStrategy);
            this.overlayRef.updatePosition();
        });
    }

    /** Opens the dropdown. */
    open(): void {
        // Untracked, as `close()`, `toggle()`, `updatePosition()` and `focus()`: called from a consumer's `effect()`,
        // the state read on the way — `opened`, the inputs of the trigger and of the panel — would make the effect run
        // again on every open and close.
        untracked(() => this.openPanel());
    }

    /** Body of `open()`. */
    private openPanel(): void {
        if (this.openedState()) {
            if (this.openedBySafeArea && this.openedBy === 'keyboard') {
                this.openedBySafeArea = false;
                this.safeAreaHoverRelease?.();
                this.dropdown().focusFirstItem('keyboard');
            }

            return;
        }

        if (this.isTriggerDisabled()) return;

        this.check();
        this.cancelEnterMotion();

        // Written on every open, so that no earlier hover open leaks into a keyboard, click or programmatic one.
        this.openedBySafeArea = this.openingForSafeArea;

        const dropdown = this.dropdown();
        const overlayRef = this.createOverlay();
        const overlayConfig = overlayRef.getConfig();
        // A backdrop would cover the trigger under the pointer and end the hover at once.
        const hasBackdrop = !this.openedBySafeArea && !!dropdown.hasBackdrop?.() && !this.isNested();
        const backdropClass = dropdown.backdropClass?.() || 'cdk-overlay-transparent-backdrop';
        const canReusePanel =
            this.portal?.templateRef === dropdown.templateRef() &&
            overlayConfig.hasBackdrop === hasBackdrop &&
            overlayConfig.backdropClass === backdropClass;

        if (!canReusePanel) this.overlayExit.finish();
        const reopeningDuringExit = this.overlayExit.cancel();

        for (const trigger of panelBindings.get(dropdown)?.triggers ?? []) {
            trigger.overlayExit.finish();
        }

        this.setPosition(overlayConfig.positionStrategy as FlexibleConnectedPositionStrategy);
        overlayConfig.hasBackdrop = hasBackdrop;
        overlayConfig.backdropClass = backdropClass;

        // The overlay is created once and reused, so the trigger has to be re-measured on every open
        // to keep up with layout changes between them.
        if (this.shouldMatchTriggerWidth) {
            overlayRef.updateSize(this.getOverlaySize());
        }

        const skipEnterMotion = this.isNested() || this.openedBy === 'keyboard' || this.keyboardClick;

        if (!reopeningDuringExit) {
            this.prepareEnterMotion(overlayRef, skipEnterMotion);
            overlayRef.attach(this.getPortal());
        } else if (skipEnterMotion) {
            this.prepareEnterMotion(overlayRef, true, true);
        }

        this.dropdown().lazyContent?.()?.attach(this.data());

        // The overlay positions the pane once its content has rendered, which without zone.js happens in a later
        // task: the browser can paint a frame in between with the pane at the viewport origin, where the item
        // under the pointer takes the hover and focus. Placed now, it is re-placed after the render.
        overlayRef.updatePosition();

        this.closingActionsSubscription.unsubscribe();
        this.closingActionsSubscription = this.closingActions().subscribe(() => this.close());

        this.init();

        if (this.dropdown() instanceof KbqDropdown) {
            (this.dropdown() as KbqDropdown).setOpened(true);
        }

        this.lockOverlayWidthForSearch();
    }

    /** Closes the dropdown. */
    close(): void {
        untracked(() => this.dropdown().closed.emit());
    }

    /**
     * Hands the hover over to `kbqSafeArea`. Part of the {@link KbqSafeAreaTrigger} contract.
     *
     * @returns `false` for a nested trigger, whose Safe Area is the one of the panel it sits in.
     *
     * @docs-private
     */
    setSafeAreaDriven(driven: boolean): boolean {
        if (this.isNested()) return false;

        // A flag only: `kbqSafeArea` hands the hover back as it is destroyed, which can come after this trigger's own
        // destroy.
        this.safeAreaDriven = driven;

        return true;
    }

    /**
     * Called by `kbqSafeArea` on the same element so the trigger can release hover ownership when the keyboard takes
     * the panel over. Not part of {@link KbqSafeAreaTrigger}.
     *
     * @docs-private
     */
    registerSafeAreaHoverRelease(release: () => void): void {
        this.safeAreaHoverRelease = release;
    }

    /**
     * Opens the panel for the pointer: no item takes focus, and focus goes back to the trigger on close only if it is
     * inside the panel or a submenu open from it. Part of the {@link KbqSafeAreaTrigger} contract.
     *
     * @docs-private
     */
    openProtectedPopup(): void {
        if (this.isTriggerDisabled()) return;

        this.openingForSafeArea = true;

        try {
            this.open();
        } finally {
            this.openingForSafeArea = false;
        }
    }

    /**
     * Closes the panel, unless the keyboard has taken it over since it opened: from then on it is a keyboard-opened
     * panel, which `kbqSafeArea` leaves to its trigger. Part of the {@link KbqSafeAreaTrigger} contract.
     *
     * @docs-private
     */
    closeProtectedPopup(): void {
        if (untracked(this.openedState) && this.openedBySafeArea) this.close();
    }

    /**
     * The overlay element of the panel, `null` while it is closed. Part of the {@link KbqSafeAreaTrigger} contract.
     *
     * @docs-private
     */
    getProtectedPopup(): HTMLElement | null {
        return untracked(this.openedState) && this.overlayRef ? this.overlayRef.overlayElement : null;
    }

    /**
     * Whether `target` is inside the panel, inside a submenu open from it, or inside another overlay attached after it,
     * such as a select or a popover opened from an item. Part of the {@link KbqSafeAreaTrigger} contract.
     *
     * @docs-private
     */
    isWithinProtectedPopup(target: Node): boolean {
        const popup = this.getProtectedPopup();

        if (!popup || !this.overlayRef) return false;

        const dropdown = untracked(this.dropdown);
        const nestedInPanel =
            dropdown instanceof KbqDropdown ? (node: Node) => dropdown.containsOpenedChildTarget(node) : undefined;

        if (kbqIsInPeerDropdownPanel(popup, target, nestedInPanel)) return false;

        return (
            popup.contains(target) ||
            nestedInPanel?.(target) ||
            kbqIsWithinPopupOpenedAfter(this.overlayRef.hostElement, target)
        );
    }

    /**
     * Focuses the dropdown trigger.
     */
    focus(origin?: FocusOrigin, options?: FocusOptions) {
        untracked(() => {
            // The trigger of a nested panel is an item of a search panel: the caret belongs to the query,
            // not to the item, so hand it back to the field instead of focusing this element.
            if (this.isNested() && this.parent.restoreFocus?.()) return;

            // A programmatic open leaves `openedBy` unset; the host still gets `cdk-program-focused`.
            this.focusMonitor.focusVia(this.elementRef.nativeElement, origin ?? 'program', options);
        });
    }

    /** Whether focus is still the overlay's to give back, i.e. an outside click hasn't moved it elsewhere. */
    private overlayHoldsFocus(): boolean {
        const activeElement = this.document.activeElement;
        // Reads `null` when the overlay is being disposed, e.g. while the trigger itself is destroyed.
        const overlayElement = this.overlayRef?.overlayElement as HTMLElement | null | undefined;

        return (
            !activeElement ||
            activeElement === this.document.body ||
            !!overlayElement?.contains(activeElement) ||
            this.elementRef.nativeElement.contains(activeElement)
        );
    }

    /**
     * Takes the focus off the detached panel. A renderer can keep its view in the document for a while
     * (`provideAnimations()` does, until its engine flushes), and the panel this one is nested in would not count
     * the focus left there as its own to restore.
     */
    private releaseFocus(): void {
        const activeElement = this.document.activeElement as HTMLElement | null;
        const overlayElement = this.overlayRef?.overlayElement as HTMLElement | null | undefined;

        if (activeElement && overlayElement?.contains(activeElement)) {
            activeElement.blur();
        }
    }

    /** Handles mouse presses on the trigger. */
    handleMousedown(event: MouseEvent): void {
        // Since right or middle button clicks won't trigger the `click` event,
        // we shouldn't consider the dropdown as opened by mouse in those cases.
        this.openedBy = event.button === 0 ? 'mouse' : undefined;

        // Since clicking on the trigger won't close the dropdown if it opens a nested dropdown,
        // we should prevent focus from moving onto it via click to avoid the
        // highlight from lingering on the dropdown item.
        if (this.isNested()) {
            event.preventDefault();
        }
    }

    /**
     * Starts safe-area protection when the pointer leaves a trigger whose submenu is open, so a
     * sibling item crossed on the way to the submenu doesn't prematurely close it.
     */
    handleMouseLeave(event: MouseEvent): void {
        if (!this.isNested() || !this.openedState() || !this.isBrowser || !this.parent.safeArea() || !this.overlayRef) {
            return;
        }

        const overlayElement = this.overlayRef.overlayElement;

        // Measured on each move: the panel can be repositioned by a scroll or resize mid-transit.
        this.parent.activateSafeArea(
            this.dropdownItemInstance,
            { x: event.clientX, y: event.clientY },
            () => overlayElement.getBoundingClientRect(),
            () => this.close()
        );
    }

    /** Handles key presses on the trigger. */
    handleKeydown(event: KeyboardEvent) {
        const keyCode = event.keyCode;

        if (this.enterPanelOpenedBySafeArea(event)) return;

        if (keyCode === ENTER || keyCode === SPACE) {
            this.openedBy = 'keyboard';
            this.keyboardCloseRequested = !this.isNested() && this.openedState();

            event.preventDefault();

            if (this.isNested()) {
                // Stop event propagation to avoid closing the parent dropdown.
                event.stopPropagation();

                this.open();
            } else {
                this.toggle();
            }
        }

        if (
            (this.isNested() &&
                ((keyCode === RIGHT_ARROW && this.dir === 'ltr') || (keyCode === LEFT_ARROW && this.dir === 'rtl'))) ||
            (!this.isNested() && keyCode === DOWN_ARROW && this.openByArrowDown())
        ) {
            event.preventDefault();

            this.openedBy = 'keyboard';
            this.open();
        }
    }

    /**
     * Moves focus to the first item of a panel that `kbqSafeArea` opened, on a key that would open the panel, and
     * hands the panel over to the keyboard.
     *
     * @returns Whether the key was spent on it.
     */
    private enterPanelOpenedBySafeArea(event: KeyboardEvent): boolean {
        const keyCode = event.keyCode;
        const opensPanel =
            keyCode === ENTER || keyCode === SPACE || (keyCode === DOWN_ARROW && untracked(this.openByArrowDown));

        if (!opensPanel || !this.openedBySafeArea || !untracked(this.openedState)) return false;

        event.preventDefault();

        this.openedBySafeArea = false;
        this.openedBy = 'keyboard';
        this.safeAreaHoverRelease?.();
        this.dropdown().focusFirstItem('keyboard');

        return true;
    }

    /** Handles click events on the trigger. */
    handleClick(event: MouseEvent): void {
        // A mouse user closes a panel that `kbqSafeArea` opened by moving away or with Escape, not with a click.
        if (this.safeAreaDriven && this.openedBySafeArea && untracked(this.openedState)) return;

        this.keyboardClick = event.detail === 0 && !this.openedBy;

        try {
            if (this.isNested()) {
                event.stopPropagation();

                this.open();
            } else {
                this.toggle();
            }
        } finally {
            this.keyboardClick = false;
        }
    }

    /**
     * Handles touch start events on the trigger.
     * Needs to be an arrow function so we can easily use addEventListener and removeEventListener.
     */
    private handleTouchStart = () => (this.openedBy = 'touch');

    /** Closes the dropdown and does the necessary cleanup. */
    private destroy(reason: DropdownCloseReason, closesChain = false) {
        if (!this.overlayRef || !this.opened) {
            return;
        }

        this.lastDestroyReason = reason;

        if (this.isNested()) {
            this.parent.deactivateSafeArea();

            // Only its own entry: another nested trigger of the same panel can have opened its submenu since.
            if (this.parent.containsOpenedChildTarget(this.overlayRef.overlayElement)) {
                this.parent.setOpenedChild(null);
            }
        }

        this.dropdown().resetActiveItem();

        this.closingActionsSubscription.unsubscribe();
        this.widthLockRef?.destroy();
        this.cancelEnterMotion();

        // Read before detaching the overlay. A panel `kbqSafeArea` opened gives focus back only from inside it. A chain
        // close starts inside it too, from an item activated or a Tab in a panel of the chain; a submenu closed on the
        // way has already taken focus off its detached panel and left it on `body`.
        const activeElement = this.document.activeElement;
        const focusIsOurs = this.openedBySafeArea
            ? (!!activeElement && this.isWithinProtectedPopup(activeElement)) ||
              (closesChain && (!activeElement || activeElement === this.document.body))
            : this.overlayHoldsFocus();
        const overlay = this.overlayRef;
        const dropdown = this.dropdown();
        const lazyContent = dropdown.lazyContent?.();
        const detach = () => {
            overlay.detach();
            lazyContent?.detach();
        };
        const panel = overlay.overlayElement?.querySelector<HTMLElement>('.kbq-dropdown__panel');

        const keyboardInitiated =
            this.keyboardCloseRequested || this.keyboardClick || reason === 'keydown' || reason === 'tab';

        this.keyboardCloseRequested = false;

        if (keyboardInitiated || !this.overlayExit.start(overlay, panel, detach)) detach();

        // A nested panel closing with the whole chain leaves the focus to the root trigger.
        const ownsFocus = (reason === 'keydown' && !closesChain) || !this.openedBy || !this.isNested();

        if (this.restoreFocus() && focusIsOurs && ownsFocus) {
            this.focus(this.openedBy);
        }

        this.releaseFocus();

        this.openedBy = undefined;
        this.openedBySafeArea = false;

        if (dropdown instanceof KbqDropdown) {
            dropdown.setOpened(false);
        }

        // Last: a `dropdownClosed` handler can open the panel again, with this trigger or another one.
        this.setIsOpened(false);
    }

    private prepareEnterMotion(overlay: OverlayRef, skipMotion: boolean, reopeningDuringExit = false): void {
        if (!this.isBrowser) return;

        const run = ++this.enterMotionRun;
        const pane = overlay.overlayElement;
        const enteringClass = 'kbq-connected-overlay_entering';
        const enterActiveClass = 'kbq-connected-overlay_enter-active';
        const noMotionClass = 'kbq-connected-overlay_no-motion';

        pane.classList.remove(enteringClass, enterActiveClass, noMotionClass);

        if (reopeningDuringExit) {
            if (!skipMotion) return;

            overlay.addPanelClass(noMotionClass);
        } else {
            overlay.addPanelClass(skipMotion ? noMotionClass : enteringClass);
        }

        this.enterMotionRenderRef = afterNextRender(
            () => {
                this.enterMotionRenderRef = null;

                if (run !== this.enterMotionRun || !overlay.hasAttached()) return;

                if (skipMotion) {
                    overlay.removePanelClass(noMotionClass);

                    return;
                }

                overlay.removePanelClass(enteringClass);
                overlay.addPanelClass(enterActiveClass);

                const panel = pane.querySelector<HTMLElement>('.kbq-dropdown__panel');
                const settled = kbqAnimationsSettled(panel, this.injector.get(MAX_ANIMATION_TIMEOUT));

                if (!settled) {
                    pane.classList.remove(enterActiveClass);

                    return;
                }

                void settled.then(() => {
                    if (run === this.enterMotionRun) pane.classList.remove(enterActiveClass);
                });
            },
            { injector: this.injector }
        );
    }

    private cancelEnterMotion(): void {
        this.enterMotionRun++;
        this.enterMotionRenderRef?.destroy();
        this.enterMotionRenderRef = null;

        if (this.isBrowser) {
            this.overlayRef?.overlayElement?.classList.remove(
                'kbq-connected-overlay_entering',
                'kbq-connected-overlay_enter-active',
                'kbq-connected-overlay_no-motion'
            );
        }
    }

    /**
     * This method sets the dropdown state to open and focuses the first item if
     * the dropdown was opened via the keyboard.
     */
    private init(): void {
        const dropdown = this.dropdown();

        dropdown.parent = this.isNested() ? this.parent : undefined;
        dropdown.direction = this.dir;

        // reset submenu items since they can be initialized as children of root menu
        if (this.parent && !dropdown.items().length) {
            dropdown.adoptItems?.(this.parent.items());
        }

        if (this.autoFocus() && !this.openedBySafeArea) {
            dropdown.focusFirstItem(this.openedBy || 'program');
        } else {
            dropdown.resetActiveItem();
        }

        if (this.isNested() && this.overlayRef) {
            this.parent.setOpenedChild({ overlayElement: this.overlayRef.overlayElement, dropdown });
        }

        this.setIsOpened(true);
    }

    // set state rather than toggle to support triggers sharing a dropdown
    private setIsOpened(isOpen: boolean): void {
        this.openedState.set(isOpen);

        if (this.isNested()) {
            this.dropdownItemInstance.highlighted = isOpen;
        }

        // Last, for the same reason as in `destroy()`.
        if (isOpen) {
            this.dropdownOpened.emit();
        } else {
            this.dropdownClosed.emit();
        }
    }

    private isTriggerDisabled(): boolean {
        return this.elementRef.nativeElement.matches(':disabled, [disabled], [aria-disabled="true"]');
    }

    /**
     * This method checks that a valid instance of KbqDropdown has been passed into
     * kbqDropdownTriggerFor. If not, an exception is thrown.
     */
    private check() {
        if (!this.dropdown()) {
            throwKbqDropdownMissingError();
        }
    }

    /**
     * This method creates the overlay from the provided dropdown's template and saves its
     * OverlayRef so that it can be attached to the DOM when open is called.
     */
    private createOverlay(): OverlayRef {
        if (!this.overlayRef) {
            const config = this.getOverlayConfig();

            this.subscribeToPositions(config.positionStrategy as FlexibleConnectedPositionStrategy);
            this.overlayRef = this.overlay.create(config);
            // The trigger, not `origin`: a point origin has no place in the DOM.
            this.overlayLayers.adopt(this.overlayRef, this.elementRef.nativeElement);

            // Consume the `keydownEvents` in order to prevent them from going to another overlay.
            // Ideally we'd also have our keyboard event logic in here, however doing so will
            // break anybody that may have implemented the `KbqDropdownPanel` themselves.
            this.overlayRef.keydownEvents().subscribe();
        }

        return this.overlayRef;
    }

    /** The origin the position strategy is connected to. */
    private getResolvedOrigin(): FlexibleConnectedPositionStrategyOrigin {
        const origin = this.origin();

        return origin ? kbqResolveOverlayOrigin(origin) : this.elementRef;
    }

    /**
     * This method builds the configuration object needed to create the overlay, the OverlayState.
     *
     * @returns OverlayConfig
     */
    private getOverlayConfig(): OverlayConfig {
        return new OverlayConfig({
            positionStrategy: this.overlay
                .position()
                .flexibleConnectedTo(this.getResolvedOrigin())
                .withTransformOriginOn('.kbq-dropdown__panel')
                .withPush(false),
            backdropClass: this.dropdown().backdropClass?.() || 'cdk-overlay-transparent-backdrop',
            scrollStrategy: this.scrollStrategy(),
            direction: this.dir,
            ...(this.shouldMatchTriggerWidth && this.getOverlaySize())
        });
    }

    /**
     * Listens to changes in the position of the overlay and sets the matching position classes on the dropdown,
     * so they follow a fallback position too.
     */
    private subscribeToPositions(position: FlexibleConnectedPositionStrategy): void {
        if (this.dropdown().setPositionClasses) {
            position.positionChanges.subscribe((change) => {
                const posX = positionMap.overlayXToPosX[change.connectionPair.overlayX];
                const posY: KbqDropdownPositionY = change.connectionPair.overlayY === 'top' ? 'below' : 'above';

                this.dropdown().setPositionClasses!(posX, posY);
            });
        }
    }

    /**
     * Sets the appropriate positions on a position strategy
     * so the overlay connects with the trigger correctly.
     *
     * @param positionStrategy Strategy whose position to update.
     */
    private setPosition(positionStrategy: FlexibleConnectedPositionStrategy) {
        // The overlay is created once and reused, so the origin is applied again on every open. A panel anchored
        // to a point has no trigger box to fall back on, so it is pushed back into the viewport near its edges.
        positionStrategy.setOrigin(this.getResolvedOrigin()).withPush(this.hasPointOrigin);

        let [originX, originFallbackX, overlayX, overlayFallbackX] =
            positionMap.xPositions[this.dropdown().xPosition()];

        // eslint-disable-next-line prefer-const
        let [overlayY, overlayFallbackY, originY, originFallbackY]: [
            VerticalConnectionPos,
            VerticalConnectionPos,
            VerticalConnectionPos,
            VerticalConnectionPos
        ] =
            this.dropdown().yPosition() === 'above'
                ? ['bottom', 'top', 'bottom', 'top']
                : ['top', 'bottom', 'top', 'bottom'];

        let offsetY = 0;
        let offsetX = 0;

        if (this.isNested()) {
            // When the dropdown is nested, it should always align itself
            // to the edges of the trigger, instead of overlapping it,
            // so 'center' is not applicable for nested panels — falls back to 'after'.
            const xPosition = this.dropdown().xPosition() === 'center' ? 'after' : this.dropdown().xPosition();

            [originX, originFallbackX, overlayX, overlayFallbackX] = positionMap.nonOverlapXPositions[xPosition];
            offsetY = overlayY === 'bottom' ? NESTED_PANEL_TOP_PADDING : -NESTED_PANEL_TOP_PADDING;
            offsetX = NESTED_PANEL_LEFT_PADDING;
        } else {
            if (!this.dropdown().overlapTriggerY()) {
                offsetY = defaultOffsetY;
                originY = overlayY === 'top' ? 'bottom' : 'top';
                originFallbackY = overlayFallbackY === 'top' ? 'bottom' : 'top';
            }

            if (!this.dropdown().overlapTriggerX()) {
                [originX, originFallbackX, overlayX, overlayFallbackX] =
                    positionMap.nonOverlapXPositions[this.dropdown().xPosition()];
            }
        }

        const resolvedOffsetY = this.offsetY() ?? (overlayY === 'top' ? offsetY : -offsetY);
        const resolvedFallbackOffsetY = this.offsetY() ?? (overlayFallbackY === 'top' ? offsetY : -offsetY);

        positionStrategy.withPositions([
            { originX, originY, overlayX, overlayY, offsetY: resolvedOffsetY, offsetX: this.offsetX() ?? -offsetX },
            {
                originX: originFallbackX,
                originY,
                overlayX: overlayFallbackX,
                overlayY,
                offsetY: resolvedOffsetY,
                offsetX: this.offsetX() ?? offsetX
            },
            {
                originX,
                originY: originFallbackY,
                overlayX,
                overlayY: overlayFallbackY,
                offsetY: resolvedFallbackOffsetY,
                offsetX: this.offsetX() ?? -offsetX
            },
            {
                originX: originFallbackX,
                originY: originFallbackY,
                overlayX: overlayFallbackX,
                overlayY: overlayFallbackY,
                offsetY: resolvedFallbackOffsetY,
                offsetX: this.offsetX() ?? -offsetX
            }
        ]);
    }

    /** Cleans up the active subscriptions. */
    private cleanUpSubscriptions(): void {
        this.closingActionsSubscription.unsubscribe();
        this.hoverSubscription.unsubscribe();
        this.widthLockRef?.destroy();
    }

    /** Returns a stream that emits whenever an action that should close the dropdown occurs. */
    private closingActions() {
        const backdrop = this.overlayRef!.backdropClick();
        // A click on the trigger is the trigger's own: it toggles a top-level panel and keeps a nested one open. Taken for
        // an outside click, it closed the nested panel before the click reached the trigger. The trigger does not handle
        // `contextmenu` and `auxclick`, so those close the panel as they do anywhere else.
        const outsidePointerEvents = this.overlayRef!.outsidePointerEvents().pipe(
            filter(
                (event) =>
                    event.type !== 'click' || !this.elementRef.nativeElement.contains(_getEventTarget<Node>(event))
            )
        );
        const detachments = this.overlayRef!.detachments();
        const parentClose = this.parent ? outputToObservable(this.parent.closed) : observableOf();
        const hover = this.parent
            ? this.parent.hovered().pipe(
                  filter((active) => active !== this.dropdownItemInstance),
                  filter(() => this.openedState()),
                  // While a safe area protects this dropdown, closing is driven by the safe area
                  // itself instead: either it resolves on its own (see `handleMouseLeave()`), or a
                  // forced switch to a different nested trigger closes this one via `onExit` — always
                  // before the new trigger opens, so the two don't race over the state of a dropdown shared by
                  // both triggers (see `KbqDropdown.activateSafeArea()`).
                  filter(() => !this.parent.isSafeAreaActive())
              )
            : observableOf();

        return merge(
            backdrop,
            outsidePointerEvents,
            parentClose as Observable<DropdownCloseReason>,
            hover,
            detachments
        );
    }

    /** Handles the cases where the user hovers over the trigger. */
    private handleHover() {
        // Subscribe to changes in the hovered item in order to toggle the panel.
        if (!this.isNested()) {
            return;
        }

        this.hoverSubscription = merge(
            this.parent.hovered().pipe(
                filter((active) => active === this.dropdownItemInstance && !active.disabled()),
                // While a *different* trigger's safe area is active, opening is deferred to
                // `onSwitchTarget()` below, which only fires once that trigger has actually closed.
                // Hovering the trigger that owns the active safe area (coming back to it) still
                // passes through immediately — `open()` is a no-op there, but it lets the safe area be
                // cancelled below.
                filter(() => !this.parent.isSafeAreaActive() || this.parent.isSafeAreaOwner(this.dropdownItemInstance))
            ),
            this.parent.onSwitchTarget().pipe(filter((active) => active === this.dropdownItemInstance))
        )
            // Since we might have multiple competing triggers for the same dropdown (e.g. a nested dropdown
            // with different data and triggers), we have to delay it by a tick to ensure that
            // it won't be closed immediately after it is opened.
            .pipe(delay(0, asapScheduler))
            .subscribe(() => {
                // Coming back to this trigger cancels any safe-area protection left over from a
                // previous `mouseleave`.
                this.parent.deactivateSafeArea();

                this.openedBy = 'mouse';
                this.open();
            });
    }

    /** Gets the portal that should be attached to the overlay. */
    private getPortal(): TemplatePortal {
        // Note that we can avoid this check by keeping the portal on the dropdown panel.
        // While it would be cleaner, we'd have to introduce another required method on
        // `KbqDropdownPanel`, making it harder to consume.
        if (!this.portal || this.portal.templateRef !== this.dropdown().templateRef()) {
            this.portal = new TemplatePortal(this.dropdown().templateRef(), this.viewContainerRef);
        }

        return this.portal;
    }

    private getOverlaySize(): KbqResolvedPanelWidth {
        // A caret has no width to match, and the hidden element such a trigger usually sits on has none either;
        // an explicit `panelWidth` still applies.
        const triggerWidth =
            this.isBrowser && !this.hasPointOrigin ? kbqGetPanelWidthOrigin(this.widthOrigin ?? this.elementRef) : 0;

        return kbqResolvePanelWidth(this.dropdown().panelWidth?.(), this.dropdown().panelMinWidth?.(), triggerWidth);
    }

    /**
     * When the panel hosts a search field, its content-sized width would jump as the field's cleaner
     * appears or options are filtered. Freeze the width at the opened (empty) state so it stays stable
     * — mirrors `KbqAbstractSelect.lockOverlayWidthForSearch`.
     */
    private lockOverlayWidthForSearch(): void {
        const dropdown = this.dropdown();

        if (!this.isBrowser || !this.shouldMatchTriggerWidth || !(dropdown instanceof KbqDropdown)) return;

        this.widthLockRef = afterNextRender(
            () => {
                if (dropdown.hasSearch()) this.pinOverlayWidth();
            },
            { injector: this.injector }
        );
    }

    /** Freezes the overlay pane at its rendered width. */
    private pinOverlayWidth(): void {
        if (!this.openedState() || !this.overlayRef) return;

        // An explicit or `'auto'` panelWidth already fixes the pane; only pin content-sized panels.
        if (this.getOverlaySize().width !== '') return;

        const width = this.overlayRef.overlayElement.getBoundingClientRect().width;

        if (width) {
            this.overlayRef.updateSize({ width });
        }
    }
}
