import { coerceNumberProperty, type NumberInput } from '@angular/cdk/coercion';
import {
    BACKSPACE,
    DASH,
    DELETE,
    DOWN_ARROW,
    END,
    ENTER,
    ESCAPE,
    FF_MINUS,
    HOME,
    LEFT_ARROW,
    NUMPAD_MINUS,
    RIGHT_ARROW,
    TAB,
    UP_ARROW,
    V,
    X,
    Z
} from '@angular/cdk/keycodes';
import {
    booleanAttribute,
    computed,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    forwardRef,
    inject,
    InjectionToken,
    input,
    NgZone,
    type OnDestroy,
    output,
    type Provider,
    Renderer2,
    signal,
    untracked
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Subject } from 'rxjs';
import {
    checkAndNormalizeLocalizedNumber,
    formatNumberWithLocale,
    isCopy,
    isFunctionKey,
    isNumberKey,
    isNumpadKey,
    isSelectAll,
    KBQ_DEFAULT_LOCALE_ID,
    KBQ_DEFAULT_PRECISION_SEPARATOR,
    KBQ_LOCALE_SERVICE,
    type KbqDeepPartial,
    type KbqInputLocaleConfiguration,
    type KbqInputNumberLocaleConfiguration,
    kbqLocaleConfigurationOverrideProvider,
    KbqLocaleOverridesDirective,
    type KbqLocaleService,
    normalizeNumber,
    ruRUFormattersData
} from '@koobiq/components/core';
import type { KbqStepperControl } from '@koobiq/components/form-field';

/**
 * @deprecated Use {@link KBQ_INPUT_DEFAULT_LOCALE_CONFIGURATION}, which carries the whole `input`
 * locale section rather than just its `number` slice. Will be removed in 22.0.0.
 */
export const KBQ_INPUT_NUMBER_DEFAULT_CONFIGURATION = ruRUFormattersData.input.number;

/**
 * Default configuration of `KbqNumberInput`: the whole `input` locale section, of which the number input
 * reads `number`.
 */
export const KBQ_INPUT_DEFAULT_LOCALE_CONFIGURATION: KbqInputLocaleConfiguration = ruRUFormattersData.input;

/** Injection token for providing the default configuration of `KbqNumberInput`. */
export const KBQ_INPUT_LOCALE_CONFIGURATION = new InjectionToken<KbqInputLocaleConfiguration>(
    'KbqInputLocaleConfiguration',
    { factory: () => KBQ_INPUT_DEFAULT_LOCALE_CONFIGURATION }
);

/**
 * Utility provider for `KBQ_INPUT_LOCALE_CONFIGURATION`. Only the values you pass are overridden; the rest
 * keep following the active locale.
 */
export const kbqInputLocaleConfigurationProvider = (
    configuration: KbqDeepPartial<KbqInputLocaleConfiguration>
): Provider => kbqLocaleConfigurationOverrideProvider('input', configuration);

/**
 * Default of `bigStep`.
 *
 * @docs-private
 */
export const BIG_STEP = 10;

/**
 * Default of `step`.
 *
 * @docs-private
 */
export const SMALL_STEP = 1;

/**
 * The locale id handed to `Intl.NumberFormat`, which is not always the active one.
 *
 * `es-LA` is not a real BCP-47 tag — `LA` is the region code for Laos — so what `Intl` makes of it is
 * up to the ICU data of whatever engine is running: today's Node resolves it to plain `es`, another
 * build may fall back somewhere else entirely. Pinning it to a tag every ICU build carries is a
 * deliberate workaround, not a leftover: it takes that variance out of the rendered number. Remove it
 * only when the locale is renamed to a real tag such as `es-419`.
 */
function resolveIntlLocale(localeId: string | undefined): string {
    return !localeId || localeId === 'es-LA' ? KBQ_DEFAULT_LOCALE_ID : localeId;
}

/**
 * Transform for the numeric inputs: coerces the static attribute form (`min="3"`) and anything a
 * binding produces, falling back to `fallback` for a value that is not a number.
 */
const numberAttribute =
    (fallback: number) =>
    (value: NumberInput): number =>
        coerceNumberProperty(value, fallback);

/** @docs-private */
export function isFloat(value: string): boolean {
    return /^-?\d+\.\d+$/.test(value);
}

function isPastSafeInteger(value: number): boolean {
    return Math.abs(value) > Number.MAX_SAFE_INTEGER;
}

/**
 * Number of digits after the decimal point. Exponent-aware, so `1e-7` reports `7` rather than the
 * `0` that reading `'1e-7'.split('.')` would give.
 */
function getFractionDigits(value: number): number {
    const [mantissa = '', negativeExponent] = value.toString().split(/e-/i);
    const digits = mantissa.split(KBQ_DEFAULT_PRECISION_SEPARATOR)[1]?.length ?? 0;

    return negativeExponent ? digits + Number(negativeExponent) : digits;
}

/**
 * Decimal scale of `value`: `10 ** <number of fraction digits>`.
 *
 * @docs-private
 */
export function getPrecision(value: number): number {
    return Math.pow(10, getFractionDigits(value));
}

/**
 * Adds two decimal numbers without IEEE-754 drift: both operands are rounded into integer space at
 * the larger of the two scales, added there, and scaled back.
 *
 * @docs-private
 */
export function add(value1: number, value2: number): number {
    const precision = Math.max(getPrecision(value1), getPrecision(value2));

    return (Math.round(value1 * precision) + Math.round(value2 * precision)) / precision;
}

export const KBQ_NUMBER_INPUT_VALUE_ACCESSOR: any = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => KbqNumberInput),
    multi: true
};

@Directive({
    selector: `input[kbqNumberInput]`,
    providers: [KBQ_NUMBER_INPUT_VALUE_ACCESSOR],
    host: {
        class: 'kbq-number-input',
        role: 'spinbutton',
        '[attr.inputmode]': "integer() ? 'numeric' : 'decimal'",
        '[attr.aria-valuenow]': 'value',
        '[attr.aria-valuetext]': 'ariaValueText',
        '[attr.aria-valuemin]': 'ariaValueMin()',
        '[attr.aria-valuemax]': 'ariaValueMax()',
        '(blur)': 'focusChanged(false)',
        '(focus)': 'focusChanged(true)',
        '(paste)': 'onPaste($event)',
        '(keydown)': 'onKeyDown($event)',
        '(input)': 'onInput($any($event))'
    },
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqNumberInput, kbqNumericalInput'
})
export class KbqNumberInput implements ControlValueAccessor, OnDestroy, KbqStepperControl {
    private elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);
    private readonly renderer = inject(Renderer2);
    private readonly ngZone = inject(NgZone);
    private readonly destroyRef = inject(DestroyRef);
    private localeService = inject<KbqLocaleService>(KBQ_LOCALE_SERVICE, { optional: true });
    private readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'input',
        KBQ_INPUT_LOCALE_CONFIGURATION
    );

    /**
     * Allows input and pasting of integers only.
     */
    readonly integer = input<boolean, unknown>(false, { transform: booleanAttribute });

    /**
     * Maximum number of fraction digits accepted during typing and shown in the field.
     * Values are clamped to the range from 0 to 100. Defaults to `20`.
     */
    readonly maxFractionDigits = input<number, NumberInput>(20, { transform: numberAttribute(20) });

    /** Step applied when `Shift` is held. */
    readonly bigStep = input<number, NumberInput>(BIG_STEP, { transform: numberAttribute(BIG_STEP) });

    /** Step applied by the arrow keys and by `kbq-stepper`. */
    readonly step = input<number, NumberInput>(SMALL_STEP, { transform: numberAttribute(SMALL_STEP) });

    /** Custom stepping for a compound control with a discrete scale. @docs-private */
    readonly stepValue = input<(value: number, delta: number, isBigStep?: boolean) => number>(add);

    /** Formats the accessible value of the editor in a compound control. @docs-private */
    readonly ariaValueTextFormatter = input<(value: number, viewValue: string) => string>();

    /** Lower bound the value is clamped to when stepping. */
    readonly min = input<number, NumberInput>(-Infinity, { transform: numberAttribute(-Infinity) });

    /** Upper bound the value is clamped to when stepping. */
    readonly max = input<number, NumberInput>(Infinity, { transform: numberAttribute(Infinity) });
    readonly withThousandSeparator = input<boolean, unknown>(true, { transform: booleanAttribute });

    /**
     * Adds the thousand separator only from this power of ten. For example, `4` keeps `1234`
     * un-grouped and groups `12345`. Defaults to the active locale's own value.
     */
    readonly startFormattingFrom = input<number>();

    /** @docs-private */
    readonly valueInput = input<number | null | undefined>(undefined, { alias: 'value' });

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /**
     * Whether the field is read-only: the arrow keys, `kbq-stepper` and a paste leave the value as it is.
     * `KbqInput` on the same element binds the native attribute. Defaults to `false`.
     */
    readonly readonly = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** Emits after the step value propagates to the form. @docs-private */
    readonly stepped = output<void>();

    private readonly valueState = signal<number | null | undefined>(undefined);
    private readonly disabledState = signal(false);
    private valueFromPaste?: number | null;

    /** Pending `onInput` reformats by timer handle: cancelled on destroy, flushed before stepping or leaving the field. */
    private readonly pendingReformats = new Map<ReturnType<typeof setTimeout>, (correctCaret: boolean) => void>();

    /** Emits when the value changes (either due to user input or programmatic change). */
    readonly valueChange = new Subject<number | null>();

    /** Emits when the disabled state has changed */
    readonly disabledChange = new Subject<boolean>();

    /** Emits whenever the focused or disabled state of the directive changes. */
    readonly stateChanges: Subject<void> = new Subject<void>();

    /**
     * Discriminator read by `kbq-stepper` to find the control it drives.
     *
     * @docs-private
     */
    controlType: string = 'input-number';
    focused: boolean = false;

    /**
     * An unbounded end reports no `aria-value*`: `Infinity` is not a valid ARIA attribute value.
     * A `computed()` rather than a getter so the value is cached between checks — the host binding
     * itself lives in the declaring view and repaints either way.
     */
    protected readonly ariaValueMin = computed(() => (Number.isFinite(this.min()) ? this.min() : null));

    /** The upper bound, reported the way `ariaValueMin` reports the lower one. */
    protected readonly ariaValueMax = computed(() => (Number.isFinite(this.max()) ? this.max() : null));

    /** The numeric value of the field, bound with `[value]` or written by a form control. */
    get value(): number | null {
        return this.valueState() ?? null;
    }

    /** Whether the field is disabled, bound with `[disabled]` or set by a form control. */
    get disabled(): boolean {
        return this.disabledState();
    }

    get nativeElement(): HTMLInputElement {
        return this.elementRef.nativeElement;
    }

    get viewValue(): string {
        return this.nativeElement.value;
    }

    /**
     * Locale-aware numeric read of the field: parsed straight from `nativeElement.value`, so `"1 234,5"`
     * reads back as `1234.5` where the native `valueAsNumber` of a `type="text"` input reports `NaN`.
     * Computed on every read rather than cached off the committed model, so it never lags behind a
     * keystroke the way `value` can while `onInput`'s reformat is still pending in its `setTimeout(0)` —
     * safe to read from a consumer's own `(input)` handler. An in-progress `"-"` reads as `null`, same as
     * an empty field, rather than the last committed number.
     */
    get valueAsNumber(): number | null {
        if (this.viewValue === '' || this.viewValue === '-') return null;

        const parsed = Number(normalizeNumber(this.viewValue, this.config));

        return Number.isNaN(parsed) ? null : parsed;
    }

    protected get ariaValueText(): string | null {
        const formatter = this.ariaValueTextFormatter();
        const value = formatter && this.valueAsNumber;

        return formatter && value != null ? formatter(value, this.viewValue) : this.viewValue || null;
    }

    protected get fractionSeparator(): KbqInputNumberLocaleConfiguration['fractionSeparator'] {
        return this.config.fractionSeparator;
    }

    protected get groupSeparator(): KbqInputNumberLocaleConfiguration['groupSeparator'] {
        return this.config.groupSeparator;
    }

    private get config() {
        return this.localeConfiguration().number;
    }

    private get fractionSplitSeparator(): string | RegExp {
        return this.groupSeparator.includes(' ') && this.fractionSeparator === ',' ? /[,.]/ : this.fractionSeparator;
    }

    private get stepMin(): number {
        return Math.max(this.min(), -Number.MAX_SAFE_INTEGER);
    }

    private get stepMax(): number {
        return Math.min(this.max(), Number.MAX_SAFE_INTEGER);
    }

    constructor() {
        // The inputs stay `undefined` until a template binds them, so an unbound one does not override what a
        // form control wrote through `writeValue` / `setDisabledState`. Once bound, `undefined` clears the value.
        let bound = false;

        effect(() => {
            const value = this.valueInput();

            if (!bound && value === undefined) return;

            bound = true;

            untracked(() => this.setValue(value ?? null));
        });

        effect(() => {
            const disabled = this.disabledInput();

            if (disabled !== undefined) untracked(() => this.setDisabled(disabled));
        });

        // The current view may still use the previous locale's separators, so locale changes repaint the model.
        effect(() => {
            this.localeConfiguration();

            untracked(() => this.setViewValue(this.formatNumber(this.value)));
        });

        // Display-only input changes reformat in-progress text without replacing it with the committed model.
        effect(() => {
            this.integer();
            this.maxFractionDigits();

            untracked(() => {
                this.setViewValue(this.focused ? this.formatViewValue() : this.formatNumber(this.value));
            });
        });

        this.destroyRef.onDestroy(() => this.cancelPendingReformats());
    }

    ngOnDestroy(): void {
        this.valueChange.complete();
        this.disabledChange.complete();
        this.stateChanges.complete();
    }

    private fractionDigitsLimit(): number {
        return this.integer() ? 0 : Math.min(100, Math.max(0, Math.floor(this.maxFractionDigits())));
    }

    onContainerClick(): void {
        this.focus();
    }

    focus(): void {
        this.nativeElement.focus();
    }

    // Implemented as part of ControlValueAccessor.
    writeValue(value: number | null): void {
        this.setValue(value);
    }

    /**
     * Replaces the editor's pending draft with a committed value.
     *
     * @docs-private
     */
    setCommittedValue(value: number): void {
        this.cancelPendingReformats();

        if (this.valueState() === value) {
            this.setViewValue(this.formatNumber(value));

            return;
        }

        this.setValue(value);
    }

    private cancelPendingReformats(): void {
        this.pendingReformats.forEach((_, handle) => clearTimeout(handle));
        this.pendingReformats.clear();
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
        this.setDisabled(isDisabled);
    }

    focusChanged(isFocused: boolean) {
        if (isFocused !== this.focused) {
            this.focused = isFocused;
            this.stateChanges.next();
        }

        if (!isFocused) {
            this.commitPendingReformats();
            this.clampToSafeRange();
            this.syncModelWithView();
            this.onTouched();
        }
    }

    /**
     * Called when the control is blurred. Needed to properly implement `ControlValueAccessor`.
     *
     * @docs-private
     */
    onTouched = () => {};

    onKeyDown(event: KeyboardEvent) {
        const keyCode = event.keyCode;
        const minuses = [NUMPAD_MINUS, DASH, FF_MINUS];
        const serviceKeys = [DELETE, BACKSPACE, TAB, ESCAPE, ENTER];
        const arrows = [LEFT_ARROW, RIGHT_ARROW];
        const allowedKeys = [HOME, END].concat(arrows).concat(serviceKeys).concat(minuses);

        // should parse normalized fractionSeparator
        const viewValueToBeChecked = normalizeNumber(this.viewValue, this.config);

        const shouldSkipForIntegerMode = this.integer() && this.isPeriod(event);
        const selectionStart = this.nativeElement.selectionStart ?? 0;
        const selectionEnd = this.nativeElement.selectionEnd ?? selectionStart;
        const valueOutsideSelection = this.viewValue.slice(0, selectionStart) + this.viewValue.slice(selectionEnd);
        const shouldBlockMinus =
            minuses.includes(keyCode) &&
            (this.min() >= 0 || selectionStart !== 0 || valueOutsideSelection.includes(event.key));
        const isSignAndFractionSepAlreadyExists =
            this.isPeriod(event) &&
            [this.fractionSeparator, KBQ_DEFAULT_PRECISION_SEPARATOR].includes(event.key) &&
            viewValueToBeChecked.indexOf(KBQ_DEFAULT_PRECISION_SEPARATOR) !== -1;

        let shouldBlockFractionInput = false;

        if (
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey &&
            (isNumberKey(event) || isNumpadKey(event) || this.isPeriod(event))
        ) {
            const valueAfterInput =
                this.viewValue.slice(0, selectionStart) + event.key + this.viewValue.slice(selectionEnd);
            const fraction = valueAfterInput.split(this.fractionSplitSeparator)[1];

            shouldBlockFractionInput =
                fraction !== undefined && fraction.replace(/\D/g, '').length > this.fractionDigitsLimit();
        }

        if (
            shouldSkipForIntegerMode ||
            shouldBlockMinus ||
            isSignAndFractionSepAlreadyExists ||
            shouldBlockFractionInput
        ) {
            event.preventDefault();

            return;
        }

        if (allowedKeys.indexOf(keyCode) !== -1 || [
                isSelectAll,
                isCopy,
                this.isCtrlV,
                this.isCtrlX,
                this.isCtrlZ,
                isFunctionKey,
                this.isPeriod
            ].some((fn) => fn(event))) {
            // let it happen, don't do anything
            return;
        }

        const isLetter = !isNumberKey(event) && !isNumpadKey(event);

        // Ensure that it is not a number and stop the keypress
        if (event.shiftKey || isLetter) {
            event.preventDefault();

            if (this.readonly()) return;

            // process steps
            if (keyCode === UP_ARROW || keyCode === DOWN_ARROW) {
                if (event.shiftKey) {
                    this.applyStep(this.bigStep(), keyCode === UP_ARROW ? 1 : -1, true);
                } else if (keyCode === UP_ARROW) {
                    this.stepUp(this.step());
                } else {
                    this.stepDown(this.step());
                }
            }
        }
    }

    onInput(event: InputEvent) {
        const currentValueLength = this.formatNumber(this.value)?.length || 0;
        const previousSelectionStart = this.nativeElement.selectionStart || 0;

        // Deferred so the browser has applied the keystroke to the native value before it is reformatted.
        // The handle is tracked and cleared on destroy: a directive torn down between the keystroke and the
        // timeout must not write to a detached node nor push a change into a control the view no longer owns.
        const reformat = (correctCaret: boolean) => {
            this.pendingReformats.delete(handle);

            // Past the limit the text stays as typed: the field clamps it when it loses focus.
            if (this.isBeyondSafeRange(this.viewValue)) return;

            const fromPaste = event.inputType === 'insertFromPaste';
            let formattedValue: string | null;

            if (fromPaste) {
                formattedValue = this.formatNumber(this.valueFromPaste);
            } else {
                /*this.viewValue is raw and should be reformatted to localized number */
                formattedValue = this.formatViewValue();

                if (correctCaret && this.withThousandSeparator()) {
                    this.correctCaretForSeparator(currentValueLength, previousSelectionStart);
                }
            }

            this.setViewValue(formattedValue, !fromPaste);

            if (this.viewValue !== '-') {
                this.viewToModelUpdate(formattedValue);
            }
        };
        const handle = setTimeout(() => reformat(true));

        this.pendingReformats.set(handle, reformat);
    }

    onPaste(event: ClipboardEvent) {
        // The browser fires `paste` on a read-only input too, and the integer branch below writes the value itself.
        if (this.readonly()) return;

        this.valueFromPaste = checkAndNormalizeLocalizedNumber(
            event.clipboardData?.getData('text'),
            this.localeService?.localeId()
        );

        if (this.valueFromPaste === null || isNaN(this.valueFromPaste)) {
            event.preventDefault();
        } else if (this.integer() && isFloat(this.valueFromPaste.toString())) {
            event.preventDefault();

            const parsedValue = Number.parseInt(this.valueFromPaste.toString());

            // The pending `onInput` reformat must see the parsed integer, not the raw float it would round.
            this.valueFromPaste = parsedValue;

            this.setViewValue(this.formatNumber(parsedValue));
            this.viewToModelUpdate(parsedValue.toString());
        }
    }

    stepUp(step: number) {
        this.applyStep(step, 1);
    }

    stepDown(step: number) {
        this.applyStep(step, -1);
    }

    private applyStep(step: number, direction: 1 | -1, isBigStep = false): void {
        this.nativeElement.focus();
        this.commitPendingReformats();

        // A value set past the limit from outside can only step back towards the safe range.
        if (this.value !== null && this.value * direction > Number.MAX_SAFE_INTEGER) return;

        this.clampToSafeRange();

        const next = this.stepValue()(this.value || 0, direction * step, isBigStep);
        const res =
            direction === 1
                ? Math.max(Math.min(next, this.stepMax), this.stepMin)
                : Math.min(Math.max(next, this.stepMin), this.stepMax);

        this.setViewValue(this.formatNumber(res));

        this.valueState.set(res);
        this.cvaOnChange(res);
        this.valueChange.next(res);
        this.stepped.emit();
    }

    private isCtrlV = (event: KeyboardEvent) => {
        return event.keyCode === V && (event.ctrlKey || event.metaKey);
    };

    private isCtrlX = (event: KeyboardEvent) => {
        return event.keyCode === X && (event.ctrlKey || event.metaKey);
    };

    private isCtrlZ = (event: KeyboardEvent) => {
        return event.keyCode === Z && (event.ctrlKey || event.metaKey);
    };

    private isPeriod = (event: KeyboardEvent) => {
        return (
            this.groupSeparator.includes(event.key) ||
            [this.fractionSeparator, KBQ_DEFAULT_PRECISION_SEPARATOR].includes(event.key)
        );
    };

    private cvaOnChange: (value: any) => void = () => {};

    /**
     * Flushes the last keystroke before a step or blur uses the value. Neither interaction needs caret correction.
     */
    private commitPendingReformats(): void {
        this.pendingReformats.forEach((reformat, handle) => {
            clearTimeout(handle);
            reformat(false);
        });
    }

    /**
     * Moves the caret one position when a group separator was inserted or removed by the reformat, so it
     * stays next to the same digit. Runs outside the zone: it only writes the selection, which no view or
     * model reads back, and each keystroke would otherwise cost an extra application-wide check.
     */
    private correctCaretForSeparator(previousValueLength: number, previousSelectionStart: number): void {
        const offsetWhenSeparatorAdded = 2;

        this.ngZone.runOutsideAngular(() => {
            void Promise.resolve().then(() => {
                const lengthDelta = this.viewValue.length - previousValueLength;

                if (this.value && Math.abs(this.value) >= 1000 && Math.abs(lengthDelta) === offsetWhenSeparatorAdded) {
                    const cursorPosition = Math.max(0, previousSelectionStart + Math.sign(lengthDelta));

                    this.renderer.setProperty(this.nativeElement, 'selectionStart', cursorPosition);
                    this.renderer.setProperty(this.nativeElement, 'selectionEnd', cursorPosition);
                }
            });
        });
    }

    private setViewValue(value: string | null, savePosition: boolean = false) {
        const cursorPosition = this.nativeElement.selectionStart;

        this.renderer.setProperty(this.nativeElement, 'value', value);

        if (savePosition) {
            this.renderer.setProperty(this.nativeElement, 'selectionStart', cursorPosition);
            this.renderer.setProperty(this.nativeElement, 'selectionEnd', cursorPosition);
        }
    }

    private isBeyondSafeRange(text: string): boolean {
        return isPastSafeInteger(Number(normalizeNumber(text, this.config)));
    }

    private clampToSafeRange(): void {
        const typed = Number(normalizeNumber(this.viewValue, this.config));

        if (!isPastSafeInteger(typed)) return;

        const formatted = this.formatNumber(Math.sign(typed) * Number.MAX_SAFE_INTEGER);

        this.setViewValue(formatted);
        this.viewToModelUpdate(formatted);
    }

    private syncModelWithView(): void {
        const normalizedValue = normalizeNumber(this.viewValue, this.config);

        if (normalizedValue && Number.isFinite(+normalizedValue)) {
            this.viewToModelUpdate(this.viewValue);
        }
    }

    /** Writes a value from outside the field: reformats it and reports the change. */
    private setValue(value: number | null): void {
        const oldValue = this.valueState();

        this.valueState.set(value);

        if (oldValue !== value) {
            this.setViewValue(this.formatNumber(value));

            this.valueChange.next(value);
        }
    }

    private setDisabled(disabled: boolean): void {
        if (this.disabledState() !== disabled) {
            this.disabledState.set(disabled);
            this.disabledChange.next(disabled);
            this.stateChanges.next();
        }

        // We need to null check the `blur` method, because it's undefined during SSR.
        if (disabled && this.nativeElement.blur) {
            // Normally, native input elements automatically blur if they turn disabled. This behavior
            // is problematic, because it would mean that it triggers another change detection cycle,
            // which then causes a changed after checked error if the input element was focused before.
            this.nativeElement.blur();
        }
    }

    private viewToModelUpdate(newValue: string | null) {
        const normalizedValue = newValue === null ? null : +normalizeNumber(newValue, this.config);

        if (normalizedValue !== this.value) {
            this.valueState.set(normalizedValue);
            // `cvaOnChange` routes through `FormControl.setValue`, which re-runs the validators itself.
            this.cvaOnChange(normalizedValue);
            this.valueChange.next(normalizedValue);
        }
    }

    private formatViewValue(): string | null {
        // we just need to skip the minus sign and not do any formatting
        if (this.viewValue === '-') return this.viewValue;

        if (
            this.viewValue === null ||
            this.viewValue === '' ||
            Number.isNaN(+normalizeNumber(this.viewValue, this.config))
        ) {
            return null;
        }

        const [intPart, fractionPart] = this.viewValue
            .split(this.fractionSplitSeparator)
            .map((valuePart) => normalizeNumber(valuePart, this.config));

        const integer = Number(intPart);

        // A lone sign before the decimal separator (`-,5`) is no number yet: clear the field, do not print NaN.
        if (!Number.isFinite(integer)) return null;

        if (fractionPart !== undefined && fractionPart.replace(/\D/g, '').length > this.fractionDigitsLimit()) {
            return this.formatNumber(Number(normalizeNumber(this.viewValue, this.config)));
        }

        return this.createLocalizedNumberFromParts(integer, fractionPart);
    }

    private formatNumber(value: number | null | undefined): string | null {
        if (value === null || value === undefined || !Number.isFinite(value)) return null;

        // The whole value is formatted: `toString()` writes `1.5e-7` with an exponent that `split` would tear apart.
        return this.createLocalizedNumberFromParts(value === 0 ? 0 : value);
    }

    private createLocalizedNumberFromParts(intPart: number, fractionPart?: string): string {
        const formatOptions = {
            useGrouping: this.withThousandSeparator(),
            maximumFractionDigits: this.fractionDigitsLimit()
        };

        const startFormattingFrom = this.startFormattingFrom() ?? this.config.startFormattingFrom;

        if (this.withThousandSeparator() && startFormattingFrom != null) {
            formatOptions.useGrouping = intPart >= Math.pow(10, startFormattingFrom);
        }

        const formatter = new Intl.NumberFormat(resolveIntlLocale(this.localeService?.localeId()), formatOptions);

        const formattedIntPart = formatNumberWithLocale(intPart, formatter, this.config);

        if (fractionPart === undefined) {
            return formattedIntPart;
        }

        let formattedFractionPart: string = '';

        for (const numChar of fractionPart) {
            formattedFractionPart += formatter.format(+numChar);
        }

        return `${formattedIntPart}${this.fractionSeparator}${formattedFractionPart}`;
    }
}
