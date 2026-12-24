import {
    BACKSPACE,
    DELETE,
    DOWN_ARROW,
    END,
    ESCAPE,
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
    EventEmitter,
    forwardRef,
    inject,
    InjectionToken,
    Injector,
    input,
    linkedSignal,
    NgZone,
    type OnChanges,
    type OnDestroy,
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
import { Subscription } from 'rxjs';
import {
    DateAdapter,
    ErrorStateMatcher,
    isHorizontalMovement,
    isLetterKey,
    isVerticalMovement,
    KBQ_DATE_FORMATS,
    KBQ_DATE_LOCALE,
    KBQ_DEFAULT_LOCALE_DATA_FACTORY,
    kbqAdaptControlDate,
    kbqCreateDateTimeMask,
    type KbqDateFormats,
    type KbqDatepickerLocaleConfiguration,
    type KbqDateTimeMask,
    KbqDateTimeMaskController,
    KbqDateTimezoneService,
    type KbqDeepPartial,
    KbqErrorStateTracker,
    kbqIsDateTimeMaskDigitKey,
    kbqLocaleConfigurationOverrideProvider,
    type KbqLocaleDataInput,
    KbqLocaleOverridesDirective,
    kbqRevealSelection,
    kbqSetSelectionRange,
    ruRULocaleData,
    validationTooltipHideDelay,
    validationTooltipShowDelay
} from '@koobiq/components/core';
import { KBQ_FORM_FIELD, KbqFormFieldControl } from '@koobiq/components/form-field';
import type { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import type { KbqCalendar } from './calendar.component';
import type { KbqDatepicker } from './datepicker.component';
import { injectRequiredDateAdapter } from './datepicker-errors';

enum DateParts {
    year = 'y',
    month = 'm',
    day = 'd'
}

export const MAX_YEAR = 9999;
const YEAR_LENGTH = 4;

/** Days in the longest month */
const MAX_DAYS_IN_MONTH = 31;

/** A one- or two-digit year below it falls in the current century, any other in the previous one */
const SHORT_YEAR_PIVOT = 30;

/** First year of the current century */
const CURRENT_CENTURY_START = 2000;

/** First year of the previous century */
const PREVIOUS_CENTURY_START = 1900;

/** Key of the error reported for text that is not a date */
const parseErrorKey = 'kbqDatepickerParse';

/** ASCII digits for parsers. Luxon formats some locales, such as `fa-IR`, with their own digits. */
function toAsciiDigits(text: string): string {
    return text
        .replace(/[０-９]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
        .replace(/[٠-٩]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x0660))
        .replace(/[۰-۹]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x06f0));
}

class DateDigit {
    maxDays = MAX_DAYS_IN_MONTH;
    maxMonth = 12;
    parse: (value: string) => number;

    get end(): number {
        return this.start + this.length;
    }

    get isDay(): boolean {
        return this.value === DateParts.day;
    }

    get isYear(): boolean {
        return this.value === DateParts.year;
    }

    get fullName(): 'date' | 'month' | 'year' {
        switch (this.value) {
            case DateParts.day:
                return 'date';
            case DateParts.month:
                return 'month';
            case DateParts.year:
                return 'year';
        }
    }

    constructor(
        public value: DateParts,
        public start: number,
        public length: number
    ) {
        if (value === DateParts.day) {
            this.parse = this.parseDay;
        } else if (value === DateParts.month) {
            this.parse = this.parseMonth;
        } else {
            this.parse = this.parseYear;
        }
    }

    private parseDay(value: string): number {
        const parsedValue: number = parseInt(toAsciiDigits(value));

        if (parsedValue === 0) {
            return 1;
        }

        if (parsedValue > this.maxDays) {
            return this.maxDays;
        }

        return parsedValue;
    }

    private parseMonth(value: string): number {
        const parsedValue: number = parseInt(toAsciiDigits(value));

        if (parsedValue === 0) {
            return 1;
        }

        if (parsedValue > this.maxMonth) {
            return this.maxMonth;
        }

        return parsedValue;
    }

    private parseYear(value: string): number {
        const parsedValue: number = parseInt(toAsciiDigits(value));

        if (parsedValue === 0) {
            return 1;
        }

        if (parsedValue > MAX_YEAR) {
            return parseInt(value.substring(0, YEAR_LENGTH));
        }

        return parsedValue;
    }
}

/** @docs-private */
export const KBQ_DATEPICKER_VALUE_ACCESSOR: any = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => KbqDatepickerInput),
    multi: true
};

/** @docs-private */
export const KBQ_DATEPICKER_VALIDATORS: any = {
    provide: NG_VALIDATORS,
    useExisting: forwardRef(() => KbqDatepickerInput),
    multi: true
};

/** default configuration of datepicker */
/** @docs-private */
export const KBQ_DATEPICKER_DEFAULT_LOCALE_CONFIGURATION = ruRULocaleData.datepicker;

/**
 * Date filter of an input that has none: every date passes.
 *
 * @internal
 */
export const acceptAnyDate = (): boolean => true;

/** The `datepicker` section of the shipped locale `localeId`, if the library ships one. */
const shippedDatepickerLocaleConfiguration = (localeId: string): KbqDatepickerLocaleConfiguration | undefined => {
    const shipped: KbqLocaleDataInput = KBQ_DEFAULT_LOCALE_DATA_FACTORY();
    const locale = shipped[localeId];

    // A shipped locale is complete, its sections included.
    return locale && !Array.isArray(locale) ? (locale.datepicker as KbqDatepickerLocaleConfiguration) : undefined;
};

/** The values of the token's own factory, told apart from strings an application provides for the token. */
const factoryDefaults = new WeakSet<KbqDatepickerLocaleConfiguration>();

/** Injection Token for providing configuration of datepicker */
/** @docs-private */
export const KBQ_DATEPICKER_LOCALE_CONFIGURATION = new InjectionToken<KbqDatepickerLocaleConfiguration>(
    'KbqDatepickerLocaleConfiguration',
    {
        factory: () => {
            // A copy: the shipped section itself may also be provided on purpose.
            const configuration = {
                ...(shippedDatepickerLocaleConfiguration(inject(KBQ_DATE_LOCALE)) ??
                    KBQ_DATEPICKER_DEFAULT_LOCALE_CONFIGURATION)
            };

            factoryDefaults.add(configuration);

            return configuration;
        }
    }
);

/** The default strings of one input. */
const KBQ_DATEPICKER_INPUT_LOCALE_CONFIGURATION = new InjectionToken<KbqDatepickerLocaleConfiguration>(
    'KbqDatepickerInputLocaleConfiguration'
);

/**
 * Unless strings are provided for the token, those of the format the input parses: the token's own default resolves
 * in the root injector, which knows only the date locale of the application, not the date adapter of the input.
 */
const datepickerInputLocaleConfiguration = (): KbqDatepickerLocaleConfiguration => {
    const configuration = inject(KBQ_DATEPICKER_LOCALE_CONFIGURATION);
    const adapter = inject(DateAdapter, { optional: true });

    if (!factoryDefaults.has(configuration) || !adapter?.config) return configuration;

    const format: string = inject(KBQ_DATE_FORMATS, { optional: true })?.dateInput || adapter.config.dateInput;
    // The shipped placeholders name the locale's own format, lower-cased and translated.
    const shipped = format === adapter.config.dateInput && shippedDatepickerLocaleConfiguration(adapter.config.name);

    return shipped || { placeholder: format.toLowerCase() };
};

/**
 * Utility provider for `KBQ_DATEPICKER_LOCALE_CONFIGURATION`. Only the strings you pass are overridden; the rest
 * keep following the active locale.
 */
export const kbqDatepickerLocaleConfigurationProvider = (
    configuration: KbqDeepPartial<KbqDatepickerLocaleConfiguration>
): Provider => kbqLocaleConfigurationOverrideProvider('datepicker', configuration);

/** @deprecated Use {@link KBQ_DATEPICKER_DEFAULT_LOCALE_CONFIGURATION}. Will be removed in 22.0.0. */
export const KBQ_DATEPICKER_DEFAULT_CONFIGURATION = KBQ_DATEPICKER_DEFAULT_LOCALE_CONFIGURATION;
/** @deprecated Use {@link KBQ_DATEPICKER_LOCALE_CONFIGURATION}. Will be removed in 22.0.0. */
export const KBQ_DATEPICKER_CONFIGURATION = KBQ_DATEPICKER_LOCALE_CONFIGURATION;

/**
 * An event used for datepicker input and change events. We don't always have access to a native
 * input or change event because the event may have been triggered by the user clicking on the
 * calendar popup. For consistency, we always use KbqDatepickerInputEvent instead.
 */
export class KbqDatepickerInputEvent<D> {
    /** The new value for the target datepicker input. */
    value: D | null;

    constructor(
        /** Reference to the datepicker input component that emitted the event. */
        public target: KbqDatepickerInput<D>,
        /** Reference to the native input element associated with the datepicker input. */
        public targetElement: HTMLElement
    ) {
        this.value = this.target.value();
    }
}

let uniqueComponentIdSuffix = 0;

interface DateTimeObject {
    year: number;
    month: number;
    date: number;
    hours: number;
    minutes: number;
    seconds: number;
    milliseconds: number;
}

/** Directive used to connect an input to a KbqDatepicker. */
@Directive({
    selector: 'input[kbqDatepicker], input[kbqCalendar]',
    providers: [
        KBQ_DATEPICKER_VALUE_ACCESSOR,
        KBQ_DATEPICKER_VALIDATORS,
        { provide: KbqFormFieldControl, useExisting: KbqDatepickerInput },
        { provide: KBQ_DATEPICKER_INPUT_LOCALE_CONFIGURATION, useFactory: datepickerInputLocaleConfiguration }
    ],
    host: {
        class: 'kbq-input kbq-datepicker',
        '[attr.id]': 'id()',
        '[attr.placeholder]': 'readonly() ? null : placeholder()',
        '[attr.required]': 'required() || null',
        '[attr.disabled]': 'disabled() || null',
        '[attr.min]': 'min ? toISO8601(min) : null',
        '[attr.max]': 'max ? toISO8601(max) : null',
        '[attr.autocomplete]': '"off"',
        '(paste)': 'onPaste($event)',
        '(drop)': 'onDrop($event)',
        '(dragstart)': 'draggingOwnText = true',
        '(dragend)': 'draggingOwnText = false',
        '(change)': 'onChange()',
        '(focus)': 'focusChanged(true)',
        '(blur)': 'onBlur()',
        '(keydown)': 'onKeyDown($event)'
    },
    // Covers the strings this input renders itself. The calendar is created through `<kbq-datepicker>`, a
    // sibling of this element rather than a descendant, so it carries its own — bind `[localeOverrides]`
    // there for the pop-up, or put a carrier on an element enclosing both.
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqDatepickerInput'
})
export class KbqDatepickerInput<D>
    implements KbqFormFieldControl<D>, ControlValueAccessor, Validator, OnChanges, OnDestroy, DoCheck, AfterContentInit
{
    elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);
    private readonly renderer = inject(Renderer2);
    private readonly ngZone = inject(NgZone);
    private readonly timezoneService = inject(KbqDateTimezoneService);
    private readonly dateFormats = inject<KbqDateFormats>(KBQ_DATE_FORMATS, { optional: true });

    /** @docs-private */
    protected readonly formField = inject(KBQ_FORM_FIELD, { optional: true, host: true });
    protected readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'datepicker',
        KBQ_DATEPICKER_INPUT_LOCALE_CONFIGURATION
    );
    private readonly injector = inject(Injector);
    private readonly destroyRef = inject(DestroyRef);

    private readonly errorStateTracker = new KbqErrorStateTracker(
        inject(ErrorStateMatcher),
        // update ngControl later, so it will be initialized
        null,
        inject(FormGroupDirective, { optional: true }),
        inject(NgForm, { optional: true })
    );
    private readonly focusedValue = signal(false);
    private ngControlDirective: NgControl | null | undefined;

    readonly adapter: DateAdapter<D> = injectRequiredDateAdapter<D>();

    /** Whether the input is in an error state. */
    readonly errorState = this.errorStateTracker.errorState;
    controlType: string = 'datepicker';

    /** Whether the input has focus. */
    readonly focused = this.focusedValue.asReadonly();
    /** Object used to control when error messages are shown. */
    readonly errorStateMatcher = input<ErrorStateMatcher>();

    /** @docs-private */
    readonly placeholderInput = input<string | undefined>(undefined, { alias: 'placeholder' });

    /** Whether the input is required. */
    readonly required = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly kbqDatepickerInput = input<KbqDatepicker<D> | undefined>(undefined, { alias: 'kbqDatepicker' });

    /** @docs-private */
    readonly kbqCalendarInput = input<KbqCalendar<D> | undefined>(undefined, { alias: 'kbqCalendar' });

    /** @docs-private */
    readonly kbqDatepickerFilterInput = input<((date: D | null) => boolean) | undefined>(undefined, {
        alias: 'kbqDatepickerFilter'
    });

    /** @docs-private */
    readonly valueInput = input<D | null | undefined>(undefined, { alias: 'value' });

    private readonly valueState = signal<D | null>(null);
    private controlSubscription = Subscription.EMPTY;

    datepicker: KbqDatepicker<D> | undefined;
    calendar: KbqCalendar<D> | undefined;

    /** The filter set with `[kbqDatepickerFilter]`. Defaults to one that passes every date. */
    dateFilter: (date: D | null) => boolean = acceptAnyDate;

    /** Emits when the value changes (either due to user input or programmatic change). */
    valueChange = new EventEmitter<D | null>();

    /** Emits when the disabled state has changed */
    disabledChange = new EventEmitter<boolean>();

    /** Placeholder of the input. Defaults to the localized date pattern. */
    readonly placeholder = computed(() => this.placeholderInput() || this.localeConfiguration().placeholder);

    /**
     * The date the input holds: set with `[value]`, by the form control, by typing and by the calendar. The model
     * value is adapted to the active zone, while the rendered text is owned by `writeValue` and by typing — a
     * write made with `emitModelToViewChange: false` updates this signal without rewriting the text, and
     * `(valueChange)` is not emitted for it.
     */
    readonly value = this.valueState.asReadonly();

    /** @docs-private */
    readonly minInput = input<D | null | undefined>(undefined, { alias: 'min' });

    /** @docs-private */
    readonly maxInput = input<D | null | undefined>(undefined, { alias: 'max' });

    /** @docs-private */
    readonly disabledInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    private _min: D | null = null;
    private _max: D | null = null;

    /** Whether the datepicker-input is disabled. Also set by the bound form control. */
    readonly disabled = linkedSignal(() => this.disabledInput());

    /**
     * Whether the input is read-only: its value can be selected and copied, but not changed, and the calendar
     * does not open. A read-only input shows no placeholder. Defaults to `false`.
     */
    readonly readonly = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly idInput = input<string | undefined>(undefined, { alias: 'id' });

    /** @docs-private */
    readonly kbqValidationTooltipInput = input<KbqTooltipTrigger | undefined>(undefined, {
        alias: 'kbqValidationTooltip'
    });

    readonly incorrectInput = output<void>();

    /** Emits when a `change` event is fired on this `<input>`. */
    readonly dateChange = output<KbqDatepickerInputEvent<D>>();

    /** Emits when an `input` event is fired on this `<input>`. */
    readonly dateInput = output<KbqDatepickerInputEvent<D>>();

    private readonly emptyValue = signal(true);

    /** Unique id of the element, generated when not provided. */
    readonly id = computed(() => this.idInput() || this.uid);

    /** Whether the input renders no text. */
    readonly empty = this.emptyValue.asReadonly();

    private control: AbstractControl | undefined;
    private readonly uid = `kbq-datepicker-input-${uniqueComponentIdSuffix++}`;
    private datepickerSubscription = Subscription.EMPTY;

    /** Whether the last value set on the input was valid. */
    private lastValueValid = false;

    /** The combined form control validator for this input. */
    private readonly validator: ValidatorFn | null;
    private separator = '';
    private firstDigit: DateDigit | null = null;
    private secondDigit: DateDigit | null = null;
    private thirdDigit: DateDigit | null = null;
    private separatorPositions: number[] = [];
    private mask: KbqDateTimeMask;
    private readonly maskController: KbqDateTimeMaskController;

    /** Last complete value, kept while an incomplete mask edit has cleared the form value. */
    private editBase: D | null = null;
    private textAtFocus = '';
    private valueAtFocus: D | null = null;
    private dateChangeFromBlur = false;
    private notifiedDateChange = false;

    /** Work the keys left to timers, in the order the timers run. */
    private readonly deferred = new Map<ReturnType<typeof setTimeout>, () => void>();

    /**
     * Whether a drag started in this field, so that its drop here is the field's own text.
     *
     * @docs-private
     */
    protected draggingOwnText = false;

    /** The datepicker that this input is associated with. */
    set kbqDatepicker(value: KbqDatepicker<D>) {
        if (!value) {
            return;
        }

        this.datepicker = value;
        this.datepicker.registerInput(this);
        this.datepickerSubscription.unsubscribe();

        this.datepickerSubscription = this.datepicker.selectedChanged.subscribe((selected: D) => {
            const newValue = this.saveTimePart(selected);

            this.setValue(newValue);
            this.cvaOnChange(newValue);
            this.onTouched();
            this.dateChange.emit(new KbqDatepickerInputEvent(this, this.elementRef.nativeElement));
            this.notifiedDateChange = true;
        });
    }

    /** The calendar that this input is associated with. */
    set kbqCalendar(value: KbqCalendar<D>) {
        if (!value) {
            return;
        }

        this.calendar = value;
        this.calendar.registerInput(this);
    }

    /** Function that can be used to filter out dates within the datepicker. `undefined` removes the filter. */
    set kbqDatepickerFilter(value: ((date: D | null) => boolean) | undefined) {
        this.dateFilter = value ?? acceptAnyDate;
        this.validatorOnChange();
    }

    /**
     * The minimum valid date. Drives validation only — including dates typed or pasted into the
     * input — and reports `kbqDatepickerMin`. The calendar is restricted separately, by `minDate`
     * on the associated `<kbq-datepicker>`.
     *
     * Compared down to the millisecond, not by calendar day: the input keeps the time part of the
     * value it parses, and the comparison is made on wall-clock components rather than on absolute
     * time.
     */
    get min(): D | null {
        return this._min;
    }

    set min(value: D | null) {
        this._min = this.getValidDateOrNull(this.adapter.deserialize(value));
        this.validatorOnChange();
    }

    /**
     * The maximum valid date. Drives validation only — including dates typed or pasted into the
     * input — and reports `kbqDatepickerMax`. The calendar is restricted separately, by `maxDate`
     * on the associated `<kbq-datepicker>`.
     *
     * Compared down to the millisecond, not by calendar day: the input keeps the time part of the
     * value it parses, so an upper bound meant to include its whole day has to be the end of that
     * day.
     */
    get max(): D | null {
        return this._max;
    }

    set max(value: D | null) {
        this._max = this.getValidDateOrNull(this.adapter.deserialize(value));
        this.validatorOnChange();
    }

    set kbqValidationTooltip(tooltip: KbqTooltipTrigger) {
        if (!tooltip) {
            return;
        }

        tooltip.enterDelay = validationTooltipShowDelay;
        tooltip.trigger = 'manual';

        tooltip.initListeners();

        this.incorrectInput.subscribe(() => {
            if (tooltip.isOpen) {
                return;
            }

            tooltip.show();

            setTimeout(() => tooltip.hide(), validationTooltipHideDelay);
        });
    }

    get viewValue(): string {
        return this.elementRef.nativeElement.value;
    }

    get ngControl(): any {
        return this.control;
    }

    get isReadOnly(): boolean {
        return this.elementRef.nativeElement.readOnly;
    }

    get dateInputFormat(): string {
        return this.dateFormats?.dateInput || this.adapter.config.dateInput;
    }

    private get readyForParse(): boolean {
        return !!(this.firstDigit && this.secondDigit && this.thirdDigit);
    }

    private get selectionStart(): number | null {
        return this.elementRef.nativeElement.selectionStart;
    }

    private get selectionEnd(): number | null {
        return this.elementRef.nativeElement.selectionEnd;
    }

    constructor() {
        this.validator = Validators.compose([
            this.parseValidator,
            this.minValidator,
            this.maxValidator,
            this.filterValidator
        ]);

        this.mask = this.setFormat(this.dateInputFormat);

        this.maskController = new KbqDateTimeMaskController(this.mask, {
            element: this.elementRef.nativeElement,
            renderer: this.renderer,
            ngZone: this.ngZone,
            isFocused: () => this.focused(),
            isReadOnly: () => this.isReadOnly,
            isDisabled: () => this.disabled(),
            setViewValue: (value) => this.setViewValue(value),
            setSelection: (start, end) => this.setSelection(start, end),
            onInput: () => this.onInput(),
            onIncorrectInput: () => this.incorrectInput.emit(),
            restoreReadOnly: () => this.formatValue(this.value()),
            defer: (work) => this.defer(work),
            runDeferred: () => this.runDeferred()
        });
        const detachMask = this.maskController.attach();

        this.destroyRef.onDestroy(() => {
            detachMask();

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

        let wasDisabled = false;

        effect(() => {
            const disabled = this.disabled();

            untracked(() => {
                if (disabled !== wasDisabled) {
                    wasDisabled = disabled;
                    this.disabledChange.emit(disabled);
                }

                const element = this.elementRef.nativeElement;

                if (disabled) {
                    // Commit touched and an `updateOn: 'blur'` value before the programmatic blur.
                    // onBlur skips both once focus is already cleared.
                    if (this.focused()) {
                        this.onBlur();
                    } else {
                        this.focusedValue.set(false);
                    }

                    // We need to null check the `blur` method, because it's undefined during SSR.
                    if (element.blur) {
                        // Normally, native input elements automatically blur if they turn disabled. This behavior
                        // is problematic, because it would mean that it triggers another change detection cycle,
                        // which then causes a changed after checked error if the input element was focused before.
                        element.blur();
                    }

                    this.maskController.resetHistory();
                    this.maskController.stripPlaceholder();
                }
            });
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
                    this.maskController.resetHistory();
                    this.maskController.stripPlaceholder();
                });
            } else {
                untracked(() => {
                    if (this.focused() && !this.disabled()) {
                        this.maskController.applyOnFocus();
                    }
                });
            }
        });

        let prevFormat = this.dateInputFormat;
        let prevPlaceholder = this.placeholder();
        let prevLocalePlaceholder = this.localeConfiguration().placeholder;

        effect(() => {
            this.localeConfiguration();
            // The template localizes its segment characters from the placeholder, so a new one
            // has to rebuild the mask even when the format itself stays the same.
            this.placeholderInput();

            // The date adapter follows the same locale, so its input format may have changed with it: the
            // digit layout and the mask template have to be re-derived and the rendered value re-formatted.
            // An empty focused input updates its template; an unfocused one stays empty so native `required`
            // and placeholder rendering remain intact. Partial digits are preserved in the new mask.
            untracked(() => {
                const nextFormat = this.dateInputFormat;
                const nextPlaceholder = this.placeholder();
                const nextLocalePlaceholder = this.localeConfiguration().placeholder;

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

                this.setFormat(nextFormat);

                const isEditable = this.focused() && !this.isReadOnly && !this.disabled();

                if (value === null && digits.length > 0) {
                    const nextClean = this.mask.getCleanValue(digits);
                    const nextDisplay = isEditable ? this.mask.applyPlaceholder(nextClean) : nextClean;

                    this.setViewValue(nextDisplay, false);

                    if (isEditable) {
                        this.setSelection(nextClean.length, nextClean.length);
                    }

                    this.readViewValue();
                } else if (value === null && isEditable && cleanValue === '') {
                    this.setViewValue(this.mask.template, false);
                    this.setSelection(0, 0);
                } else if (value) {
                    this.setValue(value);
                }
            });
        });

        this.timezoneService.changes.pipe(takeUntilDestroyed()).subscribe(() => {
            // The rendered text names a wall clock in the zone it was formatted in. Left as it is, the
            // next keystroke re-parses it against the new zone and emits a different instant. Only a
            // complete value, as above.
            const value = this.valueState();

            if (value) this.setValue(value);
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        // Not in an effect, which runs too late: `min`, `max` and the filter revalidate the form control before the
        // template reads its errors.
        if (changes['kbqDatepickerInput']) {
            const datepicker = this.kbqDatepickerInput();

            if (datepicker !== undefined) this.kbqDatepicker = datepicker;
        }

        if (changes['kbqCalendarInput']) {
            const calendar = this.kbqCalendarInput();

            if (calendar !== undefined) this.kbqCalendar = calendar;
        }

        // A bound `undefined` is handed over too: it removes the filter.
        if (changes['kbqDatepickerFilterInput']) this.kbqDatepickerFilter = this.kbqDatepickerFilterInput();

        if (changes['minInput']) this.min = this.minInput() ?? null;

        if (changes['maxInput']) this.max = this.maxInput() ?? null;

        if (changes['kbqValidationTooltipInput']) {
            const tooltip = this.kbqValidationTooltipInput();

            if (tooltip !== undefined) this.kbqValidationTooltip = tooltip;
        }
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

    ngOnDestroy() {
        this.datepickerSubscription.unsubscribe();
        this.valueChange.complete();
        this.disabledChange.complete();
    }

    onContainerClick() {
        this.focus();
    }

    focus(): void {
        this.elementRef.nativeElement.focus();
    }

    focusChanged(isFocused: boolean): void {
        if (isFocused !== this.focused()) {
            this.focusedValue.set(isFocused);
            this.onTouched();

            if (isFocused) {
                this.textAtFocus = this.mask.removePlaceholder(this.viewValue);
                this.valueAtFocus = this.value();
                this.maskController.applyOnFocus();
            }
        }
    }

    /**
     * Called when the control is blurred. Needed to properly implement `ControlValueAccessor`.
     *
     * @docs-private
     */
    onTouched = () => {};

    /** @docs-private */
    registerOnValidatorChange(fn: () => void): void {
        this.validatorOnChange = fn;
    }

    /** @docs-private */
    validate(control: AbstractControl): ValidationErrors | null {
        this.setControl(control);

        // Untracked, as `writeValue()`: a form control set from a consumer's `effect()` writes and validates on the
        // spot, and the state read on the way — `focused`, the value — would make the effect run again.
        return this.validator ? untracked(() => this.validator!(control)) : null;
    }

    // Implemented as part of ControlValueAccessor.
    writeValue(value: D): void {
        // A programmatic write is the new baseline: an old edit must not be restorable over it with Ctrl+Z.
        this.maskController.resetHistory();
        untracked(() => this.setValue(value));
    }

    // Implemented as part of ControlValueAccessor.
    registerOnChange(fn: (value: any) => void): void {
        this.cvaOnChange = fn;
    }

    // Implemented as part of ControlValueAccessor.
    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    // Implemented as part of ControlValueAccessor.
    setDisabledState(isDisabled: boolean): void {
        this.disabled.set(isDisabled);
    }

    onKeyDown(event: KeyboardEvent): void {
        if (this.isReadOnly || event.isComposing || event.keyCode === 229) {
            return;
        }

        // Keys from a scanner, an autotype or a busy page arrive before the timers the previous ones set. Run that
        // work first, so that each key acts on the value and selection a slower typist's would.
        this.runDeferred();

        const keyCode = event.keyCode;

        if (this.isLetterKey(event)) {
            event.preventDefault();

            this.incorrectInput.emit();
        } else if (this.isKeyForOpen(event)) {
            event.preventDefault();

            this.datepicker?.open();
        } else if (this.isKeyForClose(event)) {
            // Consumed only when there is a calendar to close, so a dialog around the input still takes the key.
            if (!this.datepicker?.opened) return;

            event.preventDefault();

            this.datepicker.close();
        } else if (keyCode === TAB) {
            this.datepicker?.close(false);
        } else if (this.isKeyForByPass(event)) {
            return;
        } else if (keyCode === SPACE) {
            this.spaceKeyHandler(event);
        } else if ([UP_ARROW, DOWN_ARROW].includes(keyCode)) {
            event.preventDefault();

            this.verticalArrowKeyHandler(keyCode);
        } else if ([LEFT_ARROW, RIGHT_ARROW, HOME, PAGE_UP, END, PAGE_DOWN].includes(keyCode)) {
            event.preventDefault();

            this.changeCaretPosition(keyCode);
        } else if (kbqIsDateTimeMaskDigitKey(event.key)) {
            event.preventDefault();

            this.maskController.insertDigit(event.key);
        } else if (keyCode === BACKSPACE) {
            event.preventDefault();

            this.maskController.handleBackspace();
        } else if (keyCode === DELETE) {
            event.preventDefault();

            this.maskController.handleDelete();
        } else if (/^\D$/.test(event.key)) {
            event.preventDefault();

            if (this.maskController.isSeparatorKey(event.key, this.separator)) {
                this.maskController.handleSeparator();
            } else {
                this.incorrectInput.emit();
            }
        } else {
            this.defer(this.onInput);
        }
    }

    onInput = () => {
        // A fresh user edit invalidates an earlier calendar-pick notification: blur must emit the new value.
        this.notifiedDateChange = false;

        if (this.readViewValue() || !this.mask.isComplete(this.viewValue)) {
            return;
        }

        this.control?.updateValueAndValidity();
    };

    parseOnBlur = (): any => {
        this.normalizeViewDigits();

        if (!this.viewValue || !this.readyForParse) {
            return null;
        }

        const date: DateTimeObject = this.getDefaultValue();

        const viewDigits: string[] = this.viewValue
            .split(this.separator)
            .map((value: string) => value)
            .filter((value) => value);

        const [firsViewDigit = '', secondViewDigit = '', thirdViewDigit = ''] = viewDigits;

        // A text that fails here is reported by `onBlur()` unless the next parse takes it.
        if (viewDigits.length !== 3 || viewDigits.some((part) => !/^\d+$/.test(part))) {
            this.lastValueValid = false;
            this.valueState.set(null);

            return null;
        }

        date[this.firstDigit!.fullName] = this.firstDigit!.parse(firsViewDigit);
        date[this.secondDigit!.fullName] = this.secondDigit!.parse(secondViewDigit);
        date[this.thirdDigit!.fullName] = this.thirdDigit!.parse(thirdViewDigit);

        const [digitWithYear, viewDigitWithYear] = [this.firstDigit, this.secondDigit, this.thirdDigit].reduce(
            (acc: any, digit, i) => (digit!.value === DateParts.year ? [digit, viewDigits[i]] : acc),
            []
        );

        if (viewDigitWithYear.length < 3) {
            // From the text rather than `date.year`: the year part reads `00` as 1.
            date.year = this.expandShortYear(parseInt(viewDigitWithYear));
        } else if (viewDigitWithYear.length < digitWithYear.length) {
            this.lastValueValid = false;
            this.valueState.set(null);

            return null;
        }

        const newTimeObj = this.createDateTime(date);

        if (!newTimeObj) {
            this.lastValueValid = false;
            this.valueState.set(null);

            return null;
        }

        /* Check if the number of days entered does not match the entered month */
        if (!this.getValidDateOrNull(newTimeObj)) {
            return null;
        }

        this.lastValueValid = !!newTimeObj;

        this.setViewValue(this.getTimeStringFromDate(newTimeObj, this.dateInputFormat), true);

        this.updateValue(newTimeObj);
    };

    onChange() {
        if (this.dateChangeFromBlur) {
            this.dateChangeFromBlur = false;

            return;
        }

        // Native `change` precedes `blur`: mark the notification before it runs so blur does not emit twice.
        this.notifiedDateChange = true;

        setTimeout(() => {
            this.dateChange.emit(new KbqDatepickerInputEvent(this, this.elementRef.nativeElement));
        });
    }

    /** Handles blur events on the input. */
    onBlur() {
        this.runDeferred();

        const wasFocused = this.focused();
        const reportedText = this.control?.getError(parseErrorKey)?.text ?? '';

        // `focused` goes first, as the validators read it, and `onTouched` last: it is what commits the
        // value of a control with `updateOn: 'blur'`, and whatever is emitted after it waits for the next blur.
        this.focusedValue.set(false);

        // Text a read-only field happens to hold cannot be the user's edit: an undo, an IME or an autofill
        // on it changes neither the value nor the control state. It is redrawn from the value, because the
        // field can no longer be corrected: what the user sees and copies has to be what the form holds.
        if (this.isReadOnly) {
            this.formatValue(this.value());

            if (wasFocused) this.onTouched();

            return;
        }

        const cleanViewValue = this.mask.removePlaceholder(this.viewValue);

        if (cleanViewValue !== this.viewValue) {
            this.setViewValue(cleanViewValue);
        }

        // A text the form already knows is not a date: parsing it again would only restart its async validators.
        if (!reportedText || reportedText !== this.viewValue) {
            this.parseOnBlur();
            this.readViewValue();

            // Text that is not a date reaches the element without a keydown: an undo, an IME, autofill.
            // Leaving an empty input should not dirty the control. An edit of an already-null value still
            // has to, or an unsaved-change guard never sees it.
            const formAlreadyNull = this.control ? this.control.value == null : this.value() === null;
            const textEdited = this.mask.removePlaceholder(this.viewValue) !== this.textAtFocus;

            if (!this.lastValueValid && !this.isEmpty() && (textEdited || !formAlreadyNull)) {
                this.valueState.set(null);
                this.cvaOnChange(null);
            }
        }

        if (!this.notifiedDateChange && !this.adapter.sameDate(this.valueAtFocus, this.value())) {
            this.dateChangeFromBlur = true;
            this.notifiedDateChange = true;
            setTimeout(() => {
                this.dateChangeFromBlur = false;
                this.dateChange.emit(new KbqDatepickerInputEvent(this, this.elementRef.nativeElement));
            });
        }

        this.notifiedDateChange = false;

        if (this.value() === null) {
            this.editBase = null;
        }

        if (wasFocused) this.onTouched();
    }

    onPaste(event: ClipboardEvent): void {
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

        // A part dragged within the field would be read as the whole date. A disabled or read-only field is only
        // reached when an ancestor accepts the drop.
        if (this.draggingOwnText || this.disabled() || this.isReadOnly) return;

        this.focus();
        // Not left to the focus: a window that is not active, where a drag from another one ends, fires none.
        this.onTouched();

        this.replaceText(event.dataTransfer?.getData('text') ?? '');
    }

    toISO8601(value: D): string {
        return this.adapter.toIso8601(value);
    }

    /** Refreshes the error state of the input. */
    updateErrorState() {
        this.errorStateTracker.errorStateMatcher = this.errorStateMatcher();
        this.errorStateTracker.updateErrorState();
    }

    /** Returns the ElementRef of the formField if it exists; otherwise, returns the ElementRef of the input. */
    getOrigin(): ElementRef {
        return this.formField ? this.formField.getConnectedOverlayOrigin() : this.elementRef;
    }

    /** Parses the rendered text as typing does, taking the date it holds. Returns whether there was one. */
    private readViewValue(): boolean {
        this.normalizeViewDigits();

        const selectionStart = this.selectionStart ?? 0;
        const selectionEnd = this.selectionEnd ?? 0;
        const cursorPosition = this.correctedCursorPosition();

        if (!this.mask.isComplete(this.viewValue)) {
            const rendered = this.acceptRenderedDate(this.viewValue);

            if (rendered) {
                this.lastValueValid = true;
                this.updateValue(rendered);

                return true;
            }

            this.lastValueValid = false;
            this.updateValue(null as D);

            return false;
        }

        const newTimeObj = this.getDateFromString(this.viewValue);

        this.lastValueValid = !!newTimeObj;

        if (!newTimeObj) {
            if (!this.viewValue) {
                this.updateValue(null as D);
            }

            return false;
        }

        // A partially overwritten segment still looks complete. Rewriting the text now would clamp the day
        // to the intermediate month before the next digit arrives; the form value still follows the text.
        if (!this.isMidSegmentEdit()) {
            this.setViewValue(this.getTimeStringFromDate(newTimeObj, this.dateInputFormat), true);

            if (selectionStart === selectionEnd && this.isAtSegmentEnd(cursorPosition)) {
                this.selectNextDigitByCursor(cursorPosition);
            }
        }

        this.updateValue(newTimeObj);

        return true;
    }

    /** A caret inside a segment that still has a digit to come. Cross-segment clamping waits for that digit. */
    private isMidSegmentEdit(): boolean {
        const start = this.selectionStart ?? 0;
        const end = this.selectionEnd ?? 0;

        if (start !== end) {
            return false;
        }

        const segment = this.mask.getSegmentAt(start);

        return !!segment && start > segment.start && start < segment.end;
    }

    /**
     * A `d.M.yyyy` mask is one digit wide, while the adapter renders `24.12.2024`. Accept that text
     * instead of clearing a value the field itself just showed.
     */
    private acceptRenderedDate(text: string): D | null {
        if (!this.readyForParse || !this.mask.segments.some((segment) => segment.end - segment.start === 1)) {
            return null;
        }

        const parts = text.split(this.separator);

        if (parts.length !== 3) {
            return null;
        }

        const digits = [this.firstDigit, this.secondDigit, this.thirdDigit];

        for (let i = 0; i < 3; i++) {
            const digit = digits[i];
            const part = parts[i];

            if (!digit || !part || !/^\d+$/.test(toAsciiDigits(part))) {
                return null;
            }

            const width = digit.isYear ? digit.length : Math.max(digit.length, 2);

            if (part.length < digit.length || part.length > width) {
                return null;
            }
        }

        return this.getDateFromIncompleteString(parts.join(this.separator));
    }

    private normalizeViewDigits(): void {
        const ascii = toAsciiDigits(this.viewValue);

        if (ascii !== this.viewValue) {
            this.setViewValue(ascii);
        }
    }

    /** Takes a pasted or dropped text as the whole value; one that is not a date is rejected as a letter key is. */
    private replaceText(text: string): void {
        // Punctuation around the date comes along when it is copied out of a sentence or brackets.
        const newTimeObj = this.readPastedDate(text.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, ''));

        if (!newTimeObj) {
            if (text.trim()) this.incorrectInput.emit();

            return;
        }

        this.lastValueValid = true;
        this.setViewValue(this.getTimeStringFromDate(newTimeObj, this.dateInputFormat));

        this.notifiedDateChange = false;
        this.updateValue(newTimeObj);
    }

    /**
     * Reads the parts of the format, in its order, from two or three groups of digits split by anything but a
     * letter. A short day or month is padded and a short year expanded as blur does; a group longer than its
     * part, such as the year of an ISO date, makes the text not a date.
     */
    private readPastedDate(text: string): D | null {
        if (!this.readyForParse || !/^\d+(?:[^\p{L}\d]+\d+){1,2}$/u.test(text)) return null;

        const digits = [this.firstDigit!, this.secondDigit!, this.thirdDigit!];
        const parts: string[] = [];

        for (const [index, part] of text.split(/[^\p{L}\d]+/u).entries()) {
            const digit = digits[index];

            if (!digit || part.length > digit.length) return null;

            if (!digit.isYear) {
                parts.push(part.padStart(digit.length, '0'));
            } else if (part.length === digit.length) {
                parts.push(part);
            } else if (part.length <= 2) {
                parts.push(`${this.expandShortYear(parseInt(part))}`);
            } else {
                return null;
            }
        }

        return this.getDateFromIncompleteString(parts.join(this.separator));
    }

    /** A year of one or two digits as a full one. */
    private expandShortYear(year: number): number {
        return year + (year < SHORT_YEAR_PIVOT ? CURRENT_CENTURY_START : PREVIOUS_CENTURY_START);
    }

    private saveTimePart(selected: D) {
        const value = this.value() || this.editBase;

        if (!value) {
            return selected;
        }

        const years = this.adapter.getYear(selected);
        const month = this.adapter.getMonth(selected);
        const day = this.adapter.getDate(selected);

        const hours = this.adapter.getHours(value);
        const minutes = this.adapter.getMinutes(value);
        const seconds = this.adapter.getSeconds(value);
        const milliseconds = this.adapter.getMilliseconds(value);

        return this.adapter.createDateTime(years, month, day, hours, minutes, seconds, milliseconds);
    }

    private setFormat(format: string): KbqDateTimeMask {
        // `[a-zA-Z]`, not `[aA-zZ]`: the latter reads as `a`, the range `A-z` and `Z`, and that range
        // takes in the six characters ASCII puts between the two alphabets — opening bracket,
        // backslash, closing bracket, caret, underscore and backtick. A format escaping a literal in
        // brackets could therefore have had that bracket counted as part of a placeholder.
        this.separator = format.match(/[a-zA-Z]+(?<separator>\W|\D)[a-zA-Z]+/)!.groups!['separator']!;

        this.separatorPositions = format
            .split('')
            .reduce((acc: any, item, index: number) => (this.separator === item ? [...acc, index + 1] : acc), []);

        this.getDigitPositions(format);

        this.mask = kbqCreateDateTimeMask(format, 'date', this.placeholder(), this.localeConfiguration().placeholder);

        if (this.maskController) {
            this.maskController.mask = this.mask;
        }

        return this.mask;
    }

    /** Takes a value from any source, re-rendering the element with it. */
    private setValue(value: D | null): void {
        let newValue = this.adapter.deserialize(value);

        this.lastValueValid = !newValue || this.adapter.isValid(newValue);

        newValue = this.getValidDateOrNull(newValue);

        const oldDate = this.valueState();

        this.valueState.set(newValue);
        this.editBase = newValue;
        this.formatValue(newValue);

        if (!this.adapter.sameDate(oldDate, newValue)) {
            this.valueChange.emit(newValue);
        }
    }

    private updateValue(newValue: D) {
        if (!this.adapter.sameDate(newValue, this.value())) {
            this.valueState.set(newValue);

            if (newValue) {
                this.editBase = newValue;
            }

            this.cvaOnChange(newValue);
            this.valueChange.emit(newValue);
            this.dateInput.emit(new KbqDatepickerInputEvent(this, this.elementRef.nativeElement));
        }

        this.control?.updateValueAndValidity({ emitEvent: false });
    }

    private isKeyForClose(event: KeyboardEvent): boolean {
        return (event.altKey && event.keyCode === UP_ARROW) || event.keyCode === ESCAPE;
    }

    private isKeyForOpen(event: KeyboardEvent): boolean {
        return event.altKey && event.keyCode === DOWN_ARROW;
    }

    private isLetterKey(event: KeyboardEvent): boolean {
        return isLetterKey(event) && !event.ctrlKey && !event.metaKey;
    }

    private isKeyForByPass(event: KeyboardEvent): boolean {
        return (
            (hasModifierKey(event) && (isVerticalMovement(event) || isHorizontalMovement(event))) ||
            event.ctrlKey ||
            event.metaKey ||
            event.keyCode === TAB
        );
    }

    private spaceKeyHandler(event: KeyboardEvent) {
        event.preventDefault();

        if (this.mask.isComplete(this.viewValue)) {
            this.advanceToNextSegment();
            this.defer(this.onInput);

            return;
        }

        const baseValue = this.viewValue || (this.focused() ? this.mask.template : '');
        const result = this.mask.insertSeparator(baseValue, [this.selectionStart ?? 0, this.selectionEnd ?? 0]);

        if (result.rejected) {
            this.incorrectInput.emit();

            return;
        }

        this.setViewValue(result.value);
        this.setSelection(result.selection[0], result.selection[1]);
        this.defer(this.onInput);
    }

    private setViewValue(value: string, savePosition: boolean = false) {
        const element = this.elementRef.nativeElement;
        const selectionStart = this.selectionStart ?? 0;
        const selectionEnd = this.selectionEnd ?? 0;

        this.renderer.setProperty(element, 'value', value);
        // Right away: a form or a `[value]` binding writes after `ngDoCheck()` has run.
        this.emptyValue.set(this.isEmpty());
        this.maskController?.syncFiller();

        if (savePosition) {
            this.setSelection(selectionStart, selectionEnd);
        } else {
            // A paste, a model write or a calendar pick replaces the whole value, and the offset the
            // previous one was left at has to go with it.
            kbqRevealSelection(element);
        }
    }

    private setSelection(start: number, end: number): void {
        kbqSetSelectionRange(this.elementRef.nativeElement, start, end);
    }

    private isAtSegmentEnd(position: number): boolean {
        return this.mask.segments.some((segment) => position === segment.end);
    }

    private advanceToNextSegment(): void {
        const position = this.selectionEnd ?? 0;
        const segment = this.mask.getSegmentAt(position);

        // A caret that sits on a separator belongs to the segment before it: the next segment is
        // the one that follows the separator, not the one the fallback would wrap around to.
        const nextSegment = segment
            ? this.mask.getNextSegment(segment)
            : this.mask.segments.find((candidate) => candidate.start > position);

        const target = nextSegment ?? this.mask.segments[0];

        if (target) {
            this.setSelection(target.start, target.end);
        }
    }

    private getDateFromString(timeString: string): D | null {
        const digits = this.mask.getDigits(timeString);

        if (digits.length < this.mask.digitCapacity) {
            return null;
        }

        return this.parseDateParts(this.extractParts(digits));
    }

    private getDateFromIncompleteString(timeString: string): D | null {
        if (!timeString || timeString.length < this.firstDigit!.length) {
            return null;
        }

        const viewDigits: string[] = timeString.split(this.separator).map((value: string) => value);

        const [firsViewDigit = '', secondViewDigit = '', thirdViewDigit = ''] = viewDigits;

        if (viewDigits.length === 1) {
            if (/\D/.test(firsViewDigit) || firsViewDigit.length < this.firstDigit!.length) {
                return null;
            }

            return this.parseDateParts([firsViewDigit]);
        } else if (viewDigits.length === 2) {
            if (firsViewDigit.length < this.firstDigit!.length || secondViewDigit.length < this.secondDigit!.length) {
                return null;
            }

            return this.parseDateParts([firsViewDigit, secondViewDigit]);
        } else if (viewDigits.length === 3) {
            if (
                firsViewDigit.length < this.firstDigit!.length ||
                secondViewDigit.length < this.secondDigit!.length ||
                thirdViewDigit.length < this.thirdDigit!.length
            ) {
                return null;
            }

            return this.parseDateParts([firsViewDigit, secondViewDigit, thirdViewDigit]);
        }

        return null;
    }

    private extractParts(digits: string): string[] {
        const parts: string[] = [];
        let index = 0;

        for (const segment of this.mask.segments) {
            const length = segment.end - segment.start;

            parts.push(digits.slice(index, index + length));
            index += length;
        }

        return parts;
    }

    private parseDateParts(parts: string[]): D | null {
        const date = this.getDefaultValue();

        const digitViewValue: { date?: number; month?: number; year?: number } = {};
        const dateDigits = [this.firstDigit, this.secondDigit, this.thirdDigit].filter(
            (digit): digit is DateDigit => digit !== null
        );

        for (const [i, dateDigit] of dateDigits.entries()) {
            const part = parts[i];

            if (part === undefined) {
                break;
            }

            digitViewValue[dateDigit.fullName] = parseInt(part);
        }

        const { month, year } = digitViewValue;
        // Set on every parse: a limit left by an earlier date would cut the day of this one.
        const firstDigit = this.firstDigit;
        const maxDays =
            month && firstDigit && month <= firstDigit.maxMonth && year !== undefined && !isNaN(year)
                ? this.getLastDayFor(year, month - 1)
                : MAX_DAYS_IN_MONTH;

        for (const digit of dateDigits) {
            digit.maxDays = maxDays;
        }

        if (parts.length >= 1 && this.firstDigit) {
            const part = parts[0];

            if (part !== undefined) {
                date[this.firstDigit.fullName] = this.firstDigit.parse(part);
            }
        }

        if (parts.length >= 2 && this.secondDigit) {
            const part = parts[1];

            if (part !== undefined) {
                date[this.secondDigit.fullName] = this.secondDigit.parse(part);
            }
        }

        if (parts.length >= 3 && this.thirdDigit) {
            const part = parts[2];

            if (part !== undefined) {
                date[this.thirdDigit.fullName] = this.thirdDigit.parse(part);
            }
        } else if (parts.length === 1 && this.firstDigit?.isDay) {
            // A single typed part in a day-first format is the day of the first month.
            date.month = 1;
        }

        return this.getValidDateOrNull(this.createDateTime(date));
    }

    private getDefaultValue(): DateTimeObject {
        const defaultValue = this.value() || this.editBase || this.adapter.today();

        return {
            year: this.adapter.getYear(defaultValue),
            month: this.adapter.getMonth(defaultValue),
            date: this.adapter.getDate(defaultValue),
            hours: this.adapter.getHours(defaultValue),
            minutes: this.adapter.getMinutes(defaultValue),
            seconds: this.adapter.getSeconds(defaultValue),
            milliseconds: this.adapter.getMilliseconds(defaultValue)
        };
    }

    private getTimeStringFromDate(value: D | null, timeFormat: string): string {
        if (!value || !this.adapter.isValid(value)) {
            return '';
        }

        return this.adapter.format(value, timeFormat);
    }

    private getDateEditMetrics(
        cursorPosition: number
    ): [modifiedTimePart: DateParts, cursorStartPosition: number, cursorEndPosition: number] {
        const digits = [this.firstDigit, this.secondDigit, this.thirdDigit].filter(
            (digit): digit is DateDigit => digit !== null
        );

        for (const digit of digits) {
            if (cursorPosition >= digit.start && cursorPosition <= digit.end) {
                return [digit.value, digit.start, digit.end];
            }
        }

        const last = digits[digits.length - 1];

        return last ? [last.value, last.start, last.end] : [DateParts.day, 0, 0];
    }

    private isMaxMonth(date: D): boolean {
        return this.adapter.getMonth(date) === this.getMaxMonth(date);
    }

    private isMinMonth(date: D): boolean {
        return this.adapter.getMonth(date) === this.getMinMonth(date);
    }

    private isMaxYear(date: D): boolean {
        return this.adapter.getYear(date) === this.getMaxYear();
    }

    private isMinYear(date: D): boolean {
        return this.adapter.getYear(date) === this.getMinYear();
    }

    private getMaxDate(date: D): number {
        const maxDate = this.datepicker?.maxDate();

        if (maxDate && this.isMaxYear(date) && this.isMaxMonth(date)) {
            return this.adapter.getDate(maxDate);
        }

        return this.adapter.getNumDaysInMonth(date);
    }

    private getMinDate(date: D): number {
        const minDate = this.datepicker?.minDate();

        if (minDate && this.isMinYear(date) && this.isMinMonth(date)) {
            return this.adapter.getDate(minDate);
        }

        return 1;
    }

    private getMaxMonth(date: D): number {
        const maxDate = this.datepicker?.maxDate();

        if (maxDate && this.isMaxYear(date)) {
            return this.adapter.getMonth(maxDate);
        }

        return 11;
    }

    private getMinMonth(date: D): number {
        const minDate = this.datepicker?.minDate();

        if (minDate && this.isMinYear(date)) {
            return this.adapter.getMonth(minDate);
        }

        return 0;
    }

    private getMaxYear(): number {
        const maxDate = this.datepicker?.maxDate();

        if (maxDate) {
            return this.adapter.getYear(maxDate);
        }

        return MAX_YEAR;
    }

    private getMinYear(): number {
        const minDate = this.datepicker?.minDate();

        if (minDate) {
            return this.adapter.getYear(minDate);
        }

        return 1;
    }

    private incrementDate(date: D, whatToIncrement: DateParts): D {
        let year = this.adapter.getYear(date);
        let month = this.adapter.getMonth(date);
        let day = this.adapter.getDate(date);

        switch (whatToIncrement) {
            case DateParts.day:
                day++;

                if (day > this.getMaxDate(date)) {
                    if (this.isMaxYear(date) && this.isMaxMonth(date)) {
                        day = this.getMaxDate(date);
                    } else if (this.isMinYear(date) && this.isMinMonth(date)) {
                        day = this.getMinDate(date);
                    } else {
                        day = 1;
                    }
                }

                break;
            case DateParts.month: {
                month++;

                if (month > this.getMaxMonth(date)) {
                    if (this.isMaxYear(date)) {
                        month = this.getMaxMonth(date);
                    } else if (this.isMinYear(date)) {
                        month = this.getMinMonth(date);
                    } else {
                        month = 0;
                    }
                }

                const lastDay = this.getLastDayFor(year, month);

                if (day > lastDay) {
                    day = lastDay;
                }

                break;
            }
            case DateParts.year:
                year++;

                if (year > this.getMaxYear()) {
                    year = this.getMaxYear();
                }

                break;
            default:
        }

        return this.createDate(year, month, day);
    }

    private getLastDayFor(year: number, month: number): number {
        // The adapter's own date: the input's one takes the time of the value, and there may be none.
        return this.adapter.getNumDaysInMonth(this.adapter.createDate(year, month, 1));
    }

    private decrementDate(date: D, whatToDecrement: DateParts): D {
        let year = this.adapter.getYear(date);
        let month = this.adapter.getMonth(date);
        let day = this.adapter.getDate(date);

        switch (whatToDecrement) {
            case DateParts.day:
                day--;

                if (day < this.getMinDate(date)) {
                    if (this.isMinYear(date) && this.isMinMonth(date)) {
                        day = this.getMinDate(date);
                    } else if (this.isMaxYear(date) && this.isMaxMonth(date)) {
                        day = this.getMaxDate(date);
                    } else {
                        day = this.adapter.getNumDaysInMonth(date);
                    }
                }

                break;
            case DateParts.month: {
                month--;

                if (month < this.getMinMonth(date)) {
                    if (year === this.getMinYear()) {
                        month = this.getMinMonth(date);
                    } else if (this.isMaxYear(date)) {
                        month = this.getMaxMonth(date);
                    } else {
                        month = 11;
                    }
                }

                const lastDay = this.getLastDayFor(year, month);

                if (day > lastDay) {
                    day = lastDay;
                }

                break;
            }
            case DateParts.year:
                year--;

                if (year < this.getMinYear()) {
                    year = this.getMinYear();
                }

                break;
            default:
        }

        return this.createDate(year, month, day);
    }

    private verticalArrowKeyHandler(keyCode: number): void {
        const value = this.value();

        if (!value) {
            return;
        }

        let changedTime: D | null = null;

        const [modifiedTimePart, selectionStart, selectionEnd] = this.getDateEditMetrics(this.selectionStart as number);

        if (keyCode === UP_ARROW) {
            changedTime = this.incrementDate(value, modifiedTimePart);
        }

        if (keyCode === DOWN_ARROW) {
            changedTime = this.decrementDate(value, modifiedTimePart);
        }

        this.setValue(changedTime);

        this.setSelection(selectionStart, selectionEnd);

        this.cvaOnChange(changedTime);

        this.onChange();
    }

    private changeCaretPosition(keyCode: number): void {
        if (!this.value()) {
            const cleanLength = this.mask.getCleanLength(this.viewValue);
            const start = this.selectionStart ?? 0;
            const end = this.selectionEnd ?? 0;
            let nextPos = start;

            if ([HOME, PAGE_UP].includes(keyCode)) {
                nextPos = 0;
            } else if ([END, PAGE_DOWN].includes(keyCode)) {
                nextPos = cleanLength;
            } else if (keyCode === LEFT_ARROW) {
                nextPos = start !== end ? start : Math.max(0, start - 1);
            } else if (keyCode === RIGHT_ARROW) {
                nextPos = start !== end ? end : Math.min(cleanLength, end + 1);
            }

            this.setSelection(nextPos, nextPos);

            return;
        }

        let cursorPos = this.selectionStart as number;

        if ([HOME, PAGE_UP].includes(keyCode)) {
            cursorPos = 0;
        } else if ([END, PAGE_DOWN].includes(keyCode)) {
            cursorPos = this.viewValue.length;
        } else if (keyCode === LEFT_ARROW) {
            this.fixEmptyDigit();

            cursorPos = cursorPos === 0 ? this.viewValue.length : cursorPos - 1;
        } else if (keyCode === RIGHT_ARROW) {
            this.fixEmptyDigit();

            const nextSeparatorPos: number = this.viewValue.indexOf(this.separator, cursorPos);

            cursorPos = nextSeparatorPos !== -1 ? nextSeparatorPos + this.separator.length : 0;
        }

        this.selectDigitByCursor(cursorPos);
    }

    private fixEmptyDigit() {
        const hasEmptyDigit = this.viewValue
            .split(this.separator)
            .map((part) => part.length)
            .some((item) => !item);

        const value = this.value();

        if (hasEmptyDigit && value) {
            const year = this.adapter.getYear(value);
            const month = this.adapter.getMonth(value);
            const day = this.adapter.getDate(value);

            this.setValue(this.createDate(year, month, day));
        }
    }

    private selectDigitByCursor(cursorPos: number): void {
        this.defer(() => {
            const [, selectionStart, selectionEnd] = this.getDateEditMetrics(cursorPos);

            this.setSelection(selectionStart, selectionEnd);
        });
    }

    private selectNextDigitByCursor(cursorPos: number): void {
        this.defer(() => {
            const [, , endPositionOfCurrentDigit] = this.getDateEditMetrics(cursorPos);
            const [, selectionStart, selectionEnd] = this.getDateEditMetrics(endPositionOfCurrentDigit + 1);

            this.setSelection(selectionStart, selectionEnd);
        });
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
        // A Map iteration also visits the entries added during it.
        for (const [timer, work] of this.deferred) {
            clearTimeout(timer);
            this.deferred.delete(timer);
            work();
        }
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

    private cvaOnChange: (value: any) => void = () => {};

    private validatorOnChange = () => {};

    /** The form control validator for whether the input parses. */
    private parseValidator: ValidatorFn = (): ValidationErrors | null => {
        return this.focused() || this.isEmpty() || this.lastValueValid
            ? null
            : { [parseErrorKey]: { text: this.elementRef.nativeElement.value } };
    };

    /** The form control validator for the min date. */
    private minValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
        // An unparseable value compares as NaN against any bound, which fails both `<= 0` and
        // `>= 0` and would report the value as simultaneously too early and too late.
        const controlValue = this.getValidDateOrNull(this.adapter.deserialize(control.value));

        return !this.min || !controlValue || this.adapter.compareDateTime(this.min, controlValue) <= 0
            ? null
            : { kbqDatepickerMin: { min: this.min, actual: controlValue } };
    };

    /** The form control validator for the max date. */
    private maxValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
        const controlValue = this.getValidDateOrNull(this.adapter.deserialize(control.value));

        return !this.max || !controlValue || this.adapter.compareDateTime(this.max, controlValue) >= 0
            ? null
            : { kbqDatepickerMax: { max: this.max, actual: controlValue } };
    };

    /** The form control validator for the date filter. */
    private filterValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
        const controlValue = this.adapter.deserialize(control.value);

        return !controlValue || this.dateFilter(controlValue) ? null : { kbqDatepickerFilter: true };
    };

    /** Formats a value and sets it on the input element. */
    private formatValue(value: D | null) {
        const isEditable = this.focused() && !this.isReadOnly && !this.disabled();
        const formattedValue = value
            ? this.adapter.format(value, this.dateInputFormat)
            : isEditable
              ? this.mask.template
              : '';

        this.setViewValue(formattedValue);

        if (!value && isEditable) {
            this.setSelection(0, 0);
        }
    }

    /**
     * A control emission is the raw form value, not the date `setValue` stores. The shared helper adapts it,
     * which keeps `value()` in the active zone while leaving the text alone: `writeValue` and the typed text
     * own it, and a model write made with `emitModelToViewChange: false` asks for exactly that.
     */
    private applyControlValue(value: unknown): void {
        // Untracked as a whole, not only the write: the adaptation reads the time zone signal, and a control
        // written from an `effect()` would otherwise make that effect depend on it.
        untracked(() => this.valueState.set(kbqAdaptControlDate(this.adapter, value as D | null)));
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

    /**
     * @param obj The object to check.
     * @returns The given object if it is both a date instance and valid, otherwise null.
     */
    private getValidDateOrNull(obj: any): D | null {
        return this.adapter.isDateInstance(obj) && this.adapter.isValid(obj) ? obj : null;
    }

    private getDigitPositions(format: string) {
        this.firstDigit = this.secondDigit = this.thirdDigit = null;

        const formatInLowerCase = format.toLowerCase();

        formatInLowerCase.split('').reduce(
            ({ prev, length, start }: any, value: string, index: number, arr) => {
                if (value === this.separator || arr.length - 1 === index) {
                    if (!this.firstDigit) {
                        this.firstDigit = new DateDigit(prev, start, length);
                    } else if (!this.secondDigit) {
                        this.secondDigit = new DateDigit(prev, start, length);
                    } else if (!this.thirdDigit) {
                        this.thirdDigit = new DateDigit(prev, start, arr.length - start);
                    }

                    length = 0;
                    start = index + 1;
                } else {
                    length++;
                }

                return { prev: value, length, start };
            },
            { length: 0, start: 0 }
        );

        // A missing third group (`dd.MM`) is parsed from the digits that exist. Reject only a format
        // that yields no group the parser can read; `Error()` without `new` threw nothing.
        if (!this.firstDigit || !this.secondDigit) {
            throw new Error(`Can't use this format: ${format}`);
        }
    }

    private createDate(year: number, month: number, day: number): D {
        return this.adapter.createDateTime(
            year,
            month,
            day,
            this.adapter.getHours(this.value() as D),
            this.adapter.getMinutes(this.value() as D),
            this.adapter.getSeconds(this.value() as D),
            this.adapter.getMilliseconds(this.value() as D)
        );
    }

    private createDateTime(value: DateTimeObject): D | null {
        if (Object.values(value).some(isNaN)) {
            return null;
        }

        return this.adapter.createDateTime(
            value.year,
            value.month - 1,
            value.date,
            value.hours,
            value.minutes,
            value.seconds,
            value.milliseconds
        );
    }

    // The position to advance from, with a caret that landed just past a separator pulled back onto
    // the digit before it. Returned rather than applied to the field: on the paths where the value
    // cannot be parsed, a moved caret would survive into the next keystroke and change what it does.
    private correctedCursorPosition(): number {
        const position = this.selectionStart ?? 0;

        return this.separatorPositions.includes(position) ? position - 1 : position;
    }
}
