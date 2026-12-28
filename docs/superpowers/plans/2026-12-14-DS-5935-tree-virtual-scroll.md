# DS-5935 — Tree Virtual Scroll Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add first-class virtual scroll support to `kbq-tree`, `kbq-tree-selection`, and `kbq-tree-select` via external `<cdk-virtual-scroll-viewport>`, incorporating all `DS-5144` fixes and `DS-5935`/`AM-25741` keyboard, scroll, and ARIA requirements.

**Architecture:** `KbqTreeBase` implements `CdkVirtualScrollRepeater<T>` and attaches to an optional `CdkVirtualScrollViewport` ancestor only when the tree host is a direct child of that viewport's `.cdk-virtual-scroll-content-wrapper`. `KbqTreeBase` stores the full expanded/filtered `allNodes`, exposes `dataStream` (including the `selectAll` leading slot when active), emits real `ListRange` updates on `viewChange`, and slices `allNodes` into the existing `applyNodeChanges` pipeline while `KbqTreeSelection` and `KbqTreeSelect` coordinate full-tree range selection, keyboard navigation, scroll-to-selected, hidden-viewport recovery, and WAI-ARIA metadata.

**Tech Stack:** Angular 21 (zoneless, `OnPush`, signals), `@angular/cdk/scrolling` (`CdkVirtualScrollViewport`, `CdkVirtualScrollRepeater`), RxJS, Vitest + jsdom + axe-core, Playwright (Docker), Koobiq API Extractor & MDX docs pipeline.

**Spec:** [docs/superpowers/specs/2026-12-14-DS-5935-tree-virtual-scroll-design.md](../specs/2026-12-14-DS-5935-tree-virtual-scroll-design.md)

## Global Constraints

- **Zoneless Angular 21 + `OnPush`:** `CdkVirtualScrollViewport` runs `attach()` and `renderedRangeStream` outside Angular's zone; scroll-driven renders must trigger CD explicitly (`detectChanges`/`markForCheck`) and refresh content queries without `zone.js`. Never use `fakeAsync`/`tick`/`flush` in specs (ESLint bans them); drive time with `vi.useFakeTimers()` or `await fixture.whenStable()`.
- **SSR & Browser globals:** Never read bare `window`/`document`/`ResizeObserver` without `Platform.isBrowser` / `KBQ_WINDOW` / `DOCUMENT` (`no-restricted-globals` applies to library, docs, and examples).
- **Entry-point boundaries:** `@koobiq/components/tree` and `@koobiq/components/tree-select` compile against each other's typings. Any member `tree-select` reads from `tree` must be public (marked `@docs-private` if not consumer-facing, never `@internal`). Whole non-exported/internal helpers stay inside `packages/components/tree/`.
- **Focus & Key Manager:** Use `FocusKeyManager` from `@koobiq/components/core` (never CDK). Deferred focus restoration must use `FocusMonitor.focusVia(el, origin)` so `.cdk-keyboard-focused` appears; never call `Element.scrollIntoView()` inside overlays.
- **Styles (`ViewEncapsulation.None`):** Scope every `.cdk-virtual-scroll-*` override strictly to Koobiq tree / tree-select selectors.
- **No breaking changes & strict typings:** Non-virtual trees keep identical API, behavior, and DOM. `noUncheckedIndexedAccess` is on; `check-public-api-any` must not grow; test-only symbols carry no `Kbq`/`kbq-` prefix.
- **Verification gates:** Every spec edit runs `yarn run check-spec-types`; every `e2e.ts` edit runs `npx tsc --noEmit -p packages/e2e/tsconfig.app.json` and `yarn run check-e2e-types`; screenshots run only in Docker (`yarn run e2e:docker`).

## Review Focus

1. **Stale `pendingFocus` / `pendingScrollNode` on rapid data/filter change:** Pressing `End` or calling `writeValue`, then immediately filtering out or replacing `dataSource.data` before the target row renders, must cancel pending focus/scroll cleanly without throwing or moving focus to an unrelated row. _(Pinned in Task 5.)_
2. **Duplicate node values & `trackBy` node-object replacement across scroll:** When `dataSource.data` rebuilds flat node instances on every emission with `trackBy` (or two nodes share `getValue()`), `shiftAnchorNode`, `activeNode`, `aria-posinset`/`aria-setsize`, and `scrollToNode` must match by identity first, then `trackBy` key, then `getValue` without mis-targeting another row. _(Pinned in Tasks 2, 4, 5.)_
3. **Shrinking tree while scrolled deep (filter or collapse from row #5000 down to 3 rows):** `renderedRange` and scroll offset must clamp cleanly so the remaining rows render at the top of the viewport instead of leaving a blank viewport above `scrollTop`. _(Pinned in Task 3.)_
4. **All nodes disabled or empty tree (`allNodes = []`) under virtual scroll:** Pressing `Home`/`End`/`PageUp`/`PageDown`/`ArrowUp`/`ArrowDown`/type-ahead or enabling `selectAll` must be safe no-ops (no infinite loops, no `NaN` scroll offsets, no `selectAll` row on an empty tree). _(Pinned in Tasks 2, 4, 5.)_
5. **Dynamic `selectAll` toggle while scrolled past index 0 (`start > 0`):** Toggling `[selectAll]` at runtime shifts every virtual index by `±1`; `dataStream` length and the rendered slice must recompute immediately so row alignment does not drift by one `itemSize`. _(Pinned in Task 4.)_

---

## File Structure

- **Create:**
    - `packages/components/tree/virtual-scroll.ts` — internal helpers (`isDirectChildOfViewport`, `computeSiblingAriaMetadata`, `findNodeIndex`, `findNextEnabledIndex`, `findAncestorIndex`, `findFirstChildIndex`, `findTypeAheadIndex`).
    - `packages/components/tree/virtual-scroll.spec.ts` — Vitest unit specs for helpers, `KbqTreeBase`, `KbqTree`, `KbqTreeOption`, and `KbqTreeSelection` virtual scroll.
    - `packages/docs-examples/components/tree/tree-virtual-scroll/tree-virtual-scroll-example.ts` + `l10n.ts`
    - `packages/docs-examples/components/tree-select/tree-select-virtual-scroll/tree-select-virtual-scroll-example.ts` + `l10n.ts`
- **Modify:**
    - `packages/components/tree/data-source/flat-data-source.ts` & `flat-data-source.spec.ts`
    - `packages/components/tree/tree-base.ts`
    - `packages/components/tree/tree-option.component.ts`
    - `packages/components/tree/tree-selection.component.ts`
    - `packages/components/tree/tree.scss` & `packages/components/tree/tree-selection.scss`
    - `packages/components/tree-select/tree-select.html`, `tree-select.component.ts`, `tree-select.scss`, `tree-select.component.spec.ts`
    - `packages/components/tree/e2e.ts` & `e2e.playwright-spec.ts`
    - `packages/components/tree-select/e2e.ts` & `e2e.playwright-spec.ts`
    - `packages/docs-examples/components/tree/index.ts` & `packages/docs-examples/components/tree-select/index.ts` (+ generated `example-module.ts`, `loader/index.ts`)
    - `packages/components/tree/tree.{en,ru}.mdx`, `packages/components/tree-select/tree-select.{en,ru}.mdx`, `apps/docs/src/app/structure.ts`
    - `tools/public_api_guard/components/tree.api.md` & `tools/public_api_guard/components/tree-select.api.md`

---

### Task 1: Decouple `KbqTreeFlatDataSource.connect()` from `viewChange`

**Files:**

- Modify: `packages/components/tree/data-source/flat-data-source.ts:186-210`
- Test: `packages/components/tree/data-source/flat-data-source.spec.ts`

**Interfaces:**

- Consumes: none
- Produces: `KbqTreeFlatDataSource.connect(collectionViewer: CollectionViewer): Observable<F[]>` emits on initial subscribe (via `flattenedData` `BehaviorSubject`) and on `flattenedData` / `expansionModel.changed` / `filterModel.changed`, never re-running `expandFlattenedNodes` or wiping filter results when `collectionViewer.viewChange` emits.

- [ ] **Step 1: Write the failing tests in `packages/components/tree/data-source/flat-data-source.spec.ts`**

Add two tests inside `describe('KbqTreeFlatDataSource', ...)`:

```ts
it('should not re-run expandFlattenedNodes when viewChange emits', () => {
    dataSource.data = buildData();
    const expandSpy = vi.spyOn(flattener, 'expandFlattenedNodes');

    dataSource.connect(collectionViewer).subscribe();
    expandSpy.mockClear();

    (collectionViewer.viewChange as BehaviorSubject<{ start: number; end: number }>).next({ start: 1, end: 5 });

    expect(expandSpy).not.toHaveBeenCalled();
});

it('should preserve active filter results when viewChange emits', async () => {
    const emissions: string[][] = [];

    dataSource.data = buildData();
    dataSource.connect(collectionViewer).subscribe((nodes) => emissions.push(names(nodes)));

    control.applyFilter('draft');
    await Promise.resolve();
    expect(emissions.at(-1)).toEqual(['root', 'documents', 'draft']);

    (collectionViewer.viewChange as BehaviorSubject<{ start: number; end: number }>).next({ start: 0, end: 2 });

    expect(emissions.at(-1)).toEqual(['root', 'documents', 'draft']);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run packages/components/tree/data-source/flat-data-source.spec.ts`
Expected: FAIL on both new tests (`expandSpy` called once; filter results overwritten with `['root', 'other']`).

- [ ] **Step 3: Update `KbqTreeFlatDataSource.connect()` in `packages/components/tree/data-source/flat-data-source.ts`**

Remove `collectionViewer.viewChange` from the `merge(...)` in `connect(_collectionViewer: CollectionViewer): Observable<F[]>`. Keep `this.treeControl.expansionModel.changed`, `this.treeControl.filterModel.changed`, and `this.flattenedData` (which is a `BehaviorSubject` and therefore still triggers the synchronous initial emission). Keep the `collectionViewer` parameter in the `connect` signature to satisfy `DataSource<F>`.

- [ ] **Step 4: Run tests and type-check**

Run: `npx vitest run packages/components/tree/data-source/flat-data-source.spec.ts && yarn run check-spec-types`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/components/tree/data-source/flat-data-source.ts packages/components/tree/data-source/flat-data-source.spec.ts
git commit -m "fix(tree): keep flat data source from re-expanding on viewChange (#DS-5935)"
```

---

### Task 2: Pure Virtual-Scroll Helpers (ARIA Sibling Metadata & Full-Tree Navigation Index Math)

**Files:**

- Create: `packages/components/tree/virtual-scroll.ts`
- Create: `packages/components/tree/virtual-scroll.spec.ts`

**Interfaces:**

- Consumes: `CdkVirtualScrollViewport` type from `@angular/cdk/scrolling`, `TreeControl` / `FlatTreeControl` types from `./control/*`.
- Produces (exported from `./virtual-scroll.ts` for internal use inside `packages/components/tree/` only — not re-exported in `public-api.ts`):
    - `interface KbqTreeNodeAriaPosition { readonly posInSet: number; readonly setSize: number }`
    - `isDirectChildOfViewport(hostElement: HTMLElement, viewport: CdkVirtualScrollViewport): boolean`
    - `computeSiblingAriaMetadata<T>(nodes: readonly T[], getLevel: (node: T) => number): WeakMap<T, KbqTreeNodeAriaPosition>`
    - `findNodeIndex<T>(nodes: readonly T[], target: T, getValue?: (node: T) => unknown, trackBy?: (node: T) => unknown): number`
    - `findNextEnabledIndex<T>(nodes: readonly T[], startIndex: number, delta: 1 | -1, isDisabled: (node: T) => boolean, leadingCount?: number): number`
    - `findAncestorIndex<T>(nodes: readonly T[], activeDataIndex: number, getLevel: (node: T) => number, isDisabled: (node: T) => boolean): number`
    - `findFirstChildIndex<T>(nodes: readonly T[], activeDataIndex: number, getLevel: (node: T) => number, isDisabled: (node: T) => boolean): number`
    - `findTypeAheadIndex<T>(nodes: readonly T[], activeDataIndex: number, query: string, getViewValue: (node: T) => string, isDisabled: (node: T) => boolean): number`

- [ ] **Step 1: Write failing unit tests for all helpers in `packages/components/tree/virtual-scroll.spec.ts`**

Cover:

- `computeSiblingAriaMetadata`:
    - Flat root siblings (`level: 0`) get `posInSet: 1..k, setSize: k`.
    - Deeply nested tree (`rootA [child1 [grand1, grand2], child2], rootB [child3]`): each sibling group gets its own 1-based `posInSet` and `setSize` (`rootA`: 1/2, `child1`: 1/2, `grand1`: 1/2, `grand2`: 2/2, `child2`: 2/2, `rootB`: 2/2, `child3`: 1/1).
    - Non-contiguous level jumps (`0 -> 2 -> 2 -> 1 -> 0`) do not throw and group siblings accurately.
    - Empty array returns empty `WeakMap`.
- `findNodeIndex` _(Review Focus #2)_:
    - Matches by reference first even when two nodes share the same `getValue()`.
    - Falls back to `trackBy` key when node object was replaced.
    - Falls back to `getValue` when no `trackBy` is provided.
    - Returns `-1` when absent.
- `findNextEnabledIndex` _(Review Focus #4)_:
    - Skips disabled nodes forward and backward; supports `leadingCount = 1` (index `0` is enabled `selectAll`, data nodes start at `1`).
    - Returns `-1` when all nodes are disabled or `nodes` is empty (no infinite loop).
- `findAncestorIndex` and `findFirstChildIndex`:
    - `findAncestorIndex` skips a disabled parent and narrows `level` to that disabled parent's level (does not jump to an unrelated preceding sibling of the disabled parent).
    - `findFirstChildIndex` skips disabled children and stops as soon as `level <= activeLevel`.
- `findTypeAheadIndex`:
    - Wraps around `(activeDataIndex + 1) % nodes.length`, case-insensitive prefix match, skips disabled nodes, returns `-1` on no match or empty list.
- `isDirectChildOfViewport`:
    - Returns `true` only when `host.parentElement` has class `cdk-virtual-scroll-content-wrapper` and `host.parentElement.parentElement === viewport.elementRef.nativeElement`.
    - Returns `false` when an intermediate wrapper `<div>` sits between `.cdk-virtual-scroll-content-wrapper` and `host`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run packages/components/tree/virtual-scroll.spec.ts`
Expected: FAIL with module `./virtual-scroll` not found.

- [ ] **Step 3: Implement `packages/components/tree/virtual-scroll.ts`**

Implement the 7 functions with strict `noUncheckedIndexedAccess` compliance:

- `computeSiblingAriaMetadata`: single $O(N)$ pass maintaining a stack of `{ parentLevel: number; nodes: T[] }`. For each node with `level = getLevel(node)`, pop frames while `stack.at(-1)!.parentLevel >= level`, push a new frame `{ parentLevel: level - 1, nodes: [] }` when the top frame's `parentLevel !== level - 1` (or key on the nearest open ancestor level on the stack), append `node`, and when a frame pops (or at end of pass) write `{ posInSet: idx + 1, setSize: group.length }` to the `WeakMap`.
- `isDirectChildOfViewport`: checks `parent?.classList.contains('cdk-virtual-scroll-content-wrapper') && parent.parentElement === viewport.elementRef.nativeElement`.
- `findNodeIndex`: identity `nodes.indexOf(target)` → `trackBy` scan → `getValue` scan.
- `findNextEnabledIndex`: linear scan from `startIndex` by `delta` within `[0, nodes.length + leadingCount - 1]`; index `< leadingCount` is enabled, otherwise checks `!isDisabled(nodes[i - leadingCount]!)`.
- `findAncestorIndex` / `findFirstChildIndex`: mirror `KbqTreeSelection.setActiveParentOption` and `setActiveFirstChildOption` semantics over `nodes`.
- `findTypeAheadIndex`: normalized `query.trim().toLowerCase()`, single modular pass over `nodes.length`.

- [ ] **Step 4: Run tests and type-check**

Run: `npx vitest run packages/components/tree/virtual-scroll.spec.ts && yarn run check-spec-types`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/components/tree/virtual-scroll.ts packages/components/tree/virtual-scroll.spec.ts
git commit -m "feat(tree): add virtual scroll ARIA and navigation helpers (#DS-5935)"
```

---

### Task 3: `KbqTreeBase` & `KbqTreeNode` Virtual Scroll Repeater, `ResizeObserver`, `scrollToNode`, ARIA & Tree Styles

**Files:**

- Modify: `packages/components/tree/tree-base.ts`
- Modify: `packages/components/tree/tree.scss`
- Modify: `packages/components/tree/tree-selection.scss`
- Test: `packages/components/tree/virtual-scroll.spec.ts`

**Interfaces:**

- Consumes: `isDirectChildOfViewport`, `computeSiblingAriaMetadata`, `findNodeIndex` from `./virtual-scroll`.
- Produces on `KbqTreeBase<T, C>`:
    - Implements `CdkVirtualScrollRepeater<T>`: `readonly dataStream: Observable<readonly T[]>` (`@docs-private`), `measureRangeSize(range: ListRange, orientation: 'horizontal' | 'vertical'): number` (`@docs-private`).
    - `get isVirtualScroll(): boolean` (public read-only getter — true when directly hosted inside a `CdkVirtualScrollViewport`).
    - `protected virtualScrollViewport: CdkVirtualScrollViewport | null`
    - `protected allNodes: readonly T[]` (latest full visible node list in virtual mode; empty in non-virtual mode).
    - `protected renderedRange: ListRange` (latest viewport range `{ start, end }`).
    - `protected get virtualLeadingItemsCount(): number` (returns `0`; overridden in `KbqTreeSelection`).
    - `protected syncVirtualDataStream(): void` (re-pushes length-adjusted stream to viewport when `virtualLeadingItemsCount` changes).
    - `protected renderVirtualSlice(): void` (slices `allNodes` for `renderedRange` and invokes `renderNodeChanges`).
    - `protected onViewportResized(): void` (no-op hook overridden in `KbqTreeSelection`).
    - `scrollToNode(node: T, behavior?: ScrollBehavior): void` (public method).
    - `getNodeAriaPosInSet(data: T): number | null` and `getNodeAriaSetSize(data: T): number | null` (`@docs-private`).
- Produces on `KbqTreeNode<T>`:
    - Host bindings `'[attr.aria-posinset]': 'ariaPosInSet'` and `'[attr.aria-setsize]': 'ariaSetSize'`.
    - `protected get ariaPosInSet(): number | null` and `protected get ariaSetSize(): number | null`.

- [ ] **Step 1: Write failing tests in `packages/components/tree/virtual-scroll.spec.ts`**

Add integration tests using `TestBed` (zoneless, stubbing viewport `clientHeight`/`getBoundingClientRect` via getters gated on `isConnected` per `unit-tests.md`):

1. **`kbq-tree` direct child of `cdk-virtual-scroll-viewport`:** `tree.isVirtualScroll === true`; renders only the viewport window (e.g., `< 30` DOM `kbq-tree-node`s for 500 expanded nodes); `viewChange` emits the real `{ start, end }` range.
2. **Unrelated ancestor `cdk-virtual-scroll-viewport` guard:** `<kbq-tree>` wrapped in a `<div class="card">` inside `<cdk-virtual-scroll-viewport>` has `tree.isVirtualScroll === false`, does NOT call `viewport.attach()`, and renders all nodes normally.
3. **ARIA attributes in virtual vs non-virtual mode:** Virtualized `kbq-tree` sets `aria-level`, `aria-posinset`, and `aria-setsize` matching sibling groups; non-virtual `kbq-tree` leaves `aria-posinset` and `aria-setsize` absent (`null`). Pass `await expect(fixture.nativeElement).toHaveNoViolations()`.
4. **Shrinking list while scrolled deep _(Review Focus #3)_:** Scroll a 500-node tree to index 400, then filter/collapse down to 3 nodes → viewport clamps range and renders the 3 remaining nodes visibly (not blank).
5. **Hidden container → visible recovery (`DS-5144` comment #2):** Stub `ResizeObserver`, mount viewport with height `0`, trigger `ResizeObserver` callback transitioning `0 -> 320px` → `viewport.checkViewportSize()` is called and visible nodes render without scrolling.
6. **`scrollToNode(node)`:** Scrolls viewport to target node index; when called while viewport height is `0`, defers and flushes on first non-zero `ResizeObserver` / `afterNextRender` measurement.
7. **Data source switch & destroy:** Switching `[dataSource]` to `null` or a new source clears `allNodes`, updates `dataStream` to `[]`, and `ngOnDestroy()` calls `viewport.detach()` and disconnects `ResizeObserver`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run packages/components/tree/virtual-scroll.spec.ts`
Expected: FAIL (`isVirtualScroll` / `scrollToNode` do not exist).

- [ ] **Step 3: Implement virtual scroll support in `packages/components/tree/tree-base.ts`, `tree.scss`, and `tree-selection.scss`**

In `packages/components/tree/tree-base.ts`:

- Inject `ElementRef<HTMLElement>`, `Platform`, `NgZone`, `Injector`, and `CdkVirtualScrollViewport` (`{ optional: true }`).
- In `ngOnInit()`: verify `injectedViewport && isDirectChildOfViewport(this.elementRef.nativeElement, injectedViewport)` before assigning `this.virtualScrollViewport`, calling `viewport.attach(this)`, subscribing to `viewport.renderedRangeStream` (entering Angular via `ngZone.run` when needed), and attaching `ResizeObserver` (gated on `this.platform.isBrowser && typeof ResizeObserver !== 'undefined'`).
- In `observeRenderChanges()`: when `isVirtualScroll`, store `this.allNodes = data`, recompute `this.ariaPositions = computeSiblingAriaMetadata(data, getLevel)`, call `this.syncVirtualDataStream()`, clamp/render current slice via `this.renderVirtualSlice()`, and flush `pendingScrollNode` if viewport size > 0.
- In `renderVirtualSlice()`: compute `offset = this.virtualLeadingItemsCount`, `sliceStart = Math.max(0, start - offset)`, `sliceEnd = Math.max(0, end - offset)`, clamp `sliceStart` if `sliceStart > allNodes.length`, emit `{ start: sliceStart, end: sliceEnd }` on `this.viewChange`, and invoke `this.renderNodeChanges(this.allNodes.slice(sliceStart, sliceEnd))`.
- In `syncVirtualDataStream()`: when `virtualLeadingItemsCount === 0` emit `this.allNodes`; when `> 0` emit `[...new Array(leading), ...this.allNodes]`.
- In `measureRangeSize(range, orientation)`: sum rendered row sizes (using `getBoundingClientRect`) when rows exist, else return `0` (SSR-safe).
- In `scrollToNode(node, behavior = 'auto')`: find index via `findNodeIndex`; if `viewport.getViewportSize() > 0`, call `viewport.scrollToIndex(index + this.virtualLeadingItemsCount, behavior)`, else store `pendingScrollNode = { node, behavior }` and flush in `onViewportResized()` / first non-zero measurement.
- In `ngOnDestroy()`: `this.virtualScrollViewport?.detach()`, disconnect `ResizeObserver`, complete internal `dataStreamSubject`.
- On `KbqTreeNode`: bind `'[attr.aria-posinset]': 'ariaPosInSet'` and `'[attr.aria-setsize]': 'ariaSetSize'` delegating to `this.tree.getNodeAriaPosInSet(data)` / `getNodeAriaSetSize(data)`.
- In `packages/components/tree/tree.scss` (or shared in `tree-selection.scss` — put the rule in both or once in a shared partial imported by both `tree.scss` and `tree-selection.scss` so standalone `kbq-tree` without `kbq-tree-selection` also gets it!):

    ```scss
    .cdk-virtual-scroll-viewport:has(> .cdk-virtual-scroll-content-wrapper > :is(.kbq-tree, .kbq-tree-selection)) {
        > .cdk-virtual-scroll-content-wrapper {
            width: 100%;
        }
    }
    ```

- [ ] **Step 4: Run tests and type-check**

Run: `npx vitest run packages/components/tree/virtual-scroll.spec.ts packages/components/tree/tree-selection.component.spec.ts && yarn run check-spec-types`
Expected: PASS (both new virtual tests and all existing non-virtual tree tests).

- [ ] **Step 5: Commit**

```bash
git add packages/components/tree/tree-base.ts packages/components/tree/tree.scss packages/components/tree/tree-selection.scss packages/components/tree/virtual-scroll.spec.ts
git commit -m "feat(tree): attach KbqTreeBase to CdkVirtualScrollViewport with ARIA (#DS-5935)"
```

---

### Task 4: `KbqTreeOption` View-Reuse Integrity & `KbqTreeSelection` Virtual Rendering, `selectAll`, and `Shift`-Range Selection (`DS-5144`)

**Files:**

- Modify: `packages/components/tree/tree-option.component.ts`
- Modify: `packages/components/tree/tree-selection.component.ts`
- Test: `packages/components/tree/virtual-scroll.spec.ts`

**Interfaces:**

- Consumes: `KbqTreeBase.isVirtualScroll`, `allNodes`, `renderedRange`, `virtualLeadingItemsCount`, `syncVirtualDataStream()`, `renderVirtualSlice()`; `findNodeIndex` from `./virtual-scroll`.
- Produces:
    - `KbqTreeOption.refresh()` re-syncs `value`, `selectedState`, `hasFocus` (clears stale focus if not active option), and `syncCheckboxState()`.
    - `KbqTreeOption` returns `null` for `ariaPosInSet` / `ariaSetSize` when `selectAllRow()` is `true`.
    - `KbqTreeSelection` overrides `virtualLeadingItemsCount` (`this.showSelectAll ? 1 : 0`), renders `selectAll` row only when `showSelectAll && isSelectAllRendered`, returns `allNodes.length` from `nodesCount` and `allNodes.length === 0` from `isEmpty`, uses `allNodes` in `selectAllTargets` when `hasActiveFilter`, tracks `shiftAnchorNode` across scroll, and runs `selectActiveOptions()` over full `allNodes` respecting `noUnselectLast`.

- [ ] **Step 1: Write failing tests in `packages/components/tree/virtual-scroll.spec.ts`**

Add tests for `KbqTreeSelection` inside `<cdk-virtual-scroll-viewport itemSize="32">`:

1. **`DS-5144` core bug — select node 0, scroll to load later window, scroll back, select node 1:** Node 0 loses `.kbq-selected`, node 1 gains `.kbq-selected`, and `selectionModel.selected` contains only node 1.
2. **View reuse via `trackBy` identity change (`refresh()`):** Replace `dataSource.data` with rebuilt node objects keeping same `trackBy` keys while selection/focus changed → `KbqTreeOption.refresh()` updates `selected`, clears stale `hasFocus`, updates `value` and checkbox state, and `KbqTreeNodePadding` updates indentation.
3. **Immediate click right after scroll (no waiting for `delay(0)`):** After viewport emits a new range, immediately dispatch `click` on a newly rendered row → selects and focuses it cleanly.
4. **`Shift+Click` across off-screen range (select & deselect with `noUnselectLast`):** Click row 2, scroll to row 80, `Shift+Click` row 80 → selects all enabled rows `2..80` (79 nodes) in `selectionModel`; then `Ctrl+Click` row 80 (updates anchor to row 80 per Koobiq parity), scroll back to row 2, `Shift+Click` row 2 → deselects down to 1 remaining selected item when `noUnselectLast` is true.
5. **Duplicate values & `trackBy` rebuild before `Shift+Click` _(Review Focus #2)_:** Click row with duplicate value, rebuild `dataSource.data` with `trackBy`, scroll, `Shift+Click` → anchor resolves by `trackBy` key to the right node.
6. **`selectAll` row at virtual index 0 & dynamic toggle _(Review Focus #4, #5)_:**
    - At `start === 0`, `.kbq-tree-option_select-all` is rendered with `aria-posinset === null` / `aria-setsize === null`.
    - Scrolled to `start > 0`, `.kbq-tree-option_select-all` is NOT rendered and row offsets align without drift.
    - Toggling `[selectAll]` dynamically while scrolled past index 0 updates `viewport.getDataLength()` by `±1` and re-renders the aligned slice.
    - Empty virtualized tree (`allNodes = []`) does NOT render `selectAll` row.
    - With active filter matching 50 nodes (more than viewport), `selectAllOptions()` selects all 50 matched nodes, not only the rendered window.
7. **`isEmpty` and `nodesCount`:** Return `false` and `500` even when viewport is currently `0px` tall (`renderedOptions.length === 0`).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run packages/components/tree/virtual-scroll.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Update `packages/components/tree/tree-option.component.ts` and `packages/components/tree/tree-selection.component.ts`**

In `packages/components/tree/tree-option.component.ts`:

- Override `ariaPosInSet` and `ariaSetSize` getters to return `null` when `this.selectAllRow()` is `true`, otherwise `super.ariaPosInSet` / `super.ariaSetSize`.
- In `refresh()`: after updating `this.value`, also re-sync `this.selectedState.set(data !== undefined && !!this.tree.selectionModel?.isSelected(data))`, clear `this.hasFocus = false` if `this.hasFocus && this.tree.isActiveOption && !this.tree.isActiveOption(this)` (add optional `isActiveOption?(option: KbqTreeOption<T>): boolean` on `KbqTreeOptionParent`), and call `this.syncCheckboxState()`.

In `packages/components/tree/tree-selection.component.ts`:

- Template: change `@if (showSelectAll)` to `@if (showSelectAll && isSelectAllRendered)` where `protected get isSelectAllRendered(): boolean { return !this.isVirtualScroll || this.renderedRange.start === 0; }`.
- Override `protected override get virtualLeadingItemsCount(): number { return this.showSelectAll ? 1 : 0; }`.
- Add an `effect()` reacting to `showSelectAll` changes (watching `selectAllEnabled()`, `mode()`, and empty state) to call `this.syncVirtualDataStream()` + `this.renderVirtualSlice()` when `isVirtualScroll` is true.
- Update `isEmpty` and `nodesCount` to read `this.allNodes.length` when `this.isVirtualScroll` is true.
- Update `selectAllTargets`: when `this.treeControl.hasActiveFilter` is true and `this.isVirtualScroll`, read candidates from `this.allNodes` instead of `this.renderedOptions`.
- In `renderNodeChanges`: when `this.isVirtualScroll`, after `changeDetectorRef.detectChanges()`, synchronously run `this.unorderedOptionsList()`, `this.updateRenderedOptions()`, and `this.updateTabIndex()`, and schedule `afterNextRender(() => this.changeDetectorRef.markForCheck(), { injector: this.injector })` when `changed` so zoneless content queries stay current.
- Track `private shiftAnchorNode: T | null = null` updated on plain click, `Ctrl/Cmd+Click`, and focus navigation (preserving existing Koobiq anchor semantics, zero breaking changes to non-virtual specs).
- Update `selectActiveOptions()` to resolve `anchorIdx` and `activeIdx` via `findNodeIndex` against `sourceNodes = this.isVirtualScroll ? this.allNodes : this.sortedNodes`, determine `selectedOptionState` from `selectionModel.isSelected(anchorNode)`, filter `sourceNodes.slice(from, to + 1)` by `!this.treeControl.isDisabled(node)` and rendered option `disabled`/`selectable()`, and batch-apply `select`/`deselect` honoring `noUnselectLast`.

- [ ] **Step 4: Run tests and type-check**

Run: `npx vitest run packages/components/tree/virtual-scroll.spec.ts packages/components/tree/tree-selection.component.spec.ts && yarn run check-spec-types`
Expected: PASS (all existing `tree-selection.component.spec.ts` range-selection tests stay green too!).

- [ ] **Step 5: Commit**

```bash
git add packages/components/tree/tree-option.component.ts packages/components/tree/tree-selection.component.ts packages/components/tree/virtual-scroll.spec.ts
git commit -m "feat(tree): virtualize KbqTreeSelection rendering, selectAll, and Shift-range (#DS-5935)"
```

---

### Task 5: `KbqTreeSelection` Full-Tree Keyboard Navigation, Type-Ahead, Focus Continuity & `writeValue` Scroll

**Files:**

- Modify: `packages/components/tree/tree-selection.component.ts`
- Test: `packages/components/tree/virtual-scroll.spec.ts`

**Interfaces:**

- Consumes: `findNodeIndex`, `findNextEnabledIndex`, `findAncestorIndex`, `findFirstChildIndex`, `findTypeAheadIndex` from `./virtual-scroll`; `KbqTreeBase.virtualScrollViewport`, `allNodes`, `virtualLeadingItemsCount`, `scrollToNode`, `onViewportResized`.
- Produces on `KbqTreeSelection<T, K>` (automatically re-exported via `export * from './tree-selection.component'` in `packages/components/tree/public-api.ts`):
    - `scrollToSelected(behavior?: ScrollBehavior): void` (public method).
    - `navigateVirtual(direction: KbqTreeVirtualNavigationDirection, options?: KbqTreeVirtualNavigationOptions): void` (`@docs-private`, consumed by `KbqTreeSelect` across entry points).
    - `type KbqTreeVirtualNavigationDirection = 'first' | 'last' | 'next' | 'previous' | 'pageUp' | 'pageDown'` (`@docs-private`).
    - `interface KbqTreeVirtualNavigationOptions { moveDomFocus?: boolean; origin?: FocusOrigin; selectOnMove?: { shiftKey: boolean; ctrlKey: boolean } }` (`@docs-private`).

- [ ] **Step 1: Write failing tests in `packages/components/tree/virtual-scroll.spec.ts`**

Add tests covering:

1. **`Home` and `End` across 500-node virtualized tree:** Pressing `End` scrolls viewport to the bottom, renders the last enabled node, and calls `FocusMonitor.focusVia(el, 'keyboard')`; pressing `Home` scrolls back to index 0 (`selectAll` when shown, or first enabled node) and focuses it.
2. **`PageDown` and `PageUp`:** Jumps by `pageSize` (derived from `viewport.getViewportSize() / itemSize`), skipping disabled rows, scrolling and focusing the landing row.
3. **`ArrowDown` / `ArrowUp` across window boundary + `Shift+ArrowDown` / `Shift+End`:** Stepping past the rendered window scrolls minimally, focuses the next enabled row, and with `autoSelect` or `Shift` updates `selectionModel` across the off-screen jump.
4. **`ArrowLeft` to an off-screen parent & `ArrowRight` to first child:** With a parent expanded to 100 children and child #90 focused (parent #0 scrolled out of view), pressing `ArrowLeft` scrolls back to parent #0 and focuses it.
5. **Type-ahead across off-screen nodes:** Typing `'zeta'` when node `'Zeta 450'` is off-screen (debounced 200ms via `vi.useFakeTimers()`) scrolls to `'Zeta 450'` and focuses it.
6. **Focus continuity when active row scrolls out via mouse wheel:** Focus row #5, scroll viewport to row #200 (destroying row #5's DOM node) → DOM focus stays on `<kbq-tree-selection>` host (`restoreHostFocus`), pressing `ArrowDown` next navigates to row #6 (not row #0 or row #200!).
7. **`writeValue` & `focus()` scroll-to-selected:**
    - Calling `writeValue('node-400')` (both sync and when `dataSource.data` arrives asynchronously later) scrolls viewport to node #400.
    - Focusing the tree when `'node-400'` is selected and off-screen scrolls to and focuses `'node-400'`.
8. **Stale `pendingFocus` cancelled on data/filter change _(Review Focus #1)_:** Press `End` (queuing `pendingFocus` for node #499), immediately filter down to 3 unrelated nodes before the scrolled slice renders → `pendingFocus` is cleared, no error thrown, focus is not stolen.
9. **All disabled / empty tree keyboard safety _(Review Focus #4)_:** Pressing `Home`, `End`, `PageDown`, `PageUp`, `ArrowDown`, `ArrowUp`, `'a'` on an empty or all-disabled virtualized tree does not throw or loop.
10. **`navigateVirtual('last', { moveDomFocus: false })`:** Scrolls and sets `hasFocus = true` on the target option without calling `focus()` / stealing DOM focus (verifying the contract `KbqTreeSelect` needs when search input holds focus).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run packages/components/tree/virtual-scroll.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Implement full-tree virtual navigation, focus continuity & `scrollToSelected()` in `packages/components/tree/tree-selection.component.ts`**

- Track `private activeNode: T | null = null`, `private activeIsSelectAll = false`, and `private pendingFocus: PendingVirtualFocus<T> | null = null`.
- Sync `activeNode` / `activeIsSelectAll` from `optionFocusEvents`, `setSelectedOptionsByClick`, and `activateLogicalIndex`.
- Implement `getLogicalActiveIndex(): number` resolving `activeIsSelectAll ? 0 : findNodeIndex(allNodes, activeNode, ...) + leading`.
- Implement `navigateVirtual(direction, options)` computing target virtual index using `findNextEnabledIndex` and `getVirtualPageSize()` (`Math.max(1, Math.floor(viewport.getViewportSize() / itemSize))`, reading rendered option height or viewport itemSize fallback), then calling `activateLogicalIndex(...)`.
- Wire `handleKeydown()` when `this.isVirtualScroll`:
    - `HOME`/`END`/`PAGE_UP`/`PAGE_DOWN`/`ARROW_UP`/`ARROW_DOWN` → `navigateVirtual(...)` with `selectOnMove` from `event.shiftKey` / `ctrlKey|metaKey`.
    - `ARROW_LEFT` → collapse active node if expanded, else `findAncestorIndex(...)` → `activateLogicalIndex`.
    - `ARROW_RIGHT` → expand active node if expandable & collapsed, else `findFirstChildIndex(...)` → `activateLogicalIndex`.
    - Printable key (when `typeAhead` enabled & no ctrl/meta/alt) → debounced 200ms `virtualTypeAheadStream` calling `findTypeAheadIndex(...)` → `activateLogicalIndex`.
- Implement `activateLogicalIndex(virtualIndex, opts)`:
    - Computes minimal scroll offset via `scrollIndexIntoView(virtualIndex, alignment)` using `viewport.scrollToOffset(...)` (never `Element.scrollIntoView()`).
    - Fast path when option is already in `renderedOptions`: focus/highlight immediately (`FocusMonitor.focusVia` when `moveDomFocus`, else `updateActiveItem` + `hasFocus = true`) and apply `selectOnMove`.
    - Async path when option is not yet rendered: store `pendingFocus` and consume it inside `updateRenderedOptions()` once the target option appears.
    - Cancel `pendingFocus` on blur, click, new navigation, or when the target node leaves `allNodes`.
- Update `rememberActiveOptionIfUnrendered()` / `updateRenderedOptions()` for virtual scroll: when the focused option leaves `renderedOptions` on scroll and `document.activeElement` fell to `document.body`, preserve `activeNode` and call `restoreHostFocus()`.
- Implement `scrollToSelected(behavior = 'auto')` and call it from `applyWrittenValue()` when `isVirtualScroll` is true; update `highlightSelectedOption()` to use `activateLogicalIndex` when the selected node is off-screen.
- Override `onViewportResized()` to call `this.updateScrollSize()` and flush any deferred `pendingScrollNode`.

- [ ] **Step 4: Run tests and type-check**

Run: `npx vitest run packages/components/tree/virtual-scroll.spec.ts packages/components/tree/tree-selection.component.spec.ts && yarn run check-spec-types`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/components/tree/tree-selection.component.ts packages/components/tree/virtual-scroll.spec.ts
git commit -m "feat(tree): add full-tree keyboard navigation and scrollToSelected for virtual scroll (#DS-5935)"
```

---

### Task 6: `KbqTreeSelect` Virtual Scroll Integration

**Files:**

- Modify: `packages/components/tree-select/tree-select.html`
- Modify: `packages/components/tree-select/tree-select.component.ts`
- Modify: `packages/components/tree-select/tree-select.scss`
- Test: `packages/components/tree-select/tree-select.component.spec.ts`

**Interfaces:**

- Consumes from `@koobiq/components/tree`: `KbqTreeSelection.isVirtualScroll`, `KbqTreeSelection.scrollToSelected()`, `KbqTreeSelection.navigateVirtual(direction, options)`, `KbqTreeSelection.nodesCount`.
- Produces on `KbqTreeSelect<T, K>`:
    - `readonly virtualScrollViewport: Signal<CdkVirtualScrollViewport | undefined>` (public content query, mirroring `KbqSelect.virtualScrollViewport`).
    - `protected get scrollbarMode(): KbqScrollbarMode` (`'native'` when `virtualScrollViewport()` is present).
    - `protected override isListHeightPinnedToCap(): boolean` (returns `!!this.virtualScrollViewport()`).

- [ ] **Step 1: Write failing unit tests in `packages/components/tree-select/tree-select.component.spec.ts`**

Add a `describe('with virtual scroll', ...)` block testing:

1. **Projection & queries:** `<kbq-tree-select>` wrapping `<cdk-virtual-scroll-viewport itemSize="32"><kbq-tree-selection>` resolves both `virtualScrollViewport()` and `tree()`, sets `scrollbarMode === 'native'`, and `isListHeightPinnedToCap() === true`.
2. **Panel open calls `checkViewportSize()` and scrolls to selected node:** Pre-select node #300 via `ngModel` / `writeValue`, open panel → `viewport.checkViewportSize()` runs and viewport scrolls to node #300; trigger displays node #300's `viewValue`.
3. **Open-panel `Home`/`End`/`PageUp`/`PageDown` are focus-only:** In single-select (`autoSelect = true`), pressing `End` scrolls & activates the last node WITHOUT changing the selected value; pressing `ArrowDown` updates selection matching non-virtual `kbq-tree-select`.
4. **Search input keeps DOM focus during virtual keyboard navigation:** With `[kbqSelectSearch]` input focused, pressing `ArrowDown` / `PageDown` / `End` updates `.kbq-focused` and `aria-activedescendant` across off-screen nodes while `document.activeElement` stays on the search `<input>`.
5. **Closed-panel `ArrowDown` / `ArrowUp` in single-select:** Pressing `ArrowDown` on a closed virtualized single-select `kbq-tree-select` opens the panel (`panelOpen === true`).
6. **Empty search result & multiple tags:** Filtering to zero matches displays `[kbq-select-search-empty-result]`; selecting multiple off-screen nodes renders their tags in the trigger and `clear()` clears them.
7. **Accessibility:** `await expect(document.body).toHaveNoViolations()` with open virtualized `kbq-tree-select` panel.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run packages/components/tree-select/tree-select.component.spec.ts -t "with virtual scroll"`
Expected: FAIL.

- [ ] **Step 3: Implement `KbqTreeSelect` integration**

- **`packages/components/tree-select/tree-select.html`:**
    - Add `[kbqScrollbarMode]="scrollbarMode"` on `<div #optionsContainer kbqScrollbarViewport class="kbq-tree-select__content">`.
    - Change `<ng-content select="kbq-tree-selection" />` to `<ng-content select="cdk-virtual-scroll-viewport, kbq-tree-selection" />`.
- **`packages/components/tree-select/tree-select.component.ts`:**
    - Add `readonly virtualScrollViewport = contentChild(CdkVirtualScrollViewport);` and `private readonly virtualScrollbarViewport = contentChild(KbqScrollbarViewport);` (to flash indicators on open when consumer puts `kbqScrollbarViewport` on `<cdk-virtual-scroll-viewport>`).
    - Inject `KBQ_SCROLLBAR_OPTIONS` (same as `KbqSelect`) and add `protected get scrollbarMode()` returning `'native'` when `this.virtualScrollViewport()` is present.
    - Override `protected override isListHeightPinnedToCap(): boolean { return !!this.virtualScrollViewport(); }`.
    - In `onAttached()`: when `virtualScrollViewport()` is present, skip `this.scrollbarViewport()?.scrollTo(...)`, call `viewport.checkViewportSize()`, scroll to first enabled selected node (or index `0`) via `tree.scrollToSelected()` / `viewport.scrollToIndex(0)`, and flash `virtualScrollbarViewport()` on `panelDoneAnimatingStream`.
    - In `panelKeydownHandler()`: when `tree.isVirtualScroll`:
        - `HOME`/`END`/`PAGE_UP`/`PAGE_DOWN`: call `tree.navigateVirtual(dir, { moveDomFocus: !this.search() })` (focus-only!).
        - `ARROW_UP`/`ARROW_DOWN`: call `tree.navigateVirtual(dir, { moveDomFocus: !this.search(), selectOnMove: this.autoSelect || shiftKey ? { shiftKey, ctrlKey } : undefined })`.
    - In `triggerKeydownHandler()`: when `this.virtualScrollViewport()` is present and `[DOWN_ARROW, UP_ARROW].includes(keyCode)`, prevent default and call `this.open()`.
- **`packages/components/tree-select/tree-select.scss`:**
    - Inside `.kbq-tree-select__content`, mirror `packages/components/select/select.scss:47-54`:
        ```scss
        &:not(:has(> .kbq-select__no-options-message, > [kbq-select-search-empty-result]))
            .cdk-virtual-scroll-viewport {
            min-height: var(--kbq-select-panel-size-max-height, 256px);
            max-height: var(--kbq-select-panel-size-max-height, 256px);

            &.cdk-virtual-scroll-orientation-vertical .cdk-virtual-scroll-content-wrapper {
                max-width: 100%;
            }
        }
        ```

- [ ] **Step 4: Run tests and type-check**

Run: `npx vitest run packages/components/tree-select/tree-select.component.spec.ts && yarn run check-spec-types`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/components/tree-select/tree-select.html packages/components/tree-select/tree-select.component.ts packages/components/tree-select/tree-select.scss packages/components/tree-select/tree-select.component.spec.ts
git commit -m "feat(tree-select): support cdk-virtual-scroll-viewport in panel (#DS-5935)"
```

---

### Task 7: Docs Examples, EN/RU Docs, API Guard & Full Build/Lint Verification

**Files:**

- Create: `packages/docs-examples/components/tree/tree-virtual-scroll/tree-virtual-scroll-example.ts` & `l10n.ts`
- Create: `packages/docs-examples/components/tree-select/tree-select-virtual-scroll/tree-select-virtual-scroll-example.ts` & `l10n.ts`
- Modify: `packages/docs-examples/components/tree/index.ts`, `packages/docs-examples/components/tree-select/index.ts`
- Regenerate: `packages/docs-examples/example-module.ts`, `packages/docs-examples/loader/index.ts`
- Modify: `packages/components/tree/tree.en.mdx`, `packages/components/tree/tree.ru.mdx`
- Modify: `packages/components/tree-select/tree-select.en.mdx`, `packages/components/tree-select/tree-select.ru.mdx`
- Modify: `apps/docs/src/app/structure.ts`
- Update: `tools/public_api_guard/components/tree.api.md`, `tools/public_api_guard/components/tree-select.api.md`

**Interfaces:**

- Consumes: finished virtual scroll APIs from Tasks 1–6.
- Produces: compiled `@koobiq/components` dist, updated golden API files, live docs examples (`tree-virtual-scroll`, `tree-select-virtual-scroll`), matching EN/RU docs pages.

- [ ] **Step 1: Add docs examples with `l10n.ts` and register them**

- Create `tree-virtual-scroll-example.ts` (`@title Tree virtual scroll`, selector `tree-virtual-scroll-example`, class `TreeVirtualScrollExample`) showing a 10,000-node nested tree inside `<cdk-virtual-scroll-viewport kbqScrollbarViewport itemSize="32" style="height: 320px">` with search filtering and multiple selection, plus `l10n.ts`.
- Create `tree-select-virtual-scroll-example.ts` (`@title Tree select virtual scroll`, selector `tree-select-virtual-scroll-example`, class `TreeSelectVirtualScrollExample`) showing `<kbq-tree-select>` with `<cdk-virtual-scroll-viewport kbqScrollbarViewport itemSize="32">`, search, and multiple selection, plus `l10n.ts`.
- Export and register both in `packages/docs-examples/components/tree/index.ts` and `packages/docs-examples/components/tree-select/index.ts`.
- Run: `yarn run build:docs-examples-module`

- [ ] **Step 2: Update EN/RU docs and `structure.ts`**

- Add a `#### Virtual scroll` / `#### Виртуальный скролл` section (exact matching block structure, headings, and `<Example id="tree-virtual-scroll" />`) to `packages/components/tree/tree.{en,ru}.mdx`, covering `<cdk-virtual-scroll-viewport>`, `itemSize`, `kbqScrollbarViewport`, and `trackBy`.
- Add a `#### Virtual scroll` / `#### Виртуальный скролл` section (exact matching block structure and `<Example id="tree-select-virtual-scroll" />`) to `packages/components/tree-select/tree-select.{en,ru}.mdx`, noting `panelMaxHeight` pinning behavior.
- Update `isUpdated: expiresAt('<date 14 days from implementation>')` on `DocsStructureItemId.Tree` and `DocsStructureItemId.TreeSelect` in `apps/docs/src/app/structure.ts` (last property, own line, no trailing comma).

- [ ] **Step 3: Build libraries, update API guard, and run all API/docs/SSR/lint gates sequentially**

Run sequentially (never run heavy builds in parallel):

1. `yarn run build:components`
2. `yarn run approve-api "components/tree" && yarn run approve-api "components/tree-select"`
3. `yarn run check-typings && yarn run check-api && yarn run check-public-api-any`
4. `yarn run docs:api-gen && yarn run check-api-docs` (if new public JSDoc increases documented count, run `yarn run approve-api-docs` and re-check)
5. `yarn run build:docs-examples && yarn run build:docs-content && yarn run check-examples-l10n && yarn run check-docs-pages && yarn run check-llms`
6. `yarn run ssr:build`
7. `yarn run eslint:fix && yarn run stylelint:fix && yarn run prettier:fix`
8. `yarn run eslint && yarn run stylelint && yarn run cspell`

Expected: All commands exit 0 with zero warnings.

- [ ] **Step 4: Commit**

```bash
git add packages/docs-examples packages/components/tree/tree.{en,ru}.mdx packages/components/tree-select/tree-select.{en,ru}.mdx apps/docs/src/app/structure.ts tools/public_api_guard
git commit -m "docs(tree,tree-select): add virtual scroll examples, docs, and API guard (#DS-5935)"
```

---

### Task 8: Playwright E2E Scenarios & Docker Visual Baselines

**Files:**

- Modify: `packages/components/tree/e2e.ts`
- Modify: `packages/components/tree/e2e.playwright-spec.ts`
- Modify: `packages/components/tree-select/e2e.ts`
- Modify: `packages/components/tree-select/e2e.playwright-spec.ts`

**Interfaces:**

- Consumes: built `@koobiq/components/tree` and `@koobiq/components/tree-select`.
- Produces: E2E scenarios `E2eTreeVirtualScroll` and `E2eTreeSelectVirtualScroll` with interaction tests and Linux Docker screenshot baselines (if visual shots are added).

- [ ] **Step 1: Add E2E scenarios in `packages/components/tree/e2e.ts` and `packages/components/tree-select/e2e.ts`**

- `E2eTreeVirtualScroll` (`data-testid="e2eTreeVirtualScroll"`): 500-node flat tree inside `<cdk-virtual-scroll-viewport kbqScrollbarViewport itemSize="32" style="height: 224px; width: 320px">` with buttons to toggle container visibility (`display: none` ↔ `block`) for the `DS-5144` sidebar regression, plus a `multiple="checkbox"` + `selectAll` variant.
- `E2eTreeSelectVirtualScroll` (`data-testid="e2eTreeSelectVirtualScroll"`): `<kbq-tree-select>` with search and 500-node virtualized tree inside `<cdk-virtual-scroll-viewport kbqScrollbarViewport itemSize="32">`.

- [ ] **Step 2: Write Playwright specs in `packages/components/tree/e2e.playwright-spec.ts` and `packages/components/tree-select/e2e.playwright-spec.ts`**

In `packages/components/tree/e2e.playwright-spec.ts` (`describe('E2eTreeVirtualScroll', ...)`):

- **`DS-5144` regression:** Click item 0 → scroll viewport down past buffer → scroll back to top → click item 1 → assert item 0 does NOT have `.kbq-selected` and item 1 has `.kbq-selected`.
- **Keyboard `End` / `Home` / `PageDown`:** Focus tree → press `End` → assert last node becomes visible and `.kbq-focused` → press `Home` → assert first node becomes visible and `.kbq-focused`.
- **`Shift+Click` across scroll:** Click row 2 → scroll to row 80 → `Shift+Click` row 80 → assert model count equals 79.
- **Hidden sidebar reopen (`DS-5144` comment #2):** Scroll down → hide container (`display: none`) → show container (`display: block`) → assert tree rows render immediately without scrolling.

In `packages/components/tree-select/e2e.playwright-spec.ts` (`describe('E2eTreeSelectVirtualScroll', ...)`):

- Open panel → assert viewport renders subset of 500 nodes and panel height matches `panelMaxHeight`.
- Type in search → navigate with `ArrowDown` / `End` while search input retains DOM focus → press `Enter` → assert trigger displays selected node.
- Reopen panel with selected node #300 → assert panel scrolls to show node #300.

Use locator assertions / `expect.poll` only (never `expect(await …)` or `waitForTimeout`, per `.claude/rules/e2e.md`).

- [ ] **Step 3: Type-check E2E files and run in Docker**

Run:

1. `npx tsc --noEmit -p packages/e2e/tsconfig.app.json && yarn run check-e2e-types`
2. `yarn run e2e:docker yarn playwright test packages/components/tree/e2e.playwright-spec.ts packages/components/tree-select/e2e.playwright-spec.ts`
3. If new visual baselines are added, generate them inside Docker only with `node tools/e2e/run.js yarn playwright test <spec> --update-snapshots` and verify cleanly on a second run.

Expected: All Playwright tests pass in Docker with zero retries.

- [ ] **Step 4: Commit**

```bash
git add packages/components/tree/e2e.ts packages/components/tree/e2e.playwright-spec.ts packages/components/tree-select/e2e.ts packages/components/tree-select/e2e.playwright-spec.ts
git commit -m "test(tree,tree-select): add E2E tests for virtual scroll (#DS-5935)"
```
