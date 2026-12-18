import type { CollectionViewer, DataSource, ListRange } from '@angular/cdk/collections';
import { Platform } from '@angular/cdk/platform';
import { type CdkVirtualScrollRepeater, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import {
    type AfterContentChecked,
    type AfterContentInit,
    afterNextRender,
    ChangeDetectorRef,
    contentChildren,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    type EmbeddedViewRef,
    inject,
    Injector,
    input,
    isDevMode,
    type IterableChangeRecord,
    type IterableDiffer,
    IterableDiffers,
    NgZone,
    type OnDestroy,
    type OnInit,
    type Signal,
    type TrackByFunction,
    untracked,
    viewChild,
    type ViewContainerRef
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Observable, of as observableOf, Subject, type Subscription } from 'rxjs';
import { type IFocusableOption, KBQ_WINDOW, KbqStateSaving } from '@koobiq/components/core';
import type { FlatTreeControl } from './control/flat-tree-control';
import type { TreeControl } from './control/tree-control';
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
    type KbqTreeNodeAriaPosition
} from './virtual-scroll';

/** The persisted state of a tree — the values of the nodes that were expanded. */
export type KbqTreeState = string[];

/**
 * Coerces a raw persisted payload into a `KbqTreeState`, returning `null` for anything unrecognizable.
 *
 * Web storage is origin-wide and user-writable, so a payload is never trusted — without this, an entry
 * such as `{"a": null}` would reach `hasValue()` while restoring.
 */
const normalizeTreeState = (parsed: unknown): KbqTreeState | null => {
    if (!Array.isArray(parsed)) return null;

    const values = parsed.filter((value): value is string => typeof value === 'string');

    // An array that held nothing usable is somebody else's payload, not "nothing was expanded" — the
    // difference matters, because only the second one is a state worth keeping.
    return values.length || !parsed.length ? values : null;
};

/**
 * Rendering core of the tree.
 *
 * Originally forked from `@angular/cdk/tree` and maintained independently since: the node/outlet
 * contract, the option-based selection model and the filtering pipeline have all diverged, so
 * `@angular/cdk/tree` is deliberately not a dependency of this package and upstream fixes have to be
 * ported by hand.
 *
 * `C` narrows the tree control a concrete tree accepts, and so the type its `treeControl` binding is checked against.
 * The bound leaves out `expansionModel` and `trackBy`, the members typed by the control's key, so that it admits
 * a control of any key type: the model makes a control invariant in that type.
 */
@Directive()
export class KbqTreeBase<T, C extends Omit<TreeControl<T>, 'expansionModel' | 'trackBy'> = TreeControl<T>>
    implements AfterContentChecked, AfterContentInit, CdkVirtualScrollRepeater<T>, CollectionViewer, OnDestroy, OnInit
{
    protected differs = inject(IterableDiffers);
    protected changeDetectorRef = inject(ChangeDetectorRef);
    private readonly hostElementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly hostPlatform = inject(Platform);
    private readonly hostInjector = inject(Injector);
    private readonly hostNgZone = inject(NgZone);
    private readonly hostWindow = inject(KBQ_WINDOW, { optional: true });
    private readonly injectedViewport = inject(CdkVirtualScrollViewport, { optional: true });

    /**
     * Persistence of the expanded state, applied as a host directive by the concrete tree components.
     * Optional because `KbqTreeBase` is exported: a tree without the directive persists nothing.
     */
    private readonly stateSaving = inject(KbqStateSaving, { optional: true });

    /** @docs-private */
    readonly treeControlInput = input<C>(undefined!, { alias: 'treeControl' });

    /**
     * Tracking function that will be used to check the differences in data changes. Used similarly
     * to `ngFor` `trackBy` function. Optimize node operations by identifying a node based on its data
     * relative to the function to know if a node should be added/removed/moved.
     * Accepts a function that takes two parameters, `index` and `item`.
     *
     * Views are reused for nodes the function reports as unchanged, which a data source that rebuilds
     * its node objects on every emission — a flattener among them — otherwise cannot get.
     *
     * Defaults to the `trackBy` of the tree control, read when the tree initializes and when the data source changes.
     */
    readonly trackBy = input<TrackByFunction<T>>(undefined!);

    private readonly nodeOutletQuery = viewChild(KbqTreeNodeOutlet);

    /** The tree node template for the tree */
    readonly nodeDefs: Signal<readonly KbqTreeNodeDef<T>[]> = contentChildren(KbqTreeNodeDef);

    /**
     * Stream containing the latest information on what rows are being displayed on screen.
     * Can be used by the data source to as a heuristic of what data should be provided.
     *
     * The tree renders every expanded node eagerly, so the window is the whole data set; a data source
     * cannot use it to page or virtualize. Windowing would have to emit a real range from a scroll
     * listener here first.
     */
    viewChange = new BehaviorSubject<{ start: number; end: number }>({ start: 0, end: Number.MAX_VALUE });

    /**
     * Differ used to find the changes in the data provided by the data source. Replaced in `ngOnInit`, once the
     * `trackBy` it identifies nodes by is bound, and whenever the data source changes.
     */
    protected dataDiffer: IterableDiffer<T> = this.differs.find([]).create();

    protected readonly destroyRef = inject(DestroyRef);

    /** @docs-private */
    readonly dataSourceInput = input<DataSource<T> | Observable<T[]> | T[] | null | undefined>(undefined, {
        alias: 'dataSource'
    });

    /** Stores the node definition that does not have a when predicate. */
    private defaultNodeDef?: KbqTreeNodeDef<T> | null;

    /** Data subscription */
    private dataSubscription?: Subscription | null;

    /** Level of nodes */
    private levels: Map<T, number> = new Map<T, number>();

    /** Most recently constructed node of this tree, see `registerNode`. */
    private recentNode: KbqTreeNode<T> | null = null;

    /** The template and node bound to each view, for updating or replacing reused views. */
    private readonly viewsByContext = new WeakMap<
        KbqTreeNodeOutletContext<T>,
        { definition: KbqTreeNodeDef<T>; node: KbqTreeNode<T> | null }
    >();

    /** Data index of the first row in the slice being rendered, excluding any leading rows. */
    private virtualSliceStart?: number;

    /**
     * Values from the persisted state whose node has not appeared in `treeControl.dataNodes` yet —
     * applied as the nodes show up, and dropped the first time each node is seen.
     */
    private pendingValues = new Set<string>();

    /** The `dataNodes` the last restore ran against, so an unchanged list is not walked again. */
    private lastRestoredDataNodes: readonly T[] | null = null;

    /**
     * Whether the persisted state has been read. `KbqTreeSelect` calls `ngAfterContentInit()` by hand on
     * the tree it projects into its panel, and a second read would resurrect values the user dismissed.
     */
    private hasRead = false;

    /** Whether the dev-mode warnings below have already been logged, so each is logged once. */
    private warnedAboutTreeControl = false;
    private warnedAboutValues = false;
    private _dataSource: DataSource<T> | Observable<T[]> | T[] | null = null;

    /** Whether `ngAfterContentChecked` has run, i.e. the node definitions the first render needs are resolved. */
    private contentChecked = false;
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

    /** Controls the expanded state and holds the data nodes of the tree. */
    get treeControl(): C {
        return this.treeControlInput();
    }

    /** {@link treeControl} as state saving reads it: by node value, which only a `FlatTreeControl` has. */
    private get flatTreeControl(): FlatTreeControl<T, unknown> {
        const treeControl: Omit<TreeControl<T>, 'expansionModel' | 'trackBy'> = this.treeControl;

        return treeControl as FlatTreeControl<T, unknown>;
    }

    /** Outlet within the tree's template where the data nodes are inserted. */
    get nodeOutlet(): KbqTreeNodeOutlet {
        return this.nodeOutletQuery()!;
    }

    /**
     * Provides a stream containing the latest data array to render. Influenced by the tree's
     * stream of view window (what dataNodes are currently on screen).
     * Data source can be an observable of data array, or a data array to render.
     */
    get dataSource(): DataSource<T> | Observable<T[]> | T[] | null {
        return this._dataSource;
    }

    /**
     * Whether state is currently persisted for this tree — restored on init, or written since.
     * Always `false` while `useStateSaving` is unset, and `false` again after `clearSavedState()`.
     */
    get hasSavedState(): boolean {
        return this.stateSaving?.state != null;
    }

    /** Whether this tree reads and writes its expanded state at all. */
    private get persists(): boolean {
        if (!this.stateSaving?.useStateSaving()) return false;

        // A tree that is not in the document has no stable key — the default resolver derives one from
        // the path to `<body>`. That is the ordinary state of a tree projected into an overlay, such as
        // the one `kbq-tree-select` renders into its panel, whose expansion is transient UI rather than
        // a setting worth carrying to the next visit.
        if (!this.stateSaving.host?.isConnected) return false;

        if (typeof this.flatTreeControl.getValue !== 'function') {
            if (isDevMode() && !this.warnedAboutTreeControl) {
                this.warnedAboutTreeControl = true;

                // eslint-disable-next-line no-console
                console.warn(
                    'kbq-tree: state saving is enabled, but the tree control has no `getValue`. ' +
                        'Expansion is persisted by node value, and a node object does not survive a ' +
                        'reload, so nothing is persisted. Use `FlatTreeControl`, or unset ' +
                        '`useStateSaving`.'
                );
            }

            return false;
        }

        return true;
    }

    constructor() {
        // Switching the source drops the rendered nodes and resubscribes, which a bound value alone does not do. A
        // binding back to `undefined` clears the tree as `null` does; an unbound input equals the initial `null`.
        effect(() => {
            const dataSource = this.dataSourceInput() ?? null;

            untracked(() => {
                if (dataSource !== this._dataSource) this.switchDataSource(dataSource);
            });
        });
    }

    ngOnInit() {
        this.dataDiffer = this.createDataDiffer();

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

    ngAfterContentInit(): void {
        // Before `ngAfterContentChecked` connects the data source, so the restored nodes are expanded
        // ahead of the first render rather than causing a second one.
        if (this.hasRead || !this.persists) return;

        this.hasRead = true;

        // The state lives under the new key now, so restore from it.
        this.stateSaving!.keyChanges.subscribe(() => this.restoreState());

        this.restoreState();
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
        const defaultNodeDefs = this.nodeDefs().filter((def) => !def.when);

        if (defaultNodeDefs.length > 1) {
            throw getTreeMultipleDefaultNodeDefsError();
        }

        this.defaultNodeDef = defaultNodeDefs[0];
        this.contentChecked = true;

        if (this.dataSource && this.nodeDefs().length && !this.dataSubscription) {
            this.observeRenderChanges();
        }
    }

    /** Reads the persisted expansion and applies it. Runs while initializing, and again on a key change. */
    private restoreState(): void {
        if (!this.persists) return;

        const savedState = this.stateSaving!.read(normalizeTreeState);

        this.pendingValues = new Set(savedState ?? []);

        // The memo that keeps one batch of nodes from being examined twice. A restore from another key
        // has new values to match against the same nodes, so it has to be allowed to look again.
        this.lastRestoredDataNodes = null;

        this.restorePending();
    }

    /**
     * Persists the values of the currently expanded nodes.
     *
     * Called for every expansion and collapse a user performs. Expansion driven by the application —
     * `treeControl.expandAll()`, or writing to `expansionModel` — is not persisted; call this to record it.
     *
     * A no-op while a filter is active: what is expanded then is the result set, not a chosen state.
     */
    saveState(): void {
        // Untracked, as in `clearSavedState()`: called from a consumer's `effect()`, the inputs read on the way would
        // make the effect run again whenever they change.
        untracked(() => {
            if (!this.persists || this.treeControl.hasActiveFilter) return;

            this.stateSaving!.write(this.expandedValues());
        });
    }

    /**
     * Removes the state persisted for this tree.
     *
     * Persistence itself stays on — the next expansion is written again.
     */
    clearSavedState(): void {
        untracked(() => this.stateSaving?.clear());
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
        const flatControl = this.flatTreeControl;
        const getValue =
            typeof flatControl?.getValue === 'function' ? (item: T) => flatControl.getValue(item) : undefined;
        const trackBy = flatControl?.trackBy;

        return findNodeIndex(this.allNodes, node, getValue, trackBy);
    }

    /** Check for changes made in the data and render each change (node added/removed/moved). */
    renderNodeChanges(
        data: T[] | ReadonlyArray<T>,
        dataDiffer: IterableDiffer<T> = this.dataDiffer,
        viewContainer: ViewContainerRef = this.nodeOutlet.viewContainer,
        parentData?: T
    ) {
        if (this.applyNodeChanges(data, dataDiffer, viewContainer, parentData)) {
            this.changeDetectorRef.detectChanges();
        }
    }

    /**
     * Applies the data changes to the view container without running change detection, and reports
     * whether anything moved. Split out of `renderNodeChanges` so a subclass can update the state its
     * own template reads before the single change-detection pass, instead of running a second one.
     *
     * @docs-private
     */
    protected applyNodeChanges(
        data: T[] | ReadonlyArray<T>,
        dataDiffer: IterableDiffer<T>,
        viewContainer: ViewContainerRef,
        parentData?: T
    ): boolean {
        const changes = dataDiffer.diff(data);
        const sliceStart = this.getVirtualSliceStart(viewContainer, parentData);

        changes?.forEachOperation(
            (item: IterableChangeRecord<T>, adjustedPreviousIndex: number | null, currentIndex: number | null) => {
                if (item.previousIndex == null) {
                    this.insertNode(data[currentIndex!]!, currentIndex!, viewContainer, parentData);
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

        // A node kept its identity but is a different object — what a data source that rebuilds its
        // nodes on every emission produces, a flattener among them. The view is reused, so the object
        // it and its `KbqTreeNode` still hold is gone from `dataNodes`, and every lookup keyed on the
        // node reference (`getDescendants`, `isExpanded`, the selection) would miss it.
        changes?.forEachIdentityChange((record: IterableChangeRecord<T>) => {
            const view = this.getNodeView(viewContainer, record.currentIndex!);

            if (view) this.refreshNodeData(view, record.item);
        });

        return changes !== null;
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
                if (dataChanged) this.refreshNodeData(view, nodeData);
            }

            changed = true;
        }

        return changed;
    }

    private refreshNodeData(view: EmbeddedViewRef<KbqTreeNodeOutletContext<T>>, nodeData: T): void {
        const { context } = view;
        const previousData = context.$implicit;

        context.$implicit = nodeData;

        if (this.treeControl.getLevel) {
            context.level = this.treeControl.getLevel(nodeData);
        }

        this.levels.delete(previousData);
        this.levels.set(nodeData, context.level);

        const node = this.viewsByContext.get(context)?.node;

        if (node) {
            node.data = nodeData;
            node.refresh();
        }

        view.markForCheck();
    }

    /**
     * Finds the matching node definition that should be used for this node data. If there is only
     * one node definition, it is returned. Otherwise, find the node definition that has a when
     * predicate that returns true with the data. If none return true, return the default node
     * definition.
     */
    getNodeDef(data: T, i: number): KbqTreeNodeDef<T> {
        const nodeDefs = this.nodeDefs();

        if (nodeDefs.length === 1) {
            return nodeDefs[0]!;
        }

        const nodeDef = nodeDefs.find((def) => def.when && def.when(i, data)) || this.defaultNodeDef;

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

        // The `KbqTreeNode` instantiated by `createEmbeddedView` registers itself here on construction,
        // which is the only handle onto it — the embedded view exposes its context, not its directives.
        const node = this.recentNode;

        if (node) node.data = nodeData;

        this.viewsByContext.set(context, { definition, node });
        this.recentNode = null;
    }

    /**
     * Called by a `KbqTreeNode` while it is being constructed, so `insertNode` can hand it its data.
     *
     * @docs-private
     */
    registerNode(node: KbqTreeNode<T>): void {
        this.recentNode = node;
    }

    /**
     * Expands every pending value whose node is present, and stops tracking it.
     *
     * Idempotent, and safe to call on every render: the pending set only shrinks, so a tree that has
     * restored everything does no work at all.
     */
    private restorePending(): void {
        if (!this.pendingValues.size) return;

        const currentNodes = this.treeControl.dataNodes;

        // Nothing new to match against. Deliberately does not record an empty list, so the first real
        // batch of an asynchronously loaded tree is still examined.
        if (currentNodes === this.lastRestoredDataNodes || !currentNodes?.length) return;

        this.lastRestoredDataNodes = currentNodes;

        const treeControl = this.flatTreeControl;
        const found: T[] = [];

        for (const value of this.pendingValues) {
            const node = treeControl.hasValue(value);

            if (node) {
                found.push(node);
                this.pendingValues.delete(value);
            }
        }

        // Straight at the model rather than through `expand()`, which is a no-op while a filter is
        // active — restoring must not depend on what the user happens to be searching for.
        if (found.length) {
            const { trackBy } = treeControl;
            const keys = trackBy ? found.map((node) => trackBy(node)) : found;

            this.stateSaving!.applying(() => treeControl.expansionModel.select(...keys));
        }
    }

    /** The values of the nodes that are currently expanded, plus the ones still waiting to appear. */
    private expandedValues(): KbqTreeState {
        const treeControl = this.flatTreeControl;
        const expanded: string[] = [];
        let skipped = false;

        // With `trackBy` the model holds keys, which have no value: only the current nodes map back to them.
        const expandedNodes = treeControl.trackBy
            ? (treeControl.dataNodes ?? []).filter((node) => treeControl.isExpanded(node))
            : (treeControl.expansionModel.selected as T[]);

        for (const node of expandedNodes) {
            const value = treeControl.getValue(node);

            if (typeof value === 'string') {
                expanded.push(value);
            } else {
                skipped = true;
            }
        }

        if (skipped && isDevMode() && !this.warnedAboutValues) {
            this.warnedAboutValues = true;

            // eslint-disable-next-line no-console
            console.warn(
                'kbq-tree: `getValue` returned a value that is not a string for at least one node. ' +
                    'Expansion is persisted as JSON keyed by that value, so those nodes are left out.'
            );
        }

        // Union with what is still pending: on a tree whose data arrives in batches the expanded nodes
        // are only part of what was saved, and writing the snapshot alone would drop every branch that
        // has not been loaded yet.
        return [...new Set([...expanded, ...this.pendingValues])];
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

                // On a microtask, and only while something is still pending: expanding re-enters this
                // very subscription — the flat data source merges `expansionModel.changed` — and
                // `renderNodeChanges` has just run `detectChanges()`.
                if (this.pendingValues.size) {
                    void Promise.resolve().then(() => this.restorePending());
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
    private switchDataSource(dataSource: DataSource<T> | Observable<T[]> | T[] | null) {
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
        // reused for unrelated nodes or dropped entirely.
        this.dataDiffer = this.createDataDiffer();

        if (this.isVirtualScroll) {
            this.allNodes = [];
            this.ariaPositions.clear();
            this.pendingScrollNode = null;
            this.syncVirtualDataStream();
        }

        // Not before the first `ngAfterContentChecked`: that is where the default node definition is resolved,
        // and a render ahead of it finds no definition for the nodes and throws, taking the subscription down
        // with it and leaving the tree permanently empty. The initial render is picked up there; a later
        // source swap is observed here right away.
        if (dataSource && this.contentChecked && this.nodeDefs().length) {
            this.observeRenderChanges();
        }
    }

    private createDataDiffer(): IterableDiffer<T> {
        // The bound of `C` leaves `trackBy` out; the key type is the control's own, so it is read as `unknown` here.
        const controlTrackBy = (this.treeControl as Pick<TreeControl<T, unknown>, 'trackBy'> | undefined)?.trackBy;
        const trackBy = this.trackBy() ?? (controlTrackBy && ((_: number, node: T) => controlTrackBy(node)));

        return this.differs.find([]).create(trackBy);
    }
}

// `KbqTree` declares `role="tree"`, whose owned elements have to be `treeitem`s — and a bare
// `kbq-tree-node` is the only kind of row it can render, since `KbqTreeOption` needs a parent only
// `KbqTreeSelection` provides. The nodes are rendered flat into a single outlet, so the depth an AT
// reports comes from `aria-level` rather than from the DOM.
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
    /**
     * The most recently created `KbqTreeNode`, across every tree on the page.
     *
     * @deprecated Kept for backwards compatibility only — the tree hands a node its data through
     * `KbqTreeBase.registerNode`, which is scoped to the tree that owns the node. Will be removed in 22.0.0.
     */
    static mostRecentTreeNode: KbqTreeNode<any> | null = null;

    protected elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    tree = inject<KbqTreeBase<T>>(KbqTreeBase);

    private _data?: T;

    protected destroyed = new Subject<void>();

    /**
     * Emits after the tree reused this node's view for a different data object, so a directive on the
     * same element can re-derive what it computed from the previous one.
     *
     * @docs-private
     */
    readonly refreshed = new Subject<void>();

    /**
     * Data node the row renders, which the tree assigns once it has created the row. `undefined` before that, and
     * for a row the tree does not create from a node, such as the "select all" row of `kbq-tree-selection`.
     */
    get data(): T | undefined {
        return this._data;
    }

    set data(value: T) {
        this._data = value;
    }

    get isExpanded(): boolean {
        const data = this._data;

        return data !== undefined && this.tree.treeControl.isExpanded(data);
    }

    get level(): number {
        const treeControl = this.tree.treeControl;
        const data = this._data;

        return treeControl.getLevel && data !== undefined ? treeControl.getLevel(data) : 0;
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

        this.tree.registerNode(this);
    }

    ngOnDestroy() {
        this.destroyed.next();
        this.destroyed.complete();

        this.refreshed.complete();
    }

    /**
     * Called by the tree once `data` has been replaced on a reused view. State a subclass derived from
     * the previous node — its value, its level — is stale at this point and has to be recomputed.
     *
     * @docs-private
     */
    refresh(): void {
        this.refreshed.next();
    }

    focus(): void {
        this.elementRef.nativeElement.focus();
    }
}
