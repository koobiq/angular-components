import { NgTemplateOutlet } from '@angular/common';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    forwardRef,
    inject,
    Injector,
    input,
    linkedSignal,
    model,
    numberAttribute,
    output,
    signal,
    type TemplateRef,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    type AbstractControl,
    type AsyncValidatorFn,
    type ControlValueAccessor,
    FormControl,
    NG_VALUE_ACCESSOR,
    NgControl,
    ReactiveFormsModule,
    TouchedChangeEvent,
    type ValidationErrors,
    type ValidatorFn,
    Validators
} from '@angular/forms';
import { filter, merge, type Observable, of } from 'rxjs';
import { DateAdapter, KbqAbsoluteLongDateTimePipe, KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqDatepickerModule } from '@koobiq/components/datepicker';
import { KbqFieldset, KbqFieldsetItem, KbqFormField, KbqPrefix, KbqSuffix } from '@koobiq/components/form-field';
import { KbqIcon } from '@koobiq/components/icon';
import { KbqTimepicker } from '@koobiq/components/timepicker';
import {
    KbqInlineEdit,
    type KbqInlineEditMode,
    KbqInlineEditPlaceholder,
    type KbqInlineEditSaveErrorContext,
    type KbqInlineEditSaveHandler,
    KbqInlineEditViewMode
} from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-input';
import { bindPresetControl } from './preset-control';

/**
 * Inline edit for a date and a time, edited in a date picker and a time picker side by side.
 *
 * View mode shows the saved date and time in the long format of `DateFormatter`. An empty value shows
 * `placeholder`, or the localized empty label when no placeholder is set. The editor stays open while either
 * part is empty, and the form control changes only once both are filled. Needs a date adapter and a
 * `DateFormatter` provider.
 *
 * The validators of the form control check the value the two parts make together, and keep the editor open while
 * they reject it.
 */
@Component({
    selector: 'kbq-inline-edit-datetime',
    imports: [
        NgTemplateOutlet,
        ReactiveFormsModule,
        KbqInlineEdit,
        KbqInlineEditPlaceholder,
        KbqInlineEditViewMode,
        KbqFieldset,
        KbqFieldsetItem,
        KbqFormField,
        KbqPrefix,
        KbqSuffix,
        KbqIcon,
        KbqDatepickerModule,
        KbqTimepicker,
        KbqAbsoluteLongDateTimePipe
    ],
    template: `
        <kbq-inline-edit
            [getValueHandler]="readValue"
            [setValueHandler]="restoreValue"
            [showActions]="showActions()"
            [disabled]="isDisabled()"
            [saveHandler]="saveHandler()"
            [validationTooltip]="validationTooltip()"
            [showTooltipOnError]="showTooltipOnError()"
            [mode]="mode()"
            [compareWith]="compareWith()"
            [aria-label]="ariaLabel()"
            [editModeWidth]="editModeWidth()"
            (modeChange)="mode.set($event)"
            (saved)="saved.emit()"
            (saveError)="saveError.emit($event)"
        >
            <ng-content select="kbq-label" />
            @if (viewTemplate(); as view) {
                <ng-template let-value kbqInlineEditViewMode>
                    <ng-container *ngTemplateOutlet="view.template; context: { $implicit: value }" />
                </ng-template>
            } @else {
                <div kbqInlineEditViewMode class="kbq-inline-edit-datetime__text">
                    @if (displayed(); as value) {
                        {{ value | kbqAbsoluteLongDateTime }}
                    } @else {
                        <span kbqInlineEditPlaceholder>{{ placeholder() || empty() }}</span>
                    }
                </div>
            }
            <kbq-fieldset kbqInlineEditEditMode class="kbq-inline-edit-datetime__fields">
                <kbq-form-field kbqFieldsetItem class="kbq-inline-edit-datetime__date">
                    <input [kbqDatepicker]="datepicker" [formControl]="dateControl" />
                    <kbq-datepicker-toggle-icon kbqSuffix [for]="datepicker" />
                    <kbq-datepicker #datepicker />
                </kbq-form-field>
                <kbq-form-field kbqFieldsetItem class="kbq-inline-edit-datetime__time">
                    <i kbq-icon="kbq-clock_16" kbqPrefix></i>
                    <input kbqTimepicker [formControl]="timeControl" />
                </kbq-form-field>
            </kbq-fieldset>
        </kbq-inline-edit>
    `,
    providers: [
        { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => KbqInlineEditDateTime), multi: true }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-inline-edit-datetime'
    },
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ]
})
export class KbqInlineEditDateTime<D = unknown> implements ControlValueAccessor {
    private readonly injector = inject(Injector);
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter);
    private readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    /**
     * Whether to show save/cancel action buttons in edit mode. Defaults to `false`.
     */
    readonly showActions = input<boolean, boolean | string | null | undefined>(false, {
        transform: booleanAttribute
    });

    /**
     * Disables the component, preventing interaction and mode switching. Defaults to `false`.
     */
    readonly disabled = input<boolean, boolean | string | null | undefined>(false, {
        transform: booleanAttribute
    });

    /**
     * Saves a valid value in the background: edit mode closes right away and view mode reports how the request
     * went. Without it, a valid value is saved immediately.
     */
    readonly saveHandler = input<KbqInlineEditSaveHandler>();

    /** Custom validation tooltip message. */
    readonly validationTooltip = input<string | TemplateRef<unknown>>();

    /**
     * Whether to automatically show validation error tooltips on save attempts.
     * Has no effect unless `validationTooltip` is set. Defaults to `true`.
     */
    readonly showTooltipOnError = input<boolean, boolean | string | null | undefined>(true, {
        transform: booleanAttribute
    });

    /**
     * Current mode. Two-way bindable: `[(mode)]` opens and closes the editor programmatically, and
     * `(modeChange)` alone reports every transition. Defaults to `'view'`.
     */
    readonly mode = model<KbqInlineEditMode>('view');

    /**
     * Whether the value still equals the one the editor opened with, in which case `saveHandler` is not called.
     * Bind `null` to send every time. Defaults to the same date and time by the date adapter, two empty values
     * included.
     */
    readonly compareWith = input<((a: any, b: any) => boolean) | null>((a, b) => this.sameDateTime(a, b));

    /**
     * Accessible name of the control that opens the editor. Defaults to the localized "Edit".
     */
    readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

    /** Custom width in pixels for the edit mode overlay. Auto-calculated if not set. */
    readonly editModeWidth = input(undefined, { transform: numberAttribute });

    /**
     * Text shown when the value is empty, in place of the localized empty label.
     */
    readonly placeholder = input<string>();

    /** Emitted when the inline edit is saved successfully. */
    readonly saved = output();

    /** Emitted when a `saveHandler` request fails. Silent once the row is destroyed; `saveErrorHandler` is not. */
    readonly saveError = output<KbqInlineEditSaveErrorContext>();

    /**
     * Consumer view template. `ng-content` does not project an `ng-template`, so the preset renders a stand-in
     * template that `KbqInlineEdit` outlets with `displayedValue`.
     *
     * @docs-private
     */
    protected readonly viewTemplate = contentChild(KbqInlineEditViewMode);
    private readonly inlineEdit = viewChild(KbqInlineEdit);

    private readonly disabledFromForms = signal(false);

    /** Skips the forms callback while `writeValue` or `restoreValue` is the one moving the parts. */
    private writing = false;

    /** Last value the parent got or wrote, so a value the parts produce again is not sent twice. */
    private lastForwarded: D | null = null;

    /**
     * Value the parent wrote or a cancel restored, and the instance both parts were given for it, moved into the
     * zone of the adapter. Parts still holding that instance make the written value itself.
     */
    private readonly written = signal<{ value: D | null; parts: D | null }>({ value: null, parts: null });

    /**
     * The date part. Only its year, month and day make the value. Not the form control of the accessor, whose
     * value neither part holds alone.
     *
     * @docs-private
     */
    protected readonly dateControl = new FormControl<D | null>(null, Validators.required);

    private readonly date = bindPresetControl(this.dateControl).current;

    /**
     * The time part. Only its hours, minutes, seconds and milliseconds make the value.
     *
     * @docs-private
     */
    protected readonly timeControl = new FormControl<D | null>(null, Validators.required);
    private readonly time = bindPresetControl(this.timeControl).current;

    /** The value the parts make together, `null` while either is empty. */
    private readonly combined = computed(() => this.valueOf(this.date(), this.time()));

    /**
     * Value edit mode opened with: reset by every mode change, and taken by the first read after it, which is the
     * inline edit capturing its initial value.
     */
    private readonly openedValue = linkedSignal({
        source: this.mode,
        computation: () => untracked(this.combined)
    });

    /**
     * Date and time view mode renders, `null` for anything else. Reads the inline edit, which stays on the opened
     * value until commit.
     *
     * @docs-private
     */
    protected readonly displayed = computed(() => {
        const value = this.inlineEdit()?.displayedValue();

        return this.adapter.isDateInstance(value) && this.adapter.isValid(value as D) ? (value as D) : null;
    });

    /** @docs-private */
    protected readonly empty = computed(() => this.localeConfiguration().empty);

    /** @docs-private */
    protected readonly isDisabled = computed(() => this.disabled() || this.disabledFromForms());

    constructor() {
        // `markAllAsTouched()` on commit marks the parts, which is what tells the parent form.
        merge(this.dateControl.events, this.timeControl.events)
            .pipe(
                filter((event): event is TouchedChangeEvent => event instanceof TouchedChangeEvent && event.touched),
                takeUntilDestroyed()
            )
            .subscribe(() => this.onTouched());

        merge(this.dateControl.valueChanges, this.timeControl.valueChanges)
            .pipe(takeUntilDestroyed())
            .subscribe(() => this.forwardParts());

        // The parent's validators sit on the time part, and a new date changes the value they check.
        this.timeControl.addValidators(this.outerValidator);
        this.timeControl.addAsyncValidators(this.outerAsyncValidator);
        this.dateControl.valueChanges
            .pipe(takeUntilDestroyed())
            .subscribe(() => this.timeControl.updateValueAndValidity({ emitEvent: false }));
    }

    /**
     * Reads the parts. Passed to the inline edit so view mode follows the control while idle. While edit mode is
     * open and a part is empty, it reads the opened value instead of `null`.
     *
     * @docs-private
     */
    protected readonly readValue = (): D | null => {
        const value = this.combined();

        if (this.mode() !== 'edit') return value;

        // Read before the check, or the first read could come only once a part is cleared and take `null`.
        const opened = this.openedValue();

        return value ?? opened;
    };

    /**
     * Writes a value `cancel()` or `rollback()` restored to both parts, and hands it back to the parent, `null`
     * included.
     *
     * @docs-private
     */
    protected readonly restoreValue = (value: unknown): void => {
        const restored = (value ?? null) as D | null;

        this.writeParts(restored);
        this.forward(restored);
    };

    private onChange: (value: D | null) => void = () => {};

    private onTouched: () => void = () => {};

    /** @docs-private */
    writeValue(value: D | null | undefined): void {
        this.lastForwarded = value ?? null;
        this.writeParts(this.lastForwarded);
    }

    /** @docs-private */
    registerOnChange(onChange: (value: D | null) => void): void {
        this.onChange = onChange;
    }

    /** @docs-private */
    registerOnTouched(onTouched: () => void): void {
        this.onTouched = onTouched;
    }

    /** @docs-private */
    setDisabledState(isDisabled: boolean): void {
        this.disabledFromForms.set(isDisabled);

        for (const control of [this.dateControl, this.timeControl]) {
            if (isDisabled) {
                control.disable({ emitEvent: false });
            } else {
                control.enable({ emitEvent: false });
            }
        }
    }

    /**
     * Both parts take the whole value: each picker renders only its own half. Moved into the zone of the adapter
     * first, which is the zone a changed part is combined in.
     */
    private writeParts(value: D | null): void {
        const parts = value === null ? null : this.inAdapterZone(value);

        this.written.set({ value, parts });
        this.writing = true;
        this.dateControl.setValue(parts);
        this.timeControl.setValue(parts);
        this.writing = false;
    }

    /** A half-filled draft makes `null`, and the parent keeps the last complete value until one comes. */
    private forwardParts(): void {
        if (this.writing) return;

        const value = this.valueOf(this.dateControl.value, this.timeControl.value);

        if (value === null || this.sameDateTime(value, this.lastForwarded)) return;

        this.forward(value);
    }

    private forward(value: D | null): void {
        this.lastForwarded = value;
        this.onChange(value);
    }

    /**
     * Runs the parent's validators against the value of both parts. A stand-in control carries it: the parent
     * gets the value only after the parts have validated it.
     */
    private readonly outerValidator: ValidatorFn = (time: AbstractControl<D | null>): ValidationErrors | null => {
        const validator = this.outerControl()?.validator;
        const value = this.valueOf(this.dateControl.value, time.value);

        return validator && value !== null ? validator(new FormControl(value)) : null;
    };

    private readonly outerAsyncValidator: AsyncValidatorFn = (
        time: AbstractControl<D | null>
    ): Promise<ValidationErrors | null> | Observable<ValidationErrors | null> => {
        const asyncValidator = this.outerControl()?.asyncValidator;
        const value = this.valueOf(this.dateControl.value, time.value);

        return asyncValidator && value !== null ? asyncValidator(new FormControl(value)) : of(null);
    };

    /** Read on every validation, so the validators the parent has now apply rather than those it had once. */
    private outerControl(): AbstractControl | null {
        return this.injector.get(NgControl, null, { self: true, optional: true })?.control ?? null;
    }

    private valueOf(date: D | null, time: D | null): D | null {
        const { value, parts } = this.written();

        // Rebuilt, the written value would lose its instance and, in a zone other than the adapter's, its instant.
        if (date === parts && time === parts) return value;

        return this.combine(date, time);
    }

    /** The same instant in the zone the adapter builds dates in, by way of its ISO 8601 text. */
    private inAdapterZone(value: D): D {
        if (!this.adapter.isDateInstance(value) || !this.adapter.isValid(value)) return value;

        return this.adapter.deserialize(this.adapter.toIso8601(value)) ?? value;
    }

    private combine(date: D | null, time: D | null): D | null {
        if (date === null || time === null) return null;

        const { adapter } = this;

        return adapter.createDateTime(
            adapter.getYear(date),
            adapter.getMonth(date),
            adapter.getDate(date),
            adapter.getHours(time),
            adapter.getMinutes(time),
            adapter.getSeconds(time),
            adapter.getMilliseconds(time)
        );
    }

    /** Compared in one zone: `compareDateTime` compares the wall clock of each value in its own zone. */
    private sameDateTime(first: D | null, second: D | null): boolean {
        if (first === null || second === null) return first === second;

        return this.adapter.compareDateTime(this.inAdapterZone(first), this.inAdapterZone(second)) === 0;
    }
}
