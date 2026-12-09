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
    InjectionToken,
    Injector,
    input,
    model,
    numberAttribute,
    type OnInit,
    output,
    type Provider,
    signal,
    type TemplateRef,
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
import {
    type KbqDeepPartial,
    type KbqInlineEditLocaleConfiguration,
    kbqLocaleConfigurationOverrideProvider,
    KbqLocaleOverridesDirective,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqFormField } from '@koobiq/components/form-field';
import { KbqInput } from '@koobiq/components/input';
import {
    KbqInlineEdit,
    type KbqInlineEditMode,
    KbqInlineEditPlaceholder,
    type KbqInlineEditSaveErrorContext,
    type KbqInlineEditSaveHandler,
    KbqInlineEditViewMode
} from '../inline-edit';
import { bindPresetControl } from './preset-control';

/** Localization configuration for the empty value of an inline edit. */
export const KBQ_INLINE_EDIT_LOCALE_CONFIGURATION = new InjectionToken<KbqInlineEditLocaleConfiguration>(
    'KbqInlineEditLocaleConfiguration',
    { factory: () => ruRULocaleData.inlineEdit }
);

/**
 * Utility provider for `KBQ_INLINE_EDIT_LOCALE_CONFIGURATION`. Only the strings you pass are overridden;
 * the rest keep following the active locale.
 */
export const kbqInlineEditLocaleConfigurationProvider = (
    configuration: KbqDeepPartial<KbqInlineEditLocaleConfiguration>
): Provider => kbqLocaleConfigurationOverrideProvider('inlineEdit', configuration);

/**
 * Inline edit for a single line of text.
 *
 * View mode shows the saved value on one line and truncates it with an ellipsis. An empty value shows
 * `placeholder`, or the localized empty label when no placeholder is set.
 */
@Component({
    selector: 'kbq-inline-edit-input',
    imports: [
        NgTemplateOutlet,
        ReactiveFormsModule,
        KbqInlineEdit,
        KbqInlineEditPlaceholder,
        KbqInlineEditViewMode,
        KbqFormField,
        KbqInput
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
                <div kbqInlineEditViewMode class="kbq-inline-edit-input__text">
                    @if (displayed().length) {
                        {{ displayed() }}
                    } @else {
                        <span kbqInlineEditPlaceholder>{{ placeholder() || empty() }}</span>
                    }
                </div>
            }
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" [placeholder]="placeholder() || empty()" />
            </kbq-form-field>
        </kbq-inline-edit>
    `,
    providers: [
        { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => KbqInlineEditInput), multi: true }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-inline-edit-input'
    },
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ]
})
export class KbqInlineEditInput implements ControlValueAccessor, OnInit {
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);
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
     * The default suits text. Bind `null` to send every time. Defaults to strict equality.
     */
    readonly compareWith = input<((a: any, b: any) => boolean) | null>((a, b) => a === b);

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

    /** The parent's validators copied last, so the next copy can take exactly them off again. */
    private copiedValidators: { validator: ValidatorFn | null; asyncValidator: AsyncValidatorFn | null } = {
        validator: null,
        asyncValidator: null
    };

    /** @docs-private */
    protected readonly control = new FormControl<string>('', { nonNullable: true });

    /**
     * Reads the mirrored control. Passed to the inline edit so view mode follows the control while idle.
     *
     * @docs-private
     */
    protected readonly readValue = bindPresetControl(this.control).readValue;

    /**
     * Value view mode renders. Reads the inline edit, which stays on the opened value until commit.
     *
     * @docs-private
     */
    protected readonly displayed = computed(() => {
        const value = this.inlineEdit()?.displayedValue();

        return typeof value === 'string' ? value : '';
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
     * Writes a value `cancel()` or `rollback()` restored. Emits, and does not set `writing`, so
     * `valueChanges` updates the mirror and `registerOnChange` writes it back to the parent.
     *
     * @docs-private
     */
    protected readonly restoreValue = (value: unknown): void => {
        this.control.setValue(typeof value === 'string' ? value : '', { emitEvent: true });
    };

    private onTouched: () => void = () => {};

    /** @docs-private */
    writeValue(value: string | null): void {
        // A validator added on the parent after `ngOnInit` and before this write would otherwise be missed.
        this.copyOuterValidators();
        this.writing = true;
        this.control.setValue(value ?? '', { emitEvent: true });
        this.writing = false;
    }

    /** @docs-private */
    registerOnChange(onChange: (value: string) => void): void {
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
