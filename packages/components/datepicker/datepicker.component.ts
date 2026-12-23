import { Directionality } from '@angular/cdk/bidi';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { ESCAPE } from '@angular/cdk/keycodes';
import {
    Overlay,
    OverlayConfig,
    type OverlayRef,
    type PositionStrategy,
    type ScrollStrategy
} from '@angular/cdk/overlay';
import { _getFocusedElementPierceShadowDom, Platform } from '@angular/cdk/platform';
import { ComponentPortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    type AfterRenderRef,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    type ComponentRef,
    effect,
    ElementRef,
    inject,
    InjectionToken,
    Injector,
    input,
    MAX_ANIMATION_TIMEOUT,
    type OnChanges,
    type OnDestroy,
    output,
    signal,
    type SimpleChanges,
    untracked,
    viewChild,
    ViewContainerRef,
    ViewEncapsulation
} from '@angular/core';
import { filter, merge, Subject, Subscription, take } from 'rxjs';
import {
    KBQ_CONNECTED_OVERLAY_ABOVE_CLASS,
    KBQ_CONNECTED_OVERLAY_BELOW_CLASS,
    KBQ_OVERLAY_LAYERS,
    kbqAfterAnimations,
    kbqAnimationsDisabled,
    kbqAnimationsSettled,
    kbqConnectedOverlayExit,
    KbqLocaleOverridesDirective,
    KbqTestId
} from '@koobiq/components/core';
import { KbqCalendar } from './calendar.component';
import type { KbqCalendarCellCssClasses } from './calendar-body.component';
import { injectRequiredDateAdapter } from './datepicker-errors';
import { acceptAnyDate, type KbqDatepickerInput } from './datepicker-input.directive';

/** Used to generate a unique ID for each datepicker instance. */
let datepickerUid = 0;

/**
 * Injection token that determines the scroll handling while the calendar is open. The root default keeps the
 * datepicker usable outside `KbqDatepickerModule`'s injector; providing the token anywhere still wins over it.
 */
export const KBQ_DATEPICKER_SCROLL_STRATEGY = new InjectionToken<() => ScrollStrategy>(
    'kbq-datepicker-scroll-strategy',
    {
        providedIn: 'root',
        factory: () => KBQ_DATEPICKER_SCROLL_STRATEGY_FACTORY(inject(Overlay))
    }
);

/** @docs-private */
export function KBQ_DATEPICKER_SCROLL_STRATEGY_FACTORY(overlay: Overlay): () => ScrollStrategy {
    return () => overlay.scrollStrategies.reposition();
}

/**
 * Redundant to the root factory of the token; kept so an app can restore the default under its own override (#DS-2196).
 *
 * @docs-private
 */
export const KBQ_DATEPICKER_SCROLL_STRATEGY_FACTORY_PROVIDER = {
    provide: KBQ_DATEPICKER_SCROLL_STRATEGY,
    deps: [Overlay],
    useFactory: KBQ_DATEPICKER_SCROLL_STRATEGY_FACTORY
};

/**
 * Component used as the content for the datepicker dialog and popup. We use this instead of using
 * KbqCalendar directly as the content so we can control the initial focus. This also gives us a
 * place to put additional features of the popup that are not part of the calendar itself in the
 * future. (e.g. confirmation buttons).
 *
 * @docs-private
 */
@Component({
    selector: 'kbq-datepicker__content',
    imports: [
        KbqCalendar,
        KbqTestId
    ],
    templateUrl: './datepicker-content.html',
    styleUrls: ['./datepicker-content.scss', './datepicker-tokens.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-datepicker__content',
        '[class.kbq-datepicker__content_leave]': "animationState === 'void'",
        '[class.kbq-connected-overlay_closing]': "animationState === 'void'",
        '[class.kbq-animations-disabled]': 'animationsDisabled'
    },
    exportAs: 'kbqDatepickerContent'
})
export class KbqDatepickerContent<D> implements OnDestroy {
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);

    /** Reference to the datepicker that created the overlay: the panel is attached through its view container. */
    datepicker: KbqDatepicker<D> = inject<KbqDatepicker<D>>(KbqDatepicker);

    /** Reference to the internal calendar component. */
    readonly calendar = viewChild.required(KbqCalendar);

    private readonly currentAnimationState = signal<'enter' | 'void'>('enter');

    /** Whether the panel opens and closes without motion. */
    protected readonly animationsDisabled = kbqAnimationsDisabled({ includeReducedMotion: false });

    /** Emits when the exit animation has finished. */
    readonly animationDone = new Subject<void>();

    /** Current state of the animation. */
    get animationState(): 'enter' | 'void' {
        return this.currentAnimationState();
    }

    set animationState(value: 'enter' | 'void') {
        this.currentAnimationState.set(value);
    }

    ngOnDestroy() {
        this.animationDone.complete();
    }

    startExitAnimation() {
        this.animationState = 'void';

        kbqAfterAnimations(
            () => this.elementRef.nativeElement,
            () => this.animationDone.next(),
            this.injector
        );
    }
}

/** Component responsible for managing the datepicker popup/dialog. */
// TODO: We use a component instead of a directive here so the user can use implicit
// template reference variables (e.g. #d vs #d="kbqDatepicker"). We can change this to a directive
// if angular adds support for `exportAs: '$implicit'` on directives.
@Component({
    selector: 'kbq-datepicker',
    template: '',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    // The calendar is created through this component's `ViewContainerRef`, so this is the element whose
    // carrier it resolves — the one on the input is a sibling of it and never reaches the pop-up.
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqDatepicker'
})
export class KbqDatepicker<D> implements OnChanges, OnDestroy {
    private overlay = inject(Overlay);
    private readonly overlayLayers = inject(KBQ_OVERLAY_LAYERS);
    private readonly injector = inject(Injector);
    private readonly platform = inject(Platform);
    private viewContainerRef = inject(ViewContainerRef);
    private dir = inject(Directionality, { optional: true })!;
    protected readonly document = inject<Document>(DOCUMENT);

    /** @docs-private */
    readonly hasBackdropInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'hasBackdrop',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly startAtInput = input<D | null | undefined>(undefined, { alias: 'startAt' });

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly openedInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'opened',
        transform: booleanAttribute
    });

    /** The minimum selectable date. */
    readonly minDate = input<D | null>(undefined!);

    /** The maximum selectable date. */
    readonly maxDate = input<D | null>(undefined!);

    /** Classes to be passed to the date picker panel. Supports the same syntax as the `[class]` binding. */
    readonly panelClass = input<string | string[]>(undefined!);

    /** Function that can be used to add custom CSS classes to dates. */
    readonly dateClass = input<(date: D) => KbqCalendarCellCssClasses>(undefined!);
    readonly backdropClass = input<string>('cdk-overlay-transparent-backdrop');

    /**
     * Emits selected year in multiyear view.
     * This doesn't imply a change on the selected date.
     */
    readonly yearSelected = output<D>();

    /**
     * Emits selected month in year view.
     * This doesn't imply a change on the selected date.
     */
    readonly monthSelected = output<D>();

    /** Emits when the datepicker has been opened. */
    readonly openedStream = output<void>({ alias: 'opened' });

    /** Emits when the datepicker has been closed. */
    readonly closedStream = output<void>({ alias: 'closed' });

    private readonly dateAdapter = injectRequiredDateAdapter<D>();
    private _hasBackdrop: boolean = false;
    private _startAt?: D | null;
    private readonly disabledState = signal<boolean | undefined>(undefined);
    private readonly openedState = signal(false);
    private scrollStrategy: () => ScrollStrategy;
    private validSelected: D | null = null;

    /** A portal containing the calendar for this datepicker. */
    private calendarPortal?: ComponentPortal<KbqDatepickerContent<D>>;

    /** Reference to the component instantiated in popup mode. */
    private popupComponentRef?: ComponentRef<KbqDatepickerContent<D>> | null;

    /** The element that was focused before the datepicker was opened. */
    private focusedElementBeforeOpen: HTMLElement | null = null;

    /** Subscription to value changes in the associated input element. */
    private inputSubscription = Subscription.EMPTY;
    private closeSubscription = Subscription.EMPTY;
    private readonly overlayExit = kbqConnectedOverlayExit();
    private enterMotionRenderRef: AfterRenderRef | null = null;
    private enterMotionRun = 0;

    /** Emits when the datepicker is disabled. */
    readonly disabledChange = new Subject<boolean>();

    /** Emits new selected date when selected date changes. */
    readonly selectedChanged = new Subject<D>();

    /** The id for the datepicker calendar. */
    id: string = `kbq-datepicker-${datepickerUid++}`;

    /** A reference to the overlay when the calendar is opened as a popup. Defaults to `null`. */
    popupRef: OverlayRef | null = null;

    /** The input element this datepicker is associated with. */
    datepickerInput: KbqDatepickerInput<D> | undefined;

    get hasBackdrop(): boolean {
        return this._hasBackdrop;
    }

    set hasBackdrop(value: boolean) {
        this._hasBackdrop = coerceBooleanProperty(value);
    }

    /** The date to open the calendar to initially. */
    get startAt(): D | null {
        // If an explicit startAt is set we start there, otherwise we start at whatever the currently
        // selected value is.
        return this._startAt || (this.datepickerInput?.value() ?? null);
    }

    set startAt(value: D | null) {
        const deserializedValue = this.dateAdapter.deserialize(value);

        // Untracked, as in the `disabled` setter: an `effect()` that assigns it must not come to depend on the state
        // read on the way.
        this._startAt =
            deserializedValue !== null
                ? this.dateAdapter.clampDate(deserializedValue, untracked(this.minDate), untracked(this.maxDate))
                : null;
    }

    /** Whether the datepicker pop-up should be disabled. */
    get disabled(): boolean {
        const disabled = this.disabledState();

        return disabled === undefined && this.datepickerInput ? this.datepickerInput.disabled() : !!disabled;
    }

    set disabled(value: boolean) {
        const newValue = coerceBooleanProperty(value);

        if (newValue !== untracked(this.disabledState)) {
            this.disabledState.set(newValue);
            this.disabledChange.next(newValue);
        }
    }

    /** Whether the calendar is open. */
    get opened(): boolean {
        return this.openedState();
    }

    set opened(value: boolean) {
        if (coerceBooleanProperty(value)) {
            this.open();
        } else {
            this.close();
        }
    }

    /** The currently selected date. */
    get selected(): D | null {
        return this.validSelected;
    }

    set selected(value: D | null) {
        this.validSelected = value;
    }

    get dateFilter(): (date: D | null) => boolean {
        return this.datepickerInput?.dateFilter ?? acceptAnyDate;
    }

    get value(): D | null {
        return this.selected;
    }

    constructor() {
        this.scrollStrategy = inject(KBQ_DATEPICKER_SCROLL_STRATEGY);
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        if (changes['hasBackdropInput']) {
            const hasBackdrop = this.hasBackdropInput();

            if (hasBackdrop !== undefined) this.hasBackdrop = hasBackdrop;
        }

        // A bound `undefined` is handed over too, as an unset date.
        if (changes['startAtInput']) this.startAt = this.startAtInput() ?? null;

        if (changes['disabledInput']) {
            const disabled = this.disabledInput();

            if (disabled !== undefined) this.disabled = disabled;
        }

        if (changes['openedInput']) {
            const opened = this.openedInput();

            if (opened !== undefined) this.opened = opened;
        }
    }

    ngOnDestroy() {
        // Before `close()`: a datepicker going away takes its popup along without playing the exit animation.
        this.cancelEnterMotion();
        this.overlayExit.finish();
        this.destroyOverlay();
        this.close();
        this.inputSubscription.unsubscribe();
        this.closeSubscription.unsubscribe();
        this.disabledChange.complete();
    }

    /**
     * Selects the given date.
     *
     * Ignored while the associated input is read-only, whether the pick comes from the calendar or from code.
     * A write through the bound form control (`control.setValue()`) is still rendered.
     */
    select(date: D): void {
        // A pick on behalf of a read-only input is not applied: it would change a value the user cannot edit.
        if (this.datepickerInput?.readonly()) {
            return;
        }

        const oldValue = this.selected;

        this.selected = date;

        if (!this.dateAdapter.sameDate(oldValue, this.selected)) {
            untracked(() => this.selectedChanged.next(date));
        }
    }

    /** Emits the selected year in multiyear view */
    selectYear(normalizedYear: D): void {
        this.yearSelected.emit(normalizedYear);
    }

    /** Emits selected month in year view */
    selectMonth(normalizedMonth: D): void {
        this.monthSelected.emit(normalizedMonth);
    }

    /**
     * Register an input with this datepicker.
     *
     * @param input The datepicker input to register with this datepicker.
     */
    registerInput(input: KbqDatepickerInput<D>): void {
        if (this.datepickerInput) {
            throw Error('A KbqDatepicker can only be associated with a single input.');
        }

        this.datepickerInput = input;
        this.inputSubscription = this.datepickerInput.valueChange.subscribe((value: D | null) => {
            this.selected = value;

            if (this.popupComponentRef) {
                const calendar = this.popupComponentRef.instance.calendar();

                calendar.monthView()?.init();
                calendar.activeDate = value as D;
            }
        });

        // The input can turn read-only while the calendar is open (an effect, an async result, a toggle): the
        // popup that stays offers nothing the input would accept — `select()` drops every pick from it.
        effect(
            () => {
                if (input.readonly()) {
                    this.close();
                }
            },
            { injector: this.injector }
        );
    }

    /** Open the calendar. */
    open(): void {
        // Untracked, as `close()`, `toggle()` and `select()`: called from a consumer's `effect()`, the state read on
        // the way — `opened`, `disabled`, the inputs, the value of the input — would make the effect run again on
        // every open and close.
        untracked(() => this.openCalendar());
    }

    /** Close the calendar. */
    close(restoreFocus: boolean = true): void {
        untracked(() => this.closeCalendar(restoreFocus));
    }

    toggle(): void {
        if (this.datepickerInput?.isReadOnly) {
            return;
        }

        if (untracked(this.openedState)) {
            this.close();
        } else {
            this.open();
        }
    }

    /** Body of `open()`. */
    private openCalendar(): void {
        // A read-only input keeps the calendar closed: picking a date would change a value the user cannot edit.
        if (this.openedState() || this.disabled || this.datepickerInput?.readonly()) {
            return;
        }

        const datepickerInput = this.datepickerInput;

        if (!datepickerInput) {
            throw Error('Attempted to open an KbqDatepicker with no associated input.');
        }

        if (this.document) {
            this.focusedElementBeforeOpen = _getFocusedElementPierceShadowDom();
        }

        this.openAsPopup(datepickerInput);

        this.openedState.set(true);
        this.openedStream.emit();
    }

    /** Body of `close()`. */
    private closeCalendar(restoreFocus: boolean): void {
        if (!this.openedState()) {
            return;
        }

        // A popup the overlay has already taken down, e.g. on scroll, has nothing left to animate.
        if (this.popupComponentRef?.hostView.destroyed) {
            this.destroyOverlay();
        } else if (this.popupComponentRef) {
            const popup = this.popupComponentRef;
            const { instance } = popup;

            this.cancelEnterMotion();
            instance.animationState = 'void';

            const detach = (): void => {
                if (this.popupComponentRef === popup && instance.animationState === 'void') this.destroyOverlay();
            };

            const animated = this.overlayExit.start(this.popupRef, popup.location.nativeElement, () => {
                instance.animationDone.next();
                detach();
            });

            if (!animated) {
                instance.animationDone.pipe(take(1)).subscribe(detach);
                instance.startExitAnimation();
            }
        }

        if (restoreFocus) {
            this.focusedElementBeforeOpen!.focus();
        }

        this.openedState.set(false);
        this.closedStream.emit();
        this.focusedElementBeforeOpen = null;
    }

    /** Destroys the current overlay. */
    private destroyOverlay() {
        if (this.popupRef) {
            const overlay = this.popupRef;

            this.cancelEnterMotion();
            this.closeSubscription.unsubscribe();
            this.closeSubscription = Subscription.EMPTY;
            this.popupRef = this.popupComponentRef = null;
            overlay.dispose();
        }
    }

    /** Open the calendar as a popup. */
    private openAsPopup(datepickerInput: KbqDatepickerInput<D>): void {
        if (!this.calendarPortal) {
            // The host's injector matches a directive by its exact type, so a subclass of the datepicker is provided
            // under the base token here.
            this.calendarPortal = new ComponentPortal<KbqDatepickerContent<D>>(
                KbqDatepickerContent,
                this.viewContainerRef,
                Injector.create({ providers: [{ provide: KbqDatepicker, useValue: this }], parent: this.injector })
            );
        }

        const popup = this.popupRef;
        const instance = this.popupComponentRef?.instance;

        if (popup && instance?.animationState === 'void') {
            const config = popup.getConfig();
            const sameBackdrop =
                config.hasBackdrop === this.hasBackdrop && config.backdropClass === this.backdropClass();

            if (sameBackdrop && this.overlayExit.cancel()) {
                instance.animationState = 'enter';
                instance.calendar().activeDate = this.startAt ?? this.dateAdapter.today();
                popup.updatePosition();

                return;
            }

            this.overlayExit.finish();
            this.destroyOverlay();
        }

        if (!this.popupRef) this.createPopup(datepickerInput);

        const overlay = this.popupRef!;

        if (overlay.hasAttached()) return;

        this.prepareEnterMotion(overlay);
        this.popupComponentRef = overlay.attach(this.calendarPortal);
    }

    private prepareEnterMotion(overlay: OverlayRef): void {
        if (!this.platform.isBrowser) return;

        const run = ++this.enterMotionRun;
        const pane = overlay.overlayElement;
        const enteringClass = 'kbq-connected-overlay_entering';
        const enterActiveClass = 'kbq-connected-overlay_enter-active';

        pane.classList.remove(enteringClass, enterActiveClass);

        overlay.addPanelClass(enteringClass);

        this.enterMotionRenderRef = afterNextRender(
            () => {
                this.enterMotionRenderRef = null;

                if (run !== this.enterMotionRun || !overlay.hasAttached()) return;

                overlay.updatePosition();

                overlay.removePanelClass(enteringClass);
                overlay.addPanelClass(enterActiveClass);

                const panel = pane.querySelector<HTMLElement>('.kbq-datepicker__content');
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

        if (this.platform.isBrowser) {
            this.popupRef?.overlayElement?.classList.remove(
                'kbq-connected-overlay_entering',
                'kbq-connected-overlay_enter-active'
            );
        }
    }

    /** Create the popup. */
    private createPopup(datepickerInput: KbqDatepickerInput<D>): void {
        const overlayConfig = new OverlayConfig({
            positionStrategy: this.createPopupPositionStrategy(datepickerInput),
            hasBackdrop: this.hasBackdrop,
            backdropClass: this.backdropClass(),
            direction: this.dir,
            scrollStrategy: this.scrollStrategy(),
            panelClass: 'kbq-datepicker__popup'
        });

        this.popupRef = this.overlay.create(overlayConfig);
        this.overlayLayers.adopt(this.popupRef, datepickerInput.getOrigin().nativeElement);

        this.closeSubscription = this.closingActions().subscribe(() => this.close(this.restoreFocus()));

        // The input handles the keys while it has the focus; this covers a focus inside the calendar. CDK hands a key
        // only to the topmost overlay listening for keys, so a modal underneath no longer closes on the same Escape.
        this.closeSubscription.add(
            this.popupRef
                .keydownEvents()
                .pipe(filter((event) => event.keyCode === ESCAPE))
                .subscribe((event) => {
                    event.preventDefault();
                    this.close();
                })
        );
    }

    /** Whether a close from outside the calendar has to return the focus: unless the press moved it somewhere else. */
    private restoreFocus(): boolean {
        const focused = this.document.activeElement;

        // A press that keeps the focus where it was, as on the toggle, leaves it in the calendar about to go away.
        return focused === this.document.body || !!this.popupComponentRef?.location.nativeElement.contains(focused);
    }

    private closingActions() {
        return merge(
            this.popupRef!.backdropClick(),
            this.popupRef!.outsidePointerEvents(),
            this.popupRef!.detachments()
        );
    }

    /** Create the popup PositionStrategy. */
    private createPopupPositionStrategy(datepickerInput: KbqDatepickerInput<D>): PositionStrategy {
        return (
            this.overlay
                .position()
                .flexibleConnectedTo(datepickerInput.getOrigin())
                .withTransformOriginOn('.kbq-datepicker__content')
                .withFlexibleDimensions(false)
                // Also large enough to absorb the trigger↔panel gap padding (kbq-connected-overlay-gap,
                // defaultOffsetY = 4) that CDK's viewport-fit check can't see, since that padding is applied
                // via panelClass after the fit decision is made.
                .withViewportMargin(8)
                .withLockedPosition()
                .withPositions([
                    {
                        originX: 'start',
                        originY: 'bottom',
                        overlayX: 'start',
                        overlayY: 'top',
                        panelClass: KBQ_CONNECTED_OVERLAY_BELOW_CLASS
                    },
                    {
                        originX: 'start',
                        originY: 'top',
                        overlayX: 'start',
                        overlayY: 'bottom',
                        panelClass: KBQ_CONNECTED_OVERLAY_ABOVE_CLASS
                    },
                    {
                        originX: 'end',
                        originY: 'bottom',
                        overlayX: 'end',
                        overlayY: 'top'
                    },
                    {
                        originX: 'end',
                        originY: 'top',
                        overlayX: 'end',
                        overlayY: 'bottom'
                    }
                ])
        );
    }
}
