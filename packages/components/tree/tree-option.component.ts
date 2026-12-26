import type { FocusOrigin } from '@angular/cdk/a11y';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import type { SelectionModel } from '@angular/cdk/collections';
import { ENTER, SPACE } from '@angular/cdk/keycodes';
import { _getFocusedElementPierceShadowDom } from '@angular/cdk/platform';
import {
    type AfterContentInit,
    afterNextRender,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    contentChild,
    DestroyRef,
    type DoCheck,
    type ElementRef,
    EnvironmentInjector,
    EventEmitter,
    inject,
    InjectionToken,
    Injector,
    input,
    linkedSignal,
    NgZone,
    type OnInit,
    output,
    type QueryList,
    Renderer2,
    signal,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { type Observable, Subject } from 'rxjs';
import {
    hasModifierKey,
    KBQ_OPTION_ACTION_PARENT,
    KBQ_OPTION_TITLE,
    KBQ_TITLE_TEXT_REF,
    KbqActionContainer,
    kbqFocusAndReveal,
    kbqFocusOptionActionOnTab,
    kbqGetElementHeight,
    KbqOptionActionComponent,
    KbqPseudoCheckbox,
    type KbqPseudoCheckboxState,
    KbqTestId,
    type KbqTitleTextRef
} from '@koobiq/components/core';
import { KbqDropdownTrigger } from '@koobiq/components/dropdown';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import type { FlatTreeControl } from './control/flat-tree-control';
import { type KbqTreeNodeToggleBaseDirective, KbqTreeNodeToggleComponent, KbqTreeNodeToggleDirective } from './toggle';
import { type KbqTreeBase, KbqTreeNode } from './tree-base';

export interface KbqTreeOptionEvent {
    option: KbqTreeOption;
}

/**
 * The part of the tree an option talks to.
 *
 * Declared as an interface rather than as `KbqTreeSelection` so the token stays free of a circular
 * import, and so anything embedding options only has to provide these members.
 */
export interface KbqTreeOptionParent<T = any> {
    /** Whether the whole tree is disabled. */
    disabled: boolean;
    /** Whether more than one option can be selected at a time. */
    multiple: boolean;
    /** Whether the options render a checkbox. */
    showCheckbox: boolean;
    /** Whether the tree is rendered inside a select panel, which makes hovering an option focus it. */
    inSelect: boolean;
    /** Whether an option keeps focus while the tree loses it, as a select with a search field needs. */
    optionShouldHoldFocusOnBlur: boolean;
    /** State of the tree-level "select all" checkbox. */
    selectAllState: KbqPseudoCheckboxState;
    treeControl: FlatTreeControl<T>;
    selectionModel: SelectionModel<T>;
    unorderedOptions: QueryList<KbqTreeOption<T>>;
    setSelectedOptionsByClick(option: KbqTreeOption<T>, shiftKey: boolean, ctrlKey: boolean): void;
    /** Called when an option takes focus. */
    reportOptionFocus?(event: KbqTreeOptionEvent): void;
    /** Called when an option loses focus. */
    reportOptionBlur?(event: KbqTreeOptionEvent): void;
    /** Whether the given option is the tree's currently active option. */
    isActiveOption?(option: KbqTreeOption<T>): boolean;
}

/** Injection token used to provide the parent component to options. */
export const KBQ_TREE_OPTION_PARENT_COMPONENT: InjectionToken<KbqTreeOptionParent> = new InjectionToken(
    'KBQ_TREE_OPTION_PARENT_COMPONENT'
);

/** Represents a change event for a tree option. */
export class KbqTreeOptionChange {
    constructor(
        /** The tree option that has been modified or selected. */
        public source: KbqTreeOption
    ) {}
}

let uniqueIdCounter: number = 0;

/** What the tree control's predicates say about a row, as its host bindings show it. */
interface TreeOptionPredicates {
    disabled: boolean;
    /** `aria-expanded`: whether a branch is expanded, `null` on a leaf. */
    expanded: boolean | null;
}

const samePredicates = (a: TreeOptionPredicates, b: TreeOptionPredicates): boolean =>
    a.disabled === b.disabled && a.expanded === b.expanded;

@Component({
    selector: 'kbq-tree-option',
    imports: [
        KbqPseudoCheckbox,
        KbqActionContainer,
        KbqTestId
    ],
    templateUrl: './tree-option.html',
    styleUrls: ['./tree-option.scss', './tree-tokens.scss'],
    providers: [
        { provide: KbqTreeNode, useExisting: KbqTreeOption },
        { provide: KBQ_OPTION_TITLE, useValue: true },
        { provide: KBQ_TITLE_TEXT_REF, useExisting: KbqTreeOption },
        { provide: KBQ_OPTION_ACTION_PARENT, useExisting: KbqTreeOption }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-tree-option',
        // The "select all" row is a treeitem too: `role="checkbox"` would be an invalid child of
        // `role="tree"`, and `aria-checked` already carries its state.
        role: 'treeitem',
        '[class.kbq-tree-option_multiple]': 'tree.multiple',
        '[class.kbq-selected]': 'selected',
        '[class.kbq-focused]': 'hasFocus',
        '[class.kbq-disabled]': 'checkedDisabled',
        '[class.kbq-action-button-focused]': 'actionButton()?.active',
        '[attr.id]': 'id',
        '[attr.tabindex]': '-1',
        '[attr.aria-disabled]': 'checkedDisabled || null',
        '[attr.aria-expanded]': 'ariaExpanded',
        // `aria-level` comes from `KbqTreeNode`: a second binding here would read `level` twice.
        '[attr.aria-checked]': 'ariaChecked',
        '[attr.aria-selected]': 'ariaSelected',
        '(focusin)': 'focus()',
        '(blur)': 'blur()',
        '(click)': 'selectViaInteraction($event)',
        '(keydown)': 'onKeydown($event)'
    },
    exportAs: 'kbqTreeOption'
})
export class KbqTreeOption<T = any>
    extends KbqTreeNode<T>
    implements OnInit, AfterContentInit, DoCheck, KbqTitleTextRef
{
    private changeDetectorRef = inject(ChangeDetectorRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly destroyRef = inject(DestroyRef);
    private readonly ngZone = inject(NgZone);
    private readonly renderer = inject(Renderer2);

    private readonly focusEvents = new Subject<KbqTreeOptionEvent>();
    private readonly blurEvents = new Subject<KbqTreeOptionEvent>();

    // Intersected with the rendering base because `KbqTreeNode` resolves its level and expansion state
    // through it; the option itself only ever touches the `KbqTreeOptionParent` half.
    override tree: KbqTreeOptionParent<T> & KbqTreeBase<T>;

    /** Emits when the option takes focus. */
    readonly onFocus: Observable<KbqTreeOptionEvent> = this.focusEvents.asObservable();

    /** Emits when the option loses focus. */
    readonly onBlur: Observable<KbqTreeOptionEvent> = this.blurEvents.asObservable();
    readonly checkboxThirdState = input<boolean>(false);

    /** @docs-private */
    readonly viewValueInput = input<string | undefined>(undefined, { alias: 'viewValue' });

    /** @docs-private */
    readonly disabledInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    private readonly titleContainer = viewChild<ElementRef<HTMLElement>>('kbqTitleContainer');
    readonly toggleElementDirective = contentChild(KbqTreeNodeToggleDirective);
    readonly toggleElementComponent = contentChild(KbqTreeNodeToggleComponent);
    readonly pseudoCheckbox = contentChild(KbqPseudoCheckbox);
    readonly actionButton = contentChild(KbqOptionActionComponent);
    private readonly tooltipTriggerQuery = contentChild(KbqTooltipTrigger);
    private readonly dropdownTriggerQuery = contentChild(KbqDropdownTrigger);

    /**
     * Toggle applied to the option itself, which turns the whole row — padding included — into one.
     * A content query sees only projected toggles, so this one is resolved through the element's own injector.
     * Set in `ngOnInit`: the toggle injects `KbqTreeNode`, which this option provides, so asking for it while
     * the option is still being created reads as a dependency cycle.
     */
    private hostToggle: KbqTreeNodeToggleBaseDirective<T> | null = null;
    private _value: any;

    preventBlur: boolean = false;

    /**
     * `disabled` as of the last check, which the host bindings read: the tree control's `isDisabled` predicate gives
     * no notice of a change and may be costly, so a check asks it once.
     */
    protected checkedDisabled = false;

    /**
     * What the tree control's `isDisabled` and `isExpandable` say about the row. Derived, so a predicate reading a
     * signal brings the row back once that signal changes; `ngDoCheck` sets it on every check for one reading plain
     * state. Read by a single host binding, see `ariaExpanded`.
     */
    private readonly predicates = linkedSignal(() => this.resolvePredicates(), { equal: samePredicates });

    /**
     * Whether the option can be selected by user interaction (click, keyboard, select all).
     * A non-selectable option remains focusable, navigable and expandable.
     * Programmatic selection (`setSelected`, `select`, value accessor) is not affected.
     * Options that are not rendered (e.g. collapsed or scrolled out of a virtual viewport) are not checked by "select all" or range selection; express off-screen disabled state through `FlatTreeControl.isDisabled`.
     */
    readonly selectable = input<boolean, unknown>(true, { transform: booleanAttribute });

    /**
     * Whether this option is the tree's "select all" row rather than a rendered data node.
     *
     * Such a row has no `data`, so everything that would resolve the option against the tree control
     * (`getValue`, `isDisabled`, `isExpandable`, descendants) is skipped — those accessors belong to the
     * consumer and must never be handed a node their data source has never seen. Its checkbox state and
     * selection are driven from the outside instead.
     *
     * @docs-private
     */
    readonly selectAllRow = input<boolean, unknown>(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly showCheckboxInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'showCheckbox',
        transform: booleanAttribute
    });

    /** Emits whenever the selected state of the option changes. */
    readonly selectionChange = output<KbqTreeOptionChange>();

    /** @deprecated Use `selectionChange` instead. Will be removed in 22.0.0. */
    readonly onSelectionChange = output<KbqTreeOptionChange>({ alias: 'onSelectionChange' });

    // Values of the ARIA host bindings as of the last check, resolved by `ngDoCheck`.
    private checkedAriaSelected: boolean | null = null;
    private checkedSelectAllState: string | null = null;
    private checkedCheckboxRow = false;
    private readonly selectedState = signal(false);
    private _id = `kbq-tree-option-${uniqueIdCounter++}`;
    private readonly focused = signal(false);

    // Raised from reporting a focus until `hasFocus` is: `kbqFocusAndReveal` fires `focusin` synchronously, and its
    // listener calls back into `focus()` while `hasFocus` is still false.
    private focusReported = false;
    private readonly checkbox = signal<KbqPseudoCheckboxState>('unchecked');

    // Not an `output()`: `KbqTreeSelect` merges this stream with rxjs, which an `OutputEmitterRef`
    // cannot feed without wrapping every call site in `outputToObservable`.
    readonly userInteraction = new EventEmitter<void>();

    /** Container of the option text, measured by `kbq-title`. */
    get parentTextElement(): ElementRef<HTMLElement> | undefined {
        return this.titleContainer();
    }

    // Same element as `parentTextElement` — `.kbq-option-text` clips the text, so it is measured against itself.
    get textElement(): ElementRef<HTMLElement> | undefined {
        return this.parentTextElement;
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

    get externalPseudoCheckbox(): boolean {
        return !!this.pseudoCheckbox();
    }

    get value(): any {
        return this._value;
    }

    set value(value: any) {
        this._value = value;
    }

    /** Whether the option is disabled: through its own input, the tree, or the tree control's `isDisabled`. */
    get disabled(): boolean {
        const { data } = this;

        if (this.selectAllRow() || data === undefined) {
            return this.disabledInput() || this.tree.disabled;
        }

        return this.disabledInput() || this.tree.disabled || this.tree.treeControl.isDisabled(data);
    }

    /** Whether the option renders a pseudo-checkbox. Falls back to the tree's own mode until bound. */
    get showCheckbox(): boolean {
        return this.showCheckboxInput() ?? this.tree.showCheckbox;
    }

    get selected(): boolean {
        return this.selectedState();
    }

    set selected(value: boolean) {
        const isSelected = coerceBooleanProperty(value);

        if (isSelected !== this.selectedState()) {
            this.setSelected(isSelected);
        }
    }

    get id(): string {
        return this._id;
    }

    /** The displayed value used by type-ahead. Falls back to the text of the option. */
    get viewValue(): string {
        return this.viewValueInput() || (this.getHostElement().textContent || '').trim();
    }

    get hasFocus(): boolean {
        return this.focused();
    }

    set hasFocus(value: boolean) {
        this.focused.set(value);
    }

    get isExpandable(): boolean {
        const { data } = this;

        if (this.selectAllRow() || data === undefined) {
            return false;
        }

        return this.isToggleOperable() && this.tree.treeControl.isExpandable(data);
    }

    /** The "select all" row sits above the tree at root depth; `getLevel` has no node to resolve for it. */
    override get level(): number {
        return this.selectAllRow() ? 0 : super.level;
    }

    /** The "select all" row is not a sibling of data nodes, so it carries no `aria-posinset`. */
    protected override get ariaPosInSet(): number | null {
        return this.selectAllRow() ? null : super.ariaPosInSet;
    }

    /** The "select all" row is not a sibling of data nodes, so it carries no `aria-setsize`. */
    protected override get ariaSetSize(): number | null {
        return this.selectAllRow() ? null : super.ariaSetSize;
    }

    get toggleElement(): KbqTreeNodeToggleBaseDirective<T> | undefined {
        return this.toggleElementComponent() || this.toggleElementDirective() || this.hostToggle || undefined;
    }

    /**
     * Toggle the row itself carries, which makes the whole row its activation target.
     *
     * @docs-private
     */
    get rowToggle(): KbqTreeNodeToggleBaseDirective<T> | undefined {
        return this.hostToggle ?? undefined;
    }

    get isToggleInDefaultPlace(): boolean {
        return !!(this.toggleElementDirective() || this.toggleElementComponent());
    }

    get checkboxState(): KbqPseudoCheckboxState {
        return this.checkbox();
    }

    set checkboxState(value: KbqPseudoCheckboxState) {
        this.checkbox.set(value);
    }

    /**
     * `aria-expanded` of the row as of the last check, reported for every branch and omitted on a leaf.
     *
     * Deliberately not `isExpandable`, which also asks whether the toggle is operable: filtering
     * disables every toggle while leaving the matched branches expanded, and a branch that stops
     * reporting `aria-expanded` is announced as a leaf while its children are on screen.
     */
    protected get ariaExpanded(): boolean | null {
        // The one tracked read of `predicates`, which subscribes the row to the signals the predicates read: the
        // other bindings read the snapshot `ngDoCheck` takes along with it, as a second read of this row's own signal
        // would walk the producers of every row checked before it.
        return this.predicates().expanded;
    }

    /**
     * `aria-checked` of the row: tri-state for a checkbox option, and the "select all" state for the
     * row that drives it. `null` for a plain option, which reports `aria-selected` instead.
     */
    protected get ariaChecked(): string | null {
        // The checkbox state is read here rather than in `ngDoCheck`: this read is what brings the row back once the
        // state changes.
        return this.checkedCheckboxRow ? this.toAriaChecked(this.checkboxState) : this.checkedSelectAllState;
    }

    /** `aria-selected` of the row as of the last check. Options with a checkbox report `aria-checked` instead. */
    protected get ariaSelected(): boolean | null {
        return this.checkedAriaSelected;
    }

    constructor() {
        const tree = inject(KBQ_TREE_OPTION_PARENT_COMPONENT) as KbqTreeOptionParent<T> & KbqTreeBase<T>;

        super();

        this.tree = tree;

        // Not a host listener: one would check the views on every row the pointer crosses, and only a tree in a select
        // reacts to it.
        const unlisten = this.ngZone.runOutsideAngular(() =>
            this.renderer.listen(this.elementRef.nativeElement, 'mouseenter', () => this.onMouseenter())
        );

        this.destroyRef.onDestroy(unlisten);
    }

    ngOnInit(): void {
        // Resolved here, not through `inject` in a field: see `hostToggle`. `self` keeps the lookup on this
        // element, so a tree rendered inside a toggle-bearing row does not adopt that row's toggle.
        this.hostToggle = this.injector.get(KbqTreeNodeToggleDirective, null, {
            self: true
        }) as KbqTreeNodeToggleBaseDirective<T> | null;

        // Selected from its first check: the tree's sweep reaches a new row a macrotask later, and a row it marked
        // would render unselected first and then report a selection nobody made.
        const { data } = this;

        if (!this.selectAllRow()) {
            this.selectedState.set(data !== undefined && !!this.tree.selectionModel?.isSelected(data));
        }
    }

    ngDoCheck(): void {
        // Asked once per check, for a predicate reading plain state; a set to an equal value does nothing.
        const predicates = this.resolvePredicates();

        this.predicates.set(predicates);

        if (predicates.disabled !== this.checkedDisabled) {
            this.checkedDisabled = predicates.disabled;
            this.changeDetectorRef.markForCheck();
        }

        // Resolved here, untracked: a tree checks its rows under the one reactive consumer of its view, where a signal
        // read again costs a walk over every signal read before it. The host bindings read each signal of the row once
        // (`selected`, `checkboxState`, `predicates`, the mode through `tree.multiple`), which brings the row back here
        // on a change.
        if (this.selectAllRow()) {
            this.checkedAriaSelected = null;
            this.checkedCheckboxRow = false;
            this.checkedSelectAllState = this.toAriaChecked(this.tree.selectAllState);
        } else {
            const showCheckbox = this.showCheckbox;

            this.checkedAriaSelected = showCheckbox ? null : this.selected;
            this.checkedCheckboxRow = showCheckbox;
            this.checkedSelectAllState = null;
        }
    }

    ngAfterContentInit(): void {
        if (this.selectAllRow()) return;

        // Its own state only: rendering a row changes no ancestor's, and the tree recomputes every row once the data
        // nodes change.
        void Promise.resolve().then(() => this.syncCheckboxState());

        const { data } = this;

        if (data !== undefined) this.value = this.tree.treeControl.getValue(data);
    }

    /**
     * The value and the checkbox state were derived from the node this view held before it was reused,
     * and `ngAfterContentInit` does not run again. A stale `value` drops the row out of the tree's
     * `renderedOptions`, so it renders but can no longer be focused, selected or copied.
     *
     * @docs-private
     */
    override refresh(): void {
        super.refresh();

        if (this.selectAllRow()) return;

        const { data } = this;

        if (data !== undefined) this.value = this.tree.treeControl.getValue(data);

        this.selectedState.set(data !== undefined && !!this.tree.selectionModel?.isSelected(data));

        if (this.hasFocus && this.tree.isActiveOption && !this.tree.isActiveOption(this)) {
            this.hasFocus = false;
        }

        this.syncCheckboxState();
        this.markForCheck();
    }

    descendantsAllSelected(): boolean {
        const { data } = this;
        const descendants = data === undefined ? [] : this.tree.treeControl.getDescendants(data);

        return descendants.every((child) => this.tree?.selectionModel.isSelected(child));
    }

    descendantsPartiallySelected(): boolean {
        const { data } = this;
        const descendants = data === undefined ? [] : this.tree.treeControl.getDescendants(data);

        return descendants.some((child) => this.tree?.selectionModel.isSelected(child));
    }

    updateParentsCheckboxState(node: T) {
        const parents = new Set(this.tree.treeControl.getParents(node, []));

        if (!parents.size) return;

        // Each ancestor reads its state off the selection rather than off its children, so recomputing it is enough.
        this.tree.unorderedOptions.forEach((option) => {
            const { data } = option;

            if (data !== undefined && parents.has(data)) option.syncCheckboxState();
        });
    }

    updateCheckboxState = () => {
        if (this.selectAllRow()) return;

        this.syncCheckboxState();

        const { data } = this;

        if (data !== undefined) this.updateParentsCheckboxState(data);
    };

    toggle(): void {
        // Untracked, like the other imperative methods: called from a consumer's `effect()`, the state read on the
        // way — `selected`, focus, `disabled`, the inputs — would make the effect run again whenever it changes.
        untracked(() => (this.selected = !this.selected));
    }

    setSelected(selected: boolean): void {
        untracked(() => {
            const { data } = this;

            if (
                this.selectAllRow() ||
                data === undefined ||
                this.selectedState() === selected ||
                !this.tree.selectionModel
            ) {
                return;
            }

            this.selectedState.set(selected);

            if (selected) {
                this.tree.selectionModel.select(data);
            } else {
                this.tree.selectionModel.deselect(data);
            }

            if (this.showCheckbox) {
                this.updateCheckboxState();
            }
        });
    }

    override focus(focusOrigin?: FocusOrigin) {
        untracked(() => {
            if (focusOrigin === 'program' || this.disabled || this.actionButton()?.hasFocus) return;

            // With the pointer already on this node — or in virtual scroll, where the viewport manages
            // scroll offset directly — revealing it natively would snap the transformed wrapper back to top.
            kbqFocusAndReveal(this.elementRef.nativeElement, focusOrigin === 'mouse' || this.tree.isVirtualScroll);

            if (!this.hasFocus && !this.focusReported) {
                const event: KbqTreeOptionEvent = { option: this };

                this.focusReported = true;
                this.focusEvents.next(event);
                this.tree.reportOptionFocus?.(event);

                void Promise.resolve().then(() => {
                    this.focusReported = false;
                    this.hasFocus = true;

                    // The view only: focus changes no checkbox state.
                    this.changeDetectorRef.markForCheck();
                });
            }
        });
    }

    blur(): void {
        if (this.preventBlur) {
            return;
        }

        // Deferred until the focus has settled: whatever takes it — this option's action button, or another option,
        // which marks itself focused on a microtask — records it only after this blur. Reported before that, the move
        // reads as the focus leaving the options: the option would drop its focused state while its own action button
        // holds the focus, and the tree its active option.
        afterNextRender(
            () => {
                // Focus can be back by the time this runs (a blur and a focus in the same task): then nothing was lost.
                if (_getFocusedElementPierceShadowDom() === this.elementRef.nativeElement) return;

                if (this.actionButton()?.hasFocus || this.tree.optionShouldHoldFocusOnBlur) {
                    return;
                }

                this.hasFocus = false;

                const event: KbqTreeOptionEvent = { option: this };

                this.blurEvents.next(event);
                this.tree.reportOptionBlur?.(event);
            },
            // The environment injector, not the option's: an option removed while focused is blurred as its view is
            // destroyed, and the tree still has to hear about it to move focus.
            { injector: this.environmentInjector }
        );
    }

    /** @docs-private */
    getHeight(): number {
        return kbqGetElementHeight(this.elementRef.nativeElement);
    }

    /**
     * Label the key manager's type-ahead matches against.
     *
     * The "select all" row is navigable but is not a data node, and its label is a localized phrase —
     * answering type-ahead with it would hijack every query starting with that letter.
     *
     * @docs-private
     */
    getLabel(): string {
        return this.selectAllRow() ? '' : this.viewValue;
    }

    select(setFocus = true): void {
        untracked(() => {
            if (this.selectAllRow() || this.selectedState()) {
                return;
            }

            this.selectedState.set(true);

            if (setFocus && !this.hasFocus) {
                this.focus();
            }

            // Its own state only: an ancestor's reads the selection model, which this leaves as it is.
            this.syncCheckboxState();
            this.emitSelectionChangeEvent();
        });
    }

    deselect(): void {
        untracked(() => {
            if (this.selectAllRow() || !this.selectedState()) {
                return;
            }

            this.selectedState.set(false);

            // Its own state only, as in `select`.
            this.syncCheckboxState();
            this.emitSelectionChangeEvent();
        });
    }

    onKeydown(event: KeyboardEvent) {
        kbqFocusOptionActionOnTab(event, this.actionButton());

        // Only a key pressed on the row itself: an activation key from a projected checkbox, input or button
        // stays with that control.
        if (event.target !== this.getHostElement() || !this.isRowToggleActivatable(event)) return;

        event.preventDefault();
        this.activateRowToggle(event);
    }

    /**
     * Whether an activation key enters the row toggle rather than the tree: the row has to carry the toggle,
     * be non-selectable and operable, and the key has to be a fresh, unmodified Space or Enter.
     *
     * @docs-private
     */
    isRowToggleActivatable(event: KeyboardEvent): boolean {
        return (
            !!this.hostToggle &&
            !this.selectable() &&
            !this.disabled &&
            !event.repeat &&
            !hasModifierKey(event) &&
            [SPACE, ENTER].includes(event.keyCode)
        );
    }

    /** @docs-private */
    activateRowToggle(event: Event): void {
        this.hostToggle?.toggle(event);
    }

    selectViaInteraction($event?: KeyboardEvent | MouseEvent): void {
        untracked(() => {
            if (this.disabled || !this.selectable()) {
                return;
            }

            this.userInteraction.emit();

            const shiftKey = $event ? hasModifierKey($event, 'shiftKey') : false;
            // ctrlKey is for Windows, metaKey is for MacOS
            const ctrlKey = $event ? hasModifierKey($event, 'ctrlKey', 'metaKey') : false;

            this.tree.setSelectedOptionsByClick(this, shiftKey, ctrlKey);
        });
    }

    emitSelectionChangeEvent(): void {
        // The tree can still hold an option whose node was re-rendered away until it rebuilds its list.
        if (this.destroyRef.destroyed) return;

        const event = new KbqTreeOptionChange(this);

        this.selectionChange.emit(event);
        this.onSelectionChange.emit(event);
    }

    getHostElement(): HTMLElement {
        return this.elementRef.nativeElement;
    }

    markForCheck() {
        this.changeDetectorRef.markForCheck();

        // Its own state only: after a selection, data or mode change the tree calls this on every option. A projected
        // checkbox shows the state while the tree's own is hidden.
        if (this.showCheckbox || this.externalPseudoCheckbox) {
            this.syncCheckboxState();
        }
    }

    /** @docs-private */
    protected onMouseenter() {
        if (this.disabled || !this.tree.inSelect) return;

        // Focusing the option it already holds would only run change detection.
        if (this.hasFocus && _getFocusedElementPierceShadowDom() === this.elementRef.nativeElement) return;

        this.ngZone.run(() => this.focus('mouse'));
    }

    /**
     * Whether the row can be expanded through its own activation: the toggle on the row drives it, and a
     * projected chevron drives it only when there is none. A filter disables every toggle, but the tree control
     * freezes expansion on its own, so a filter-driven disabled state must not read as a leaf: it moved ArrowLeft
     * to the parent and dropped the checkbox roll-up for rows that had a toggle before this one.
     */
    private isToggleOperable(): boolean {
        const rowToggle = this.hostToggle;
        const projected = this.toggleElementComponent() || this.toggleElementDirective();

        if (rowToggle?.disabledInput()) {
            return false;
        }

        if (!projected?.disabled) {
            return true;
        }

        // An explicitly disabled chevron yields to an enabled toggle on the row, which is what Enter and Space act on.
        return !!rowToggle && !!projected.disabledInput();
    }

    /** Recomputes the option's own checkbox state, leaving its ancestors as they are. */
    private syncCheckboxState(): void {
        if (this.selectAllRow()) return;

        const { data } = this;

        // The roll-up depends on the branch, not on whether expansion is currently allowed: while a filter
        // disables the toggles, a branch with partly selected descendants keeps its mixed indicator.
        if (this.checkboxThirdState() && data !== undefined && this.tree.treeControl.isExpandable(data)) {
            // One descendant walk, not two: each walk covers the whole subtree, and the roll-up runs this method for
            // every ancestor.
            const descendants = this.tree.treeControl.getDescendants(data);
            const selectedCount = descendants.filter((child) => this.tree.selectionModel.isSelected(child)).length;

            if (selectedCount === descendants.length) {
                this.checkboxState = 'checked';
            } else if (selectedCount > 0) {
                this.checkboxState = 'indeterminate';
            } else {
                this.checkboxState = this.selected ? 'checked' : 'unchecked';
            }
        } else {
            this.checkboxState = this.selected ? 'checked' : 'unchecked';
        }
    }

    private toAriaChecked(state: KbqPseudoCheckboxState): string {
        return state === 'indeterminate' ? 'mixed' : `${state === 'checked'}`;
    }

    private resolvePredicates(): TreeOptionPredicates {
        const { data } = this;
        const branch = !this.selectAllRow() && data !== undefined && this.tree.treeControl.isExpandable(data);

        return { disabled: this.disabled, expanded: branch ? this.isExpanded : null };
    }
}
