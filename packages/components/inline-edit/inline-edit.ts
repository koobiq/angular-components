import { CdkMonitorFocus, CdkTrapFocus, FocusMonitor, type FocusOrigin, InteractivityChecker } from '@angular/cdk/a11y';
import { hasModifierKey } from '@angular/cdk/keycodes';
import { ContentObserver } from '@angular/cdk/observers';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import {
    CdkConnectedOverlay,
    type ConnectedPosition,
    Overlay,
    ScrollDispatcher,
    type ScrollStrategy
} from '@angular/cdk/overlay';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    contentChildren,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    forwardRef,
    inject,
    InjectionToken,
    Injector,
    input,
    isWritableSignal,
    model,
    NgZone,
    numberAttribute,
    output,
    PendingTasks,
    type Signal,
    signal,
    TemplateRef,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { AbstractControl, type ControlValueAccessor, NgControl, StatusChangeEvent } from '@angular/forms';
import {
    catchError,
    concat,
    concatMap,
    debounceTime,
    defaultIfEmpty,
    filter,
    ignoreElements,
    map,
    merge,
    type Observable,
    of,
    startWith,
    type Subscription,
    take,
    takeUntil,
    takeWhile,
    timer
} from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    isElement,
    KBQ_A11Y_LOCALE_CONFIGURATION,
    KBQ_CONNECTED_OVERLAY_ORIGIN,
    KBQ_OVERLAY_LAYERS,
    KBQ_WINDOW,
    kbqAnimationsDisabled,
    KbqComponentColors,
    type KbqConnectedOverlayOriginProvider,
    KbqLocaleOverridesDirective,
    KbqTestId,
    PopUpPlacements,
    runCompareWith
} from '@koobiq/components/core';
import { KbqDropdownTrigger } from '@koobiq/components/dropdown';
import { KbqFormField, KbqLabel } from '@koobiq/components/form-field';
import { KbqIcon } from '@koobiq/components/icon';
import { KbqSelect } from '@koobiq/components/select';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { KbqTreeSelect } from '@koobiq/components/tree-select';

const baseClass = 'kbq-inline-edit';

/**
 * Positions the edit mode panel so that it covers the view mode element. A single position is used instead of the
 * default fallback set, because the panel must stay anchored to the origin even when it does not fit in the viewport.
 */
const KBQ_INLINE_EDIT_CONNECTED_POSITION: ConnectedPosition = {
    originX: 'start',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'top'
};

/**
 * Fallback delay before showing the validation tooltip if `scrollend` never fires — e.g. the browser doesn't
 * support it, or nothing needed to scroll.
 */
const VALIDATION_TOOLTIP_SCROLL_TIMEOUT = 800;

/** Controls in edit mode that Enter activates on their own, so the default `canSaveOnEnter` leaves them alone. */
const ENTER_ACTIVATED_SELECTORS =
    'button,input[type="button"],input[type="submit"],input[type="reset"],[role="button"]';

/**
 * How a preset treats Enter. `save` commits, `modifier` commits only on Ctrl or Cmd+Enter, `ignore` never commits.
 * Textarea keeps the `modifier` rule in the default, because it is not a preset.
 */
export type KbqInlineEditEnter = 'save' | 'modifier' | 'ignore';

/** Default Enter rule when the consumer did not pass `canSaveOnEnter`. */
const defaultCanSaveOnEnter = (event: KeyboardEvent): boolean => {
    if (isElement(event.target) && event.target.closest(ENTER_ACTIVATED_SELECTORS)) return false;

    return hasModifierKey(event, 'ctrlKey', 'metaKey') || !(event.target instanceof HTMLTextAreaElement);
};

/** Delay before the save progress state appears, so a fast response causes no flicker. */
export const kbqInlineEditSaveProgressDelay = 100;

/** Minimum time the save progress state stays once it has appeared. */
export const kbqInlineEditSaveProgressMinimumDuration = 300;

/**
 * Every live inline edit, keyed by its host element, so Tab-chaining can call the neighbour's public API
 * instead of driving it through the DOM with a fabricated `KeyboardEvent`.
 */
const inlineEditRegistry = new WeakMap<HTMLElement, KbqInlineEdit>();

const isValueAccessor = (control: object): control is ControlValueAccessor =>
    typeof (control as Partial<ControlValueAccessor>).writeValue === 'function';

export type KbqInlineEditMode = 'view' | 'edit';

/**
 * Saves the edited value, e.g. sends it to a server. Only the first emission counts, and the observable must emit
 * or complete: destroying the row does not cancel it, so one that never settles keeps the row in memory.
 *
 * Called without a receiver, so bind an arrow function rather than a method that relies on `this`.
 */
export type KbqInlineEditSaveHandler = () => Observable<unknown>;

/** State of the save request started by `saveHandler`. `progress` is `pending` past the indicator delay. */
export type KbqInlineEditSaveStatus = 'idle' | 'pending' | 'progress' | 'error';

/** Recovery a failed-save notification can offer: retry, edit again, discard the unsaved value. */
export interface KbqInlineEditSaveRecovery {
    retrySave(): void;
    toggleMode(): void;
    rollback(): void;
}

/** Failed save, reported through `saveError` and `KBQ_INLINE_EDIT_SAVE_ERROR_HANDLER`. */
export interface KbqInlineEditSaveErrorContext<E = any> {
    /** Parameterise the interface to type this. */
    readonly error: E;
    /** Inline edit whose save failed. */
    readonly inlineEdit: KbqInlineEditSaveRecovery;
}

/** Reaction to a failed save, e.g. opening a toast. */
export type KbqInlineEditSaveErrorHandler = (context: KbqInlineEditSaveErrorContext) => void;

/** Reports every failed save the same way across the application. Declare it in the root injector. */
export const KBQ_INLINE_EDIT_SAVE_ERROR_HANDLER = new InjectionToken<KbqInlineEditSaveErrorHandler>(
    'KbqInlineEditSaveErrorHandler'
);

/** Directive for easy using styles of inline edit placeholder publicly. */
@Directive({
    selector: '[kbqInlineEditPlaceholder]',
    host: {
        class: 'kbq-inline-edit__placeholder'
    },
    exportAs: 'kbqInlineEditPlaceholder'
})
export class KbqInlineEditPlaceholder {}

/**
 * This directive enhances element acting as dropdown trigger,
 * visually indicating the active state with the `kbq-active` class.
 * Also, it prevents click/keydown events from being propagated to disable mode toggling of parent component.
 */
@Directive({
    selector: '[kbqInlineEditMenu]',
    host: {
        role: 'button',
        class: 'kbq-inline-edit__menu',
        '[class.kbq-active]': 'dropdownTrigger?.opened',
        '(click)': '$event.stopPropagation()',
        '(keydown.enter)': '$event.stopPropagation()',
        '(keydown.space)': '$event.stopPropagation()'
    },
    exportAs: 'kbqInlineEditMenu'
})
export class KbqInlineEditMenu {
    /** @docs-private */
    protected readonly dropdownTrigger = inject(KbqDropdownTrigger, { optional: true });
}

const defaultCompareWith = (left: unknown, right: unknown): boolean => left === right;

/** Value a preset reads and writes. Kept concrete so the public surface does not grow `unknown`. */
export type KbqInlineEditValue = string | number | boolean | object | null;

/** Context of a preset View Mode template. */
export interface KbqInlineEditViewContext {
    /** Value View Mode renders. */
    $implicit: KbqInlineEditValue | undefined;
}

/** How a preset reads and writes its controls, and how it treats Enter. */
export interface KbqInlineEditPresetOptions {
    /** Current control value. */
    read: () => KbqInlineEditValue;
    /** Writes a saved or restored value back into the control. */
    write: (value: KbqInlineEditValue) => void;
    /** Whether two values are the same. Falls back to `Object.is` when omitted. */
    compare?: (left: KbqInlineEditValue, right: KbqInlineEditValue) => boolean;
    /** Keeps Edit Mode open while the value is not ready to save. */
    incomplete?: () => boolean;
    /** `save` commits on Enter, `modifier` only with Ctrl/Cmd, `ignore` never. */
    enter?: KbqInlineEditEnter;
}

/** View Mode template. `$implicit` is the value View Mode renders. */
@Directive({
    selector: 'ng-template[kbqInlineEditViewMode]'
})
export class KbqInlineEditViewMode {
    /** Template rendered in View Mode. */
    readonly template: TemplateRef<object> = inject(TemplateRef);
}

/**
 * Customizable component that enables edit-in-place logic for specified control and it's view.
 * This component is projecting edit/view mode templates and adds keyboard/pointer handlers.
 * Edit mode opens in a positioned overlay that matches the view mode width or can be customized.
 */
@Component({
    selector: 'kbq-inline-edit',
    imports: [
        CdkConnectedOverlay,
        NgTemplateOutlet,
        KbqButtonModule,
        KbqIcon,
        KbqTooltipTrigger,
        CdkTrapFocus,
        KbqTestId
    ],
    templateUrl: './inline-edit.html',
    styleUrls: ['./inline-edit.scss', './inline-edit-tokens.scss'],
    providers: [{ provide: KBQ_CONNECTED_OVERLAY_ORIGIN, useExisting: forwardRef(() => KbqInlineEdit) }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: baseClass,
        // The widget semantics live on the view content, so the focus ring has to follow the subtree.
        cdkMonitorSubtreeFocus: '',
        '[class]': 'className()',
        '[class.kbq-inline-edit_with-label]': '!!label()',
        '[class.kbq-inline-edit_with-menu]': '!!menu()',
        '[class.kbq-inline-edit_disabled]': 'disabled()',
        '[class.kbq-inline-edit_anchor-focused]': 'anchorFocused()',
        '[class.kbq-inline-edit_select]': 'isSingleSelect()',
        '[class.kbq-inline-edit_save-error]': 'saveStatus() === "error"',
        // The background save is reported on the row itself, which by then is back in view mode.
        '[class.kbq-progress]': 'saveStatus() === "progress"',
        // `aria-label` is an input, and the host itself carries no role, where naming is prohibited.
        '[attr.aria-label]': 'null',
        '(click)': 'onClick($event)',
        '(keydown.enter)': 'onClick($event)',
        '(keydown.space)': 'onClick($event)'
    },
    hostDirectives: [
        CdkMonitorFocus,
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqInlineEdit'
})
export class KbqInlineEdit implements KbqConnectedOverlayOriginProvider, KbqInlineEditSaveRecovery {
    /** Accessible names for the icon-only save/cancel buttons and for the view mode itself. */
    protected readonly a11yLocaleConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'a11y',
        KBQ_A11Y_LOCALE_CONFIGURATION
    );
    private readonly overlay = inject(Overlay);
    private readonly overlayLayers = inject(KBQ_OVERLAY_LAYERS);
    private readonly document = inject(DOCUMENT);
    private readonly window = inject(KBQ_WINDOW);
    private readonly resizeObserver = inject(SharedResizeObserver);
    protected readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly ngZone = inject(NgZone);
    private readonly pendingTasks = inject(PendingTasks);
    private readonly scrollDispatcher = inject(ScrollDispatcher);
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);
    private readonly contentObserver = inject(ContentObserver);
    private readonly interactivityChecker = inject(InteractivityChecker);
    private readonly focusMonitor = inject(FocusMonitor);

    /**
     * Whether to show save/cancel action buttons in edit mode. Defaults to `false`.
     */
    readonly showActions = input(false, { transform: booleanAttribute });

    /**
     * Whether to automatically show validation error tooltips on save attempts.
     * Has no effect unless `validationTooltip` is set. Defaults to `true`.
     */
    readonly showTooltipOnError = input(true, { transform: booleanAttribute });

    /** Custom validation tooltip message. */
    readonly validationTooltip = input<string | TemplateRef<unknown>>();

    /**
     * Disables the component, preventing interaction and mode switching. Only allows menu dropdown.
     * Defaults to `false`.
     */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Custom width in pixels for the edit mode overlay. Auto-calculated if not set. */
    readonly editModeWidth = input(undefined, { transform: numberAttribute });

    /** User-defined tooltip placement */
    readonly tooltipPlacement = input<PopUpPlacements>();

    /** Classes to be passed to the inline edit panel. */
    readonly overlayPanelClass = input<string | string[]>('');

    /** Handler function to retrieve the current value */
    readonly getValueHandler = input<() => unknown>();

    /** Handler function to update the value */
    readonly setValueHandler = input<(value: unknown) => void>();

    /**
     * Accessible name of the control that opens the editor. Defaults to the localized "Edit"; set a
     * field-specific name where the projected value alone doesn't say what is being edited.
     */
    readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

    /**
     * Whether the value still equals the one the editor opened with, in which case `saveHandler` is not called.
     * The default suits text and numbers; bind your own for arrays and objects, or `null` to send every time.
     * A failed save is always retried, however the values compare.
     */
    readonly compareWith = input<((a: any, b: any) => boolean) | null>(defaultCompareWith);

    /**
     * Saves a valid value in the background: edit mode closes right away and view mode reports how the request
     * went. Without it, a valid value is saved immediately.
     */
    readonly saveHandler = input<KbqInlineEditSaveHandler>();

    /**
     * Reaction to a failed save for this inline edit alone. Defaults to `KBQ_INLINE_EDIT_SAVE_ERROR_HANDLER`;
     * bind `null` to leave it without one.
     */
    readonly saveErrorHandler = input<KbqInlineEditSaveErrorHandler | null>(
        inject(KBQ_INLINE_EDIT_SAVE_ERROR_HANDLER, { optional: true })
    );

    /**
     * Whether Enter saves. The default leaves buttons and a textarea alone, and follows the preset `enter` policy.
     * Pass a function to replace that decision.
     */
    readonly canSaveOnEnter = input(defaultCanSaveOnEnter);

    /**
     * CSS selectors for elements in view mode that should handle clicks instead of opening edit mode.
     * Override to replace or extend the default list.
     *
     * @example
     * ```html
     * <kbq-inline-edit [interactiveSelectors]="['a', 'kbq-tag', 'button']">
     * ```
     */
    readonly interactiveSelectors = input<string[]>(['a', 'kbq-tag']);

    /**
     * Current mode. Two-way bindable: `[(mode)]` opens and closes the editor programmatically, and
     * `(modeChange)` alone reports every transition.
     */
    readonly mode = model<KbqInlineEditMode>('view');

    /** Emitted when the inline edit is saved successfully. */
    readonly saved = output();

    /** Emitted when the inline edit is canceled and changes are discarded. */
    readonly canceled = output();

    /** Emitted when a `saveHandler` request fails. Silent once the row is destroyed; `saveErrorHandler` is not. */
    readonly saveError = output<KbqInlineEditSaveErrorContext>();

    /** @docs-private */
    protected readonly menu = contentChild(KbqInlineEditMenu);

    /** @docs-private */
    protected readonly viewTemplate = contentChild(KbqInlineEditViewMode);

    /** @docs-private */
    protected readonly label = contentChild(KbqLabel);

    /** @docs-private */
    protected readonly formFieldRefList = contentChildren(KbqFormField, { descendants: true });

    /** @docs-private */
    protected readonly selectRef = contentChild(KbqSelect, { descendants: true });
    private readonly treeSelectRef = contentChild(KbqTreeSelect, { descendants: true });

    /** @docs-private */
    protected readonly tooltipTrigger = viewChild.required(KbqTooltipTrigger);

    /** @docs-private */
    protected readonly viewContainer = viewChild.required<ElementRef<HTMLElement>>('viewContainer');

    /** @docs-private */
    protected readonly viewContent = viewChild.required<ElementRef<HTMLElement>>('viewContent');

    /** Present only while the view content is interactive, where it stands in as the field's tab stop. */
    protected readonly focusAnchor = viewChild<ElementRef<HTMLElement>>('focusAnchor');

    /** @docs-private */
    protected readonly overlayDir = viewChild.required(CdkConnectedOverlay);
    private readonly editHost = viewChild<ElementRef<HTMLElement>>('editHost');
    private readonly editHostHome = viewChild<ElementRef<HTMLElement>>('editHostHome');
    private readonly controlContainer = viewChild<ElementRef<HTMLElement>>('controlContainer');

    private readonly saveStatusSource = signal<KbqInlineEditSaveStatus>('idle');

    /** @docs-private */
    protected readonly formFieldRef = computed<KbqFormField | undefined>(() => this.formFieldRefList()[0]);

    /**
     * Whether edit mode contains a single-value select. When true, edit mode shows only the
     * dropdown panel instead of a bordered field - see the "Select-style editor" example.
     *
     * @docs-private
     */
    protected readonly isSingleSelect = computed(() => {
        const select = this.selectRef();

        return !!select && !select.multiple && !select.multiline();
    });

    /** @docs-private */
    protected readonly overlayWidth = signal<number | string>('');

    /**
     * Single overlay position that keeps the panel anchored to the view mode element. Fallback positions are
     * intentionally omitted so the panel does not flip or get pushed away from the origin when space is tight.
     *
     * @docs-private
     */
    protected readonly overlayPositions: ConnectedPosition[] = [KBQ_INLINE_EDIT_CONNECTED_POSITION];

    /**
     * Built on first read rather than in the field initializer: a list of inline edits would otherwise
     * allocate one strategy per row, including the rows nobody ever opens.
     *
     * @docs-private
     */
    protected readonly scrollStrategy = computed(() => this.overlay.scrollStrategies.reposition());

    /**
     * The validation tooltip is anchored inside the edit-mode overlay — an overlay inside another
     * overlay. Its default `close()` scroll strategy would close it the moment either overlay's
     * origin scrolls (including the programmatic scroll `showValidationTooltip()` uses to bring an
     * invalid control into view), so it's overridden to `reposition()` here — passed directly as a
     * per-instance override to this tooltip's `[kbqTooltipScrollStrategy]` input, rather than a DI
     * override, so it doesn't leak into any `kbqTooltip` in projected content.
     *
     * @docs-private
     */
    protected readonly validationTooltipScrollStrategy = (): ScrollStrategy =>
        this.overlay.scrollStrategies.reposition();
    /** State of the background save started by `saveHandler`. */
    readonly saveStatus = this.saveStatusSource.asReadonly();

    private initialValue: unknown;

    /** Value sent by the in-flight `saveHandler` request, which becomes `lastSavedValue` once it succeeds. */
    private submittedValue: unknown;

    /** Last value the server accepted — what `rollback()` restores after a failed save. */
    private lastSavedValue: unknown;
    private destroyed = false;

    /** Handle for an in-flight `showValidationTooltip()` scroll/settle request, if any. */
    private validationTooltipScrollHandle: { cancel: () => void } | null = null;

    /** Status watch for the save attempt that found a pending async validator. */
    private validationWait: Subscription | null = null;

    /** How edit mode was entered, so leaving it restores the same focus style. */
    private editModeOrigin: FocusOrigin = null;

    /** Set while Tab-chaining, where the next inline edit — not this one — has to end up focused. */
    private chainingToNextInlineEdit = false;

    /** Reads the projected control while View Mode is idle. A bound `getValueHandler` wins over it. */
    private readonly presetRead = signal<(() => KbqInlineEditValue) | null>(null);

    /** Writes a cancelled or rolled-back value back into the preset's own controls. */
    private readonly presetWrite = signal<((value: KbqInlineEditValue) => void) | null>(null);

    /** Equality for a preset whose value is a new object on every read. An explicit `compareWith` wins. */
    private readonly presetCompare = signal<((left: unknown, right: unknown) => boolean) | null>(null);

    /** Keeps Edit Mode open when a preset value is not ready to save, without touching form validators. */
    private readonly presetIncomplete = signal<(() => boolean) | null>(null);
    private readonly presetEnter = signal<KbqInlineEditEnter>('save');
    private presetToken: object | null = null;
    private readonly displayedValueState = signal<KbqInlineEditValue | undefined>(undefined);
    private displayedValueInitialized = false;

    /** Value View Mode renders. Frozen while Edit Mode is open. */
    readonly displayedValue: Signal<KbqInlineEditValue | undefined> = this.displayedValueState.asReadonly();

    /** View template a preset directive registered. A projected `kbqInlineEditViewMode` template wins over it. */
    readonly registeredView = signal<TemplateRef<KbqInlineEditViewContext> | null>(null);

    /** @docs-private */
    protected readonly isSaving = computed(() => this.saveStatus() === 'pending' || this.saveStatus() === 'progress');

    /**
     * Both save states are otherwise conveyed by colour alone. `aria-busy` cannot carry the first one: it is set
     * on the row, which contains this region, and that tells assistive tech to hold the announcement back.
     *
     * @docs-private
     */
    protected readonly saveStatusMessage = computed(() => {
        const a11y = this.a11yLocaleConfiguration();

        if (this.saveStatus() === 'progress') return a11y.saving;

        return this.saveStatus() === 'error' ? a11y.saveFailed : '';
    });

    /** @docs-private */
    protected readonly overlayOrigin = computed<HTMLElement>(() =>
        this.label() ? this.viewContainer().nativeElement : this.elementRef.nativeElement
    );

    /** @docs-private */
    protected readonly className = computed(() => `${baseClass}_${this.mode()}`);

    /** @docs-private */
    protected readonly isEditMode = computed(() => this.mode() === 'edit');

    /** @docs-private */
    protected readonly hasInteractiveContent = signal(false);

    /** @docs-private */
    protected readonly anchorFocused = signal(false);

    /** @docs-private */
    protected readonly tabIndex = computed(() => {
        // Saving is deliberately absent: like `kbq-dropdown-item`, a row in progress keeps its place in the tab
        // order and only has its action blocked — leaving the tab order is what `disabled` means.
        if (this.isEditMode() || this.disabled() || this.hasInteractiveContent()) return -1;

        return 0;
    });

    /**
     * Widget role of the view content. Dropped once the projected content is interactive, because a
     * `button` wrapping a link or a tag is a `nested-interactive` violation — the focus anchor carries
     * the semantics in that case instead.
     *
     * @docs-private
     */
    protected readonly viewContentRole = computed(() => (this.hasInteractiveContent() ? null : 'button'));

    /** Falls back on an empty `aria-label` too, which would otherwise leave the control with no name. */
    protected readonly accessibleName = computed(() => this.ariaLabel() || this.a11yLocaleConfiguration().edit);

    /** @docs-private */
    protected readonly placements = PopUpPlacements;

    /** @docs-private */
    protected readonly animationsDisabled = kbqAnimationsDisabled();

    /** @docs-private */
    protected readonly colors = KbqComponentColors;

    constructor() {
        inlineEditRegistry.set(this.elementRef.nativeElement, this);

        this.destroyRef.onDestroy(() => {
            // The save outlives the row, so its outputs have to fall silent with the view they belong to.
            this.destroyed = true;
            inlineEditRegistry.delete(this.elementRef.nativeElement);
            this.validationTooltipScrollHandle?.cancel();
            this.stopValidationWait();
        });

        effect(() => {
            if (this.mode() === 'edit') return;

            untracked(() => this.stopValidationWait());
        });

        effect((onCleanup) => {
            const selectors = this.interactiveSelectors();
            const viewContent = this.viewContent().nativeElement;

            // Projected content can arrive long after the first pass — a value fetched from a server, or
            // the `@if (value) { … } @else { placeholder }` shape every example uses — so detection has to
            // follow the content rather than run once. `debounceTime` also defers the first pass out of the
            // current change detection, which is what the one-shot timeout used to do.
            const subscription = this.contentObserver
                .observe(viewContent)
                .pipe(startWith(null), debounceTime(0))
                .subscribe(() => this.detectInteractiveContent(viewContent, selectors));

            onCleanup(() => subscription.unsubscribe());
        });

        // Reading `getValue()` while Edit Mode is open would track the handler signal and publish the draft.
        // Without a handler or a preset directive, `displayedValue` changes only in `save()` and `rollback()`.
        effect(() => {
            const mode = this.mode();
            const saveStatus = this.saveStatus();
            const getValueHandler = this.getValueHandler();
            const presetRead = this.presetRead();

            if (mode !== 'view' || saveStatus !== 'idle') {
                // Starting in Edit Mode never passes through View Mode, so seed the frozen view value once
                // the value source is available. Later draft changes stay unpublished while Edit Mode is open.
                if (mode === 'edit' && !this.displayedValueInitialized && (getValueHandler || presetRead)) {
                    this.displayedValueInitialized = true;
                    this.displayedValueState.set(untracked(() => this.getValue()) as KbqInlineEditValue);
                }

                return;
            }

            if (!getValueHandler && !presetRead) return;

            this.displayedValueInitialized = true;
            this.displayedValueState.set(this.getValue() as KbqInlineEditValue);
        });
    }

    /**
     * Accepts the default View Mode of a preset directive and how to read and write its controls.
     * The directive calls this and releases the registration when it is destroyed.
     * `KbqInlineEdit` does not know which preset it was.
     *
     * @docs-private
     */
    registerPreset(template: TemplateRef<KbqInlineEditViewContext>, options: KbqInlineEditPresetOptions): () => void {
        const token = {};

        this.presetToken = token;
        this.registeredView.set(template);
        this.presetRead.set(options.read);
        this.presetWrite.set(options.write);
        this.presetCompare.set(
            options.compare
                ? (left, right) => options.compare!(left as KbqInlineEditValue, right as KbqInlineEditValue)
                : null
        );
        this.presetIncomplete.set(options.incomplete ?? null);
        this.presetEnter.set(options.enter ?? 'save');

        return () => {
            if (this.presetToken !== token) return;

            this.presetToken = null;
            this.registeredView.set(null);
            this.presetRead.set(null);
            this.presetWrite.set(null);
            this.presetCompare.set(null);
            this.presetIncomplete.set(null);
            this.presetEnter.set('save');
        };
    }

    /** Manually switch mode. Does nothing while a `saveHandler` request is in flight. */
    toggleMode(): void {
        // Untracked, as `commit()`, `retrySave()` and `rollback()`: called from a consumer's `effect()`, the state read
        // on the way — the mode, the save status, the inputs — would make the effect run again whenever it changes.
        untracked(() => {
            if (this.isSaving()) return;

            this.mode.update((currentMode) => (currentMode === 'edit' ? 'view' : 'edit'));
        });
    }

    /**
     * Implements `KbqConnectedOverlayOriginProvider`, letting a nested `KbqFormField`'s control
     * anchor its overlay to this element instead of the form-field's own container.
     * When no override is needed, the form-field falls back to its default.
     *
     * @docs-private
     */
    getConnectedOverlayOrigin(): ElementRef | undefined {
        return this.isSingleSelect() ? this.elementRef : undefined;
    }

    /** Saves the current value, running the same validation as a normal save. */
    commit(): void {
        untracked(() => this.save());
    }

    /** Repeats the request for a value the server rejected. Does nothing unless the last save failed. */
    retrySave(): void {
        untracked(() => {
            const saveHandler = this.saveHandler();

            if (this.saveStatus() !== 'error' || !saveHandler) return;

            this.startSave(saveHandler());
        });
    }

    /** Discards the value the server rejected, restoring the last saved one and closing the editor. */
    rollback(): void {
        untracked(() => {
            if (this.saveStatus() !== 'error') return;

            this.setValue(this.lastSavedValue);
            this.displayedValueState.set(this.lastSavedValue as KbqInlineEditValue);
            this.initialValue = this.lastSavedValue;
            this.saveStatusSource.set('idle');

            if (this.isEditMode()) {
                this.toggleMode();
            }
        });
    }

    /** @docs-private */
    protected onClick(event: Event): void {
        // Editing is closed while the request is in flight: reopening it would let the user edit a value that is
        // already on its way to the server.
        if (this.disabled() || this.isEditMode() || this.isSaving() || this.isInteractiveElement(event.target)) return;

        event.preventDefault();
        event.stopPropagation();

        this.editModeOrigin = event instanceof KeyboardEvent ? 'keyboard' : 'mouse';

        this.toggleMode();
    }

    /** @docs-private */
    protected onAttach(): void {
        // `cdkConnectedOverlay` creates and attaches the overlay in one go, so this is the first point it exists.
        this.overlayLayers.adopt(this.overlayDir().overlayRef, this.elementRef.nativeElement);

        this.setOverlayWidth();
        this.attachEditHost();

        // Hides the validation tooltip once the controls accept their values. Ended with the session by hand: an
        // effect otherwise lives as long as its injector, and the tooltip only as long as the panel.
        const validationTooltipWatcher = effect(
            () => {
                this.formFieldRefList().forEach((ref) => {
                    ref.control().errorState();
                    ref.control().value();
                });

                untracked(() => {
                    const tooltipTrigger = this.tooltipTrigger();

                    if (tooltipTrigger.isOpen && !this.isInvalid()) {
                        tooltipTrigger.hide();
                    }
                });
            },
            { injector: this.injector }
        );

        this.overlayDir()!
            .overlayRef.detachments()
            .pipe(take(1))
            .subscribe(() => {
                validationTooltipWatcher.destroy();
                this.validationTooltipScrollHandle?.cancel();
                this.detachEditHost();
            });

        this.watchTabOutsideThePanel();

        this.defer(() => {
            // Captured before the form-field checks below: an editor built on `setValueHandler` alone has no
            // `KbqFormField`, and `cancel()` and `rollback()` still have to restore something other than undefined.
            this.initialValue = this.getValue();

            // Opening the editor over a value the server rejected must not turn that value into the one
            // `rollback()` restores.
            if (this.saveStatus() !== 'error') {
                this.lastSavedValue = this.initialValue;
            }

            const formFieldRef = this.formFieldRef();

            if (!formFieldRef) return;

            formFieldRef.focus();

            const input = this.getInputNativeElement();

            if (this.initialValue) input?.select();

            this.openPanel(formFieldRef);
        });
    }

    /** @docs-private */
    protected save($event?: Event): void {
        // Guards against a control triggering both its own commit() and the overlay's outside-click handler for the
        // same interaction — without this, the second call would toggle back into edit mode.
        if (!this.isEditMode()) return;

        // Saving is what makes the controls touched, not typing into them: the display state has to be
        // caught up before the error styling is allowed to appear.
        this.markAllAsTouched();

        // `invalid` is false while an async validator is still running, so a close here would publish the draft.
        if (this.isPending()) {
            $event?.stopPropagation();
            this.watchPendingValidators();

            return;
        }

        this.stopValidationWait();

        if (this.presetIncomplete()?.()) {
            $event?.stopPropagation();

            return;
        }

        if (this.isInvalid()) {
            $event?.stopPropagation();

            if (this.showTooltipOnError() && this.validationTooltip()) {
                this.showValidationTooltip();
            }

            return;
        }

        const saveHandler = this.saveHandler();

        // Nothing to send: the value is still the one the editor opened with. Only the request is skipped —
        // without a handler `saved` keeps meaning "the user committed".
        if (saveHandler && this.isUnchanged()) {
            this.toggleMode();
            this.restoreFocus();

            return;
        }

        // Started before the mode switch: a handler that throws is a bug in the application, and folding that into
        // the save result would report it as the server's refusal.
        const request$ = saveHandler?.();

        // Client-side validation has passed, so editing is over either way: with a handler the request runs in the
        // background, and view mode reports how it went. Focus goes back with the mode, not with the response,
        // which lands long after the user has moved on.
        this.displayedValueState.set(this.getValue() as KbqInlineEditValue);
        this.toggleMode();
        this.restoreFocus();

        if (request$) {
            this.startSave(request$);

            return;
        }

        this.saved.emit();
    }

    /** Runs `saveHandler` once and maps its lifecycle onto `saveStatus`, holding the progress state steady. */
    private startSave(request$: Observable<unknown>): void {
        this.submittedValue = this.getValue();
        this.saveStatusSource.set('pending');

        const success = { status: 'success' } as const;
        const result$ = request$.pipe(
            take(1),
            map(() => success),
            defaultIfEmpty(success),
            catchError((error: unknown) => of({ status: 'error', error } as const))
        );
        const progress$ = timer(kbqInlineEditSaveProgressDelay).pipe(map(() => ({ status: 'progress' }) as const));

        // Nothing cancels the request, destroying the row included: the value is already on its way to the
        // server. A new one can only be started from the failed state.
        merge(result$, progress$)
            .pipe(
                // Completes on the result, dropping the progress timer when the request settles first.
                takeWhile((result) => result.status === 'progress', true),
                // A result arriving while the progress state is shown is queued behind the minimum display time.
                concatMap((result) =>
                    result.status === 'progress'
                        ? concat(of(result), timer(kbqInlineEditSaveProgressMinimumDuration).pipe(ignoreElements()))
                        : of(result)
                )
            )
            .subscribe((result) => {
                if (result.status === 'progress') {
                    this.saveStatusSource.set('progress');

                    return;
                }

                if (result.status === 'success') {
                    this.onSaveSucceeded();
                } else {
                    this.onSaveFailed(result.error);
                }
            });
    }

    private onSaveSucceeded(): void {
        this.lastSavedValue = this.submittedValue;
        this.saveStatusSource.set('idle');

        if (!this.destroyed) {
            this.saved.emit();
        }
    }

    private onSaveFailed(error: unknown): void {
        this.saveStatusSource.set('error');

        const context: KbqInlineEditSaveErrorContext = { error, inlineEdit: this };

        if (!this.destroyed) {
            this.saveError.emit(context);
        }

        this.saveErrorHandler()?.(context);
    }

    /**
     * Whether `overlayOrigin` is fully within the viewport and every registered `CdkScrollable`
     * ancestor between it and the viewport. Ancestors without the `CdkScrollable` directive aren't
     * visible to `ScrollDispatcher` and aren't checked — same limitation as the rest of overlay
     * positioning.
     */
    private isOverlayOriginFullyVisible(): boolean {
        const overlayOrigin = this.overlayOrigin();
        const rect = overlayOrigin.getBoundingClientRect();

        const isWithin = (container: { top: number; left: number; bottom: number; right: number }): boolean =>
            rect.top >= container.top &&
            rect.left >= container.left &&
            rect.bottom <= container.bottom &&
            rect.right <= container.right;

        if (!isWithin({ top: 0, left: 0, bottom: this.window.innerHeight, right: this.window.innerWidth })) {
            return false;
        }

        return this.scrollDispatcher
            .getAncestorScrollContainers(overlayOrigin)
            .every((scrollable) => isWithin(scrollable.getElementRef().nativeElement.getBoundingClientRect()));
    }

    /**
     * Shows the validation tooltip, scrolling the invalid control into view first if it isn't fully visible.
     *
     * `scrollIntoView({ behavior: 'smooth' })` finishes asynchronously — for a long scroll distance it can take
     * a while — so showing the tooltip right away would anchor its overlay to a stale, pre-scroll position.
     * `scrollend` reports when the scroll actually completes; the timeout is a fallback for browsers without
     * `scrollend` support and cases where nothing ends up scrolling.
     */
    private showValidationTooltip(): void {
        // TODO(DS-5420): "scroll an element into view, then act once settled" isn't inline-edit-specific — worth
        // extracting into `packages/components/core` in a follow-up. Kept local to this fix for now.

        // save() can fire repeatedly while the control stays invalid (Save button + onOverlayOutsideClick on
        // every outside click) — let an in-flight request finish rather than stacking a second scroll/listener/timer.
        if (this.validationTooltipScrollHandle) return;

        if (this.isOverlayOriginFullyVisible()) {
            this.ngZone.run(() => this.tooltipTrigger()?.show());

            return;
        }

        let shown = false;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;

        const removeScrollEndListener = (): void =>
            this.window.removeEventListener('scrollend', onScrollEnd, { capture: true });

        const clearFallbackTimer = (): void => {
            if (timeoutId !== null) {
                clearTimeout(timeoutId);
                timeoutId = null;
            }
        };

        const onScrollEnd = (): void => {
            const wasShown = shown;

            shown = true;
            clearFallbackTimer();
            this.validationTooltipScrollHandle?.cancel();

            this.ngZone.run(() => {
                if (!wasShown) {
                    this.showValidationTooltipIfStillInvalid();

                    return;
                }

                // Already shown via the fallback timeout at a stale position — this late scrollend corrects
                // it instead of re-showing (which would re-trigger the enter animation).
                if (this.isInvalid() && this.tooltipTrigger()?.isOpen) {
                    this.tooltipTrigger()?.updatePosition(true);
                }
            });
        };

        const onTimeout = (): void => {
            timeoutId = null;
            shown = true;
            // The handle deliberately stays installed: the scrollend listener is still armed so a late
            // scrollend can correct the stale position, and `cancel()` is the only thing that removes it.
            this.ngZone.run(() => this.showValidationTooltipIfStillInvalid());
        };

        this.ngZone.runOutsideAngular(() => {
            this.window.addEventListener('scrollend', onScrollEnd, { capture: true });
        });

        timeoutId = setTimeout(onTimeout, VALIDATION_TOOLTIP_SCROLL_TIMEOUT);

        this.validationTooltipScrollHandle = {
            cancel: (): void => {
                removeScrollEndListener();
                clearFallbackTimer();
                this.validationTooltipScrollHandle = null;
            }
        };

        this.overlayOrigin().scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
    }

    private showValidationTooltipIfStillInvalid(): void {
        if (!(this.isInvalid() && this.showTooltipOnError() && this.validationTooltip())) return;

        this.tooltipTrigger()?.show();
    }

    /** @docs-private */
    protected cancel(): void {
        this.stopValidationWait();
        this.setValue(this.initialValue);

        const input = this.getInputNativeElement();

        if (input) {
            input.selectionStart = input.selectionEnd = null;
        }

        this.toggleMode();
        this.canceled.emit();
        this.restoreFocus();
    }

    /** @docs-private */
    protected onPanelEscape(event: Event): void {
        // Also bound on the panel: the overlay dispatches its keys from `<body>`, after a container around an
        // overlay layer, such as a modal, has handled them. A key spent in the panel cancels nothing more.
        if (event.defaultPrevented) return;

        // A pending validator has not accepted the draft. Escape would discard it before that result arrives.
        if (this.isPending() || this.isSaving()) {
            event.preventDefault();

            return;
        }

        event.preventDefault();
        this.cancel();
    }

    /** @docs-private */
    protected onOverlayKeydown(event: KeyboardEvent): void {
        const canSaveOnEnter = this.canSaveOnEnter();

        switch (event.key) {
            case 'Escape': {
                this.onPanelEscape(event);
                break;
            }
            case 'Enter': {
                // Popovers and panels render in a separate overlay; the control handles Enter there.
                if (this.isEventInNestedControlOverlay(event.target)) break;

                const saves =
                    canSaveOnEnter === defaultCanSaveOnEnter ? this.presetAllowsEnter(event) : canSaveOnEnter(event);

                if (saves) {
                    event.preventDefault();
                    this.defer(() => this.save(event));
                }

                break;
            }
            default: {
                return;
            }
        }
    }

    /**
     * Tab off the panel's first or last tabbable control saves and moves to the tab stop next to the field.
     *
     * @docs-private
     */
    protected onPanelTab(event: Event, panel: HTMLElement, backwards: boolean): void {
        if (!isElement(event.target)) return;

        const tabbable = this.getTabbableElements(panel);
        const boundary = backwards ? tabbable.at(0) : tabbable.at(-1);

        if (!boundary || boundary !== event.target) return;

        // A control that moved the focus itself has spent the key; one that only prevented the default has not.
        if (event.defaultPrevented && this.document.activeElement !== boundary) return;

        // The panel detaches before the browser resolves the key, and Tab from a detached element restarts at the top.
        event.preventDefault();

        // A pending validator has not accepted the draft. Moving focus would open the next editor beside this one.
        if (this.isPending()) {
            this.watchPendingValidators();

            return;
        }

        this.saveAndFocusAdjacentTabStop(event, backwards);
    }

    /**
     * Handles Tab that a projected control stopped before it reached the panel, e.g. `KbqTagInput`
     * calls `stopPropagation()` for an empty input.
     *
     * @docs-private
     */
    handleTabOut(event: KeyboardEvent): void {
        if (!this.isEditMode()) return;

        const panel = this.overlayDir()?.overlayRef?.overlayElement;

        if (!panel) return;

        this.onPanelTab(event, panel, event.shiftKey);
    }

    /**
     * Block propagation of overlay outside click.
     * Used to prevent reopening when target is inline edit itself.
     *
     * @docs-private
     */
    protected onOverlayOutsideClick($event: Event) {
        if (isElement($event.target) && this.elementRef.nativeElement.contains($event.target)) {
            $event.preventDefault();
            $event.stopPropagation();
        }

        if (this.isEventInNestedControlOverlay($event.target)) return;

        this.save($event);
    }

    /** A select's options sit in an overlay of their own, so the panel's `(keydown.tab)` never fires. */
    private watchTabOutsideThePanel(): void {
        const select = this.selectRef();
        const treeSelect = this.treeSelectRef();

        if (!select && !treeSelect) return;

        const onKeydown = (event: KeyboardEvent): void => {
            if (event.key !== 'Tab' || hasModifierKey(event, 'ctrlKey', 'metaKey', 'altKey')) return;

            const overlayElement = this.overlayDir()?.overlayRef?.overlayElement;

            // A Tab inside the panel is the normal case, already handled by `onPanelTab`.
            if (isElement(event.target) && overlayElement?.contains(event.target)) return;

            const backwards = event.shiftKey;

            // Deferred by one task: the select also uses Tab to walk its own footer, and stays open when
            // it does. That is its business, and only the next task can tell the two apart.
            this.defer(() => {
                if (select?.panelOpen || treeSelect?.panelOpen || !this.isEditMode()) return;

                this.ngZone.run(() => this.saveAndFocusAdjacentTabStop(event, backwards));
            });
        };

        this.ngZone.runOutsideAngular(() => {
            this.document.addEventListener('keydown', onKeydown, { capture: true });
        });

        this.overlayDir()
            .overlayRef.detachments()
            .pipe(take(1))
            .subscribe(() => this.document.removeEventListener('keydown', onKeydown, { capture: true }));
    }

    private getTabbableElements(panel: Element): HTMLElement[] {
        return Array.from(panel.querySelectorAll<HTMLElement>('*')).filter((element) => this.isTabStop(element));
    }

    private isTabStop(element: HTMLElement): boolean {
        return this.interactivityChecker.isTabbable(element) && !this.interactivityChecker.isDisabled(element);
    }

    /** Offers focus to each next tab stop in turn: `isTabbable` passes hidden controls that then refuse it. */
    private focusAdjacentTabStop(backwards: boolean): HTMLElement | null {
        let candidate = this.findAdjacentTabStop(backwards, this.elementRef.nativeElement);

        while (candidate) {
            this.focusMonitor.focusVia(candidate, 'keyboard');

            // `contains` rather than equality: a candidate may hand the focus to a control of its own.
            if (candidate.contains(this.document.activeElement)) return candidate;

            candidate = this.findAdjacentTabStop(backwards, candidate);
        }

        return null;
    }

    /** The tab stop next to `from` in document order, walked out of the host rather than collected page-wide. */
    private findAdjacentTabStop(backwards: boolean, from: Node): HTMLElement | null {
        const host = this.elementRef.nativeElement;
        const overlayElement = this.overlayDir()?.overlayRef?.overlayElement;
        const walker = this.document.createTreeWalker(this.document.body, NodeFilter.SHOW_ELEMENT);

        walker.currentNode = from;

        const step = (): Node | null => (backwards ? walker.previousNode() : walker.nextNode());

        for (let node = step(); node; node = step()) {
            // CDK's checker and `focusVia` are typed for `HTMLElement`; an SVG tab stop answers both the same.
            const element = node as HTMLElement;

            // Only the subtree: backwards the walk climbs the ancestors, where a tab stop is where Shift+Tab belongs.
            if (host.contains(element) || overlayElement?.contains(element) || !this.isTabStop(element)) continue;

            // Another overlay — a neighbour's panel, a dialog — is not part of the sequence this field is leaving.
            const overlayContainer = element.closest('.cdk-overlay-container');

            if (overlayContainer && !overlayContainer.contains(host)) continue;

            return element;
        }

        return null;
    }

    /**
     * Takes focus back when leaving edit mode would otherwise drop it on `<body>`: the element that was
     * focused when the overlay opened may have been destroyed meanwhile, which is exactly the case CDK's
     * `cdkTrapFocusAutoCapture` restore cannot handle, so the target is resolved after the view is back.
     */
    private restoreFocus(): void {
        if (this.chainingToNextInlineEdit) return;

        const activeElement = this.document.activeElement;
        const overlayElement = this.overlayDir()?.overlayRef?.overlayElement;

        if (!(activeElement === this.document.body || !!overlayElement?.contains(activeElement))) return;

        const origin = this.editModeOrigin;

        this.editModeOrigin = null;

        this.defer(() => {
            if (!this.elementRef.nativeElement.isConnected) return;

            this.focusViewTabStop(origin ?? 'program');
        });
    }

    /**
     * Runs `fn` in the next task, unless the inline edit is gone by then, and keeps the application unstable until
     * then: without zone.js nothing else would make `whenStable` wait for a timer.
     */
    private defer(fn: () => void): void {
        const removeTask = this.pendingTasks.add();

        setTimeout(() => {
            try {
                if (!this.destroyRef.destroyed) fn();
            } finally {
                removeTask();
            }
        });
    }

    /** Focuses the tab stop of view mode, resolved at call time: the focus anchor is a new node on every return. */
    private focusViewTabStop(origin: FocusOrigin): void {
        this.focusMonitor.focusVia(this.focusAnchor()?.nativeElement ?? this.viewContent().nativeElement, origin);
    }

    /** Brings focus back into the editor a rejected value keeps open; only the select path can lose it. */
    private focusRejectedEditor(): void {
        const panel = this.overlayDir()?.overlayRef?.overlayElement;

        if (!panel || panel.contains(this.document.activeElement)) return;

        this.getTabbableElements(panel).at(0)?.focus();
    }

    private detectInteractiveContent(viewContent: HTMLElement, selectors: string[]): void {
        this.hasInteractiveContent.set(!!selectors.length && !!viewContent.querySelector(selectors.join(',')));
    }

    /**
     * Whether the event landed in an overlay opened from a control still inside the edit overlay — autocomplete,
     * select, tree-select, datepicker, and the like — rather than in a genuine outside click.
     */
    private isEventInNestedControlOverlay(eventTarget: EventTarget | null): boolean {
        if (!isElement(eventTarget) || !this.isEditMode()) return false;

        const editOverlayRef = this.overlayDir()?.overlayRef;
        const editPane = editOverlayRef?.overlayElement;
        const pane = eventTarget.closest('.cdk-overlay-pane');

        if (!pane || pane === editPane) return false;

        const host = this.elementRef.nativeElement;
        const layer = pane.closest('.cdk-overlay-container.kbq-overlay-layer');

        // `overlayLayers.adopt` keeps panels spawned inside the host in a scoped container under it.
        if (layer && host.contains(layer)) return true;

        return false;
    }

    /** Default Enter handling: buttons and textarea first, then the policy the preset registered. */
    private presetAllowsEnter(event: KeyboardEvent): boolean {
        if (!defaultCanSaveOnEnter(event)) return false;

        if (this.presetEnter() === 'ignore') return false;

        if (this.presetEnter() === 'modifier') return hasModifierKey(event, 'ctrlKey', 'metaKey');

        return true;
    }

    private isInteractiveElement(target: EventTarget | null): boolean {
        const selectors = this.interactiveSelectors();

        if (!selectors.length || !isElement(target)) return false;

        const match = target.closest(selectors.join(','));

        // The walk has to stop at the component: an inline edit rendered inside an `<a>` — a clickable table
        // row, say — would otherwise read every click as interactive and could never be opened by pointer.
        return !!match && this.elementRef.nativeElement.contains(match);
    }

    /** Saves and hands focus to the tab stop next to the field, opening it when it belongs to another inline edit. */
    private saveAndFocusAdjacentTabStop(event: Event, backwards: boolean): void {
        this.chainingToNextInlineEdit = true;

        // A throwing handler of the application's must not leave the flag set: `restoreFocus()` reads it.
        try {
            this.save(event);
        } finally {
            this.chainingToNextInlineEdit = false;
        }

        if (this.isPending() || this.presetIncomplete()?.()) return;

        if (this.isInvalid()) {
            this.focusRejectedEditor();

            return;
        }

        // The chain goes around `restoreFocus()`, which normally consumes it, and into the next session.
        this.editModeOrigin = null;

        // Deferred until view mode is rendered: until then the field's own tab stop — the fallback — is missing.
        this.defer(() => {
            if (!this.elementRef.nativeElement.isConnected) return;

            const target = this.focusAdjacentTabStop(backwards);

            // Nothing took the focus: taking it back beats leaving it on `<body>`, where the next Tab starts over.
            if (!target) {
                this.focusViewTabStop('keyboard');

                return;
            }

            // An interactive view's tab stop is the anchor beside it, so the neighbour comes from the host element.
            const host = target.closest<HTMLElement>(`.${baseClass}`);
            const next = host ? inlineEditRegistry.get(host) : undefined;

            if (!next || next === this || next.disabled() || next.mode() !== 'view') return;

            // Tab got us here, so the neighbour has to restore a keyboard focus on the way out — without
            // this it would fall back to `program` and leave a keyboard user without a focus ring.
            next.editModeOrigin = 'keyboard';
            next.toggleMode();
        });
    }

    /** Whether saving would send back the value the editor opened with. */
    private isUnchanged(): boolean {
        const compareWith = this.resolvedCompare();

        // A failed save left the server on a different value, so the same one is still worth sending.
        if (!compareWith || this.saveStatus() === 'error') return false;

        const current = this.getValue();
        const initial = this.initialValue;

        // The default `getValue()` returns one entry per form field, so the comparator sees the control values
        // themselves rather than the array holding them.
        if (Array.isArray(current) && Array.isArray(initial)) {
            return (
                current.length === initial.length &&
                current.every((value, index) => runCompareWith(compareWith, value, initial[index]))
            );
        }

        return runCompareWith(compareWith, current, initial);
    }

    /**
     * Whether any projected control rejects its current value. Read from the control rather than from
     * `KbqFormField.invalid`, which is the cached `ErrorStateMatcher` verdict — `touched || submitted` —
     * and so reports a pristine invalid control as valid. Error *styling* still follows the matcher.
     */
    /** Async validators still running. A pending control is not `invalid`, but it has not accepted the draft either. */
    private isPending(): boolean {
        return this.formFieldRefList().some((ref) => this.getFormControl(ref)?.pending ?? false);
    }

    /**
     * One watch per save attempt. A later attempt replaces it.
     * `statusChanges` stays silent when Angular re-runs validators with `emitEvent: false`, which is how a
     * control that is already `PENDING` at creation settles. `events` still emits `StatusChangeEvent`.
     */
    private watchPendingValidators(): void {
        this.stopValidationWait();

        const submitted = this.getValue();
        const controls = this.formFieldRefList()
            .map((ref) => this.getFormControl(ref))
            .filter((control): control is AbstractControl => control !== null);

        if (!controls.length) return;

        this.validationWait = merge(...controls.map((control) => control.events))
            .pipe(
                filter((event): event is StatusChangeEvent => event instanceof StatusChangeEvent),
                filter(() => !this.isPending()),
                take(1)
            )
            .subscribe(() => {
                this.validationWait = null;

                if (!this.isEditMode() || !this.sameValue(submitted, this.getValue())) return;

                this.save();
            });
    }

    private stopValidationWait(): void {
        this.validationWait?.unsubscribe();
        this.validationWait = null;
    }

    /**
     * Comparator for "would this save send a new value".
     * `null` keeps the public contract of sending every time. The default `===` yields to a preset comparator,
     * because a date-time read builds a new object for the same instant.
     */
    private resolvedCompare(): ((left: unknown, right: unknown) => boolean) | null {
        const explicit = this.compareWith();

        if (explicit === null) return null;

        if (explicit !== defaultCompareWith) return explicit;

        return this.presetCompare() ?? explicit;
    }

    /** Whether two drafts are the one the save attempt started with. Identity, not the consumer's `compareWith`. */
    private sameValue(left: unknown, right: unknown): boolean {
        const compareWith = this.presetCompare() ?? Object.is;

        if (Array.isArray(left) && Array.isArray(right)) {
            return (
                left.length === right.length &&
                left.every((value, index) => runCompareWith(compareWith, value, right[index]))
            );
        }

        return runCompareWith(compareWith, left, right);
    }

    private isInvalid(): boolean {
        const formFieldRefList = this.formFieldRefList();

        if (!formFieldRefList.length) return false;

        return formFieldRefList.some((ref) => this.getFormControl(ref)?.invalid ?? ref.invalid);
    }

    private getValue() {
        const getValueHandler = this.getValueHandler();

        if (getValueHandler) return getValueHandler();

        const presetRead = this.presetRead();

        if (presetRead) return presetRead();

        const formFieldRefList = this.formFieldRefList();

        if (!formFieldRefList.length) return;

        return this.formFieldRefList().map((ref) => {
            const control = this.coerceControl(ref);

            return control instanceof AbstractControl ? control.value : control.value();
        });
    }

    private setValue<T>(value: T): void {
        const setValue = this.setValueHandler();

        if (setValue) {
            setValue(value);

            return;
        }

        const write = this.presetWrite();

        // A preset owns its controls. An array value is the select's selection, not one entry per field.
        if (write) {
            write(value as KbqInlineEditValue);

            return;
        }

        const formFieldRefList = this.formFieldRefList();

        if (!formFieldRefList.length) return;

        // A preset directive reads one control, so cancel and rollback hand back that one value.
        if (!Array.isArray(value)) {
            const formFieldRef = formFieldRefList[0];

            if (formFieldRefList.length === 1 && formFieldRef) this.writeControl(formFieldRef, value);

            return;
        }

        value.forEach((controlValue, index) => {
            const formFieldRef = formFieldRefList[index];

            // `getValueHandler` can return more values than there are fields, and a field can leave the view mid-edit.
            if (!formFieldRef) return;

            this.writeControl(formFieldRef, controlValue);
        });
    }

    private writeControl(formFieldRef: KbqFormField, controlValue: unknown): void {
        const control = this.coerceControl(formFieldRef);

        if (control instanceof AbstractControl) {
            control.setValue(controlValue);
        } else if (isWritableSignal(control.value)) {
            // A control without a form control can still hold a value code writes, as `kbqInput` does.
            control.value.set(controlValue);
        } else if (isValueAccessor(control)) {
            // One holding its value read-only, as the pickers and the tree select do, takes it as from a form.
            control.writeValue(controlValue);
        }
    }

    private coerceControl(formFieldRef: KbqFormField) {
        return this.getFormControl(formFieldRef) ?? formFieldRef.control();
    }

    private getFormControl(formFieldRef: KbqFormField): AbstractControl | null {
        const { ngControl } = formFieldRef.control();

        // The pickers hand over the form control itself: they are value accessors, which cannot inject `NgControl`.
        if (ngControl instanceof AbstractControl) return ngControl;

        return ngControl instanceof NgControl ? ngControl.control : null;
    }

    /** Moves the always-mounted editor into the panel. The view query can still be empty on attach. */
    private attachEditHost(): void {
        const editHost = this.editHost()?.nativeElement;
        const container = this.editHostContainer();

        if (!editHost || !container) return;

        container.appendChild(editHost);
    }

    /** Puts the editor back when the overlay detaches, including when that view has already been destroyed. */
    private detachEditHost(): void {
        if (this.destroyRef.destroyed) return;

        const home = this.editHostHome()?.nativeElement;
        const editHost = this.editHost()?.nativeElement;

        if (!home || !editHost) return;

        home.appendChild(editHost);
    }

    private editHostContainer(): HTMLElement | null {
        const queried = this.controlContainer()?.nativeElement;

        if (queried?.isConnected) return queried;

        return this.overlayDir().overlayRef.overlayElement.querySelector<HTMLElement>(
            '.kbq-inline-edit__control-container'
        );
    }

    private setOverlayWidth(): void {
        const editModeWidth = this.editModeWidth();

        if (editModeWidth) {
            this.overlayWidth.set(editModeWidth);

            return;
        }

        const element: HTMLElement | null = this.label()
            ? this.elementRef.nativeElement.querySelector('.kbq-inline-edit__focus_container')
            : this.elementRef.nativeElement;

        if (element) {
            const overlayRef = this.overlayDir().overlayRef;

            this.resizeObserver
                .observe(element)
                .pipe(takeUntil(overlayRef.detachments()))
                .subscribe(() => {
                    this.overlayWidth.set(element.offsetWidth);
                    overlayRef.updatePosition();
                });
        }

        this.overlayWidth.set(element?.offsetWidth ?? '');
    }

    private openPanel(formFieldRef: KbqFormField) {
        const control = formFieldRef.control();

        control?.open?.();
    }

    private getInputNativeElement(): HTMLInputElement | HTMLTextAreaElement | null {
        return this.overlayDir()?.overlayRef.overlayElement.querySelector('input:not([type="file"]),textarea') ?? null;
    }

    private markAllAsTouched(): void {
        this.formFieldRefList().forEach((formField) => this.getFormControl(formField)?.markAsTouched());
    }
}
