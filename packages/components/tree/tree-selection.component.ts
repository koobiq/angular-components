import { FocusMonitor, FocusOrigin } from '@angular/cdk/a11y';
import { Clipboard } from '@angular/cdk/clipboard';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { SelectionModel } from '@angular/cdk/collections';
import { Platform } from '@angular/cdk/platform';
import { DOCUMENT } from '@angular/common';
import {
    AfterContentInit,
    afterNextRender,
    AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    ContentChildren,
    effect,
    ElementRef,
    EmbeddedViewRef,
    EventEmitter,
    forwardRef,
    HostAttributeToken,
    inject,
    Injector,
    Input,
    input,
    IterableDiffer,
    linkedSignal,
    OnDestroy,
    Output,
    output,
    QueryList,
    signal,
    untracked,
    viewChild,
    ViewChild,
    ViewContainerRef,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
    A,
    DOWN_ARROW,
    END,
    ENTER,
    FocusKeyManager,
    getKbqSelectNonArrayValueError,
    getSelectAllState,
    hasModifierKey,
    HOME,
    isCopy,
    isSelectAll,
    isVerticalMovement,
    KBQ_LOCALE_SERVICE,
    kbqGetElementHeight,
    KbqLocaleService,
    KbqPseudoCheckbox,
    KbqPseudoCheckboxState,
    KbqSelectAllAdapter,
    LEFT_ARROW,
    MultipleMode,
    NINE,
    PAGE_DOWN,
    PAGE_UP,
    RIGHT_ARROW,
    ruRULocaleData,
    SPACE,
    TAB,
    toggleSelectAll,
    UP_ARROW,
    Z,
    ZERO
} from '@koobiq/components/core';
import { KBQ_FORM_FIELD } from '@koobiq/components/form-field';
import { merge, Observable, Subject, Subscription } from 'rxjs';
import { AsyncScheduler } from 'rxjs/internal/scheduler/AsyncScheduler';
import { debounceTime, delay } from 'rxjs/operators';
import { FlatTreeControl } from './control/flat-tree-control';
import { KbqTreeNodeOutletContext } from './node';
import { KbqTreeNodeOutlet } from './outlet';
import { KbqTreeNodePadding } from './padding.directive';
import { KbqTreeBase } from './tree-base';
import { KBQ_TREE_OPTION_PARENT_COMPONENT, KbqTreeOption, KbqTreeOptionEvent } from './tree-option.component';
import {
    findAncestorIndex,
    findFirstChildIndex,
    findNextEnabledIndex,
    findNodeIndex,
    findTypeAheadIndex
} from './virtual-scroll';

export const KBQ_SELECTION_TREE_VALUE_ACCESSOR: any = {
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

export class KbqTreeSelectAllEvent<T> {
    constructor(
        public source: KbqTreeSelection,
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
export class KbqTreeCopyEvent<T> {
    constructor(
        public source: KbqTreeSelection,
        public option: T,
        public event?: KeyboardEvent
    ) {}
}

export class KbqTreeNavigationChange<T> {
    constructor(
        public source: KbqTreeSelection,
        public option: T
    ) {}
}

export class KbqTreeSelectionChange<T> {
    constructor(
        public source: KbqTreeSelection,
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
        KbqPseudoCheckbox
    ],
    // `kbqTreeNodePadding` on the "select all" row falls back to level 0 when the option has no `data`,
    // which is exactly where the row belongs: aligned with the root nodes below it.
    template: `
        @if (showSelectAll && isSelectAllRendered) {
            <!-- Every read of selectAllState re-filters the rendered nodes against the data set, and
                 allOptionsSelected is that same walk asking whether the state is "checked" — one read
                 covers all four. -->
            @let selectAllCheckboxState = selectAllState;

            <kbq-tree-option
                class="kbq-tree-option_select-all"
                kbqTreeNodePadding
                [selectAllRow]="true"
                [selectable]="false"
                [class.kbq-selected]="selectAllCheckboxState === 'checked'"
                [attr.role]="'checkbox'"
                [attr.aria-checked]="
                    selectAllCheckboxState === 'indeterminate' ? 'mixed' : selectAllCheckboxState === 'checked'
                "
                (click)="toggleSelectAll()"
            >
                <kbq-pseudo-checkbox [state]="selectAllCheckboxState" />
                {{ selectAllText }}
            </kbq-tree-option>
        }
        <ng-container kbqTreeNodeOutlet />
    `,
    styleUrls: ['./tree-selection.scss', 'tree-tokens.scss'],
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
        '(blur)': 'blur()',
        '(focus)': 'focus($event)',
        '(keydown)': 'onKeyDown($event)',
        '(window:resize)': 'updateScrollSize()'
    },
    exportAs: 'kbqTreeSelection'
})
export class KbqTreeSelection
    extends KbqTreeBase<any>
    implements ControlValueAccessor, AfterContentInit, AfterViewInit, OnDestroy
{
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private scheduler = inject(AsyncScheduler);
    private clipboard = inject(Clipboard, { optional: true });
    private readonly platform = inject(Platform);
    private readonly document = inject(DOCUMENT);

    /** While the tree itself puts DOM focus back on the host after a recycled row took it away. */
    private restoringHostFocus = false;

    /** A written value whose nodes have not reached the tree control yet; re-applied when the data arrives. */
    private unresolvedValue: { value: any } | null = null;
    protected readonly focusMonitor = inject(FocusMonitor);

    /**
     * Whether this tree-selection is rendered inside a select panel (enables option
     * hover-to-focus). Defaults to detecting a wrapping `KbqFormField`, and is forced to `true`
     * by the host `KbqTreeSelect` so hover works even when the tree-select has no form-field
     * wrapper (e.g. the filter-bar pipes render the tree-select bare).
     */
    inSelect = !!inject(KBQ_FORM_FIELD, { optional: true, host: true });

    renderedOptions = new QueryList<KbqTreeOption>();

    keyManager: FocusKeyManager<KbqTreeOption>;

    selectionModel: SelectionModel<any>;

    resetFocusedItemOnBlur: boolean = true;

    multipleMode: MultipleMode | null = null;

    userTabIndex: number | null = null;

    // this parameter used when select has a search field
    optionShouldHoldFocusOnBlur: boolean = false;

    @ViewChild(KbqTreeNodeOutlet, { static: true }) declare nodeOutlet: KbqTreeNodeOutlet;

    /** Reference to the built-in "select all" row, rendered only while `selectAll` is on. */
    readonly selectAllOption = viewChild(KbqTreeOption);

    @ContentChildren(KbqTreeOption) unorderedOptions: QueryList<KbqTreeOption>;

    // TODO: Skipped for migration because:
    //  Class of this input is referenced in the signature of another class.
    @Input() declare treeControl: FlatTreeControl<any>;

    /** `treeControl.dataNodes` the options' checkbox states were last recomputed against. */
    private checkboxSyncedDataNodes: unknown[] | null = null;

    readonly navigationChange = output<KbqTreeNavigationChange<KbqTreeOption>>();

    @Output() readonly selectionChange = new EventEmitter<KbqTreeSelectionChange<KbqTreeOption>>();

    readonly onSelectAll = output<KbqTreeSelectAllEvent<KbqTreeOption>>();

    @Output() readonly onCopy = new EventEmitter<KbqTreeCopyEvent<KbqTreeOption>>();

    private sortedNodes: KbqTreeOption[] = [];

    private lastSyncedDataNodes: readonly any[] | null = null;

    private shiftAnchorNode: any | null = null;

    private activeNode: any | null = null;

    private activeIsSelectAll = false;

    private lastVirtualLeadingCount = 0;

    private pendingFocus: PendingVirtualFocus<any> | null = null;

    private renderedOptionsByNode = new Map<any, KbqTreeOption>();

    private virtualTypeAheadBuffer = '';

    private readonly virtualTypeAheadStream = new Subject<void>();

    // TODO: Skipped for migration because:
    //  Accessor inputs cannot be migrated as they are too complex.
    @Input()
    get autoSelect(): boolean {
        return this._autoSelect;
    }

    set autoSelect(value: boolean) {
        this._autoSelect = coerceBooleanProperty(value);
    }

    private _autoSelect: boolean = true;

    get optionFocusChanges(): Observable<KbqTreeOptionEvent> {
        return merge(...this.renderedOptions.map((option) => option.onFocus));
    }

    get optionBlurChanges(): Observable<KbqTreeOptionEvent> {
        return merge(...this.renderedOptions.map((option) => option.onBlur));
    }

    // TODO: Skipped for migration because:
    //  Accessor inputs cannot be migrated as they are too complex.
    @Input()
    get multiple(): boolean {
        return !!this.multipleMode;
    }

    set multiple(value: boolean | MultipleMode | `${MultipleMode}` | '' | undefined) {
        const mode: MultipleMode | null =
            value === undefined || value === null || value === false
                ? null
                : value === true || value === ''
                  ? MultipleMode.CHECKBOX
                  : (value as MultipleMode);

        if (mode === this.multipleMode) return;

        this.multipleMode = mode;
        this.multipleModeVersion.update((version) => version + 1);

        if (mode === MultipleMode.CHECKBOX) {
            this.autoSelect = false;
            this.noUnselectLast = false;
        }

        if (this.selectionModel && this.selectionModel.isMultipleSelection() !== !!mode) {
            const selected = mode ? this.selectionModel.selected : this.selectionModel.selected.slice(0, 1);

            this.selectionModel = new SelectionModel<any>(!!mode, selected);
            this.bindSelectionModelChanged();
        }

        this.markOptionsForCheck();
    }

    /** Bumped on every `multiple` write so the virtual leading-row effect re-runs. */
    private readonly multipleModeVersion = signal(0);

    // TODO: Skipped for migration because:
    //  Accessor inputs cannot be migrated as they are too complex.
    @Input()
    get noUnselectLast(): boolean {
        return this._noUnselectLast;
    }

    set noUnselectLast(value: boolean) {
        this._noUnselectLast = coerceBooleanProperty(value);
    }

    private _noUnselectLast: boolean = true;

    /** When `true`, a repeated Ctrl/Cmd+A deselects all options. Off by default (Ctrl+A only selects). */
    readonly selectAllToggle = input(false, { transform: booleanAttribute });

    /**
     * Whether letter keys search the tree. Virtual scroll mode only: the non-virtual tree keeps
     * navigating with the key manager's own typeahead.
     */
    readonly typeAheadInput = input(true, { transform: booleanAttribute, alias: 'typeAhead' });

    private readonly typeAheadState = linkedSignal(() => this.typeAheadInput());

    get typeAhead(): boolean {
        return this.typeAheadState();
    }

    set typeAhead(value: boolean) {
        this.typeAheadState.set(value);
    }

    /**
     * Whether to render the "select all" master checkbox above the nodes. Multiple selection only.
     *
     * Enabling it also makes Ctrl/Cmd + A a two-way toggle, so the shortcut and the checkbox never
     * disagree (`selectAllToggle` is implied).
     */
    // Written imperatively by `KbqTreeSelect`, like `autoSelect` and `noUnselectLast`, so it cannot be a
    // signal input; the signal behind it is what keeps the template in step.
    @Input({ transform: booleanAttribute })
    get selectAll(): boolean {
        return this.selectAllEnabled();
    }

    set selectAll(value: boolean) {
        this.selectAllEnabled.set(value);
    }

    private readonly selectAllEnabled = signal(false);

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

    /** Label of the "select all" row. Kept in step with the locale service. */
    protected selectAllText: string = ruRULocaleData.select.selectAll;

    /**
     * Data nodes "select all" acts on, and the ones its checkbox state is derived from.
     *
     * While a filter is active only the rendered nodes qualify — the hidden ones are not what the user
     * is looking at, and selecting them would contradict a master checkbox that can only report on what
     * is on screen. Without a filter the whole data set qualifies, collapsed branches included.
     */
    // `any`, not `unknown`: `treeControl`/`selectionModel` are themselves `any`-typed data-node generics
    // pre-dating this feature (`KbqTreeBase<any>`, `SelectionModel<SelectionModelOption>`), so `unknown`
    // here would only relocate the unsafety into a cast at every call site, not remove it.
    private get selectAllTargets(): any[] {
        // `treeControl` is an `@Input`, so it is still unset on the change-detection pass that sets it:
        // a consumer reading `allOptionsSelected`/`selectAllState` off a template reference — which is
        // exactly how the docs suggest swapping the trigger label — would otherwise get a TypeError
        // before the tree is wired up. Nothing is selectable yet at that point, so an empty set is right.
        if (!this.treeControl) {
            return [];
        }

        const nonSelectableDataNodes = this.renderedOptions
            .filter((option) => option.disabled || !option.selectable())
            .map((option) => option.data);

        const candidates = this.treeControl.filterValue.value?.length
            ? this.isVirtualScroll
                ? this.allNodes
                : this.renderedOptions.map((option) => option.data)
            : (this.treeControl.dataNodes ?? []);

        // The `includes` check comes first on purpose: the "select all" row is itself a non-selectable
        // rendered option with no `data`, and `isDisabled` belongs to the consumer — it must never be
        // handed a node their data source has never seen.
        return candidates.filter(
            (node) => !nonSelectableDataNodes.includes(node) && !this.treeControl.isDisabled(node)
        );
    }

    /** Adapter shared by the master checkbox and the Ctrl/Cmd + A handler, so the two cannot drift apart. */
    private get selectAllAdapter(): KbqSelectAllAdapter<any> {
        return {
            items: this.selectAllTargets,
            isSelectable: () => true,
            isSelected: (node) => this.selectionModel.isSelected(node),
            setSelected: (node, selected) =>
                selected ? this.selectionModel.select(node) : this.selectionModel.deselect(node)
        };
    }

    // TODO: Skipped for migration because:
    //  Accessor inputs cannot be migrated as they are too complex.
    @Input()
    get disabled(): boolean {
        return this._disabled;
    }

    set disabled(rawValue: boolean) {
        const value = coerceBooleanProperty(rawValue);

        if (this._disabled !== value) {
            this._disabled = value;

            this.markOptionsForCheck();
        }
    }

    private _disabled: boolean = false;

    // TODO: Skipped for migration because:
    //  Accessor inputs cannot be migrated as they are too complex.
    @Input()
    get tabIndex(): any {
        return this.disabled ? -1 : this._tabIndex;
    }

    set tabIndex(value: any) {
        this._tabIndex = value;
        this.userTabIndex = value;
    }

    private _tabIndex = 0;

    get showCheckbox(): boolean {
        return this.multipleMode === MultipleMode.CHECKBOX;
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

    private optionFocusSubscription: Subscription | null;

    private optionBlurSubscription: Subscription | null;

    private selectionModelSubscription: Subscription | null = null;

    private readonly localeService? = inject<KbqLocaleService>(KBQ_LOCALE_SERVICE, { optional: true });

    /** Updates locale parameters from the locale service. */
    private updateLocaleParams = () => {
        // Locale data registered by a consumer through `KBQ_LOCALE_DATA`/`addLocale` may predate this key.
        this.selectAllText = this.localeService?.getParams('select')?.selectAll ?? ruRULocaleData.select.selectAll;

        this.changeDetectorRef.markForCheck();
    };

    constructor() {
        const multiple = inject(new HostAttributeToken('multiple'), { optional: true });

        super();

        if (multiple === MultipleMode.CHECKBOX || multiple === MultipleMode.KEYBOARD) {
            this.multipleMode = multiple;
        } else if (multiple !== null) {
            this.multipleMode = MultipleMode.CHECKBOX;
        }

        if (this.multipleMode === MultipleMode.CHECKBOX) {
            this.autoSelect = false;
            this.noUnselectLast = false;
        }

        this.selectionModel = new SelectionModel<any>(this.multiple);

        this.localeService?.changes.pipe(takeUntilDestroyed()).subscribe(this.updateLocaleParams);

        // `unorderedOptions.changes` never fires for the "select all" row — it is a view child — so the
        // rendered list has to be rebuilt whenever the view query resolves or drops it.
        effect(() => {
            this.selectAllOption();

            if (this.renderedOptions) {
                this.updateRenderedOptions();
            }
        });

        // Re-sync the virtual scroll viewport length and slice whenever dynamic `selectAll` changes
        // shift the leading virtual row count by one.
        effect(() => {
            this.selectAllEnabled();
            this.multipleModeVersion();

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

    /** Selects every node "select all" can act on, or deselects them all when they are already selected. */
    protected toggleSelectAll(): void {
        this.selectAllOptions(true);
    }

    ngAfterContentInit(): void {
        if (this.platform.isBrowser) {
            this.unorderedOptions.changes.subscribe(this.updateRenderedOptions);
        }

        this.keyManager = new FocusKeyManager<KbqTreeOption>(this.renderedOptions)
            .withVerticalOrientation(true)
            .withHorizontalOrientation(null);

        this.keyManager.change.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            if (this.keyManager.activeItem) {
                this.emitNavigationEvent(this.keyManager.activeItem);

                // todo need check this logic
                if (this.autoSelect && !this.keyManager.activeItem.disabled) {
                    this.updateOptionsFocus();
                }
            }
        });

        this.keyManager.tabOut.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.allowFocusEscape());

        this.bindSelectionModelChanged();

        this.virtualTypeAheadStream
            .pipe(debounceTime(typeAheadDebounce), takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                const query = this.virtualTypeAheadBuffer;

                this.virtualTypeAheadBuffer = '';

                if (!this.isVirtualScroll || !this.typeAhead || !query) {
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

        this.renderedOptions.changes
            .pipe(delay(0, this.scheduler), takeUntilDestroyed(this.destroyRef))
            .subscribe((options) => {
                this.resetOptions();

                // Check to see if we need to update our tab index
                this.updateTabIndex();

                this.syncSelectionModelToDataNodes();

                const selectedValues = this.multiple ? this.getSelectedValues() : [this.getSelectedValues()];

                options.forEach((option) => {
                    if (selectedValues.includes(option.value)) {
                        option.select(false);
                    } else {
                        option.deselect();
                    }

                    option.markForCheck();
                });
            });
    }

    /** (Re)points the change subscription at the current {@link selectionModel}. */
    private bindSelectionModelChanged(): void {
        this.selectionModelSubscription?.unsubscribe();

        this.selectionModelSubscription = this.selectionModel.changed
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.unresolvedValue = null;

                this.onChange(this.getSelectedValues());

                this.renderedOptions.notifyOnChanges();
            });
    }

    ngAfterViewInit(): void {
        this.focusMonitor.monitor(this.elementRef, true);
    }

    ngOnDestroy(): void {
        super.ngOnDestroy();

        this.virtualTypeAheadStream.complete();
        this.pendingFocus = null;
        this.selectionModelSubscription?.unsubscribe();
        this.selectionModelSubscription = null;

        this.focusMonitor.stopMonitoring(this.elementRef);
    }

    focus($event?: Event | null): void {
        if (this.restoringHostFocus) return;

        if (
            (!this.isVirtualScroll && this.renderedOptions.length === 0) ||
            (this.isVirtualScroll && this.allNodes.length === 0 && !this.showSelectAll) ||
            this.isFocusReceivedFromNestedOption($event as FocusEvent)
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

        const isDisabled = (node: any) => this.isVirtualNodeDisabled(node);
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

    highlightSelectedOption(): void {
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

        this.renderedOptions.find((item) => item.data === this.selectionModel.selected[0])?.focus();
    }

    blur() {
        if (!this.hasFocusedOption()) {
            this.pendingFocus = null;
            this.virtualTypeAheadBuffer = '';
        }

        if (!this.hasFocusedOption() && this.resetFocusedItemOnBlur) {
            this.keyManager.setActiveItem(-1);
        }

        this.onTouched();
        this.changeDetectorRef.markForCheck();
    }

    onKeyDown(event: KeyboardEvent): void {
        if (this.isVirtualScroll && this.handleVirtualKeydown(event)) {
            return;
        }

        this.keyManager.setFocusOrigin('keyboard');
        const keyCode = event.keyCode;

        if ([SPACE, LEFT_ARROW, RIGHT_ARROW].includes(keyCode) || isVerticalMovement(event)) {
            event.preventDefault();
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
        } else if (keyCode === LEFT_ARROW && this.keyManager.activeItem) {
            const activeItem = this.keyManager.activeItem;

            if (activeItem.isExpandable && activeItem.isExpanded) {
                this.treeControl.collapse(activeItem.data as KbqTreeOption);
            } else {
                this.setActiveParentOption(activeItem);
            }

            return;
        } else if (keyCode === RIGHT_ARROW && this.keyManager.activeItem?.isExpandable) {
            this.treeControl.expand(this.keyManager.activeItem.data as KbqTreeOption);

            return;
        } else if (keyCode === DOWN_ARROW) {
            this.keyManager.setNextItemActive();
        } else if (keyCode === UP_ARROW) {
            this.keyManager.setPreviousItemActive();
        } else if ([SPACE, ENTER].includes(keyCode)) {
            this.toggleFocusedOption();

            return;
        } else if (keyCode === HOME) {
            this.keyManager.setFirstItemActive();
        } else if (keyCode === END) {
            this.keyManager.setLastItemActive();
        } else if (keyCode === PAGE_UP) {
            this.keyManager.setPreviousPageItemActive();
        } else if (keyCode === PAGE_DOWN) {
            this.keyManager.setNextPageItemActive();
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

    setSelectedOptionsByKey(option: KbqTreeOption, shiftKey: boolean, ctrlKey: boolean): void {
        if (shiftKey && this.multiple) {
            this.selectActiveOptions();

            this.emitChangeEvent(option);
        } else if (ctrlKey) {
            if (!this.canDeselectLast(option)) {
                return;
            }
        } else if (this.autoSelect && option.selectable()) {
            this.selectionModel.clear();
            this.selectionModel.toggle(option.data);

            this.emitChangeEvent(option);
        }
    }

    /** @docs-private */
    isActiveOption(option: KbqTreeOption): boolean {
        return this.keyManager?.activeItem === option || (this.activeIsSelectAll && option.selectAllRow());
    }

    /** @docs-private */
    setSelectedOptionsByClick(option: KbqTreeOption, shiftKey: boolean, ctrlKey: boolean): void {
        if (option.disabled || !option.selectable()) {
            return;
        }

        this.pendingFocus = null;

        if (!shiftKey && !ctrlKey) {
            this.keyManager.setActiveItem(option);
            this.shiftAnchorNode = option.data;
            this.activeNode = option.data;
            this.activeIsSelectAll = false;
        }

        if (shiftKey && this.multiple) {
            this.selectActiveOptions(option);
            this.activeNode = option.data;
            this.activeIsSelectAll = false;
        } else if (ctrlKey) {
            if (!this.canDeselectLast(option)) {
                return;
            }

            this.selectionModel.toggle(option.data);
            this.keyManager.setActiveItem(option);
            this.shiftAnchorNode = option.data;
            this.activeNode = option.data;
            this.activeIsSelectAll = false;
        } else if (this.autoSelect) {
            this.selectionModel.clear();
            this.selectionModel.toggle(option.data);
        } else {
            this.selectionModel.toggle(option.data);
        }

        this.emitChangeEvent(option);
    }

    protected selectActiveOptions(targetOption?: KbqTreeOption): void {
        if (!this.isVirtualScroll) {
            const options = this.renderedOptions.toArray();

            let fromIndex = this.keyManager.previousActiveItemIndex;
            let toIndex = (this.keyManager.previousActiveItemIndex = this.keyManager.activeItemIndex);

            const selectedOptionState = options[fromIndex]?.selected;

            if (toIndex === fromIndex || fromIndex === -1) {
                if (options[toIndex]?.selectable()) {
                    options[toIndex].toggle();
                }

                return;
            }

            if (fromIndex > toIndex) {
                [fromIndex, toIndex] = [toIndex, fromIndex];
            }

            options
                .slice(fromIndex, toIndex + 1)
                .filter((item) => !item.disabled && item.selectable())
                .forEach((renderedOption) => {
                    if (!selectedOptionState && this.noUnselectLast && this.selectionModel.selected.length === 1) {
                        return;
                    }

                    renderedOption.setSelected(selectedOptionState);
                });

            return;
        }

        const activeOption = targetOption ?? this.keyManager.activeItem;
        const targetNode = activeOption?.data ?? this.activeNode;

        if (targetNode === undefined || targetNode === null) {
            return;
        }

        const getValue = (node: any) => this.treeControl.getValue(node);
        const toIndex = findNodeIndex(this.allNodes, targetNode, getValue);

        if (toIndex === -1) {
            return;
        }

        const anchorCandidate = this.shiftAnchorNode ?? this.activeNode;
        const anchorIndex = anchorCandidate !== null ? findNodeIndex(this.allNodes, anchorCandidate, getValue) : -1;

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

    private applyRangeSelection(nodes: any[], selectedOptionState: boolean): void {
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

    setFocusedOption(option: KbqTreeOption): void {
        this.keyManager.setActiveItem(option);
    }

    toggleFocusedOption(): void {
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

    renderNodeChanges(
        data: KbqTreeOption[],
        dataDiffer: IterableDiffer<KbqTreeOption> = this.dataDiffer,
        viewContainer: ViewContainerRef = this.nodeOutlet.viewContainer,
        parentData?: KbqTreeOption
    ): boolean {
        const changed = super.renderNodeChanges(data, dataDiffer, viewContainer, parentData);

        this.sortedNodes = this.getSortedNodes(viewContainer);
        this.lastVirtualLeadingCount = this.virtualLeadingItemsCount;

        this.nodeOutlet.changeDetectorRef.detectChanges();

        if (this.isVirtualScroll) {
            this.updateRenderedOptions();
            this.updateTabIndex();

            if (changed) {
                afterNextRender(() => this.changeDetectorRef.markForCheck(), { injector: this.injector });
            }
        }

        this.scheduleCheckboxSync();

        return changed;
    }

    /**
     * Recomputes every option's checkbox state after `dataNodes` is replaced, which moves the descendants a branch
     * counts: no selection change follows to do it. A microtask later, as a flat data source assigns `dataNodes` only
     * after it emits.
     */
    private scheduleCheckboxSync(): void {
        Promise.resolve().then(() => {
            const dataNodes = this.treeControl?.dataNodes ?? null;

            if (this.destroyRef.destroyed || dataNodes === this.checkboxSyncedDataNodes) return;

            this.checkboxSyncedDataNodes = dataNodes;
            this.unorderedOptions?.forEach((option) => option.markForCheck());
        });
    }

    emitNavigationEvent(option: KbqTreeOption): void {
        this.navigationChange.emit(new KbqTreeNavigationChange(this, option));
    }

    emitChangeEvent(option: KbqTreeOption): void {
        this.selectionChange.emit(new KbqTreeSelectionChange(this, option, [option]));
    }

    /**
     * Function for handling the combination Ctrl + A (select all). By default, the internal handler is used,
     * which toggles the selection of all non-disabled, selectable options.
     */
    @Input()
    get selectAllHandler() {
        return this._selectAllHandler;
    }

    set selectAllHandler(fn: (event: KeyboardEvent, tree: KbqTreeSelection) => void) {
        if (typeof fn !== 'function') {
            throw Error('`selectAllHandler` must be a function.');
        }

        this._selectAllHandler = fn;
    }

    private _selectAllHandler(event: KeyboardEvent, tree: KbqTreeSelection): void {
        event.preventDefault();

        tree.selectAllOptions();
    }

    selectAllOptions(allowDeselect: boolean = this.selectAll || this.selectAllToggle()): void {
        // The row's own `(click)` and the Ctrl/Cmd + A shortcut both funnel through here, so this is the
        // single place to refuse acting while the whole tree is disabled — mirrors the guard every other
        // row already gets via `KbqTreeOption.selectViaInteraction()`.
        if (this.disabled) return;

        // Selection is applied at the data-node level (incl. collapsed/non-rendered nodes unless a filter
        // is active), while the emitted events carry the selectable rendered options.
        const selectableOptions = this.renderedOptions.filter((option) => !option.disabled && option.selectable());

        // `toggleSelectAll` returns the data nodes whose selection actually flipped — the source of
        // truth, unlike the cached `option.selected` which lags until change detection.
        const changed = toggleSelectAll(this.selectAllAdapter, { allowDeselect });

        const changedData = new Set(changed);
        const changedOptions = selectableOptions.filter((option) => changedData.has(option.data));

        // Skip `selectionChange` on a no-op (e.g. Ctrl+A while everything is already selected and
        // `allowDeselect` is off) so `KbqTreeSelectionChange.option` is never `undefined`.
        if (changedOptions.length > 0) {
            this.selectionChange.emit(new KbqTreeSelectionChange(this, changedOptions[0], changedOptions));
        }

        this.onSelectAll.emit(new KbqTreeSelectAllEvent(this, selectableOptions));
    }

    copyActiveOption(event: KeyboardEvent): void {
        if (!this.keyManager.activeItem) return;

        const option = this.keyManager.activeItem;

        option.preventBlur = true;

        if (this.onCopy.observed) {
            this.onCopy.emit(new KbqTreeCopyEvent(this, this.keyManager.activeItem as KbqTreeOption, event));
        } else {
            this.onCopyDefaultHandler();

            event.preventDefault();
        }

        option.preventBlur = false;
    }

    writeValue(value: any): void {
        if (this.multiple && value && !Array.isArray(value)) {
            throw getKbqSelectNonArrayValueError();
        }

        this.applyWrittenValue(value);
    }

    /** Selects the nodes of a value the form wrote, and keeps the value for the data still to come if any is missing. */
    private applyWrittenValue(value: any): void {
        if (value) {
            this.setOptionsFromValues(this.multiple ? value : [value]);
        } else {
            this.selectionModel.clear();
        }

        this.unresolvedValue = (this.multiple ? value : [value])?.some((item) => !this.treeControl.hasValue(item))
            ? { value }
            : null;

        if (this.isVirtualScroll && this.selectionModel.selected.length > 0) {
            this.scrollToSelected();
        }
    }

    /** `View -> model callback called when value changes` */
    onChange: (value: any) => void = () => {};

    registerOnChange(fn: (value: any) => void): void {
        this.onChange = fn;
    }

    /** `View -> model callback called when select has been touched` */
    onTouched = () => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    registerOnTouched(fn: () => {}): void {
        this.onTouched = fn;
    }

    /**
     * Sets the disabled state of the control. Implemented as a part of ControlValueAccessor.
     */
    setDisabledState(isDisabled: boolean): void {
        this._disabled = isDisabled;
        this.changeDetectorRef.markForCheck();
    }

    setOptionsFromValues(values: any[]): void {
        this.selectionModel.clear();

        const valuesToSelect = values.reduce((result, value) => {
            return this.treeControl.hasValue(value) ? [...result, this.treeControl.hasValue(value)] : [...result];
        }, []);

        this.selectionModel.select(...valuesToSelect);
    }

    /**
     * Rebinds orphan node references in selectionModel to current treeControl.dataNodes by value.
     * Needed after dataSource.data is replaced — selectionModel holds references to old node
     * objects, but options render with new ones, so toggle()/isSelected() break on identity.
     */
    private syncSelectionModelToDataNodes(): void {
        const currentNodes = this.treeControl.dataNodes;

        // Fast path: dataNodes ref hasn't changed since last sync → orphans impossible.
        // Skips work on filter / expand / selection-toggle re-renders where data ref is stable.
        if (currentNodes === this.lastSyncedDataNodes) return;
        this.lastSyncedDataNodes = currentNodes;

        if (this.unresolvedValue) {
            this.applyWrittenValue(this.unresolvedValue.value);

            return;
        }

        if (this.selectionModel.isEmpty() || !currentNodes?.length) return;

        const selected = this.selectionModel.selected;
        const currentNodesSet = new Set<any>(currentNodes);

        let hasOrphans = false;

        for (const node of selected) {
            if (!currentNodesSet.has(node)) {
                hasOrphans = true;
                break;
            }
        }

        if (!hasOrphans) return;

        const reconciled = selected.map((node) => {
            if (currentNodesSet.has(node)) return node;

            const replacement = this.treeControl.hasValue(this.treeControl.getValue(node));

            return replacement ?? node;
        });

        this.selectionModel.setSelection(...reconciled);
    }

    getSelectedValues(): any[] {
        const selectedValues = this.selectionModel.selected.map((selected) => this.treeControl.getValue(selected));

        return this.multiple ? selectedValues : selectedValues[0];
    }

    getItemHeight(): number {
        return this.renderedOptions.first ? this.renderedOptions.first.getHeight() : 0;
    }

    setStateChildren(option: KbqTreeOption, state: boolean) {
        const valuesToChange = this.treeControl.getDescendants(option.data);

        if (state) {
            this.selectionModel.select(...valuesToChange);
        } else {
            this.selectionModel.deselect(...valuesToChange);
        }
    }

    private onCopyDefaultHandler(): void {
        this.clipboard?.copy(this.keyManager.activeItem!.value);
    }

    /**
     * Moves focus to the closest enabled ancestor of the active option — ArrowLeft on a leaf, on an
     * already-collapsed node, or on a node whose toggle is disabled.
     *
     * Ancestors are resolved against `renderedOptions` rather than `treeControl.dataNodes`: every
     * ancestor of a visible option is itself visible, options are rendered depth-first, and these are
     * the indices `keyManager` navigates — so the walk starts from `keyManager.activeItemIndex`.
     * Scanning backwards, the first option with a smaller level is the parent.
     *
     * A disabled option cannot take focus (`KbqTreeOption.focus` refuses it), so the walk steps over a
     * disabled ancestor and narrows `level` to that ancestor's level. Without narrowing, the scan would
     * continue against the original level and land on a preceding sibling of the parent.
     */
    private setActiveParentOption(activeOption: KbqTreeOption): void {
        const options = this.renderedOptions.toArray();

        let level = activeOption.level;

        for (let index = this.keyManager.activeItemIndex - 1; index >= 0; index--) {
            const option = options[index];

            if (option.level >= level) {
                continue;
            }

            if (!option.disabled) {
                this.keyManager.setActiveItem(index);

                return;
            }

            level = option.level;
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
            } else {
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

        return findNodeIndex(this.allNodes, this.activeNode, (node) => this.treeControl.getValue(node));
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
        renderedOption?: KbqTreeOption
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

    private isVirtualNodeDisabled(node: any): boolean {
        return this.renderedOptionsByNode.get(node)?.disabled ?? (this.disabled || this.treeControl.isDisabled(node));
    }

    private isVirtualNodeExpandable(node: any): boolean {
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

    private findVirtualNodeIndex(node: any): number {
        return findNodeIndex(this.allNodes, node, (item) => this.treeControl.getValue(item));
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
        option: KbqTreeOption,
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

        pending.activations.forEach(() => this.toggleFocusedOption());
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

    private updateTabIndex(): void {
        this._tabIndex = this.renderedOptions.length === 0 ? -1 : 0;
    }

    private updateRenderedOptions = () => {
        const orderedOptions: KbqTreeOption[] = [];
        const optionsByNode = new Map<any, KbqTreeOption>();

        // The "select all" row is rendered by this component's own template — it is the first thing on
        // screen and has to lead the list the key manager navigates.
        const selectAllOption = this.selectAllOption();

        if (selectAllOption) {
            orderedOptions.push(selectAllOption);
        }

        if (this.isVirtualScroll) {
            // Read the outlet itself rather than a content query: recycled virtual rows leave the query
            // one change detection behind, and the key manager has to mirror what is actually on screen.
            const viewContainer = this.nodeOutlet.viewContainer;

            for (let i = 0; i < viewContainer.length; i++) {
                const view = viewContainer.get(i) as EmbeddedViewRef<KbqTreeNodeOutletContext<any>>;
                const option = this.getNodeByContext(view.context) as KbqTreeOption | null;

                if (!option || option.selectAllRow()) continue;

                orderedOptions.push(option);

                const { data } = option;

                if (data !== undefined && !optionsByNode.has(data)) optionsByNode.set(data, option);
            }
        } else {
            this.sortedNodes.forEach((node) => {
                const found = this.unorderedOptions.find((option) => option.value === this.treeControl.getValue(node));

                if (found) {
                    orderedOptions.push(found);

                    if (!optionsByNode.has(node)) {
                        optionsByNode.set(node, found);
                    }
                }
            });
        }

        const previousActive = this.keyManager?.activeItem ?? null;

        this.renderedOptionsByNode = optionsByNode;
        this.renderedOptions.reset(orderedOptions);
        this.renderedOptions.notifyOnChanges();

        // A recycled virtual row can take the active option's view away: follow the node to the option now
        // rendering it, detach the stale active row, and put DOM focus on the host if the row owned it.
        if (previousActive && !orderedOptions.includes(previousActive)) {
            if (this.hasExternalFocus()) {
                if (this.resetFocusedItemOnBlur) {
                    this.keyManager.updateActiveItem(-1);
                    this.changeDetectorRef.markForCheck();
                }
            } else {
                const standIn = previousActive.data !== undefined ? optionsByNode.get(previousActive.data) : undefined;

                if (standIn && !standIn.disabled) {
                    this.keyManager.updateActiveItem(standIn);
                } else {
                    this.keyManager.updateActiveItem(-1);
                }

                this.changeDetectorRef.markForCheck();
                this.restoreHostFocus();
            }
        }

        this.consumePendingFocus();

        this.updateScrollSize();
    };

    private getSortedNodes(viewContainer: ViewContainerRef) {
        const array: KbqTreeOption[] = [];

        for (let i = 0; i < viewContainer.length; i++) {
            const viewRef = viewContainer.get(i) as any;

            array.push(viewRef.context.$implicit);
        }

        return array;
    }

    private allowFocusEscape() {
        if (this._tabIndex !== -1) {
            this._tabIndex = -1;

            setTimeout(() => {
                this._tabIndex = this.userTabIndex || 0;
                this.changeDetectorRef.markForCheck();
            });
        }
    }

    private resetOptions() {
        this.dropSubscriptions();
        this.listenToOptionsFocus();
    }

    private dropSubscriptions() {
        if (this.optionFocusSubscription) {
            this.optionFocusSubscription.unsubscribe();
            this.optionFocusSubscription = null;
        }

        if (this.optionBlurSubscription) {
            this.optionBlurSubscription.unsubscribe();
            this.optionBlurSubscription = null;
        }
    }

    private listenToOptionsFocus(): void {
        this.optionFocusSubscription = this.optionFocusChanges.subscribe((event) => {
            const option = event.option as KbqTreeOption;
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
                this.keyManager.updateActiveItem(index);
            }
        });

        this.optionBlurSubscription = this.optionBlurChanges.subscribe(() => this.blur());
    }

    /**
     * Utility to ensure all indexes are valid.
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

    private markOptionsForCheck() {
        this.renderedOptions.forEach((option) => option.markForCheck());
    }

    private updateOptionsFocus() {
        this.renderedOptions.filter((option) => option.hasFocus).forEach((option) => (option.hasFocus = false));
    }

    private canDeselectLast(option: KbqTreeOption): boolean {
        return !(
            this.noUnselectLast &&
            this.selectionModel.selected.length === 1 &&
            option.data !== undefined &&
            this.selectionModel.isSelected(option.data)
        );
    }

    private isFocusReceivedFromNestedOption($event: FocusEvent) {
        if (!$event || !$event.relatedTarget) {
            return false;
        }

        return ($event.relatedTarget as HTMLElement).classList.contains('kbq-tree-option');
    }
}
