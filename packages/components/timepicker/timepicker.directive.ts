import { _IdGenerator } from '@angular/cdk/a11y';
import {
    BACKSPACE,
    DELETE,
    DOWN_ARROW,
    END,
    hasModifierKey,
    HOME,
    LEFT_ARROW,
    PAGE_DOWN,
    PAGE_UP,
    RIGHT_ARROW,
    SPACE,
    TAB,
    UP_ARROW
} from '@angular/cdk/keycodes';
import {
    type AfterContentInit,
    booleanAttribute,
    computed,
    DestroyRef,
    Directive,
    type DoCheck,
    effect,
    ElementRef,
    forwardRef,
    inject,
    InjectionToken,
    Injector,
    input,
    linkedSignal,
    type OnChanges,
    output,
    type Provider,
    Renderer2,
    signal,
    type SimpleChanges,
    untracked
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    type AbstractControl,
    type ControlValueAccessor,
    FormGroupDirective,
    NG_VALIDATORS,
    NG_VALUE_ACCESSOR,
    NgControl,
    NgForm,
    type ValidationErrors,
    type Validator,
    type ValidatorFn,
    Validators
} from '@angular/forms';
import { noop, Subscription } from 'rxjs';
import {
    DateAdapter,
    ErrorStateMatcher,
    isHorizontalMovement,
    isLetterKey,
    isVerticalMovement,
    kbqAdaptControlDate,
    kbqAttachDateTimeMaskCaretGuard,
    kbqCreateDateTimeMask,
    type KbqDateTimeMask,
    KbqDateTimezoneService,
    type KbqDeepPartial,
    KbqErrorStateTracker,
    kbqLocaleConfigurationOverrideProvider,
    KbqLocaleOverridesDirective,
    kbqResolveTimeFormat,
    kbqRevealSelection,
    kbqSetSelectionRange,
    type KbqTimepickerLocaleConfiguration,
    ruRULocaleData,
    validationTooltipHideDelay,
    validationTooltipShowDelay
} from '@koobiq/components/core';
import { KbqFormFieldControl } from '@koobiq/components/form-field';
import type { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import {
    AM_PM_FORMAT_REGEXP,
    DEFAULT_TIME_FORMAT,
    HOURS_MINUTES_REGEXP,
    HOURS_MINUTES_SECONDS_REGEXP,
    HOURS_ONLY_REGEXP,
    HOURS_PER_DAY,
    MINUTES_PER_HOUR,
    SECONDS_PER_MINUTE,
    TIMEFORMAT_PLACEHOLDERS,
    TimeFormats,
    TimeFormatToLocaleKeys,
    TimeParts
} from './timepicker.constants';

/** @docs-private */
export const KBQ_TIMEPICKER_VALUE_ACCESSOR: any = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => KbqTimepicker),
    multi: true
};

/** @docs-private */
export const KBQ_TIMEPICKER_VALIDATORS: any = {
    provide: NG_VALIDATORS,
    useExisting: forwardRef(() => KbqTimepicker),
    multi: true
};

/**
 * Default configuration of the timepicker.
 *
 * @docs-private
 */
export const KBQ_TIMEPICKER_DEFAULT_LOCALE_CONFIGURATION: KbqTimepickerLocaleConfiguration = ruRULocaleData.timepicker;

/**
 * Injection token for providing the default configuration of the timepicker.
 *
 * @docs-private
 */
export const KBQ_TIMEPICKER_LOCALE_CONFIGURATION = new InjectionToken<KbqTimepickerLocaleConfiguration>(
    'KbqTimepickerLocaleConfiguration',
    { factory: () => KBQ_TIMEPICKER_DEFAULT_LOCALE_CONFIGURATION }
);

/**
 * Utility provider for `KBQ_TIMEPICKER_LOCALE_CONFIGURATION`. Only the strings you pass are overridden; the rest
 * keep following the active locale.
 */
export const kbqTimepickerLocaleConfigurationProvider = (
    configuration: KbqDeepPartial<KbqTimepickerLocaleConfiguration>
): Provider => kbqLocaleConfigurationOverrideProvider('timepicker', configuration);

const shortFormatSize: number = 5;
const fullFormatSize: number = 8;

/** Maximum number of digits in a single time part */
const timePartLength: number = 2;

/** Hours in each half of the day of a 12-hour time */
const hoursPerHalfDay: number = 12;

/** Key of the error reported for text that is not a time */
const parseErrorKey = 'kbqTimepickerParse';

/** Coerces a time format, falling back to the default for anything the enum does not name. */
const timeFormatAttribute = (value: TimeFormats | null | undefined): TimeFormats =>
    Object.values(TimeFormats).includes(value as TimeFormats) ? (value as TimeFormats) : DEFAULT_TIME_FORMAT;

@Directive({
    selector: 'input[kbqTimepicker]',
    providers: [
        KBQ_TIMEPICKER_VALIDATORS,
        KBQ_TIMEPICKER_VALUE_ACCESSOR,
        { provide: KbqFormFieldControl, useExisting: KbqTimepicker }
    ],
    host: {
        class: 'kbq-input kbq-timepicker',
        // Native input properties that are overwritten by Angular inputs need to be synced with
        // the native input element. Otherwise property bindings for those don't work.
        '[attr.id]': 'id()',
        '[attr.placeholder]': 'readonly() ? null : placeholder()',
        '[attr.disabled]': 'disabled() || null',
        '[attr.required]': 'required() || null',
        '[attr.size]': 'getSize()',
        '[attr.autocomplete]': '"off"',
        '(blur)': 'onBlur()',
        '(focus)': 'focusChanged(true)',
        '(paste)': 'onPaste($event)',
        '(drop)': 'onDrop($event)',
        '(dragstart)': 'draggingOwnText = true',
        '(dragend)': 'draggingOwnText = false',
        '(keydown)': 'onKeyDown($event)'
    },
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqTimepicker'
})
export class KbqTimepicker<D>
    implements KbqFormFieldControl<D>, ControlValueAccessor, Validator, OnChanges, DoCheck, AfterContentInit
{
    private readonly uid = inject(_IdGenerator).getId('kbq-timepicker-');
    private elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);
    private readonly renderer = inject(Renderer2);
    private dateAdapter = inject<DateAdapter<any>>(DateAdapter, { optional: true })!;
    private readonly timezoneService = inject(KbqDateTimezoneService);
    private readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'timepicker',
        KBQ_TIMEPICKER_LOCALE_CONFIGURATION
    );
    private readonly injector = inject(Injector);
    private readonly destroyRef = inject(DestroyRef);

    private readonly errorStateTracker = new KbqErrorStateTracker(
        inject(ErrorStateMatcher),
        null,
        inject(FormGroupDirective, { optional: true }),
        inject(NgForm, { optional: true })
    );
    private readonly focusedValue = signal(false);
    private ngControlDirective: NgControl | null | undefined;

    /** @docs-private */
    readonly errorState = this.errorStateTracker.errorState;

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    readonly focused = this.focusedValue.asReadonly();

    /** Object used to control when error messages are shown. */
    readonly errorStateMatcher = input<ErrorStateMatcher>();

    /** @docs-private */
    readonly placeholderInput = input<string | undefined>(undefined, { alias: 'placeholder' });

    /** @docs-private */
    readonly disabledInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    controlType: string = 'timepicker';

    /**
     * Implemented as part of KbqFormFieldControl. Defaults to the localized pattern of `format`.
     *
     * @docs-private
     */
    readonly placeholder = computed(() => this.placeholderInput() ?? this.timeFormatPlaceholder);

    /** Whether the timepicker is disabled. Also set by the bound form control. */
    readonly disabled = linkedSignal(() => this.disabledInput());

    /**
     * Whether the input is read-only: its value can be selected and copied, but not changed. A read-only
     * input shows no placeholder. Defaults to `false`.
     */
    readonly readonly = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly idInput = input<string | undefined>(undefined, { alias: 'id' });

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    readonly required = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** Time format the input parses and renders. An unsupported value falls back to the default. */
    readonly format = input<TimeFormats, TimeFormats | null | undefined>(DEFAULT_TIME_FORMAT, {
        transform: timeFormatAttribute
    });

    /** Earliest time the control accepts. Anything the date adapter cannot read is treated as unset. */
    readonly min = input<D | null>(null);

    /** Latest time the control accepts. Anything the date adapter cannot read is treated as unset. */
    readonly max = input<D | null>(null);

    /** @docs-private */
    readonly valueInput = input<D | null | undefined>(undefined, { alias: 'value' });

    /** `min` as the date adapter reads it, or null when it cannot. */
    private readonly minDate = computed(() => this.getValidDateOrNull(this.dateAdapter.deserialize(this.min())));

    /** `max` as the date adapter reads it, or null when it cannot. */
    private readonly maxDate = computed(() => this.getValidDateOrNull(this.dateAdapter.deserialize(this.max())));
    private readonly valueState = signal<D | null>(null);
    private controlSubscription = Subscription.EMPTY;

    /** Unique id of the element, generated when not provided. */
    readonly id = computed(() => this.idInput() || this.uid);

    /**
     * The time the control holds: set with `[value]`, by the form control and by typing. The model value is
     * adapted to the active zone, while the rendered text is owned by `writeValue` and by typing — a write made
     * with `emitModelToViewChange: false` updates this signal without rewriting the text, and `(valueChange)`
     * is not emitted for it.
     */
    readonly value = this.valueState.asReadonly();

    /** Tooltip shown for a moment whenever a keystroke is rejected. */
    readonly kbqValidationTooltip = input<KbqTooltipTrigger | undefined>();

    readonly incorrectInput = output<void>();

    private readonly emptyValue = signal(true);

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    readonly empty = this.emptyValue.asReadonly();

    private readonly validator: ValidatorFn | null;
    private lastValueValid = false;
    private control?: AbstractControl;
    private separator = ':';
    private mask: KbqDateTimeMask;
    private isComposing = false;

    /** Work the keys left to timers, in the order the timers run. */
    private readonly deferred = new Map<ReturnType<typeof setTimeout>, () => void>();

    /** Start of the part a caret key selects on a timer, until the selection lands there. */
    private pendingCaret: { start: number } | null = null;
    private onChange: (value: any) => void;
    private onTouched: () => void;

    /**
     * Whether a drag started in this field, so that its drop here is the field's own text.
     *
     * @docs-private
     */
    protected draggingOwnText = false;

    private get isReadOnly(): boolean {
        return this.readonly() || this.elementRef.nativeElement.readOnly;
    }

    private get timeInputFormat(): string {
        return kbqResolveTimeFormat(this.dateAdapter.config.variables, this.isFullFormat);
    }

    // TODO: nothing in the library uses it; kept as public API at the DS-2196 review. Document or deprecate it.
    get hasSelection(): boolean {
        return this.selectionStart !== this.selectionEnd;
    }

    get isFullFormat(): boolean {
        return this.format() === TimeFormats.HHmmss;
    }

    get isShortFormat(): boolean {
        return this.format() === TimeFormats.HHmm;
    }

    get viewValue(): string {
        return this.elementRef.nativeElement.value;
    }

    get ngControl(): any {
        return this.control;
    }

    get selectionStart(): number | null {
        return this.elementRef.nativeElement.selectionStart;
    }

    set selectionStart(value: number | null) {
        this.elementRef.nativeElement.selectionStart = value;

        kbqRevealSelection(this.elementRef.nativeElement);
    }

    get selectionEnd(): number | null {
        return this.elementRef.nativeElement.selectionEnd;
    }

    set selectionEnd(value: number | null) {
        this.elementRef.nativeElement.selectionEnd = value;

        kbqRevealSelection(this.elementRef.nativeElement);
    }

    /** Localized placeholder */
    get timeFormatPlaceholder(): string {
        return (
            this.localeConfiguration().placeholder[TimeFormatToLocaleKeys[this.format()]] ||
            TIMEFORMAT_PLACEHOLDERS[this.format()]!
        );
    }

    constructor() {
        if (!this.dateAdapter) {
            throw Error(
                `KbqTimepicker: No provider found for DateAdapter. You must import one of the existing ` +
                    `modules at your application root or provide a custom implementation or use exists ones.`
            );
        }

        this.validator = Validators.compose([this.parseValidator, this.minValidator, this.maxValidator]);

        this.onChange = noop;
        this.onTouched = noop;

        this.mask = this.setTimeFormat(this.timeInputFormat);

        const element = this.elementRef.nativeElement;
        const detachCaretGuard = kbqAttachDateTimeMaskCaretGuard(
            element,
            () => this.mask.getCleanLength(this.viewValue),
            () => this.focused() && !this.isReadOnly && !this.disabled()
        );
        const unlistenInput = this.renderer.listen(element, 'input', (event: Event) => this.handleNativeInput(event));
        const unlistenCompositionStart = this.renderer.listen(element, 'compositionstart', () => {
            this.isComposing = true;
        });
        const unlistenCompositionEnd = this.renderer.listen(element, 'compositionend', (event: Event) => {
            this.isComposing = false;
            this.handleNativeInput(event);
        });

        this.destroyRef.onDestroy(() => {
            detachCaretGuard();
            unlistenInput();
            unlistenCompositionStart();
            unlistenCompositionEnd();

            for (const timer of this.deferred.keys()) {
                clearTimeout(timer);
            }

            this.deferred.clear();
        });

        // A bound value is applied whenever the binding changes; an unbound one leaves the value to the form.
        let bound = false;

        effect(() => {
            const value = this.valueInput();

            if (!bound && value === undefined) return;

            bound = true;

            untracked(() => this.setValue(value ?? null));
        });

        let prevFormat = this.timeInputFormat;
        let prevPlaceholder = this.placeholder();
        let prevLocalePlaceholder = this.timeFormatPlaceholder;

        effect(() => {
            this.localeConfiguration();
            this.format();
            // The template localizes its segment characters from the placeholder, so a new one
            // has to rebuild the mask even when the format itself stays the same.
            this.placeholderInput();

            // Re-assigning the value re-runs it through the date adapter, which formats on the new locale
            // and the new format. Only a complete value: with none, partial digits are carried to the new
            // mask so the user can keep typing; `setValue` would clear a pending parse error with it.
            untracked(() => {
                const nextFormat = this.timeInputFormat;
                const nextPlaceholder = this.placeholder();
                const nextLocalePlaceholder = this.timeFormatPlaceholder;

                if (
                    nextFormat === prevFormat &&
                    nextPlaceholder === prevPlaceholder &&
                    nextLocalePlaceholder === prevLocalePlaceholder
                ) {
                    return;
                }

                prevFormat = nextFormat;
                prevPlaceholder = nextPlaceholder;
                prevLocalePlaceholder = nextLocalePlaceholder;

                const cleanValue = this.mask.removePlaceholder(this.viewValue);
                const digits = this.mask.getDigits(cleanValue);
                const value = this.valueState();

                this.setTimeFormat(nextFormat);

                const isEditable = this.focused() && !this.isReadOnly && !this.disabled();

                if (value === null && digits.length > 0) {
                    const nextClean = this.mask.getCleanValue(digits);
                    const nextDisplay = isEditable ? this.mask.applyPlaceholder(nextClean) : nextClean;

                    this.setViewValue(nextDisplay);

                    if (isEditable) {
                        this.setSelection(nextClean.length, nextClean.length);
                    }

                    if (this.mask.isComplete(nextDisplay)) {
                        this.onInput();
                    } else {
                        this.lastValueValid = false;
                        this.valueState.set(null);
                    }
                } else if (value === null && isEditable && cleanValue === '') {
                    this.setViewValue(this.mask.template);
                    this.setSelection(0, 0);
                } else if (value) {
                    this.setValue(value);
                }
            });
        });

        // Browsers may not fire the blur event if the input is disabled too quickly.
        // Reset from here to ensure that the element doesn't become stuck.
        effect(() => {
            if (this.disabled()) {
                untracked(() => {
                    this.focusedValue.set(false);

                    const clean = this.mask.removePlaceholder(this.viewValue);

                    if (clean !== this.viewValue) {
                        this.setViewValue(clean);
                    }
                });
            }
        });

        // The native state is synced from here rather than from a host binding, which would write the default
        // `false` on every pass and drop the lock of a consumer who put it on the element themselves
        // (`[attr.readonly]`, `element.readOnly = true`): Angular runs host bindings after the template
        // bindings of the same view, and `readOnly` is a reflected property, so the attribute goes with it.
        let takesNativeState = false;

        effect(() => {
            const readonly = this.readonly();

            if (!readonly && !takesNativeState) return;

            takesNativeState = readonly;

            this.renderer.setProperty(this.elementRef.nativeElement, 'readOnly', readonly);

            if (readonly) {
                untracked(() => {
                    const clean = this.mask.removePlaceholder(this.viewValue);

                    if (clean !== this.viewValue) {
                        this.setViewValue(clean);
                    }
                });
            }
        });

        effect((onCleanup) => {
            const tooltip = this.kbqValidationTooltip();

            if (!tooltip) return;

            // Borrowed, not taken over: restored in the teardown, so a tooltip that is unbound - or outlives
            // this timepicker - gets its own trigger and delay back instead of staying listener-less.
            const { trigger, enterDelay } = tooltip;
            let pendingHide: ReturnType<typeof setTimeout> | undefined;

            tooltip.enterDelay = validationTooltipShowDelay;
            // The setter re-initialises the listeners, so `manual` also removes the hover and focus handlers.
            tooltip.trigger = 'manual';

            const subscription = this.incorrectInput.subscribe(() => {
                if (tooltip.isOpen) return;

                tooltip.show();

                pendingHide = setTimeout(() => {
                    pendingHide = undefined;
                    tooltip.hide();
                }, validationTooltipHideDelay);
            });

            onCleanup(() => {
                subscription.unsubscribe();

                // A hide still pending means this timepicker opened the tooltip: close it now rather than
                // leave the timer to reach a tooltip it no longer drives, or leave it open for good.
                if (pendingHide !== undefined) {
                    clearTimeout(pendingHide);
                    tooltip.hide();
                }

                tooltip.enterDelay = enterDelay;
                tooltip.trigger = trigger;
            });
        });

        this.timezoneService.changes.pipe(takeUntilDestroyed()).subscribe(() => {
            // The rendered text names a wall clock in the zone it was formatted in. Left as it is, the
            // next keystroke re-parses it against the new zone and emits a different instant. Only a complete
            // value: with none, there is no such text, and `updateView()` would render `''` over the user's.
            const value = this.valueState();

            if (value) this.setValue(value);
        });
    }

    ngDoCheck() {
        // A disabled control never runs its validators, so `validate()` never binds it, and the form directive on
        // this element is the only source that knows which control this input is bound to. Resolved once, not at
        // construction: `NgModel` provides both `NgControl` and this validator, so asking for it while this
        // directive is being created is a cycle (NG0200).
        if (this.ngControlDirective === undefined) {
            this.ngControlDirective = this.injector.get(NgControl, null, { optional: true, self: true });
        }

        if (this.ngControlDirective?.control && this.ngControlDirective.control !== this.control) {
            this.setControl(this.ngControlDirective.control);
        }

        if (this.ngControl) {
            // We need to re-evaluate this on every change detection cycle, because there are some
            // error triggers that we can't subscribe to (e.g. parent form submissions). This means
            // that whatever logic is in here has to be super lean or we risk destroying the performance.
            this.updateErrorState();
        }

        // The browser changes the rendered text without notice as the user types; `setViewValue()` covers the rest.
        this.emptyValue.set(this.isEmpty());
    }

    ngAfterContentInit() {
        this.updateErrorState();
    }

    ngOnChanges(changes: SimpleChanges): void {
        // `min` and `max` feed the validators, which Angular only re-runs when it is told to. Here rather than
        // in an effect: an effect runs once with nothing bound - emitting `valueChanges` into the form on
        // open - tracks whatever signals the validators read, and runs after the template has already read
        // `errors`, which `checkNoChanges` then sees change.
        if (changes['min'] || changes['max']) this.validatorOnChange();
    }

    getSize(): number {
        return this.isFullFormat ? fullFormatSize : shortFormatSize;
    }

    focus(): void {
        this.elementRef.nativeElement.focus();
    }

    focusChanged(isFocused: boolean): void {
        if (isFocused !== this.focused()) {
            this.focusedValue.set(isFocused);
            this.onTouched();

            if (isFocused && !this.isReadOnly && !this.disabled()) {
                const withPlaceholder = this.mask.applyPlaceholder(this.viewValue);

                if (withPlaceholder !== this.viewValue) {
                    this.setViewValue(withPlaceholder);
                }

                const cleanLength = this.mask.getCleanLength(this.viewValue);
                const start = this.selectionStart ?? 0;
                const end = this.selectionEnd ?? 0;

                if (cleanLength === 0) {
                    this.setSelection(0, 0);
                } else if (start > cleanLength || end > cleanLength) {
                    this.setSelection(Math.min(start, cleanLength), Math.min(end, cleanLength));
                }
            }
        }
    }

    onBlur() {
        this.runDeferred();

        const wasFocused = this.focused();

        // `focused` goes first, as the validators read it, and `onTouched` last: it is what commits the
        // value of a control with `updateOn: 'blur'`, and whatever is emitted after it waits for the next blur.
        this.focusedValue.set(false);

        // Text a read-only field happens to hold cannot be the user's edit: an undo, an IME or an autofill
        // on it changes neither the value nor the control state. It is redrawn from the value, because the
        // field can no longer be corrected: what the user sees and copies has to be what the form holds.
        if (this.isReadOnly) {
            this.updateView();

            if (wasFocused) this.onTouched();

            return;
        }

        const cleanViewValue = this.mask.removePlaceholder(this.viewValue);

        if (cleanViewValue !== this.viewValue) {
            this.setViewValue(cleanViewValue);
        }

        const edited = this.viewValue !== this.getTimeStringFromDate(this.value());

        if (edited) {
            this.setViewValue(this.formatUserPaste(this.viewValue));

            this.onInput();
        }

        // Text that is not a time reaches the element without a keydown: an undo, an IME, autofill. The form
        // hears of it once, and once more when it is erased - each emission restarts its async validators.
        // A time entered over it has already been emitted, though a control that commits on blur has yet to
        // see it, so it is not to be taken for an erased text.
        const unparsedText = edited && !this.lastValueValid ? this.viewValue : '';
        const reportedText = this.control?.getError(parseErrorKey)?.text ?? '';

        if (unparsedText !== reportedText && (unparsedText || !this.viewValue)) {
            this.valueState.set(null);
            this.onChange(null);

            if (!this.viewValue) {
                this.updateView();
            }
        }

        if (wasFocused) this.onTouched();
    }

    onPaste(event: ClipboardEvent) {
        event.preventDefault();

        if (this.isReadOnly) return;

        this.replaceText(event.clipboardData?.getData('text') ?? '');
    }

    /**
     * Takes dropped text the way a paste is taken. The browser would insert it at the pointer, with no event
     * the parsing listens to.
     *
     * @docs-private
     */
    protected onDrop(event: DragEvent): void {
        event.preventDefault();

        // A part dragged within the field would be read as the whole time. A disabled or read-only field is
        // only reached when an ancestor accepts the drop.
        if (this.draggingOwnText || this.disabled() || this.isReadOnly) return;

        this.focus();
        // Not left to the focus: a window that is not active, where a drag from another one ends, fires none.
        this.onTouched();

        this.replaceText(event.dataTransfer?.getData('text') ?? '');
    }

    onInput = () => {
        if (this.hasPlaceholder(this.viewValue)) {
            this.lastValueValid = false;

            if (this.valueState() !== null) {
                this.valueState.set(null);
                this.onChange(null);
            }

            this.control?.updateValueAndValidity({ emitEvent: false });

            return;
        }

        const formattedValue = this.formatUserInput(this.viewValue);
        const newTimeObj = this.getDateFromTimeString(formattedValue);

        this.lastValueValid = !!newTimeObj;

        const selectionStart = this.selectionStart;
        const selectionEnd = this.selectionEnd;

        if (!newTimeObj) {
            if (formattedValue !== this.viewValue) {
                this.setViewValue(formattedValue);

                if (selectionStart !== null) {
                    this.setSelection(selectionStart, selectionStart);
                }
            }

            if (this.valueState() !== null) {
                this.valueState.set(null);
                this.onChange(null);
            }

            return;
        }

        this.setValue(newTimeObj);

        if (selectionStart !== null) {
            const rangeEnd = selectionEnd ?? selectionStart;

            this.setSelection(selectionStart, rangeEnd);

            if (selectionStart === rangeEnd && this.isAtSegmentEnd(selectionStart)) {
                this.createSelectionOfTimeComponentInInput(selectionStart + 1);
            }
        }

        this.onChange(newTimeObj);
    };

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    onContainerClick() {
        this.focus();
    }

    onKeyDown(event: KeyboardEvent): void {
        if (this.isReadOnly) {
            return;
        }

        this.runDeferred();

        const keyCode = event.keyCode;

        if (isLetterKey(event) && !event.ctrlKey && !event.metaKey) {
            event.preventDefault();

            this.incorrectInput.emit();
        } else if (
            (hasModifierKey(event) && (isVerticalMovement(event) || isHorizontalMovement(event))) ||
            event.ctrlKey ||
            event.metaKey ||
            keyCode === TAB
        ) {
            noop();
        } else if (keyCode === SPACE) {
            this.spaceKeyHandler(event);
        } else if ([HOME, PAGE_UP].includes(keyCode)) {
            event.preventDefault();

            if (this.value()) {
                this.createSelectionOfTimeComponentInInput(0);
            } else {
                this.setSelection(0, 0);
            }
        } else if ([END, PAGE_DOWN].includes(keyCode)) {
            event.preventDefault();

            if (this.value()) {
                this.createSelectionOfTimeComponentInInput(this.viewValue.length);
            } else {
                const cleanLength = this.mask.getCleanLength(this.viewValue);

                this.setSelection(cleanLength, cleanLength);
            }
        } else if ([UP_ARROW, DOWN_ARROW].includes(keyCode)) {
            event.preventDefault();

            this.verticalArrowKeyHandler(keyCode);
        } else if ([LEFT_ARROW, RIGHT_ARROW].includes(keyCode)) {
            event.preventDefault();

            this.horizontalArrowKeyHandler(keyCode);
        } else if (/^[\d０-９]$/.test(event.key)) {
            event.preventDefault();

            this.insertDigit(event.key);
        } else if (keyCode === BACKSPACE) {
            event.preventDefault();

            this.handleBackspace();
        } else if (keyCode === DELETE) {
            event.preventDefault();

            this.handleDelete();
        } else if (/^\D$/.test(event.key)) {
            event.preventDefault();

            if (event.key === this.separator || event.key === '：') {
                this.handleSeparator();
            } else {
                this.incorrectInput.emit();
            }
        } else {
            this.defer(this.onInput);
        }
    }

    validate(control: AbstractControl): ValidationErrors | null {
        this.setControl(control);

        // Untracked, as `writeValue()`: a form control set from a consumer's `effect()` writes and validates on the
        // spot, and the state read on the way — `focused`, the value, the inputs — would make the effect run again.
        return this.validator ? untracked(() => this.validator!(control)) : null;
    }

    registerOnValidatorChange(fn: () => void): void {
        this.validatorOnChange = fn;
    }

    writeValue(value: D | null): void {
        untracked(() => this.setValue(value));
    }

    registerOnChange(fn: (value: D) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.disabled.set(isDisabled);
    }

    /** Takes a pasted or dropped text as the whole value; one that is not a time is rejected as a letter key is. */
    private replaceText(text: string): void {
        const newTimeObj = this.getDateFromTimeString(this.formatUserPaste(text));

        if (!newTimeObj) {
            if (text) this.incorrectInput.emit();

            return;
        }

        this.setValue(newTimeObj);
        this.onChange(newTimeObj);
    }

    private formatUserPaste(value: string) {
        if (value.match(AM_PM_FORMAT_REGEXP)) {
            return value;
        }

        const { hours, minutes, seconds } =
            value.match(/^(\D+)?(?<hours>\d+)?(\D+)?(\D+)?(?<minutes>\d+)?(\D+)?(\D+)?(?<seconds>\d+)?(\D+)?$/)
                ?.groups ?? {};

        if (!hours) {
            return value;
        }

        return this.replaceNumbers(
            [hours, minutes, seconds].map((group) => (group || '').padStart(2, '0')).join(this.separator)
        );
    }

    private formatUserInput(value: string): string {
        return this.replaceNumbers(this.replaceSymbols(value));
    }

    private hasPlaceholder(value: string): boolean {
        return this.mask.isMaskedValue(value) && this.mask.removePlaceholder(value) !== value;
    }

    private normalizeSeparator(value: string): string {
        return this.separator === ':' ? value : value.split(this.separator).join(':');
    }

    private replaceSymbols(value: string): string {
        let formattedValue: string = value;
        const normalized = this.normalizeSeparator(value);

        const match: RegExpMatchArray | null = normalized.match(
            /^(\d\d:){0,2}(?<number>[0-9])(?<symbol>\W)(:\d\d){0,2}$/
        );

        if (match?.groups) {
            const { number, symbol } = match.groups;

            formattedValue = value.replace(`${number}${symbol}`, `0${number}`);
        }

        return formattedValue;
    }

    private replaceNumbers(value: string): string {
        let formattedValue: string = value;
        const normalized = this.normalizeSeparator(value);

        const match: RegExpMatchArray | null = normalized.match(/^(?<hours>\d*):?(?<minutes>\d*):?(?<seconds>\d*)$/);

        if (match?.groups) {
            const { hours, minutes, seconds } = match.groups;

            if (hours) {
                formattedValue = formattedValue.replace(hours, this.normalizeTimePart(hours, HOURS_PER_DAY));
            }

            if (minutes) {
                formattedValue = formattedValue.replace(minutes, this.normalizeTimePart(minutes, MINUTES_PER_HOUR));
            }

            if (seconds) {
                formattedValue = formattedValue.replace(seconds, this.normalizeTimePart(seconds, SECONDS_PER_MINUTE));
            }
        }

        return formattedValue;
    }

    /** Clamps a time part to the allowed maximum and trims it to two digits */
    private normalizeTimePart(part: string, maxValue: number): string {
        if (part.length <= timePartLength && parseInt(part) <= maxValue) {
            return part;
        }

        return `${Math.min(parseInt(part), maxValue)}`.padStart(timePartLength, '0');
    }

    /** Checks whether the input is invalid based on the native validation. */
    private isBadInput(): boolean {
        const validity = (<HTMLInputElement>this.elementRef.nativeElement).validity;

        return validity && validity.badInput;
    }

    /** Whether the input renders no text, read from the element rather than from the last change detection. */
    private isEmpty(): boolean {
        return (!this.viewValue || this.viewValue === this.mask.template) && !this.isBadInput();
    }

    private spaceKeyHandler(event: KeyboardEvent) {
        event.preventDefault();

        if (this.value()) {
            let cursorPos = this.selectionStart ?? 0;

            const nextDividerPos: number = this.viewValue.indexOf(this.separator, cursorPos);

            cursorPos = nextDividerPos !== -1 ? nextDividerPos + this.separator.length : 0;

            this.createSelectionOfTimeComponentInInput(cursorPos);

            return;
        }

        const baseValue = this.viewValue || (this.focused() ? this.mask.template : '');
        const result = this.mask.insertSeparator(baseValue, [this.selectionStart ?? 0, this.selectionEnd ?? 0]);

        if (!result.rejected) {
            this.setViewValue(result.value);
            this.setSelection(result.selection[0], result.selection[1]);
            this.defer(this.onInput);
        }
    }

    private setTimeFormat(format: string): KbqDateTimeMask {
        this.mask = kbqCreateDateTimeMask(format, 'time', this.placeholder(), this.timeFormatPlaceholder);

        const firstSegment = this.mask.segments[0];
        const secondSegment = this.mask.segments[1];

        this.separator =
            firstSegment && secondSegment
                ? this.mask.template.slice(firstSegment.end, secondSegment.start) || ':'
                : ':';

        return this.mask;
    }

    private insertDigit(digit: string): void {
        const baseValue = this.viewValue || (this.focused() ? this.mask.template : '');
        const result = this.mask.insertDigit(baseValue, [this.selectionStart ?? 0, this.selectionEnd ?? 0], digit);

        if (result.rejected) {
            this.incorrectInput.emit();

            return;
        }

        this.setViewValue(result.value);
        this.setSelection(result.selection[0], result.selection[1]);
        this.defer(this.onInput);
    }

    private handleBackspace(): void {
        const baseValue = this.viewValue || (this.focused() ? this.mask.template : '');
        const result = this.mask.deleteBackward(baseValue, [this.selectionStart ?? 0, this.selectionEnd ?? 0]);

        this.setViewValue(result.value);
        this.setSelection(result.selection[0], result.selection[1]);
        this.defer(this.onInput);
    }

    private handleDelete(): void {
        const baseValue = this.viewValue || (this.focused() ? this.mask.template : '');
        const result = this.mask.deleteForward(baseValue, [this.selectionStart ?? 0, this.selectionEnd ?? 0]);

        this.setViewValue(result.value);
        this.setSelection(result.selection[0], result.selection[1]);
        this.defer(this.onInput);
    }

    private handleSeparator(): void {
        const baseValue = this.viewValue || (this.focused() ? this.mask.template : '');
        const result = this.mask.insertSeparator(baseValue, [this.selectionStart ?? 0, this.selectionEnd ?? 0]);

        if (result.rejected) {
            this.incorrectInput.emit();

            return;
        }

        this.setViewValue(result.value);

        const nextSegment = this.mask.getSegmentAt(result.selection[0]);

        if (this.mask.isComplete(result.value) && nextSegment && result.selection[0] === nextSegment.start) {
            this.setSelection(nextSegment.start, nextSegment.end);
        } else {
            this.setSelection(result.selection[0], result.selection[1]);
        }

        this.defer(this.onInput);
    }

    private handleNativeInput(event: Event): void {
        if (this.isReadOnly) {
            this.updateView();

            return;
        }

        if (
            this.isComposing ||
            (typeof InputEvent !== 'undefined' &&
                event instanceof InputEvent &&
                (event.isComposing || event.inputType === 'insertCompositionText'))
        ) {
            return;
        }

        const isNativeInputEvent =
            (typeof InputEvent !== 'undefined' && event instanceof InputEvent && !!event.inputType) ||
            event.type === 'compositionend';

        if (isNativeInputEvent) {
            this.runDeferred();

            const result = this.mask.normalizeInput(
                this.viewValue,
                [this.selectionStart ?? 0, this.selectionEnd ?? 0],
                this.focused()
            );

            if (result.rejected) {
                this.incorrectInput.emit();
            }

            this.setViewValue(result.value);

            if (this.focused()) {
                this.setSelection(result.selection[0], result.selection[1]);
            }

            this.onInput();

            return;
        }

        if (this.focused() && this.mask.isMaskedValue(this.viewValue)) {
            const result = this.mask.normalizeInput(
                this.viewValue,
                [this.selectionStart ?? 0, this.selectionEnd ?? 0],
                true
            );

            this.setViewValue(result.value);
            this.setSelection(result.selection[0], result.selection[1]);
            this.onInput();
        }
    }

    private isAtSegmentEnd(position: number): boolean {
        return this.mask.segments.some((segment) => position === segment.end);
    }

    /** Runs `work` on a timer, or earlier if the next key comes first. */
    private defer(work: () => void): void {
        const timer = setTimeout(() => {
            this.deferred.delete(timer);
            work();
        });

        this.deferred.set(timer, work);
    }

    /** Runs the work still waiting for its timer, including what that work defers in turn. */
    private runDeferred(): void {
        for (const [timer, work] of this.deferred) {
            clearTimeout(timer);
            this.deferred.delete(timer);
            work();
        }
    }

    private verticalArrowKeyHandler(keyCode: number): void {
        const value = this.value();

        if (!value) {
            return;
        }

        let changedTime: D | null = null;

        const newEditParams = this.getTimeEditMetrics(this.selectionStart as number);

        if (keyCode === UP_ARROW) {
            changedTime = this.incrementTime(value, newEditParams.modifiedTimePart);
        }

        if (keyCode === DOWN_ARROW) {
            changedTime = this.decrementTime(value, newEditParams.modifiedTimePart);
        }

        this.setValue(changedTime);

        this.setSelection(newEditParams.cursorStartPosition, newEditParams.cursorEndPosition);

        this.onChange(changedTime);
    }

    private fixEmptyDigit() {
        const hasEmptyDigit = this.viewValue
            .split(this.separator)
            .map((part) => part.length)
            .some((item) => !item);

        const value = this.value();

        if (hasEmptyDigit && value) {
            this.setValue(this.dateAdapter.clone(value));
        }
    }

    private horizontalArrowKeyHandler(keyCode: number): void {
        if (!this.value()) {
            const cleanLength = this.mask.getCleanLength(this.viewValue);
            const start = this.selectionStart ?? 0;
            const end = this.selectionEnd ?? 0;
            const nextPos =
                keyCode === LEFT_ARROW
                    ? start !== end
                        ? start
                        : Math.max(0, start - 1)
                    : start !== end
                      ? end
                      : Math.min(cleanLength, end + 1);

            this.setSelection(nextPos, nextPos);

            return;
        }

        // A key pressed before the previous one's selection has landed moves on from where that one goes.
        let cursorPos = this.pendingCaret?.start ?? (this.selectionStart as number);

        if (keyCode === LEFT_ARROW) {
            this.fixEmptyDigit();

            cursorPos = cursorPos === 0 ? this.viewValue.length : cursorPos - 1;
        } else if (keyCode === RIGHT_ARROW) {
            this.fixEmptyDigit();

            const nextDividerPos: number = this.viewValue.indexOf(this.separator, cursorPos);

            cursorPos = nextDividerPos !== -1 ? nextDividerPos + this.separator.length : 0;
        }

        this.createSelectionOfTimeComponentInInput(cursorPos);
    }

    private createSelectionOfTimeComponentInInput(cursorPos: number): void {
        const pendingCaret = { start: this.getTimeEditMetrics(cursorPos).cursorStartPosition };

        this.pendingCaret = pendingCaret;

        this.defer(() => {
            if (this.pendingCaret === pendingCaret) {
                this.pendingCaret = null;
            }

            const newEditParams = this.getTimeEditMetrics(cursorPos);

            this.setSelection(newEditParams.cursorStartPosition, newEditParams.cursorEndPosition);
        });
    }

    private incrementTime(dateVal: D, whatToIncrement: TimeParts = TimeParts.seconds): D {
        let hours = this.dateAdapter.getHours(dateVal);
        let minutes = this.dateAdapter.getMinutes(dateVal);
        let seconds = this.dateAdapter.getSeconds(dateVal);

        switch (whatToIncrement) {
            case TimeParts.hours:
                hours++;
                break;
            case TimeParts.minutes:
                minutes++;
                break;
            case TimeParts.seconds:
                seconds++;
                break;
            default:
        }

        if (seconds > SECONDS_PER_MINUTE) {
            seconds = 0;
        }

        if (minutes > MINUTES_PER_HOUR) {
            minutes = 0;
        }

        if (hours > HOURS_PER_DAY) {
            hours = 0;
        }

        return this.dateAdapter.createDateTime(
            this.dateAdapter.getYear(this.value()),
            this.dateAdapter.getMonth(this.value()),
            this.dateAdapter.getDate(this.value()),
            hours,
            minutes,
            seconds,
            this.dateAdapter.getMilliseconds(this.value())
        );
    }

    private decrementTime(dateVal: D, whatToDecrement: TimeParts = TimeParts.seconds): D {
        let hours = this.dateAdapter.getHours(dateVal);
        let minutes = this.dateAdapter.getMinutes(dateVal);
        let seconds = this.dateAdapter.getSeconds(dateVal);

        switch (whatToDecrement) {
            case TimeParts.hours:
                hours--;
                break;
            case TimeParts.minutes:
                minutes--;
                break;
            case TimeParts.seconds:
                seconds--;
                break;
            default:
        }

        if (seconds < 0) {
            seconds = SECONDS_PER_MINUTE;
        }

        if (minutes < 0) {
            minutes = MINUTES_PER_HOUR;
        }

        if (hours < 0) {
            hours = HOURS_PER_DAY;
        }

        return this.dateAdapter.createDateTime(
            this.dateAdapter.getYear(this.value()),
            this.dateAdapter.getMonth(this.value()),
            this.dateAdapter.getDate(this.value()),
            hours,
            minutes,
            seconds,
            this.dateAdapter.getMilliseconds(this.value())
        );
    }

    /**
     * Get params for arrow-keys (up/down) time value edit.
     *
     * @param cursorPosition Current cursor position in timeString
     */
    private getTimeEditMetrics(cursorPosition: number): {
        modifiedTimePart: TimeParts;
        cursorStartPosition: number;
        cursorEndPosition: number;
    } {
        const timeString: string = this.viewValue;
        let modifiedTimePart: TimeParts;
        let cursorStartPosition: number;
        let cursorEndPosition: number;

        const hoursIndex = 0;
        const minutesIndex = timeString.indexOf(this.separator, hoursIndex + 1);
        const secondsIndex =
            minutesIndex !== -1 ? timeString.indexOf(this.separator, minutesIndex + this.separator.length) : -1;

        if (secondsIndex !== -1 && cursorPosition > secondsIndex) {
            modifiedTimePart = TimeParts.seconds;
            cursorStartPosition = secondsIndex + this.separator.length;
            cursorEndPosition = timeString.length;
        } else if (minutesIndex !== -1 && cursorPosition > minutesIndex) {
            modifiedTimePart = TimeParts.minutes;
            cursorStartPosition = minutesIndex + this.separator.length;
            cursorEndPosition = secondsIndex > -1 ? secondsIndex : timeString.length;
        } else {
            modifiedTimePart = TimeParts.hours;
            cursorStartPosition = hoursIndex;
            cursorEndPosition = minutesIndex !== -1 ? minutesIndex : timeString.length;
        }

        return { modifiedTimePart, cursorStartPosition, cursorEndPosition };
    }

    /**
     * Create time string for displaying inside input element of UI
     */
    private getTimeStringFromDate(value: D | null): string {
        if (!value || !this.dateAdapter.isValid(value)) {
            return this.focused() && !this.isReadOnly && !this.disabled() ? this.mask.template : '';
        }

        return this.dateAdapter.format(value, this.timeInputFormat);
    }

    private getDateFromTimeString(timeString: string): D | null {
        if (!timeString) {
            return null;
        }

        const date = this.value() || this.dateAdapter.today();
        const normalizedTimeString = this.normalizeSeparator(timeString);

        const HMS = normalizedTimeString.match(HOURS_MINUTES_SECONDS_REGEXP);
        const HM = normalizedTimeString.match(HOURS_MINUTES_REGEXP);
        const H = normalizedTimeString.match(HOURS_ONLY_REGEXP);
        const amPm = normalizedTimeString.match(AM_PM_FORMAT_REGEXP);

        let hours: number;
        let minutes: number = 0;
        let seconds: number = 0;

        if (amPm) {
            hours = Number(amPm[1]);
            minutes = Number(amPm[2]);

            if (hours > hoursPerHalfDay) {
                return null;
            }

            // 12 opens its half of the day: 12 am is midnight and 12 pm is noon.
            hours = (hours % hoursPerHalfDay) + (/p/i.test(amPm[3] ?? '') ? hoursPerHalfDay : 0);
        } else if (HMS && this.isShortFormat) {
            hours = Number(HMS[1]);
            minutes = Number(HMS[2]);
            seconds = this.dateAdapter.getSeconds(date);
        } else if (HMS) {
            hours = Number(HMS[1]);
            minutes = Number(HMS[2]);
            seconds = Number(HMS[3]);
        } else if (HM) {
            hours = Number(HM[1]);
            minutes = Number(HM[2]);
        } else if (H) {
            hours = Number(H[1]);
        } else {
            return null;
        }

        const resultDate = this.dateAdapter.createDateTime(
            this.dateAdapter.getYear(date),
            this.dateAdapter.getMonth(date),
            this.dateAdapter.getDate(date),
            hours,
            minutes || 0,
            seconds || 0,
            this.dateAdapter.getMilliseconds(date)
        );

        return this.getValidDateOrNull(resultDate);
    }

    private parseValidator: ValidatorFn = (): ValidationErrors | null => {
        return this.focused() || this.isEmpty() || this.lastValueValid
            ? null
            : { [parseErrorKey]: { text: this.viewValue } };
    };

    private minValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
        const controlValue = this.getValidDateOrNull(this.dateAdapter.deserialize(control.value));

        const min = this.minDate();

        return !min || !controlValue || this.dateAdapter.compareDateTime(min, controlValue) <= 0
            ? null
            : { kbqTimepickerLowerThenMin: { min, actual: controlValue } };
    };

    private maxValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
        const controlValue = this.getValidDateOrNull(this.dateAdapter.deserialize(control.value));

        const max = this.maxDate();

        return !max || !controlValue || this.dateAdapter.compareDateTime(max, controlValue) >= 0
            ? null
            : { kbqTimepickerHigherThenMax: { max, actual: controlValue } };
    };

    private getValidDateOrNull(obj: any): D | null {
        return this.dateAdapter.isDateInstance(obj) && this.dateAdapter.isValid(obj) ? obj : null;
    }

    private setViewValue(value: string) {
        const element = this.elementRef.nativeElement;

        this.renderer.setProperty(element, 'value', value);
        // Right away: a form or a `[value]` binding writes after `ngDoCheck()` has run.
        this.emptyValue.set(this.isEmpty());

        // A paste or a model write replaces the whole value, and the offset the previous one was left
        // at has to go with it.
        kbqRevealSelection(element);
    }

    private setSelection(start: number, end: number): void {
        kbqSetSelectionRange(this.elementRef.nativeElement, start, end);
    }

    private updateView() {
        const value = this.value();

        this.setViewValue(this.getTimeStringFromDate(value));

        if (!value && this.focused() && !this.isReadOnly && !this.disabled()) {
            this.setSelection(0, 0);
        }
    }

    /** @docs-private */
    updateErrorState() {
        this.errorStateTracker.errorStateMatcher = this.errorStateMatcher();
        this.errorStateTracker.updateErrorState();
    }

    /** Takes a value from any source, re-rendering the element with it. */
    private setValue(value: D | null): void {
        const newValue = this.dateAdapter.deserialize(value);

        this.lastValueValid = !newValue || this.dateAdapter.isValid(newValue);

        this.valueState.set(this.getValidDateOrNull(newValue));

        this.updateView();
    }

    /**
     * A control emission is the raw form value, not the date `setValue` stores. The shared helper adapts it,
     * which keeps `value()` in the active zone while leaving the text alone: `writeValue` and the typed text
     * own it, and a model write made with `emitModelToViewChange: false` asks for exactly that.
     */
    private applyControlValue(value: unknown): void {
        // Untracked as a whole, not only the write: the adaptation reads the time zone signal, and a control
        // written from an `effect()` would otherwise make that effect depend on it.
        untracked(() => this.valueState.set(kbqAdaptControlDate(this.dateAdapter, value as D | null)));
    }

    private setControl(control: AbstractControl) {
        // `validate()` runs on every revalidation, so the same control arrives again: only a different one rebinds.
        if (this.control === control) return;

        this.controlSubscription.unsubscribe();

        this.control = control;

        this.controlSubscription = control.valueChanges
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((value) => this.applyControlValue(value));

        // `validate()` never runs for a disabled control, so this rebind waits until `ngDoCheck`. A write to the
        // control just dropped can land in that gap and leave `value()` on it. Apply this control's value now.
        this.applyControlValue(control.value);

        // @TODO resolve types
        this.errorStateTracker.ngControl = { control } as unknown as NgControl;
    }

    private validatorOnChange = () => {};
}
