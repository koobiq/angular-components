import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import { type BooleanInput, coerceBooleanProperty } from '@angular/cdk/coercion';
import type { Point } from '@angular/cdk/drag-drop';
import { ESCAPE } from '@angular/cdk/keycodes';
import { Overlay, type OverlayConfig, type OverlayRef, type ScrollStrategy } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    Directive,
    effect,
    type ElementRef,
    EventEmitter,
    inject,
    Injectable,
    InjectionToken,
    input,
    type InputSignal,
    type OnChanges,
    type OnDestroy,
    Renderer2,
    type SimpleChanges,
    type TemplateRef,
    type Type,
    untracked,
    viewChild,
    ViewEncapsulation,
    type WritableSignal
} from '@angular/core';
import { outputFromObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, filter, merge } from 'rxjs';
import {
    applyPopupMargins,
    KBQ_PARENT_POPUP,
    KBQ_SIBLING_POPUP,
    kbqAnimationsDisabled,
    type KbqCaretRect,
    KbqComponentColors,
    kbqCreateCaretOrigin,
    type KbqEnumValues,
    kbqGetSelectionRect,
    kbqListenForCaretMoves,
    kbqOptionalNumberAttribute,
    type KbqParentPopup,
    KbqPopUp,
    type KbqPopUpPlacementValues,
    KbqPopUpTrigger,
    type KbqSiblingPopup,
    KbqTestId,
    type KbqTextAnchor,
    PopUpPlacements,
    PopUpTriggers,
    POSITION_TO_CSS_MAP
} from '@koobiq/components/core';
import {
    KBQ_TOOLTIP_DEFAULT_OPTIONS,
    KBQ_TOOLTIP_HIDE_ON_SIBLING_POPUP_DEFAULT,
    type KbqTooltipDefaultOptions
} from './tooltip-config';
import { KBQ_TOOLTIP_SINGLE_INSTANCE_DEFAULT, type KbqExclusiveTooltip, KbqTooltipRegistry } from './tooltip-registry';

/**
 * What the tooltip is vertically anchored to when it is positioned relative to the caret:
 *
 * - `'line'` — the line of text the caret is on.
 * - `'field'` — the whole field, so the tooltip never covers it; horizontally it still follows the caret.
 * - `'auto'` — `'field'` for a single-line `<input>`, `'line'` for everything else.
 */
export type KbqCaretVerticalAnchor = 'auto' | 'line' | 'field';

export enum TooltipModifier {
    Default = 'default',
    Warning = 'warning',
    Extended = 'extended'
}

/**
 * @deprecated Replaced by {@link KbqTooltipDelayTracker}, which owns the shared timestamp behind a service
 * instead of a mutable `useValue` object. The tooltip no longer reads this token; providing it has no effect. Will be
 * removed in 22.0.0.
 */
export const KBQ_TOOLTIP_OPEN_TIME = new InjectionToken<{ value: number }>('kbq-tooltip-open-time');

/**
 * @deprecated Replaced by {@link KbqTooltipDelayTracker}. Providing it has no effect. Will be removed in 22.0.0.
 *
 * @docs-private
 */
export const KBQ_TOOLTIP_OPEN_TIME_PROVIDER = {
    provide: KBQ_TOOLTIP_OPEN_TIME,
    useValue: { value: 0 }
};

/** Default length of the window during which a following tooltip is shown without its enter delay. */
export const MIN_TIME_FOR_DELAY = 2000;

/**
 * Length in milliseconds of the window during which a tooltip shown right after another one appears
 * instantly. Defaults to {@link MIN_TIME_FOR_DELAY}.
 */
export const KBQ_TOOLTIP_INSTANT_SHOW_WINDOW = new InjectionToken<number>('kbq-tooltip-instant-show-window', {
    providedIn: 'root',
    factory: () => MIN_TIME_FOR_DELAY
});

/**
 * Remembers when a tooltip was last shown, so that moving between neighbouring triggers does not replay the
 * enter delay for every one of them: the first tooltip waits `kbqEnterDelay`, the ones following it within
 * {@link KBQ_TOOLTIP_INSTANT_SHOW_WINDOW} appear instantly.
 *
 * Application-wide by design — the behavior is part of the component's documented delay rules.
 */
@Injectable({ providedIn: 'root' })
export class KbqTooltipDelayTracker {
    private readonly instantShowWindow = inject(KBQ_TOOLTIP_INSTANT_SHOW_WINDOW);

    /** Timestamp of the last shown tooltip, or `null` while no tooltip has been shown recently. */
    private lastShownAt: number | null = null;

    /** Whether the tooltip that is about to be shown should skip its enter delay. */
    shouldSkipEnterDelay(): boolean {
        return this.lastShownAt !== null && Date.now() - this.lastShownAt < this.instantShowWindow;
    }

    /** Records that a tooltip has just been shown. */
    markShown(): void {
        this.lastShownAt = Date.now();
    }

    /** Forgets the last shown tooltip, so the next one appears with its full enter delay. */
    reset(): void {
        this.lastShownAt = null;
    }
}

/** Source of the unique ids that link a tooltip to the `aria-describedby` of its trigger. */
let nextTooltipUniqueId = 0;

@Component({
    selector: 'kbq-tooltip-component',
    imports: [
        NgTemplateOutlet,
        KbqTestId
    ],
    templateUrl: './tooltip.component.html',
    styleUrls: ['./tooltip.scss', './tooltip-tokens.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class KbqTooltipComponent extends KbqPopUp implements AfterViewInit {
    private readonly delayTracker = inject(KbqTooltipDelayTracker);

    private readonly tooltipElement = viewChild<ElementRef<HTMLElement>>('tooltip');

    /** @docs-private */
    protected override readonly animationsDisabled = kbqAnimationsDisabled({ includeReducedMotion: false });
    override prefix = 'kbq-tooltip';

    // Safe arrow inset from tooltip.scss: ($arrow-footprint + $trigger-margin) / 2 with the default arrow token.
    protected override arrowCenterInset = 19;

    /**
     * Id rendered on the tooltip element; the trigger points its `aria-describedby` at it.
     *
     * Public only because the trigger is a separate class and overwrites it with its own id — nothing outside
     * the pair should read or write it, or the accessibility link between them breaks.
     *
     * @docs-private
     */
    id: string = `kbq-tooltip-${nextTooltipUniqueId++}`;

    /** The tooltip panel, which the base pop-up measures and decorates instead of the host. */
    override get elementRef(): ElementRef<HTMLElement> {
        return this.tooltipElement()!;
    }

    ngAfterViewInit() {
        this.visibleChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((state) => {
            if (state && this.arrowCentered) {
                this.detectChanges();
                this.updateArrowPosition();
            }
        });
    }

    /** Recalculates from the settled geometry: the entrance starts from `scale(0)`, an empty measurement box. */
    protected override afterShowAnimation(): void {
        if (this.arrowCentered) {
            this.updateArrowPosition();
        }
    }

    override show(delay: number) {
        if (!this.content) {
            return;
        }

        super.show(this.delayTracker.shouldSkipEnterDelay() ? 0 : delay);

        this.applyOffset();

        this.delayTracker.markShown();
    }

    /**
     * Applies `offset` as the gap between the tooltip and its trigger. Called both on show and whenever the
     * trigger pushes new data, so that changing `kbqTooltipOffset` on an open tooltip actually moves it.
     *
     * Public only because the trigger calls it from the outside; it is not part of the supported surface.
     *
     * @docs-private
     */
    applyOffset(): void {
        // An empty value removes a gap applied earlier, handing it back to the stylesheet.
        const margin = this.offset == null ? '' : `${this.offset}px`;

        applyPopupMargins(this.renderer, this.elementRef.nativeElement, this.prefix, margin);
    }

    override updateClassMap(
        placement: string,
        customClass: string,
        { modifier }: { modifier: KbqEnumValues<TooltipModifier> }
    ) {
        const classMap = {
            [`${this.prefix}_${modifier}`]: true
        };

        super.updateClassMap(placement, customClass, classMap);
    }
}

/**
 * Triggers that make a tooltip part of the "only one tooltip is visible at a time" group.
 *
 * Values that match none of them (`manual`, `none`, …) bind no listeners at all — that is how the
 * imperatively driven validation tooltips are configured, and they are expected to stay pinned while
 * the user keeps interacting elsewhere.
 */
const INTERACTIVE_TRIGGERS = [
    PopUpTriggers.Hover,
    PopUpTriggers.Focus,
    PopUpTriggers.Click,
    PopUpTriggers.Keydown
];

/**
 * DOM events that mean the user has left the trigger, releasing a tooltip muted by a pop-up on the same
 * element. Both are bound by `KbqPopUpTrigger.initListeners` whenever the matching show trigger is bound.
 */
const RELEASE_TRIGGERS = ['mouseleave', 'blur'];

/**
 * Focus origins a focus-triggered tooltip opens for. Everything but `keyboard` is excluded on purpose: a
 * pointer user gets the tooltip from the hover trigger, and showing it again on the focus a click leaves
 * behind makes it linger after the pointer has moved on. `program` cannot be admitted either, because CDK
 * reports it whenever it fails to attribute a focus — including the focus that follows a click outside its
 * detection window — so admitting it would re-open exactly the case above. Focus the application moves on
 * purpose still opens the tooltip: the repo convention is `focusVia(element, 'keyboard')`, which reports
 * `keyboard`.
 */
const FOCUS_ORIGINS_THAT_SHOW: FocusOrigin[] = ['keyboard'];

/** Base panel class of the tooltip overlay. */
const TOOLTIP_PANEL_CLASS = 'kbq-tooltip-panel';

/** Normalizes a `panelClass` value into the array the overlay configuration keeps. */
function coercePanelClasses(panelClass: string | string[] | undefined): string[] {
    if (!panelClass) return [];

    return Array.isArray(panelClass) ? panelClass : [panelClass];
}

/** Default `kbqEnterDelay`, in milliseconds. @docs-private */
export const KBQ_TOOLTIP_DEFAULT_ENTER_DELAY = 400;

/** Panel class that makes the tooltip pane transparent to pointer events. */
const IGNORE_POINTER_EVENTS_PANEL_CLASS = 'cdk-overlay-pane_ignore-pointer-events';

/** Elements a caret can be located in, and therefore anchored to. */
const EDITABLE_SELECTOR = 'input, textarea, [contenteditable=""], [contenteditable="true"]';

export const KBQ_TOOLTIP_SCROLL_STRATEGY = new InjectionToken<() => ScrollStrategy>('kbq-tooltip-scroll-strategy', {
    providedIn: 'root',
    factory: () => kbqTooltipScrollStrategyFactory(inject(Overlay))
});

/** @docs-private */
export function kbqTooltipScrollStrategyFactory(overlay: Overlay): () => ScrollStrategy {
    return () => overlay.scrollStrategies.close();
}

/**
 * Redundant to the root factory of the token; kept so an app can restore the default under its own override (#DS-2196).
 *
 * @docs-private
 */
export const KBQ_TOOLTIP_SCROLL_STRATEGY_FACTORY_PROVIDER = {
    provide: KBQ_TOOLTIP_SCROLL_STRATEGY,
    deps: [Overlay],
    useFactory: kbqTooltipScrollStrategyFactory
};

/**
 * Trigger directive that shows a `KbqTooltipComponent` for its host element. Extends `KbqPopUpTrigger` with
 * tooltip-specific inputs (content, placement, color, arrow, enter/leave delays, modifier and header) and
 * behavior such as opening on keyboard focus only and positioning relative to the mouse cursor.
 */
@Directive({
    selector: '[kbqTooltip]',
    host: {
        '[class.kbq-tooltip_open]': 'isOpen',

        '(keydown)': 'keydownHandler($event)',
        '(touchend)': 'touchendHandler()',
        '(mouseleave)': 'trackPointerLeave($event)'
    },
    exportAs: 'kbqTooltip'
})
export class KbqTooltipTrigger
    extends KbqPopUpTrigger<KbqTooltipComponent>
    implements AfterViewInit, OnChanges, OnDestroy, KbqExclusiveTooltip
{
    /** Registry holding the single tooltip that is currently visible. */
    private readonly tooltipRegistry = inject(KbqTooltipRegistry);
    private readonly injectedScrollStrategy: () => ScrollStrategy = inject(KBQ_TOOLTIP_SCROLL_STRATEGY);

    /**
     * Default options inherited from the token's scope: the initial `offset` and the overlay `panelClass`,
     * and the value a `kbqTooltipOffset` binding changed to `undefined` restores.
     */
    private readonly defaultOptions: KbqTooltipDefaultOptions = inject(KBQ_TOOLTIP_DEFAULT_OPTIONS);

    /** Default for `hideOnSiblingPopup`, also restored when the input is bound to `undefined` or `null`. */
    private readonly defaultHideOnSiblingPopup: boolean = inject(KBQ_TOOLTIP_HIDE_ON_SIBLING_POPUP_DEFAULT);

    /** @docs-private */
    protected parentPopup = inject<KbqParentPopup>(KBQ_PARENT_POPUP, { optional: true });

    /**
     * Pop-ups anchored to the very same element — a popover, a dropdown, a select and so on. Resolved with
     * `self` so a pop-up further up the tree (which the tooltip merely lives inside) is not picked up; that
     * case is covered by `parentPopup`.
     */
    private readonly siblingPopups: readonly KbqSiblingPopup[] =
        inject(KBQ_SIBLING_POPUP, { self: true, optional: true }) || [];

    /** @docs-private */
    protected focusMonitor: FocusMonitor = inject(FocusMonitor);

    /** @docs-private */
    protected renderer: Renderer2 = inject(Renderer2);

    /**
     * Per-instance override for the scroll strategy, taking precedence over `KBQ_TOOLTIP_SCROLL_STRATEGY`
     * when set. An input rather than a DI override so it applies to this tooltip instance only, without
     * leaking into other `kbqTooltip`s nested inside the same host (DI overrides are visible to every
     * descendant in the element-injector tree, not just the element they're declared on).
     *
     * @docs-private
     */
    readonly scrollStrategyOverride = input<(() => ScrollStrategy) | undefined>(undefined, {
        alias: 'kbqTooltipScrollStrategy'
    });

    /**
     * Input for controlling the disabled state of a component.
     *
     * The input expects a component containing `disabledSignal` property, which is
     * a writable signal emitting boolean values.
     */
    readonly forDisabledComponent = input<Record<'disabledSignal', WritableSignal<boolean>>>();

    /**
     * Determines whether pointer events should be ignored on tooltips.
     *
     * When set to `true`, the tooltip pane does not receive pointer events, so clicks and hovers pass through
     * to whatever is underneath it. Defaults to `false`, which keeps the tooltip hoverable: a user who needs
     * more time to read it — or who reads at high magnification, where the pointer often ends up over the
     * tooltip itself — can move the pointer onto it without it disappearing (WCAG 1.4.13 "Content on Hover").
     *
     * Set it to `true` for tooltips that float over other click targets, such as the overflow hints of a
     * scrolling option list.
     */
    readonly ignoreTooltipPointerEvents = input<boolean>(false);

    /**
     * Whether the tooltip stays hidden while a pop-up anchored to the same element (such as a popover or dropdown)
     * is open.
     *
     * Tooltips without an interactive `kbqTrigger` (`manual`, `none`, …) never mute regardless of this input —
     * they are shown imperatively and are expected to stay pinned. Setting this to `false` only disables sibling
     * suppression; normal close triggers such as `mouseleave` and `blur` still apply.
     *
     * The default can be changed application-wide with {@link KBQ_TOOLTIP_HIDE_ON_SIBLING_POPUP_DEFAULT}. Defaults
     * to `true`.
     */
    readonly hideOnSiblingPopup = input<boolean, boolean | string | null | undefined>(this.defaultHideOnSiblingPopup, {
        alias: 'kbqTooltipHideOnSiblingPopup',
        // `booleanAttribute` would read a bound `undefined` or `null` as `false`, silently opting out of
        // sibling suppression instead of inheriting `KBQ_TOOLTIP_HIDE_ON_SIBLING_POPUP_DEFAULT`.
        transform: (value) => (value == null ? this.defaultHideOnSiblingPopup : booleanAttribute(value))
    });

    /**
     * Whether the tooltip takes part in the "only one tooltip is visible at a time" group: showing it
     * hides the previously visible tooltip, and it is hidden when another tooltip is shown.
     *
     * Defaults to `true`; the default can be changed application-wide with the
     * `KBQ_TOOLTIP_SINGLE_INSTANCE_DEFAULT` token.
     *
     * Tooltips without an interactive `kbqTrigger` (`manual`, `none`, …) never take part in the group,
     * regardless of this input — they are shown imperatively and are expected to stay pinned.
     */
    readonly singleInstance = input<boolean, unknown>(inject(KBQ_TOOLTIP_SINGLE_INSTANCE_DEFAULT), {
        alias: 'kbqTooltipSingleInstance',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly triggerInput = input<string | undefined>(undefined, { alias: 'kbqTrigger' });

    /** @docs-private */
    readonly hideWithTimeoutInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'hideWithTimeout',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly enterDelayInput = input<number | undefined>(undefined, { alias: 'kbqEnterDelay' });

    /** @docs-private */
    readonly leaveDelayInput = input<number | undefined>(undefined, { alias: 'kbqLeaveDelay' });

    /** @docs-private */
    readonly relativeToPointerInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqRelativeToPointer',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly relativeToCaretInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqRelativeToCaret',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly relativeToCaretVerticalInput = input<KbqCaretVerticalAnchor | undefined>(undefined, {
        alias: 'kbqRelativeToCaretVertical'
    });

    /** @docs-private */
    readonly contentInput: InputSignal<KbqTooltipTrigger['content'] | undefined> = input<
        KbqTooltipTrigger['content'] | undefined
    >(undefined, {
        alias: 'kbqTooltip'
    });

    /** @docs-private */
    readonly headerInput: InputSignal<KbqTooltipTrigger['header'] | undefined> = input<
        KbqTooltipTrigger['header'] | undefined
    >(undefined, {
        alias: 'kbqTooltipHeader'
    });

    /** @docs-private */
    readonly modifierInput = input<KbqEnumValues<TooltipModifier> | undefined>(undefined, {
        alias: 'kbqTooltipModifier'
    });

    /** @docs-private */
    readonly contextInput = input<NonNullable<unknown> | null | undefined>(undefined, { alias: 'kbqTooltipContext' });

    /** @docs-private */
    readonly customClassInput = input<string | undefined>(undefined, { alias: 'kbqTooltipClass' });

    /** @docs-private */
    readonly colorInput = input<KbqComponentColors | string | undefined>(undefined, { alias: 'kbqTooltipColor' });

    /** @docs-private */
    readonly arrowInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqTooltipArrow',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly arrowCenteredInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqTooltipArrowCentered',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly offsetInput = input<number | undefined, number | string | null | undefined>(undefined, {
        alias: 'kbqTooltipOffset',
        transform: kbqOptionalNumberAttribute
    });

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'kbqTooltipDisabled',
        // `booleanAttribute` would read a bound `undefined` as `false`, an explicit request for the tooltip.
        transform: (value: boolean | string | null | undefined) =>
            value === undefined ? undefined : booleanAttribute(value)
    });

    /** @docs-private */
    readonly tooltipPlacementPriorityInput = input<string | string[] | null | undefined>(undefined, {
        alias: 'kbqPlacementPriority'
    });

    /** @docs-private */
    readonly tooltipPlacementInput = input<KbqPopUpPlacementValues | undefined>(undefined, { alias: 'kbqPlacement' });

    /** @docs-private */
    readonly tooltipVisibleInput = input<boolean | undefined>(undefined, { alias: 'kbqVisible' });

    /** Output (`kbqPlacementChange`) that emits the new placement whenever the tooltip repositions. */
    readonly placementChange = new EventEmitter<KbqPopUpPlacementValues>();

    /** @docs-private */
    readonly placementChangeOutput = outputFromObservable(this.placementChange, { alias: 'kbqPlacementChange' });

    /** Output (`kbqVisibleChange`) that emits when the tooltip's visibility changes. */
    readonly visibleChange = new EventEmitter<boolean>();

    /** @docs-private */
    readonly visibleChangeOutput = outputFromObservable(this.visibleChange, { alias: 'kbqVisibleChange' });

    /** Id of the tooltip element this trigger points its `aria-describedby` at while the tooltip is open. */
    private readonly tooltipId = `kbq-tooltip-${nextTooltipUniqueId++}`;

    // Kept apart so the consumer's binding and the state the trigger derives cannot overwrite each other,
    // whichever order they are written in; `foldDisabled()` combines them.
    private explicitlyDisabled: boolean | undefined;
    private derivedDisabled: boolean | undefined;

    /** Backing field for `context`. */
    private _context: unknown = null;

    /** Backing field for `color`; defaults to `KbqComponentColors.Contrast`. */
    private _color: KbqComponentColors | string = KbqComponentColors.Contrast;

    /**
     * Whether the tooltip is muted because a pop-up on the same element has taken over the anchor.
     *
     * Set when that pop-up opens and released only once the pointer or the focus genuinely leaves the host,
     * never on the pop-up closing. Both matter: a pop-up restores focus to its trigger when it closes (see
     * `KbqPopoverComponent.onEscape`), and removing its backdrop replays `mouseenter` on the trigger without
     * the pointer having moved — either would otherwise pop the tooltip up out of nowhere. A pointer that left
     * the host while the pop-up was open (see `pointerLeftWhileMuted`) releases it by coming back once the
     * pop-up is closed.
     */
    private mutedBySiblingPopup = false;

    /**
     * Whether the pointer left the host while muted. A backdrop inserted under the resting pointer fires
     * `mouseleave` as well, but with the pointer still within the host — that one does not count.
     */
    private pointerLeftWhileMuted = false;

    /** Teardown of the document-level `Escape` listener, or `null` while the overlay is detached. */
    private unbindEscapeListener: (() => void) | null = null;

    /** Element whose `aria-describedby` points at this tooltip, or `null` while nothing is described. */
    private describedElement: HTMLElement | null = null;

    /** Teardown of the listeners following the caret, or `null` while the tooltip is not tracking one. */
    private stopCaretListeners: (() => void) | null = null;

    /**
     * Changes hiding behavior. By default, tooltip is hidden on mouseleave from trigger.
     * Setting hideWithTimeout to true will delay tooltip hiding and will not hide when the mouse moves from trigger
     * to tooltip.
     */
    override hideWithTimeout: boolean = false;

    /**
     * Positions the tooltip relative to the mouse cursor. Only available for top and bottom kbqPlacement.
     * Does not work with kbqPlacementPriority.
     */
    relativeToPointer: boolean = false;

    /**
     * Positions the tooltip relative to the text caret of the field it is attached to, following it while the
     * user types, moves the caret and scrolls the field. Anchors to the selection whenever there is one.
     *
     * Every placement is available, unlike with `kbqRelativeToPointer`: the caret is anchored as a rectangle,
     * so the usual fallback placements keep the tooltip on screen. Wins when both inputs are enabled.
     *
     * The field is the host element itself when it is editable, otherwise the first editable it wraps.
     */
    relativeToCaret: boolean = false;

    /** What the tooltip is vertically anchored to while `kbqRelativeToCaret` is enabled. */
    relativeToCaretVertical: KbqCaretVerticalAnchor = 'auto';

    /**
     * Whether the state this trigger derives means *there is nothing to show*, so an explicit
     * `kbqTooltipDisabled="false"` cannot override it, as for a hint that repeats text the host never clipped.
     * Otherwise the explicit value wins in both directions, so `false` on a wrapped control that is not disabled
     * still asks for a tooltip.
     *
     * @docs-private
     */
    protected readonly derivedDisabledWins: boolean = false;

    /** Input (`kbqEnterDelay`) — delay in milliseconds before the tooltip is shown. Defaults to `400`. */
    override enterDelay = KBQ_TOOLTIP_DEFAULT_ENTER_DELAY;

    /** Input (`kbqLeaveDelay`) — delay in milliseconds before the tooltip is hidden. Defaults to `0`. */
    override leaveDelay = 0;

    /** Backing field for `trigger`; defaults to hover + focus. */
    protected _trigger = `${PopUpTriggers.Hover}, ${PopUpTriggers.Focus}`;

    /** Input (`kbqTooltipArrow`) — whether to render the tooltip's arrow/pointer. Defaults to `false`. */
    arrow: boolean = false;

    /**
     * Input (`kbqTooltipArrowCentered`) — centers the arrow on the trigger while preserving the panel placement.
     * Requires a visible arrow. Defaults to `false`.
     */
    override arrowCentered = false;

    /**
     * Input (`kbqTooltipOffset`) — distance in pixels between the tooltip and its trigger. `null` keeps
     * the gap of the stylesheet. Defaults to the `offset` of {@link KBQ_TOOLTIP_DEFAULT_OPTIONS}, when a
     * provider in scope set one. Inside a provider scope such as the navbar's, `null`/`undefined` restores
     * that inherited default.
     */
    offset: number | null = this.defaultOptions.offset ?? null;

    /** @docs-private */
    protected originSelector = '.kbq-tooltip';

    /** @docs-private */
    protected overlayConfig: OverlayConfig = {
        panelClass: [TOOLTIP_PANEL_CLASS, ...coercePanelClasses(this.defaultOptions.panelClass)]
    };

    /**
     * Visual variant of the tooltip. Accepts `'default'` | `'warning'` | `'extended'`.
     * Replaces the removed `KbqWarningTooltipTrigger` and `KbqExtendedTooltipTrigger`
     * subclasses — to render a warning tooltip use `kbqTooltipModifier="warning"`,
     * and `kbqTooltipModifier="extended"` for the extended variant (combine with `kbqTooltipHeader`).
     */
    modifier: KbqEnumValues<TooltipModifier> = TooltipModifier.Default;

    /**
     * Header text or template, rendered above the tooltip content. Only meaningful with
     * `kbqTooltipModifier="extended"`. Replaces the removed `KbqExtendedTooltipTrigger.header`. Defaults to `''`.
     */
    header: string | TemplateRef<unknown> = '';

    /**
     * Origin of the last focus event on the host, cached from the `FocusMonitor` stream so the focus trigger
     * can tell a keyboard focus from the one a click leaves behind.
     */
    protected lastFocusOrigin: FocusOrigin = null;

    /**
     * Origin that stays on the caret of the field while `kbqRelativeToCaret` is enabled, and on the host element
     * otherwise — so switching the input off while the tooltip is open does not leave it on the caret.
     */
    private readonly caretOrigin = kbqCreateCaretOrigin(() => this.measureCaretAnchor());
    private sidePlacementDefault = false;
    private resolvedSide?: string;

    /** @docs-private */
    protected get scrollStrategy(): () => ScrollStrategy {
        return this.scrollStrategyOverride() ?? this.injectedScrollStrategy;
    }

    /** Input (`kbqVisible`) that programmatically shows or hides the tooltip; reflects the current `visible` state. */
    get tooltipVisible(): boolean {
        return this.visible;
    }

    set tooltipVisible(value: boolean) {
        super.updateVisible(value);
    }

    /** Input (`kbqPlacement`) that sets the tooltip placement relative to its trigger; reflects the current `placement`. */
    get tooltipPlacement(): KbqPopUpPlacementValues {
        return this.placement;
    }

    set tooltipPlacement(value: KbqPopUpPlacementValues) {
        this.preferSidePositions = false;
        this.resolvedSide = undefined;
        super.updatePlacement(value);
    }

    /** Input (`kbqPlacementPriority`) that sets the ordered fallback placements; reflects the current `placementPriority`. */
    get tooltipPlacementPriority() {
        return this.placementPriority;
    }

    set tooltipPlacementPriority(value) {
        super.updatePlacementPriority(value);
    }

    /** Input (`kbqTooltip`) with the tooltip content — a string or a template. Updating it refreshes an open tooltip. */
    get content(): string | TemplateRef<unknown> {
        return this._content;
    }

    set content(content: string | TemplateRef<unknown>) {
        this._content = content;

        this.updateData();
    }

    /**
     * Input (`kbqTooltipDisabled`) controlling whether the tooltip is disabled; setting it to `true` hides it.
     * `undefined` leaves the decision to the trigger, like an unset input.
     *
     * Reads back the *effective* state, which for triggers that derive one of their own (see
     * `derivedDisabledWins`) is not necessarily the value that was written.
     */
    get disabled(): boolean {
        return this._disabled;
    }

    set disabled(value: BooleanInput) {
        this.explicitlyDisabled = value === undefined ? undefined : coerceBooleanProperty(value);

        this.applyDisabled();
    }

    /** Input (`kbqTrigger`) with the comma-separated trigger events. An empty value resets to hover + focus and rebinds listeners. */
    get trigger(): string {
        return this._trigger;
    }

    set trigger(value: string) {
        if (value) {
            this._trigger = value;
        } else {
            this._trigger = `${PopUpTriggers.Hover}, ${PopUpTriggers.Focus}`;
        }

        this.initListeners();
    }

    /** Input (`kbqTooltipClass`) with an extra CSS class applied to the tooltip; updating it refreshes the class map. */
    get customClass(): string {
        return this._customClass || '';
    }

    set customClass(value: string) {
        if (value) {
            this._customClass = value;

            this.updateClassMap();
        } else {
            this._customClass = '';
        }
    }

    /** Input (`kbqTooltipContext`) with the context object passed to a template tooltip; updating it refreshes the open tooltip. */
    get context(): unknown {
        return this._context;
    }

    set context(ctx: unknown) {
        this._context = ctx;
        this.updateData();
    }

    /** Input (`kbqTooltipColor`) with the tooltip color theme. Defaults to `KbqComponentColors.Contrast`. */
    get color(): KbqComponentColors | string {
        return this._color;
    }

    set color(value: KbqComponentColors | string) {
        this._color = value || KbqComponentColors.Contrast;
    }

    /** CSS class the current `color` maps to. */
    protected get colorClass(): string {
        return `kbq-${this._color}`;
    }

    /** Whether the configured trigger list includes the `click` trigger. */
    private get hasClickInTrigger(): boolean {
        return this.trigger.includes(PopUpTriggers.Click);
    }

    /**
     * Whether this tooltip takes part in the "only one tooltip is visible at a time" group.
     *
     * Read through the `trigger` getter on purpose: `KbqTitleDirective` always reports `hover`, so title
     * tooltips participate, while `kbqValidationTooltip` consumers (datepicker, timepicker, inline-edit)
     * assign `trigger = 'manual'` and therefore stay out of the group.
     */
    private get participatesInSingleInstance(): boolean {
        return this.singleInstance() && this.hasInteractiveTrigger;
    }

    /**
     * Whether `kbqTrigger` contains at least one user-driven event, i.e. the tooltip is not driven purely
     * imperatively. `manual`/`none` tooltips (the validation hints of datepicker, timepicker and inline-edit)
     * bind no listeners and are expected to stay pinned while the user keeps interacting elsewhere.
     */
    private get hasInteractiveTrigger(): boolean {
        return INTERACTIVE_TRIGGERS.some((name) => this.trigger.includes(name));
    }

    /**
     * Whether this tooltip mutes itself while a pop-up on the same element is open.
     *
     * Untracked: a consumer `effect()` that shows or hides the tooltip must not re-run when the input changes.
     * Tooltips without an interactive `kbqTrigger` (`manual`, `none`, …) are driven imperatively and stay pinned.
     */
    private get shouldHideOnSiblingPopup(): boolean {
        return untracked(() => this.hideOnSiblingPopup()) && this.hasInteractiveTrigger;
    }

    /**
     * Whether a pop-up on the same element is attached. Untracked: the siblings keep it in signals, and a consumer
     * `effect()` that shows or hides the tooltip must not run again whenever one of them opens or closes.
     */
    private get siblingPopupAttached(): boolean {
        return untracked(() => this.siblingPopups.some(({ isAttached }) => isAttached));
    }

    /**
     * Whether the tooltip only repeats the text the host already shows — which is what `kbq-title` does.
     * Describing those would make assistive technology read the same label twice.
     */
    private get describesHostText(): boolean {
        return typeof this.content === 'string' && this.content.trim() === this.getNativeElement().textContent?.trim();
    }

    /**
     * Whether the overlay pane lets pointer events through.
     *
     * A tooltip without an interactive trigger opts out regardless of the input: hovering its pane
     * neither keeps it open nor closes it, so the hoverability the default protects does not exist here,
     * and a pointer-capturing pane only blocks what it floats over. The validation hints of datepicker,
     * timepicker and inline-edit sit above their own field for `validationTooltipHideDelay` (3s).
     */
    private get shouldIgnorePointerEvents(): boolean {
        return this.ignoreTooltipPointerEvents() || !this.hasInteractiveTrigger;
    }

    /**
     * Sets up an effect that mirrors a `forDisabledComponent`'s disabled signal: when that component is disabled it
     * makes the host focusable (so the tooltip can still be triggered) and enables the tooltip, otherwise disables it.
     *
     * Also joins the "only one tooltip is visible at a time" group, mutes the tooltip while a pop-up on the
     * same element is open, tracks the focus origin and keeps the trigger's `aria-describedby` in sync with the
     * open tooltip. All of this wiring lives here rather than in `ngAfterViewInit`/`ngOnDestroy` because a
     * subclass that overrides those hooks may skip `super`, as `KbqTitleDirective` skips
     * `super.ngAfterViewInit()`; the `destroyRef` teardown runs even when a subclass skips `super.ngOnDestroy()`.
     */
    constructor() {
        super();

        if (this.siblingPopups.length) {
            merge(...this.siblingPopups.map(({ openedChange }) => openedChange))
                .pipe(
                    filter(Boolean),
                    // A tooltip shown imperatively (`manual`/`none`) is not competing for the anchor with the
                    // user — it is pinned on purpose, like the validation hints of datepicker and timepicker.
                    filter(() => this.shouldHideOnSiblingPopup),
                    takeUntilDestroyed()
                )
                .subscribe(() => this.muteBySiblingPopup());

            effect(() => {
                if (this.hideOnSiblingPopup()) {
                    untracked(() => {
                        if (this.hasInteractiveTrigger && this.siblingPopupAttached) {
                            // If the pointer is already off the trigger when suppression turns on, no `mouseleave`
                            // will follow to record it, so mark it left up front to avoid swallowing the next hover.
                            this.muteBySiblingPopup(!this.hovered());
                        }
                    });
                }
            });
        }

        // CDK dispatches the focus origin from a capture-phase listener on the document, so it is already
        // recorded by the time the trigger's own `focus` listener runs.
        this.focusMonitor
            .monitor(this.elementRef.nativeElement)
            .pipe(takeUntilDestroyed())
            .subscribe((origin) => (this.lastFocusOrigin = origin));

        this.visibleChange.pipe(takeUntilDestroyed()).subscribe((visible) => {
            if (visible) {
                this.describeTrigger();

                if (this.participatesInSingleInstance) {
                    this.tooltipRegistry.setVisible(this);
                }
            } else {
                this.undescribeTrigger();
                this.tooltipRegistry.clearVisible(this);
            }
        });

        this.destroyRef.onDestroy(() => {
            this.undescribeTrigger();
            this.stopListeningForEscape();
            this.tooltipRegistry.clearVisible(this);
        });

        effect(() => {
            const forDisabledComponent = this.forDisabledComponent();

            if (!forDisabledComponent) return;

            const disabled = forDisabledComponent.disabledSignal();
            const nativeElement = this.getNativeElement();

            if (disabled) {
                // The wrapped control drops out of the tab order once it is disabled, so the wrapper takes its
                // place — otherwise the explanation for why the control is unavailable is keyboard-unreachable.
                this.renderer.setAttribute(nativeElement, 'tabindex', '0');
                this.renderer.setAttribute(nativeElement, 'role', 'group');
                this.renderer.addClass(nativeElement, 'kbq-tooltip-trigger_for-disabled');
            } else {
                this.renderer.setAttribute(nativeElement, 'tabindex', '-1');
                this.renderer.removeAttribute(nativeElement, 'role');
                this.renderer.removeClass(nativeElement, 'kbq-tooltip-trigger_for-disabled');
            }

            // Derived, not assigned: an explicit `kbqTooltipDisabled` binding still wins, whichever of the
            // two runs first.
            this.setDerivedDisabled(!disabled);
        });

        effect(() => this.syncPointerEvents());
    }

    /**
     * Hands each bound input to its member, and pushes a later change of `modifier`, `header`, `arrow`,
     * `arrowCentered` or `offset` — plain fields — into an open tooltip, which would otherwise show stale data
     * until the next show/hide cycle.
     */
    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member, a bound `undefined` restoring the
        // member's default; unbound, it leaves what code wrote.
        if (changes['triggerInput']) {
            this.trigger = this.triggerInput() ?? '';
        }

        if (changes['hideWithTimeoutInput']) {
            const hideWithTimeout = this.hideWithTimeoutInput();

            if (hideWithTimeout !== undefined) this.hideWithTimeout = hideWithTimeout;
        }

        if (changes['enterDelayInput']) {
            this.enterDelay = this.enterDelayInput() ?? KBQ_TOOLTIP_DEFAULT_ENTER_DELAY;
        }

        if (changes['leaveDelayInput']) {
            this.leaveDelay = this.leaveDelayInput() ?? 0;
        }

        if (changes['relativeToPointerInput']) {
            const relativeToPointer = this.relativeToPointerInput();

            if (relativeToPointer !== undefined) this.relativeToPointer = relativeToPointer;
        }

        if (changes['relativeToCaretInput']) {
            const relativeToCaret = this.relativeToCaretInput();

            if (relativeToCaret !== undefined) this.relativeToCaret = relativeToCaret;
        }

        if (changes['relativeToCaretVerticalInput']) {
            this.relativeToCaretVertical = this.relativeToCaretVerticalInput() ?? 'auto';
        }

        if (changes['contentInput']) {
            this.content = this.contentInput() ?? '';
        }

        if (changes['headerInput']) {
            this.header = this.headerInput() ?? '';
        }

        if (changes['modifierInput']) {
            this.modifier = this.modifierInput() ?? TooltipModifier.Default;
        }

        if (changes['contextInput']) {
            this.context = this.contextInput();
        }

        if (changes['customClassInput']) {
            this.customClass = this.customClassInput() ?? '';
        }

        if (changes['colorInput']) {
            this.color = this.colorInput() ?? KbqComponentColors.Contrast;
        }

        if (changes['arrowInput']) {
            const arrow = this.arrowInput();

            if (arrow !== undefined) this.arrow = arrow;
        }

        if (changes['arrowCenteredInput']) {
            this.arrowCentered = this.arrowCenteredInput() ?? false;
        }

        if (changes['offsetInput']) {
            this.offset = this.offsetInput() ?? this.defaultOptions.offset ?? null;
        }

        if (changes['disabledInput']) {
            // A bound `undefined` hands the decision back to the state the trigger derives.
            this.disabled = this.disabledInput();
        }

        if (changes['tooltipPlacementPriorityInput']) {
            this.tooltipPlacementPriority = this.tooltipPlacementPriorityInput() ?? null;
        }

        if (changes['tooltipPlacementInput']) {
            const placement = this.tooltipPlacementInput();

            if (placement == null && this.sidePlacementDefault) {
                this.preferSidePositions = true;
                this.resolvedSide = undefined;
                super.updatePlacement(PopUpPlacements.Right);
            } else {
                this.tooltipPlacement = placement ?? PopUpPlacements.Top;
            }
        }

        if (changes['tooltipVisibleInput']) {
            this.tooltipVisible = this.tooltipVisibleInput() ?? false;
        }

        if (!this.instance) return;

        if (changes['modifierInput'] && !changes['modifierInput'].firstChange) {
            this.updateClassMap();
        }

        if (
            (changes['headerInput'] && !changes['headerInput'].firstChange) ||
            (changes['arrowInput'] && !changes['arrowInput'].firstChange) ||
            (changes['arrowCenteredInput'] && !changes['arrowCenteredInput'].firstChange) ||
            (changes['offsetInput'] && !changes['offsetInput'].firstChange)
        ) {
            this.updateData();
        }
    }

    /** Hides the tooltip when a parent pop-up closes. */
    ngAfterViewInit(): void {
        this.parentPopup?.closedStream.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.hide());
    }

    /** Stops focus monitoring on the host element and runs the base-class teardown. */
    override ngOnDestroy() {
        this.focusMonitor.stopMonitoring(this.elementRef.nativeElement);

        super.ngOnDestroy();
    }

    /** Configure an overflow hint that must not cover adjacent rows. @docs-private */
    protected useSidePlacement(): void {
        this.sidePlacementDefault = true;
        this.preferSidePositions = true;
        this.placement = PopUpPlacements.Right;
    }

    /**
     * Records the state the subclass derived from its own content and re-folds it with the consumer's
     * `kbqTooltipDisabled`. Subclasses call this instead of writing `disabled`, which would be read back as
     * the consumer's own value and lose whichever of the two was written first.
     *
     * @docs-private
     */
    protected setDerivedDisabled(value: boolean): void {
        this.derivedDisabled = value;

        this.applyDisabled();
    }

    private foldDisabled(): boolean {
        if (this.derivedDisabledWins) {
            return this.explicitlyDisabled === true || (this.derivedDisabled ?? false);
        }

        return this.explicitlyDisabled ?? this.derivedDisabled ?? false;
    }

    /** Recomputes the effective `disabled` and closes an open tooltip that just lost its reason to be open. */
    private applyDisabled(): void {
        const next = this.foldDisabled();

        // Both producers re-state their verdict on every resize, content mutation and pointer sweep, and
        // most of those repeat the previous answer. Without this the repeats still reach `hide()`, which
        // re-enters the Angular zone from a `ResizeObserver` callback CDK deliberately runs outside it and
        // schedules a tick — once per visible host, on a directive that sits on every dropdown item, list
        // option and tree option.
        if (next === this._disabled) return;

        this._disabled = next;

        if (this._disabled) {
            this.hide();
        }
    }

    /**
     * Shows the tooltip after `delay` ms. Suppresses showing while a pop-up on the same element holds the
     * anchor or on a focus trigger that did not originate from the keyboard, and applies cursor-relative
     * positioning when `relativeToPointer` is enabled.
     */
    override show(delay: number = this.enterDelay) {
        if (this.shouldHideOnSiblingPopup) {
            if (this.mutedBySiblingPopup) {
                const pointerReturned =
                    this.triggerName === 'mouseenter' && this.pointerLeftWhileMuted && !this.siblingPopupAttached;

                if (!pointerReturned) return;

                this.mutedBySiblingPopup = false;
            }
        } else {
            this.mutedBySiblingPopup = false;
        }

        // Checked before the overlay exists: `KbqTooltipComponent.show` bails on empty content, but by then
        // the trigger has already attached the pane, leaving an empty, invisible overlay latched open — and
        // `KbqPopUpTrigger.show` returns early for as long as it is there, so the tooltip never recovers.
        if (!this.content) {
            return;
        }

        // `isAttached` is checked directly, not just the `mutedBySiblingPopup` latch: `openedChange` can lag
        // it by a real delay — e.g. select/tree-select only emit it after the render that shows their panel,
        // and a sibling's own `hide()` can cancel a still-pending `show()` outright so it never emits at all
        // (KbqPopUp.show/hide, pop-up.ts). `isAttached` itself is guaranteed synchronous by the
        // `KbqSiblingPopup` contract, so checking it here closes that gap regardless of the cause. Gated by
        // `shouldHideOnSiblingPopup` for the same reason as the constructor subscription: a `manual`/`none`
        // tooltip is driven imperatively and must not be muted by a sibling at all.
        if (this.shouldHideOnSiblingPopup && this.siblingPopupAttached) {
            return;
        }

        if (this.triggerName === 'focus' && !FOCUS_ORIGINS_THAT_SHOW.includes(this.lastFocusOrigin)) {
            return;
        }

        super.show(delay);

        if (this.relativeToCaret) {
            this.applyRelativeToCaret();
        } else if (this.relativeToPointer) {
            this.applyRelativeToPointer();
        } else {
            this.setOrigin(null);
        }
    }

    /**
     * Hides the tooltip after `delay` ms and, when the user has genuinely left the host, un-mutes a tooltip
     * that a pop-up on the same element had muted.
     *
     * `mouseleave` and `blur` are the release signals because the base class binds `hide` to both regardless
     * of whether the tooltip is currently visible. A pop-up that is still attached does not count: its
     * backdrop steals the hover from the trigger while the pointer stands still, and that `mouseleave` must
     * not be mistaken for the user leaving.
     */
    override hide(delay: number = this.leaveDelay) {
        if (RELEASE_TRIGGERS.includes(this.triggerName) && !this.siblingPopupAttached) {
            this.mutedBySiblingPopup = false;
        }

        super.hide(delay);
    }

    /**
     * Records whether the pointer left the host while muted, see `pointerLeftWhileMuted`.
     *
     * @docs-private
     */
    protected trackPointerLeave(event: MouseEvent): void {
        if (!this.mutedBySiblingPopup) return;

        const { left, right, top, bottom } = this.elementRef.nativeElement.getBoundingClientRect();

        this.pointerLeftWhileMuted =
            // A box covers [left, right) and [top, bottom): a point on its right or bottom edge is outside it.
            event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
    }

    /** Mutes and hides the tooltip because a pop-up on the same element took over the anchor. */
    private muteBySiblingPopup(pointerLeft = false): void {
        this.mutedBySiblingPopup = true;
        this.pointerLeftWhileMuted = pointerLeft;

        this.hideAsInactive();
    }

    /**
     * Hides the tooltip because something else took its place — another tooltip became visible, or a pop-up
     * anchored to the same element opened.
     *
     * Goes straight to the pop-up instead of `hide()`: `hide()` silently no-ops when the last recorded
     * `triggerName` is `mouseleave` and the pop-up itself is hovered. Hiding through the instance keeps
     * `visibleChange(false)` firing, so `isOpen`, `kbqVisibleChange` and the `kbqVisible` input stay in sync.
     * Does nothing when the tooltip is already detached or when closing is prevented.
     *
     * @docs-private
     */
    hideAsInactive(): void {
        if (this.preventClose) return;

        this.ngZone.run(() => this.instance?.hide(0));
    }

    /**
     * Shows the tooltip next to the cursor position of the given mouse event, anchoring it to the event's
     * `currentTarget` instead of the directive's own host element.
     *
     * Use it when the trigger cannot be declared in the template — for instance for a tooltip shared by the
     * cells of a virtualized table. The directive still has to be created in an injection context.
     */
    showForMouseEvent(event: MouseEvent) {
        if (!(event.currentTarget instanceof HTMLElement)) return;

        // The same guard `show()` carries, repeated because this path reaches `super.show()` directly and
        // would otherwise latch an empty pane open — with it attached, `KbqPopUpTrigger.show` returns early
        // and the tooltip never recovers, while the pane keeps swallowing the document keydown listener.
        if (!this.content) return;

        this.triggerName = 'mouseenter';
        this.mouseEvent = event;
        this.undescribeTrigger();
        this.setExternalNativeElement(event.currentTarget);

        super.show();

        // Re-anchoring an open tooltip has to move the description itself: the `visibleChange(true)` edge that
        // normally drives it is swallowed by `distinctUntilChanged` while the pop-up stays attached. A tooltip
        // that is not open yet is left to that edge, which describes the element anchored by then.
        if (untracked(() => this.isOpen)) {
            this.describeTrigger();
        }

        this.applyRelativeToPointer();
    }

    /**
     * Shows the tooltip anchored to the given element instead of the directive's own host element.
     *
     * Use it when the trigger cannot be declared in the template. The directive still has to be created in an
     * injection context:
     *
     * ```ts
     * const tooltip = runInInjectionContext(injector, () => new KbqTooltipTrigger());
     * tooltip.showForElement(element);
     * ```
     *
     * Does nothing while the tooltip is disabled or has no content — there is no overlay to anchor then.
     */
    showForElement(element: HTMLElement) {
        this.show();

        if (!this.strategy) return;

        this.setExternalNativeElement(element);
        this.setOrigin(element);

        if (this.overlayRef?.hasAttached()) {
            this.updatePosition();
            this.overlayRef.updatePosition();
        }

        if (untracked(() => this.isOpen)) {
            this.describeTrigger();
        }
    }

    /**
     * Replaces the CSS classes put on the tooltip's overlay pane.
     *
     * Exists for components that own a tooltip through `hostDirectives` instead of extending this class and
     * therefore cannot reach the protected overlay configuration (e.g. `KbqNavbarItem`).
     *
     * @docs-private
     */
    setOverlayPanelClass(panelClass: string | string[]): void {
        this.overlayConfig.panelClass = panelClass;
    }

    /** @docs-private */
    updateData() {
        if (!this.instance) {
            return;
        }

        this.instance.id = this.tooltipId;
        this.instance.content = this.content;
        this.instance.header = this.header;
        // `!= null` rather than a truthy check: `0`, `''` and `false` are legitimate template contexts, and
        // dropping them left the template rendering the previous context instead.
        this.instance.context = this.context != null ? { $implicit: this.context } : null;
        this.instance.arrow = this.arrow;
        this.instance.arrowCentered = this.arrowCentered;
        this.instance.offset = this.offset;
        this.instance.detectChanges();
        // The margins live on the rendered tooltip element, so re-applying them is the only way a changed
        // `kbqTooltipOffset` reaches an already open tooltip.
        this.instance.applyOffset();
        this.updatePosition(true);
    }

    /** @docs-private */
    closingActions() {
        return merge(
            this.hasClickInTrigger ? this.overlayRef!.outsidePointerEvents() : EMPTY,
            this.overlayRef!.detachments()
        );
    }

    /** @docs-private */
    getOverlayHandleComponentType(): Type<KbqTooltipComponent> {
        return KbqTooltipComponent;
    }

    /** @docs-private */
    updateClassMap(newPlacement?: string) {
        if (!this.instance) {
            return;
        }

        const previous = this.resolvedSide ?? this.placement;

        if (this.preferSidePositions && newPlacement) this.resolvedSide = newPlacement;
        const placement = newPlacement ?? this.resolvedSide ?? this.placement;
        const hoverTriggeredClass = this.triggerName === 'mouseenter' ? 'kbq-tooltip_hover-triggered' : '';

        this.instance.updateClassMap(
            POSITION_TO_CSS_MAP[placement],
            `${this.customClass} ${this.colorClass} ${hoverTriggeredClass}`,
            { modifier: this.modifier }
        );

        if (this.preferSidePositions && previous !== placement && this.instance.offset != null) {
            // The old placement class still owns the inline margin until the next render.
            applyPopupMargins(this.renderer, this.instance.elementRef.nativeElement, 'kbq-tooltip', '');
            this.instance.detectChanges();
            this.instance.applyOffset();
        }
    }

    /**
     * Arms the `Escape` listener for as long as the tooltip overlay is attached, so that `Escape` dismisses
     * the tooltip.
     *
     * The inherited `keydownHandler` is a host binding on the trigger and therefore only fires while the
     * trigger itself has focus, which a hover-opened tooltip never has.
     *
     * @docs-private
     */
    override createOverlay(): OverlayRef {
        if (this.overlayRef) {
            return this.overlayRef;
        }

        const overlayRef = super.createOverlay();

        overlayRef
            .attachments()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                // CDK reapplies the initial panel classes on every attach, even if the input hasn't changed.
                untracked(() => this.syncPointerEvents());
                this.listenForEscape();
                this.startTrackingCaret();
            });
        overlayRef
            .detachments()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.resolvedSide = undefined;
                this.stopListeningForEscape();
                this.stopTrackingCaret();
            });

        return overlayRef;
    }

    /**
     * Binds a document-level `Escape` listener, outside the zone and at most once per attach.
     *
     * An open tooltip is the topmost layer, so `Escape` dismisses it first (WAI-ARIA tooltip pattern, WCAG 1.4.13):
     * the listener captures the key and marks it spent, and a modal or a panel that closes on `Escape` lets it
     * pass. The key is not stopped, so a control that closes a popup of its own on it still does.
     *
     * Deliberately not `overlayRef.keydownEvents()`: CDK hands each key to the last attached overlay that has
     * subscribers and stops there, without re-dispatching. A tooltip is by construction the last overlay
     * attached, so subscribing would make it swallow `Escape` for the modal, sidepanel, dropdown or inline
     * edit underneath it — including for the imperative tooltips that drop the key instead of acting on it.
     */
    private listenForEscape(): void {
        if (this.unbindEscapeListener) return;

        this.ngZone.runOutsideAngular(() => {
            this.unbindEscapeListener = this.renderer.listen(
                'document',
                'keydown',
                (event: KeyboardEvent) => {
                    // An imperatively driven tooltip (`manual`/`none`) is pinned on purpose — the validation hints
                    // of datepicker, timepicker and inline-edit must survive an unrelated Escape.
                    if (
                        event.keyCode !== ESCAPE ||
                        !this.isAttached ||
                        !this.hasInteractiveTrigger ||
                        this.preventClose
                    ) {
                        return;
                    }

                    if (this.isOpen) event.preventDefault();

                    this.hideAsInactive();
                },
                { capture: true }
            );
        });
    }

    /** Removes the document-level `Escape` listener. */
    private stopListeningForEscape(): void {
        this.unbindEscapeListener?.();
        this.unbindEscapeListener = null;
    }

    private syncPointerEvents(): void {
        // Track the input even before the first overlay is created.
        const ignorePointerEvents = this.shouldIgnorePointerEvents;

        if (!this.overlayRef?.hasAttached()) return;

        if (ignorePointerEvents) {
            this.overlayRef.addPanelClass(IGNORE_POINTER_EVENTS_PANEL_CLASS);
        } else {
            this.overlayRef.removePanelClass(IGNORE_POINTER_EVENTS_PANEL_CLASS);
        }
    }

    /**
     * Points the trigger's `aria-describedby` at the open tooltip, so assistive technology announces the hint
     * together with the control it explains.
     *
     * Written through the renderer rather than a host binding because `showForMouseEvent` re-anchors the
     * trigger to a foreign element, which a host binding would never reach. Existing ids are preserved.
     */
    private describeTrigger(): void {
        if (this.describesHostText) return;

        const nativeElement = this.getNativeElement();
        const ids = this.getDescribedByIds(nativeElement);

        // Recorded rather than resolved again on the way out: `showForMouseEvent` re-anchors the trigger to
        // another element, and un-describing the current one would leave the id dangling on the previous.
        this.describedElement = nativeElement;

        if (ids.includes(this.tooltipId)) return;

        this.renderer.setAttribute(nativeElement, 'aria-describedby', [...ids, this.tooltipId].join(' '));
    }

    /** Removes this tooltip's id from the described element's `aria-describedby`, keeping any other ids. */
    private undescribeTrigger(): void {
        const nativeElement = this.describedElement;

        if (!nativeElement) return;

        this.describedElement = null;

        const ids = this.getDescribedByIds(nativeElement).filter((id) => id !== this.tooltipId);

        if (ids.length) {
            this.renderer.setAttribute(nativeElement, 'aria-describedby', ids.join(' '));
        } else {
            this.renderer.removeAttribute(nativeElement, 'aria-describedby');
        }
    }

    /** Ids currently listed in the element's `aria-describedby`. */
    private getDescribedByIds(element: HTMLElement): string[] {
        return (element.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    }

    /**
     * Field whose caret the tooltip is anchored to: the host element when it is editable itself — which is
     * how the validation hints are written — otherwise the first editable element it wraps.
     */
    private getCaretAnchor(): KbqTextAnchor | null {
        const host = this.getNativeElement();

        return host.matches(EDITABLE_SELECTOR) ? host : host.querySelector<HTMLElement>(EDITABLE_SELECTOR);
    }

    /**
     * Anchors the overlay to the caret of the field.
     *
     * @docs-private
     */
    protected applyRelativeToCaret() {
        this.setOrigin(this.caretOrigin);
    }

    /** @docs-private */
    protected override getAnchorSize(): { width: number; height: number } {
        return this.relativeToCaret ? this.caretOrigin : super.getAnchorSize();
    }

    /** @docs-private */
    protected override getOriginCenter(): { x: number; y: number } {
        if (this.relativeToCaret) {
            const { x, y, width, height } = this.caretOrigin;

            return { x: x + width / 2, y: y + height / 2 };
        }

        return super.getOriginCenter();
    }

    /**
     * Rectangle the tooltip is anchored to: the caret or selection of the field — spanning the whole field
     * vertically when it anchors to the field — or the host element's box when the caret cannot be located or
     * `kbqRelativeToCaret` is off.
     */
    private measureCaretAnchor(): KbqCaretRect {
        const anchor = this.relativeToCaret ? this.getCaretAnchor() : null;
        const rect = anchor && kbqGetSelectionRect(anchor);

        if (!anchor || !rect) {
            const { left, top, width, height } = this.getNativeElement().getBoundingClientRect();

            return { x: left, y: top, width, height };
        }

        if (!this.anchorsToField(anchor)) return rect;

        const { top, height } = anchor.getBoundingClientRect();

        return { x: rect.x, width: rect.width, y: top, height };
    }

    /** Whether the tooltip takes its vertical position from the whole field rather than the caret's line. */
    private anchorsToField(anchor: KbqTextAnchor): boolean {
        const vertical = this.relativeToCaretVertical;

        return vertical === 'field' || (vertical !== 'line' && anchor.tagName === 'INPUT');
    }

    /** Follows the caret for as long as the overlay is attached, outside the zone and at most once per attach. */
    private startTrackingCaret(): void {
        if (this.stopCaretListeners || !this.relativeToCaret) return;

        const anchor = this.getCaretAnchor();

        if (!anchor) return;

        this.ngZone.runOutsideAngular(() => {
            this.stopCaretListeners = kbqListenForCaretMoves(this.renderer, anchor, () => this.repositionAtCaret());
        });
    }

    private stopTrackingCaret(): void {
        this.stopCaretListeners?.();
        this.stopCaretListeners = null;
    }

    /**
     * Picks the placement again for where the caret is now. The position strategy is locked so that an element-anchored
     * pop-up does not jump when its content changes, and a locked strategy only re-applies the placement chosen on
     * opening; a caret walking to the edge of the screen has to be free to flip the tooltip, so the lock is lifted for
     * this pass.
     */
    private repositionAtCaret(): void {
        if (!this.overlayRef || !this.strategy) return;

        this.strategy.withLockedPosition(false);
        this.overlayRef.updatePosition();
        this.strategy.withLockedPosition(true);
    }

    /** @docs-private */
    protected applyRelativeToPointer() {
        if (
            !this.strategy ||
            ![PopUpPlacements.Top, PopUpPlacements.Bottom].includes(this.placement as PopUpPlacements) ||
            this.triggerName !== 'mouseenter'
        ) {
            this.resetOrigin();

            return;
        }

        const triggerRects = this.getNativeElement().getBoundingClientRect();
        const point: Point = { x: 0, y: 0 };

        if (this.placement === PopUpPlacements.Top) {
            point.x = this.mouseEvent!.x;
            point.y = triggerRects.y;
        } else if (this.placement === PopUpPlacements.Bottom) {
            point.x = this.mouseEvent!.x;
            point.y = triggerRects.y + triggerRects.height;
        }

        this.setOrigin(point);
    }
}
