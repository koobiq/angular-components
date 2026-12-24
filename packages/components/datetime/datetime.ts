import { _IdGenerator, FocusMonitor, InputModalityDetector } from '@angular/cdk/a11y';
import { BACKSPACE, hasModifierKey, LEFT_ARROW, RIGHT_ARROW } from '@angular/cdk/keycodes';
import { DOCUMENT } from '@angular/common';
import {
    type AfterContentInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    type DoCheck,
    effect,
    ElementRef,
    inject,
    Injector,
    input,
    linkedSignal,
    type OnChanges,
    type OnInit,
    Renderer2,
    signal,
    type SimpleChanges,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    type AbstractControl,
    type ControlValueAccessor,
    FormControl,
    FormGroupDirective,
    NG_VALIDATORS,
    NG_VALUE_ACCESSOR,
    NgControl,
    NgForm,
    ReactiveFormsModule,
    type ValidationErrors,
    type Validator
} from '@angular/forms';
import {
    DateAdapter,
    ErrorStateMatcher,
    KbqErrorStateTracker,
    KbqFieldSizingContent,
    kbqInjectA11yLocaleConfiguration,
    kbqInjectA11yLocaleConfiguration,
    kbqIsDateTimeMaskDigitKey,
    kbqResolveTimeFormat,
    kbqSetSelectionRange,
    KbqTestId
} from '@koobiq/components/core';
import { KbqDatepicker, KbqDatepickerInput } from '@koobiq/components/datepicker';
import { KBQ_FORM_FIELD, KbqFormFieldControl } from '@koobiq/components/form-field';
import { DEFAULT_TIME_FORMAT, KbqTimepicker, TimeFormats } from '@koobiq/components/timepicker';

/** The element focused in `node`'s own document or shadow root, not the shadow host. */
function activeElementOf(node: Node): Element | null {
    // Prerender's DOM has no `getRootNode`. Nothing is focused there, so the document fallback is enough.
    const root = typeof node.getRootNode === 'function' ? node.getRootNode() : node.ownerDocument;

    return root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
}

/** A date, a separator of date and time, and a time: `11.11.2026 20:20`, `2026-11-11T20:20:00`. */
const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Key of the error `KbqDatetime` reports for a text that is not a date and time, or for a single part filled in. */
export const KBQ_DATETIME_PARSE_ERROR = 'kbqDatetimeParse';

/** Key of the error `KbqDatetime` reports for a value before its `min`. */
export const KBQ_DATETIME_MIN_ERROR = 'kbqDatetimeMin';

/** Key of the error `KbqDatetime` reports for a value after its `max`. */
export const KBQ_DATETIME_MAX_ERROR = 'kbqDatetimeMax';

/** Keys of the errors the date and the time inputs report for a text they cannot parse. */
const DATE_PARSE_ERROR = 'kbqDatepickerParse';
const TIME_PARSE_ERROR = 'kbqTimepickerParse';

/** The form field the datetime sits in, handed on to the inputs of its own view. */
const parentFormField = () => inject(KBQ_FORM_FIELD, { optional: true, skipSelf: true });

/**
 * A date and a time in one form field: a date input with a calendar and a time input that share one value.
 *
 * The value is a date of the date adapter, and it is `null` until both parts are filled in.
 */
@Component({
    selector: 'kbq-datetime',
    imports: [
        ReactiveFormsModule,
        KbqDatepicker,
        KbqDatepickerInput,
        KbqTimepicker,
        KbqFieldSizingContent,
        KbqTestId
    ],
    template: `
        <input
            class="kbq-datetime__date"
            kbqTestId="datetime-date-input"
            kbqFieldSizingContent
            [id]="id() + '-date'"
            [kbqDatepicker]="calendar"
            [formControl]="dateControl"
            [min]="minDate()"
            [max]="maxDate()"
            [required]="required()"
            [attr.aria-label]="a11yLocaleConfiguration().date"
            [attr.aria-invalid]="errorState() || null"
        />
        <input
            #timeElement
            class="kbq-datetime__time"
            kbqTestId="datetime-time-input"
            kbqTimepicker
            [id]="id() + '-time'"
            [formControl]="timeControl"
            [format]="format()"
            [required]="required()"
            [attr.aria-label]="a11yLocaleConfiguration().time"
            [attr.aria-invalid]="errorState() || null"
        />
        <kbq-datepicker #calendar [minDate]="minDate()" [maxDate]="maxDate()" (closed)="onCalendarClosed()" />
    `,
    styleUrl: './datetime.scss',
    providers: [
        { provide: NG_VALUE_ACCESSOR, useExisting: KbqDatetime, multi: true },
        { provide: NG_VALIDATORS, useExisting: KbqDatetime, multi: true },
        { provide: KbqFormFieldControl, useExisting: KbqDatetime }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    // The date input anchors its calendar to the form field it finds on its host, which here is the datetime.
    viewProviders: [{ provide: KBQ_FORM_FIELD, useFactory: parentFormField }],
    host: {
        class: 'kbq-datetime',
        role: 'group',
        '[attr.id]': 'id()',
        '[attr.aria-labelledby]': 'formField?.labelId()',
        '[class.kbq-disabled]': 'disabled()',
        '[class.kbq-datetime_seconds]': 'hasSeconds()',
        '(focusin)': 'onFocusIn()',
        '(focusout)': 'onFocusOut($event)'
    },
    exportAs: 'kbqDatetime'
})
export class KbqDatetime<D>
    implements KbqFormFieldControl<D>, ControlValueAccessor, Validator, OnInit, OnChanges, DoCheck, AfterContentInit
{
    private readonly uid = inject(_IdGenerator).getId('kbq-datetime-');
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly renderer = inject(Renderer2);
    private readonly document = inject(DOCUMENT);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly modalityDetector = inject(InputModalityDetector);
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter, { optional: true })!;

    /** @docs-private */
    protected readonly a11yLocaleConfiguration = kbqInjectA11yLocaleConfiguration();

    /** Object used to control when error messages are shown. */
    readonly errorStateMatcher = input<ErrorStateMatcher>();

    /** @docs-private */
    readonly idInput = input<string | undefined>(undefined, { alias: 'id' });

    /** Whether the control is required. Defaults to `false`. */
    readonly required = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly disabledInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    private readonly errorStateTracker = new KbqErrorStateTracker(
        inject(ErrorStateMatcher),
        null,
        inject(FormGroupDirective, { optional: true }),
        inject(NgForm, { optional: true })
    );

    /** @docs-private */
    protected readonly formField = parentFormField();

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    readonly errorState = this.errorStateTracker.errorState;

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    readonly controlType = 'datetime';

    /**
     * Implemented as part of KbqFormFieldControl: the caption of the form field names the group of two inputs.
     *
     * @docs-private
     */
    readonly isNativeLabelSupported = false;

    /**
     * Implemented as part of KbqFormFieldControl. Each part renders a placeholder of its own.
     *
     * @docs-private
     */
    readonly placeholder = signal(null).asReadonly();

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    ngControl: NgControl | null = null;

    /** Unique id of the element, generated when not provided. */
    readonly id = computed(() => this.idInput() || this.uid);

    /** Whether the control is disabled. Also set by the bound form control. Defaults to `false`. */
    readonly disabled = linkedSignal(() => this.disabledInput());

    /** Time format the time part parses and renders. Defaults to `TimeFormats.HHmm`. */
    readonly format = input<TimeFormats>(DEFAULT_TIME_FORMAT);

    /**
     * Earliest date and time the control accepts, reported as `kbqDatetimeMin`. The calendar disables the days
     * before it. Defaults to `null`.
     */
    readonly min = input<D | null>(null);

    /**
     * Latest date and time the control accepts, reported as `kbqDatetimeMax`. The calendar disables the days
     * after it. Defaults to `null`.
     */
    readonly max = input<D | null>(null);

    private readonly valueState = signal<D | null>(null);

    /** Last complete value, kept after an intermediate null so hidden seconds survive the next combine. */
    private editBase: D | null = null;

    /** @docs-private */
    protected readonly hasSeconds = computed(() => this.format() === TimeFormats.HHmmss);

    /** @docs-private */
    protected readonly minDate = computed(() => this.validOrNull(this.min()));

    /** @docs-private */
    protected readonly maxDate = computed(() => this.validOrNull(this.max()));

    /** The date and time the control holds, `null` until both parts are filled in. */
    readonly value = this.valueState.asReadonly();

    private readonly focusedState = signal(false);

    /**
     * Implemented as part of KbqFormFieldControl. Stays `true` while the focus is in the calendar.
     *
     * @docs-private
     */
    readonly focused = this.focusedState.asReadonly();

    /** The calendar of the date part, for a `kbq-datepicker-toggle-icon` placed in the form field. */
    readonly datepicker = viewChild.required<KbqDatepicker<D>>(KbqDatepicker);
    private readonly dateInput = viewChild<KbqDatepickerInput<D>>(KbqDatepickerInput);
    private readonly timeInput = viewChild<KbqTimepicker<D>>(KbqTimepicker);
    private readonly timeElement = viewChild<ElementRef<HTMLInputElement>>('timeElement');

    /** What each part reported last: the parts re-emit a value they already gave when only its validity is refreshed. */
    private lastDate: D | null = null;
    private lastTime: D | null = null;

    /** Whether the form control was last told that the parts are unparseable or half filled. */
    private reportedParseError = false;

    /** Set by a day picked for an empty time part: the calendar hands the focus on to the hours. */
    private focusTimeOnClose = false;

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    readonly empty = computed(() => (this.dateInput()?.empty() ?? true) && (this.timeInput()?.empty() ?? true));

    /** @docs-private */
    protected readonly dateControl = new FormControl<D | null>(null);

    /** @docs-private */
    protected readonly timeControl = new FormControl<D | null>(null);

    constructor() {
        if (!this.adapter) {
            throw Error(
                'KbqDatetime: No provider found for DateAdapter. You must import one of the following modules at ' +
                    'your application root: KbqLuxonDateModule, KbqMomentDateModule, or provide a custom implementation.'
            );
        }

        this.dateControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((date) => this.onDateChange(date));
        this.timeControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((time) => this.onTimeChange(time));

        effect(() => {
            const disabled = this.disabled();

            untracked(() => {
                for (const control of [this.dateControl, this.timeControl]) {
                    if (disabled) {
                        control.disable({ emitEvent: false });
                    } else {
                        control.enable({ emitEvent: false });
                    }
                }
            });
        });

        // In the capture phase: the inputs handle the same keys themselves, and each keeps the caret inside.
        const element = this.elementRef.nativeElement;
        const listeners = [
            this.renderer.listen(element, 'keydown', (event: KeyboardEvent) => this.onKeydown(event), {
                capture: true
            }),
            this.renderer.listen(element, 'paste', (event: ClipboardEvent) => this.onPaste(event), { capture: true }),
            this.renderer.listen(element, 'drop', (event: DragEvent) => this.onDrop(event), { capture: true })
        ];

        inject(DestroyRef).onDestroy(() => listeners.forEach((unlisten) => unlisten()));
    }

    ngOnChanges(changes: SimpleChanges): void {
        // Not in an effect, which runs after the template has read the errors of the form control.
        if (changes['min'] || changes['max']) this.validatorOnChange();
    }

    ngOnInit(): void {
        // Here rather than in the constructor: the form directive is created with this class as its value accessor.
        this.ngControl = this.injector.get(NgControl, null, { self: true, optional: true });
        this.errorStateTracker.ngControl = this.ngControl;
    }

    ngDoCheck(): void {
        if (this.ngControl) this.updateErrorState();
    }

    ngAfterContentInit(): void {
        // The first `ngDoCheck()` runs before the form directive of the same element has validated its control.
        this.updateErrorState();
    }

    private onChange: (value: D | null) => void = () => {};

    private onTouched: () => void = () => {};

    private validatorOnChange: () => void = () => {};

    /** Focuses the first part left empty, the date part when there is none. */
    focus(options?: FocusOptions): void {
        const dateInput = this.dateInput();
        const timeInput = this.timeInput();
        const timeElement = this.timeElement()?.nativeElement;

        if (!dateInput || !timeInput || !timeElement) return;

        const target = !dateInput.empty() && timeInput.empty() ? timeElement : dateInput.elementRef.nativeElement;

        target.focus(options);
    }

    /** Opens the calendar. */
    open(): void {
        this.datepicker().open();
    }

    /** Closes the calendar. */
    close(): void {
        this.datepicker().close();
    }

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    onContainerClick(event: MouseEvent): void {
        if (!this.elementRef.nativeElement.contains(event.target as Node)) this.focus();
    }

    /** @docs-private */
    writeValue(value: D | null): void {
        untracked(() => {
            const newValue = this.validOrNull(value);

            this.valueState.set(newValue);
            this.editBase = newValue;
            this.writeParts(newValue, true);
        });
    }

    /** @docs-private */
    registerOnChange(fn: (value: D | null) => void): void {
        this.onChange = fn;
    }

    /** @docs-private */
    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    /** @docs-private */
    registerOnValidatorChange(fn: () => void): void {
        this.validatorOnChange = fn;
    }

    /** @docs-private */
    setDisabledState(isDisabled: boolean): void {
        this.disabled.set(isDisabled);
    }

    /** @docs-private */
    validate(control: AbstractControl): ValidationErrors | null {
        // Untracked, as `writeValue()`: a form control set from a consumer's `effect()` validates on the spot.
        return untracked(() => {
            const text = this.parseErrorText();

            // Here rather than where a revalidation is asked for: the form control also validates on its own,
            // as on a reset.
            this.reportedParseError = text !== null;

            if (text !== null) return { [KBQ_DATETIME_PARSE_ERROR]: { text } };

            const actual = this.validOrNull(control.value);
            const min = this.minDate();
            const max = this.maxDate();

            if (actual && min && this.adapter.compareDateTime(min, actual) > 0) {
                return { [KBQ_DATETIME_MIN_ERROR]: { min, actual } };
            }

            if (actual && max && this.adapter.compareDateTime(max, actual) < 0) {
                return { [KBQ_DATETIME_MAX_ERROR]: { max, actual } };
            }

            return null;
        });
    }

    /** @docs-private */
    protected onFocusIn(): void {
        this.focusedState.set(true);
    }

    /** @docs-private */
    protected onFocusOut(event: FocusEvent): void {
        if (this.elementRef.nativeElement.contains(event.relatedTarget as Node | null)) return;

        // The focus went into the calendar, which gives it back or reports its own close.
        if (this.datepicker().opened) return;

        this.onBlur();
    }

    /** @docs-private */
    protected onCalendarClosed(): void {
        const timeElement = this.timeElement()?.nativeElement;

        if (this.focusTimeOnClose && timeElement) {
            this.focusTimeOnClose = false;
            this.focusMonitor.focusVia(timeElement, this.modalityDetector.mostRecentModality ?? 'program');
            this.selectHours(timeElement);

            return;
        }

        if (!this.elementRef.nativeElement.contains(this.document.activeElement)) this.onBlur();
    }

    private updateErrorState(): void {
        this.errorStateTracker.errorStateMatcher = this.errorStateMatcher();
        this.errorStateTracker.updateErrorState();
    }

    private onBlur(): void {
        if (!this.focusedState()) return;

        this.focusedState.set(false);
        this.onTouched();

        if (!this.valueState()) {
            this.editBase = null;
        }

        // The part that was left has reported its text by now: its `blur` comes before this `focusout`.
        this.revalidateOnParseErrorChange();
    }

    private onDateChange(date: D | null): void {
        if (this.sameDateTime(date, this.lastDate)) return;

        this.lastDate = date;

        if (!date) {
            this.commit(null);

            return;
        }

        const time = this.timeControl.value;

        this.focusTimeOnClose = !time && this.datepicker().opened;
        this.commit(this.combine(date, time));
    }

    private onTimeChange(time: D | null): void {
        if (this.sameDateTime(time, this.lastTime)) return;

        this.lastTime = time;

        const date = this.dateControl.value;

        this.commit(date && time ? this.combine(date, time) : null);
    }

    /** Takes a value the user produced: aligns both parts with it and reports it to the form. */
    private commit(value: D | null): void {
        if (value) this.writeParts(value);

        if (!this.sameDateTime(value, this.valueState())) {
            this.valueState.set(value);

            if (value) {
                this.editBase = value;
            }

            this.onChange(value);
        }

        this.revalidateOnParseErrorChange();
    }

    /**
     * Writes the value to the parts that hold another one. A part holding the same one keeps its text and its caret:
     * it is the one being typed in.
     */
    private writeParts(value: D | null, force: boolean = false): void {
        this.writePart(this.dateControl, value, this.dateInput()?.elementRef.nativeElement, force);
        this.writePart(this.timeControl, value, this.timeElement()?.nativeElement, force);
        this.lastDate = this.lastTime = value;
    }

    /**
     * Writes the full instant. A child whose visible fields already match still has to take it, or a later
     * time-zone change converts the two parts from different moments. The focused child's selection is put back.
     */
    private writePart(
        control: FormControl<D | null>,
        value: D | null,
        element: HTMLInputElement | undefined,
        force: boolean
    ): void {
        if (!force && this.sameDateTime(control.value, value)) {
            return;
        }

        const active = !!element && activeElementOf(element) === element;
        const start = element?.selectionStart ?? 0;
        const end = element?.selectionEnd ?? 0;

        control.setValue(value, { emitEvent: false });

        if (element && active) {
            kbqSetSelectionRange(element, start, end);
        }
    }

    /**
     * The day of `date` at the time of `time`, or at midnight when no time is given.
     *
     * Each part fills the half it does not render from the current moment when it starts empty, so the
     * milliseconds are kept only from a value that was already there.
     */
    private combine(date: D, time: D | null): D {
        const current = this.valueState() ?? this.editBase;

        return this.adapter.createDateTime(
            this.adapter.getYear(date),
            this.adapter.getMonth(date),
            this.adapter.getDate(date),
            time ? this.adapter.getHours(time) : 0,
            time ? this.adapter.getMinutes(time) : 0,
            time && this.hasSeconds()
                ? this.adapter.getSeconds(time)
                : time && current
                  ? this.adapter.getSeconds(current)
                  : 0,
            current ? this.adapter.getMilliseconds(current) : 0
        );
    }

    /** The text of the parts when it does not make a date and time, `null` when it does or while it is typed. */
    private parseErrorText(): string | null {
        const dateInput = this.dateInput();
        const timeInput = this.timeInput();

        if (!dateInput || !timeInput || this.focusedState()) return null;

        const dateError = this.dateControl.getError(DATE_PARSE_ERROR);
        const timeError = this.timeControl.getError(TIME_PARSE_ERROR);
        const dateFilled = this.isPartFilled(dateInput.viewValue) || !!dateError;
        const timeFilled = this.isPartFilled(timeInput.viewValue) || !!timeError;
        const halfFilled = dateFilled !== timeFilled;
        const unparsed = !!dateError || !!timeError;

        if (!halfFilled && !unparsed) return null;

        const dateText = dateError?.text ?? (this.isPartFilled(dateInput.viewValue) ? dateInput.viewValue : '');
        const timeText = timeError?.text ?? (this.isPartFilled(timeInput.viewValue) ? timeInput.viewValue : '');

        return `${dateText} ${timeText}`.trim();
    }

    /** Whether a part shows real digits, as opposed to an empty string or a mask template. */
    private isPartFilled(viewValue: string): boolean {
        return /\d/.test(viewValue);
    }

    private revalidateOnParseErrorChange(): void {
        if ((this.parseErrorText() !== null) !== this.reportedParseError) this.validatorOnChange();
    }

    private onKeydown(event: KeyboardEvent): void {
        const dateInput = this.dateInput();
        const timeInput = this.timeInput();
        const dateElement = dateInput?.elementRef.nativeElement;
        const timeElement = this.timeElement()?.nativeElement;
        const dateFormat = dateInput?.dateInputFormat ?? '';

        if (!dateElement || !timeElement || hasModifierKey(event)) return;

        const { keyCode, target } = event;

        if (target === dateElement && dateInput) {
            if (keyCode === RIGHT_ARROW && (dateInput.empty() || this.isCaretAtCleanEnd(dateElement))) {
                this.moveFocus(event, timeElement);
                this.selectHours(timeElement);
            } else if (kbqIsDateTimeMaskDigitKey(event.key)) {
                this.advanceToTimeOnceDateIsTyped(dateElement, timeElement);
            }
        } else if (target === timeElement && timeInput && dateInput) {
            const leavesTime =
                (keyCode === LEFT_ARROW && timeElement.selectionStart === 0) ||
                (keyCode === BACKSPACE && timeInput.empty());

            if (leavesTime) {
                this.moveFocus(event, dateElement);

                if (dateInput.empty()) {
                    kbqSetSelectionRange(dateElement, 0, 0);
                } else if (this.isDateInputComplete()) {
                    kbqSetSelectionRange(
                        dateElement,
                        this.lastPartStart(dateElement.value, dateFormat),
                        dateElement.value.length
                    );
                }
            }
        }
    }

    /** Hands a key over to the other part, keeping it from the part it was pressed in. */
    private moveFocus(event: KeyboardEvent, element: HTMLInputElement): void {
        event.preventDefault();
        event.stopPropagation();
        element.focus();
    }

    /**
     * Moves the focus to the hours when the digit being typed completes the last part of the date.
     *
     * The date input parses the key on a timer and selects the part on another one, set from the first. Three
     * timers from here run after both: each is queued behind the one the date input has set by then.
     */
    private advanceToTimeOnceDateIsTyped(dateElement: HTMLInputElement, timeElement: HTMLInputElement): void {
        const format = this.dateInput()!.dateInputFormat;
        const wasComplete = this.isDateInputComplete();
        const selectionStart = dateElement.selectionStart ?? 0;
        const selectionEnd = dateElement.selectionEnd ?? 0;
        const typesLastPart =
            this.effectiveCaret(dateElement, selectionStart) >= this.lastPartStart(dateElement.value, format);

        if (!typesLastPart) return;

        // When the date is already complete, advance only when the final digit of the last part is entered,
        // not on the first digit of overwriting the year.
        const finishesLastDigit =
            !wasComplete || (selectionStart === selectionEnd && selectionStart === dateElement.value.length - 1);

        if (!finishesLastDigit) return;

        const timeWasEmpty = this.timeInput()?.empty() ?? true;
        const afterDateInput = (work: () => void) => setTimeout(() => setTimeout(() => setTimeout(work)));

        afterDateInput(() => {
            if (activeElementOf(dateElement) !== dateElement) return;
            if (!this.isDateInputComplete()) return;

            this.focusMonitor.focusVia(timeElement, this.modalityDetector.mostRecentModality ?? 'program');

            if (timeWasEmpty) {
                timeElement.select();
            } else {
                this.selectHours(timeElement);
            }
        });
    }

    /** Whether the date part has a complete, parseable value rather than a mask template. */
    private isDateInputComplete(): boolean {
        const dateInput = this.dateInput();

        return !!dateInput && !dateInput.empty() && !/\p{L}/u.test(dateInput.viewValue);
    }

    private onPaste(event: ClipboardEvent): void {
        this.takeDateTimeText(event, event.clipboardData?.getData('text'));
    }

    private onDrop(event: DragEvent): void {
        if (!this.takeDateTimeText(event, event.dataTransfer?.getData('text'))) return;

        // As the parts do for a drop of their own: a window that is not active, where a drag from another one
        // ends, fires no focus event.
        this.timeElement()?.nativeElement.focus();
        this.onTouched();
    }

    /**
     * Splits a date and time pasted or dropped as one text between the parts. Returns whether the text was taken:
     * anything else is left to the part it lands in.
     */
    private takeDateTimeText(event: Event, text: string | undefined): boolean {
        const dateInput = this.dateInput();
        const match = text?.trim().match(this.dateTimeTextPattern());

        if (!dateInput || !match || this.disabled()) return false;

        const [, dateText, hours, minutes, seconds] = match;

        if (!dateText || !hours || !minutes) return false;

        const format = dateInput.dateInputFormat;
        const separator = format.match(/[^a-zA-Z]/)?.[0] ?? '';
        const date = this.validOrNull(this.adapter.parse(dateText.replace(/\D/g, separator), format));

        if (!date || +hours > 23 || +minutes > 59 || +(seconds ?? 0) > 59) return false;

        event.preventDefault();
        event.stopPropagation();

        const value = this.adapter.createDateTime(
            this.adapter.getYear(date),
            this.adapter.getMonth(date),
            this.adapter.getDate(date),
            +hours,
            +minutes,
            +(seconds ?? 0),
            0
        );

        // Both parts, whatever they hold: one may show a half edited text over the very value that came.
        this.writeParts(value, true);
        this.commit(value);

        return true;
    }

    private selectHours(timeElement: HTMLInputElement): void {
        if (this.timeInput()?.empty()) {
            kbqSetSelectionRange(timeElement, 0, 0);

            return;
        }

        const end = timeElement.value.indexOf(this.timeSeparator());

        if (end > 0) kbqSetSelectionRange(timeElement, 0, end);
    }

    /** Whether the caret or selection reaches the end of the entered digits, template tail excluded. */
    private isCaretAtCleanEnd(element: HTMLInputElement): boolean {
        const lastDigit = element.value.search(/\d(?!.*\d)/);

        return (element.selectionEnd ?? 0) >= (lastDigit === -1 ? 0 : lastDigit + 1);
    }

    /** Separator the time part renders, taken from the same format the time input derives. */
    private timeSeparator(): string {
        const format = kbqResolveTimeFormat(this.adapter.config.variables, this.hasSeconds());
        const match = format.match(/[Hh]+(?<separator>[^HhMmSs]+)/);

        return match?.groups?.['separator'] ?? ':';
    }

    /** A date, a date/time separator, and a time whose separator matches the time part. */
    private dateTimeTextPattern(): RegExp {
        const separator = escapeRegExp(this.timeSeparator());
        const timeSeparator = separator === ':' ? ':' : `${separator}|:`;

        return new RegExp(
            `^(\\d+\\D\\d+\\D\\d+)(?:\\s*,\\s*|\\s+|T)(\\d{1,2})(?:${timeSeparator})(\\d{2})(?:(?:${timeSeparator})(\\d{2}))?$`
        );
    }

    /** Index the last part of a rendered date starts at: the year of `11.11.2026`, the day of `2026-11-11`. */
    private lastPartStart(text: string, format: string): number {
        const separator = format.match(/[^a-zA-Z]/)?.[0] ?? '';
        const lastSeparator = separator ? text.lastIndexOf(separator) : -1;

        return lastSeparator >= 0 ? lastSeparator + 1 : 0;
    }

    /** Caret after the separators a mask skips, so a digit typed on the separator still completes the last part. */
    private effectiveCaret(element: HTMLInputElement, caret: number): number {
        const separator = (this.dateInput()?.dateInputFormat ?? '').match(/[^a-zA-Z]/)?.[0];
        let position = caret;

        while (separator && element.value[position] === separator) {
            position++;
        }

        return position;
    }

    private sameDateTime(first: D | null, second: D | null): boolean {
        return first !== null && second !== null ? this.adapter.compareDateTime(first, second) === 0 : first === second;
    }

    private validOrNull(value: unknown): D | null {
        const date = this.adapter.deserialize(value);

        return date !== null && this.adapter.isDateInstance(date) && this.adapter.isValid(date) ? date : null;
    }
}
