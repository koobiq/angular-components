import { coerceCssPixelValue } from '@angular/cdk/coercion';
import { END, HOME, SPACE } from '@angular/cdk/keycodes';
import {
    type CdkConnectedOverlay,
    type ConnectedPosition,
    FlexibleConnectedPositionStrategy,
    ScrollDispatcher
} from '@angular/cdk/overlay';
import { Platform } from '@angular/cdk/platform';
import {
    booleanAttribute,
    ChangeDetectorRef,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    EventEmitter,
    inject,
    InjectionToken,
    input,
    isWritableSignal,
    Renderer2,
    type Signal,
    untracked,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, filter, fromEvent, Subscription, take } from 'rxjs';
import type { KbqSearchFieldPopup } from '../a11y';
import {
    KBQ_PANEL_DEFAULT_MAX_HEIGHT,
    type KbqPanelSpaceContext,
    kbqResolvePanelSideSpace,
    kbqResolveTriggerFirstRowOffset,
    kbqResolveViewportListCap,
    kbqShouldAnchorPanelToFirstRow
} from '../overlay/panel-height';
import {
    kbqGetPanelWidthOrigin,
    type KbqPanelMinWidth,
    type KbqPanelWidth,
    type KbqPanelWidthOrigin,
    kbqResolvePanelWidth
} from '../overlay/panel-width';
import {
    KBQ_CONNECTED_OVERLAY_ABOVE_CLASS,
    KBQ_CONNECTED_OVERLAY_BELOW_CLASS,
    KBQ_CONNECTED_OVERLAY_OVERLAP_CLASS
} from '../pop-up/constants';
import { KbqSearchFieldBase } from '../search/search-field-base';
import { KBQ_WINDOW } from '../tokens';
import { KBQ_SELECT_SEARCH_MIN_OPTIONS_THRESHOLD, SELECT_PANEL_VIEWPORT_PADDING } from './constants';

/**
 * Trigger state delegated from `KbqSelect` to a focusable projected `kbq-select-matcher` or
 * `kbq-select-trigger` element when the select host opts out of the tab order via `[tabIndex]="-1"`.
 *
 * @docs-private
 */
export interface KbqSelectTriggerBridge {
    readonly isDelegatedTarget: (element: Element) => boolean;
    readonly panelOpen: Signal<boolean>;
    readonly ariaControls: () => string | null;
    readonly ariaLabelledby: () => string | null;
    readonly ariaLabel: () => string | null;
    readonly ariaInvalid: () => boolean;
    readonly ariaRequired: () => boolean;
    readonly ariaDisabled: () => boolean;
    readonly onTriggerFocus: () => void;
    readonly onTriggerBlur: () => void;
}

/**
 * Provides the delegated trigger contract from `KbqSelect` to projected `KbqSelectMatcher` and
 * `KbqSelectTrigger` directives without coupling `core` to `KbqSelect`.
 *
 * @docs-private
 */
export const KBQ_SELECT_TRIGGER_BRIDGE = new InjectionToken<KbqSelectTriggerBridge>('KBQ_SELECT_TRIGGER_BRIDGE');

/**
 * Carries `KBQ_SELECT_TRIGGER_BRIDGE` on `KbqSelect` and any subclass with its own `@Component`
 * decorator: Angular inherits `hostDirectives` where it does not inherit `providers`.
 *
 * @docs-private
 */
@Directive({
    providers: [
        {
            provide: KBQ_SELECT_TRIGGER_BRIDGE,
            useFactory: () => inject(KbqSelectTriggerBridgeHost).bridge
        }
    ]
})
export class KbqSelectTriggerBridgeHost {
    /** @docs-private */
    bridge?: KbqSelectTriggerBridge;
}

/** Open-state class the bridge toggles. Consumer `kbq-active` bindings stay untouched. */
const KBQ_SELECT_DELEGATED_OPEN_CLASS = 'kbq-select-delegated-open';

const DELEGATED_ATTRIBUTES = [
    'role',
    'aria-haspopup',
    'aria-expanded',
    'aria-controls',
    'aria-invalid',
    'aria-required',
    'aria-disabled'
] as const;

/**
 * Moves combobox semantics onto a real element. Host bindings cannot do this: `kbq-select-trigger`
 * is also placed on `ng-container`, and Angular throws when a host binding writes an attribute there.
 * Attribute and class updates run only while this element is the delegated target, so a matcher that
 * stays presentational keeps whatever the template already set.
 */
function bindKbqSelectDelegatedTrigger(): void {
    // The constructor runs during SSR. `Node` is not a global there, and delegation is off the server anyway.
    if (!inject(Platform).isBrowser) return;

    const bridge = inject(KBQ_SELECT_TRIGGER_BRIDGE, { optional: true });
    const nativeElement = inject<ElementRef<unknown>>(ElementRef).nativeElement;
    // `1` is `Node.ELEMENT_NODE`. A numeric compare keeps this safe if it ever runs where `Node` is missing.
    // `ng-container` yields a comment, which must not receive attributes.
    const element =
        nativeElement && typeof nativeElement === 'object' && (nativeElement as { nodeType?: number }).nodeType === 1
            ? (nativeElement as HTMLElement)
            : null;

    if (!bridge || !element) return;

    const renderer = inject(Renderer2);
    // Static attributes only. Template bindings such as `[attr.role]` have not run yet, so they are not
    // in this map; a later binding write is what marks the attribute as consumer-owned.
    const initial = new Map<string, string | null>(
        DELEGATED_ATTRIBUTES.map((name) => [name, element.getAttribute(name)])
    );
    let applied = false;
    let holdsFocus = false;
    let addedOpenClass = false;
    let wroteLabel = false;
    let wroteLabelledby = false;
    // Set from the attribute writes themselves, not from comparing strings. A binding that lands on the
    // same text the bridge already wrote is still the consumer's.
    let labelOwnedByConsumer = element.hasAttribute('aria-label');
    let labelledbyOwnedByConsumer = element.hasAttribute('aria-labelledby');
    // Last value a template binding wrote. Ivy skips the write when the bound value did not change, so
    // the handoff cannot look at this turn's DOM calls or at the constructor snapshot.
    const consumerValues = new Map<string, string | null>();
    let writing = false;
    let destroyed = false;
    const hadOwnSetAttribute = Object.prototype.hasOwnProperty.call(element, 'setAttribute');
    const hadOwnRemoveAttribute = Object.prototype.hasOwnProperty.call(element, 'removeAttribute');
    const originalSetAttribute = element.setAttribute;
    const originalRemoveAttribute = element.removeAttribute;
    const nativeSetAttribute = originalSetAttribute.bind(element);
    const nativeRemoveAttribute = originalRemoveAttribute.bind(element);

    const setAttribute = (name: string, value: string | null): void => {
        writing = true;

        try {
            if (value == null) nativeRemoveAttribute(name);
            else nativeSetAttribute(name, value);
        } finally {
            writing = false;
        }
    };

    const syncAccessibleName = (label: string | null, labelledby: string | null): void => {
        // `aria-labelledby` wins over `aria-label`. Adding the form-field label beside a name the
        // button already has would hide that name, so the pair is owned together.
        if (labelOwnedByConsumer || labelledbyOwnedByConsumer) {
            if (wroteLabel && !labelOwnedByConsumer) {
                setAttribute('aria-label', null);
                wroteLabel = false;
            }

            if (wroteLabelledby && !labelledbyOwnedByConsumer) {
                setAttribute('aria-labelledby', null);
                wroteLabelledby = false;
            }

            return;
        }

        setAttribute('aria-label', label);
        wroteLabel = label != null;
        setAttribute('aria-labelledby', labelledby);
        wroteLabelledby = labelledby != null;
    };

    element.setAttribute = (name: string, value: string) => {
        let nameChanged = false;

        if (!writing) {
            if (name === 'aria-label') {
                labelOwnedByConsumer = true;
                nameChanged = true;
            }

            if (name === 'aria-labelledby') {
                labelledbyOwnedByConsumer = true;
                nameChanged = true;
            }

            if ((DELEGATED_ATTRIBUTES as readonly string[]).includes(name)) consumerValues.set(name, value);
        }

        nativeSetAttribute(name, value);

        if (nameChanged && applied) {
            untracked(() => syncAccessibleName(bridge.ariaLabel(), bridge.ariaLabelledby()));
        }
    };

    element.removeAttribute = (name: string) => {
        let nameChanged = false;

        if (!writing) {
            // A binding that clears the name gives it back to the bridge. A binding that clears `role`
            // or `aria-expanded` records that absence, so handoff must not put the snapshot back.
            if (name === 'aria-label') {
                labelOwnedByConsumer = false;
                nameChanged = true;
            }

            if (name === 'aria-labelledby') {
                labelledbyOwnedByConsumer = false;
                nameChanged = true;
            }

            if ((DELEGATED_ATTRIBUTES as readonly string[]).includes(name)) consumerValues.set(name, null);
        }

        nativeRemoveAttribute(name);

        if (nameChanged && applied) {
            untracked(() => syncAccessibleName(bridge.ariaLabel(), bridge.ariaLabelledby()));
        }
    };

    const restore = (): void => {
        for (const name of DELEGATED_ATTRIBUTES) {
            // Prefer the value the binding last wrote. The constructor snapshot is only the fallback
            // for an attribute the template never touched.
            const value = consumerValues.has(name) ? consumerValues.get(name)! : (initial.get(name) ?? null);

            setAttribute(name, value);
        }

        if (wroteLabel && !labelOwnedByConsumer) setAttribute('aria-label', null);

        if (wroteLabelledby && !labelledbyOwnedByConsumer) setAttribute('aria-labelledby', null);

        wroteLabel = false;
        wroteLabelledby = false;

        if (addedOpenClass) {
            renderer.removeClass(element, KBQ_SELECT_DELEGATED_OPEN_CLASS);
            addedOpenClass = false;
        }
    };

    const releaseFocus = (): void => {
        if (!holdsFocus) return;

        holdsFocus = false;
        bridge.onTriggerBlur();
    };

    effect(() => {
        const delegated = bridge.isDelegatedTarget(element);
        const expanded = bridge.panelOpen();
        const label = bridge.ariaLabel();
        const labelledby = bridge.ariaLabelledby();
        const controls = bridge.ariaControls();
        const invalid = bridge.ariaInvalid();
        const required = bridge.ariaRequired();
        const disabled = bridge.ariaDisabled();

        if (!delegated) {
            if (applied) {
                applied = false;
                restore();
                releaseFocus();
            }

            return;
        }

        applied = true;
        setAttribute('role', 'combobox');
        setAttribute('aria-haspopup', 'listbox');
        setAttribute('aria-expanded', String(expanded));
        setAttribute('aria-controls', controls);
        syncAccessibleName(label, labelledby);
        setAttribute('aria-invalid', String(invalid));
        setAttribute('aria-required', String(required));
        setAttribute('aria-disabled', String(disabled));

        if (expanded) {
            if (!addedOpenClass) {
                renderer.addClass(element, KBQ_SELECT_DELEGATED_OPEN_CLASS);
                addedOpenClass = true;
            }
        } else if (addedOpenClass) {
            renderer.removeClass(element, KBQ_SELECT_DELEGATED_OPEN_CLASS);
            addedOpenClass = false;
        }

        // `focus()` can land before this element is published as the delegated target, so the focus
        // listener never saw it. Reconcile once delegation exists. The signal write cannot run inside
        // this effect, so it is deferred to a microtask.
        if (!holdsFocus && element.ownerDocument.activeElement === element) {
            queueMicrotask(() => {
                if (destroyed || holdsFocus || !bridge.isDelegatedTarget(element)) return;

                if (element.ownerDocument.activeElement !== element) return;

                holdsFocus = true;
                bridge.onTriggerFocus();
            });
        }
    });

    const onFocus = (): void => {
        if (!bridge.isDelegatedTarget(element)) return;

        holdsFocus = true;
        bridge.onTriggerFocus();
    };
    const onBlur = (): void => {
        if (!bridge.isDelegatedTarget(element)) return;

        holdsFocus = false;
        bridge.onTriggerBlur();
    };

    element.addEventListener('focus', onFocus);
    element.addEventListener('blur', onBlur);
    inject(DestroyRef).onDestroy(() => {
        destroyed = true;
        element.removeEventListener('focus', onFocus);
        element.removeEventListener('blur', onBlur);

        if (hadOwnSetAttribute) {
            element.setAttribute = originalSetAttribute;
        } else {
            delete (element as Partial<HTMLElement>).setAttribute;
        }

        if (hadOwnRemoveAttribute) {
            element.removeAttribute = originalRemoveAttribute;
        } else {
            delete (element as Partial<HTMLElement>).removeAttribute;
        }

        // The select destroys projected content before its own hook. Releasing here covers a matcher
        // removed while it still holds focus and the browser does not emit `blur`. The select is still
        // alive at that point; skipping the call leaves `focused()` and the touched callback stuck.
        releaseFocus();
    });
}

@Directive({
    selector: 'kbq-select-trigger, [kbq-select-trigger]'
})
export class KbqSelectTrigger {
    /** @docs-private */
    constructor() {
        bindKbqSelectDelegatedTrigger();
    }
}

@Directive({
    selector: 'kbq-select-matcher, [kbq-select-matcher]'
})
export class KbqSelectMatcher {
    readonly useDefaultHandlers = input<boolean, unknown>(true, { transform: booleanAttribute });

    /** @docs-private */
    constructor() {
        bindKbqSelectDelegatedTrigger();
    }
}

@Directive({
    selector: '[kbq-select-search-empty-result]',
    host: {
        class: 'kbq-select-search-empty-result kbq-select__no-options-message'
    },
    exportAs: 'kbqSelectSearchEmptyResult'
})
export class KbqSelectSearchEmptyResult {}

@Directive({
    selector: 'kbq-select-footer, [kbq-select-footer]',
    host: { class: 'kbq-select__footer' }
})
export class KbqSelectFooter {}

/**
 * Action inside a `kbq-select-footer`, drawn as a row of the drop-down menu rather than as a form
 * button. Apply it to a native `button` or `a` so activation and semantics stay native.
 */
@Directive({
    selector: '[kbq-select-footer-item]',
    host: { class: 'kbq-select__footer-item' }
})
export class KbqSelectFooterItem {}

/**
 * Option list or tree that a `kbqSelectSearch` field filters, provided by the select the field is projected into.
 *
 * @docs-private
 */
export const KBQ_SELECT_SEARCH_POPUP = new InjectionToken<KbqSearchFieldPopup>('KBQ_SELECT_SEARCH_POPUP');

/** Marks a `kbq-form-field` projected into a `kbq-select` or a `kbq-tree-select` as the panel's search field. */
@Directive({
    selector: '[kbqSelectSearch]',
    exportAs: 'kbqSelectSearch'
})
export class KbqSelectSearch extends KbqSearchFieldBase {
    private readonly popup = inject(KBQ_SELECT_SEARCH_POPUP, { optional: true });

    /**
     * Captured here rather than built where it is used: `takeUntilDestroyed()` reads the current
     * `DestroyRef` from the injection context, and the subscription below is created in a microtask,
     * which has none. Field initialization runs in the constructor's context, where it does.
     */
    private readonly takeUntilDestroyed = takeUntilDestroyed<any>();

    protected readonly directiveName = 'kbqSelectSearch';
    readonly changes: EventEmitter<string> = new EventEmitter<string>();
    isSearchChanged: boolean = false;

    override ngAfterContentInit(): void {
        super.ngAfterContentInit();

        // The subscription is deferred, so the directive can be destroyed before it even exists —
        // the captured operator owns it either way, while an `ngOnDestroy` unsubscribe would not.
        void Promise.resolve().then(() => {
            this.ngControl!.valueChanges!.pipe(this.takeUntilDestroyed).subscribe((value) => {
                this.isSearchChanged = true;
                this.changes.next(value);
            });
        });
    }

    /** @docs-private */
    override handleKeydown(event: KeyboardEvent): void {
        super.handleKeydown(event);
    }

    setPlaceholder(value: string): void {
        const placeholder = this.formField.control().placeholder;

        // The search control is `KbqInput` (see `ngAfterContentInit`), whose placeholder can be written.
        if (isWritableSignal(placeholder)) {
            placeholder.set(value);
        }
    }

    protected getSearchFieldPopup(): KbqSearchFieldPopup | null {
        return this.popup;
    }

    protected keepsKey(event: KeyboardEvent): boolean {
        return [SPACE, HOME, END].includes(event.keyCode);
    }
}

/**
 * Abstract class representing a customizable select component with an overlay.
 *
 * This class provides base functionality for handling the overlay positioning.
 *
 * @docs-private
 */
@Directive()
export abstract class KbqAbstractSelect {
    protected readonly changeDetectorRef = inject(ChangeDetectorRef);
    protected readonly window = inject(KBQ_WINDOW);
    private readonly scrollDispatcher = inject(ScrollDispatcher);

    /**
     * Row container of a multi-selection trigger. Absent for a single value, an empty trigger and a custom
     * matcher or trigger — all of which have no rows for the panel to anchor to.
     */
    protected readonly multilineMatchList = viewChild<ElementRef<HTMLElement>>('multilineMatchList');

    /**
     * Height of everything in the panel that is not the option list — the trigger gap the pane pads itself
     * with, the list padding, a search field and a footer.
     *
     * The same for every anchor: the below and overlap panes pad the top, the above pane pads the bottom, and
     * all three pad by the same gap — which is what keeps the anchor decision from feeding back into itself.
     */
    private panelChromeHeight = 0;

    /** Transparent gap the pane pads itself with, which the anchor has to be raised by. */
    private panelGapHeight = 0;

    /**
     * Cap the option list is rendered with, in pixels. Measured off the panel rather than derived from
     * `panelMaxHeight`, because `--kbq-select-panel-size-max-height` is what the list actually obeys and a
     * consumer can override it. Seeded with the stylesheet's own default, which is what a DOM that computes
     * no layout — the server, jsdom — leaves in force.
     */
    private panelMaxHeightCap = KBQ_PANEL_DEFAULT_MAX_HEIGHT;
    private resizeSubscription = Subscription.EMPTY;

    /** Viewport width and trigger x captured when the panel opened, so a later resize can see a change. */
    private horizontalRoom: { width: number; left: number } | null = null;

    /** Overlay directive of the panel. Subclasses resolve it with their own view query. */
    protected abstract overlayDir: CdkConnectedOverlay;

    /**
     * Last measured bounding rect of the trigger, or `undefined` until the panel first opens. Subclasses refresh it
     * whenever the panel opens.
     */
    protected abstract triggerRect: DOMRect | undefined;

    /** Positions the `cdkConnectedOverlayPositions` input reads. */
    abstract positions: ConnectedPosition[];

    /** Whether the trigger lays its selected values out in rows. */
    protected abstract readonly multiline: Signal<boolean>;

    /** Scrollable option list inside the panel. */
    protected abstract readonly optionsContainer: Signal<ElementRef<HTMLElement> | undefined>;

    /** Margin the overlay keeps from the viewport edge, i.e. `cdkConnectedOverlayViewportMargin`. */
    protected abstract readonly viewportMargin: number;

    /** Overlay panel class. */
    protected readonly overlayPanelClass = 'kbq-select-overlay';

    /** Width of the overlay panel. */
    protected overlayWidth: string | number = '';

    /** Minimum width of the overlay panel. */
    protected overlayMinWidth: string | number = '';

    /** Whether the panel is open. Declared as a method because the two selects spell the state differently. */
    protected abstract isPanelOpen(): boolean;

    /** Element the overlay is positioned and sized against. */
    protected abstract getOverlayOriginElement(): HTMLElement | undefined;

    /**
     * Resolves the overlay panel size for the current trigger geometry and stores it for the
     * `cdkConnectedOverlay` width bindings.
     */
    protected updateOverlayWidth(
        panelWidth: KbqPanelWidth,
        panelMinWidth: KbqPanelMinWidth,
        origin: KbqPanelWidthOrigin
    ): void {
        const { width, minWidth } = kbqResolvePanelWidth(panelWidth, panelMinWidth, kbqGetPanelWidthOrigin(origin));

        this.overlayWidth = width;
        this.overlayMinWidth = minWidth;
    }

    /**
     * Freezes the panel at its rendered width so that filtering the options does not reflow it.
     * Does nothing when the width is already pinned.
     */
    protected lockOverlayWidthForSearch(panel: ElementRef<HTMLElement> | undefined): void {
        // Compare against the unset sentinel rather than a truthy check — an explicit zero-width panel
        // resolves to `'0px'`, and a measured width below can be `0`; both mean "already pinned".
        if (this.overlayWidth !== '') return;

        const measuredPanelWidth = panel?.nativeElement.getBoundingClientRect().width;

        if (measuredPanelWidth) {
            this.overlayWidth = measuredPanelWidth;
            this.changeDetectorRef.markForCheck();
        }
    }

    protected setOverlayPosition() {
        // As in `reanchorPanel()`: a disposed overlay keeps its `overlayRef` but loses `hostElement`, and an
        // expansion or selection change can still arrive once the select has closed for good.
        if (!this.overlayDir.overlayRef?.hostElement) return;

        // Drop a cap left by the previous pass before CDK measures. The strategy locks the first side
        // that fits, and a shrunken pane fits `below`, so the first-row anchor would never be reached
        // and a later pass could not grow the list back.
        this.clearPaneViewportCap();

        this.resetOverlay();

        const overlayRect = this.getOverlayRect();
        // Window width without scrollbar
        const windowWidth = this.overlayDir.overlayRef?.hostElement.clientWidth;
        let offsetX: number = 0;

        // Determine if select overflows on either side.
        const leftOverflow = -overlayRect.left;
        const rightOverflow = overlayRect.right - windowWidth;

        // If the element overflows on either side, adjust alignment and constrain width only when needed.
        if (leftOverflow > 0 || rightOverflow > 0) {
            const [calculatedOffsetX = offsetX, overlayMaxWidth] = this.calculateOverlayOffsetX(offsetX);

            offsetX = calculatedOffsetX;

            // Apply the returned cap here. The base implementation also writes it, but a subclass that
            // overrides `calculateOverlayOffsetX` can return a width without that side effect.
            if (overlayMaxWidth !== undefined) {
                const pane = this.overlayDir.overlayRef.overlayElement;

                pane.style.maxWidth = `${overlayMaxWidth}px`;
                // Clear minWidth only when clamping: in CSS min-width overrides max-width.
                pane.style.minWidth = '';
            }
        }

        // Set the offset directly in order to avoid having to go through change detection and
        // potentially triggering "changed after it was checked" errors. Round the value to avoid
        // blurry content in some browsers.
        this.overlayDir.offsetX = Math.round(offsetX);
        this.overlayDir.overlayRef.updatePosition();
        this.applyPaneViewportCap();
    }

    protected calculateOverlayOffsetX(baseOffsetX: number): number[] {
        const triggerRect = this.getLiveTriggerRect();

        // Measured when the panel opens, which is what creates the overlay positioned here.
        if (!triggerRect) return [baseOffsetX];

        const overlayElement = this.overlayDir.overlayRef.overlayElement;
        const windowWidth = this.overlayDir.overlayRef.hostElement.clientWidth;
        const isRtl = this.overlayDir.overlayRef.getDirection() === 'rtl';
        const { left: leftIndent, right: triggerRight, width: triggerWidth } = triggerRect;
        const { width: initialOverlayWidth } = this.getOverlayRect();
        const padding = SELECT_PANEL_VIEWPORT_PADDING;
        // An edge that sits past the viewport is not an anchor. Counting the off-screen part as free
        // room made a full-width trigger look like it fit, and the panel then stayed past the edge.
        const leftOnScreen = leftIndent >= -1 && leftIndent <= windowWidth + 1;
        const rightOnScreen = triggerRight >= -1 && triggerRight <= windowWidth + 1;
        const anchoredLeft = Math.min(Math.max(leftIndent, 0), windowWidth);
        const anchoredRight = Math.max(Math.min(triggerRight, windowWidth), 0);
        const availableRight = Math.max(0, windowWidth - padding - anchoredLeft);
        const availableLeft = Math.max(0, anchoredRight - padding);
        const fitsRight = leftOnScreen && initialOverlayWidth <= availableRight;
        const fitsLeft = rightOnScreen && initialOverlayWidth <= availableLeft;

        // Default anchor is the trigger's start edge: left in LTR, right in RTL. Flip without shrinking
        // when only the other side can hold the panel. When neither can and the trigger is fully on
        // screen, use the larger span so a wide panel is not crushed against the near edge. A trigger
        // that crosses the viewport stays on its start edge: flipping it pulls the panel across the screen.
        const triggerOnScreen = leftOnScreen && rightOnScreen;
        let expandRight: boolean;

        if (isRtl ? fitsLeft : fitsRight) {
            expandRight = !isRtl;
        } else if (isRtl ? fitsRight : fitsLeft) {
            expandRight = isRtl;
        } else if (triggerOnScreen) {
            expandRight = availableRight >= availableLeft;
        } else {
            expandRight = !isRtl;
        }

        const maxDropdownWidth = expandRight ? availableRight : availableLeft;
        let overlayMaxWidth: number | undefined;

        // Shrink only when neither side can fit the initial panel width.
        if (initialOverlayWidth > maxDropdownWidth) {
            overlayMaxWidth = maxDropdownWidth;
            overlayElement.style.maxWidth = `${maxDropdownWidth}px`;
            // Clear minWidth only when clamping: in CSS min-width overrides max-width.
            overlayElement.style.minWidth = '';
        }

        // Measure the resulting panel width after a clamp: `maxDropdownWidth` is an upper bound,
        // not a minimum, so a content-sized panel may now be narrower than it.
        const finalOverlayWidth = overlayMaxWidth !== undefined ? this.getOverlayRect().width : initialOverlayWidth;
        let offsetX = baseOffsetX;

        if (!isRtl && !expandRight) {
            // LTR flipped to expand leftward: align panel right edge with trigger right edge.
            offsetX += triggerWidth - finalOverlayWidth;
        } else if (isRtl && expandRight) {
            // RTL flipped to expand rightward: align panel left edge with trigger left edge.
            offsetX += finalOverlayWidth - triggerWidth;
        }

        return overlayMaxWidth !== undefined ? [offsetX, overlayMaxWidth] : [offsetX];
    }

    private getLiveTriggerRect(): DOMRect | undefined {
        const originElement = this.getOverlayOriginElement();
        const liveRect = originElement?.getBoundingClientRect();

        if (liveRect && (liveRect.width > 0 || liveRect.height > 0)) {
            this.triggerRect = liveRect;

            return liveRect;
        }

        return this.triggerRect;
    }

    protected getOverlayRect(): DOMRect {
        return this.overlayDir.overlayRef.overlayElement.getBoundingClientRect();
    }

    protected resetOverlay(): void {
        const overlayElement = this.overlayDir.overlayRef.overlayElement;

        this.overlayDir.overlayRef.hostElement.classList.add(this.overlayPanelClass);
        this.overlayDir.offsetX = 0;
        overlayElement.style.maxWidth = 'unset';
        overlayElement.style.minWidth = coerceCssPixelValue(this.overlayMinWidth);
        overlayElement.style.width = coerceCssPixelValue(this.overlayWidth);
        this.overlayDir.overlayRef.updatePosition();
    }

    /**
     * Returns `positions` with the first-row anchor added, updated or removed, or `null` when the array
     * already says what it should — so that the caller can skip the change detection an edit would need.
     *
     * The anchor goes LAST. The overlay returns on the first position that fits completely, so an entry at the
     * end is reached exactly when neither the below nor the above position works, which is the rule this
     * implements. Pass `null` to drop it again.
     *
     * The result is meant to be assigned to the field the `cdkConnectedOverlayPositions` input reads, NOT
     * handed to `withPositions()` on the strategy: `CdkConnectedOverlay.ngOnChanges` rebuilds the strategy
     * from that field on ANY input change — the width `lockOverlayWidthForSearch` pins is one — so a list
     * applied only to the strategy would be dropped again without a trace.
     */
    protected withOverlapPosition(positions: ConnectedPosition[], offsetY: number | null): ConnectedPosition[] | null {
        // `panelClass` is `string | string[]`, and `positions` is public, so an anchor can come back in a
        // shape a strict comparison would miss — which would append a second anchor on every recompute and
        // leave every one of them behind on close.
        const isOverlap = ({ panelClass }: ConnectedPosition) =>
            Array.isArray(panelClass)
                ? panelClass.includes(KBQ_CONNECTED_OVERLAY_OVERLAP_CLASS)
                : panelClass === KBQ_CONNECTED_OVERLAY_OVERLAP_CLASS;
        const current = positions.find(isOverlap);
        const withoutOverlap = () => positions.filter((position) => !isOverlap(position));

        if (offsetY === null) return current ? withoutOverlap() : null;

        // Rounded so that sub-pixel layout jitter cannot rebuild the array on every selection change.
        const roundedOffsetY = Math.round(offsetY);

        if (current?.offsetY === roundedOffsetY) return null;

        return [
            ...withoutOverlap(),
            {
                originX: 'start',
                originY: 'top',
                overlayX: 'start',
                overlayY: 'top',
                offsetY: roundedOffsetY,
                panelClass: KBQ_CONNECTED_OVERLAY_OVERLAP_CLASS
            }
        ];
    }

    /**
     * Re-resolves the panel position with the first-row anchor brought up to date.
     *
     * Never call this from a `positionChange` subscriber: CDK records the position it applied AFTER the
     * subscriber returns, so an anchor resolved from inside that frame is overwritten by the pre-anchor
     * position, and `cdkConnectedOverlayLockPosition` then replays that stale one on the next scroll.
     */
    protected reanchorPanel(): void {
        this.tryReanchorPanel();
    }

    /**
     * Same work as `reanchorPanel`, plus whether it actually repositioned the panel.
     *
     * The boolean stays private. `reanchorPanel` is a protected member of the published `KbqAbstractSelect`,
     * and its `void` return is what `check-api` records.
     */
    private tryReanchorPanel(): boolean {
        // `hostElement` is nulled by `OverlayRef.dispose()`, which is what a queued call landing after the
        // component was destroyed has to be told apart by — `overlayRef` itself outlives disposal.
        if (!this.overlayDir?.overlayRef?.hostElement) return false;

        // Width is measured again from the restored min and max on every pass, so repeating
        // `setOverlayPosition()` does not keep a cap from the previous one. Skip it when the vertical
        // anchor did not move. A resize that only changes the horizontal room is handled by the caller.
        if (!this.updatePanelAnchor()) return false;

        this.setOverlayPosition();

        return true;
    }

    /**
     * Keeps an open panel inside the viewport.
     *
     * A resize rewraps a multiline trigger, and CDK re-applies the position against the anchor measured
     * for the old viewport. Single-line panels subscribe too: the calendar month list is one, and a zoom
     * or a resize while it is open changes the room beside the trigger without another anchor pass.
     * Scrolling the page, or a container around the trigger, moves the pane through
     * `KbqRepositionScrollStrategy` without recomputing its max-height, so the same subscription refits
     * the cap once that scroll has actually moved the trigger.
     */
    protected subscribeToPanelResize(): void {
        this.rememberHorizontalRoom();
        this.resizeSubscription.unsubscribe();
        this.resizeSubscription = new Subscription();

        this.resizeSubscription.add(
            fromEvent(this.window, 'resize')
                .pipe(debounceTime(50))
                .subscribe(() => this.refitPanelAfterResize())
        );
        this.resizeSubscription.add(this.paneCapOnAncestorScroll());
    }

    /**
     * An anchor change rebuilds the strategy and refits the pane. A resize that leaves the vertical
     * anchor alone still refits the height, and reruns the horizontal fit when the viewport width or
     * the trigger's x position changed. A cap from the previous pass is not kept. Either way the
     * visible list height changed, so the key manager's page size is measured again.
     */
    private refitPanelAfterResize(): void {
        const roomChanged = this.rememberHorizontalRoom();
        const anchorMoved = this.tryReanchorPanel();

        if (!anchorMoved) {
            if (roomChanged) this.setOverlayPosition();

            this.refitPaneToViewport();
        }

        this.updateScrollSize();
    }

    /**
     * Records the viewport width and the trigger's x, and reports whether either moved since the
     * panel opened or the previous resize.
     */
    private rememberHorizontalRoom(): boolean {
        const width = this.overlayDir?.overlayRef?.hostElement?.clientWidth ?? 0;
        const left = Math.round(
            this.getOverlayOriginElement()?.getBoundingClientRect().left ?? this.triggerRect?.left ?? 0
        );
        const previous = this.horizontalRoom;
        const changed = !previous || previous.width !== width || previous.left !== left;

        this.horizontalRoom = { width, left };

        return changed;
    }

    /**
     * Recomputes the cap when a scroll moves the trigger.
     *
     * `ancestorScrolled` also emits for a document scroll that left the trigger where it was. Clearing the
     * cap then forces a reflow, and the browser clamps the list's `scrollTop`.
     */
    private paneCapOnAncestorScroll(): Subscription {
        const origin = this.getOverlayOriginElement();

        if (!origin) return Subscription.EMPTY;

        let originTop = origin.getBoundingClientRect().top;

        return this.scrollDispatcher
            .ancestorScrolled(origin, 0)
            .pipe(
                debounceTime(50),
                filter(() => {
                    const top = origin.getBoundingClientRect().top;

                    if (top === originTop) return false;

                    originTop = top;

                    return true;
                })
            )
            .subscribe(() => this.recapAnchoredPane());
    }

    /** Drops the resize subscription the open set up, and the viewport cap with it. */
    protected unsubscribeFromPanelResize(): void {
        this.resizeSubscription.unsubscribe();
        // CDK's detach leaves an inline `max-height` on the pane. The next open's first `apply()`
        // runs before `positionChange`, so it would measure the panel still wearing the previous cap.
        //
        // Cleared once the pane has detached, not while it is still under the pointer. Dropping the cap
        // on an open list grows it, the browser clamps `scrollTop`, and the option that slides under the
        // cursor is committed — the panel is already closed, so a `mouseenter` selects it.
        const overlayRef = this.overlayDir?.overlayRef;

        if (!overlayRef?.hasAttached()) {
            this.clearPaneViewportCap();

            return;
        }

        overlayRef
            .detachments()
            .pipe(take(1))
            .subscribe(() => this.clearPaneViewportCap());
    }

    /**
     * Keeps the first-row anchor in `positions`: a third position that puts the panel just below the
     * trigger's first row and over the rest of it, for a multiline trigger that has grown taller than the
     * panel and fits on neither side of it.
     *
     * The anchor goes last, and the overlay stops at the first position that fits completely, so it is
     * reached exactly when neither `below` nor `above` works. `kbqShouldAnchorPanelToFirstRow` holds the
     * rest of the rule.
     *
     * Returns whether the array changed, so that a caller can skip the reposition an unchanged anchor does
     * not need. Updating the array is all there is to do here — `setOverlayPosition()` rebuilds the strategy
     * and resolves the position again.
     */
    protected updatePanelAnchor(): boolean {
        if (!this.multiline() || !this.isPanelOpen() || !this.overlayDir?.overlayRef) return false;

        // A measurement that cannot be trusted would leave the seeds in force, and a zero chrome height
        // overstates the room beside the trigger by the whole of a search field and a footer.
        if (!this.measurePanelChrome()) return false;

        const context = this.resolvePanelSpaceContext();

        if (!context) return false;

        const firstRowOffset = this.resolveFirstRowOffset();
        const anchorToFirstRow = kbqShouldAnchorPanelToFirstRow(context, {
            firstRowOffset,
            naturalListHeight: this.measureNaturalListHeight(),
            anchored: this.isPanelAnchoredToFirstRow()
        });
        // The pane pads the gap inside itself, so the anchor is raised by it: the painted panel then starts
        // where the second row does, instead of leaving the top of that row's tags showing through the band.
        const offsetY = anchorToFirstRow && firstRowOffset !== null ? firstRowOffset - this.panelGapHeight : null;
        const positions = this.withOverlapPosition(this.positions, offsetY);

        if (!positions) return false;

        this.positions = positions;
        // Pushes the new array into `CdkConnectedOverlay`: the strategy is rebuilt from the directive's
        // input, not from this field, so without this the reposition would resolve against the old list.
        this.changeDetectorRef.detectChanges();

        return true;
    }

    /**
     * Distance from the origin's top edge to just below the trigger's first row, or `null` when there is no
     * row to anchor to.
     */
    private resolveFirstRowOffset(): number | null {
        const origin = this.getOverlayOriginElement();
        const list = this.multilineMatchList()?.nativeElement;

        if (!origin || !list) return null;

        // The rows follow document order, so the scan stops at the first child that starts lower. Collapsed
        // children are skipped: a custom tag template can render a hidden node, and its all-zero rect would
        // otherwise be taken for the topmost row and push every real tag out of it.
        let firstRowTop: number | null = null;
        let firstRowBottom = Number.NEGATIVE_INFINITY;

        for (const child of Array.from(list.children)) {
            const { top, bottom, width, height } = child.getBoundingClientRect();

            // A collapsed child occupies no row and adds nothing to one, so it is skipped whichever way it
            // collapsed — its rect would otherwise be read as a row of its own.
            if (width === 0 || height === 0) continue;

            if (firstRowTop === null) {
                firstRowTop = top;
                // Sub-pixel layout only makes the tops of one row equal to within a pixel, and a custom tag
                // template can put several elements on the same row.
            } else if (top - firstRowTop >= 1) {
                break;
            }

            firstRowBottom = Math.max(firstRowBottom, bottom);
        }

        if (firstRowTop === null) return null;

        const originRect = origin.getBoundingClientRect();
        const listRect = list.getBoundingClientRect();

        return kbqResolveTriggerFirstRowOffset({
            originTop: originRect.top,
            originBottom: originRect.bottom,
            listTop: listRect.top,
            listBottom: listRect.bottom,
            firstRowBottom,
            // The rows keep their laid-out position while their container scrolls, so the scroll offset is
            // what converts them back into the list's own coordinates.
            listScrollTop: list.scrollTop
        });
    }

    /**
     * Height the option list takes with no viewport clamp in force.
     *
     * Read from `scrollHeight`, which reports the whole content rather than what the pane happens to show
     * right now — the anchor decision runs on a pane the overlay may be about to move.
     */
    private measureNaturalListHeight(): number {
        if (this.isListHeightPinnedToCap()) return this.panelMaxHeightCap;

        const content = this.optionsContainer()?.nativeElement;

        if (!content) return this.panelMaxHeightCap;

        // `clientHeight` less the computed content box is the list's own vertical padding, which
        // `scrollHeight` counts and the cap does not.
        const padding = content.clientHeight - parseFloat(this.window.getComputedStyle(content).height);

        return Math.min(this.panelMaxHeightCap, content.scrollHeight - (Number.isFinite(padding) ? padding : 0));
    }

    /**
     * Whether the option list renders at the cap whatever its content is, which a
     * `cdk-virtual-scroll-viewport` does by pinning both its `min-height` and its `max-height` to the token.
     */
    protected isListHeightPinnedToCap(): boolean {
        return false;
    }

    /**
     * Refreshes the key manager page size from the list height the pane cap left visible.
     *
     * PageDown keeps the size measured when the panel attached. A later resize or scroll changes that
     * height, and the subclass that owns the key manager measures it again here.
     */
    protected updateScrollSize(): void {}

    /** Geometry the panel height calculation needs, or `null` when there is nothing to measure against. */
    private resolvePanelSpaceContext(): KbqPanelSpaceContext | null {
        const origin = this.getOverlayOriginElement();

        if (!origin) return null;

        const { top, bottom } = origin.getBoundingClientRect();

        return {
            triggerTop: top,
            triggerBottom: bottom,
            // `clientHeight`, not `innerHeight`: the overlay narrows the viewport the same way, and the two
            // differ by the horizontal scrollbar — enough for a position we think fits to be rejected.
            viewportHeight: this.window.document.documentElement.clientHeight,
            viewportMargin: this.viewportMargin,
            chromeHeight: this.panelChromeHeight
        };
    }

    /** Whether the panel is currently drawn over the trigger, read from the class the overlay applies. */
    private isPanelAnchoredToFirstRow(): boolean {
        return this.overlayDir.overlayRef.overlayElement.classList.contains(KBQ_CONNECTED_OVERLAY_OVERLAP_CLASS);
    }

    /**
     * Sizes the pane to the room on the side it actually opened, when that room is tighter than the
     * stylesheet cap.
     *
     * The cap stays on the pane, never on `.kbq-select__content`. An inline max-height on the list
     * wins over `[panelMaxHeight]` and is what the next pass would read back as `panelMaxHeightCap`,
     * so the list could not grow and the first-row anchor would see a pane that already fits `below`.
     * The list keeps its own token (`256px`, the calendar's `384px`, a consumer's `2000px`) and scrolls
     * inside the shorter pane. A virtual list is skipped: its viewport pins both axes to the token.
     */
    private applyPaneViewportCap(): void {
        const overlayRef = this.overlayDir.overlayRef;

        if (!overlayRef?.hostElement) return;

        const pane = overlayRef.overlayElement;

        // Cleared before the guard. A pass that returns early — closed, not attached yet, a virtual
        // list, the overlap anchor — must not leave the previous cap on the pane.
        pane.style.maxHeight = '';

        // `panelOpen` flips before the portal attaches on a reopen, while the previous `hostElement` is
        // still there. The list view is not created until `hasAttached()`, and reading it throws NG0951.
        if (
            !this.isPanelOpen() ||
            !overlayRef.hasAttached() ||
            this.isListHeightPinnedToCap() ||
            this.isPanelAnchoredToFirstRow()
        ) {
            return;
        }

        if (!this.measurePanelChrome()) return;

        const context = this.resolvePanelSpaceContext();
        const space = context && kbqResolvePanelSideSpace(context);

        if (!space) return;

        const listCap = kbqResolveViewportListCap(this.panelMaxHeightCap, this.roomOnAnchoredSide(space));

        if (listCap === null) return;

        pane.style.maxHeight = `${Math.floor(listCap + this.panelChromeHeight)}px`;
        // Locked, so this only slides an `above` pane up to its new height. Re-picking here would
        // accept `below` for the shorter pane and undo the side chosen at the stylesheet height.
        overlayRef.updatePosition();
    }

    /** Room the list has on the side the overlay settled on. */
    private roomOnAnchoredSide(space: { above: number; below: number }): number {
        const pane = this.overlayDir.overlayRef.overlayElement;

        if (pane.classList.contains(KBQ_CONNECTED_OVERLAY_ABOVE_CLASS)) return space.above;

        if (pane.classList.contains(KBQ_CONNECTED_OVERLAY_BELOW_CLASS)) return space.below;

        return Math.max(space.above, space.below);
    }

    /** Drops the viewport cap so the next measurement sees the stylesheet height. */
    private clearPaneViewportCap(): void {
        // `overlayDir` is the view query's value. It is unset when teardown runs before the query resolves.
        const pane = this.overlayDir?.overlayRef?.overlayElement;

        if (pane) pane.style.maxHeight = '';
    }

    /**
     * Re-resolves the side against the stylesheet height, then caps the pane. The anchor did not
     * move, so the horizontal offset is left as the last pass resolved it.
     */
    private refitPaneToViewport(): void {
        const overlayRef = this.overlayDir?.overlayRef;

        if (!overlayRef?.hostElement || !this.isPanelOpen()) return;

        this.clearPaneViewportCap();
        this.repositionFromNaturalSize();
        this.applyPaneViewportCap();
    }

    /**
     * Recomputes the cap for the side the overlay is already on.
     *
     * The scroll strategy only replays the locked position. Unlocking here would let the shorter pane
     * flip to the other side.
     */
    private recapAnchoredPane(): void {
        const overlayRef = this.overlayDir?.overlayRef;

        if (!overlayRef?.hostElement || !overlayRef.hasAttached() || !this.isPanelOpen()) return;

        this.applyPaneViewportCap();
        this.updateScrollSize();
    }

    /**
     * One unlocked pass. The strategy otherwise replays the side it chose while the previous cap was
     * still on the pane, and a viewport that grew into the first-row anchor would stay on `below`.
     */
    private repositionFromNaturalSize(): void {
        const overlayRef = this.overlayDir.overlayRef;
        const strategy = overlayRef.getConfig().positionStrategy;
        const flexible = strategy instanceof FlexibleConnectedPositionStrategy ? strategy : null;

        flexible?.withLockedPosition(false);

        try {
            overlayRef.updatePosition();
        } finally {
            flexible?.withLockedPosition(this.overlayDir.lockPosition);
        }
    }

    /**
     * Records the part of the panel that is not the option list, the gap the pane pads itself with, and the
     * cap the list is rendered with. Returns `false` when the panel cannot be measured, which is the caller's
     * signal to leave the anchor alone rather than decide against a stale value.
     *
     * Chrome is the sum of the pieces around the list's content box, not `pane.height - content.height`.
     * The pane's own `max-height: 100%` clamps that difference to a negative number once the viewport is
     * shorter than the list, which is the case this cap exists for, and it undercounts a search field or
     * a footer whenever the pane is merely tight.
     */
    private measurePanelChrome(): boolean {
        const overlayRef = this.overlayDir?.overlayRef;

        // Closed, or not attached yet: `panelOpen` flips before the portal attaches, and the list view is
        // already gone once it closes. `optionsContainer` is required, so reading it throws NG0951.
        if (!this.isPanelOpen() || !overlayRef || !overlayRef.hostElement || !overlayRef.hasAttached()) return false;

        const pane = overlayRef.overlayElement;

        // A pane with no height has not been laid out (the server, jsdom). That is not the same as a
        // pane `max-height: 100%` has clipped, which still has a positive border box.
        if (pane.getBoundingClientRect().height <= 0) return false;

        const content = this.optionsContainer()?.nativeElement;
        const panel = content?.parentElement;

        if (!content || !panel) return false;

        const contentStyle = this.window.getComputedStyle(content);
        const paneStyle = this.window.getComputedStyle(pane);
        const panelStyle = this.window.getComputedStyle(panel);
        let siblings = 0;

        for (const child of Array.from(panel.children)) {
            if (child instanceof HTMLElement && child !== content) {
                siblings += this.outerHeight(child);
            }
        }

        // `--kbq-select-panel-size-max-height` caps the list's content box (`box-sizing: initial`),
        // so the list's padding and border count as chrome, as do the pane's gap and the panel's margin.
        const chromeHeight =
            this.verticalPaddingAndBorder(paneStyle) +
            this.verticalPaddingAndBorder(panelStyle) +
            (parseFloat(panelStyle.marginTop) || 0) +
            (parseFloat(panelStyle.marginBottom) || 0) +
            siblings +
            this.verticalPaddingAndBorder(contentStyle) +
            (parseFloat(contentStyle.marginTop) || 0) +
            (parseFloat(contentStyle.marginBottom) || 0);

        if (!Number.isFinite(chromeHeight) || chromeHeight < 0) return false;

        this.panelChromeHeight = chromeHeight;
        // Whichever side the current position pads, the gap is the same one the anchored pane will pad.
        this.panelGapHeight = Math.max(parseFloat(paneStyle.paddingTop) || 0, parseFloat(paneStyle.paddingBottom) || 0);

        const cap = parseFloat(contentStyle.maxHeight);

        // `none`, `''` and a DOM without layout all yield NaN, which leaves the seed in force.
        if (Number.isFinite(cap) && cap > 0) {
            this.panelMaxHeightCap = cap;
        }

        return true;
    }

    /** Border box plus vertical margin: what a sibling occupies in the panel column. */
    private outerHeight(element: HTMLElement): number {
        const style = this.window.getComputedStyle(element);

        return (
            element.getBoundingClientRect().height +
            (parseFloat(style.marginTop) || 0) +
            (parseFloat(style.marginBottom) || 0)
        );
    }

    /** Padding and border on the block axis. `max-height` on the pane is a border box and includes both. */
    private verticalPaddingAndBorder(style: CSSStyleDeclaration): number {
        return (
            (parseFloat(style.paddingTop) || 0) +
            (parseFloat(style.paddingBottom) || 0) +
            (parseFloat(style.borderTopWidth) || 0) +
            (parseFloat(style.borderBottomWidth) || 0)
        );
    }

    protected resolveSearchMinOptionsThreshold(value?: 'auto' | number) {
        return value === 'auto' ? KBQ_SELECT_SEARCH_MIN_OPTIONS_THRESHOLD : value;
    }

    /**
     * Whether the panel shows the search field: without a threshold, from the threshold on, and while a query is
     * typed, so that a query filtering the options below the threshold does not hide its own field.
     *
     * @docs-private
     */
    protected isSearchVisible(
        threshold: number | undefined,
        search: KbqSelectSearch | undefined,
        optionsCount: number
    ): boolean {
        return threshold === undefined || !!search?.value() || optionsCount >= threshold;
    }
}
