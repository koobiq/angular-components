import { NgTemplateOutlet } from '@angular/common';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    DestroyRef,
    forwardRef,
    inject,
    Injector,
    input,
    linkedSignal,
    model,
    numberAttribute,
    type OnInit,
    output,
    signal,
    type TemplateRef,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    type ControlValueAccessor,
    FormControl,
    NG_VALUE_ACCESSOR,
    NgControl,
    ReactiveFormsModule,
    TouchedChangeEvent,
    Validators
} from '@angular/forms';
import { filter } from 'rxjs';
import { DateAdapter, KbqAbsoluteLongDateTimePipe, KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqDatetime } from '@koobiq/components/datetime';
import { KbqFormField } from '@koobiq/components/form-field';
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
 * Inline edit for a date and a time, edited in one `kbq-datetime` control.
 *
 * View mode shows the saved date and time in the long format of `DateFormatter`. An empty value shows
 * `placeholder`, or the localized empty label when no placeholder is set. The editor stays open while either
 * part is empty, and the form control changes only once both are filled. Needs a date adapter and a
 * `DateFormatter` provider.
 */
@Component({
    selector: 'kbq-inline-edit-datetime',
    imports: [
        NgTemplateOutlet,
        ReactiveFormsModule,
        KbqInlineEdit,
        KbqInlineEditPlaceholder,
        KbqInlineEditViewMode,
        KbqFormField,
        KbqDatetime,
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
            <kbq-form-field kbqInlineEditEditMode>
                <kbq-datetime [formControl]="control" />
            </kbq-form-field>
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
export class KbqInlineEditDateTime<D = unknown> implements ControlValueAccessor, OnInit {
    private readonly destroyRef = inject(DestroyRef);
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

    /** Skips the forms callback while `writeValue` is the one moving the control. */
    private writing = false;

    /** Skips the empty-value check while `restoreValue` hands back the value it restored, `null` included. */
    private restoring = false;

    /** Last value the parent got or wrote, so a value `kbq-datetime` reports again is not sent twice. */
    private lastForwarded: D | null = null;

    /**
     * `kbq-datetime` holds `null` until both parts are filled, so an empty part fails `required`.
     *
     * @docs-private
     */
    protected readonly control = new FormControl<D | null>(null, Validators.required);

    private readonly current = bindPresetControl(this.control).current;

    /**
     * Value edit mode opened with: reset by every mode change, and taken by the first read after it, which is the
     * inline edit capturing its initial value.
     */
    private readonly openedValue = linkedSignal({
        source: this.mode,
        computation: () => untracked(this.current)
    });

    /**
     * Date and time view mode renders, `null` for anything else. Reads the inline edit, which stays on the opened value
     * until commit.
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
        // `markAllAsTouched()` on commit marks this control, which is what tells the parent form.
        this.control.events
            .pipe(
                filter((event): event is TouchedChangeEvent => event instanceof TouchedChangeEvent && event.touched),
                takeUntilDestroyed()
            )
            .subscribe(() => this.onTouched());
    }

    ngOnInit(): void {
        // Not in the constructor: `NG_VALUE_ACCESSOR` is this class, so `NgControl` is not ready yet.
        this.copyOuterValidators();
    }

    /**
     * Reads the mirrored control. Passed to the inline edit so view mode follows the control while idle. While
     * edit mode is open and a part is empty, it reads the opened value instead of `null`.
     *
     * @docs-private
     */
    protected readonly readValue = (): D | null => {
        const value = this.current();

        if (this.mode() !== 'edit') return value;

        // Read before the check, or the first read could come only once a part is cleared and take `null`.
        const opened = this.openedValue();

        return value ?? opened;
    };

    /**
     * Writes a value `cancel()` or `rollback()` restored. Emits, and does not set `writing`, so
     * `valueChanges` updates the mirror and `registerOnChange` writes it back to the parent, `null` included.
     *
     * @docs-private
     */
    protected readonly restoreValue = (value: unknown): void => {
        this.restoring = true;
        this.control.setValue((value ?? null) as D | null, { emitEvent: true });
        this.restoring = false;
    };

    private onTouched: () => void = () => {};

    /** @docs-private */
    writeValue(value: D | null | undefined): void {
        // A validator added on the parent after `ngOnInit` and before this write would otherwise be missed.
        this.copyOuterValidators();
        this.writing = true;
        this.lastForwarded = value ?? null;
        this.control.setValue(this.lastForwarded, { emitEvent: true });
        this.writing = false;
    }

    /** @docs-private */
    registerOnChange(onChange: (value: D | null) => void): void {
        this.control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
            if (this.writing) return;

            // A half-filled draft reads `null`, and the parent keeps the last complete value until one comes.
            if (!this.restoring && (value === null || this.sameDateTime(value, this.lastForwarded))) return;

            this.lastForwarded = value;
            onChange(value);
        });
    }

    /** @docs-private */
    registerOnTouched(onTouched: () => void): void {
        this.onTouched = onTouched;
    }

    /** @docs-private */
    setDisabledState(isDisabled: boolean): void {
        this.disabledFromForms.set(isDisabled);

        if (isDisabled) {
            this.control.disable({ emitEvent: false });
        } else {
            this.control.enable({ emitEvent: false });
        }
    }

    private sameDateTime(first: D | null, second: D | null): boolean {
        return first !== null && second !== null ? this.adapter.compareDateTime(first, second) === 0 : first === second;
    }

    /**
     * The primitive's invalid check reads the inner control, so it has to carry the parent's validators, next to
     * the `required` that keeps a half-filled draft open.
     */
    private copyOuterValidators(): void {
        const outer = this.injector.get(NgControl, null, { self: true, optional: true })?.control;

        if (!outer) return;

        this.control.setValidators(Validators.compose([Validators.required, outer.validator]));
        this.control.setAsyncValidators(outer.asyncValidator);
        this.control.updateValueAndValidity({ emitEvent: false });
    }
}
