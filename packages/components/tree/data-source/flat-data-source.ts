import { type CollectionViewer, DataSource, type SelectionChange } from '@angular/cdk/collections';
import { signal } from '@angular/core';
import { BehaviorSubject, map, merge, type Observable, take } from 'rxjs';
import type { FlatTreeControl } from '../control/flat-tree-control';
import type { TreeControl } from '../control/tree-control';

/**
 * Tree flattener to convert a normal type of node to node with children & level information.
 * Transform nested nodes of type `T` to flattened nodes of type `F`.
 *
 * For example, the input data of type `T` is nested, and contains its children data:
 *
 * ```ts
 * SomeNode: {
 *     key: 'Fruits',
 *     children: [
 *         NodeOne: {
 *             key: 'Apple'
 *         },
 *         NodeTwo: {
 *             key: 'Pear'
 *         }
 *     ]
 * }
 * ```
 *
 * After flattener flatten the tree, the structure will become
 *
 * ```ts
 * SomeNode: {
 *     key: 'Fruits',
 *     expandable: true,
 *     level: 1
 * },
 * NodeOne: {
 *     key: 'Apple',
 *     expandable: false,
 *     level: 2
 * },
 * NodeTwo: {
 *     key: 'Pear',
 *     expandable: false,
 *     level: 2
 * }
 * ```
 *
 * and the output flattened type is `F` with additional information.
 */
export class KbqTreeFlattener<T, F> {
    constructor(
        public transformFunction: (node: T, level: number, parent: F | null) => F,
        public getLevel: (node: F) => number,
        public isExpandable: (node: F) => boolean,
        public getChildren: (node: T) => Observable<T[]> | T[] | undefined | null
    ) {}

    /** @docs-private */
    flattenNode(node: T, level: number, resultNodes: F[], parent: F | null): F[] {
        const flatNode = this.transformFunction(node, level, parent);

        resultNodes.push(flatNode);

        if (this.isExpandable(flatNode)) {
            const childrenNodes = this.getChildren(node);

            if (childrenNodes) {
                if (Array.isArray(childrenNodes)) {
                    this.flattenChildren(childrenNodes, level, resultNodes, flatNode);
                } else {
                    childrenNodes.pipe(take(1)).subscribe((children) => {
                        if (!children) return;

                        this.flattenChildren(children, level, resultNodes, flatNode);
                    });
                }
            }
        }

        return resultNodes;
    }

    /** @docs-private */
    flattenChildren(children: T[], level: number, resultNodes: F[], parent: F | null): void {
        children.forEach((child) => {
            this.flattenNode(child, level + 1, resultNodes, parent);
        });
    }

    /**
     * Flatten a list of node type T to flattened version of node F.
     * Please note that type T may be nested, and the length of `structuredData` may be different
     * from that of returned list `F[]`.
     *
     * An `Observable` returned by `getChildren` has to emit synchronously: `flattenNodes` returns, and the tree reads
     * the expansion of the rows, before a later emission arrives. Such children are appended to the returned list
     * without a new emission, after the rows of every node flattened so far.
     */
    flattenNodes(structuredData: T[]): F[] {
        const resultNodes: F[] = [];

        structuredData.forEach((node) => this.flattenNode(node, 0, resultNodes, null));

        return resultNodes;
    }

    /**
     * Expand flattened node with current expansion status.
     * The returned list may have different length.
     *
     * Reads only `isExpanded` of the tree control, so it takes a control of any key type.
     */
    expandFlattenedNodes(nodes: F[], treeControl: Pick<TreeControl<F>, 'isExpanded'>): F[] {
        const results: F[] = [];
        const currentExpand: boolean[] = [];

        currentExpand[0] = true;

        nodes.forEach((node) => {
            let expand = true;

            for (let i = 0; i <= this.getLevel(node); i++) {
                expand = expand && !!currentExpand[i];
            }

            if (expand) {
                results.push(node);
            }

            if (this.isExpandable(node)) {
                currentExpand[this.getLevel(node) + 1] = treeControl.isExpanded(node);
            }
        });

        return results;
    }
}

enum KbqTreeDataSourceChangeTypes {
    Expansion = 'expansion',
    Filter = 'filter'
}

/**
 * Data source for flat tree.
 * The data source need to handle expansion/collapsion of the tree node and change the data feed
 * to `KbqTree`.
 * The nested tree nodes of type `T` are flattened through `KbqTreeFlattener`, and converted
 * to type `F` for `KbqTree` to consume.
 */
export class KbqTreeFlatDataSource<T, F, K = F> extends DataSource<F> {
    private readonly _data = signal<T[]>([]);

    flattenedData = new BehaviorSubject<F[]>([]);
    expandedData = new BehaviorSubject<F[]>([]);
    filteredData = new BehaviorSubject<F[]>([]);

    get data() {
        return this._data();
    }

    set data(value: T[]) {
        this._data.set(value);

        const flattened = this.treeFlattener.flattenNodes(this.data);

        // Assigned before emitting: the tree renders inside `next`, and its rows look themselves up in `dataNodes`.
        this.treeControl.dataNodes = flattened;
        this.flattenedData.next(flattened);
    }

    constructor(
        private treeControl: FlatTreeControl<F, K>,
        private treeFlattener: KbqTreeFlattener<T, F>,
        initialData: T[] = []
    ) {
        super();

        this._data.set(initialData);

        // The setter flattens the data for the tree.
        if (initialData.length) {
            this.data = initialData;
        }
    }

    connect(collectionViewer: CollectionViewer): Observable<F[]> {
        return merge(
            collectionViewer.viewChange,
            this.treeControl.expansionModel.changed.pipe(
                map((value) => ({ type: KbqTreeDataSourceChangeTypes.Expansion, value }))
            ),
            this.treeControl.filterModel.changed.pipe(
                map(() => ({ type: KbqTreeDataSourceChangeTypes.Filter, value: this.treeControl.filterModel.selected }))
            ),
            this.flattenedData
        ).pipe(
            map((changeObj: any): any => {
                if (changeObj.type === KbqTreeDataSourceChangeTypes.Filter) {
                    if (this.treeControl.hasActiveFilter) {
                        return this.filterHandler();
                    } else {
                        return this.expansionHandler(changeObj.value);
                    }
                }

                return this.expansionHandler(changeObj.value);
            })
        );
    }

    filterHandler(): F[] {
        this.filteredData.next(this.treeControl.filterModel.selected);

        return this.filteredData.value;
    }

    expansionHandler(_change: SelectionChange<K>): F[] {
        const expandedNodes = this.treeFlattener.expandFlattenedNodes(this.flattenedData.value, this.treeControl);

        this.expandedData.next(expandedNodes);

        return this.expandedData.value;
    }

    disconnect() {
        // no op
    }
}
