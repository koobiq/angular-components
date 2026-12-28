import { CollectionViewer, DataSource, ListRange } from '@angular/cdk/collections';
import { Platform } from '@angular/cdk/platform';
import { CdkVirtualScrollRepeater, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import {
    AfterContentChecked,
    afterNextRender,
    ChangeDetectorRef,
    ContentChildren,
    DestroyRef,
    Directive,
    ElementRef,
    EmbeddedViewRef,
    inject,
    Injector,
    Input,
    input,
    IterableChangeRecord,
    IterableDiffer,
    IterableDiffers,
    NgZone,
    OnDestroy,
    OnInit,
    QueryList,
    TrackByFunction,
    ViewChild,
    ViewContainerRef
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IFocusableOption, KBQ_WINDOW } from '@koobiq/components/core';
import { BehaviorSubject, Observable, of as observableOf, Subject, Subscription } from 'rxjs';
import type { FlatTreeControl } from './control/flat-tree-control';
import { TreeControl } from './control/tree-control';
import { KbqTreeNodeDef, KbqTreeNodeOutletContext } from './node';
import { KbqTreeNodeOutlet } from './outlet';
import {
    getTreeControlMissingError,
    getTreeMissingMatchingNodeDefError,
    getTreeMultipleDefaultNodeDefsError,
    getTreeNoValidDataSourceError
} from './tree-errors';
import {
    computeSiblingAriaMetadata,
    findNodeIndex,
    isDirectChildOfViewport,
    KbqTreeNodeAriaPosition
} from './virtual-scroll';

@Directive()
export class KbqTreeBase<T>
    implements AfterContentChecked, CdkVirtualScrollRepeater<T>, CollectionViewer, OnDestroy, OnInit
{
    protected differs = inject(IterableDiffers);
    protected changeDetectorRef = inject(ChangeDetectorRef);
    private readonly hostElementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly hostPlatform = inject(Platform);
    private readonly hostInjector = inject(Injector);
    private readonly hostNgZone = inject(NgZone);
    private readonly hostWindow = inject(KBQ_WINDOW, { optional: true });
    private readonly injectedViewport = inject(CdkVirtualScrollViewport, { optional: true });

    // TODO: Skipped for migration because:
    //  Subclass KbqTreeSelection overrides this input with a narrower type
    //  (FlatTreeControl<any>) via `@Input() declare`, which is incompatible
    //  with InputSignal<TreeControl<T>>. Migrate together as a follow-up.
    @Input() treeControl: TreeControl<T>;

    /**
     * Tracking function that will be used to check the differences in data changes. Used similarly
     * to `ngFor` `trackBy` function. Optimize node operations by identifying a node based on its data
     * relative to the function to know if a node should be added/removed/moved.
     * Accepts a function that takes two parameters, `index` and `item`.
     */
    readonly trackBy = input<TrackByFunction<T>>(undefined!);

    // Outlets within the tree's template where the dataNodes will be inserted.
    @ViewChild(KbqTreeNodeOutlet, { static: true }) nodeOutlet: KbqTreeNodeOutlet;

    /** The tree node template for the tree */
    @ContentChildren(KbqTreeNodeDef) nodeDefs: QueryList<KbqTreeNodeDef<T>>;

    // TODO(tinayuangao): Setup a listener for scrolling, emit the calculated view to viewChange.
    //     Remove the MAX_VALUE in viewChange
    /**
     * Stream containing the latest information on what rows are being displayed on screen.
     * Can be used by the data source to as a heuristic of what data should be provided.
     */
    viewChange = new BehaviorSubject<{ start: number; end: number }>({ start: 0, end: Number.MAX_VALUE });

    /** Differ used to find the changes in the data provided by the data source. */
    protected dataDiffer: IterableDiffer<T>;

    /** Stores the node definition that does not have a when predicate. */
    private defaultNodeDef: KbqTreeNodeDef<T> | null;

    /** Data subscription */
    private dataSubscription: Subscription | null;

    /** Level of nodes */
    private levels: Map<T, number> = new Map<T, number>();

    /** The template and node bound to each view, for updating or replacing reused views. */
    private readonly viewsByContext = new WeakMap<
        KbqTreeNodeOutletContext<T>,
        { definition: KbqTreeNodeDef<T>; node: KbqTreeNode<T> | null }
    >();

    /** Data index of the first row in the slice being rendered, excluding any leading rows. */
    private virtualSliceStart?: number;

    private _dataSource: DataSource<T> | Observable<T[]> | T[];

    private readonly dataStreamSubject = new BehaviorSubject<readonly T[]>([]);
    private ariaPositions = new Map<T, KbqTreeNodeAriaPosition>();
    private viewportResizeObserver: ResizeObserver | null = null;
    private lastViewportSize = 0;
    private pendingScrollNode: { node: T; behavior: ScrollBehavior } | null = null;

    /**
     * Stream of items exposed to `CdkVirtualScrollViewport` via `CdkVirtualScrollRepeater`.
     *
     * @docs-private
     */
    readonly dataStream: Observable<readonly T[]> = this.dataStreamSubject.asObservable();

    /** Attached virtual scroll viewport when this tree is a direct child of its content wrapper. */
    protected virtualScrollViewport: CdkVirtualScrollViewport | null = null;

    /** Full expanded/filtered node list in virtual scroll mode; empty in non-virtual mode. */
    protected allNodes: readonly T[] = [];

    /** Latest rendered range reported by the attached `CdkVirtualScrollViewport`. */
    protected renderedRange: ListRange = { start: 0, end: 0 };

    /** Whether this tree is directly hosted inside a `CdkVirtualScrollViewport`. */
    get isVirtualScroll(): boolean {
        return this.virtualScrollViewport !== null;
    }

    /** Number of leading virtual rows rendered before `allNodes` (e.g., `selectAll` in `KbqTreeSelection`). */
    protected get virtualLeadingItemsCount(): number {
        return 0;
    }

    /**
     * Provides a stream containing the latest data array to render. Influenced by the tree's
     * stream of view window (what dataNodes are currently on screen).
     * Data source can be an observable of data array, or a data array to render.
     */
    // TODO: Skipped for migration because:
    //  Accessor inputs cannot be migrated as they are too complex.
    @Input()
    get dataSource(): DataSource<T> | Observable<T[]> | T[] {
        return this._dataSource;
    }

    set dataSource(dataSource: DataSource<T> | Observable<T[]> | T[]) {
        if (this._dataSource !== dataSource) {
            this.switchDataSource(dataSource);
        }
    }

    protected readonly destroyRef = inject(DestroyRef);

    ngOnInit() {
        this.dataDiffer = this.differs.find([]).create(this.trackBy());

        if (!this.treeControl) {
            throw getTreeControlMissingError();
        }

        // Virtual scroll applies to flat trees only (`getLevel` is absent on `NestedTreeControl`).
        if (
            this.injectedViewport &&
            typeof this.treeControl.getLevel === 'function' &&
            isDirectChildOfViewport(this.hostElementRef.nativeElement, this.injectedViewport)
        ) {
            this.attachToVirtualScrollViewport(this.injectedViewport);
        }
    }

    ngOnDestroy() {
        this.nodeOutlet.viewContainer.clear();

        if (this._dataSource && typeof (this.dataSource as DataSource<T>).disconnect === 'function') {
            (this.dataSource as DataSource<T>).disconnect(this);
        }

        if (this.dataSubscription) {
            this.dataSubscription.unsubscribe();
            this.dataSubscription = null;
        }

        this.viewportResizeObserver?.disconnect();
        this.viewportResizeObserver = null;
        this.virtualScrollViewport?.detach();
        this.virtualScrollViewport = null;
        this.pendingScrollNode = null;
        this.allNodes = [];
        this.ariaPositions.clear();
        this.dataStreamSubject.complete();
    }

    ngAfterContentChecked() {
        const defaultNodeDefs = this.nodeDefs.filter((def) => !def.when);

        if (defaultNodeDefs.length > 1) {
            throw getTreeMultipleDefaultNodeDefsError();
        }

        this.defaultNodeDef = defaultNodeDefs[0];

        if (this.dataSource && this.nodeDefs && !this.dataSubscription) {
            this.observeRenderChanges();
        }
    }

    /**
     * Measures the rendered size of a range of items for `CdkVirtualScrollRepeater`.
     *
     * @docs-private
     */
    measureRangeSize(range: ListRange, orientation: 'horizontal' | 'vertical'): number {
        if (!this.hostPlatform.isBrowser || range.start >= range.end) {
            return 0;
        }

        const children = this.hostElementRef.nativeElement.children;
        const start = Math.max(0, range.start - this.renderedRange.start);
        const end = Math.min(children.length, range.end - this.renderedRange.start);

        if (start >= end) {
            return 0;
        }

        const firstRect = children[start]!.getBoundingClientRect();
        const lastRect = children[end - 1]!.getBoundingClientRect();

        return orientation === 'horizontal'
            ? Math.max(0, lastRect.right - firstRect.left)
            : Math.max(0, lastRect.bottom - firstRect.top);
    }

    /**
     * Scrolls the attached `CdkVirtualScrollViewport` to bring `node` into view.
     * No-op when the tree is not inside a virtual scroll viewport.
     */
    scrollToNode(node: T, behavior: ScrollBehavior = 'auto'): void {
        const viewport = this.virtualScrollViewport;

        if (!viewport) {
            return;
        }

        const index = this.findIndexInAllNodes(node);

        if (index === -1) {
            return;
        }

        if (viewport.getViewportSize() > 0) {
            this.pendingScrollNode = null;
            viewport.scrollToIndex(index + this.virtualLeadingItemsCount, behavior);
        } else {
            this.pendingScrollNode = { node, behavior };
        }
    }

    /**
     * 1-based sibling position for `aria-posinset` in virtual scroll mode; `null` when not virtualized.
     *
     * @docs-private
     */
    getNodeAriaPosInSet(data: T): number | null {
        if (!this.isVirtualScroll) {
            return null;
        }

        return this.ariaPositions.get(data)?.posInSet ?? null;
    }

    /**
     * Total sibling count for `aria-setsize` in virtual scroll mode; `null` when not virtualized.
     *
     * @docs-private
     */
    getNodeAriaSetSize(data: T): number | null {
        if (!this.isVirtualScroll) {
            return null;
        }

        return this.ariaPositions.get(data)?.setSize ?? null;
    }

    /** Re-emits the virtual data stream to reflect changes in `allNodes` or `virtualLeadingItemsCount`. */
    protected syncVirtualDataStream(): void {
        if (!this.isVirtualScroll) {
            return;
        }

        const leading = this.virtualLeadingItemsCount;

        if (leading === 0) {
            this.dataStreamSubject.next(this.allNodes);
        } else {
            this.dataStreamSubject.next([...(Array.from({ length: leading }) as T[]), ...this.allNodes]);
        }
    }

    /** Slices `allNodes` for `renderedRange`, updates `viewChange`, and renders the slice. */
    protected renderVirtualSlice(): void {
        if (!this.isVirtualScroll) {
            return;
        }

        const offset = this.virtualLeadingItemsCount;
        const totalLength = this.allNodes.length + offset;

        if (totalLength === 0) {
            this.emitViewChange(0, 0);
            this.renderNodeChanges([]);

            return;
        }

        let { start, end } = this.renderedRange;

        if (start >= totalLength) {
            this.virtualScrollViewport?.scrollToOffset(0);
            const span = Math.max(1, end - start);

            start = 0;
            end = Math.min(totalLength, span);
            this.renderedRange = { start, end };
        }

        const sliceStart = Math.max(0, start - offset);
        const sliceEnd = Math.max(sliceStart, Math.min(this.allNodes.length, end - offset));

        this.emitViewChange(sliceStart, sliceEnd);

        // Keep the offset available through overrides of `renderNodeChanges` and `insertNode`.
        const previousSliceStart = this.virtualSliceStart;

        this.virtualSliceStart = sliceStart;

        try {
            this.renderNodeChanges(this.allNodes.slice(sliceStart, sliceEnd));
        } finally {
            this.virtualSliceStart = previousSliceStart;
        }

        // Embedded views created while the viewport re-renders carry un-evaluated bindings until the
        // next change detection; with zone-based change detection nothing schedules one from here.
        this.changeDetectorRef.detectChanges();
    }

    private emitViewChange(start: number, end: number): void {
        const current = this.viewChange.value;

        if (current.start !== start || current.end !== end) {
            this.viewChange.next({ start, end });
        }
    }

    /** Subclass hook invoked after the attached virtual scroll viewport resizes to a non-zero size. */
    protected onViewportResized(): void {}

    /** Flushes any scroll target deferred while the viewport had zero size. */
    protected flushPendingScroll(): void {
        const pending = this.pendingScrollNode;
        const viewport = this.virtualScrollViewport;

        if (!pending || !viewport || viewport.getViewportSize() <= 0) {
            return;
        }

        const index = this.findIndexInAllNodes(pending.node);

        this.pendingScrollNode = null;

        if (index !== -1) {
            viewport.scrollToIndex(index + this.virtualLeadingItemsCount, pending.behavior);
        }
    }

    private attachToVirtualScrollViewport(viewport: CdkVirtualScrollViewport): void {
        this.virtualScrollViewport = viewport;
        viewport.attach(this);

        viewport.renderedRangeStream.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((range) => {
            this.hostNgZone.run(() => {
                this.renderedRange = range;
                this.renderVirtualSlice();
                this.flushPendingScroll();
            });
        });

        const ResizeObserverCtor = (this.hostWindow as (Window & { ResizeObserver?: typeof ResizeObserver }) | null)
            ?.ResizeObserver;

        if (this.hostPlatform.isBrowser && typeof ResizeObserverCtor === 'function') {
            const viewportEl = viewport.elementRef.nativeElement;

            this.lastViewportSize =
                viewport.orientation === 'horizontal' ? viewportEl.clientWidth : viewportEl.clientHeight;

            const observer = new ResizeObserverCtor((entries: ResizeObserverEntry[]) => {
                const entry = entries[entries.length - 1];
                const nextSize = entry
                    ? viewport.orientation === 'horizontal'
                        ? entry.contentRect.width
                        : entry.contentRect.height
                    : viewport.orientation === 'horizontal'
                      ? viewportEl.clientWidth
                      : viewportEl.clientHeight;

                if (nextSize === this.lastViewportSize) {
                    return;
                }

                const wasHidden = this.lastViewportSize === 0;

                this.lastViewportSize = nextSize;

                if (nextSize > 0) {
                    this.hostNgZone.run(() => {
                        viewport.checkViewportSize();

                        if (wasHidden) {
                            this.renderVirtualSlice();
                        }

                        this.onViewportResized();
                        this.flushPendingScroll();
                    });
                }
            });

            observer.observe(viewportEl);
            this.viewportResizeObserver = observer;
        }

        afterNextRender(() => this.flushPendingScroll(), { injector: this.hostInjector });
    }

    private recomputeAriaPositions(data: readonly T[]): void {
        const getLevel = this.treeControl?.getLevel ? (node: T) => this.treeControl.getLevel!(node) : () => 0;

        this.ariaPositions = computeSiblingAriaMetadata(data, getLevel);
    }

    private findIndexInAllNodes(node: T): number {
        const flatControl = this.treeControl as FlatTreeControl<T>;
        const getValue =
            typeof flatControl?.getValue === 'function' ? (item: T) => flatControl.getValue(item) : undefined;

        return findNodeIndex(this.allNodes, node, getValue, undefined);
    }

    /** Check for changes made in the data and render each change (node added/removed/moved). */
    renderNodeChanges(
        data: T[] | ReadonlyArray<T>,
        dataDiffer: IterableDiffer<T> = this.dataDiffer,
        viewContainer: ViewContainerRef = this.nodeOutlet.viewContainer,
        parentData?: T
    ): boolean {
        const changes = dataDiffer.diff(data);
        const sliceStart = this.getVirtualSliceStart(viewContainer, parentData);

        changes?.forEachOperation(
            (item: IterableChangeRecord<T>, adjustedPreviousIndex: number | null, currentIndex: number | null) => {
                if (item.previousIndex == null) {
                    this.insertNode(data[currentIndex!], currentIndex!, viewContainer, parentData);
                } else if (currentIndex == null) {
                    viewContainer.remove(adjustedPreviousIndex!);
                    this.levels.delete(item.item);
                } else {
                    const view = viewContainer.get(adjustedPreviousIndex!);

                    viewContainer.move(view!, currentIndex);
                }
            }
        );

        if (sliceStart !== undefined) {
            return this.refreshVirtualNodes(data, viewContainer, sliceStart) || changes !== null;
        }

        if (!changes) {
            return false;
        }

        // A node kept its identity but is a different object — what a data source that rebuilds its
        // nodes on every emission produces, a flattener among them. The view is reused, so the object
        // it and its `KbqTreeNode` still hold is gone from `dataNodes`, and every lookup keyed on the
        // node reference (`getDescendants`, `isExpanded`, the selection) would miss it.
        changes.forEachIdentityChange((record: IterableChangeRecord<T>) => {
            const view = this.getNodeView(viewContainer, record.currentIndex!);

            if (view) this.refreshNodeData(view.context, record.item);
        });

        this.changeDetectorRef.detectChanges();

        return true;
    }

    private getVirtualSliceStart(viewContainer: ViewContainerRef, parentData?: T): number | undefined {
        return parentData === undefined &&
            this.virtualSliceStart !== undefined &&
            viewContainer === this.nodeOutlet.viewContainer
            ? this.virtualSliceStart
            : undefined;
    }

    private getNodeView(
        viewContainer: ViewContainerRef,
        index: number
    ): EmbeddedViewRef<KbqTreeNodeOutletContext<T>> | null {
        return viewContainer.get(index) as EmbeddedViewRef<KbqTreeNodeOutletContext<T>> | null;
    }

    /** The `KbqTreeNode` directive behind an outlet view, for building per-node option lookups. */
    protected getNodeByContext(context: KbqTreeNodeOutletContext<T>): KbqTreeNode<T> | null {
        return this.viewsByContext.get(context)?.node ?? null;
    }

    private refreshVirtualNodes(data: readonly T[], viewContainer: ViewContainerRef, sliceStart: number): boolean {
        let changed = false;

        // The differ may omit retained rows that shifted when another row was inserted or removed.
        for (const [index, nodeData] of data.entries()) {
            const view = this.getNodeView(viewContainer, index);

            if (!view) continue;

            const { context } = view;
            const logicalIndex = sliceStart + index;
            const dataChanged = !Object.is(context.$implicit, nodeData);

            if (context.index === logicalIndex && !dataChanged) continue;

            const definition = this.getNodeDef(nodeData, logicalIndex);

            if (definition !== this.viewsByContext.get(context)?.definition) {
                this.levels.delete(context.$implicit);
                viewContainer.remove(index);
                this.createNodeView(nodeData, index, logicalIndex, definition, viewContainer);
            } else {
                context.index = logicalIndex;
                if (dataChanged) this.refreshNodeData(context, nodeData);
            }

            changed = true;
        }

        return changed;
    }

    private refreshNodeData(context: KbqTreeNodeOutletContext<T>, nodeData: T): void {
        const previousData = context.$implicit;

        context.$implicit = nodeData;

        this.levels.delete(previousData);
        this.levels.set(nodeData, context.level);

        const node = this.viewsByContext.get(context)?.node;

        if (node) {
            node.data = nodeData;
            node.refresh();
        }
    }

    /**
     * Finds the matching node definition that should be used for this node data. If there is only
     * one node definition, it is returned. Otherwise, find the node definition that has a when
     * predicate that returns true with the data. If none return true, return the default node
     * definition.
     */
    getNodeDef(data: T, i: number): KbqTreeNodeDef<T> {
        if (this.nodeDefs.length === 1) {
            return this.nodeDefs.first;
        }

        const nodeDef = this.nodeDefs.find((def) => def.when && def.when(i, data)) || this.defaultNodeDef;

        if (!nodeDef) {
            throw getTreeMissingMatchingNodeDefError();
        }

        return nodeDef;
    }

    /**
     * Create the embedded view for the data node template and place it in the correct index location
     * within the data node view container.
     */
    insertNode(nodeData: T, index: number, viewContainer?: ViewContainerRef, parentData?: T) {
        const container = viewContainer ?? this.nodeOutlet.viewContainer;
        const logicalIndex = index + (this.getVirtualSliceStart(container, parentData) ?? 0);
        const definition = this.getNodeDef(nodeData, logicalIndex);

        this.createNodeView(nodeData, index, logicalIndex, definition, container, parentData);
    }

    private createNodeView(
        nodeData: T,
        index: number,
        logicalIndex: number,
        definition: KbqTreeNodeDef<T>,
        container: ViewContainerRef,
        parentData?: T
    ): void {
        const context = new KbqTreeNodeOutletContext<T>(nodeData);

        context.index = logicalIndex;

        // If the tree is flat tree, then use the `getLevel` function in flat tree control
        // Otherwise, use the level of parent node.
        const treeControl = this.treeControl;

        if (treeControl.getLevel) {
            context.level = treeControl.getLevel(nodeData);
        } else if (typeof parentData !== 'undefined' && this.levels.has(parentData)) {
            context.level = this.levels.get(parentData)! + 1;
        } else {
            context.level = 0;
        }

        this.levels.set(nodeData, context.level);

        container.createEmbeddedView(definition.template, context, index);

        // Set the data to just created `KbqTreeNode`.
        // The `KbqTreeNode` created from `createEmbeddedView` will be saved in static variable
        //     `mostRecentTreeNode`. We get it from static variable and pass the node data to it.
        const node = KbqTreeNode.mostRecentTreeNode;

        if (node) node.data = nodeData;

        this.viewsByContext.set(context, { definition, node });
    }

    /** Set up a subscription for the data provided by the data source. */
    private observeRenderChanges() {
        let dataStream: Observable<T[] | ReadonlyArray<T>> | undefined;

        // Cannot use `instanceof DataSource` since the data source could be a literal with
        // `connect` function and may not extends DataSource.
        if (typeof (this._dataSource as DataSource<T>).connect === 'function') {
            dataStream = (this._dataSource as DataSource<T>).connect(this);
        } else if (this._dataSource instanceof Observable) {
            dataStream = this._dataSource;
        } else if (Array.isArray(this._dataSource)) {
            dataStream = observableOf(this._dataSource);
        }

        if (dataStream) {
            this.dataSubscription = dataStream.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => {
                if (this.isVirtualScroll) {
                    this.allNodes = data;
                    this.recomputeAriaPositions(data);
                    this.syncVirtualDataStream();
                    this.renderVirtualSlice();
                    this.flushPendingScroll();
                } else {
                    this.renderNodeChanges(data);
                }
            });
        } else {
            throw getTreeNoValidDataSourceError();
        }
    }

    /**
     * Switch to the provided data source by resetting the data and unsubscribing from the current
     * render change subscription if one exists. If the data source is null, interpret this by
     * clearing the node outlet. Otherwise start listening for new data.
     */
    private switchDataSource(dataSource: DataSource<T> | Observable<T[]> | T[]) {
        if (this._dataSource && typeof (this._dataSource as DataSource<T>).disconnect === 'function') {
            (this.dataSource as DataSource<T>).disconnect(this);
        }

        if (this.dataSubscription) {
            this.dataSubscription.unsubscribe();
            this.dataSubscription = null;
        }

        // Every rendered node belongs to the previous source, so none of them survives the switch. The
        // differ is reset below and no longer reports them as removals, which makes these two the only
        // things that drop the old nodes — for a null source and for a replacement source alike. Left
        // to the differ, `levels` would keep an entry, and with it a strong reference, for every node
        // of every source the tree has ever been given.
        this.nodeOutlet.viewContainer.clear();
        this.levels.clear();

        this._dataSource = dataSource;

        // The differ remembers the nodes of the previous source. Left in place, the first diff against
        // the new source is computed as a delta from data that is no longer rendered, so views are
        // reused for unrelated nodes or dropped entirely. The input can be assigned before `ngOnInit`,
        // so the differ may not exist yet — creating it here is then overwritten there, harmlessly.
        this.dataDiffer = this.differs.find([]).create(this.trackBy());

        if (this.isVirtualScroll) {
            this.allNodes = [];
            this.ariaPositions.clear();
            this.pendingScrollNode = null;
            this.syncVirtualDataStream();
        }

        if (dataSource && this.nodeDefs) {
            this.observeRenderChanges();
        }
    }
}

@Directive({
    selector: 'kbq-tree-node',
    host: {
        role: 'treeitem',
        '[attr.aria-level]': 'level + 1',
        '[attr.aria-posinset]': 'ariaPosInSet',
        '[attr.aria-setsize]': 'ariaSetSize'
    },
    exportAs: 'kbqTreeNode'
})
export class KbqTreeNode<T> implements IFocusableOption, OnDestroy {
    protected elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    tree = inject<KbqTreeBase<T>>(KbqTreeBase);

    /**
     * The most recently created `KbqTreeNode`. We save it in static variable so we can retrieve it
     * in `KbqTree` and set the data to it.
     */
    static mostRecentTreeNode: KbqTreeNode<any> | null = null;

    protected destroyed = new Subject<void>();

    /** Emits when the node's data object is replaced on a reused view, e.g. while virtual scrolling. */
    readonly refreshed = new Subject<void>();

    get data(): T {
        return this._data;
    }

    set data(value: T) {
        this._data = value;
    }

    private _data: T;

    get isExpanded(): boolean {
        return this.tree.treeControl.isExpanded(this.data);
    }

    get level(): number {
        const treeControl = this.tree.treeControl;

        return treeControl.getLevel ? treeControl.getLevel(this._data) : 0;
    }

    /** 1-based position within the sibling group when virtualized; `null` otherwise. */
    protected get ariaPosInSet(): number | null {
        const data = this._data;

        return data !== undefined ? this.tree.getNodeAriaPosInSet(data) : null;
    }

    /** Total number of siblings in the group when virtualized; `null` otherwise. */
    protected get ariaSetSize(): number | null {
        const data = this._data;

        return data !== undefined ? this.tree.getNodeAriaSetSize(data) : null;
    }

    constructor() {
        KbqTreeNode.mostRecentTreeNode = this;
    }

    ngOnDestroy() {
        this.destroyed.next();
        this.destroyed.complete();
        this.refreshed.complete();
    }

    /** Notifies directives holding the node (e.g. the row padding) that its data object was replaced. */
    refresh(): void {
        this.refreshed.next();
    }

    focus(): void {
        this.elementRef.nativeElement.focus();
    }
}
