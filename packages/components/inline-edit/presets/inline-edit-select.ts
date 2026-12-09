import { NgTemplateOutlet } from '@angular/common';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    DestroyRef,
    Directive,
    forwardRef,
    inject,
    Injector,
    input,
    model,
    numberAttribute,
    type OnInit,
    output,
    signal,
    TemplateRef,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    type AsyncValidatorFn,
    type ControlValueAccessor,
    FormControl,
    NG_VALUE_ACCESSOR,
    NgControl,
    ReactiveFormsModule,
    TouchedChangeEvent,
    type ValidatorFn
} from '@angular/forms';
import { filter } from 'rxjs';
import { KbqBadge } from '@koobiq/components/badge';
import { KbqLocaleOverridesDirective, KbqOption } from '@koobiq/components/core';
import { KbqCleaner, KbqFormField } from '@koobiq/components/form-field';
import { KbqSelect } from '@koobiq/components/select';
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

/** An option of `kbq-inline-edit-select`. */
export interface KbqInlineEditSelectOption<T = unknown> {
    /** Value written to the control when the option is chosen. */
    value: T;
    /** Text shown in the list and in view mode. */
    label: string;
    /** Whether the option cannot be chosen. */
    disabled?: boolean;
}

/**
 * Template of the content of every option of `kbq-inline-edit-select`. The context's `$implicit` is the option.
 */
@Directive({
    selector: 'ng-template[kbqInlineEditSelectOption]'
})
export class KbqInlineEditSelectOptionTemplate {
    /** @docs-private */
    readonly template = inject(TemplateRef<unknown>);
}

/**
 * Inline edit for choosing one or several values from a list of options.
 *
 * View mode shows the label of the chosen option, or a badge per chosen option when `multiple`. An empty value
 * shows `placeholder`, or the localized empty label when no placeholder is set. A single choice is saved as soon
 * as it is made.
 */
@Component({
    selector: 'kbq-inline-edit-select',
    imports: [
        NgTemplateOutlet,
        ReactiveFormsModule,
        KbqInlineEdit,
        KbqInlineEditPlaceholder,
        KbqInlineEditViewMode,
        KbqFormField,
        KbqSelect,
        KbqOption,
        KbqCleaner,
        KbqBadge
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
            } @else if (multiple()) {
                <div kbqInlineEditViewMode class="kbq-inline-edit-select__badges layout-row layout-gap-xxs">
                    @for (label of displayedLabels(); track $index) {
                        <kbq-badge>{{ label }}</kbq-badge>
                    } @empty {
                        <span kbqInlineEditPlaceholder>{{ placeholder() || empty() }}</span>
                    }
                </div>
            } @else {
                <div kbqInlineEditViewMode class="kbq-inline-edit-select__text">
                    @if (displayedLabel(); as label) {
                        {{ label }}
                    } @else {
                        <span kbqInlineEditPlaceholder>{{ placeholder() || empty() }}</span>
                    }
                </div>
            }
            <kbq-form-field kbqInlineEditEditMode [noBorders]="!multiple()">
                <kbq-select
                    [multiple]="multiple()"
                    [formControl]="control"
                    [compareWith]="selectCompareWith()"
                    [placeholder]="placeholder() || empty()"
                    (selectionChange)="onSelectionChange()"
                >
                    @for (option of options(); track option.value) {
                        <kbq-option [value]="option.value" [disabled]="!!option.disabled">
                            @if (optionTemplate(); as custom) {
                                <ng-container *ngTemplateOutlet="custom.template; context: { $implicit: option }" />
                            } @else {
                                {{ option.label }}
                            }
                        </kbq-option>
                    }
                    @if (multiple()) {
                        <kbq-cleaner />
                    }
                </kbq-select>
            </kbq-form-field>
        </kbq-inline-edit>
    `,
    providers: [
        { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => KbqInlineEditSelect), multi: true }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-inline-edit-select'
    },
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ]
})
export class KbqInlineEditSelect<T = unknown> implements ControlValueAccessor, OnInit {
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);
    private readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    /** Options to choose from. Defaults to `[]`. */
    readonly options = input<KbqInlineEditSelectOption<T>[]>([]);

    /** Whether several options can be chosen. Defaults to `false`. */
    readonly multiple = input<boolean, boolean | string | null | undefined>(false, {
        transform: booleanAttribute
    });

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
     * Whether two values are the same: matches the control's value to an option, and tells whether the value
     * still equals the one the editor opened with, in which case `saveHandler` is not called. Bind `null` to
     * send every time. Defaults to strict equality.
     */
    readonly compareWith = input<((a: any, b: any) => boolean) | null>((a, b) => a === b);

    /**
     * Accessible name of the control that opens the editor. Defaults to the localized "Edit".
     */
    readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

    /** Custom width in pixels for the edit mode overlay. Auto-calculated if not set. */
    readonly editModeWidth = input(undefined, { transform: numberAttribute });

    /**
     * Text shown when nothing is chosen, in place of the localized empty label.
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

    /** @docs-private */
    protected readonly optionTemplate = contentChild(KbqInlineEditSelectOptionTemplate);
    private readonly inlineEdit = viewChild(KbqInlineEdit);

    private readonly disabledFromForms = signal(false);

    /** Skips the forms callback while `writeValue` is the one moving the control. */
    private writing = false;

    /** The parent's validators copied last, so the next copy can take exactly them off again. */
    private copiedValidators: { validator: ValidatorFn | null; asyncValidator: AsyncValidatorFn | null } = {
        validator: null,
        asyncValidator: null
    };

    /** @docs-private */
    protected readonly control = new FormControl<T | T[] | null>(null);

    /**
     * Reads the mirrored control. Passed to the inline edit so view mode follows the control while idle.
     *
     * @docs-private
     */
    protected readonly readValue = bindPresetControl(this.control).readValue;

    /** @docs-private */
    protected readonly selectCompareWith = computed(() => this.compareWith() ?? ((a: unknown, b: unknown) => a === b));

    /** @docs-private */
    protected readonly labelOf = (value: unknown): string | null => {
        const same = this.compareWith() ?? Object.is;
        const match = this.options().find((option) => same(option.value, value));

        return match?.label ?? null;
    };

    /**
     * Label of the displayed value of a single select. Reads the inline edit, which stays on the opened value
     * until commit.
     *
     * @docs-private
     */
    protected readonly displayedLabel = computed(() => this.labelOf(this.inlineEdit()?.displayedValue()));

    /** @docs-private */
    protected readonly displayedLabels = computed(() => {
        const value = this.inlineEdit()?.displayedValue();

        if (!Array.isArray(value)) return [];

        return value.map(this.labelOf).filter((label): label is string => label !== null);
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

    /** @docs-private */
    protected onSelectionChange(): void {
        if (!this.multiple()) this.inlineEdit()?.commit();
    }

    /**
     * Writes a value `cancel()` or `rollback()` restored. Emits, and does not set `writing`, so
     * `valueChanges` updates the mirror and `registerOnChange` writes it back to the parent.
     *
     * @docs-private
     */
    protected readonly restoreValue = (value: unknown): void => {
        this.control.setValue(this.coerce(value), { emitEvent: true });
    };

    private onTouched: () => void = () => {};

    /** @docs-private */
    writeValue(value: T | T[] | null | undefined): void {
        // A validator added on the parent after `ngOnInit` and before this write would otherwise be missed.
        this.copyOuterValidators();
        this.writing = true;
        this.control.setValue(this.coerce(value), { emitEvent: true });
        this.writing = false;
    }

    /** @docs-private */
    registerOnChange(onChange: (value: T | T[] | null) => void): void {
        this.control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
            if (this.writing) return;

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

    private coerce(value: unknown): T | T[] | null {
        return (value ?? null) as T | T[] | null;
    }

    /**
     * The primitive's invalid check reads the inner control, so it has to carry the parent's validators. Swaps the
     * ones copied last rather than replacing them all: the inner control also holds the validators its own
     * directives registered, as the datepicker's parse check.
     */
    private copyOuterValidators(): void {
        const outer = this.injector.get(NgControl, null, { self: true, optional: true })?.control;

        if (!outer) return;

        const { validator, asyncValidator } = this.copiedValidators;

        if (validator) this.control.removeValidators(validator);
        if (asyncValidator) this.control.removeAsyncValidators(asyncValidator);
        if (outer.validator) this.control.addValidators(outer.validator);
        if (outer.asyncValidator) this.control.addAsyncValidators(outer.asyncValidator);

        this.copiedValidators = { validator: outer.validator, asyncValidator: outer.asyncValidator };
        this.control.updateValueAndValidity({ emitEvent: false });
    }
}
