import { FocusMonitor } from '@angular/cdk/a11y';
import { Clipboard } from '@angular/cdk/clipboard';
import { SelectionModel } from '@angular/cdk/collections';
import { CDK_DRAG_HANDLE, CdkDrag, type CdkDragDrop, CdkDragPreview, CdkDropList } from '@angular/cdk/drag-drop';
import {
    DOWN_ARROW,
    END,
    ENTER,
    HOME,
    LEFT_ARROW,
    PAGE_DOWN,
    PAGE_UP,
    RIGHT_ARROW,
    SPACE,
    TAB,
    UP_ARROW
} from '@angular/cdk/keycodes';
import { _getFocusedElementPierceShadowDom, Platform } from '@angular/cdk/platform';
import { CdkVirtualForOf } from '@angular/cdk/scrolling';
import {
    type AfterContentChecked,
    type AfterContentInit,
    afterNextRender,
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    computed,
    contentChild,
    contentChildren,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    EnvironmentInjector,
    EventEmitter,
    forwardRef,
    inject,
    input,
    isDevMode,
    NgZone,
    type OnDestroy,
    type OnInit,
    output,
    type Provider,
    QueryList,
    signal,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { outputFromObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
    auditTime,
    fromEvent,
    merge,
    type Observable,
    startWith,
    Subject,
    type Subscription,
    switchMap,
    take
} from 'rxjs';
import {
    FocusKeyManager,
    getKbqSelectNonFunctionValueError,
    getSelectAllState,
    hasModifierKey,
    type IFocusableOption,
    isCopy,
    isSelectAll,
    isVerticalMovement,
    KBQ_OPTION_ACTION_PARENT,
    KBQ_OPTION_TITLE,
    KBQ_SELECT_LOCALE_CONFIGURATION,
    KBQ_TITLE_TEXT_REF,
    KBQ_WINDOW,
    KbqActionContainer,
    kbqBindDragInteraction,
    kbqFocusOptionActionOnTab,
    kbqGetElementHeight,
    kbqInjectLocaleConfiguration,
    kbqLeaveTabOrderOnTabOut,
    type KbqMultipleInput,
    KbqOptgroup,
    KbqOptionActionComponent,
    kbqOptionalNumberAttribute,
    KbqPseudoCheckbox,
    type KbqPseudoCheckboxState,
    kbqQueryListFrom,
    type KbqSelectAllAdapter,
    kbqSelectAllHandlerTransform,
    KbqTestId,
    type KbqTitleTextRef,
    MultipleMode,
    resolveMultipleMode,
    runCompareWith,
    toggleSelectAll
} from '@koobiq/components/core';
import { KbqDropdownTrigger } from '@koobiq/components/dropdown';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';

/** How long consecutive `window.resize` ticks are collapsed before the scroll size is recalculated. */
const RESIZE_AUDIT_TIME = 100;

/**
 * Marks the dragged option while the pointer is over no list that would take it. Styling reads it from the
 * body, which is what resolves the cursor once the options are out of hit testing.
 */
const DROP_FORBIDDEN_CLASS = 'kbq-list-option_drop-forbidden';

/**
 * Put on the drag preview whichever shape it takes, so styling has one hook that survives the
 * `dragPreview` mode switch.
 */
const DRAG_PREVIEW_CLASS = 'kbq-list-drag-preview';

const containsPoint = (element: HTMLElement, { x, y }: { x: number; y: number }): boolean => {
    const { top, right, bottom, left } = element.getBoundingClientRect();

    return x >= left && x <= right && y >= top && y <= bottom;
};

export interface KbqOptionEvent<T = any> {
    option: KbqListOption<T>;
}

export const KBQ_SELECTION_LIST_VALUE_ACCESSOR: Provider = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => KbqListSelection),
    multi: true
};

export class KbqListSelectionChange<T = any> {
    constructor(
        public source: KbqListSelection<T>,
        public option: KbqListOption<T>
    ) {}
}

export class KbqListSelectAllEvent<T> {
    constructor(
        public source: KbqListSelection,
        public options: T[]
    ) {}
}

/**
 * Event class that occurs when copying an item from the KbqListSelection.
 * Used to pass data about the copied item and copy context.
 *
 * @param source - instance of KbqListSelection
 * @param option - instance of KbqListOption
 * @param event - original keyboard event (optional) that triggered the copy
 */
export class KbqListCopyEvent<T> {
    constructor(
        public source: KbqListSelection,
        public option: T,
        public event?: KeyboardEvent
    ) {}
}

/**
 * Data attached to the underlying `CdkDrag` while a list option is being dragged. Kept unexported:
 * `dropped` already hands the option over, so nothing outside this file has to read `CdkDrag.data`.
 */
type KbqListOptionDragData = { option: KbqListOption };

/**
 * How the floating copy of an option is rendered while it is dragged.
 *
 * `text` shows a compact plate with the option's own text and nothing else, `full` a clone of the
 * whole row.
 */
export type KbqListDragPreview = 'text' | 'full';

/**
 * Whether a draggable option advertises with the cursor that the whole row can be picked up.
 *
 * `auto` leaves the row the cursor it would have anyway, `grab` turns the row into a visible handle.
 * A projected `cdkDragHandle` takes the grab over either way.
 */
export type KbqListDragCursor = 'auto' | 'grab';

/** Event emitted when an option changes its position by dragging. */
export type KbqListSelectionDroppedEvent = Pick<CdkDragDrop<KbqListSelection>, 'previousIndex' | 'currentIndex'> & {
    /** Option that has been moved. */
    option: KbqListOption;
    /** List the option has been moved into. */
    container: KbqListSelection;
    /** List the option has been taken from. Equal to `container` when reordering within a single list. */
    previousContainer: KbqListSelection;
    /** Pointer event that ended the drag. */
    event: MouseEvent | TouchEvent;
};

@Component({
    selector: 'kbq-list-selection',
    imports: [
        forwardRef(() => KbqListOption),
        KbqPseudoCheckbox,
        KbqTestId
    ],
    template: `
        @if (showSelectAll) {
            <!-- Every read of selectAllState walks the whole option list, so the two bindings below
                 share one through @let. The row's own aria-checked host binding walks it a second time:
                 Ivy evaluates that binding after this template, and the option reads the state off the
                 list rather than from here. -->
            @let selectAllCheckboxState = selectAllState;

            <!--
                aria-checked and aria-selected come from the option's own host bindings: a host binding
                runs after the parent template's, so an override here would be the one that loses. The
                class binding is the other way around, which is why the selected state is written here.
            -->
            <kbq-list-option
                #selectAllRow
                kbqTestId="list-select-all"
                class="kbq-list-selection__select-all"
                [selectAllRow]="true"
                [class.kbq-selected]="selectAllCheckboxState === 'checked'"
                (click)="toggleSelectAll()"
            >
                <kbq-pseudo-checkbox aria-hidden="true" [disabled]="disabled" [state]="selectAllCheckboxState" />
                {{ selectAllText }}
            </kbq-list-option>
        }
        <ng-content />
        @if (dropIndicatorOffset() !== null) {
            <!-- Purely decorative: the drop target is a pointer affordance, not a status message. -->
            <div
                class="kbq-list-selection__drop-indicator"
                aria-hidden="true"
                [style.--kbq-list-drop-indicator-offset.px]="dropIndicatorOffset()"
            ></div>
        }
    `,
    styleUrls: ['./list.scss', './list-tokens.scss'],
    providers: [KBQ_SELECTION_LIST_VALUE_ACCESSOR],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-list-selection',
        role: 'listbox',
        '[class.kbq-disabled]': 'disabled',
        '[class.kbq-list-selection_horizontal]': 'horizontal()',
        '[class.kbq-list-selection_draggable]': 'draggable',
        '[attr.aria-multiselectable]': 'multiple',
        '[attr.aria-orientation]': 'horizontal() ? "horizontal" : null',
        '[attr.aria-disabled]': 'disabled || null',
        '[attr.tabindex]': 'tabIndex',
        '(keydown)': 'onKeyDown($event)',
        '(focus)': 'focus()'
    },
    // `id` is exposed so that a consumer-set id survives `CdkDropList`'s own `[attr.id]` host binding
    // and can be used as a `connectedTo` reference.
    hostDirectives: [{ directive: CdkDropList, inputs: ['id'] }],
    exportAs: 'kbqListSelection',
    preserveWhitespaces: false
})
export class KbqListSelection<T = any>
    implements AfterContentChecked, AfterContentInit, AfterViewInit, OnDestroy, ControlValueAccessor
{
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private changeDetectorRef = inject(ChangeDetectorRef);
    private clipboard = inject(Clipboard, { optional: true });
    protected readonly focusMonitor = inject(FocusMonitor);
    private readonly selectConfiguration = kbqInjectLocaleConfiguration('select', KBQ_SELECT_LOCALE_CONFIGURATION);
    private readonly destroyRef = inject(DestroyRef);
    private readonly platform = inject(Platform);
    private readonly ngZone = inject(NgZone);
    private readonly window = inject(KBQ_WINDOW);
    private readonly dropList = inject<CdkDropList<KbqListSelection>>(CdkDropList, { host: true });

    /** @docs-private */
    readonly autoSelectInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'autoSelect',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly noUnselectLastInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'noUnselectLast',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly draggableInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'draggable',
        transform: booleanAttribute
    });

    /**
     * Lists that options of this list can be moved into. Accepts `KbqListSelection` instances or the
     * `id` of another list. `cdkDropListGroup` on a common ancestor connects lists automatically.
     */
    readonly connectedTo = input<KbqListSelection<T> | string | readonly (KbqListSelection<T> | string)[]>([]);

    /**
     * What the option's floating copy looks like while it is dragged. Defaults to `text`: a compact
     * plate carrying the option's label and caption, capped at a readable width. Use `full` to drag a
     * clone of the whole row, checkbox, icons and action button included.
     */
    readonly dragPreview = input<KbqListDragPreview>('text');

    /**
     * Whether a draggable option shows the grab cursor over the whole row. Defaults to `auto`, which
     * leaves the row the cursor it has anyway. Use `grab` where the whole row is meant to read as a
     * handle. An option carrying a projected `cdkDragHandle` ignores this — the handle keeps the grab.
     */
    readonly dragCursor = input<KbqListDragCursor>('auto');

    /** When `true`, a repeated Ctrl/Cmd+A deselects all options. Off by default (Ctrl+A only selects). */
    readonly selectAllToggle = input(false, { transform: booleanAttribute });

    /**
     * Whether to render the "select all" master checkbox above the options. `multiple="checkbox"` only —
     * a vertical list, since the row is a full-width heading of the column it governs.
     *
     * The row acts on every option the user can toggle, disabled ones excluded. Enabling it also makes
     * Ctrl/Cmd + A a two-way toggle, so the shortcut and the checkbox never disagree ({@link selectAllToggle}
     * is implied).
     *
     * Aliased rather than named `selectAll`, which is already taken by the imperative method of that name.
     */
    readonly selectAllEnabled = input(false, { alias: 'selectAll', transform: booleanAttribute });

    /** @docs-private */
    readonly multipleInput = input<KbqMultipleInput | undefined>(undefined, { alias: 'multiple' });
    readonly horizontal = input<boolean, unknown>(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly tabIndexInput = input<number | undefined, number | string | null | undefined>(undefined, {
        alias: 'tabIndex',
        transform: kbqOptionalNumberAttribute
    });

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /**
     * Function used for comparing an option against the selected value when determining which
     * options should appear as selected. The first argument is the value of an options. The second
     * one is a value from the selected value. A boolean must be returned.
     *
     * Bind a stable reference — a field or a bound method. An expression that builds a new function on
     * every change detection pass makes the list re-resolve every value against every option each pass.
     */
    readonly compareWith = input<(o1: T, o2: T) => boolean, (o1: T, o2: T) => boolean>((a1, a2) => a1 === a2, {
        // Mirrors `KbqSelect`, which throws from its transform too: a comparator that is not callable would
        // otherwise surface as an empty selection and a warning per option.
        transform: (fn) => {
            if (typeof fn !== 'function') {
                throw getKbqSelectNonFunctionValueError();
            }

            return fn;
        }
    });

    /** @docs-private */
    readonly selectAllHandlerInput = input<
        ((event: KeyboardEvent, list: KbqListSelection<T>) => void) | undefined,
        ((event: KeyboardEvent, list: KbqListSelection<T>) => void) | undefined
    >(undefined, {
        alias: 'selectAllHandler',
        transform: kbqSelectAllHandlerTransform
    });

    readonly onSelectAll = output<KbqListSelectAllEvent<KbqListOption<T>>>();

    /**
     * Emits when the active option is copied with Ctrl/Cmd + C. Subscribing replaces the built-in clipboard
     * copy, so the event stays an `EventEmitter`: the decision is made by reading `observed`, which
     * `OutputEmitterRef` does not have. A template listener subscribes to it through the output below.
     */
    readonly onCopy = new EventEmitter<KbqListCopyEvent<KbqListOption<T>>>();

    /** @docs-private */
    readonly onCopyOutput = outputFromObservable(this.onCopy, { alias: 'onCopy' });

    /** Emits when an option changes its position by dragging. */
    readonly dropped = output<KbqListSelectionDroppedEvent>();

    // Emits a change event whenever the selected state of an option changes.
    readonly selectionChange = output<KbqListSelectionChange<T>>();

    private readonly optionsQuery = contentChildren<KbqListOption<T>>(
        forwardRef(() => KbqListOption),
        { descendants: true }
    );

    /**
     * Reference to the built-in "select all" row, rendered only while `selectAll` is on.
     *
     * Located by template reference rather than by the `KbqListOption` type: that class is declared
     * below this one in the same file, and a query locator is evaluated while this class is being
     * defined, which would read it in its temporal dead zone.
     */
    readonly selectAllOption = viewChild<KbqListOption<T>>('selectAllRow');

    /**
     * The virtual scroller rendering the options, when the consumer projected one.
     *
     * A signal query rather than a DOM probe, mirroring `KbqSelect.cdkVirtualForOf`: it resolves on the
     * server as well as in the browser, and it follows a viewport that appears later behind the
     * consumer's own `@if`.
     */
    private readonly virtualScroll = contentChild(CdkVirtualForOf);

    private readonly optionsList = kbqQueryListFrom(this.optionsQuery);

    /** Whether `ngAfterContentInit` has run. The options are not settled before that, so nothing reads them. */
    private contentReady = false;
    private readonly resolvedDraggable = computed(() => this.draggableInput() && !this.disabled);

    // A signal of its own: the template and the row's `aria-checked` host binding both read the targets in the list's
    // view, where the `disabled` state of every option read twice would cost a scan of all that view has read so far.
    private readonly selectAllTargetsState = computed(() => this.optionsQuery().filter((option) => !option.disabled));

    /**
     * Backing signal of {@link multipleMode}. A signal rather than a field because the mode is also written
     * from inside the component: options read it through `multiple` and `showCheckbox`, and only a signal
     * read re-runs their `OnPush` views and host bindings.
     */
    private readonly mode = signal<MultipleMode | null>(null);

    /** Tab index the list holds while enabled. Also written outside any listener, hence a signal. */
    private readonly ownTabIndex = signal(0);
    private readonly disabledState = signal(false);

    /** Gap the indicator currently marks, used as `currentIndex` when the drag is dropped here. */
    private dropIndex: number | null = null;
    private pendingMoveSubscription?: Subscription | null;
    private hasWarnedOnDragContainer = false;

    /** Whether a deferred {@link initializeSelection} pass is already queued for this microtask turn. */
    private pendingSelectionInit = false;

    /** Whether a form control has ever written to the list, i.e. whether {@link _value} speaks for a model. */
    private hasWrittenValue = false;
    private selectionModelSubscription: Subscription | null = null;

    /** Whether a value report is already queued for the end of the current tick. */
    private pendingValueReport = false;

    /** The `multiple` binding the mode was last set from, see `applyMultipleInput`. */
    private appliedMultipleInput: KbqMultipleInput | undefined;

    /** The `disabled` binding the state was last set from, see `applyDisabledInput`. */
    private appliedDisabledInput: boolean | undefined;
    private destroyed = false;

    keyManager: FocusKeyManager<KbqListOption<T>>;

    /**
     * The options the key manager navigates: the "select all" row first, then the projected ones.
     *
     * Kept apart from {@link options} because that query is public API and means "the options the consumer
     * projected" — a synthetic entry there would corrupt `getSelectedOptionValues`, the drop-indicator
     * geometry and every consumer tally built on it.
     *
     * @docs-private
     */
    readonly navigableOptions = new QueryList<KbqListOption<T>>();
    userTabIndex: number | null = null;

    /**
     * Model backing the selection.
     *
     * The instance is replaced whenever {@link multiple} changes the multiplicity, because CDK freezes that
     * flag at construction. Subscribe to {@link selectionChange} rather than to `selectionModel.changed`:
     * a subscription taken on the model directly is left behind on the discarded instance.
     */
    selectionModel: SelectionModel<KbqListOption<T>>;
    _value: T[] | null = null;

    /**
     * Distance from the list's content box to the gap the dragged option would land in, or `null`
     * while no drag is hovering this list. Drives the insertion indicator.
     */
    protected readonly dropIndicatorOffset = signal<number | null>(null);

    get options(): QueryList<KbqListOption<T>> {
        return this.optionsList();
    }

    /**
     * Whether clicking an option clears the rest of the selection. Defaults to `true`, and to `false` for
     * `multiple="checkbox"`, where a click is expected to toggle a single row. A bound value replaces the
     * default derived from {@link multiple}.
     */
    get autoSelect(): boolean {
        return this.autoSelectInput() ?? this.mode() !== MultipleMode.CHECKBOX;
    }

    /** Whether the last selected option can be deselected. Derived from the mode like {@link autoSelect}. */
    get noUnselectLast(): boolean {
        return this.noUnselectLastInput() ?? this.mode() !== MultipleMode.CHECKBOX;
    }

    /**
     * Whether options can be reordered by dragging them.
     * Reordering never mutates the data — handle the `dropped` event and move the item yourself.
     */
    get draggable(): boolean {
        return this.resolvedDraggable();
    }

    /**
     * Whether the "select all" row is currently rendered.
     *
     * Suppressed inside a `cdk-virtual-scroll-viewport`: `options` then holds only the options currently
     * rendered, so the checkbox would report "everything selected" after touching a fraction of the data
     * — the same reason `kbq-select` refuses the row under `withVirtualScroll`. Suppressed on an empty
     * list too: a master checkbox over nothing has nothing to say.
     */
    protected get showSelectAll(): boolean {
        return (
            this.selectAllEnabled() &&
            this.mode() === MultipleMode.CHECKBOX &&
            !this.horizontal() &&
            !this.virtualScroll() &&
            !!this.options?.length
        );
    }

    /** Label of the "select all" row. Follows the active locale. */
    protected get selectAllText(): string {
        return this.selectConfiguration().selectAll;
    }

    /** Whether every option "select all" can act on is selected. */
    get allOptionsSelected(): boolean {
        const targets = this.selectAllTargets;

        // `[].every()` is `true`: with nothing for "select all" to act on, claiming "all selected" would
        // send the toggle down the deselect branch and check the master checkbox over an untouchable list.
        return targets.length > 0 && targets.every((option) => option.selected);
    }

    /** State of the "select all" master checkbox. */
    get selectAllState(): KbqPseudoCheckboxState {
        return getSelectAllState(this.selectAllAdapter(this.selectAllTargets));
    }

    /**
     * Options "select all" acts on, and the ones its checkbox state is derived from. Read from
     * {@link options}, so the row it renders itself is never among them.
     */
    private get selectAllTargets(): readonly KbqListOption<T>[] {
        return this.selectAllTargetsState();
    }

    /**
     * Selection mode of the list.
     *
     * `checkbox` renders a checkbox in every option, `keyboard` selects without one. A bare `multiple` and
     * `true` both mean `checkbox`; `single`, `false` and an absent attribute mean single selection. The mode
     * can be changed at any time — narrowing it to single selection keeps the first selected option and
     * reports the shortened value through the `ControlValueAccessor`.
     *
     * The getter reports whether more than one option can be selected; read {@link multipleMode} for the
     * mode itself.
     */
    get multiple(): boolean {
        return !!this.mode();
    }

    /** Resolved selection mode, or `null` when only one option can be selected. */
    get multipleMode(): MultipleMode | null {
        return this.mode();
    }

    set multipleMode(value: MultipleMode | null) {
        this.setMultipleMode(value);
    }

    /** Tab index of the list, `-1` while it is disabled. */
    get tabIndex(): number {
        return this.disabled ? -1 : this.ownTabIndex();
    }

    /** Whether the list is disabled, bound with `[disabled]` or set by a form control. */
    get disabled(): boolean {
        return this.disabledState();
    }

    get showCheckbox(): boolean {
        return this.mode() === MultipleMode.CHECKBOX;
    }

    // Built over the navigable list, not `options`: the "select all" row lives in this component's own
    // view, so its focus would otherwise reach nobody and leave the key manager pointing at whichever
    // option was active before the user clicked the row.
    get optionFocusChanges(): Observable<KbqOptionEvent<T>> {
        return merge(...this.navigableOptions.map((option) => option.onFocus));
    }

    get optionBlurChanges(): Observable<KbqOptionEvent<T>> {
        return merge(...this.navigableOptions.map((option) => option.onBlur));
    }

    /**
     * Whether a repeated toggle deselects. Keyed on {@link showSelectAll} rather than on the raw input:
     * with no row on screen there is no checkbox for the shortcut to agree with, so the attribute must
     * not quietly change what Ctrl/Cmd + A does.
     */
    private get allowSelectAllDeselect(): boolean {
        return this.showSelectAll || this.selectAllToggle();
    }

    /**
     * Function for handling the combination Ctrl + A (select all). By default, the internal handler is used,
     * which toggles the selection of all non-disabled options.
     */
    get selectAllHandler(): (event: KeyboardEvent, list: KbqListSelection<T>) => void {
        return this.selectAllHandlerInput() ?? this.defaultSelectAllHandler;
    }

    constructor() {
        this.destroyRef.onDestroy(() => (this.destroyed = true));

        // Over `navigableOptions`, which stays empty until the content is initialized. The orientation follows the
        // `horizontal` input, so it is set once the content is initialized.
        this.keyManager = new FocusKeyManager<KbqListOption<T>>(this.navigableOptions).withTypeAhead();

        // Single selection until the `multiple` input says otherwise. A model has to exist this early
        // because `KbqListOption.setSelected` refuses to touch the selection without one, and a static
        // `multiple` attribute reaches the input right after the constructor, before any option exists.
        this.selectionModel = new SelectionModel<KbqListOption<T>>(false);

        // A different comparator means a different set of options can match the model value.
        effect(() => {
            this.compareWith();
            this.initializeSelection();
        });

        // An option view rebound in place to another item (a loop tracked by index, a virtual scroll) changes
        // the value behind the same option instance without `options.changes` emitting, so the model selection
        // has to be matched against the new values.
        let optionValues: Map<KbqListOption<T>, T | undefined> | undefined;

        effect(() => {
            const options = this.optionsQuery();
            const values = options.map((option) => option.valueInput());

            untracked(() => {
                const previousValues = optionValues;

                optionValues = new Map(
                    options.map((option, index): [KbqListOption<T>, T | undefined] => [option, values[index]])
                );

                if (
                    !previousValues ||
                    !options.some(
                        (option, index) =>
                            previousValues.has(option) && !Object.is(previousValues.get(option), values[index])
                    )
                ) {
                    return;
                }

                // Deferred past this pass's effects, so a selection set through `[selected]` or
                // `setSelected()` has settled before the model selection is re-applied.
                void Promise.resolve().then(() => {
                    if (this.destroyed) return;

                    const compareWith = this.compareWith();
                    const currentOptions = this.options.toArray();
                    const modelValues = this._value ?? [];
                    const matchesModel = (value: T | undefined, modelValue: T) =>
                        runCompareWith(compareWith, value as T, modelValue);
                    const selected = currentOptions.filter((option) => option.selected);

                    // Leave a selection the model does not own alone.
                    if (
                        selected.some(
                            (option) => !modelValues.some((modelValue) => matchesModel(option.value, modelValue))
                        )
                    ) {
                        return;
                    }

                    const renderedSelectionCoversModel = modelValues.every(
                        (modelValue) =>
                            !currentOptions.some((option) => matchesModel(option.value, modelValue)) ||
                            selected.some((option) => matchesModel(option.value, modelValue))
                    );

                    if (!renderedSelectionCoversModel && (this._value || this.hasWrittenValue)) {
                        this.setOptionsFromValues(this._value ?? []);
                    }
                });
            });
        });

        // The "select all" row is rendered by this component's own template, so `options.changes` never
        // fires for it — the navigable list has to be rebuilt whenever the view query resolves or drops it.
        effect(() => {
            this.selectAllOption();

            // Untracked: the options are read here too, and their changes are handled by `options.changes`.
            untracked(() => this.syncNavigableOptions());
        });

        this.setupDropListInitialProperties();

        effect(() => {
            this.multipleInput();

            untracked(() => this.applyMultipleInput());
        });

        effect(() => {
            this.disabledInput();

            untracked(() => this.applyDisabledInput());
        });

        // Unbound, the input leaves the default, which follows the options; bound back to `undefined` or `null`, it
        // restores that default.
        effect(() => {
            const tabIndex = this.tabIndexInput();

            untracked(() => {
                if (tabIndex !== undefined) {
                    this.userTabIndex = tabIndex;
                    this.ownTabIndex.set(tabIndex);
                } else if (this.userTabIndex !== null) {
                    this.userTabIndex = null;
                    this.updateTabIndex();
                }
            });
        });

        effect(() => {
            this.resolvedDraggable();

            untracked(() => this.syncDraggableState());
        });
    }

    ngAfterContentInit(): void {
        this.contentReady = true;
        this.keyManager
            .withVerticalOrientation(!this.horizontal())
            .withHorizontalOrientation(this.horizontal() ? 'ltr' : null);

        kbqLeaveTabOrderOnTabOut(
            this.keyManager.tabOut,
            this.elementRef.nativeElement,
            () => this.tabIndex,
            this.destroyRef
        );

        // The initial value is applied by the `options.changes` subscription below, which starts with the
        // options already present. Applying it synchronously here instead would settle the selection after
        // the parent view was checked and raise NG0100.
        // Repairs each option's `_selected` mirror after the model changes on its own — single-selection
        // mode drops the previous winner whenever another option is selected. Deliberately not moved
        // earlier: writes that happen during input binding would flip a host binding mid-pass (NG0100).
        // `setSelected` consults the model too, so a write that lands before this is still recoverable.
        this.bindSelectionModel();

        this.listenToOptionsFocus();

        this.options.changes.pipe(startWith(null), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            this.syncNavigableOptions();
            this.updateTabIndex();
            this.initializeSelection();
        });

        if (!this.platform.isBrowser) return;

        this.warnOnUnsupportedSelectAllContainer();
        this.warnOnUnsupportedDragContainer();
        this.updateScrollSize();

        // `updateScrollSize` only feeds the key manager's page size — nothing rendered depends on it,
        // so the listener stays outside the zone and never schedules change detection. `auditTime`
        // collapses a resize drag into one pair of forced layout reads per interval.
        this.ngZone.runOutsideAngular(() => {
            fromEvent(this.window, 'resize')
                .pipe(auditTime(RESIZE_AUDIT_TIME), takeUntilDestroyed(this.destroyRef))
                .subscribe(() => this.updateScrollSize());
        });
    }

    ngAfterContentChecked(): void {
        // Syncs the list here so `changes` emits after the projected items are bound and before the host bindings.
        this.optionsList();
    }

    ngAfterViewInit(): void {
        // Reports the focus leaving only when it lands outside the list (or nowhere): the host hands it to an option
        // on entry, and options hand it on to each other or to their action buttons, none of which blurs the list.
        this.focusMonitor
            .monitor(this.elementRef, true)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((origin) => {
                if (!origin) this.blur();
            });
    }

    ngOnDestroy(): void {
        this.focusMonitor.stopMonitoring(this.elementRef);
    }

    /**
     * Adapter shared by the master checkbox and the Ctrl/Cmd + A handler, so the two cannot drift apart. Takes the
     * items, which the toggle emits as well.
     */
    private selectAllAdapter(items: readonly KbqListOption<T>[]): KbqSelectAllAdapter<KbqListOption<T>> {
        return {
            items,
            isSelectable: () => true,
            isSelected: (option) => option.selected,
            setSelected: (option, selected) => option.setSelected(selected)
        };
    }

    /** Rebuilds {@link navigableOptions}: the "select all" row, when rendered, leads the projected options. */
    private syncNavigableOptions(): void {
        const selectAllOption = this.selectAllOption();
        const options = this.options?.toArray() ?? [];

        this.navigableOptions.reset(selectAllOption ? [selectAllOption, ...options] : options);
        this.navigableOptions.notifyOnChanges();
    }

    /**
     * Marks the list for check after an option changed something the "select all" row is derived from —
     * its selection or its `disabled` state.
     *
     * An option marking itself only asks its ancestors to traverse down to it; it does not re-evaluate
     * their own bindings. Without this the row keeps painting a state the options have already left, and
     * a click on a checkbox showing `indeterminate` over an already-full selection takes the deselect
     * branch — doing the opposite of what the user was shown.
     *
     * @docs-private
     */
    refreshSelectAllState(): void {
        if (this.showSelectAll) {
            this.changeDetectorRef.markForCheck();
        }
    }

    /** Whether the option is the built-in "select all" row rather than one the consumer projected. */
    private isSelectAllRow(option: KbqListOption<T> | null): boolean {
        return !!option && option === this.selectAllOption();
    }

    /**
     * Selects every option "select all" can act on, or deselects them all when they are already selected.
     *
     * Backs both the master checkbox and Ctrl/Cmd + A, so the two can never disagree. Reports the value
     * once for the whole batch instead of once per option.
     */
    toggleSelectAll(): void {
        // Untracked, like the other imperative methods: called from a consumer's `effect()`, the state read on the
        // way — the options, `disabled`, the mode, the inputs — would make the effect run again on every change.
        untracked(() => {
            // The row's own `(click)` and the shortcut both funnel through here, so this is the single place
            // to refuse acting on a disabled list — the guard every option already gets in `handleClick`.
            if (this.disabled) return;

            const targets = this.selectAllTargets;

            toggleSelectAll(this.selectAllAdapter(targets), { allowDeselect: this.allowSelectAllDeselect });

            // Reported unconditionally, as the shortcut has always done: a repeat that flips nothing still
            // re-reports the value, which is what normalizes a form value holding entries no option matches.
            this.reportValueChange();

            // Deliberately no `selectionChange`: that event carries a single option, and a batch is
            // reported through `onSelectAll` instead — the contract Ctrl/Cmd + A has always had. A copy, since the
            // targets are memoized and the event hands its array to the consumer.
            this.onSelectAll.emit(new KbqListSelectAllEvent(this, [...targets]));
        });
    }

    /**
     * Sets the mode from the `multiple` binding, once per bound value: an unbound input leaves what the
     * {@link multipleMode} setter wrote, and a value bound back to `undefined` means single selection.
     *
     * Called by an effect, and by `writeValue` ahead of it: a forms directive on this element writes the
     * value from its own `ngOnChanges`, which runs before any effect of the view.
     */
    private applyMultipleInput(): void {
        const multiple = this.multipleInput();

        if (multiple === this.appliedMultipleInput) return;

        this.appliedMultipleInput = multiple;
        this.setMultipleMode(resolveMultipleMode(multiple));
    }

    /**
     * Sets the disabled state from the `disabled` binding, once per bound value, so that whichever of the binding
     * and the form control changed last wins. An unbound input leaves what the form control wrote.
     *
     * Called by an effect, and by `setDisabledState` ahead of it: a forms directive on this element calls that
     * from its own `ngOnChanges`, after the binding is set but before any effect of the view runs.
     */
    private applyDisabledInput(): void {
        const disabled = this.disabledInput();

        if (disabled === this.appliedDisabledInput) return;

        this.appliedDisabledInput = disabled;
        this.disabledState.set(!!disabled);
    }

    /**
     * Applies a new selection mode, rebuilding the `SelectionModel` when the multiplicity itself changes —
     * CDK freezes that flag at construction, so the model has to be replaced rather than reconfigured.
     */
    private setMultipleMode(next: MultipleMode | null): void {
        if (next === this.mode()) {
            return;
        }

        this.mode.set(next);

        if (this.selectionModel.isMultipleSelection() !== !!next) {
            this.rebuildSelectionModel(!!next);
        }
    }

    /** Replaces the `SelectionModel` with one of the given multiplicity, keeping what the new one can hold. */
    private rebuildSelectionModel(multiple: boolean): void {
        // Read from the model rather than from the content query: inside a virtual scroll only the options
        // in view are instantiated, and the ones outside it are selected just the same. Copied because
        // CDK hands back its own cached array.
        const selected = [...this.selectionModel.selected];
        // Narrowing keeps one option: the first selected one in DOM order, falling back to the model's own
        // order when that option is not currently rendered.
        const rendered = this.options?.find((option) => this.selectionModel.isSelected(option));
        const kept = multiple ? selected : selected.slice(0, 1);

        if (!multiple && rendered && selected.includes(rendered)) {
            kept[0] = rendered;
        }

        const dropped = selected.filter((option) => !kept.includes(option));

        // `initiallySelectedValues` seeds the model without emitting.
        this.selectionModel = new SelectionModel<KbqListOption<T>>(multiple, kept);
        this.bindSelectionModel();

        // Reconciles both directions against the model that is actually in use now, so no option is left
        // painted by a stale mirror.
        this.options?.forEach((option) => option.setSelected(this.selectionModel.isSelected(option)));

        if (dropped.length) {
            // The options lost their selection without going through the model, so nothing else would
            // announce it.
            dropped.forEach((option) => this.emitChangeEvent(option));
            this.scheduleValueReport();
        }
    }

    /**
     * Reports the value once the current change-detection pass is over: a bound `[multiple]` is written
     * during change detection, and reporting straight back to the form control there would raise
     * "Expression has changed after it was checked". Coalesced so that several mode changes in one tick
     * produce one notification, and dropped if the list is gone by the time it runs.
     */
    private scheduleValueReport(): void {
        if (this.pendingValueReport) {
            return;
        }

        this.pendingValueReport = true;

        void Promise.resolve().then(() => {
            this.pendingValueReport = false;

            if (!this.destroyed) {
                this.reportValueChange();
            }
        });
    }

    /** (Re)points the change subscription at the current {@link selectionModel}. */
    private bindSelectionModel(): void {
        this.selectionModelSubscription?.unsubscribe();

        this.selectionModelSubscription = this.selectionModel.changed
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                for (const item of event.added) {
                    item.setSelected(true);
                }

                for (const item of event.removed) {
                    item.setSelected(false);
                }

                this.refreshSelectAllState();
            });
    }

    focus(): void {
        untracked(() => {
            if (this.options.length === 0) {
                return;
            }

            if (this.selectionModel.selected.length) {
                this.options.find((option) => option.selected)?.focus();
            } else {
                this.keyManager.setFirstItemActive();
            }
        });
    }

    /** Clears the active key-manager item (unless an option is still focused) and marks the list as touched. */
    blur(): void {
        untracked(() => {
            if (!this.hasFocusedOption()) {
                this.keyManager.setActiveItem(-1);
            }

            this.onTouched();
            this.changeDetectorRef.markForCheck();
        });
    }

    /**
     * Selects every option and reports the new value to the `ControlValueAccessor`.
     *
     * Unlike the `selectAll` attribute and Ctrl/Cmd + A, this acts on disabled options as well — it is
     * an imperative command, not something the user performed. See {@link toggleSelectAll} for the
     * behaviour the master checkbox has.
     */
    selectAll(): void {
        untracked(() => {
            this.options.forEach((option) => option.setSelected(true));

            this.reportValueChange();
        });
    }

    /** Deselects every option, disabled ones included, and reports the new value. See {@link selectAll}. */
    deselectAll(): void {
        untracked(() => {
            this.options.forEach((option) => option.setSelected(false));

            this.reportValueChange();
        });
    }

    updateScrollSize(): void {
        if (this.horizontal() || !this.options.first) {
            return;
        }

        const optionHeight = this.options.first.getHeight();

        // `getHeight()` is 0 whenever the option is not laid out (SSR, jsdom, `display: none`);
        // dividing by it would hand the key manager a `NaN` page size.
        if (!optionHeight) {
            return;
        }

        this.keyManager.withScrollSize(Math.floor(this.getHeight() / optionHeight));
    }

    setSelectedOptionsByClick(option: KbqListOption<T>, shiftKey: boolean, ctrlKey: boolean): void {
        if (shiftKey && this.multiple) {
            this.selectActiveOptions();
        } else if (ctrlKey) {
            if (!this.canDeselectLast(option)) {
                return;
            }

            this.selectionModel.toggle(option);
        } else if (this.autoSelect) {
            this.selectionModel.clear();
            this.selectionModel.toggle(option);
        } else {
            this.selectionModel.toggle(option);
        }

        this.emitChangeEvent(option);
        this.reportValueChange();
    }

    setSelectedOptionsByKey(option: KbqListOption<T>, shiftKey: boolean, ctrlKey: boolean): void {
        if (shiftKey && this.multiple) {
            this.selectActiveOptions();
        } else if (ctrlKey) {
            if (!this.canDeselectLast(option)) {
                return;
            }
        } else if (this.autoSelect) {
            this.options.forEach((item) => item.setSelected(false));
            option.setSelected(true);
        }

        if (shiftKey || ctrlKey || this.autoSelect) {
            this.emitChangeEvent(option);
            this.reportValueChange();
        }
    }

    selectActiveOptions(): void {
        // Indexed against the navigable list, which is what the key manager reports positions in. The
        // "select all" row leads that list when rendered and is filtered back out below, so a range
        // extended across it selects the options it spans and leaves the row itself alone.
        const options = this.navigableOptions.toArray();
        let fromIndex = this.keyManager.previousActiveItemIndex;
        let toIndex = (this.keyManager.previousActiveItemIndex = this.keyManager.activeItemIndex);

        // `previousActiveItemIndex` stays -1 until the key manager has moved at least once, so a
        // shift + click before any keyboard navigation has no anchor to extend the range from.
        if (toIndex === fromIndex || !this.isValidIndex(fromIndex) || !this.isValidIndex(toIndex)) {
            return;
        }

        const anchor = options[fromIndex];

        // The row carries no selection of its own, so a range anchored on it has no state to apply.
        if (!anchor || this.isSelectAllRow(anchor)) {
            return;
        }

        const selectedOptionState = anchor.selected;

        if (fromIndex > toIndex) {
            [fromIndex, toIndex] = [toIndex, fromIndex];
        }

        options
            .slice(fromIndex, toIndex + 1)
            .filter((item) => !item.disabled && !this.isSelectAllRow(item))
            .forEach((renderedOption) => {
                if (!selectedOptionState && this.noUnselectLast && this.selectionModel.selected.length === 1) {
                    return;
                }

                renderedOption.setSelected(selectedOptionState);
            });
    }

    // Implemented as part of ControlValueAccessor.
    writeValue(values: T[] | T | null): void {
        untracked(() => {
            this.applyMultipleInput();
            this.hasWrittenValue = true;

            // A form control may push a bare value instead of an array; normalize it here so that
            // `_value` always matches its declared type and stays safe to iterate over.
            this._value = values == null ? null : Array.isArray(values) ? values : [values];

            if (this.contentReady) {
                this.setOptionsFromValues(this._value ?? []);
            }
        });
    }

    // Implemented as part of ControlValueAccessor.
    registerOnChange(fn: (value: T[]) => void): void {
        this.onChange = fn;
    }

    // Implemented as part of ControlValueAccessor.
    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    // Implemented as a part of ControlValueAccessor.
    setDisabledState(isDisabled: boolean): void {
        untracked(() => {
            this.applyDisabledInput();

            // `KbqListOption.disabled` reads the list through its getter, so disabling the list cascades
            // to every option without overwriting their own `disabled` inputs.
            this.disabledState.set(isDisabled);
        });
    }

    /** Values of the currently selected options. */
    getSelectedOptionValues(): T[] {
        return this.options.filter((option) => option.selected).map((option) => option.value);
    }

    // Toggles the selected state of the currently focused option.
    toggleFocusedOption(): void {
        untracked(() => {
            const focusedIndex = this.keyManager.activeItemIndex;

            if (focusedIndex != null && this.isValidIndex(focusedIndex)) {
                const focusedOption = this.navigableOptions.toArray()[focusedIndex];

                // The row holds no selection of its own, so `toggle()` would be a no-op on it. Space and
                // Enter have to reach the batch toggle instead, exactly as a click on the row does.
                if (focusedOption && this.isSelectAllRow(focusedOption)) {
                    this.toggleSelectAll();

                    return;
                }

                if (focusedOption && !focusedOption.disabled && this.canDeselectLast(focusedOption)) {
                    focusedOption.toggle();

                    // Emit a change event because the focused option changed its state through user interaction.
                    this.emitChangeEvent(focusedOption);
                    this.reportValueChange();
                }
            }
        });
    }

    /** Whether `listOption` is allowed to be deselected, given {@link noUnselectLast}. */
    canDeselectLast(listOption: KbqListOption<T>): boolean {
        return !(this.noUnselectLast && this.selectionModel.selected.length === 1 && listOption.selected);
    }

    /**
     * Rendered height of the element, or 0 when it is not laid out (SSR, jsdom, `display: none`).
     *
     * @docs-private
     */
    getHeight(): number {
        return kbqGetElementHeight(this.elementRef.nativeElement);
    }

    /**
     * Called when the control is blurred. Needed to properly implement `ControlValueAccessor`.
     *
     * @docs-private
     */
    onTouched: () => void = () => {};

    // Removes an option from the selection list and updates the active item.
    removeOptionFromList(option: KbqListOption<T>): void {
        untracked(() => {
            if (!option.hasFocus) {
                return;
            }

            const optionIndex = this.navigableOptions.toArray().indexOf(option);

            // Check whether the option is the last item
            if (optionIndex === this.navigableOptions.length - 1) {
                this.keyManager.setPreviousItemActive();
            } else {
                this.keyManager.setNextItemActive();
            }
        });
    }

    /** Handles keydown events on the list. */
    onKeyDown(event: KeyboardEvent): void {
        const keyCode = event.keyCode;
        const target = event.target as HTMLElement | null;
        const isListOrOption =
            !target || target === this.elementRef.nativeElement || target.classList.contains('kbq-list-option');

        if (
            ([SPACE, ENTER].includes(keyCode) && isListOrOption) ||
            [LEFT_ARROW, RIGHT_ARROW].includes(keyCode) ||
            isVerticalMovement(event)
        ) {
            event.preventDefault();
        }

        if (this.multiple && isSelectAll(event)) {
            this.selectAllHandler(event, this);

            return;
        } else if (isCopy(event)) {
            this.copyActiveOption(event);

            return;
        } else if ([SPACE, ENTER].includes(keyCode)) {
            if (isListOrOption) {
                this.toggleFocusedOption();
            }

            return;
        } else if (keyCode === TAB) {
            this.keyManager.tabOut.next();

            return;
        } else if (this.horizontal() ? keyCode === RIGHT_ARROW : keyCode === DOWN_ARROW) {
            this.keyManager.setNextItemActive();
        } else if (this.horizontal() ? keyCode === LEFT_ARROW : keyCode === UP_ARROW) {
            this.keyManager.setPreviousItemActive();
        } else if (keyCode === HOME) {
            this.keyManager.setFirstItemActive();
        } else if (keyCode === END) {
            this.keyManager.setLastItemActive();
        } else if (keyCode === PAGE_UP) {
            this.keyManager.setPreviousPageItemActive();
        } else if (keyCode === PAGE_DOWN) {
            this.keyManager.setNextPageItemActive();
        } else {
            // Everything the list does not navigate on itself goes to the key manager, which is what
            // drives type-ahead. Arrow keys never reach it — the branches above own them — so the
            // manager's own orientation config cannot double-handle them.
            this.keyManager.onKeydown(event);
        }

        // Navigating onto the "select all" row must not select it: it holds no selection of its own,
        // and in `autoSelect` mode the branch below would clear the list to select nothing.
        if (
            this.keyManager.activeItem &&
            this.isNavigationKey(event) &&
            !this.isSelectAllRow(this.keyManager.activeItem)
        ) {
            this.setSelectedOptionsByKey(
                this.keyManager.activeItem,
                hasModifierKey(event, 'shiftKey'),
                // ctrlKey is for Windows, metaKey is for MacOS
                hasModifierKey(event, 'ctrlKey', 'metaKey')
            );
        }
    }

    /** Whether the key just handled moved the active option, taking the list orientation into account. */
    private isNavigationKey(event: KeyboardEvent): boolean {
        if (this.horizontal() && [LEFT_ARROW, RIGHT_ARROW].includes(event.keyCode)) {
            return true;
        }

        return isVerticalMovement(event);
    }

    // Reports a value change to the ControlValueAccessor
    reportValueChange(): void {
        untracked(() => {
            if (this.contentReady) {
                const value = this.getSelectedOptionValues();

                this.onChange(value);
                this._value = value;
            }
        });
    }

    // Emits a change event if the selected state of an option changed.
    emitChangeEvent(option: KbqListOption<T>): void {
        this.selectionChange.emit(new KbqListSelectionChange<T>(this, option));
    }

    private initializeSelection(): void {
        // Several triggers land in the same turn — `options.changes`, the comparator effect, a form write.
        // They would all apply the identical value, so the first one queued does the work for all of them.
        if (this.pendingSelectionInit) {
            return;
        }

        this.pendingSelectionInit = true;

        // Defer setting the value in order to avoid the "Expression
        // has changed after it was checked" errors from Angular.
        void Promise.resolve().then(() => {
            this.pendingSelectionInit = false;

            // `options` is a content query: the comparator effect can reach this before it has settled.
            // Once a form control has written, an empty value applies as an empty selection instead of
            // being skipped, so that swapping the comparator also clears what the previous one matched.
            // Without a control the list has no model to speak for, and `[selected]` options stand.
            if (this.contentReady && (this._value || this.hasWrittenValue)) {
                this.setOptionsFromValues(this._value ?? []);
            }
        });
    }

    protected updateTabIndex(): void {
        // Counted over `options`, not the navigable list: the "select all" row only renders when there
        // is at least one option, so the two are empty together — and `navigableOptions` is rebuilt a
        // pass later, which would leave an emptied list holding a tab stop with nothing to focus.
        this.ownTabIndex.set(this.userTabIndex || (this.options.length === 0 ? -1 : 0));
    }

    private onCopyDefaultHandler(): void {
        this.clipboard?.copy(String(this.keyManager.activeItem!.value));
    }

    /**
     * Re-points the focus/blur streams at the current options every time the query list changes.
     * `switchMap` tears down the previous `merge` for us, so no manual subscription bookkeeping.
     */
    private listenToOptionsFocus(): void {
        // Re-subscribed on the navigable list rather than on `options`: the latter never fires when the
        // "select all" row alone appears or disappears, which would leave its focus unheard.
        this.navigableOptions.changes
            .pipe(
                startWith(null),
                switchMap(() => this.optionFocusChanges),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe((event) => {
                const index: number = this.navigableOptions.toArray().indexOf(event.option);

                if (this.isValidIndex(index)) {
                    this.keyManager.updateActiveItem(index);
                }
            });

        this.navigableOptions.changes
            .pipe(
                startWith(null),
                switchMap(() => this.optionBlurChanges),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => {
                if (!this.hasFocusedOption()) {
                    this.keyManager.setActiveItem(-1);
                }
            });
    }

    /** Checks whether any of the options is focused. */
    private hasFocusedOption(): boolean {
        // Asked of the navigable list so that focus resting on the "select all" row does not read as
        // "nothing is focused" and clear the key manager out from under it.
        return this.navigableOptions.some((option) => option.hasFocus);
    }

    // Returns the option with the specified value.
    private getOptionByValue(value: T): KbqListOption<T> | undefined {
        const compareWith = this.compareWith();

        // `null`/`undefined` are left to the comparator rather than rejected here: an option declared
        // without a `[value]` reports `undefined` back through the form control, and has to be able to
        // find itself again when that value is re-applied.
        return this.options.find((option) => runCompareWith(compareWith, option.value, value));
    }

    // Sets the selected options based on the specified values.
    private setOptionsFromValues(values: T[]): void {
        // Resolved up front and applied as a delta: `setSelected` early-returns on an unchanged state, so
        // re-applying the same value writes nothing to the `SelectionModel` and schedules no change
        // detection. Deselecting everything first would churn both on every call.
        const selection = new Set(values.map((value) => this.getOptionByValue(value)));

        this.options.forEach((option) => option.setSelected(selection.has(option)));
    }

    /**
     * Utility to ensure all indexes are valid.
     *
     * @param index The index to be checked.
     * @returns True if the index is valid for our list of options.
     */
    private isValidIndex(index: number): boolean {
        // Bounded by the navigable list, the index space the key manager reports in.
        return index >= 0 && index < this.navigableOptions.length;
    }

    // Returns the index of the specified list option.
    private getOptionIndex(option: KbqListOption<T>): number {
        return this.options.toArray().indexOf(option);
    }

    private setupDropListInitialProperties(): void {
        // Lets the `dropped` handler map a `CdkDropList` back to the list that owns it.
        this.dropList.data = this;
        // The drop position is shown by an insertion indicator instead of by opening a gap, so CDK must
        // not sort: the options stay put and the dragged one keeps its slot as a faded placeholder.
        // Both flags are re-read from the directive on every drag start, so assigning once is enough.
        this.dropList.sortingDisabled = true;
        // Without an anchor the placeholder follows the option into the connected list, leaving the
        // origin list with a hole instead of the faded row.
        this.dropList.hasAnchor = true;
        this.syncDraggableState();

        effect(() => {
            this.dropList.orientation = this.horizontal() ? 'horizontal' : 'vertical';
            // `CdkDropList` resolves its siblings on every drag start, so a late assignment is picked up.
            this.dropList.connectedTo = this.resolveConnectedDropLists();
        });

        // `enter()` is not gated on `sortingDisabled`, so the placeholder follows the option into
        // whichever list it is dragged over and pushes that list's options apart. Only the list the
        // drag started in may show it — there it is the faded row left behind. Toggled imperatively
        // because the placeholder is already in the DOM by the time this runs, and waiting for change
        // detection would let the shifted layout paint for a frame.
        this.dropList.entered.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(({ item }) => {
            item.getPlaceholderElement().classList.toggle(
                'kbq-list-option_foreign-placeholder',
                item.dropContainer.data !== this
            );
        });

        this.dropList.dropped
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(({ previousIndex, previousContainer, container, item, event }) => {
                const { option }: KbqListOptionDragData = item.data;
                const target: KbqListSelection = container.data;
                // Sorting is disabled, so CDK reports the untouched starting index. The gap the indicator
                // marked is the real target; without one the pointer was either outside every list we know
                // or over the place the option already occupies, and both resolve to a move that changes
                // nothing.
                const currentIndex = target.dropIndex ?? previousIndex;

                this.clearDropIndicators(option);

                this.dropped.emit({
                    option,
                    previousIndex,
                    currentIndex,
                    previousContainer: previousContainer.data,
                    container: target,
                    event
                });

                this.followMovedOption(option, target);
            });
    }

    /**
     * Says once, in dev mode, why `selectAll` produced no row: the master checkbox could only ever act on
     * the options the scroller happens to have rendered, so the row is dropped rather than left lying.
     */
    private warnOnUnsupportedSelectAllContainer(): void {
        if (!isDevMode() || !this.selectAllEnabled() || !this.virtualScroll()) {
            return;
        }

        // eslint-disable-next-line no-console
        console.warn(
            'KbqListSelection: `selectAll` is not supported inside `cdk-virtual-scroll-viewport`. The ' +
                'row is not rendered, because it could only act on the options currently rendered.'
        );
    }

    /**
     * `CdkDropList` numbers only the options it has rendered, so inside a virtual scroll the indices
     * `dropped` reports do not address the consumer's backing array and the move silently lands on the
     * wrong item. Warn instead of letting it pass unnoticed.
     */
    private warnOnUnsupportedDragContainer(): void {
        // Runs on every `draggable`/`disabled` change as well as on init, so it has to tolerate being
        // called before the content children exist and to stay quiet once it has had its say.
        if (this.hasWarnedOnDragContainer || !isDevMode() || !this.draggable || !this.platform.isBrowser) {
            return;
        }

        const insideVirtualScroll = !!this.virtualScroll();

        if (insideVirtualScroll) {
            // eslint-disable-next-line no-console
            console.warn(
                'KbqListSelection: `draggable` is not supported inside `cdk-virtual-scroll-viewport`. The ' +
                    'indices reported by `dropped` count only the rendered options.'
            );
        }

        this.hasWarnedOnDragContainer = insideVirtualScroll;
    }

    /** Keeps the underlying CDK directives in sync with the resolved `draggable` state. */
    private syncDraggableState(): void {
        this.dropList.disabled = !this.draggable;
        this.options?.forEach((option) => option.syncDraggableState());
        this.warnOnUnsupportedDragContainer();
        this.changeDetectorRef.markForCheck();
    }

    private normalizeConnectedTo(): readonly (KbqListSelection | string)[] {
        const connectedTo = this.connectedTo();

        return Array.isArray(connectedTo) ? connectedTo : [connectedTo as KbqListSelection | string];
    }

    private resolveConnectedLists(): KbqListSelection[] {
        return this.normalizeConnectedTo().filter((item): item is KbqListSelection => typeof item !== 'string');
    }

    private resolveConnectedDropLists(): (CdkDropList<KbqListSelection> | string)[] {
        return this.normalizeConnectedTo().map((item) => (typeof item === 'string' ? item : item.dropList));
    }

    /**
     * Tracks the dragged option and paints the insertion indicator in whichever list the pointer is
     * over. Lists connected by `id` alone cannot be resolved to an instance, so they never light up.
     *
     * @docs-private
     */
    onOptionDragMoved(option: KbqListOption, pointer: { x: number; y: number }): void {
        const lists: KbqListSelection[] = [this, ...this.resolveConnectedLists()];
        const hovered = lists.find((list) => list.draggable && containsPoint(list.elementRef.nativeElement, pointer));

        for (const list of lists) {
            if (list !== hovered) {
                list.clearDropIndicator();
            }
        }

        hovered?.showDropIndicator(option, pointer);

        // Toggled on the element rather than through a signal: `moved` arrives outside the Angular zone,
        // and the cursor may not lag a frame behind the pointer.
        option.getHostElement().classList.toggle(DROP_FORBIDDEN_CLASS, !hovered);
    }

    /**
     * Drops the indicator in every list that could be showing one for this drag.
     *
     * @docs-private
     */
    clearDropIndicators(option: KbqListOption): void {
        const lists: KbqListSelection[] = [this, ...this.resolveConnectedLists(), option.listSelection];

        for (const list of lists) {
            list.clearDropIndicator();
        }

        option.getHostElement().classList.remove(DROP_FORBIDDEN_CLASS);
    }

    private clearDropIndicator(): void {
        this.dropIndex = null;
        this.dropIndicatorOffset.set(null);
    }

    /**
     * Resolves the gap the pointer sits in and positions the indicator on it. Geometry is read on every
     * move rather than cached at drag start: nothing in the list reflows while dragging, but CDK
     * auto-scrolls near the edges, which would silently invalidate a cache.
     */
    private showDropIndicator(dragged: KbqListOption, pointer: { x: number; y: number }): void {
        const horizontal = this.horizontal();
        // The dragged option is left out on purpose: CDK pulls its host element out of the flow, and
        // excluding it makes the resulting gap index directly usable as `currentIndex` — that is exactly
        // the index space `moveItemInArray` and `transferArrayItem` expect.
        const rects = this.options
            .filter((option) => option !== dragged)
            .map((option) => option.getHostElement().getBoundingClientRect());

        const startOf = (rect: DOMRect) => (horizontal ? rect.left : rect.top);
        const endOf = (rect: DOMRect) => (horizontal ? rect.right : rect.bottom);
        const midpointOf = (rect: DOMRect) => (startOf(rect) + endOf(rect)) / 2;

        const position = horizontal ? pointer.x : pointer.y;
        const index = rects.filter((rect) => position >= midpointOf(rect)).length;

        // The dragged option is not among `rects`, so the gaps above and below it collapse into the one
        // carrying its own index — the place it already occupies. Marking it would promise a move that
        // changes nothing, so the indicator stays hidden and the drop falls back to `previousIndex`.
        if (index === this.getOptionIndex(dragged)) {
            this.clearDropIndicator();

            return;
        }

        const container = this.elementRef.nativeElement.getBoundingClientRect();
        const scrolled = horizontal
            ? this.elementRef.nativeElement.scrollLeft
            : this.elementRef.nativeElement.scrollTop;

        // The gap sits before the first option, or right after the one that precedes it. An empty list
        // has no options to measure, so the indicator goes to the top of its content box.
        const previous = rects[index - 1];
        const boundary = previous ? endOf(previous) : startOf(rects[0] ?? container);

        this.dropIndex = index;
        this.dropIndicatorOffset.set(boundary - startOf(container) + scrolled);
    }

    /**
     * Points the key manager at the option's new place, but only once the consumer has actually applied
     * the move — the list never reorders its own content, so nothing happens if `dropped` is left
     * unhandled. `setActiveItem` also re-anchors `previousActiveItemIndex`, which `options.changes`
     * leaves behind on the slot the option came from and shift-range selection would extend from.
     */
    private followMovedOption(option: KbqListOption, container: KbqListSelection): void {
        const { value } = option;

        // Tracked on the list the move is awaited on, so that a move into a connected list does not
        // cancel one still pending here. A move that is never applied leaves its subscription pending,
        // so drop the previous one first.
        container.pendingMoveSubscription?.unsubscribe();

        container.pendingMoveSubscription = container.options.changes
            .pipe(take(1), takeUntilDestroyed(container.destroyRef))
            .subscribe(() => {
                // Resolved against the navigable list: `setActiveItem` takes an index in the key
                // manager's own space, which the "select all" row leads when the target list renders one.
                const options = container.navigableOptions.toArray();
                // Reordering within a list keeps the instance; moving between lists recreates it.
                const index = options.includes(option)
                    ? options.indexOf(option)
                    : options.findIndex(
                          (item) =>
                              !container.isSelectAllRow(item) &&
                              runCompareWith(container.compareWith(), item.value, value)
                      );

                if (index !== -1) {
                    container.keyManager.setActiveItem(index);
                }
            });
    }

    // View to model callback that should be called whenever the selected options change.
    private onChange: (value: T[]) => void = () => {};

    private defaultSelectAllHandler(event: KeyboardEvent, list: KbqListSelection<T>): void {
        event.preventDefault();

        // Funnelled through the same method the master checkbox uses, so the shortcut and the row can
        // never disagree about what "select all" acted on.
        list.toggleSelectAll();
    }

    private copyActiveOption(event: KeyboardEvent): void {
        if (!this.keyManager.activeItem) return;

        const option = this.keyManager.activeItem;

        // The row carries no value; copying it would put the string "undefined" on the clipboard.
        if (this.isSelectAllRow(option)) return;

        option.preventBlur = true;

        if (this.onCopy.observed) {
            this.onCopy.emit(new KbqListCopyEvent(this, option, event));
        } else {
            this.onCopyDefaultHandler();

            event.preventDefault();
        }

        option.preventBlur = false;
    }
}

/**
 * Marker directive for the secondary line of a `kbq-list-option`.
 *
 * Purely a styling hook: it adds the `kbq-list-option-caption` class the list theme keys its
 * muted caption typography and per-state colors off.
 */
@Directive({
    selector: '[kbq-list-option-caption]',
    host: {
        class: 'kbq-list-option-caption'
    }
})
export class KbqListOptionCaption {}

/**
 * Component for list-options of selection-list. Each list-option can automatically
 * generate a checkbox and can put current item into the selectionModel of selection-list
 * if the current item is selected.
 */
@Component({
    selector: 'kbq-list-option',
    imports: [
        CdkDragPreview,
        KbqPseudoCheckbox,
        KbqActionContainer
    ],
    templateUrl: './list-option.html',
    providers: [
        { provide: KBQ_OPTION_ACTION_PARENT, useExisting: KbqListOption },
        { provide: KBQ_OPTION_TITLE, useValue: true },
        { provide: KBQ_TITLE_TEXT_REF, useExisting: KbqListOption }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        // A signal is read by one of these bindings, or by two with nothing read in between (`selectAllRow`, by the two
        // ARIA states). Host bindings run in the reactive consumer of the declaring view, shared by every option in it,
        // and a signal that consumer reads again after others is found by a scan of all it has read so far: a repeated
        // read costs O(N²) per check across N options.
        class: 'kbq-list-option',
        role: 'option',
        '[class.kbq-selected]': 'selected',
        '[class.kbq-list-option_multiple]': 'listSelection.multiple',
        '[class.kbq-list-option_draggable]': 'draggable',
        '[class.kbq-list-option_grab-cursor]': 'showsGrabCursor',
        '[class.kbq-disabled]': 'disabled',
        '[class.kbq-focused]': 'hasFocus',
        '[class.kbq-action-button-focused]': 'actionButton()?.active',
        '[attr.aria-selected]': 'ariaSelected',
        '[attr.aria-checked]': 'ariaChecked',
        '[attr.aria-disabled]': 'ariaDisabled()',
        '[attr.tabindex]': 'tabIndex',
        '(focusin)': 'focus()',
        '(blur)': 'blur()',
        '(click)': 'handleClick($event)',
        '(keydown)': 'onKeydown($event)'
    },
    hostDirectives: [CdkDrag],
    exportAs: 'kbqListOption',
    preserveWhitespaces: false
})
export class KbqListOption<T = any> implements OnDestroy, OnInit, IFocusableOption, KbqTitleTextRef {
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private changeDetector = inject(ChangeDetectorRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly drag = inject<CdkDrag<KbqListOptionDragData>>(CdkDrag, { host: true });
    private readonly destroyRef = inject(DestroyRef);
    listSelection: KbqListSelection<T> = inject(KbqListSelection);
    readonly group = inject(KbqOptgroup, { optional: true });

    // Whether the label should appear before or after the checkbox. Defaults to 'after'
    readonly checkboxPosition = input<'before' | 'after'>(undefined!);

    /**
     * Whether this option is the list's "select all" row rather than one the consumer projected.
     *
     * Such a row has no `value` and no place in the `SelectionModel`, so everything that would resolve
     * it against the list's selection is skipped; its checkbox state and its selected look are driven
     * from the outside instead. It also stays out of the drag-and-drop registry — see the constructor.
     *
     * @docs-private
     */
    readonly selectAllRow = input(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly valueInput = input<T>(undefined!, { alias: 'value' });

    /** @docs-private */
    readonly disabledInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly draggableInput = input<boolean, boolean | string | null | undefined>(true, {
        alias: 'draggable',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly showCheckboxInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'showCheckbox',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly selectedInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'selected',
        transform: booleanAttribute
    });

    readonly actionButton = contentChild(KbqOptionActionComponent);
    private readonly tooltipTriggerQuery = contentChild(KbqTooltipTrigger);

    // Getters rather than the signal queries themselves: `KbqOptionActionComponent` reads the triggers as
    // directive instances through KBQ_OPTION_ACTION_PARENT — see #DS-5079.

    private readonly dropdownTriggerQuery = contentChild(KbqDropdownTrigger);
    readonly pseudoCheckbox = contentChild(KbqPseudoCheckbox);

    /**
     * Drag handles the consumer has projected into the option. Nothing else reads them — `CdkDrag`
     * collects its own through DI — they only tell the option whether the whole row starts a drag.
     */
    private readonly dragHandles = contentChildren(CDK_DRAG_HANDLE, { descendants: true });
    readonly text = viewChild.required<ElementRef>('text');
    private readonly titleText = viewChild<ElementRef<HTMLElement>>('kbqTitleText');

    // A signal, as on `KbqTreeOption`: focus can arrive while a view is being checked, which a `markForCheck` misses.
    private readonly focused = signal(false);

    // A signal per option for the host bindings, since the list's and the group's are the same for all its options.
    private readonly disabledState = computed(
        () => this.listSelection.disabled || !!this.group?.disabled() || this.disabledInput()
    );
    private readonly resolvedDraggable = computed(
        // The "select all" row is a command, not one of the items being ordered.
        () => !this.selectAllRow() && this.draggableInput() && this.listSelection.draggable && !this.disabled
    );
    private _selected = false;
    private readonly tabIndexState = computed(() => (this.disabled ? null : -1));
    private readonly grabCursorState = computed(() => this.draggable && this.listSelection.dragCursor() === 'grab');

    preventBlur: boolean = false;
    readonly onFocus = new Subject<KbqOptionEvent<T>>();
    readonly onBlur = new Subject<KbqOptionEvent<T>>();

    /**
     * Value of `aria-disabled`: the disabled state, but a signal of its own, since `kbq-disabled` reads that one.
     *
     * @docs-private
     */
    protected readonly ariaDisabled = computed(() => this.disabled || null);

    get hasFocus(): boolean {
        return this.focused();
    }

    set hasFocus(value: boolean) {
        this.focused.set(value);
    }

    /** Tooltip trigger projected into the option. */
    get tooltipTrigger(): KbqTooltipTrigger | undefined {
        // A getter rather than the signal query itself, as `dropdownTrigger` is: `KbqOptionActionComponent` reads the
        // triggers as directive instances through KBQ_OPTION_ACTION_PARENT — see #DS-5079.
        return this.tooltipTriggerQuery();
    }

    /** Dropdown trigger projected into the option. */
    get dropdownTrigger(): KbqDropdownTrigger | undefined {
        return this.dropdownTriggerQuery();
    }

    /**
     * Not a duplicate of {@link text}: this is the `KbqTitleTextRef` property that `title.directive.ts`
     * reads through `KBQ_TITLE_TEXT_REF`, a plain `ElementRef` rather than a signal.
     */
    get textElement(): ElementRef<HTMLElement> | undefined {
        return this.titleText();
    }

    /** Value of the option, reported through the list's `ControlValueAccessor`. */
    get value(): T {
        return this.valueInput();
    }

    /** Whether the option is disabled, through its own input, its group or the list. */
    get disabled(): boolean {
        return this.disabledState();
    }

    /**
     * Whether the option can be reordered by dragging. Set it to `false` to pin a single option while
     * the rest of the list stays draggable. Unrelated to `disabled`: the option keeps taking focus and
     * selection. Reads the resolved state, which the option can only narrow — the list gates its whole drop
     * list, so an option cannot opt back in on its own.
     */
    get draggable(): boolean {
        return this.resolvedDraggable();
    }

    /** Whether the option renders a pseudo-checkbox. Falls back to the list's own mode until bound. */
    get showCheckbox(): boolean {
        return this.showCheckboxInput() ?? this.listSelection.showCheckbox;
    }

    /**
     * Whether the option is selected. The state lives in the list's `SelectionModel`, not on the option,
     * so it can also be set from code.
     */
    get selected(): boolean {
        return this.listSelection.selectionModel?.isSelected(this) || false;
    }

    set selected(value: boolean) {
        this.setSelected(value);
    }

    get tabIndex(): number | null {
        return this.tabIndexState();
    }

    /** `aria-selected` of the row. The "select all" row reports `aria-checked` instead. */
    protected get ariaSelected(): boolean | null {
        return this.selectAllRow() ? null : this.selected;
    }

    /**
     * Tri-state of the "select all" row, `mixed` included. `null` for an ordinary option, which
     * reports `aria-selected` instead.
     */
    protected get ariaChecked(): string | null {
        if (!this.selectAllRow()) {
            return null;
        }

        const state = this.listSelection.selectAllState;

        return state === 'indeterminate' ? 'mixed' : `${state === 'checked'}`;
    }

    protected get externalPseudoCheckbox(): boolean {
        return !!this.pseudoCheckbox();
    }

    /**
     * Whether the row itself advertises the grab. Gated on `draggable` so that a pinned option inside a
     * `dragCursor="grab"` list does not promise a pick-up it would refuse. The handle case is left to
     * CSS, which already hands the grab over to a projected `cdkDragHandle`.
     */
    protected get showsGrabCursor(): boolean {
        return this.grabCursorState();
    }

    constructor() {
        effect(() => {
            this.resolvedDraggable();

            untracked(() => this.syncDraggableState());
        });

        // An equal-but-new object — an immutable refetch, a `@for` tracked by id — must not drop the
        // selection, so the incoming value is put to the model rather than to the value it replaces.
        // That keeps the comparator in its documented `(optionValue, modelValue)` order, which an
        // asymmetric comparator (options carry objects, the model carries ids) depends on.
        //
        // The reference check ahead of it is not just a fast path: it is what keeps an unchanged value
        // from being dropped when the comparator throws, since a swallowed throw also reads as "no match".
        let previousValue: T | undefined;
        let valueBound = false;

        effect(() => {
            const value = this.valueInput();

            untracked(() => {
                const modelValues = this.listSelection._value;

                if (
                    valueBound &&
                    this.selected &&
                    value !== previousValue &&
                    modelValues != null &&
                    !modelValues.some((modelValue) =>
                        runCompareWith(this.listSelection.compareWith(), value, modelValue)
                    )
                ) {
                    this.setSelected(false);
                }

                valueBound = true;
                previousValue = value;
            });
        });

        // A disabled option leaves the set "select all" acts on, which changes the row's checkbox.
        let wasDisabled: boolean | undefined;

        effect(() => {
            const disabled = this.disabledInput();

            if (wasDisabled !== undefined && disabled !== wasDisabled) {
                untracked(() => this.listSelection.refreshSelectAllState());
            }

            wasDisabled = disabled;
        });

        effect(() => {
            const selected = this.selectedInput();

            if (selected !== undefined) untracked(() => this.setSelected(selected));
        });

        // The only class that lands on the preview in both modes: the text one is a plate of our own,
        // the full one a clone of the option. Styling keys "a drag is in progress" off it.
        this.drag.previewClass = DRAG_PREVIEW_CLASS;
        kbqBindDragInteraction(this.drag);

        // Without a projected handle the whole row starts the drag, so a touch has to lose to a scroll
        // gesture first. A handle is unambiguous and may start immediately. `CdkDrag` re-reads the delay
        // on every `beforeStarted`, so assigning it whenever the query settles is enough.
        effect(() => {
            this.drag.dragStartDelay = this.dragHandles().length ? 0 : { touch: 300, mouse: 0 };
        });

        // Assigned lazily: referencing `this` while the host directive is still being constructed
        // would capture a half-initialized option.
        // Nothing is cleared on `ended`: it fires *before* `dropped`, so tearing the indicator down
        // there would take the resolved target index with it and turn every drop into a no-op.
        this.drag.started.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(({ event }) => {
            this.drag.data = { option: this };
            this.listSelection.clearDropIndicators(this);

            // CDK only checks connected lists on the next move. Until then a drop stays in the source.
            const point = 'clientX' in event ? event : event.touches[0];

            if (!point) return;

            const pointer = { x: point.clientX, y: point.clientY };

            if (containsPoint(this.drag.dropContainer.element.nativeElement, pointer)) {
                this.listSelection.onOptionDragMoved(this, pointer);
            } else {
                this.getHostElement().classList.add(DROP_FORBIDDEN_CLASS);
            }
        });

        // Sorting is disabled, so CDK gives no running feedback about where the option would land —
        // the owning list derives it from the pointer and paints the insertion indicator itself.
        this.drag.moved.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(({ pointerPosition }) => {
            this.listSelection.onOptionDragMoved(this, pointerPosition);
        });
    }

    ngOnInit(): void {
        if (this.selectAllRow()) {
            // `CdkDrag` registers itself with the enclosing drop list from its own constructor, and the
            // row is rendered inside `kbq-list-selection`, so it lands in the registry like any option.
            // Left there it would take drag item #0 and shift the `previousIndex` every `dropped` event
            // reports, while `currentIndex` — derived from `options`, which the row is not part of —
            // would stay put. `disabled` alone does not unregister it. Deferred to here rather than done
            // in the constructor because a signal input is not set yet at construction time.
            this.drag.dropContainer?.removeItem(this.drag);

            // Unregistering it is not enough: `removeItem` leaves `DragRef` pointing at the drop container,
            // so a pointer-down would still start a drag reporting index -1 — the `draggable` effect, which
            // reads `selectAllRow`, keeps its `CdkDrag` disabled.
            return;
        }

        // Resolving the model value is the list's job, not the option's. An option that matched itself
        // here answered a different question than `getOptionByValue` does — every match self-selected,
        // while the list picks the first — so a comparator that matches more than one option produced a
        // different selection depending on which path ran. The list re-resolves on `options.changes`.
        const wasSelected = this._selected;

        // List options that are selected at initialization can't be reported properly to the form
        // control. This is because it takes some time until the selection-list knows about all
        // available options. Also it can happen that the ControlValueAccessor has an initial value
        // that should be used instead. Deferring the value change report to the next tick ensures
        // that the form control value is not being overwritten.
        void Promise.resolve().then(() => {
            if (this._selected || wasSelected) {
                this.setSelected(true);
            }
        });
    }

    ngOnDestroy(): void {
        // The row owns no selection, so there is nothing to release — but it does hold a place in the
        // navigable list, and a focused row that disappears still has to hand the key manager on.
        if (this.selectAllRow()) {
            this.listSelection.removeOptionFromList(this);

            return;
        }

        if (this.selected) {
            // We have to delay this until the next tick in order
            // to avoid changed after checked errors.
            void Promise.resolve().then(() => this.setSelected(false));
        }

        this.listSelection.removeOptionFromList(this);
    }

    /**
     * Keeps the underlying `CdkDrag` in sync with the resolved `draggable` state.
     *
     * @docs-private
     */
    syncDraggableState(): void {
        this.drag.disabled = !this.draggable;
        this.changeDetector.markForCheck();
    }

    /** Toggles the selected state of this option. */
    toggle(): void {
        // Untracked, as in `setSelected()` and `focus()`: called from a consumer's `effect()`, the state read on the
        // way — the list's options, mode and inputs — would make the effect run again whenever it changes.
        untracked(() => this.setSelected(!this.selected));
    }

    getLabel(): string {
        // The "select all" row is kept out of type-ahead: its localized label would otherwise shadow
        // an option starting with the same letter.
        if (this.selectAllRow()) {
            return '';
        }

        const text = this.text();

        return text ? (text.nativeElement.textContent ?? '') : '';
    }

    /**
     * Splits the option's text into the two lines the `text` drag preview shows. The caption is
     * projected into the same container as the label, so the label is whatever that container holds
     * apart from the caption — subtracting one string from the other would be guesswork.
     *
     * Taken off a clone rather than by walking the container's children, the way `KbqDropdownItem`
     * drops icons out of its own label: `textContent` on an element skips the comment nodes Angular
     * leaves behind for its anchors, while reading one of those nodes directly would hand back the
     * anchor's name.
     *
     * Trimmed because `htmlWhitespaceSensitivity: 'ignore'` lets the indentation of the consumer's
     * template into the projected text.
     *
     * @docs-private
     */
    getDragPreviewText(): { label: string; caption: string } {
        const clone = (this.text().nativeElement as HTMLElement).cloneNode(true) as HTMLElement;
        const caption = clone.querySelector('.kbq-list-option-caption');

        caption?.remove();

        return { label: (clone.textContent ?? '').trim(), caption: (caption?.textContent ?? '').trim() };
    }

    /** Sets the selected state on the list's `SelectionModel`; the `selected` property and input go through it. */
    setSelected(selected: boolean): void {
        untracked(() => {
            const { selectionModel } = this.listSelection;

            // The row has no place in the selection model — its look is driven by `selectAllState`.
            if (!selectionModel || this.selectAllRow()) {
                return;
            }

            // The model is consulted alongside the mirror so that an option the model dropped behind the
            // mirror's back — single-selection mode does that whenever another option is selected — can still
            // be re-applied instead of being early-returned away.
            if (this._selected === selected && selectionModel.isSelected(this) === selected) {
                return;
            }

            this._selected = selected;

            if (selected) {
                this.listSelection.selectionModel.select(this);
            } else {
                this.listSelection.selectionModel.deselect(this);
            }

            this.changeDetector.markForCheck();
        });
    }

    /**
     * Rendered height of the element, or 0 when it is not laid out (SSR, jsdom, `display: none`).
     *
     * @docs-private
     */
    getHeight(): number {
        return kbqGetElementHeight(this.elementRef.nativeElement);
    }

    /** Handles click events on the list option. */
    protected handleClick($event: MouseEvent): void {
        // The row's own `(click)` in the list's template runs the batch toggle; this handler would
        // otherwise put the row itself through the ordinary selection path on the same click.
        if (this.disabled || this.selectAllRow()) {
            return;
        }

        this.listSelection.setSelectedOptionsByClick(
            this,
            hasModifierKey($event, 'shiftKey'),
            // ctrlKey is for Windows, metaKey is for MacOS
            hasModifierKey($event, 'ctrlKey', 'metaKey')
        );
    }

    /** Handles keydown events on the list option. */
    protected onKeydown($event: KeyboardEvent): void {
        kbqFocusOptionActionOnTab($event, this.actionButton());
    }

    /** Moves DOM focus to this option, unless it is disabled or already focused. */
    focus(): void {
        untracked(() => {
            // `hasFocus` alone lags behind the DOM until the deferred blur runs: a key pressed in that window would
            // find the option "focused" and leave the focus where it was. Focus on an element nested in the option
            // is the option's own, or the `focusin` it bubbles would pull it back onto the host.
            const focused =
                this.hasFocus && this.elementRef.nativeElement.contains(_getFocusedElementPierceShadowDom());

            if (this.disabled || focused || this.actionButton()?.hasFocus) {
                return;
            }

            this.elementRef.nativeElement.focus();

            this.onFocus.next({ option: this });

            void Promise.resolve().then(() => (this.hasFocus = true));
        });
    }

    /** Marks this option as blurred after the next render, unless {@link preventBlur} is set. */
    blur(): void {
        if (this.preventBlur) {
            return;
        }

        // Deferred until the focus has settled: the option it moves to marks itself focused on a microtask, and a
        // blur reported before that would read as no option being focused and clear the list's active item.
        afterNextRender(
            () => {
                // Focus can be back by the time this runs (a blur and a focus in the same task): then nothing was lost.
                if (_getFocusedElementPierceShadowDom() === this.elementRef.nativeElement) return;

                this.hasFocus = false;

                if (this.actionButton()?.hasFocus) {
                    return;
                }

                this.onBlur.next({ option: this });
            },
            // The environment injector, not the option's: an option removed while focused is blurred as its view is
            // destroyed, and the list still has to hear about it to move focus.
            { injector: this.environmentInjector }
        );
    }

    /** The option's host DOM element. */
    getHostElement(): HTMLElement {
        return this.elementRef.nativeElement;
    }
}
