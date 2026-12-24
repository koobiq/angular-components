import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, type OnInit, viewChild, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { KbqBadgeModule } from '@koobiq/components/badge';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    KbqHighlightModule,
    KbqPseudoCheckboxModule,
    type KbqPseudoCheckboxState,
    KbqTestId
} from '@koobiq/components/core';
import { KbqDividerModule } from '@koobiq/components/divider';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqSelectNoOptions } from '@koobiq/components/select';
import { KbqTitleModule } from '@koobiq/components/title';
import { defaultCompareValues, KbqTreeModule, kbqTreeSelectAllValue, KbqTreeSelection } from '@koobiq/components/tree';
import { KbqTreeSelectModule } from '@koobiq/components/tree-select';
import type {
    KbqPipeSelectionCount,
    KbqPipeTemplate,
    KbqSelectValue,
    KbqTreeSelectFlatNode,
    KbqTreeSelectNode
} from '../filter-bar.types';
import { getId, KbqBasePipe } from './base-pipe';
import { KbqMultiSelectPipeState } from './multi-select-pipe-state';
import { KbqPipeButton } from './pipe-button';
import { KbqPipeState } from './pipe-state';
import { KbqTreeSelectPipeBase } from './tree-select-pipe-base';

/** One bottom-up step of the `'branches'` count. */
interface BranchSelectionTally {
    count: number;
    enabledLeaves: number;
    selectedEnabledLeaves: number;
}

/** One cached trigger count, dropped as soon as the selection, tree, or mode changes. */
interface SelectionCountCache {
    nodes: readonly KbqTreeSelectFlatNode[] | undefined;
    locked: ReadonlySet<KbqTreeSelectFlatNode>;
    mode: KbqPipeSelectionCount | undefined;
    compare: (left: unknown, right: unknown) => boolean;
    disabled: (node: KbqTreeSelectFlatNode) => boolean;
    stamp: string;
    count: number;
}

/** Context available to a custom `multi-tree-select` value template. */
export interface KbqMultiTreeSelectValueTemplateContext<T extends KbqTreeSelectNode = KbqTreeSelectNode> {
    /** Pipe component instance, matching the implicit context of the flat select pipes. */
    $implicit: KbqPipeMultiTreeSelectComponent;
    /** Original node, including consumer-defined fields omitted from the flattened tree model. */
    option: T;
    /** Current search query. Defaults to `null`. */
    search: string | null;
}

@Component({
    selector: 'kbq-pipe-multi-tree-select',
    imports: [
        KbqButtonModule,
        KbqDividerModule,
        KbqPipeState,
        KbqPipeButton,
        KbqTitleModule,
        KbqIconModule,
        KbqInputModule,
        ReactiveFormsModule,
        KbqHighlightModule,
        KbqTreeModule,
        KbqTreeSelectModule,
        FormsModule,
        KbqBadgeModule,
        KbqPseudoCheckboxModule,
        KbqSelectNoOptions,
        NgTemplateOutlet,
        KbqTestId
    ],
    templateUrl: './pipe-multi-tree-select.html',
    styleUrls: ['./base-pipe.scss', './pipe-multi-tree-select.scss'],
    providers: [
        {
            provide: KbqBasePipe,
            useExisting: this
        }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class KbqPipeMultiTreeSelectComponent extends KbqTreeSelectPipeBase<KbqSelectValue[]> implements OnInit {
    /** @docs-private */
    readonly tree = viewChild.required<KbqTreeSelection<KbqTreeSelectFlatNode>>(KbqTreeSelection);

    /**
     * Values of every locked node, the subtree of a locked branch included. Resolved once per template
     * change rather than on demand — `isEmpty` reads it on every change-detection pass.
     */
    private lockedNodeValues: unknown[] = [];

    /**
     * Flat nodes `lockedNodeValues` was built from. The badge tally looks them up by identity instead of
     * calling `treeControl.isDisabled`, which walks every ancestor and scans `lockedValues` again.
     */
    private lockedNodeSet = new Set<KbqTreeSelectFlatNode>();

    /** Last trigger count. Several template reads in one pass share it. */
    private selectionCountCache: SelectionCountCache | null = null;
    private readonly multiSelect = new KbqMultiSelectPipeState({
        data: this.data,
        filterBar: this.filterBar,
        allOptionsSelected: () => this.allOptionsSelected,
        lockedValues: () => this.lockedNodeValues,
        isSameValue: (first, second) => this.treeControl.compareValues(first, second),
        emptyValue: () => null
    });

    /** selected value */
    get selected() {
        return this.multiSelect.selected;
    }

    /** Whether the current pipe is empty. */
    override get isEmpty(): boolean {
        return this.multiSelect.isEmpty(super.isEmpty);
    }

    /**
     * Text of the trigger and the tooltip for a single selected node, resolved from its name so both follow a
     * translation. `KbqTreeSelect.triggerValue` is single-selection only, and a multi-node selection shows a
     * count badge in the trigger instead.
     *
     * @docs-private
     */
    protected get displayValue(): string {
        const selected = this.select()?.selected as KbqTreeSelectFlatNode[] | undefined;

        if (selected?.length !== 1) return '';

        // A counting mode that contributes nothing also clears the overflow tooltip.
        if (this.selectionCountMode && this.numberOfSelectedLeaves === 0) return '';

        return this.treeControl.getViewValue(selected[0]!);
    }

    /**
     * Pipe value wins. Otherwise the mode last copied from the matching pipe template.
     *
     * @docs-private
     */
    protected get selectionCountMode(): KbqPipeSelectionCount | undefined {
        return this.data.selectionCount ?? this.templateSelectionCount;
    }

    get selectAllCheckboxState(): KbqPseudoCheckboxState {
        if (!this.select()) return 'unchecked';

        if (this.allOptionsSelected) {
            return 'checked';
        }

        const tally = this.unlockedTally;

        return tally && tally.selected > 0 ? 'indeterminate' : 'unchecked';
    }

    /**
     * Number of leaf nodes "select all" would toggle right now — template-only. Searching counts only
     * the matching leaves among the rendered options; the group ancestors shown for context are not
     * leaves and drop out of the count by construction.
     */
    protected get selectAllCount(): number {
        if (!this.select()) return 0;

        if (this.select().search()?.ngControl?.value) {
            return this.tree().renderedOptions.filter(
                (option) => option.value !== kbqTreeSelectAllValue && !option.data?.expandable && !option.disabled
            ).length;
        }

        return (this.treeControl.dataNodes ?? []).filter(
            (node) => node.value !== kbqTreeSelectAllValue && !node.expandable && !this.isLockedNode(node)
        ).length;
    }

    /**
     * Number the trigger badge shows for the current selection.
     *
     * With no `selectionCount`, every selected node counts except the "Select all" row. `'leaves'` counts
     * selected leaves. `'branches'` counts a fully selected branch as one. A partly selected branch counts
     * each fully selected nested branch as one and counts the other selected leaves. A selected branch
     * with none of its leaves selected counts as one. An empty branch counts as nothing. Disabled nodes
     * are excluded from both modes. Reading the count does not change the selection.
     *
     * @docs-private
     */
    get numberOfSelectedLeaves(): number {
        const nodes = this.treeControl.dataNodes;
        const mode = this.selectionCountMode;
        const selected = this.selectedCountNodes();
        const compare = this.treeControl.compareValues;
        const disabled = this.treeControl.isDisabled;
        let stamp = '';

        for (const node of selected) {
            stamp += `${String(node.value)}\0`;
        }

        const cache = this.selectionCountCache;

        if (
            cache &&
            cache.nodes === nodes &&
            cache.locked === this.lockedNodeSet &&
            cache.mode === mode &&
            cache.compare === compare &&
            cache.disabled === disabled &&
            cache.stamp === stamp
        ) {
            return cache.count;
        }

        const count = this.computeSelectionCount(selected, mode, nodes);

        this.selectionCountCache = {
            nodes,
            locked: this.lockedNodeSet,
            mode,
            compare,
            disabled,
            stamp,
            count
        };

        return count;
    }

    /** true if all options selected */
    get allOptionsSelected(): boolean {
        const tally = this.unlockedTally;

        // A tally of zero is not a full selection: with every node locked there is nothing for "select
        // all" to act on, and `0 === 0` would otherwise check the master checkbox over a tree the user
        // cannot toggle. Same reasoning as `allVisibleOptionsSelected` below.
        return !!tally && tally.total > 0 && tally.selected === tally.total;
    }

    /**
     * Selection tally restricted to the nodes the user can actually toggle — the one place the "ignore the
     * locked nodes" rule of "select all" is expressed. `null` until the tree data has been built.
     *
     * `triggerValues` is derived from the very same selection model as `selected`, so either would do.
     */
    private get unlockedTally(): { total: number; selected: number } | null {
        const dataNodes = this.treeControl?.dataNodes;

        if (!dataNodes) return null;

        return this.multiSelect.unlockedTally(
            dataNodes.filter(({ value }) => value !== kbqTreeSelectAllValue).map(({ value }) => value),
            (this.select()?.triggerValues ?? []).map(({ value }) => value)
        );
    }

    get selectedAllEqualsSelectedNothing(): boolean {
        return this.multiSelect.selectedAllEqualsSelectedNothing;
    }

    /** true if all visible options selected */
    get allVisibleOptionsSelected(): boolean {
        const visible = this.tree().renderedOptions.filter(
            (option) => option.value !== kbqTreeSelectAllValue && !option.disabled
        );

        // `[].every()` is `true`: with every visible node locked there is nothing for "select all" to act
        // on, and claiming "all selected" would send the toggle down the deselect branch instead.
        return visible.length > 0 && visible.every((option) => option.selected);
    }

    /** Flat nodes whose selection the user cannot remove, the subtree of a locked branch included. */
    private get lockedDataNodes(): KbqTreeSelectFlatNode[] {
        return this.lockedValues?.length ? (this.treeControl.dataNodes?.filter(this.isLockedNode) ?? []) : [];
    }

    constructor() {
        super();

        // Resolve the select-all node's label on every read instead of the value baked into `name` by
        // `updateTemplates`, which only re-runs on `pipeTemplates` changes and so goes stale on a locale
        // change. The template calls `treeControl.getViewValue(node)` directly, so reading `localeConfiguration()`
        // here registers this view as a consumer of the filter-bar's `localeConfiguration` signal.
        // `FlatTreeControl` captures the accessor by reference in `KbqTreeSelectPipeBase`'s constructor,
        // before this subclass's field initializers run — hence patching the instance, not overriding
        // the inherited `getViewValue` field, which the tree would never see.
        this.treeControl.getViewValue = (node: KbqTreeSelectFlatNode): string => {
            return node.value === kbqTreeSelectAllValue
                ? this.localeConfiguration().pipe.selectAll
                : this.getViewValue(node);
        };

        // Patched on the instance for the same reason as `getViewValue` above: `KbqTreeSelectPipeBase`
        // builds the control before this subclass's fields exist, so it cannot pass the predicate as the
        // `isDisabled` constructor argument. Routing the locked options through it buys the guards the
        // tree already has — blocked clicks, exclusion from "select all", disabled trigger values.
        this.treeControl.isDisabled = this.isLockedNode;

        // See the field-init note in `KbqTreeSelectPipeBase`: subscribing here (after this class's
        // `updateTemplates` initializer) ensures the initial replay writes `dataSource.data`.
        this.filterBar?.internalTemplatesChanges.pipe(takeUntilDestroyed()).subscribe(this.updateTemplates);
    }

    override ngOnInit(): void {
        super.ngOnInit();

        this.multiSelect.updateInternalSelected();
    }

    override ngAfterViewInit(): void {
        super.ngAfterViewInit();

        this.multiSelect.markViewInitialized();
    }

    isNodeSelectAll(_: number, nodeData: KbqTreeSelectFlatNode) {
        return nodeData.value === kbqTreeSelectAllValue;
    }

    /**
     * The committed value rather than `multiSelect.selected`: that snapshot is only refreshed on
     * initialization, clearing and a full selection, so a user-made partial selection would leave
     * the ancestors of the current value collapsed on reopen.
     *
     * @docs-private
     */
    protected getSelectedValues(): KbqSelectValue[] {
        return this.data.value ?? [];
    }

    /** @docs-private */
    protected getValueTemplateContext(node: KbqTreeSelectFlatNode): KbqMultiTreeSelectValueTemplateContext {
        return { $implicit: this, option: this.getSourceNode(node), search: this.searchControl.value };
    }

    onSelect({ value: option }: { value: any }) {
        if (!option) return;

        const tree = this.tree();

        if (tree.treeControl.isExpandable(option.data)) {
            tree.setStateChildren(option, !option.selected);
        }

        this.toggleParents(option.data.parent);

        setTimeout(() => {
            if (this.destroyed) return;

            // `setStateChildren` and `toggleParents` cascade straight through the selection model, so a
            // locked descendant of a deselected branch has to be put back before the value is read.
            this.enforceLockedNodes();

            if (this.selectedAllEqualsSelectedNothing && this.allOptionsSelected) {
                this.data.value = [];
            } else {
                this.data.value = this.select().selectedValues;
            }

            this.multiSelect.emitChangePipeEvent();

            this.stateChanges.next();
        });
    }

    searchKeydownHandler() {
        if (this.data.selectAll && this.tree().keyManager.activeItemIndex === 0) {
            this.toggleSelectAllNode();
        }
    }

    toggleSelectAllNode(emitEvent: boolean = true) {
        // With nothing to toggle, the toggle would still commit an empty value and announce a change.
        if (this.noOptions) return;

        if (this.select().search()?.ngControl?.value) {
            // The model does not consult `disabled`, so the locked options are filtered out here rather than
            // relying on the tree's own guards.
            const visibleNodes = this.tree()
                .renderedOptions.filter((option) => option.value !== kbqTreeSelectAllValue && !option.disabled)
                .map((option) => option.data)
                .filter((data) => data !== undefined);
            // Same model the tree owns, written once rather than once per row.
            const { selectionModel } = this.select();

            if (!selectionModel) return;

            if (this.allVisibleOptionsSelected) {
                selectionModel.deselect(...visibleNodes);
            } else {
                selectionModel.select(...visibleNodes);
            }
        } else {
            // Same model the tree owns — see the note in `enforceLockedNodes`.
            const { selectionModel } = this.select();

            if (!selectionModel) return;

            if (this.allOptionsSelected) {
                // `clear()` would drop the locked nodes along with the rest. Matched by value rather than
                // by reference: the last `dataSource.data` assignment rebuilds every flat node, so an
                // identity check would miss the ones the selection model still holds.
                selectionModel.deselect(...selectionModel.selected.filter((node) => !this.isLockedNode(node)));
            } else {
                const [, ...dataNodesForSelect] = this.treeControl.dataNodes;

                // The locked nodes are already selected and stay out of "select all" either way — leaving
                // them out here keeps them out of the model's `added` payload too.
                selectionModel.select(...dataNodesForSelect.filter((node) => !this.isLockedNode(node)));
            }
        }

        setTimeout(() => {
            if (this.destroyed) return;

            this.enforceLockedNodes();

            if (this.selectedAllEqualsSelectedNothing && this.allOptionsSelected) {
                this.data.value = [];
            } else {
                this.data.value = [...this.select().selectedValues];
            }

            if (emitEvent) {
                this.multiSelect.emitChangePipeEvent();
            }

            this.stateChanges.next();
        });
    }

    /**
     * Populates the tree data source from the pipe template. The shared `values`/`valueTemplate`
     * assignment is already performed by the base subscription, so this override only does the
     * tree-specific work and avoids a redundant double assignment.
     */
    override updateTemplates = (templates: KbqPipeTemplate[] | null) => {
        const template = templates?.find((item) => getId(item) === getId(this.data));

        if (template?.values) {
            const values = [...(template.values as KbqTreeSelectNode[])];

            if (this.data.selectAll && values.length) {
                values.unshift({
                    name: this.localeConfiguration().pipe.selectAll,
                    value: kbqTreeSelectAllValue,
                    children: null
                });
            }

            this.dataSource.data = values;
        }

        // Expanded here rather than on demand: the `dataSource.data` assignment above is the only thing
        // that rewrites `treeControl.dataNodes`, so this is the single point where either input changes.
        const lockedNodes = this.lockedDataNodes;

        this.lockedNodeValues = lockedNodes.map((node) => node.value);
        this.lockedNodeSet = new Set(lockedNodes);
        this.selectionCountCache = null;

        this.multiSelect.normalizeValue();
    };

    override onClear() {
        super.onClear();

        this.multiSelect.updateInternalSelected();
    }

    /** Clearing keeps the locked values; with none configured the pipe resets to `null` as before. */
    protected override clearedValue(): KbqSelectValue[] | null {
        return this.multiSelect.clearedValue();
    }

    /** @docs-private */
    onClose() {
        if (this.allOptionsSelected) {
            this.multiSelect.updateInternalSelected();
        }

        setTimeout(() => this.restoreTriggerFocus());
    }

    /** handler for select all options in select */
    selectAllHandler = (event: KeyboardEvent) => {
        event.preventDefault();

        this.toggleSelectAllNode();
    };

    /**
     * Whether the node cannot be deselected: either its own value is locked, or it descends from a locked
     * branch. Locking a branch has to lock its subtree — deselecting a child would otherwise switch the
     * locked parent's own checkbox off.
     */
    private isLockedNode = (node: KbqTreeSelectFlatNode): boolean => {
        let current: KbqTreeSelectFlatNode | undefined = node;

        while (current) {
            const { value } = current;

            if (this.lockedValues?.some((locked) => this.treeControl.compareValues(locked, value))) return true;

            current = current.parent;
        }

        return false;
    };

    /** Puts back every locked node the tree's own cascades may have deselected. */
    private enforceLockedNodes(): void {
        // The tree-select exposes the very same model the tree owns.
        const { selectionModel } = this.select();

        if (!selectionModel) return;

        const missing = this.lockedDataNodes.filter((node) => !selectionModel.isSelected(node));

        if (missing.length) {
            selectionModel.select(...missing);
        }
    }

    /** Selected nodes, without the "Select all" row. */
    private selectedCountNodes(): KbqTreeSelectFlatNode[] {
        return this.select().selectionModel?.selected.filter((node) => node.value !== kbqTreeSelectAllValue) ?? [];
    }

    /** Selected leaves the user can toggle. A branch is not a leaf, and a disabled node never counts. */
    private countEnabledLeaves(selected: readonly KbqTreeSelectFlatNode[]): number {
        return selected.filter((node) => !node.expandable && !this.isCountDisabled(node)).length;
    }

    /**
     * The badge number for one selection. Separated from the getter so a repeated read in the same
     * change-detection pass can reuse `selectionCountCache`.
     */
    private computeSelectionCount(
        selected: readonly KbqTreeSelectFlatNode[],
        mode: KbqPipeSelectionCount | undefined,
        nodes: readonly KbqTreeSelectFlatNode[] | undefined
    ): number {
        if (!selected.length) return 0;

        if (mode === 'leaves') {
            return this.countEnabledLeaves(selected);
        }

        if (mode === 'branches') {
            // The tree has not been built yet: leaves are the only nodes that can be told apart.
            if (!nodes?.length) {
                return this.countEnabledLeaves(selected);
            }

            return this.countBranches(nodes, selected).count;
        }

        return selected.length;
    }

    /**
     * Whether the node is left out of the badge. A replaced `isDisabled` stays the source of truth.
     * Otherwise current flat nodes hit `lockedNodeSet`, and a selected clone the set does not hold
     * falls through to a value comparison.
     */
    private isCountDisabled(node: KbqTreeSelectFlatNode): boolean {
        if (this.treeControl.isDisabled !== this.isLockedNode) {
            return this.treeControl.isDisabled(node);
        }

        if (this.lockedNodeSet.has(node)) return true;

        if (!this.lockedNodeValues.length) return false;

        return this.lockedNodeValues.some((locked) => this.treeControl.compareValues(locked, node.value));
    }

    /**
     * `'branches'` tally of the whole tree, in one bottom-up pass.
     *
     * A branch stands in for its subtree once every enabled leaf under it is selected, whether or not the
     * branch node itself is in the selection. A disabled node adds nothing. Its descendants are still
     * visited, so a disabled parent does not drop the enabled nodes under it. An expandable node with no
     * descendants is an empty branch and counts as nothing.
     */
    private countBranches(
        nodes: readonly KbqTreeSelectFlatNode[],
        selected: readonly KbqTreeSelectFlatNode[]
    ): BranchSelectionTally {
        const isSelected = this.selectedLookup(selected);
        const pending: Array<BranchSelectionTally & { level: number }> = [];

        for (let index = nodes.length - 1; index >= 0; index--) {
            const node = nodes[index]!;
            const children = this.takeChildTallies(pending, node.level);

            if (node.value === kbqTreeSelectAllValue) continue;

            pending.push({ level: node.level, ...this.tallyNode(node, children, isSelected) });
        }

        return pending.reduce(
            (sum, item) => ({
                count: sum.count + item.count,
                enabledLeaves: sum.enabledLeaves + item.enabledLeaves,
                selectedEnabledLeaves: sum.selectedEnabledLeaves + item.selectedEnabledLeaves
            }),
            { count: 0, enabledLeaves: 0, selectedEnabledLeaves: 0 }
        );
    }

    /** Pops the tallies of the nodes already visited under `level`. */
    private takeChildTallies(
        pending: Array<BranchSelectionTally & { level: number }>,
        level: number
    ): BranchSelectionTally {
        const tally: BranchSelectionTally = { count: 0, enabledLeaves: 0, selectedEnabledLeaves: 0 };

        while (pending.length > 0 && pending[pending.length - 1]!.level > level) {
            const child = pending.pop()!;

            tally.count += child.count;
            tally.enabledLeaves += child.enabledLeaves;
            tally.selectedEnabledLeaves += child.selectedEnabledLeaves;
        }

        return tally;
    }

    /**
     * `'branches'` tally of one node from the tally of its children.
     * An empty branch (`expandable` with no children) contributes nothing, same as `'leaves'`. A selected
     * branch whose enabled leaves are all unselected counts as one, so the trigger still names it.
     */
    private tallyNode(
        node: KbqTreeSelectFlatNode,
        children: BranchSelectionTally,
        isSelected: (candidate: KbqTreeSelectFlatNode) => boolean
    ): BranchSelectionTally {
        if (this.isCountDisabled(node)) return children;

        if (!node.expandable) {
            const selectedLeaf = isSelected(node) ? 1 : 0;

            return { count: selectedLeaf, enabledLeaves: 1, selectedEnabledLeaves: selectedLeaf };
        }

        if (children.enabledLeaves > 0 && children.selectedEnabledLeaves === children.enabledLeaves) {
            return {
                count: 1,
                enabledLeaves: children.enabledLeaves,
                selectedEnabledLeaves: children.selectedEnabledLeaves
            };
        }

        // Nested selected branches already added their own count. Skip them here so a selected parent
        // does not count again on top of a selected child that itself has no selected leaves.
        if (
            isSelected(node) &&
            children.enabledLeaves > 0 &&
            children.selectedEnabledLeaves === 0 &&
            children.count === 0
        ) {
            return {
                count: 1,
                enabledLeaves: children.enabledLeaves,
                selectedEnabledLeaves: 0
            };
        }

        return children;
    }

    /**
     * Identity first: the selection model holds the current flat nodes once the tree has synced them.
     * Default equality uses a set; a custom `compareValues` keeps the linear check.
     */
    private selectedLookup(selected: readonly KbqTreeSelectFlatNode[]): (node: KbqTreeSelectFlatNode) => boolean {
        if (this.treeControl.compareValues !== defaultCompareValues) {
            return (node) =>
                selected.some((item) => item === node || this.treeControl.compareValues(item.value, node.value));
        }

        const nodes = new Set<KbqTreeSelectFlatNode>(selected);
        const values = new Set<unknown>(selected.map((item) => item.value));

        return (node) => nodes.has(node) || values.has(node.value);
    }

    private toggleParents(parent: KbqTreeSelectFlatNode | undefined) {
        const { selectionModel } = this.select();

        if (!parent || !selectionModel) {
            return;
        }

        const descendants = this.treeControl.getDescendants(parent);
        const isParentSelected = selectionModel.selected.includes(parent);

        if (!isParentSelected && descendants.every((d: KbqTreeSelectFlatNode) => selectionModel.selected.includes(d))) {
            selectionModel.select(parent);
            this.toggleParents(parent.parent);
        } else if (isParentSelected) {
            selectionModel.deselect(parent);
            this.toggleParents(parent.parent);
        }
    }
}
