import { _IdGenerator, FocusMonitor } from '@angular/cdk/a11y';
import type { BooleanInput, NumberInput } from '@angular/cdk/coercion';
import {
    afterRenderEffect,
    booleanAttribute,
    computed,
    DestroyRef,
    Directive,
    type DoCheck,
    ElementRef,
    inject,
    input,
    numberAttribute,
    type OnChanges,
    output,
    signal,
    type SimpleChanges,
    viewChildren,
    type WritableSignal
} from '@angular/core';
import { type ControlValueAccessor, FormGroupDirective, NgControl, NgForm, Validators } from '@angular/forms';
import {
    ErrorStateMatcher,
    KBQ_A11Y_LOCALE_CONFIGURATION,
    KbqErrorStateTracker,
    KbqLocaleOverridesDirective,
    ruRULocaleData
} from '@koobiq/components/core';
import { KBQ_FORM_FIELD, KbqFormFieldControl } from '@koobiq/components/form-field';
import type {
    KbqSliderCommit,
    KbqSliderMark,
    KbqSliderSelection,
    KbqSliderThumbCollisionBehavior,
    KbqSliderValue
} from './slider.types';
import { KBQ_SLIDER_OPTIONS } from './slider-options';
import {
    sliderAdd,
    sliderBounds,
    sliderEqual,
    sliderGap,
    sliderMove,
    sliderNormalize,
    sliderSnap,
    sliderStops
} from './slider-value';

const parseBigStep = (value: NumberInput): number | undefined => {
    const size = numberAttribute(value);

    return Number.isFinite(size) && size > 0 ? size : undefined;
};

/**
 * Shared form and value contract of the slider and input slider.
 *
 * @docs-private
 */
@Directive()
export abstract class KbqSliderBase<T extends KbqSliderValue = KbqSliderValue>
    implements ControlValueAccessor, DoCheck, OnChanges
{
    /** Defaults inherited from the current injector. @docs-private */
    protected readonly options = inject(KBQ_SLIDER_OPTIONS);
    private readonly uid = inject(_IdGenerator).getId('kbq-slider-');

    /** Associated Angular form control, if present. @docs-private */
    readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly parentControl = inject(KbqFormFieldControl, { optional: true, skipSelf: true });
    private readonly parentFormField = inject(KBQ_FORM_FIELD, { optional: true, host: true });
    protected readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'a11y',
        KBQ_A11Y_LOCALE_CONFIGURATION
    );
    protected readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    protected readonly focusMonitor = inject(FocusMonitor);
    private readonly destroyRef = inject(DestroyRef);

    /** Selected number or ordered range. Defaults to `0`. */
    readonly valueInput = input<T>(undefined, { alias: 'value' });

    /** Shows two thumbs for a null form value. Defaults to `false`. */
    readonly range = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

    /** Lower bound of the scale. Defaults to `0`. */
    readonly min = input<number, NumberInput>(this.options.min, { transform: numberAttribute });

    /** Upper bound of the scale. Defaults to `100`. */
    readonly max = input<number, NumberInput>(this.options.max, { transform: numberAttribute });

    /** Positive step anchored at `min`, or `null` to select only marks. Defaults to `1`. */
    readonly step = input<number | null, NumberInput>(this.options.step, {
        transform: (value: NumberInput) => (value === null ? null : numberAttribute(value))
    });

    /** Amount added or subtracted by Shift + arrow or Page Up and Page Down on the thumb. Defaults to ten steps. */
    readonly bigStep = input<number | undefined, NumberInput>(parseBigStep(this.options.bigStep), {
        transform: parseBigStep
    });

    /** Visual marks, independent of the numeric step. Defaults to an empty list. */
    readonly marks = input<readonly KbqSliderMark[]>(this.options.marks);

    /** Minimum separation of range bounds in value units. Defaults to `0`. */
    readonly minDistance = input<number, NumberInput>(this.options.minDistance, { transform: numberAttribute });

    /** Range collision strategy for pointer, keyboard and numeric input. Defaults to `'none'`. */
    readonly thumbCollisionBehavior = input<KbqSliderThumbCollisionBehavior>(this.options.thumbCollisionBehavior);

    /** Whether user input is disabled. Defaults to `false`. */
    readonly disabledInput = input<boolean, BooleanInput>(this.options.disabled, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** Whether the value is read-only while the thumbs remain focusable. Defaults to `false`. */
    readonly readonly = input<boolean, BooleanInput>(this.options.readonly, { transform: booleanAttribute });

    /** Controls when Angular validation errors appear. Defaults to the injected matcher. */
    readonly errorStateMatcher = input<ErrorStateMatcher>();

    /** Accessible name, used when no labelled-by reference is supplied. Defaults to the active locale. */
    readonly ariaLabel = input<string>('', { alias: 'aria-label' });

    /** Space-separated IDs of elements naming the control. Defaults to `null`. */
    readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });

    /** Space-separated IDs of descriptions. Defaults to `null`. */
    readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });

    /** Individual accessible names of range bounds. Defaults to localized lower/upper bound names. */
    readonly thumbAriaLabels = input<readonly string[]>([]);

    protected readonly defaultFormat = (value: number): string => String(value);
    /** Formats the tooltip and accessible value text. Defaults to the numeric string. */
    readonly displayWith = input<(value: number) => string>(this.options.displayWith ?? this.defaultFormat);

    /** Base name used to serialize the value; range bounds use `name[0]` and `name[1]`. Defaults to `null`. */
    readonly name = input<string | null>(null);

    /** Element ID. Generated when empty or omitted. */
    readonly idInput = input<string | undefined>(undefined, { alias: 'id' });

    /** @docs-private */
    readonly requiredInput = input<boolean, BooleanInput>(this.options.required, {
        alias: 'required',
        transform: booleanAttribute
    });

    /** Emits a new selection when the user edits the control. */
    readonly valueChange = output<KbqSliderSelection<T>>();

    /** Emits once when a changed user interaction completes. */
    readonly valueCommit = output<KbqSliderCommit<T>>();

    private readonly namedInputs = viewChildren<ElementRef<HTMLInputElement>>('namedInput');

    private readonly formValueMissing = signal(false);
    private readonly current = signal<KbqSliderValue>(0);
    private readonly formDisabled = signal<boolean | undefined>(undefined);
    private readonly errorTracker = new KbqErrorStateTracker(
        inject(ErrorStateMatcher),
        this.ngControl,
        inject(FormGroupDirective, { optional: true }),
        inject(NgForm, { optional: true })
    );
    private readonly requiredValidator = signal(false);

    protected readonly settings = computed(() => ({
        min: this.min(),
        max: this.max(),
        step: this.step(),
        marks: this.marks(),
        minDistance: this.minDistance()
    }));
    protected readonly bounds = computed(() => sliderBounds(this.settings()));
    protected readonly bigStepSize = computed(() => this.bigStep() ?? 10 * this.bounds().step);

    /** Current selection on the configured scale. */
    readonly value = computed(() => {
        let selection = this.current();

        if (this.formValueMissing()) {
            const { min, max } = this.bounds();

            selection = this.range() || typeof selection !== 'number' ? [min, max] : min;
        }

        return sliderNormalize(selection, this.settings()) as KbqSliderSelection<T>;
    });

    /** Effective ID used by the host and its accessible labels. */
    readonly id = computed(() => this.idInput() || this.uid);

    /** Effective disabled state, including Angular forms. */
    readonly disabled = computed(() => this.formDisabled() ?? this.disabledInput());

    /** Whether the control displays a validation error. */
    readonly errorState = this.errorTracker.errorState;

    /** Whether any descendant is focused. @docs-private */
    readonly focused = signal(false);

    /** @docs-private */
    readonly empty: WritableSignal<boolean> =
        this.parentControl instanceof KbqSliderBase ? this.parentControl.empty : this.formValueMissing;

    /** Whether a value is required by the field or its Angular validator. */
    readonly required = computed(() => this.requiredInput() || this.requiredValidator());

    /** @docs-private */
    readonly placeholder = signal(null);

    /** @docs-private */
    readonly isNativeLabelSupported = false;
    protected readonly labelledBy = computed(() => this.ariaLabelledby() || this.parentFormField?.labelId() || null);
    protected readonly describedByIds = signal<string[]>([]);
    protected readonly description = computed(
        () => [this.ariaDescribedby(), ...this.describedByIds()].filter(Boolean).join(' ') || null
    );
    protected readonly values = computed<readonly [number] | readonly [number, number]>(() => {
        const value = this.value();

        return typeof value === 'number' ? [value] : value;
    });

    /** Snapshot of the current form value, including an empty selection. @docs-private */
    protected get formValue(): KbqSliderValue | null {
        if (this.parentControl instanceof KbqSliderBase) return this.parentControl.formValue;
        if (this.empty()) return null;

        const value = this.current();

        return typeof value === 'number' ? value : [value[0], value[1]];
    }

    constructor() {
        if (this.ngControl) this.ngControl.valueAccessor = this;

        this.monitorFocus();
        afterRenderEffect({ write: () => this.syncNamedInputs() });
    }

    /** @docs-private */
    ngOnChanges(changes: SimpleChanges<KbqSliderBase>): void {
        if (changes.valueInput && !this.ngControl) this.syncValueInput(this.valueInput() ?? 0);
    }

    /** @docs-private */
    ngDoCheck(): void {
        this.requiredValidator.set(this.ngControl?.control?.hasValidator(Validators.required) ?? false);
        this.errorTracker.errorStateMatcher = this.errorStateMatcher();
        this.errorTracker.updateErrorState();
    }

    protected thumbValue(index: number): number {
        const values = this.values();

        return values.length === 2 && index === 1 ? values[1] : values[0];
    }

    protected onChange: (value: KbqSliderValue | null) => void = () => {};

    protected onTouched: () => void = () => {};

    private monitorFocus(): void {
        this.focusMonitor.monitor(this.element, true).subscribe((origin) => {
            this.focused.set(!!origin);

            if (!origin) {
                this.finishInteraction();
                this.onTouched();
            }
        });
        this.destroyRef.onDestroy(() => this.focusMonitor.stopMonitoring(this.element));
    }

    private syncValueInput(value: KbqSliderValue): void {
        // A two-way binding can echo a value while a gesture or a draft is still active.
        if (sliderEqual(this.value(), sliderNormalize(value, this.settings()))) this.current.set(value);
        else this.writeValue(value);
    }

    /** Writes a form value without emitting a user change. @docs-private */
    writeValue(value: KbqSliderValue | null): void {
        this.formValueMissing.set(value === null);
        this.current.set(
            value ?? (typeof this.current() === 'number' ? this.bounds().min : [this.bounds().min, this.bounds().max])
        );
        this.syncNamedInputs();
    }

    /** @docs-private */
    registerOnChange(fn: (value: KbqSliderValue | null) => void): void {
        this.onChange = fn;
    }

    /** @docs-private */
    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    /** @docs-private */
    setDisabledState(disabled: boolean): void {
        this.formDisabled.set(disabled);
    }

    /** @docs-private */
    setDescribedByIds(ids: string[]): void {
        this.describedByIds.set(ids);
    }

    /** Restores the form value without committing the cancelled interaction. @docs-private */
    protected restoreSelection(value: KbqSliderValue | null): void {
        if (this.parentControl instanceof KbqSliderBase) {
            if (value !== null) {
                this.current.set(value);
                this.syncNamedInputs();
            }

            this.parentControl.restoreFormValue(value);
        } else this.restoreFormValue(value);
    }

    private restoreFormValue(value: KbqSliderValue | null): void {
        const current = this.formValue;

        if (value === null) this.restoreEmptySelection();
        else if (current === null || !sliderEqual(current, value)) this.updateSelection(value);
    }

    private restoreEmptySelection(): void {
        if (this.empty()) return;
        this.writeValue(null);
        this.onChange(null);
        this.valueChange.emit(this.value());
    }

    protected changeValue(value: KbqSliderValue, confirmEmpty = false): void {
        value = sliderNormalize(value, this.settings());

        if (!sliderEqual(this.value(), value) || (confirmEmpty && this.empty())) this.updateSelection(value);
    }

    private updateSelection(value: KbqSliderValue): void {
        this.formValueMissing.set(false);
        this.current.set(value);
        const selection = this.value();

        this.syncNamedInputs();
        this.onChange(value);
        this.valueChange.emit(selection);
    }

    private syncNamedInputs(): void {
        // A change handler can submit the native form before Angular renders the value binding.
        for (const [index, { nativeElement }] of this.namedInputs().entries()) {
            const value = String(this.thumbValue(index));

            if (nativeElement.value !== value) nativeElement.value = value;
        }
    }

    /** Confirms the displayed selection, including the first choice in an empty form control. @docs-private */
    protected commitValue(start: KbqSliderValue | null, source: KbqSliderCommit['source']): boolean {
        const value = this.value();

        if (this.empty()) this.changeValue(value, true);
        else if (start !== null && sliderEqual(sliderNormalize(start, this.settings()), value)) return false;

        this.valueCommit.emit({ value, source });

        return true;
    }

    protected move(index: number, value: number): number {
        if (this.disabled() || this.readonly()) return index;
        const result = sliderMove(this.value(), index, value, this.settings(), this.thumbCollisionBehavior());

        this.changeValue(result.value);

        return result.index;
    }

    protected stepTarget(current: number, delta: number, isBigStep: boolean): number {
        if (this.step() !== null || (isBigStep && this.bigStep() !== undefined)) return sliderAdd(current, delta);

        const stops = sliderStops(this.settings());
        const index = Math.max(0, Math.min(stops.length - 1, stops.indexOf(current) + delta));

        return stops[index] ?? current;
    }

    protected skipSwapGap(index: number, next: number): number {
        const values = this.values();

        if (values.length !== 2 || this.thumbCollisionBehavior() !== 'swap') return next;

        const direction = index === 0 ? 1 : -1;
        const current = this.thumbValue(index);
        const neighbour = this.thumbValue(1 - index);
        const settings = this.settings();
        const gap = sliderGap(settings);
        const limit = sliderSnap(sliderAdd(neighbour, -direction * gap), settings, index === 0 ? -1 : 1);

        if (current !== limit) return next;
        const target = sliderSnap(next, settings);

        // At the nearest legal stop, stepping towards the neighbour must skip the minimum gap.
        if ((target - current) * direction <= 0 || (target - neighbour) * direction > 0) return next;

        return sliderSnap(sliderAdd(neighbour, direction * gap), settings, direction);
    }

    protected thumbMin(index: number): number {
        const min = sliderSnap(this.bounds().min, this.settings());

        if (index !== 1 || this.thumbCollisionBehavior() === 'swap') return min;
        const lower = this.thumbCollisionBehavior() === 'push' ? min : this.thumbValue(0);

        return sliderSnap(sliderAdd(lower, sliderGap(this.settings())), this.settings(), 1);
    }

    protected thumbMax(index: number): number {
        const max = sliderSnap(this.bounds().max, this.settings(), -1);

        if (this.values().length === 1 || index !== 0 || this.thumbCollisionBehavior() === 'swap') return max;
        const upper = this.thumbCollisionBehavior() === 'push' ? max : this.thumbValue(1);

        return sliderSnap(sliderAdd(upper, -sliderGap(this.settings())), this.settings(), -1);
    }

    protected thumbLabel(index: number): string {
        const label = this.thumbAriaLabels()[index];

        const { slider, sliderStart, sliderEnd } = this.locale();

        if (this.values().length === 1) return label || this.ariaLabel() || slider || ruRULocaleData.a11y.slider;
        if (label) return label;

        return [
            this.ariaLabel(),
            index === 0
                ? (sliderStart ?? ruRULocaleData.a11y.sliderStart)
                : (sliderEnd ?? ruRULocaleData.a11y.sliderEnd)
        ]
            .filter(Boolean)
            .join(' ');
    }

    protected thumbLabelledBy(index: number): string | null {
        const labelledBy = this.labelledBy();

        return labelledBy && this.values().length === 2
            ? `${labelledBy} ${this.id()}-thumb-${index}-label`
            : labelledBy;
    }

    protected inputName(index: number): string | null {
        const name = this.name();

        return name && this.values().length === 2 ? `${name}[${index}]` : name;
    }

    protected abstract finishInteraction(): void;

    /** Focuses the first interactive element. */
    abstract focus(options?: FocusOptions): void;

    /** @docs-private */
    abstract onContainerClick(event: MouseEvent): void;
}
