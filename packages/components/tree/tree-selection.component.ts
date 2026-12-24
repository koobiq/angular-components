import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import { Clipboard } from '@angular/cdk/clipboard';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { SelectionModel } from '@angular/cdk/collections';
import {
    A,
    DOWN_ARROW,
    END,
    ENTER,
    hasModifierKey,
    HOME,
    LEFT_ARROW,
    NINE,
    PAGE_DOWN,
    PAGE_UP,
    RIGHT_ARROW,
    SPACE,
    TAB,
    UP_ARROW,
    Z,
    ZERO
} from '@angular/cdk/keycodes';
import { Platform } from '@angular/cdk/platform';
import { DOCUMENT } from '@angular/common';
import {
    type AfterContentInit,
    afterNextRender,
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    contentChildren,
    effect,
    ElementRef,
    EventEmitter,
    forwardRef,
    inject,
    Injector,
    input,
    type IterableDiffer,
    linkedSignal,
    type OnDestroy,
    output,
    type Provider,
    QueryList,
    signal,
    untracked,
    viewChild,
    type ViewContainerRef,
    ViewEncapsulation
} from '@angular/core';
import { outputFromObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { debounceTime, delay, filter, map, merge, type Observable, Subject, type Subscription } from 'rxjs';
// eslint-disable-next-line rxjs-x/no-internal -- the published tree module provides the scheduler under this token
import { AsyncScheduler } from 'rxjs/internal/scheduler/AsyncScheduler';
import {
    FocusKeyManager,
    getKbqSelectNonArrayValueError,
    getSelectAllState,
    isCopy,
    isSelectAll,
    isVerticalMovement,
    KBQ_SELECT_LOCALE_CONFIGURATION,
    kbqGetElementHeight,
    kbqLeaveTabOrderOnTabOut,
    KbqLocaleOverridesDirective,
    type KbqMultipleInput,
    kbqOptionalNumberAttribute,
    KbqPseudoCheckbox,
    type KbqPseudoCheckboxState,
    kbqQueryListFrom,
    type KbqSelectAllAdapter,
    kbqSelectAllHandlerTransform,
    KbqStateSaving,
    KbqTestId,
    MultipleMode,
    resolveMultipleMode,
    toggleSelectAll
} from '@koobiq/components/core';
import { KBQ_FORM_FIELD } from '@koobiq/components/form-field';
import type { FlatTreeControl } from './control/flat-tree-control';
import { KbqTreeNodeOutlet } from './outlet';
import { KbqTreeNodePadding } from './padding.directive';
import { KbqTreeBase } from './tree-base';
import { getKbqTreeSelectionOwnedMultipleError } from './tree-errors';
import { KBQ_TREE_OPTION_PARENT_COMPONENT, KbqTreeOption, type KbqTreeOptionEvent } from './tree-option.component';
import {
    findAncestorIndex,
    findFirstChildIndex,
    findNextEnabledIndex,
    findNodeIndex,
    findTypeAheadIndex
} from './virtual-scroll';

export const KBQ_SELECTION_TREE_VALUE_ACCESSOR: Provider = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => KbqTreeSelection),
    multi: true
};

/** How long the key manager collects keystrokes before matching them against the option labels. */
const typeAheadDebounce = 200;

/** Matches the key manager's letter input, excluding application shortcuts and pure modifiers. */
const isTypeAheadInput = (event: KeyboardEvent): boolean => {
    if (hasModifierKey(event)) return false;

    return (
        event.key?.length === 1 ||
        (event.keyCode >= A && event.keyCode <= Z) ||
        (event.keyCode >= ZERO && event.keyCode <= NINE)
    );
};

/**
 * Direction accepted by `KbqTreeSelection.navigateVirtual`.
 *
 * @docs-private
 */
export type KbqTreeVirtualNavigationDirection = 'first' | 'last' | 'next' | 'previous' | 'pageUp' | 'pageDown';

/**
 * Options accepted by `KbqTreeSelection.navigateVirtual`.
 *
 * @docs-private
 */
export interface KbqTreeVirtualNavigationOptions {
    moveDomFocus?: boolean;
    origin?: FocusOrigin;
    selectOnMove?: { shiftKey: boolean; ctrlKey: boolean };
}

interface PendingVirtualFocus<T> {
    readonly node: T | null;
    readonly isSelectAll: boolean;
    readonly origin: FocusOrigin;
    readonly moveDomFocus: boolean;
    readonly selectOnMove?: { shiftKey: boolean; ctrlKey: boolean };
    readonly activations: KeyboardEvent[];
}

export class KbqTreeSelectAllEvent<T, N = any, K = N> {
    constructor(
        public source: KbqTreeSelection<N, K>,
        public options: T[]
    ) {}
}

/**
 * Event class that occurs when copying an item from the KbqTreeSelection.
 * Used to pass data about the copied item and copy context.
 *
 * @param source - instance of KbqTreeSelection
 * @param option - instance of KbqTreeOption
 * @param event - original keyboard event (optional) that triggered the copy
 */
export class KbqTreeCopyEvent<T, N = any, K = N> {
    constructor(
        public source: KbqTreeSelection<N, K>,
        public option: T,
        public event?: KeyboardEvent
    ) {}
}

export class KbqTreeNavigationChange<T, N = any, K = N> {
    constructor(
        public source: KbqTreeSelection<N, K>,
        public option: T
    ) {}
}

export class KbqTreeSelectionChange<T, N = any, K = N> {
    constructor(
        public source: KbqTreeSelection<N, K>,
        public option: T,
        public options?: T[]
    ) {}
}

@Component({
    selector: 'kbq-tree-selection',
    imports: [
        KbqTreeNodeOutlet,
        KbqTreeOption,
        KbqTreeNodePadding,
        KbqPseudoCheckbox,
        KbqTestId
    ],
    // `kbqTreeNodePadding` on the "select all" row falls back to level 0 when the option has no `data`,
    // which is exactly where the row belongs: aligned with the root nodes below it.
    template: `
        @if (showSelectAll && isSelectAllRendered) {
            <!-- Every read of selectAllState re-filters the rendered nodes against the data set, so the
                 two bindings below share one through @let. The row's own aria-checked host binding walks
                 it a second time: Ivy evaluates that binding after this template, and the option reads
                 the state through KBQ_TREE_OPTION_PARENT_COMPONENT rather than from here. -->
            @let selectAllCheckboxState = selectAllState;

            <!-- role and aria-checked come from the option's own host bindings: a host binding runs
                 after the parent template's, so an override here would be the one that loses. -->
            <kbq-tree-option
                class="kbq-tree-option_select-all"
                kbqTreeNodePadding
                kbqTestId="tree-selection-select-all-row"
                [selectAllRow]="true"
                [selectable]="false"
                [class.kbq-selected]="selectAllCheckboxState === 'checked'"
                (click)="toggleSelectAll()"
            >
                <kbq-pseudo-checkbox [state]="selectAllCheckboxState" />
                {{ selectAllText }}
            </kbq-tree-option>
        }
        <ng-container kbqTreeNodeOutlet />
    `,
    styleUrls: ['./tree-selection.scss', './tree-tokens.scss'],
    providers: [
        KBQ_SELECTION_TREE_VALUE_ACCESSOR,
        { provide: KBQ_TREE_OPTION_PARENT_COMPONENT, useExisting: KbqTreeSelection },
        { provide: KbqTreeBase, useExisting: KbqTreeSelection }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-tree-selection',
        role: 'tree',
        '[attr.tabindex]': 'tabIndex',
        '[attr.disabled]': 'disabled || null',
        '[attr.aria-disabled]': 'disabled || null',
        '[attr.aria-multiselectable]': 'multiple || null',
        '[attr.aria-label]': 'resolvedAriaLabel',
        '[attr.aria-labelledby]': 'resolvedAriaLabelledby',
        // The active option takes real DOM focus (`KbqTreeOption.focus`) and is advertised here on top
        // of that, so an AT that follows either model reports the same row.
        '[attr.aria-activedescendant]': 'keyManager?.activeItem?.id',
        '(focus)': 'focus($event)',
        '(keydown)': 'onKeyDown($event)',
        '(window:resize)': 'updateScrollSize()'
    },
    // `useStateSaving` and `stateSavingKey` are the directive's inputs, surfaced on the tree.
    hostDirectives: [
        { directive: KbqStateSaving, inputs: ['useStateSaving', 'stateSavingKey'] },
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqTreeSelection'
})
export class KbqTreeSelection<T = any, K = T>
    extends KbqTreeBase<T, FlatTreeControl<T, K>>
    implements ControlValueAccessor, AfterContentInit, AfterViewInit, OnDestroy
{
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly document = inject(DOCUMENT);
    private scheduler = inject(AsyncScheduler);
    private clipboard = inject(Clipboard, { optional: true });
    private readonly platform = inject(Platform);
    private readonly injector = inject(Injector);
    protected readonly focusMonitor = inject(FocusMonitor);

    /**
     * Whether this tree-selection is rendered inside a select panel (enables option
     * hover-to-focus). Defaults to detecting a wrapping `KbqFormField`, and is forced to `true`
     * by the host `KbqTreeSelect` so hover works even when the tree-select has no form-field
     * wrapper (e.g. the filter-bar pipes render the tree-select bare).
     */
    inSelect = !!inject(KBQ_FORM_FIELD, { optional: true, host: true });
    renderedOptions = new QueryList<KbqTreeOption<T>>();
    keyManager: FocusKeyManager<KbqTreeOption<T>> = new FocusKeyManager<KbqTreeOption<T>>(this.renderedOptions)
        .withVerticalOrientation(true)
        .withHorizontalOrientation(null);

    /**
     * Accessible name of the tree. Set it whenever the tree has no visible label of its own; a tree
     * embedded in a `kbq-tree-select` is labelled by the select instead.
     */
    readonly ariaLabel = input<string>(undefined!, { alias: 'aria-label' });

    /** Id of the element that labels the tree, for when the label is rendered next to it. */
    readonly ariaLabelledby = input<string>(undefined!, { alias: 'aria-labelledby' });

    /** @docs-private */
    readonly autoSelectInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'autoSelect',
        transform: booleanAttribute
    });

    readonly navigationChange = output<KbqTreeNavigationChange<KbqTreeOption<T>, T, K>>();

    /**
     * Emits when the selection changes. A stream rather than an `output()`: `KbqTreeSelect` pipes it with rxjs.
     */
    readonly selectionChange = new EventEmitter<KbqTreeSelectionChange<KbqTreeOption<T>, T, K>>();

    /** @docs-private */
    readonly selectionChangeOutput = outputFromObservable(this.selectionChange, { alias: 'selectionChange' });

    /** Emits after "select all" ran, with the options it could act on. */
    readonly selectAllChange = output<KbqTreeSelectAllEvent<KbqTreeOption<T>, T, K>>();

    /** @deprecated Use `selectAllChange` instead. Will be removed in 22.0.0. */
    readonly onSelectAll = output<KbqTreeSelectAllEvent<KbqTreeOption<T>, T, K>>({ alias: 'onSelectAll' });

    /**
     * Emits when the active option is copied with Ctrl/Cmd + C. Subscribing replaces the built-in
     * clipboard handler, so the event has to stay an `EventEmitter`: the decision is made by reading
     * `observed`, which `OutputEmitterRef` does not have. A template listener subscribes to it through
     * the output below.
     */
    readonly copyChange = new EventEmitter<KbqTreeCopyEvent<KbqTreeOption<T>, T, K>>();

    /** @docs-private */
    readonly copyChangeOutput = outputFromObservable(this.copyChange, { alias: 'copyChange' });

    /** @deprecated Use `copyChange` instead. Will be removed in 22.0.0. */
    readonly onCopy = new EventEmitter<KbqTreeCopyEvent<KbqTreeOption<T>, T, K>>();

    /** @docs-private */
    readonly onCopyOutput = outputFromObservable(this.onCopy, { alias: 'onCopy' });

    /** Reference to the built-in "select all" row, rendered only while `selectAll` is on. */
    readonly selectAllOption = viewChild<KbqTreeOption<T>>(KbqTreeOption);
    private readonly unorderedOptionsQuery = contentChildren(KbqTreeOption);

    /**
     * The active option after it left `renderedOptions`, kept so ArrowLeft can still reach its ancestor.
     * Cleared once another key navigates the rendered list.
     */
    private detachedActiveOption: KbqTreeOption<T> | null = null;

    /** Ancestors captured while the option's node was still present in the data, scoped to that data array. */
    private readonly optionAncestors = new WeakMap<KbqTreeOption<T>, { data: T; dataNodes: T[]; ancestors: T[] }>();

    /** Set while putting DOM focus back on the host, so `focus()` does not retarget the active option. */
    private restoringHostFocus = false;
    private readonly unorderedOptionsList = kbqQueryListFrom(this.unorderedOptionsQuery);
    private sortedNodes: T[] = [];
    private lastSyncedDataNodes: readonly T[] | null = null;
    private shiftAnchorNode: T | null = null;
    private activeNode: T | null = null;
    private activeIsSelectAll = false;
    private lastVirtualLeadingCount = 0;
    private pendingFocus: PendingVirtualFocus<T> | null = null;
    private renderedOptionsByNode = new Map<T, KbqTreeOption<T>>();
    private virtualTypeAheadBuffer = '';
    private readonly virtualTypeAheadStream = new Subject<void>();

    /**
     * Model backing the selection.
     *
     * The instance is replaced whenever {@link multiple} changes the multiplicity, because CDK freezes that
     * flag at construction. Subscribe to {@link selectionChange} rather than to `selectionModel.changed`:
     * a subscription taken on the model directly is left behind on the discarded instance.
     *
     * `T` is the type of the data nodes, inferred from `[treeControl]` in a template. A query names it:
     * `viewChild.required<KbqTreeSelection<Node>>(KbqTreeSelection)`, and a tree whose control has a `trackBy`
     * names the key type too: `KbqTreeSelection<Node, string>`.
     */
    selectionModel: SelectionModel<T>;
    resetFocusedItemOnBlur: boolean = true;
    userTabIndex: number | null = null;

    // this parameter used when select has a search field
    optionShouldHoldFocusOnBlur: boolean = false;

    /**
     * Whether the tree acts on keyboard input itself. Turned off by an embedding host that owns the
     * keyboard, such as `KbqTreeSelect`.
     */
    ownsKeyboard: boolean = true;

    /** `undefined` while the value is derived from the mode. Written by `KbqTreeSelect` as well. */
    private readonly autoSelectState = linkedSignal(() => this.autoSelectInput());

    /** @docs-private */
    readonly multipleInput = input<KbqMultipleInput | undefined>(undefined, { alias: 'multiple' });

    /** @docs-private */
    readonly noUnselectLastInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'noUnselectLast',
        transform: booleanAttribute
    });

    // Options report here, so a subscriber also hears the rows rendered after it subscribed.
    private readonly optionFocusEvents = new Subject<KbqTreeOptionEvent>();
    private readonly optionBlurEvents = new Subject<KbqTreeOptionEvent>();

    /**
     * Backing signal of {@link multipleMode}. A signal rather than a field because the mode is also written
     * from inside the component and by `KbqTreeSelect`: options read it through `multiple` and
     * `showCheckbox`, and only a signal read re-runs their `OnPush` views and host bindings.
     */
    private readonly mode = signal<MultipleMode | null>(null);

    /** `undefined` while the value is derived from the mode. Written by `KbqTreeSelect` as well. */
    private readonly noUnselectLastState = linkedSignal(() => this.noUnselectLastInput());

    /** @docs-private */
    readonly typeAheadInput = input<boolean, boolean | string | null | undefined>(true, {
        alias: 'typeAhead',
        transform: booleanAttribute
    });

    private readonly typeAheadState = linkedSignal(() => this.typeAheadInput());

    /** When `true`, a repeated Ctrl/Cmd+A deselects all options. Off by default (Ctrl+A only selects). */
    readonly selectAllToggle = input(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly selectAllInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'selectAll',
        transform: booleanAttribute
    });

    private readonly selectAllEnabled = linkedSignal(() => this.selectAllInput());

    private readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'select',
        KBQ_SELECT_LOCALE_CONFIGURATION
    );

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly tabIndexInput = input<number | undefined, number | string | null | undefined>(undefined, {
        alias: 'tabIndex',
        transform: kbqOptionalNumberAttribute
    });

    /** @docs-private */
    readonly selectAllHandlerInput = input<
        ((event: KeyboardEvent, tree: KbqTreeSelection<T, K>) => void) | undefined,
        ((event: KeyboardEvent, tree: KbqTreeSelection<T, K>) => void) | undefined
    >(undefined, {
        alias: 'selectAllHandler',
        transform: kbqSelectAllHandlerTransform
    });

    private readonly disabledState = signal(false);
    private readonly tabIndexState = signal(0);
    private selectionModelSubscription: Subscription | null = null;

    // A selection change asks for a sweep here, not through `renderedOptions.changes`: the key manager and an
    // embedding select listen to that, and no row changed.
    private readonly selectionSweeps = new Subject<void>();

    /** Whether a value report is queued for the end of the current tick. Cleared by `writeValue` to cancel it. */
    private pendingValueReport = false;

    /** The `multiple` binding the mode was last set from, see `applyMultipleInput`. */
    private appliedMultipleInput: KbqMultipleInput | undefined;

    /** The `disabled` binding the state was last set from, see `applyDisabledInput`. */
    private appliedDisabledInput: boolean | undefined;

    /** Backs {@link syncingSelection}: a change of the selection made by code is no change to report back. */
    private writingValue = false;

    /**
     * The last value the form wrote while some of the nodes it names were not in the data yet. Applied again as the
     * data changes, until every node is found or the selection is reported to the form.
     */
    private unresolvedValue: { value: any } | null = null;
    private destroyed = false;

    /** `treeControl.dataNodes` the options' checkbox states were last recomputed against. */
    private checkboxSyncedDataNodes: T[] | null = null;

    /**
     * The model this tree built for itself. `KbqTreeSelect` overwrites {@link selectionModel} with one it
     * shares with the tree, and the two diverging is how a mode change knows the model is not ours to swap.
     */
    private ownSelectionModel: SelectionModel<T>;

    /**
     * Accessible name written to the host.
     *
     * The host is the very element the consumer writes, and a host binding runs after their own
     * `[attr.aria-label]` binding on that element — an unset input reporting `null` would erase the name
     * they just set, because `[attr.]` never reaches the aliased input. Whatever is already on the
     * element therefore stands in for an unset input.
     */
    protected get resolvedAriaLabel(): string | null {
        return this.ariaLabel() || this.elementRef.nativeElement.getAttribute('aria-label');
    }

    /** Labelling element of the host. Falls back to the element's own attribute, see `resolvedAriaLabel`. */
    protected get resolvedAriaLabelledby(): string | null {
        return this.ariaLabelledby() || this.elementRef.nativeElement.getAttribute('aria-labelledby');
    }

    get unorderedOptions(): QueryList<KbqTreeOption<T>> {
        return this.unorderedOptionsList();
    }

    /**
     * Whether clicking a node clears the rest of the selection. Defaults to `true`, and to `false` for
     * `multiple="checkbox"`.
     *
     * Assigning it — from a template binding or imperatively, as `KbqTreeSelect` does — replaces the
     * derived default, so a later {@link multiple} change leaves the value alone.
     */
    get autoSelect(): boolean {
        return this.autoSelectState() ?? this.mode() !== MultipleMode.CHECKBOX;
    }

    set autoSelect(value: boolean) {
        this.autoSelectState.set(coerceBooleanProperty(value));
    }

    /** Emits when an option of the tree takes focus. */
    get optionFocusChanges(): Observable<KbqTreeOptionEvent> {
        return this.optionFocusEvents.asObservable();
    }

    /** Emits when an option of the tree loses focus. */
    get optionBlurChanges(): Observable<KbqTreeOptionEvent> {
        return this.optionBlurEvents.asObservable();
    }

    /**
     * Selection mode of the tree.
     *
     * `checkbox` renders a checkbox in every node, `keyboard` selects without one. A bare `multiple` and
     * `true` both mean `checkbox`; `single`, `false` and an absent attribute mean single selection. The mode
     * can be changed at any time — narrowing it to single selection keeps the first selected node and
     * reports the shortened value through the `ControlValueAccessor`.
     *
     * A tree rendered inside a `kbq-tree-select` shares its `SelectionModel` with the select, so the
     * select decides how many nodes may be selected: switching this input between single and multiple
     * selection there throws. Switching between `checkbox` and `keyboard` only changes the presentation
     * and is allowed.
     *
     * The getter reports whether more than one node can be selected; read {@link multipleMode} for the mode
     * itself.
     */
    get multiple(): boolean {
        return !!this.mode();
    }

    /** Resolved selection mode, or `null` when only one node can be selected. */
    get multipleMode(): MultipleMode | null {
        return this.mode();
    }

    set multipleMode(value: MultipleMode | null) {
        this.setMultipleMode(value);
    }

    /**
     * Whether the last selected node can be deselected.
     * Derived from the mode until assigned, like {@link autoSelect}.
     */
    get noUnselectLast(): boolean {
        return this.noUnselectLastState() ?? this.mode() !== MultipleMode.CHECKBOX;
    }

    set noUnselectLast(value: boolean) {
        this.noUnselectLastState.set(coerceBooleanProperty(value));
    }

    /**
     * Whether typing printable characters moves the focus to the next option whose label starts with
     * them. On by default.
     *
     * Turn it off wherever the tree shares its keystrokes with a text field: an embedder such as
     * `KbqTreeSelect` routes everything the user types — the search query included — into this key
     * manager, and type-ahead would move the active option out from under the query.
     */
    get typeAhead(): boolean {
        return this.typeAheadState();
    }

    // Written imperatively by `KbqTreeSelect`, like `autoSelect` and `noUnselectLast`.
    set typeAhead(value: boolean) {
        this.typeAheadState.set(value);
    }

    /**
     * Whether to render the "select all" master checkbox above the nodes. Multiple selection only.
     *
     * Enabling it also makes Ctrl/Cmd + A a two-way toggle, so the shortcut and the checkbox never
     * disagree (`selectAllToggle` is implied).
     */
    get selectAll(): boolean {
        return this.selectAllEnabled();
    }

    // Written imperatively by `KbqTreeSelect`, like `autoSelect` and `noUnselectLast`.
    set selectAll(value: boolean) {
        this.selectAllEnabled.set(value);
    }

    /** Whether the "select all" row is currently rendered. */
    protected get showSelectAll(): boolean {
        return this.selectAll && this.multiple && !this.isEmpty;
    }

    /** In virtual scroll mode, the "select all" row sits at virtual index 0 and only renders when start === 0. */
    protected get isSelectAllRendered(): boolean {
        return !this.isVirtualScroll || this.renderedRange.start === 0;
    }

    /** Counts the leading "select all" row at virtual index 0 when active. */
    protected override get virtualLeadingItemsCount(): number {
        return this.showSelectAll ? 1 : 0;
    }

    /** Whether every node "select all" can act on is selected. */
    get allOptionsSelected(): boolean {
        const targets = this.selectAllTargets;

        // `[].every()` is `true`: with nothing for "select all" to act on, claiming "all selected" would
        // send the toggle down the deselect branch and check the master checkbox over an untouchable tree.
        return targets.length > 0 && targets.every((node) => this.selectionModel.isSelected(node));
    }

    /** State of the "select all" master checkbox. */
    get selectAllState(): KbqPseudoCheckboxState {
        return getSelectAllState(this.selectAllAdapter);
    }

    /** Label of the "select all" row. Follows the active locale. */
    protected get selectAllText(): string {
        return this.localeConfiguration().selectAll;
    }

    /**
     * Data nodes "select all" acts on, and the ones its checkbox state is derived from.
     *
     * While a filter is active only the rendered nodes qualify — the hidden ones are not what the user
     * is looking at, and selecting them would contradict a master checkbox that can only report on what
     * is on screen. Without a filter the whole data set qualifies, collapsed branches included.
     */
    private get selectAllTargets(): T[] {
        // `treeControl` is an input, so it is still unset on the change-detection pass that sets it:
        // a consumer reading `allOptionsSelected`/`selectAllState` off a template reference — which is
        // exactly how the docs suggest swapping the trigger label — would otherwise get a TypeError
        // before the tree is wired up. Nothing is selectable yet at that point, so an empty set is right.
        if (!this.treeControl) {
            return [];
        }

        const nonSelectableDataNodes = new Set(
            this.renderedOptions
                .filter((option) => option.disabled || !option.selectable())
                .map((option) => option.data)
        );

        const candidates = this.treeControl.hasActiveFilter
            ? this.isVirtualScroll
                ? this.allNodes
                : this.renderedOptions.map((option) => option.data)
            : (this.treeControl.dataNodes ?? []);

        // `isDisabled` belongs to the consumer, so it is asked last: it must never be handed the missing `data` of
        // the "select all" row.
        return candidates.filter(
            (node): node is T =>
                node !== undefined && !nonSelectableDataNodes.has(node) && !this.treeControl.isDisabled(node)
        );
    }

    /** Adapter shared by the master checkbox and the Ctrl/Cmd + A handler, so the two cannot drift apart. */
    private get selectAllAdapter(): KbqSelectAllAdapter<T> {
        return {
            items: this.selectAllTargets,
            isSelectable: () => true,
            isSelected: (node) => this.selectionModel.isSelected(node),
            setSelected: (node, selected) =>
                selected ? this.selectionModel.select(node) : this.selectionModel.deselect(node)
        };
    }

    /** Whether the tree is disabled, bound with `[disabled]` or set by a form control. */
    get disabled(): boolean {
        return this.disabledState();
    }

    /** Tab index of the tree, `-1` while it is disabled. */
    get tabIndex(): number {
        return this.disabled ? -1 : this.tabIndexState();
    }

    get showCheckbox(): boolean {
        return this.mode() === MultipleMode.CHECKBOX;
    }

    get isEmpty(): boolean {
        return this.isVirtualScroll ? this.allNodes.length === 0 : this.sortedNodes.length === 0;
    }

    /**
     * Number of real, data-backed nodes currently rendered — unlike `renderedOptions.length`, never
     * includes the "select all" row, which is appended to `renderedOptions` on its own, later-processed
     * reactive pass and would otherwise make a consumer's own node count race against that pass.
     */
    get nodesCount(): number {
        return this.isVirtualScroll ? this.allNodes.length : this.sortedNodes.length;
    }

    /**
     * Whether the tree is changing the selection model itself — to a value the form wrote, or onto the nodes of
     * reloaded data — rather than acting on the user. A host sharing the model, such as `KbqTreeSelect`, reports
     * no such change.
     *
     * @docs-private
     */
    get syncingSelection(): boolean {
        return this.writingValue;
    }

    /**
     * Function for handling the combination Ctrl + A (select all). By default, the internal handler is used,
     * which toggles the selection of all non-disabled, selectable options.
     */
    get selectAllHandler(): (event: KeyboardEvent, tree: KbqTreeSelection<T, K>) => void {
        return this.selectAllHandlerInput() ?? this.defaultSelectAllHandler;
    }

    constructor() {
        super();

        this.destroyRef.onDestroy(() => (this.destroyed = true));

        // Single selection until the `multiple` input says otherwise. A model has to exist this early
        // because `KbqTreeOption.setSelected` refuses to touch the selection without one, and a static
        // `multiple` attribute reaches the input right after the constructor, before any node exists.
        this.selectionModel = this.ownSelectionModel = new SelectionModel<T>(false);

        effect(() => {
            this.multipleInput();

            untracked(() => this.applyMultipleInput());
        });

        effect(() => {
            this.disabledInput();

            untracked(() => this.applyDisabledInput());
        });

        // Unbound, the input leaves the default, which follows the rendered options; bound back to `undefined` or
        // `null`, it restores that default.
        effect(() => {
            const tabIndex = this.tabIndexInput();

            untracked(() => {
                if (tabIndex !== undefined) {
                    this.userTabIndex = tabIndex;
                    this.tabIndexState.set(tabIndex);
                } else if (this.userTabIndex !== null) {
                    this.userTabIndex = null;
                    this.updateTabIndex();
                }
            });
        });

        effect(() => {
            this.typeAheadState();

            untracked(() => this.applyTypeAhead());
        });

        // `unorderedOptions.changes` never fires for the "select all" row — it is a view child — so the
        // rendered list has to be rebuilt whenever the view query resolves or drops it.
        effect(() => {
            this.selectAllOption();

            if (this.renderedOptions) {
                // Untracked: the options are read too, and their changes come through `unorderedOptions.changes`.
                untracked(() => this.updateRenderedOptions());
            }
        });

        // Re-sync the virtual scroll viewport length and slice whenever dynamic `selectAll` / `multiple` changes
        // shift the leading virtual row count by ±1.
        effect(() => {
            this.selectAllEnabled();
            this.mode();

            untracked(() => {
                if (!this.isVirtualScroll) {
                    return;
                }

                const leading = this.virtualLeadingItemsCount;

                if (leading !== this.lastVirtualLeadingCount) {
                    this.lastVirtualLeadingCount = leading;
                    this.syncVirtualDataStream();
                    this.renderVirtualSlice();
                }
            });
        });
    }

    override ngAfterContentInit(): void {
        super.ngAfterContentInit();

        this.unorderedOptions.changes.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(this.updateRenderedOptions);

        this.applyTypeAhead();

        this.keyManager.change.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            // `aria-activedescendant` is bound to the active option, and nothing else in this view
            // changes when the key manager moves.
            this.changeDetectorRef.markForCheck();

            if (this.keyManager.activeItem) {
                const active = this.keyManager.activeItem;

                if (this.renderedOptions.toArray().includes(active)) {
                    this.detachedActiveOption = null;
                }

                this.captureOptionAncestors(active);
                this.emitNavigationEvent(active);

                // todo need check this logic
                if (this.autoSelect && !active.disabled) {
                    this.updateOptionsFocus();
                }
            }
        });

        kbqLeaveTabOrderOnTabOut(
            this.keyManager.tabOut,
            this.elementRef.nativeElement,
            () => this.tabIndex,
            this.destroyRef
        );

        this.bindSelectionModel();

        this.listenToOptionsFocus();

        this.virtualTypeAheadStream
            .pipe(debounceTime(typeAheadDebounce), takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                const query = this.virtualTypeAheadBuffer;

                this.virtualTypeAheadBuffer = '';

                if (!this.isVirtualScroll || !this.typeAhead || !query || this.hasExternalFocus()) {
                    return;
                }

                const matchIndex = findTypeAheadIndex(
                    this.allNodes,
                    this.getLogicalActiveDataIndex(),
                    query,
                    (node) => this.treeControl.getViewValue(node),
                    (node) => this.isVirtualNodeDisabled(node)
                );

                if (matchIndex !== -1) {
                    this.activateLogicalIndex(matchIndex + this.virtualLeadingItemsCount, {
                        origin: 'keyboard',
                        moveDomFocus: !this.optionShouldHoldFocusOnBlur,
                        alignment: 'nearest'
                    });
                }
            });

        // A render and the selection changes of one task each notify, each with its own timer: the first to fire sweeps
        // for all of them and the rest are dropped. `auditTime` would tie the later ones to the first one's timer.
        let sweeps = 0;

        merge(this.renderedOptions.changes, this.selectionSweeps)
            .pipe(
                map(() => sweeps),
                delay(0, this.scheduler),
                filter((sweepsWhenNotified) => sweepsWhenNotified === sweeps),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => {
                sweeps++;

                // Check to see if we need to update our tab index
                this.updateTabIndex();

                this.syncSelectionModelToDataNodes();

                this.renderedOptions.forEach((option) => {
                    // By node rather than by value: rows may share a value.
                    if (option.data !== undefined && this.selectionModel.isSelected(option.data)) {
                        option.select(false);
                    } else {
                        option.deselect();
                    }

                    option.markForCheck();
                });
            });
    }

    override ngAfterContentChecked(): void {
        // Syncs the list here so `changes` emits after the projected items are bound and before the host bindings.
        this.unorderedOptionsList();

        super.ngAfterContentChecked();
    }

    ngAfterViewInit(): void {
        // Reports the focus leaving only when it lands outside the tree (or nowhere): the host hands it to an option
        // on entry, and options hand it on to each other or to their action buttons, none of which blurs the tree.
        this.focusMonitor
            .monitor(this.elementRef, true)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((origin) => {
                if (!origin) this.blur();
            });
    }

    override ngOnDestroy(): void {
        super.ngOnDestroy();

        this.optionFocusEvents.complete();
        this.optionBlurEvents.complete();
        this.virtualTypeAheadStream.complete();
        this.pendingFocus = null;

        this.focusMonitor.stopMonitoring(this.elementRef);
    }

    /** Selects every node "select all" can act on, or deselects them all when they are already selected. */
    protected toggleSelectAll(): void {
        this.selectAllOptions(true);
    }

    /**
     * Sets the mode from the `multiple` binding, once per bound value: an unbound input leaves what
     * `KbqTreeSelect` or the {@link multipleMode} setter wrote, and a value bound back to `undefined` means
     * single selection.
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

        const rebuildNeeded = this.selectionModel.isMultipleSelection() !== !!next;

        // `KbqTreeSelect` hands the tree its own model and subscribes to it as well, so the multiplicity is
        // the select's to decide; replacing a model we do not own would drop those subscriptions. Thrown
        // rather than ignored: Angular caches the bound value either way, so a silently dropped write
        // leaves the binding and the tree permanently out of step with no way to retry.
        if (rebuildNeeded && this.selectionModel !== this.ownSelectionModel) {
            throw getKbqTreeSelectionOwnedMultipleError();
        }

        this.mode.set(next);

        // While the checkbox is hidden, the options leave its state as it was.
        if (next === MultipleMode.CHECKBOX) this.scheduleCheckboxSync(true);

        if (rebuildNeeded) {
            this.rebuildSelectionModel(!!next);
        }
    }

    /** Replaces the `SelectionModel` with one of the given multiplicity, keeping what the new one can hold. */
    private rebuildSelectionModel(multiple: boolean): void {
        // Copied because CDK hands back its own cached array.
        const selected = [...this.selectionModel.selected];
        // Narrowing keeps one node: the first selected one in render order, falling back to the model's own
        // order when every selected node sits inside a collapsed branch and is therefore not rendered.
        // Asked of the model rather than of the option, whose mirror is only re-synced a macrotask later.
        const rendered = this.renderedOptions?.find(
            (option) => option.data !== undefined && this.selectionModel.isSelected(option.data)
        )?.data;
        const kept = multiple ? selected : selected.slice(0, 1);

        if (!multiple && rendered !== undefined && selected.includes(rendered)) {
            kept[0] = rendered;
        }

        const dropped = selected.filter((node) => !kept.includes(node));
        const droppedOptions = (this.renderedOptions?.toArray() ?? []).filter(
            (option) => option.data !== undefined && dropped.includes(option.data)
        );

        // `initiallySelectedValues` seeds the model without emitting.
        this.selectionModel = this.ownSelectionModel = new SelectionModel<T>(multiple, kept);
        this.bindSelectionModel();

        // Reconciles both directions against the model that is actually in use now, so no node is left
        // painted by a stale mirror — a node whose option was created while it was already selected has
        // one, and so does every node the narrowing just dropped.
        this.renderedOptions?.forEach((option) =>
            option.setSelected(option.data !== undefined && this.selectionModel.isSelected(option.data))
        );

        if (droppedOptions.length) {
            // The nodes lost their selection without going through the model, so nothing else would
            // announce it.
            this.selectionChange.emit(new KbqTreeSelectionChange(this, droppedOptions[0]!, droppedOptions));
        }

        // Reported on every multiplicity change, not only when the selection shrank: `getSelectedValues`
        // returns a bare value in single selection and an array in multiple, so widening changes the shape
        // the form control has to hold even though nothing was dropped.
        this.scheduleValueReport();
    }

    /**
     * Reports the value once the current change-detection pass is over: a bound `[multiple]` is written
     * during change detection, and reporting straight back to the form control there would raise
     * "Expression has changed after it was checked". Coalesced so that several mode changes in one tick
     * produce one notification, and dropped if the form writes a value or the tree is gone by the time it runs.
     */
    private scheduleValueReport(): void {
        if (this.pendingValueReport) {
            return;
        }

        this.pendingValueReport = true;

        void Promise.resolve().then(() => {
            if (!this.pendingValueReport) return;

            this.pendingValueReport = false;

            if (!this.destroyed) {
                this.reportValue();
            }
        });
    }

    /** Reports the selection to the form, which then holds it instead of a value still waiting for its nodes. */
    private reportValue(): void {
        this.unresolvedValue = null;
        this.onChange(this.getSelectedValues());
    }

    /** (Re)points the change subscription at the current {@link selectionModel}. */
    private bindSelectionModel(): void {
        this.selectionModelSubscription?.unsubscribe();

        this.selectionModelSubscription = this.selectionModel.changed
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                if (!this.writingValue) {
                    this.reportValue();
                }

                this.selectionSweeps.next();
                // The "select all" row renders the selection state.
                this.changeDetectorRef.markForCheck();
            });
    }

    /**
     * Rebuilds the tree around a selection model owned by an embedding host, such as `KbqTreeSelect`.
     *
     * The host has to take the model over before the tree starts reacting to it, and re-running
     * `ngAfterContentInit()` is not a way to do that: neither `unorderedOptions` nor `renderedOptions` is
     * ever re-created, so a second run would only leave a second set of subscribers on both — every options
     * change handled twice, and the whole option sweep run twice per emission. Only the subscription that
     * depends on the model has to move, which is exactly what `bindSelectionModel` does.
     */
    initializeForEmbedding(selectionModel: SelectionModel<T>): void {
        this.selectionModel = selectionModel;

        this.bindSelectionModel();
    }

    focus(event?: Event | null): void {
        if (this.restoringHostFocus) return;

        if (
            (!this.isVirtualScroll && this.renderedOptions.length === 0) ||
            (this.isVirtualScroll && this.allNodes.length === 0 && !this.showSelectAll) ||
            this.isFocusReceivedFromNestedOption(event)
        ) {
            return;
        }

        this.keyManager.setFocusOrigin('keyboard');

        if (this.selectionModel.selected.length) {
            this.highlightSelectedOption();
        } else if (this.isVirtualScroll) {
            this.navigateVirtual('first', { moveDomFocus: !this.optionShouldHoldFocusOnBlur, origin: 'keyboard' });
        } else {
            this.keyManager.setFirstItemActive();
        }

        this.keyManager.setFocusOrigin('program');
    }

    /**
     * Scrolls the viewport to the first enabled selection in the expanded, filtered tree.
     * No-op when not virtualized or no eligible node is selected.
     */
    scrollToSelected(behavior: ScrollBehavior = 'auto'): void {
        if (!this.isVirtualScroll) return;

        const node = this.allNodes[this.findFirstEnabledSelectedIndex()];

        if (node !== undefined) {
            this.scrollToNode(node, behavior);
        }
    }

    /**
     * Navigates the full virtualized tree across off-screen slices.
     *
     * @docs-private
     */
    navigateVirtual(direction: KbqTreeVirtualNavigationDirection, options?: KbqTreeVirtualNavigationOptions): void {
        if (!this.isVirtualScroll) {
            return;
        }

        const leading = this.virtualLeadingItemsCount;
        const totalCount = leading + this.allNodes.length;

        if (totalCount === 0) {
            return;
        }

        const isDisabled = (node: T) => this.isVirtualNodeDisabled(node);
        const currentIndex = this.getLogicalActiveIndex();
        let targetIndex = -1;
        let alignment: 'nearest' | 'start' = 'nearest';

        switch (direction) {
            case 'first':
                targetIndex = findNextEnabledIndex(this.allNodes, 0, 1, isDisabled, leading);
                alignment = 'start';
                break;
            case 'last':
                targetIndex = findNextEnabledIndex(this.allNodes, totalCount - 1, -1, isDisabled, leading);
                break;
            case 'next': {
                const start = currentIndex < 0 ? 0 : currentIndex + 1;

                targetIndex = findNextEnabledIndex(this.allNodes, start, 1, isDisabled, leading);
                break;
            }
            case 'previous': {
                const start = currentIndex < 0 ? totalCount - 1 : currentIndex - 1;

                targetIndex = findNextEnabledIndex(this.allNodes, start, -1, isDisabled, leading);
                break;
            }
            case 'pageDown': {
                const pageSize = this.getVirtualPageSize();
                const start = Math.min(totalCount - 1, (currentIndex < 0 ? 0 : currentIndex) + pageSize);

                targetIndex = findNextEnabledIndex(this.allNodes, start, 1, isDisabled, leading);

                if (targetIndex === -1) {
                    targetIndex = findNextEnabledIndex(this.allNodes, totalCount - 1, -1, isDisabled, leading);
                }

                break;
            }
            case 'pageUp': {
                const pageSize = this.getVirtualPageSize();
                const start = Math.max(0, (currentIndex < 0 ? totalCount - 1 : currentIndex) - pageSize);

                targetIndex = findNextEnabledIndex(this.allNodes, start, -1, isDisabled, leading);

                if (targetIndex === -1) {
                    targetIndex = findNextEnabledIndex(this.allNodes, 0, 1, isDisabled, leading);
                }

                break;
            }
        }

        if (targetIndex === -1) {
            return;
        }

        this.activateLogicalIndex(targetIndex, {
            origin: options?.origin ?? 'keyboard',
            moveDomFocus: options?.moveDomFocus ?? !this.optionShouldHoldFocusOnBlur,
            alignment,
            selectOnMove: options?.selectOnMove
        });
    }

    /** @docs-private */
    highlightSelectedOption(): void {
        untracked(() => {
            if (this.isVirtualScroll) {
                const index = this.findFirstEnabledSelectedIndex();

                if (index !== -1) {
                    this.activateLogicalIndex(index + this.virtualLeadingItemsCount, {
                        origin: 'keyboard',
                        moveDomFocus: !this.optionShouldHoldFocusOnBlur,
                        alignment: 'nearest'
                    });
                } else {
                    this.navigateVirtual('first');
                }

                return;
            }

            // The selection can hold nodes that are not rendered — collapsed branches, or references left
            // over from a data replacement. Falling back keeps `focus()` from ending with nothing focused
            // at all, since it already took the branch that skips `setFirstItemActive`.
            const target =
                this.renderedOptions.find((item) => item.data === this.selectionModel.selected[0]) ??
                this.keyManager.activeItem;

            if (target) {
                target.focus();
            } else {
                this.keyManager.setFirstItemActive();
            }
        });
    }

    blur() {
        untracked(() => {
            if (this.hasExternalFocus()) {
                this.pendingFocus = null;
                this.virtualTypeAheadBuffer = '';
            }

            if (!this.hasFocusedOption() && this.resetFocusedItemOnBlur) {
                this.keyManager.setActiveItem(-1);
            }

            this.onTouched();
            this.changeDetectorRef.markForCheck();
        });
    }

    /**
     * Host listener for keyboard input.
     *
     * Does nothing while an embedding host owns the keyboard — `KbqTreeSelect` routes every key through
     * its own panel handler and calls back into `handleKeydown` for the parts it delegates, so without
     * this guard the same event would be acted on twice.
     */
    onKeyDown(event: KeyboardEvent): void {
        if (!this.ownsKeyboard) return;

        this.handleKeydown(event);
    }

    /** Runs the tree's own keyboard handling, whether or not it owns the keyboard. */
    handleKeydown(event: KeyboardEvent): void {
        if (this.isVirtualScroll && this.handleVirtualKeydown(event)) {
            return;
        }

        this.keyManager.setFocusOrigin('keyboard');
        const keyCode = event.keyCode;

        if ([SPACE, LEFT_ARROW, RIGHT_ARROW].includes(keyCode) || isVerticalMovement(event)) {
            event.preventDefault();
        }

        const navigates = [LEFT_ARROW, RIGHT_ARROW, DOWN_ARROW, UP_ARROW, HOME, END, PAGE_UP, PAGE_DOWN].includes(
            keyCode
        );
        const typeAhead = isTypeAheadInput(event);

        // Adoption moves DOM focus, so keys the tree does not navigate with must leave the recreated row alone.
        if (navigates || typeAhead || [SPACE, ENTER].includes(keyCode)) {
            this.adoptUnrenderedActiveOption();
        }

        const keepsDetachedOrigin = keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW;
        const option = this.keyManager.activeItem ?? (keepsDetachedOrigin ? this.detachedActiveOption : null);

        if ((navigates && !keepsDetachedOrigin) || typeAhead) {
            this.detachedActiveOption = null;
        }

        if (this.multiple && isSelectAll(event)) {
            this.selectAllHandler(event, this);

            return;
        } else if (isCopy(event)) {
            this.copyActiveOption(event);

            return;
        } else if (keyCode === TAB) {
            this.keyManager.tabOut.next();

            return;
        } else if (keyCode === LEFT_ARROW) {
            if (option) {
                const inList = this.renderedOptions.toArray().includes(option);

                // A removed option still reports expanded: collapsing it would hide a row that is already gone
                // and never move the focus. ArrowLeft on it walks to the rendered ancestor instead.
                if (inList && option.isExpandable && option.isExpanded && option.data !== undefined) {
                    this.treeControl.collapse(option.data);
                    this.saveState();
                } else {
                    this.setActiveParentOption(option);
                }
            }

            this.detachedActiveOption = null;

            return;
        } else if (keyCode === RIGHT_ARROW) {
            if (option && this.renderedOptions.toArray().includes(option)) {
                const { data } = option;

                // An option with no node is not expandable either.
                if (option.isExpandable && !option.isExpanded && data !== undefined) {
                    this.treeControl.expand(data);
                    this.saveState();
                } else if (option.isExpandable) {
                    this.setActiveFirstChildOption(option);
                }

                this.detachedActiveOption = null;
            }

            return;
        } else if (keyCode === DOWN_ARROW) {
            this.keyManager.setNextItemActive();
        } else if (keyCode === UP_ARROW) {
            if (this.keyManager.activeItemIndex < 0) {
                this.keyManager.setLastItemActive();
            } else {
                this.keyManager.setPreviousItemActive();
            }
        } else if ([SPACE, ENTER].includes(keyCode)) {
            if (!this.activateActiveRowToggle(event)) {
                this.toggleFocusedOption();
            }

            return;
        } else if (keyCode === HOME) {
            this.keyManager.setFirstItemActive();
        } else if (keyCode === END) {
            this.keyManager.setLastItemActive();
        } else if (keyCode === PAGE_UP) {
            this.keyManager.setPreviousPageItemActive();
        } else if (keyCode === PAGE_DOWN) {
            this.keyManager.setNextPageItemActive();
        } else {
            // Whatever is left is either a printable character, which the key manager turns into a
            // type-ahead query, or a key nothing here reacts to. Every key handled above returns or is
            // matched before this point, so the manager only ever sees the leftovers.
            //
            // Ctrl/Cmd/Alt combinations are the application's shortcuts, not text: the key manager feeds
            // its letter stream from the `default` branch without a modifier guard of its own, so Ctrl+S
            // would otherwise type-ahead to the first option starting with "S" and move focus there.
            if (!hasModifierKey(event, 'ctrlKey', 'metaKey', 'altKey')) {
                this.keyManager.onKeydown(event);
            }

            return;
        }

        if (this.keyManager.activeItem && isVerticalMovement(event)) {
            this.setSelectedOptionsByKey(
                this.keyManager.activeItem,
                hasModifierKey(event, 'shiftKey'),
                // ctrlKey is for Windows, metaKey is for MacOS
                hasModifierKey(event, 'ctrlKey', 'metaKey')
            );
        }
    }

    /** @docs-private */
    updateScrollSize(): void {
        if (!this.renderedOptions.first) {
            return;
        }

        const optionHeight = this.renderedOptions.first.getHeight();

        // `getHeight()` is 0 whenever the option is not laid out (SSR, jsdom, `display: none`);
        // dividing by it would hand the key manager a `NaN` page size.
        if (!optionHeight) {
            return;
        }

        this.keyManager.withScrollSize(Math.floor(this.getHeight() / optionHeight));
    }

    /** @docs-private */
    setSelectedOptionsByKey(option: KbqTreeOption<T>, shiftKey: boolean, ctrlKey: boolean): void {
        if (shiftKey && this.multiple) {
            this.selectActiveOptions();

            this.emitChangeEvent(option);
        } else if (ctrlKey) {
            if (!this.canDeselectLast(option)) {
                return;
            }
        } else if (this.autoSelect && option.selectable() && option.data !== undefined) {
            this.selectionModel.clear();
            this.selectionModel.toggle(option.data);

            this.emitChangeEvent(option);
        }
    }

    /** @docs-private */
    reportOptionFocus(event: KbqTreeOptionEvent): void {
        this.optionFocusEvents.next(event);
    }

    /** @docs-private */
    reportOptionBlur(event: KbqTreeOptionEvent): void {
        this.optionBlurEvents.next(event);
    }

    /** @docs-private */
    isActiveOption(option: KbqTreeOption<T>): boolean {
        return this.keyManager?.activeItem === option || (this.activeIsSelectAll && option.selectAllRow());
    }

    /** @docs-private */
    setSelectedOptionsByClick(option: KbqTreeOption<T>, shiftKey: boolean, ctrlKey: boolean): void {
        const { data } = option;

        if (option.disabled || !option.selectable() || data === undefined) {
            return;
        }

        this.pendingFocus = null;

        if (!shiftKey && !ctrlKey) {
            this.keyManager.setActiveItem(option);
            this.shiftAnchorNode = data;
            this.activeNode = data;
            this.activeIsSelectAll = false;
        }

        if (shiftKey && this.multiple) {
            this.selectActiveOptions(option);
            this.activeNode = data;
            this.activeIsSelectAll = false;
        } else if (ctrlKey) {
            if (!this.canDeselectLast(option)) {
                return;
            }

            this.selectionModel.toggle(data);
            this.keyManager.setActiveItem(option);
            this.shiftAnchorNode = data;
            this.activeNode = data;
            this.activeIsSelectAll = false;
        } else if (this.autoSelect) {
            this.selectionModel.clear();
            this.selectionModel.toggle(data);
        } else {
            this.selectionModel.toggle(data);
        }

        this.emitChangeEvent(option);
    }

    /** @docs-private */
    protected selectActiveOptions(targetOption?: KbqTreeOption<T>): void {
        if (!this.isVirtualScroll) {
            const options = this.renderedOptions.toArray();

            let fromIndex = this.keyManager.previousActiveItemIndex;
            let toIndex = (this.keyManager.previousActiveItemIndex = this.keyManager.activeItemIndex);

            // Asked of the model: an option's own state lags it until the next sweep.
            const fromOption = options[fromIndex];
            const selectedOptionState =
                fromOption?.data !== undefined && this.selectionModel.isSelected(fromOption.data);

            if (toIndex === fromIndex || fromIndex === -1) {
                const toOption = options[toIndex];

                if (toOption?.selectable()) {
                    toOption.toggle();
                }

                return;
            }

            if (fromIndex > toIndex) {
                [fromIndex, toIndex] = [toIndex, fromIndex];
            }

            const nodes = options
                .slice(fromIndex, toIndex + 1)
                .filter((item) => !item.disabled && item.selectable())
                .map((item) => item.data)
                .filter((node) => node !== undefined);

            this.applyRangeSelection(nodes, selectedOptionState);

            return;
        }

        const activeOption = targetOption ?? this.keyManager.activeItem;
        const targetNode = activeOption?.data ?? this.activeNode;

        if (targetNode === undefined || targetNode === null) {
            return;
        }

        const getValue = (node: T) => this.treeControl.getValue(node);
        const trackBy = this.treeControl.trackBy;
        const toIndex = findNodeIndex(this.allNodes, targetNode, getValue, trackBy);

        if (toIndex === -1) {
            return;
        }

        const anchorCandidate = this.shiftAnchorNode ?? this.activeNode;
        const anchorIndex =
            anchorCandidate !== null ? findNodeIndex(this.allNodes, anchorCandidate, getValue, trackBy) : -1;

        const target = this.allNodes[toIndex]!;

        this.shiftAnchorNode = target;

        if (anchorIndex === -1 || anchorIndex === toIndex) {
            if (!this.isVirtualNodeDisabled(target) && (!activeOption || activeOption.selectable())) {
                this.applyRangeSelection([target], !this.selectionModel.isSelected(target));
            }

            return;
        }

        const anchorNode = this.allNodes[anchorIndex]!;
        const selectedOptionState = this.selectionModel.isSelected(anchorNode);
        const [from, to] = anchorIndex < toIndex ? [anchorIndex, toIndex] : [toIndex, anchorIndex];

        const nonSelectableRendered = new Set(
            this.renderedOptions
                .filter((option) => option.disabled || !option.selectable())
                .map((option) => option.data)
        );

        const nodes = this.allNodes
            .slice(from, to + 1)
            .filter((node) => !this.treeControl.isDisabled(node) && !nonSelectableRendered.has(node));

        this.applyRangeSelection(nodes, selectedOptionState);
    }

    private applyRangeSelection(nodes: T[], selectedOptionState: boolean): void {
        // One write for the range, so the selection changes once rather than once per row.
        if (selectedOptionState) {
            this.selectionModel.select(...nodes);

            return;
        }

        const selected = nodes.filter((node) => this.selectionModel.isSelected(node));
        // With `noUnselectLast` the last selected node stays, the range giving up its own in order until then.
        const released = this.noUnselectLast
            ? Math.max(0, Math.min(selected.length, this.selectionModel.selected.length - 1))
            : selected.length;

        this.selectionModel.deselect(...selected.slice(0, released));
    }

    /** @docs-private */
    protected toggleFocusedOption(): void {
        const focusedOption = this.keyManager.activeItem;

        // The row is not selectable, so nothing below would act on it. Handling it here covers both focus
        // positions — the row itself and the search field a wrapping select keeps focus in.
        if (focusedOption && focusedOption === this.selectAllOption()) {
            this.toggleSelectAll();

            return;
        }

        if (!focusedOption?.selectable() || focusedOption.disabled) return;

        if (focusedOption.data !== undefined && this.canDeselectLast(focusedOption)) {
            this.selectionModel.toggle(focusedOption.data);
            this.emitChangeEvent(focusedOption);
        }
    }

    /**
     * Activates the toggle of the active row for a key the tree receives instead of the row itself: a searchable
     * tree select keeps focus in its search field and delegates Enter and Space here.
     *
     * Returns whether the toggle was activated. A key pressed on the row or on a control inside it belongs to
     * that element — the row's own handler covers it — so it is left alone.
     */
    private activateActiveRowToggle(event: KeyboardEvent): boolean {
        const option = this.keyManager.activeItem;

        if (!option?.isRowToggleActivatable(event)) return false;

        const target = event.target as Node | null;

        if (target && option.getHostElement().contains(target)) return false;

        event.preventDefault();
        option.activateRowToggle(event);

        return true;
    }

    /** @docs-private */
    override renderNodeChanges(
        data: T[] | ReadonlyArray<T>,
        dataDiffer: IterableDiffer<T> = this.dataDiffer,
        viewContainer: ViewContainerRef = this.nodeOutlet.viewContainer,
        parentData?: T
    ): void {
        // Not `super.renderNodeChanges`: that would run change detection over this very view before
        // `sortedNodes` is refreshed, so the "select all" row — which is rendered off `isEmpty` — would
        // need a second pass to catch up. One pass, after the state its template reads is current.
        const changed = this.applyNodeChanges(data, dataDiffer, viewContainer, parentData);

        this.sortedNodes = this.getSortedNodes(viewContainer);
        this.lastVirtualLeadingCount = this.virtualLeadingItemsCount;

        this.changeDetectorRef.detectChanges();

        if (this.isVirtualScroll) {
            this.unorderedOptionsList();
            this.updateRenderedOptions();
            this.updateTabIndex();

            if (changed) {
                afterNextRender(() => this.changeDetectorRef.markForCheck(), { injector: this.injector });
            }
        } else if (changed && this.renderedOptionsOutOfOrder()) {
            // The options query lists the options in the order their views were created, not in the order of the rows, so
            // rows that only moved (reused through `trackBy`) never make it emit.
            this.updateRenderedOptions();
        }

        // Rows updated in place through `trackBy` do not emit `renderedOptions.changes`, so reconcile the selection
        // model whenever `dataNodes` changed.
        if (this.treeControl.dataNodes !== this.lastSyncedDataNodes) {
            this.syncSelectionModelToDataNodes();
        }

        this.scheduleCheckboxSync(false);

        // The "select all" row is rendered ahead of what its state reads: new rows bind their inputs after it and join
        // `renderedOptions` only once bound, and a consumer's data source can assign `dataNodes` after it emits.
        // Nothing else in the tree reads that state but the checkbox sync above, so a tree without the row is done in
        // this one pass. Marked for check, which reaches the views above too: a template reading `allOptionsSelected`
        // by reference reads the same state.
        if (!this.showSelectAll) return;

        const dataNodes = this.treeControl.dataNodes;

        afterNextRender(
            () => {
                if (changed || this.treeControl.dataNodes !== dataNodes) this.changeDetectorRef.markForCheck();
            },
            { injector: this.injector }
        );
    }

    /**
     * Recomputes every option's checkbox state where no selection change follows to do it: after `dataNodes` is
     * replaced, which moves the descendants a branch counts, and once a hidden checkbox appears. A microtask later, as
     * a consumer's data source can assign `dataNodes` after it emits.
     */
    private scheduleCheckboxSync(force: boolean): void {
        void Promise.resolve().then(() => {
            const dataNodes = this.treeControl?.dataNodes ?? null;

            if (this.destroyed || (!force && dataNodes === this.checkboxSyncedDataNodes)) return;

            this.checkboxSyncedDataNodes = dataNodes;
            // Reconcile before recomputing checkboxes when a data source assigns `dataNodes` after emitting.
            this.syncSelectionModelToDataNodes();
            this.unorderedOptions.forEach((option) => option.markForCheck());
        });
    }

    /** @docs-private */
    protected emitNavigationEvent(option: KbqTreeOption<T>): void {
        this.navigationChange.emit(new KbqTreeNavigationChange(this, option));
    }

    /** @docs-private */
    protected emitChangeEvent(option: KbqTreeOption<T>): void {
        this.selectionChange.emit(new KbqTreeSelectionChange(this, option, [option]));
    }

    private defaultSelectAllHandler(event: KeyboardEvent, tree: KbqTreeSelection<T, K>): void {
        event.preventDefault();

        tree.selectAllOptions();
    }

    selectAllOptions(allowDeselect?: boolean): void {
        // Untracked, its default included, like the other imperative methods: called from a consumer's `effect()`,
        // the state read on the way — the options, `disabled`, the mode, the inputs — would make the effect run
        // again whenever it changes.
        untracked(() => {
            // The row's own `(click)` and the Ctrl/Cmd + A shortcut both funnel through here, so this is the
            // single place to refuse acting while the whole tree is disabled — mirrors the guard every other
            // row already gets via `KbqTreeOption.selectViaInteraction()`.
            if (this.disabled) return;

            // Selection is applied at the data-node level (incl. collapsed/non-rendered nodes unless a filter
            // is active), while the emitted events carry the selectable rendered options.
            const selectableOptions = this.renderedOptions.filter((option) => !option.disabled && option.selectable());

            // A multiple selection takes the nodes in one write, so it changes once rather than once per node. A single
            // one cannot hold them, and keeps the node-by-node writes it always had.
            const batched = this.selectionModel.isMultipleSelection();
            const adapter = this.selectAllAdapter;

            // `toggleSelectAll` returns the data nodes whose selection actually flipped — the source of
            // truth, unlike the cached `option.selected` which lags until change detection.
            const changed = toggleSelectAll(batched ? { ...adapter, setSelected: () => {} } : adapter, {
                allowDeselect: allowDeselect ?? (this.selectAll || this.selectAllToggle())
            });

            if (batched && changed.length) {
                if (this.selectionModel.isSelected(changed[0]!)) {
                    this.selectionModel.deselect(...changed);
                } else {
                    this.selectionModel.select(...changed);
                }
            }

            const changedData = new Set(changed);
            const changedOptions = selectableOptions.filter(
                (option) => option.data !== undefined && changedData.has(option.data)
            );

            // Skip `selectionChange` on a no-op (e.g. Ctrl+A while everything is already selected and
            // `allowDeselect` is off) so `KbqTreeSelectionChange.option` is never `undefined`.
            if (changedOptions.length > 0) {
                this.selectionChange.emit(new KbqTreeSelectionChange(this, changedOptions[0]!, changedOptions));
            }

            const selectAllEvent = new KbqTreeSelectAllEvent(this, selectableOptions);

            this.selectAllChange.emit(selectAllEvent);
            this.onSelectAll.emit(selectAllEvent);
        });
    }

    copyActiveOption(event: KeyboardEvent): void {
        if (!this.keyManager.activeItem) return;

        const option = this.keyManager.activeItem;

        option.preventBlur = true;

        if (this.copyChange.observed || this.onCopy.observed) {
            const copyEvent = new KbqTreeCopyEvent(this, option, event);

            this.copyChange.emit(copyEvent);
            this.onCopy.emit(copyEvent);
        } else {
            this.onCopyDefaultHandler();

            event.preventDefault();
        }

        option.preventBlur = false;
    }

    writeValue(value: any): void {
        untracked(() => {
            this.applyMultipleInput();

            if (this.multiple && value && !Array.isArray(value)) {
                throw getKbqSelectNonArrayValueError();
            }

            // The form holds the value it writes, so a mode change has nothing left to report.
            this.pendingValueReport = false;

            this.applyWrittenValue(value);
        });
    }

    /** Selects the nodes of a value the form wrote, and keeps the value for the data still to come if any is missing. */
    private applyWrittenValue(value: any): void {
        // A node value can be falsy, `0` or `''`: only a missing value clears the single selection.
        const values: any[] | null = this.multiple
            ? Array.isArray(value)
                ? value
                : null
            : value === null || value === undefined
              ? null
              : [value];

        this.syncSelection(() => (values ? this.setOptionsFromValues(values) : this.selectionModel.clear()));

        this.unresolvedValue = values?.some((item) => !this.treeControl.hasValue(item)) ? { value } : null;

        if (this.isVirtualScroll && this.selectionModel.selected.length > 0) {
            this.scrollToSelected();
        }
    }

    /** Runs a change of the selection made by code, which reports nothing back to the form or to a host. */
    private syncSelection(change: () => void): void {
        // Restored rather than cleared: a value written while this one is applied must not end the outer write.
        const wasWritingValue = this.writingValue;

        this.writingValue = true;

        try {
            change();
        } finally {
            this.writingValue = wasWritingValue;
        }
    }

    /**
     * Called when the value changes. Needed to properly implement `ControlValueAccessor`.
     *
     * @docs-private
     */
    onChange: (value: any) => void = () => {};

    registerOnChange(fn: (value: any) => void): void {
        this.onChange = fn;
    }

    /**
     * Called when the control is blurred. Needed to properly implement `ControlValueAccessor`.
     *
     * @docs-private
     */
    onTouched = () => {};

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    /**
     * Sets the disabled state of the control. Implemented as a part of ControlValueAccessor.
     */
    setDisabledState(isDisabled: boolean): void {
        untracked(() => {
            this.applyDisabledInput();
            this.disabledState.set(isDisabled);
        });
    }

    /** @docs-private */
    setOptionsFromValues(values: any[]): void {
        untracked(() => {
            this.selectionModel.clear();

            const valuesToSelect = values.reduce((result, value) => {
                return this.treeControl.hasValue(value) ? [...result, this.treeControl.hasValue(value)] : [...result];
            }, []);

            this.selectionModel.select(...valuesToSelect);
        });
    }

    /**
     * Rebinds orphan node references in selectionModel to current treeControl.dataNodes.
     * Needed after dataSource.data is replaced or a node is updated in place — selectionModel holds
     * references to old node objects, but options render with new ones, so toggle()/isSelected() break
     * on identity. Orphans resolve by `trackBy` key, then positionally against the previous `dataNodes`,
     * then by value, excluding candidates already claimed so value-sharing rows stay distinct.
     *
     * A value the form wrote ahead of its nodes is applied again instead, which resolves every node anew.
     * Either way the selection only follows the data, so nothing is reported.
     */
    private syncSelectionModelToDataNodes(): void {
        const previousNodes = this.lastSyncedDataNodes;
        const currentNodes = this.treeControl.dataNodes;

        // Fast path: dataNodes ref hasn't changed since last sync → orphans impossible.
        // Skips work on filter / expand / selection-toggle re-renders where data ref is stable.
        if (currentNodes === previousNodes) return;
        this.lastSyncedDataNodes = currentNodes;

        if (this.unresolvedValue) {
            this.applyWrittenValue(this.unresolvedValue.value);

            return;
        }

        if (this.selectionModel.isEmpty() || !currentNodes?.length) return;

        const selected = this.selectionModel.selected;
        const currentNodesSet = new Set<T>(currentNodes);

        let hasOrphans = false;

        for (const node of selected) {
            if (!currentNodesSet.has(node)) {
                hasOrphans = true;
                break;
            }
        }

        if (!hasOrphans) return;

        // Exclude nodes already in the reconciled selection so two selected value-sharers never collapse into one.
        const claimed = new Set<T>();

        for (const node of selected) {
            if (currentNodesSet.has(node)) claimed.add(node);
        }

        const { trackBy } = this.treeControl;
        let replacedIndex = -1;

        if (previousNodes !== null && previousNodes.length === currentNodes.length) {
            for (let i = 0; i < currentNodes.length; i++) {
                if (previousNodes[i] !== currentNodes[i]) {
                    if (replacedIndex !== -1) {
                        replacedIndex = -1;
                        break;
                    }

                    replacedIndex = i;
                }
            }
        }

        const reconciled = selected.map((node) => {
            if (currentNodesSet.has(node)) return node;

            if (trackBy) {
                const key = trackBy(node);
                const byKey = currentNodes.find((candidate) => !claimed.has(candidate) && trackBy(candidate) === key);

                if (byKey !== undefined) {
                    claimed.add(byKey);

                    return byKey;
                }
            }

            if (replacedIndex !== -1 && previousNodes![replacedIndex] === node) {
                const positional = currentNodes[replacedIndex]!;

                // Reject surviving nodes from `previousNodes` so a removed row cannot bind to a shifted neighbor.
                if (!claimed.has(positional) && !previousNodes!.includes(positional)) {
                    claimed.add(positional);

                    return positional;
                }
            }

            const value = this.treeControl.getValue(node);
            const byValue = currentNodes.find(
                (candidate) =>
                    !claimed.has(candidate) &&
                    this.treeControl.compareValues(this.treeControl.getValue(candidate), value)
            );

            if (byValue !== undefined) {
                claimed.add(byValue);

                return byValue;
            }

            return node;
        });

        this.syncSelection(() => this.selectionModel.setSelection(...reconciled));
    }

    /** @docs-private */
    getSelectedValues(): any[] {
        const selectedValues = this.selectionModel.selected.map((selected) => this.treeControl.getValue(selected));

        return this.multiple ? selectedValues : selectedValues[0];
    }

    setStateChildren(option: KbqTreeOption<T>, state: boolean) {
        untracked(() => {
            const { data } = option;

            if (data === undefined) return;

            const valuesToChange = this.treeControl.getDescendants(data);

            if (state) {
                this.selectionModel.select(...valuesToChange);
            } else {
                this.selectionModel.deselect(...valuesToChange);
            }
        });
    }

    private onCopyDefaultHandler(): void {
        this.clipboard?.copy(this.keyManager.activeItem!.value);
    }

    /**
     * Moves focus to the closest enabled ancestor of the active option — ArrowLeft on a leaf, on an
     * already-collapsed node, or on a node whose toggle is disabled.
     *
     * Ancestors of a visible option are themselves visible and options are rendered depth-first, so scanning
     * backwards from the option's own position, the first option with a smaller level is the parent. The walk
     * starts there rather than at `keyManager.activeItemIndex`: the key manager moves its index only while the
     * active option is still listed. A recreated row is resolved by node identity, then by `trackBy`, then by
     * value, and walked the same way. An option the list no longer holds keeps its node, so its ancestors come
     * from `treeControl` instead.
     *
     * A disabled option cannot take focus (`KbqTreeOption.focus` refuses it), so the walk steps over a
     * disabled ancestor and narrows `level` to that ancestor's level. Without narrowing, the scan would
     * continue against the original level and land on a preceding sibling of the parent. When the option is
     * gone and no enabled ancestor is rendered, the active item is cleared so the next arrow can start again.
     */
    private setActiveParentOption(activeOption: KbqTreeOption<T>): void {
        const options = this.renderedOptions.toArray();
        const activeIndex = this.renderedIndexOfOption(activeOption, options);

        if (activeIndex === -1) {
            this.setActiveRenderedAncestor(activeOption, options);

            return;
        }

        let level = options[activeIndex]!.level;

        for (let index = activeIndex - 1; index >= 0; index--) {
            const option = options[index];

            if (!option || option.level >= level) {
                continue;
            }

            if (!option.disabled) {
                this.keyManager.setActiveItem(index);

                return;
            }

            level = option.level;
        }
    }

    /**
     * Moves focus to the closest rendered enabled ancestor of an option the rendered list no longer holds.
     *
     * The live chain comes from `treeControl.getParents`. A data refresh may already have removed the node,
     * so an empty live result falls back to the chain captured while the option was active and resolvable.
     * A disabled ancestor is skipped, as in the visible walk. With none left, the active item is cleared:
     * leaving it on the detached option makes the next arrow a no-op, since its index is past the list.
     */
    private setActiveRenderedAncestor(activeOption: KbqTreeOption<T>, options: KbqTreeOption<T>[]): void {
        const { data } = activeOption;

        if (data !== undefined) {
            const liveAncestors = this.treeControl.getParents(data);
            const ancestors = liveAncestors.length
                ? liveAncestors
                : (this.optionAncestors.get(activeOption)?.ancestors ?? []);

            for (const ancestor of [...ancestors].reverse()) {
                const index = this.renderedIndexOfNode(ancestor, options);

                if (index > -1 && !options[index]!.disabled) {
                    this.keyManager.setActiveItem(index);

                    return;
                }
            }
        }

        this.keyManager.setActiveItem(-1);
    }

    /**
     * Position of an option in the rendered list: the instance itself, or the row that now stands for its node
     * after the view was recreated. `-1` when the node is no longer rendered.
     */
    private renderedIndexOfOption(option: KbqTreeOption<T>, options: KbqTreeOption<T>[]): number {
        const byInstance = options.indexOf(option);

        if (byInstance > -1) return byInstance;

        const { data } = option;

        return data === undefined ? -1 : this.renderedIndexOfNode(data, options);
    }

    /**
     * Position of the rendered option for a data node: by identity, then — only after the node left the data —
     * by `trackBy` key and by value. Value lookup uses a Map, as `updateRenderedOptions` does, including its
     * SameValueZero handling of `NaN` and first-row-wins behavior for duplicate values.
     */
    private renderedIndexOfNode(node: T, options: KbqTreeOption<T>[]): number {
        const byNode = options.findIndex((option) => option.data === node);

        if (byNode > -1) return byNode;

        // A node still in the data is hidden, not recreated: it has no stand-in, and the ancestor walk must run.
        if (this.treeControl.dataNodes.includes(node)) return -1;

        const { trackBy } = this.treeControl;

        if (trackBy) {
            const key = trackBy(node);
            const byKey = options.findIndex((option) => option.data !== undefined && trackBy(option.data) === key);

            if (byKey > -1) return byKey;
        }

        const indexesByValue = new Map<unknown, number>();

        options.forEach((option, index) => {
            if (option.data !== undefined && !indexesByValue.has(option.value)) {
                indexesByValue.set(option.value, index);
            }
        });

        return indexesByValue.get(this.treeControl.getValue(node)) ?? -1;
    }

    /** Saves the chain once per option and `dataNodes` array, before a replacement can remove the node. */
    private captureOptionAncestors(option: KbqTreeOption<T>): void {
        const { data } = option;

        if (data === undefined) return;

        const { dataNodes } = this.treeControl;
        const cached = this.optionAncestors.get(option);

        if (cached && cached.data === data && cached.dataNodes === dataNodes) return;
        if (!dataNodes.includes(data)) return;

        this.optionAncestors.set(option, { data, dataNodes, ancestors: this.treeControl.getParents(data) });
    }

    /** Follows an enabled replacement row, or remembers the removed option and drops its stale index. */
    private followOrDetachUnrenderedOption(
        option: KbqTreeOption<T>,
        options: KbqTreeOption<T>[],
        moveFocus: boolean
    ): void {
        const standIn = this.renderedIndexOfOption(option, options);

        if (standIn > -1 && !options[standIn]!.disabled) {
            this.detachedActiveOption = null;
            this.captureOptionAncestors(options[standIn]!);

            if (moveFocus) {
                this.keyManager.setActiveItem(standIn);
            } else {
                // Render and deferred blur have no reliable focus origin: update the active row without
                // emitting `change` or moving DOM focus; the caller restores the host when focus was lost.
                this.keyManager.updateActiveItem(standIn);
                this.changeDetectorRef.markForCheck();
            }

            return;
        }

        this.detachActiveOption(option);
    }

    private detachActiveOption(option: KbqTreeOption<T>): void {
        this.detachedActiveOption = option;

        if (this.keyManager.activeItem === option) {
            this.keyManager.updateActiveItem(-1);
            this.changeDetectorRef.markForCheck();
        }
    }

    /**
     * When the active option has left the list, follow its replacement row, or remember it and drop the stale
     * index. The key manager keeps that index once the option is gone, and every other key reads it.
     */
    private adoptUnrenderedActiveOption(): void {
        const active = this.keyManager.activeItem;

        if (!active) return;

        const options = this.renderedOptions.toArray();

        if (options.includes(active)) {
            this.detachedActiveOption = null;
            this.captureOptionAncestors(active);

            return;
        }

        this.followOrDetachUnrenderedOption(active, options, true);
    }

    /** Whether focus is on a live control outside this tree, rather than lost to the document body. */
    private hasExternalFocus(): boolean {
        const active = this.document.activeElement;

        return !!active && active !== this.document.body && !this.elementRef.nativeElement.contains(active);
    }

    /**
     * Puts DOM focus on the host only when removing an option left it on the document body.
     * In an embedded tree the host keeps the event inside the panel, whose keydown handler owns navigation.
     */
    private restoreHostFocus(): void {
        if (!this.platform.isBrowser) return;

        const host = this.elementRef.nativeElement;
        const active = this.document.activeElement;

        // Focus already inside the tree needs no restoration; focus on an outside control belongs to that control.
        if (active && active !== this.document.body) return;

        this.restoringHostFocus = true;

        try {
            host.focus({ preventScroll: true });
        } finally {
            this.restoringHostFocus = false;
        }
    }

    /** `-1` is the key manager's way of keeping the letter stream running but never matching on it. */
    private applyTypeAhead(): void {
        this.keyManager.withTypeAhead(typeAheadDebounce, this.typeAhead ? 0 : -1);
    }

    /**
     * Moves focus to the first child of an already-expanded option — ArrowRight on an expanded node.
     *
     * The mirror of `setActiveParentOption`: the first rendered option after the active one is its
     * first child whenever its level is greater, so nothing has to be re-derived from `treeControl`.
     * A disabled child cannot take focus, so the walk continues while the options stay inside the
     * subtree, and stops as soon as the level falls back to the active option's own. A recreated row is
     * resolved the same way as in `setActiveParentOption`; an option the list no longer holds has no
     * rendered children.
     */
    private setActiveFirstChildOption(activeOption: KbqTreeOption<T>): void {
        const options = this.renderedOptions.toArray();
        const activeIndex = this.renderedIndexOfOption(activeOption, options);

        if (activeIndex === -1) return;

        const level = options[activeIndex]!.level;

        for (let index = activeIndex + 1; index < options.length; index++) {
            const option = options[index]!;

            if (option.level <= level) {
                return;
            }

            if (!option.disabled) {
                this.keyManager.setActiveItem(index);

                return;
            }
        }
    }

    private getHeight(): number {
        return kbqGetElementHeight(this.elementRef.nativeElement);
    }

    /** @docs-private */
    protected override onViewportResized(): void {
        this.updateScrollSize();
        this.flushPendingScroll();
    }

    private handleVirtualKeydown(event: KeyboardEvent): boolean {
        const keyCode = event.keyCode;

        if ([SPACE, LEFT_ARROW, RIGHT_ARROW].includes(keyCode) || isVerticalMovement(event)) {
            event.preventDefault();
        }

        if (this.multiple && isSelectAll(event)) {
            this.selectAllHandler(event, this);

            return true;
        }

        if (isCopy(event)) {
            this.copyActiveOption(event);

            return true;
        }

        if (keyCode === TAB) {
            this.pendingFocus = null;
            this.virtualTypeAheadBuffer = '';
            this.keyManager.tabOut.next();

            return true;
        }

        if ([SPACE, ENTER].includes(keyCode)) {
            if (this.pendingFocus) {
                event.preventDefault();
                this.pendingFocus.activations.push(event);
            } else if (!this.activateActiveRowToggle(event)) {
                this.toggleFocusedOption();
            }

            return true;
        }

        const selectOnMove = isVerticalMovement(event)
            ? {
                  shiftKey: hasModifierKey(event, 'shiftKey'),
                  ctrlKey: hasModifierKey(event, 'ctrlKey', 'metaKey')
              }
            : undefined;

        switch (keyCode) {
            case HOME:
                this.navigateVirtual('first', { selectOnMove });

                return true;
            case END:
                this.navigateVirtual('last', { selectOnMove });

                return true;
            case PAGE_UP:
                this.navigateVirtual('pageUp', { selectOnMove });

                return true;
            case PAGE_DOWN:
                this.navigateVirtual('pageDown', { selectOnMove });

                return true;
            case DOWN_ARROW:
                this.navigateVirtual('next', { selectOnMove });

                return true;
            case UP_ARROW:
                this.navigateVirtual('previous', { selectOnMove });

                return true;
            case LEFT_ARROW: {
                const activeDataIndex = this.getLogicalActiveDataIndex();
                const activeNode = this.allNodes[activeDataIndex];

                if (
                    activeNode !== undefined &&
                    this.isVirtualNodeExpandable(activeNode) &&
                    this.treeControl.isExpanded(activeNode)
                ) {
                    this.treeControl.collapse(activeNode);
                    this.saveState();
                } else if (activeDataIndex !== -1) {
                    const parentIndex = findAncestorIndex(
                        this.allNodes,
                        activeDataIndex,
                        (node) => this.treeControl.getLevel(node),
                        (node) => this.isVirtualNodeDisabled(node)
                    );

                    if (parentIndex !== -1) {
                        this.activateLogicalIndex(parentIndex + this.virtualLeadingItemsCount, {
                            origin: 'keyboard',
                            moveDomFocus: !this.optionShouldHoldFocusOnBlur,
                            alignment: 'nearest'
                        });
                    }
                }

                return true;
            }
            case RIGHT_ARROW: {
                const activeDataIndex = this.getLogicalActiveDataIndex();
                const activeNode = this.allNodes[activeDataIndex];

                if (activeNode !== undefined && this.isVirtualNodeExpandable(activeNode)) {
                    if (!this.treeControl.isExpanded(activeNode)) {
                        this.treeControl.expand(activeNode);
                        this.saveState();
                    } else {
                        const childIndex = findFirstChildIndex(
                            this.allNodes,
                            activeDataIndex,
                            (node) => this.treeControl.getLevel(node),
                            (node) => this.isVirtualNodeDisabled(node)
                        );

                        if (childIndex !== -1) {
                            this.activateLogicalIndex(childIndex + this.virtualLeadingItemsCount, {
                                origin: 'keyboard',
                                moveDomFocus: !this.optionShouldHoldFocusOnBlur,
                                alignment: 'nearest'
                            });
                        }
                    }
                }

                return true;
            }
            default: {
                if (
                    this.typeAhead &&
                    isTypeAheadInput(event) &&
                    !hasModifierKey(event, 'ctrlKey', 'metaKey', 'altKey')
                ) {
                    const char = event.key?.length === 1 ? event.key : String.fromCharCode(keyCode);

                    this.virtualTypeAheadBuffer += char;
                    this.virtualTypeAheadStream.next();
                }

                return true;
            }
        }
    }

    private getLogicalActiveDataIndex(): number {
        if (this.activeIsSelectAll || this.activeNode === null) {
            return -1;
        }

        return findNodeIndex(
            this.allNodes,
            this.activeNode,
            (node) => this.treeControl.getValue(node),
            this.treeControl.trackBy
        );
    }

    private getLogicalActiveIndex(): number {
        if (this.activeIsSelectAll && this.showSelectAll) {
            return 0;
        }

        const dataIndex = this.getLogicalActiveDataIndex();

        return dataIndex === -1 ? -1 : dataIndex + this.virtualLeadingItemsCount;
    }

    private getVirtualItemSize(): number {
        const renderedCount = this.renderedOptions.length;

        if (renderedCount > 0 && this.virtualScrollViewport && this.platform.isBrowser) {
            const contentSize = this.virtualScrollViewport.measureRenderedContentSize();

            if (contentSize > 0) {
                return contentSize / renderedCount;
            }
        }

        const renderedHeight = this.renderedOptions.first?.getHeight() ?? 0;

        return renderedHeight > 0 ? renderedHeight : 32;
    }

    private getVirtualPageSize(): number {
        const viewportSize = this.virtualScrollViewport?.getViewportSize() ?? 0;
        const itemSize = this.getVirtualItemSize();

        return Math.max(1, Math.floor(viewportSize / itemSize));
    }

    private scrollIndexIntoView(
        virtualIndex: number,
        alignment: 'nearest' | 'start',
        renderedOption?: KbqTreeOption<T>
    ): void {
        const viewport = this.virtualScrollViewport;

        if (!viewport) {
            return;
        }

        if (alignment === 'start' || !renderedOption) {
            viewport.scrollToIndex(virtualIndex);

            return;
        }

        if (this.platform.isBrowser) {
            const optionRect = renderedOption.getHostElement().getBoundingClientRect();
            const viewportRect = viewport.elementRef.nativeElement.getBoundingClientRect();

            if (optionRect.height > 0 && viewportRect.height > 0) {
                const contentWrapper = this.elementRef.nativeElement.parentElement;
                const contentOffset = viewport.getOffsetToRenderedContentStart();

                if (contentWrapper && contentOffset !== null) {
                    const wrapperRect = contentWrapper.getBoundingClientRect();

                    if (wrapperRect.height > 0) {
                        // `renderedRangeStream` renders new rows synchronously while `CdkVirtualScrollViewport`
                        // flushes `.cdk-virtual-scroll-content-wrapper`'s `transform` asynchronously on the next
                        // change detection pass. Measuring relative to the wrapper cancels out any stale transform
                        // and anchors the row to CDK's logical content offset instead.
                        const optionTop = contentOffset + (optionRect.top - wrapperRect.top);
                        const optionBottom = contentOffset + (optionRect.bottom - wrapperRect.top);
                        const scrollOffset = viewport.measureScrollOffset();
                        const viewportSize = viewport.elementRef.nativeElement.clientHeight || viewportRect.height;

                        if (optionTop < scrollOffset) {
                            viewport.scrollToOffset(Math.max(0, optionTop));
                        } else if (optionBottom > scrollOffset + viewportSize) {
                            viewport.scrollToOffset(Math.max(0, optionBottom - viewportSize));
                        }

                        return;
                    }
                }

                if (optionRect.top < viewportRect.top) {
                    viewport.scrollToOffset(
                        Math.max(0, viewport.measureScrollOffset() - (viewportRect.top - optionRect.top))
                    );
                } else if (optionRect.bottom > viewportRect.bottom) {
                    viewport.scrollToOffset(viewport.measureScrollOffset() + (optionRect.bottom - viewportRect.bottom));
                }

                return;
            }
        }

        if (virtualIndex < this.renderedRange.start || virtualIndex >= this.renderedRange.end) {
            viewport.scrollToIndex(virtualIndex);
        }
    }

    private isVirtualNodeDisabled(node: T): boolean {
        return this.renderedOptionsByNode.get(node)?.disabled ?? (this.disabled || this.treeControl.isDisabled(node));
    }

    private isVirtualNodeExpandable(node: T): boolean {
        return this.renderedOptionsByNode.get(node)?.isExpandable ?? this.treeControl.isExpandable(node);
    }

    private findFirstEnabledSelectedIndex(): number {
        for (const selected of this.selectionModel.selected) {
            if (this.isVirtualNodeDisabled(selected)) continue;

            const index = this.findVirtualNodeIndex(selected);
            const node = this.allNodes[index];

            if (node !== undefined && !this.isVirtualNodeDisabled(node)) return index;
        }

        return -1;
    }

    private findVirtualNodeIndex(node: T): number {
        return findNodeIndex(this.allNodes, node, (item) => this.treeControl.getValue(item), this.treeControl.trackBy);
    }

    private activateLogicalIndex(
        virtualIndex: number,
        opts: {
            origin: FocusOrigin;
            moveDomFocus: boolean;
            alignment: 'nearest' | 'start';
            selectOnMove?: { shiftKey: boolean; ctrlKey: boolean };
        }
    ): void {
        const leading = this.virtualLeadingItemsCount;
        const totalCount = leading + this.allNodes.length;

        if (virtualIndex < 0 || virtualIndex >= totalCount) {
            return;
        }

        const isSelectAll = virtualIndex < leading;
        const targetNode = isSelectAll ? null : (this.allNodes[virtualIndex - leading] ?? null);

        if (!isSelectAll && targetNode !== null && targetNode !== this.activeNode && this.activeNode !== null) {
            this.shiftAnchorNode = this.activeNode;
        }

        this.activeIsSelectAll = isSelectAll;
        this.activeNode = targetNode;

        const rendered = isSelectAll
            ? this.selectAllOption()
            : targetNode !== null
              ? this.renderedOptionsByNode.get(targetNode)
              : undefined;

        if (rendered) {
            this.pendingFocus = null;
            this.scrollIndexIntoView(virtualIndex, opts.alignment, rendered);
            this.applyActivatedOption(rendered, opts);
        } else {
            this.pendingFocus = {
                node: targetNode,
                isSelectAll,
                origin: opts.origin,
                moveDomFocus: opts.moveDomFocus,
                selectOnMove: opts.selectOnMove,
                activations: []
            };
            this.scrollIndexIntoView(virtualIndex, opts.alignment);
        }
    }

    private applyActivatedOption(
        option: KbqTreeOption<T>,
        opts: {
            origin: FocusOrigin;
            moveDomFocus: boolean;
            selectOnMove?: { shiftKey: boolean; ctrlKey: boolean };
        }
    ): void {
        if (option.disabled) return;

        this.keyManager.setFocusOrigin(opts.origin);
        this.keyManager.updateActiveItem(option);

        this.renderedOptions.forEach((item) => {
            if (item !== option && item.hasFocus) {
                item.hasFocus = false;
            }
        });

        option.hasFocus = true;
        option.markForCheck();

        if (opts.moveDomFocus && this.platform.isBrowser) {
            this.focusMonitor.focusVia(option.getHostElement(), opts.origin, { preventScroll: true });
        }

        this.emitNavigationEvent(option);
        this.changeDetectorRef.markForCheck();

        if (opts.selectOnMove) {
            this.setSelectedOptionsByKey(option, opts.selectOnMove.shiftKey, opts.selectOnMove.ctrlKey);
        }
    }

    private consumePendingFocus(): void {
        const pending = this.pendingFocus;

        if (!pending) {
            return;
        }

        if (pending.isSelectAll && !this.showSelectAll) {
            this.pendingFocus = null;

            return;
        }

        const node = pending.node === null ? undefined : this.allNodes[this.findVirtualNodeIndex(pending.node)];

        if (!pending.isSelectAll && node === undefined) {
            this.pendingFocus = null;

            return;
        }

        const option = pending.isSelectAll
            ? this.selectAllOption()
            : node !== undefined
              ? this.renderedOptionsByNode.get(node)
              : undefined;

        if (!option) return;

        this.pendingFocus = null;

        if (option.disabled) return;

        this.applyActivatedOption(option, pending);

        for (const event of pending.activations) {
            if (!this.activateActiveRowToggle(event)) {
                this.toggleFocusedOption();
            }
        }
    }

    /** A tree with nothing rendered leaves the tab order, unless a tab index other than `0` is bound. */
    private updateTabIndex(): void {
        this.tabIndexState.set(this.userTabIndex || (this.renderedOptions.length === 0 ? -1 : 0));
    }

    /**
     * Whether the same options as before now stand for the rows in another order. A different count means rows were
     * added or removed, which the options query reports itself.
     */
    private renderedOptionsOutOfOrder(): boolean {
        const options = this.renderedOptions.toArray();
        const offset = this.selectAllOption() ? 1 : 0;

        if (options.length - offset !== this.sortedNodes.length) return false;

        return this.sortedNodes.some((node, index) => options[index + offset]?.data !== node);
    }

    private updateRenderedOptions = () => {
        const orderedOptions: KbqTreeOption<T>[] = [];

        // The "select all" row is rendered by this component's own template, so it never reaches the
        // `unorderedOptions` content query — but it is the first thing on screen and has to lead the
        // list the key manager navigates.
        const selectAllOption = this.selectAllOption();

        if (selectAllOption) {
            orderedOptions.push(selectAllOption);
        }

        // Indexed once per render, as a search per node is quadratic in the rows. The first option wins in both maps.
        const optionsByNode = new Map<T, KbqTreeOption<T>>();
        const optionsByValue = new Map<unknown, KbqTreeOption<T>>();

        this.unorderedOptions.forEach((option) => {
            const { data } = option;

            if (data !== undefined && !optionsByNode.has(data)) optionsByNode.set(data, option);

            if (!optionsByValue.has(option.value)) optionsByValue.set(option.value, option);
        });

        this.sortedNodes.forEach((node) => {
            // By node first: nodes do not have to carry distinct values, and a value match would hand every node with
            // the same value the first option holding it.
            const found = optionsByNode.get(node) ?? optionsByValue.get(this.treeControl.getValue(node));

            if (found) {
                orderedOptions.push(found);
            }
        });

        this.renderedOptionsByNode = optionsByNode;
        this.renderedOptions.reset(orderedOptions);
        this.renderedOptions.notifyOnChanges();
        this.consumePendingFocus();
        this.rememberActiveOptionIfUnrendered();

        // The list above is for the server too: an embedding `KbqTreeSelect` reads it for the tags it renders.
        if (this.platform.isBrowser) {
            this.updateScrollSize();
        }
    };

    private getSortedNodes(viewContainer: ViewContainerRef): T[] {
        const array: T[] = [];

        for (let i = 0; i < viewContainer.length; i++) {
            const viewRef = viewContainer.get(i) as any;

            array.push(viewRef.context.$implicit);
        }

        return array;
    }

    private listenToOptionsFocus(): void {
        // Both streams complete with the tree.
        this.optionFocusEvents.subscribe((event) => {
            const option = event.option as KbqTreeOption<T>;
            const index: number = this.renderedOptions.toArray().indexOf(option);

            this.renderedOptions.filter((item) => item.hasFocus).forEach((item) => (item.hasFocus = false));

            if (option.selectAllRow()) {
                this.activeIsSelectAll = true;
                this.activeNode = null;
            } else if (option.data !== undefined) {
                this.activeIsSelectAll = false;

                if (this.activeNode !== option.data) {
                    this.shiftAnchorNode = this.activeNode;
                    this.activeNode = option.data;
                }
            }

            if (this.isValidIndex(index)) {
                this.detachedActiveOption = null;
                this.captureOptionAncestors(option);
                this.keyManager.updateActiveItem(index);
            }
        });

        // Moving the active option blurs the one being left, so an option blur alone does not mean the
        // options lost the focus — and resetting here would drop the active option the key manager has just
        // set, because `KbqTreeOption.hasFocus` is cleared synchronously but only raised a microtask later, so
        // `hasFocusedOption()` reports nothing focused for the whole move. Only a blur of the option the
        // key manager still points at is the focus actually leaving the options.
        //
        // A removed option is remembered during the render, which also restores host focus in browsers that
        // do not blur a removed element. A deferred blur follows its enabled replacement without changing DOM
        // focus, or keeps it as the origin for ArrowLeft. A blur of any other row must not undo newer navigation.
        this.optionBlurEvents.subscribe(({ option }) => {
            const options = this.renderedOptions.toArray();
            const active = this.keyManager.activeItem;
            const isActive = option === active || (!active && option === this.detachedActiveOption);

            if (!isActive) return;

            if (!options.includes(option)) {
                if (this.hasExternalFocus()) {
                    this.detachedActiveOption = null;

                    if (option === active && this.resetFocusedItemOnBlur) {
                        this.keyManager.updateActiveItem(-1);
                        this.changeDetectorRef.markForCheck();
                    }

                    return;
                }

                this.followOrDetachUnrenderedOption(option, options, false);
                this.restoreHostFocus();

                return;
            }

            if (option === active && !this.hasFocusedOption() && this.resetFocusedItemOnBlur) {
                this.detachedActiveOption = null;
                this.keyManager.setActiveItem(-1);
            }
        });
    }

    /**
     * Remembers a removed active option and clears its stale index for every keyboard owner, including tree-select.
     * A render that lists either the active instance or the detached option again drops the memory.
     */
    private rememberActiveOptionIfUnrendered(): void {
        const options = this.renderedOptions.toArray();
        const active = this.keyManager.activeItem;

        if (active && options.includes(active)) {
            this.detachedActiveOption = null;

            return;
        }

        if (this.ownsKeyboard && this.hasExternalFocus()) {
            this.detachedActiveOption = null;

            if (this.isVirtualScroll) {
                this.activeNode = null;
                this.activeIsSelectAll = false;
            }

            if (active && this.resetFocusedItemOnBlur) {
                this.keyManager.updateActiveItem(-1);
                this.changeDetectorRef.markForCheck();
            }

            return;
        }

        if (!active) {
            if (this.detachedActiveOption && this.renderedIndexOfOption(this.detachedActiveOption, options) > -1) {
                this.detachedActiveOption = null;
            }

            return;
        }

        this.followOrDetachUnrenderedOption(active, options, false);

        // Firefox and WebKit do not blur a removed focused row. Restoration belongs here as well as in the blur
        // handler; the body-only guard keeps a legitimate outside or embedded-host focus where it is.
        this.restoreHostFocus();
    }

    /**
     * Utility to ensure all indexes are valid.
     *
     * @param index The index to be checked.
     * @returns True if the index is valid for our list of options.
     */
    private isValidIndex(index: number): boolean {
        return index >= 0 && index < this.renderedOptions.length;
    }

    /** Checks whether any of the options is focused. */
    private hasFocusedOption() {
        return this.renderedOptions.some((option) => option.hasFocus);
    }

    private updateOptionsFocus() {
        this.renderedOptions.filter((option) => option.hasFocus).forEach((option) => (option.hasFocus = false));
    }

    private canDeselectLast(option: KbqTreeOption<T>): boolean {
        return !(
            this.noUnselectLast &&
            this.selectionModel.selected.length === 1 &&
            option.data !== undefined &&
            this.selectionModel.isSelected(option.data)
        );
    }

    private isFocusReceivedFromNestedOption($event?: Event | null) {
        // `focus()` is public, so it can be handed a keyboard or any other event, which has no `relatedTarget`.
        const relatedTarget = ($event as FocusEvent | null | undefined)?.relatedTarget;

        if (!relatedTarget) {
            return false;
        }

        return (relatedTarget as HTMLElement).classList.contains('kbq-tree-option');
    }
}
