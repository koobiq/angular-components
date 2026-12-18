import { escapeRegExp } from '@koobiq/components/core';
import { BaseTreeControl } from './base-tree-control';
import { FilterByViewValue, FilterParentsForNodes, type FlatTreeControlFilter } from './flat-tree-control.filters';
import type { KbqTreeControlOptions } from './tree-control';

export function defaultCompareValues(firstValue: string, secondValue: string): boolean {
    return firstValue === secondValue;
}

export function defaultCompareViewValues(firstViewValue: string, secondViewValue: string): boolean {
    return RegExp(escapeRegExp(secondViewValue), 'gi').test(firstViewValue);
}

/** Flat tree control. Able to expand/collapse a subtree recursively for flattened tree. */
export class FlatTreeControl<T, K = T> extends BaseTreeControl<T, K> {
    private filters: FlatTreeControlFilter<T>[] = [];

    // Positions in each `dataNodes` array: a tree looks up every rendered row, and `indexOf` would make that
    // rows × nodes. Keyed weakly by the array, so replacing `dataNodes` releases the old nodes.
    private readonly nodeIndexes = new WeakMap<T[], Map<T, number>>();

    expandedItemsBeforeFiltration: K[] = [];

    /** Construct with flat tree data node functions getLevel, isExpandable, getValue and getViewValue. */
    constructor(
        public override getLevel: (dataNode: T) => number,
        public override isExpandable: (dataNode: T) => boolean,
        /** getValue will be used to determine if the tree contains value or not. Used in method hasValue */
        public getValue: (dataNode: T) => any,
        /** getViewValue will be used for filter nodes. Returned value will be first argument in filterNodesFunction */
        public getViewValue: (dataNode: T) => string,
        /** compareValues will be used to comparing values. */
        public compareValues: (firstValue: any, secondValue: any) => boolean = defaultCompareValues,
        /** compareValues will be used to comparing values. */
        public compareViewValues: (firstViewValue: any, secondViewValue: any) => boolean = defaultCompareViewValues,
        /** isDisabled will be used to determine if the node is disabled. */
        public isDisabled: (dataNode: T) => boolean = () => false,
        /** Further options: the `trackBy` the nodes are expanded by. */
        options?: KbqTreeControlOptions<T, K>
    ) {
        super();

        this.trackBy = options?.trackBy;
        this.setFilters(new FilterByViewValue<T, K>(this), new FilterParentsForNodes<T, K>(this));
    }

    // TODO: nothing in the library uses it; kept as public API at the DS-2196 review. Document or deprecate it.
    getFilters(): FlatTreeControlFilter<T>[] {
        return this.filters;
    }

    setFilters(...filters: FlatTreeControlFilter<T>[]) {
        this.filters = filters;
    }

    /**
     * Gets a list of the data node's subtree of descendent data nodes.
     *
     * To make this working, the `dataNodes` of the TreeControl must be flattened tree nodes
     * with correct levels.
     */
    getDescendants(dataNode: T): T[] {
        const startIndex = this.indexOfNode(dataNode);
        const results: T[] = [];

        // Goes through flattened tree nodes in the `dataNodes` array, and get all descendants.
        // The level of descendants of a tree node must be greater than the level of the given
        // tree node.
        // If we reach a node whose level is equal to the level of the tree node, we hit a sibling.
        // If we reach a node whose level is greater than the level of the tree node, we hit a
        // sibling of an ancestor.
        for (
            let i = startIndex + 1;
            i < this.dataNodes.length && this.getLevel(dataNode) < this.getLevel(this.dataNodes[i]!);
            i++
        ) {
            results.push(this.dataNodes[i]!);
        }

        return results;
    }

    /**
     * Expands all data nodes in the tree.
     *
     * To make this working, the `dataNodes` variable of the TreeControl must be set to all flattened
     * data nodes of the tree.
     */
    expandAll(): void {
        this.expansionModel.select(...this.dataNodes.map((node) => this.expansionKey(node)));
    }

    /**
     * Ancestors of a data node, outermost first.
     *
     * Derived from `dataNodes` rather than from a `parent` back-reference: the flattened nodes are in
     * depth-first order, so scanning backwards from the node, the first node of a smaller level is its
     * parent, and repeating with that level yields the whole chain. A data node whose shape carries no
     * `parent` therefore resolves just as well as one that does.
     *
     * @param result Collector the ancestors are prepended to. Provided so callers can accumulate into
     * an existing array; a fresh one is used when omitted.
     */
    getParents(node: T, result: T[] = []): T[] {
        const startIndex = this.indexOfNode(node);

        if (startIndex === -1) {
            return result;
        }

        let level = this.getLevel(node);

        for (let i = startIndex - 1; i >= 0 && level > 0; i--) {
            const candidate = this.dataNodes[i]!;
            const candidateLevel = this.getLevel(candidate);

            if (candidateLevel < level) {
                result.unshift(candidate);

                level = candidateLevel;
            }
        }

        return result;
    }

    hasValue(value: string): T | undefined {
        return this.dataNodes?.find((node: any) => this.compareValues(this.getValue(node), value));
    }

    /** Filters nodes by a query and expands the ancestors of every match. An empty string resets the filter. */
    applyFilter(value: string | null = null): void {
        if (value === '') {
            this.resetFilter();

            return;
        }

        this.saveExpansionState();

        let result: T[] = [];

        this.filters.forEach((filter, index, filters) => {
            const prevFilter = filters[index - 1] || null;

            result = filter.handle(value, prevFilter);
        });

        // set current expansion state according to filtered tree
        this.expansionModel.setSelection(
            ...result.filter((node) => this.isExpandable(node)).map((node) => this.expansionKey(node))
        );

        this.filterQuery = value;

        if (!this.filterModel.setSelection(...result)) {
            // CDK does not emit an empty selection diff, but the flat data source must re-render zero-match results.
            this.filterModel.changed.next({ source: this.filterModel, added: [], removed: [] });
        }

        this.updateFilterValue(value);

        void Promise.resolve().then(() => this.restoreExpansionState());
    }

    /** Clears the active filter and restores the expansion state saved before filtering. */
    resetFilter(): void {
        if (this.hasActiveFilter) {
            void Promise.resolve().then(() => this.restoreExpansionState());
        }

        this.filterQuery = null;
        this.filterModel.clear();
        this.updateFilterValue(null);
    }

    /**
     * Transfers expansion, pre-filter expansion and filter state from a replaced node to its replacement.
     * Leaves `expansionModel` untouched when both nodes resolve to the same `trackBy` key.
     *
     * @docs-private
     */
    replaceNode(previousNode: T, nextNode: T): void {
        const previousKey = this.expansionKey(previousNode);
        const nextKey = this.expansionKey(nextNode);

        if (previousKey !== nextKey) {
            if (this.expansionModel.isSelected(previousKey)) {
                this.expansionModel.setSelection(
                    ...this.expansionModel.selected.map((key) => (key === previousKey ? nextKey : key))
                );
            }

            if (this.expandedItemsBeforeFiltration.includes(previousKey)) {
                this.expandedItemsBeforeFiltration = this.expandedItemsBeforeFiltration.map((key) =>
                    key === previousKey ? nextKey : key
                );
            }
        }

        if (previousNode !== nextNode && this.filterModel.isSelected(previousNode)) {
            const nextFiltered = this.filterModel.selected.map((node) => (node === previousNode ? nextNode : node));

            // `setSelection` preserves existing Set entries and appends new ones, which would move the
            // replaced node out of depth-first order. Clearing silently first keeps the order intact.
            this.filterModel.clear(false);
            this.filterModel.select(...nextFiltered);
        }
    }

    /**
     * Filters nodes by a query and expands the ancestors of every match.
     *
     * @deprecated Use `applyFilter` instead. Will be removed in 22.0.0.
     */
    filterNodes(value: string | null = null): void {
        this.applyFilter(value);
    }

    private updateFilterValue(value: T[] | string | null) {
        void Promise.resolve().then(() => this.filterValue.next(value));
    }

    private saveExpansionState() {
        if (!this.hasActiveFilter) {
            this.expandedItemsBeforeFiltration = this.expansionModel.selected;
        }
    }

    private restoreExpansionState() {
        if (!this.hasActiveFilter) {
            this.expansionModel.setSelection(...this.expandedItemsBeforeFiltration);
        }
    }

    /**
     * Position of the node in `dataNodes`, constant-time while the index matches the array. With `trackBy` a node
     * rebuilt as a new object since is found by its key, as the expansion methods accept it too.
     */
    private indexOfNode(node: T): number {
        const { dataNodes, trackBy } = this;

        if (!dataNodes) return -1;

        const cached = this.nodeIndexes.get(dataNodes)?.get(node);

        // Checked against the array: `dataNodes` can be mutated in place.
        if (cached !== undefined && dataNodes[cached] === node) return cached;

        const index = dataNodes.indexOf(node);

        // A node that is not there leaves the index as it is.
        if (index === -1) {
            if (!trackBy) return index;

            const key = trackBy(node);

            return dataNodes.findIndex((candidate) => trackBy(candidate) === key);
        }

        const positions = new Map<T, number>();

        dataNodes.forEach((dataNode, position) => {
            if (!positions.has(dataNode)) positions.set(dataNode, position);
        });
        this.nodeIndexes.set(dataNodes, positions);

        return index;
    }
}
