import { FocusOrigin } from '@angular/cdk/a11y';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import {
    AfterContentInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    ContentChild,
    contentChild,
    DestroyRef,
    ElementRef,
    EventEmitter,
    inject,
    InjectionToken,
    Input,
    input,
    NgZone,
    output,
    ViewChild,
    ViewEncapsulation
} from '@angular/core';
import {
    hasModifierKey,
    KBQ_OPTION_ACTION_PARENT,
    KBQ_TITLE_TEXT_REF,
    KbqActionContainer,
    kbqFocusAndReveal,
    kbqFocusOptionActionOnTab,
    kbqGetElementHeight,
    KbqOptionActionComponent,
    KbqPseudoCheckbox,
    KbqPseudoCheckboxState,
    KbqTitleTextRef
} from '@koobiq/components/core';
import { KbqDropdownTrigger } from '@koobiq/components/dropdown';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { Subject } from 'rxjs';
import { take } from 'rxjs/operators';
import { KbqTreeNodeToggleBaseDirective, KbqTreeNodeToggleComponent, KbqTreeNodeToggleDirective } from './toggle';
import { KbqTreeNode } from './tree-base';

export interface KbqTreeOptionEvent {
    option: KbqTreeOption;
}

/** Injection token used to provide the parent component to options. */
export const KBQ_TREE_OPTION_PARENT_COMPONENT = new InjectionToken<any>('KBQ_TREE_OPTION_PARENT_COMPONENT');

/**
 * Represents a change event for a tree option.
 *
 * @param source - The tree option that has been modified or selected.
 * @param isUserInput - DEPRECATED Will be removed in version 20.
 */
export class KbqTreeOptionChange {
    isUserInput: boolean;

    constructor(
        public source: KbqTreeOption,
        isUserInput = false
    ) {
        this.isUserInput = isUserInput;
    }
}

let uniqueIdCounter: number = 0;

@Component({
    selector: 'kbq-tree-option',
    imports: [
        KbqPseudoCheckbox,
        KbqActionContainer
    ],
    templateUrl: './tree-option.html',
    styleUrls: ['./tree-option.scss', './tree-tokens.scss'],
    providers: [
        { provide: KbqTreeNode, useExisting: KbqTreeOption },
        { provide: KBQ_TITLE_TEXT_REF, useExisting: KbqTreeOption },
        { provide: KBQ_OPTION_ACTION_PARENT, useExisting: KbqTreeOption }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-tree-option',
        '[class.kbq-tree-option_multiple]': 'tree.multiple',
        '[class.kbq-selected]': 'selected',
        '[class.kbq-focused]': 'hasFocus',
        '[class.kbq-disabled]': 'disabled',
        '[class.kbq-action-button-focused]': 'actionButton()?.active',
        '[attr.id]': 'id',
        '[attr.tabindex]': '-1',
        '[attr.disabled]': 'disabled || null',
        '(focusin)': 'focus()',
        '(mouseenter)': 'onMouseenter()',
        '(blur)': 'blur()',
        '(click)': 'selectViaInteraction($event)',
        '(keydown)': 'onKeydown($event)'
    },
    exportAs: 'kbqTreeOption'
})
export class KbqTreeOption extends KbqTreeNode<any> implements AfterContentInit, KbqTitleTextRef {
    private changeDetectorRef = inject(ChangeDetectorRef);
    private ngZone = inject(NgZone);
    private readonly destroyRef = inject(DestroyRef);
    tree: any;

    readonly onFocus = new Subject<KbqTreeOptionEvent>();

    readonly onBlur = new Subject<KbqTreeOptionEvent>();

    preventBlur: boolean = false;

    @ViewChild('kbqTitleContainer') parentTextElement: ElementRef;

    // Same element as `parentTextElement` — `.kbq-option-text` clips the text, so it is measured against itself.
    get textElement(): ElementRef {
        return this.parentTextElement;
    }

    readonly toggleElementDirective = contentChild(KbqTreeNodeToggleDirective);
    readonly toggleElementComponent = contentChild(KbqTreeNodeToggleComponent);
    readonly pseudoCheckbox = contentChild(KbqPseudoCheckbox);
    readonly actionButton = contentChild(KbqOptionActionComponent);

    // `KbqOptionActionComponent` reads these as directive instances through KBQ_OPTION_ACTION_PARENT,
    // so they must stay decorator queries. A signal `contentChild` would expose the query function
    // instead of the trigger, making `dropdownTrigger.dropdownClosed` undefined and throwing on `.pipe`
    // when an action button is rendered (e.g. on tree node expansion) — see #DS-5079.
    @ContentChild(KbqTooltipTrigger) tooltipTrigger?: KbqTooltipTrigger;
    @ContentChild(KbqDropdownTrigger) dropdownTrigger?: KbqDropdownTrigger;

    readonly checkboxThirdState = input<boolean>(false);

    get externalPseudoCheckbox(): boolean {
        return !!this.pseudoCheckbox();
    }

    get value(): any {
        return this._value;
    }

    set value(value: any) {
        this._value = value;
    }

    private _value: any;

    // TODO: Skipped for migration because:
    //  Accessor inputs cannot be migrated as they are too complex.
    @Input()
    get disabled() {
        if (this.selectAllRow()) {
            return this._disabled || this.tree!.disabled;
        }

        return this._disabled || this.tree!.disabled || this.tree.treeControl.isDisabled(this.data);
    }

    set disabled(value: any) {
        const newValue = coerceBooleanProperty(value);

        if (newValue !== this._disabled) {
            this._disabled = newValue;
        }
    }

    private _disabled: boolean = false;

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
     * @docs-private
     */
    readonly selectAllRow = input<boolean, unknown>(false, { transform: booleanAttribute });

    // TODO: Skipped for migration because:
    //  Accessor inputs cannot be migrated as they are too complex.
    @Input()
    get showCheckbox() {
        return this._showCheckbox !== undefined ? this._showCheckbox : this.tree.showCheckbox;
    }

    set showCheckbox(value: any) {
        this._showCheckbox = coerceBooleanProperty(value);
    }

    private _showCheckbox: boolean;

    readonly onSelectionChange = output<KbqTreeOptionChange>();
    readonly userInteraction = new EventEmitter<void>();

    get selected(): boolean {
        return this._selected;
    }

    set selected(value: boolean) {
        const isSelected = coerceBooleanProperty(value);

        if (isSelected !== this._selected) {
            this.setSelected(isSelected);
        }
    }

    private _selected: boolean = false;

    get id(): string {
        return this._id;
    }

    private _id = `kbq-tree-option-${uniqueIdCounter++}`;

    get viewValue(): string {
        // TODO: Add input property alternative for node envs.
        return (this.getHostElement().textContent || '').trim();
    }

    hasFocus: boolean = false;

    get isExpandable(): boolean {
        if (this.selectAllRow()) {
            return false;
        }

        return !this.toggleElement?.disabled && this.tree.treeControl.isExpandable(this.data);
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

    get toggleElement(): KbqTreeNodeToggleBaseDirective<KbqTreeOption> | undefined {
        return this.toggleElementComponent() || this.toggleElementDirective();
    }

    get isToggleInDefaultPlace(): boolean {
        return !!(this.toggleElementDirective() || this.toggleElementComponent());
    }

    checkboxState: KbqPseudoCheckboxState;

    constructor() {
        const tree = inject(KBQ_TREE_OPTION_PARENT_COMPONENT);

        super();

        this.tree = tree;
    }

    ngAfterContentInit(): void {
        if (this.selectAllRow()) return;

        // Its own state only: rendering a row changes no ancestor's, and the tree recomputes every row once the data
        // nodes change.
        Promise.resolve().then(() => this.syncCheckboxState());

        this.value = this.tree.treeControl.getValue(this.data);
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

        this.selected = data !== undefined && !!this.tree.selectionModel?.isSelected(data);

        if (this.hasFocus && this.tree.isActiveOption && !this.tree.isActiveOption(this)) {
            this.hasFocus = false;
        }

        this.syncCheckboxState();
        this.markForCheck();
    }

    descendantsAllSelected(): boolean {
        const descendants = this.tree.treeControl.getDescendants(this.data);

        return descendants.every((child) => this.tree?.selectionModel.isSelected(child));
    }

    descendantsPartiallySelected(): boolean {
        const descendants = this.tree.treeControl.getDescendants(this.data);

        return descendants.some((child) => this.tree?.selectionModel.isSelected(child));
    }

    updateParentsCheckboxState(node) {
        const parents = new Set(this.tree.treeControl.getParents(node, []));

        if (!parents.size) return;

        // Each ancestor reads its state off the selection rather than off its children, so recomputing it is enough.
        this.tree.unorderedOptions.forEach((option: KbqTreeOption) => {
            if (parents.has(option.data)) option.syncCheckboxState();
        });
    }

    updateCheckboxState = () => {
        if (this.selectAllRow()) return;

        this.syncCheckboxState();
        this.updateParentsCheckboxState(this.data);
    };

    toggle(): void {
        this.selected = !this.selected;
    }

    setSelected(selected: boolean): void {
        if (this.selectAllRow() || this._selected === selected || !this.tree.selectionModel) {
            return;
        }

        this._selected = selected;

        if (selected) {
            this.tree.selectionModel.select(this.data);
        } else {
            this.tree.selectionModel.deselect(this.data);
        }

        if (this.showCheckbox) {
            this.updateCheckboxState();
        }

        this.markForCheck();
    }

    focus(focusOrigin?: FocusOrigin) {
        if (focusOrigin === 'program' || this.disabled || this.actionButton()?.hasFocus) return;

        // With the pointer already on this node — or in virtual scroll, where the viewport manages
        // scroll offset directly — revealing it natively would snap the transformed wrapper back to top.
        kbqFocusAndReveal(this.elementRef.nativeElement, focusOrigin === 'mouse' || this.tree.isVirtualScroll);

        if (!this.hasFocus) {
            this.onFocus.next({ option: this });

            Promise.resolve().then(() => {
                this.hasFocus = true;

                this.markForCheck();
            });
        }
    }

    blur(): void {
        if (this.preventBlur) {
            return;
        }

        // When animations are enabled, Angular may end up removing the option from the DOM a little
        // earlier than usual, causing it to be blurred and throwing off the logic in the tree
        // that moves focus not the next item. To work around the issue, we defer marking the option
        // as not focused until the next time the zone stabilizes.
        this.ngZone.onStable
            .asObservable()
            .pipe(take(1))
            .subscribe(() => {
                this.ngZone.run(() => {
                    if (this.actionButton()?.hasFocus || this.tree.optionShouldHoldFocusOnBlur) {
                        return;
                    }

                    this.hasFocus = false;

                    this.onBlur.next({ option: this });
                });
            });
    }

    /** @docs-private */
    getHeight(): number {
        return kbqGetElementHeight(this.elementRef.nativeElement);
    }

    select(setFocus = true): void {
        if (this.selectAllRow() || this._selected) {
            return;
        }

        this._selected = true;

        if (setFocus && !this.hasFocus) {
            this.focus();
        }

        this.updateCheckboxState();
        this.markForCheck();
        this.emitSelectionChangeEvent();
    }

    deselect(): void {
        if (this.selectAllRow() || !this._selected) {
            return;
        }

        this._selected = false;

        this.updateCheckboxState();

        this.markForCheck();
        this.emitSelectionChangeEvent();
    }

    onKeydown($event) {
        kbqFocusOptionActionOnTab($event, this.actionButton());
    }

    selectViaInteraction($event?: KeyboardEvent): void {
        if (this.disabled || !this.selectable()) {
            return;
        }

        this.markForCheck();

        this.userInteraction.emit();

        const shiftKey = $event ? hasModifierKey($event, 'shiftKey') : false;
        // ctrlKey is for Windows, metaKey is for MacOS
        const ctrlKey = $event ? hasModifierKey($event, 'ctrlKey', 'metaKey') : false;

        this.tree.setSelectedOptionsByClick(this, shiftKey, ctrlKey);
    }

    emitSelectionChangeEvent(): void {
        // The tree can still hold an option whose node was re-rendered away until it rebuilds its list.
        if (this.destroyRef.destroyed) return;

        this.onSelectionChange.emit(new KbqTreeOptionChange(this));
    }

    getHostElement(): HTMLElement {
        return this.elementRef.nativeElement;
    }

    markForCheck() {
        this.changeDetectorRef.markForCheck();

        // Its own state only: after a selection or data change the tree calls this on every option.
        if (this.showCheckbox) {
            this.syncCheckboxState();
        }
    }

    /** @docs-private */
    protected onMouseenter() {
        if (this.disabled || !this.tree.inSelect) return;

        this.focus('mouse');
    }

    /** Recomputes the option's own checkbox state, leaving its ancestors as they are. */
    private syncCheckboxState(): void {
        if (this.selectAllRow()) return;

        if (this.checkboxThirdState() && this.isExpandable) {
            if (this.descendantsAllSelected()) {
                this.checkboxState = 'checked';
            } else if (this.descendantsPartiallySelected()) {
                this.checkboxState = 'indeterminate';
            } else {
                this.checkboxState = this.selected ? 'checked' : 'unchecked';
            }
        } else {
            this.checkboxState = this.selected ? 'checked' : 'unchecked';
        }
    }
}
