# DS-5935 — Virtual Scroll for `kbq-tree`, `kbq-tree-selection`, and `kbq-tree-select`

## Intent & Why

Trees with 10,000–20,000+ nodes and deep nesting freeze the browser UI in `@koobiq/components/tree` and `@koobiq/components/tree-select` because `KbqTreeBase` eagerly renders every expanded node into the DOM (`viewChange` is currently a static `{ start: 0, end: Number.MAX_VALUE }`).

Product teams (notably AM Core, tracked in `AM-25741`) maintain custom virtual-scroll shims to work around this, while Mosaic `15.9.x` shipped a tree-only virtual scroll implementation (`DS-5080`) followed by a critical P0 bugfix (`DS-5144`) covering view recycling, selection/focus leakage, cross-viewport `Shift` range selection, and blank-tree recovery after hiding/reopening a sidebar.

This design brings first-class virtual scroll to Koobiq across `kbq-tree`, `kbq-tree-selection`, and `kbq-tree-select`, aligned with Koobiq's existing virtual scroll conventions (`kbq-select`, `kbq-list-selection`) and incorporating every lesson from `DS-5144` and `AM-25741`.

## Goals, Non-Goals & Anti-Goals

### Goals

- Support virtual scrolling for `kbq-tree`, `kbq-tree-selection`, and `kbq-tree-select` by wrapping the tree in Angular CDK's `<cdk-virtual-scroll-viewport>`.
- Work with `KbqTreeFlatDataSource`, custom `DataSource<T>`, `Observable<T[]>`, and plain `T[]`.
- Work cleanly with `kbqScrollbarViewport`, tree filtering, node expand/collapse, `KbqStateSaving`, `multiple` (`checkbox` and `keyboard`), `autoSelect`, `noUnselectLast`, `selectAll`, and `kbq-tree-select` search.
- Eliminate every bug class discovered in Mosaic `DS-5144`:
    - No stale `selected`, `hasFocus`, `data`/`value`, checkbox tri-state, or indentation `padding` when views are reused or re-inserted on scroll.
    - `Shift+Click`, `Shift+Arrow`, and `Ctrl/Cmd+A` (`selectAll`) operate over the full visible (expanded/filtered) node list, not only the currently rendered viewport slice, respecting `noUnselectLast`.
    - Automatic recovery when a scrolled tree inside a hidden container (`display: none` or `0px` height, e.g., a collapsed sidebar) becomes visible again.
- Full-tree keyboard navigation (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `Home`, `End`, `PageUp`, `PageDown`, type-ahead) with automatic viewport scrolling and focus continuity when the active row leaves the rendered window.
- Scroll to the selected node on `writeValue` (both immediate and asynchronously resolved data) and when opening `kbq-tree-select`.
- Accurate WAI-ARIA metadata (`aria-setsize`, `aria-posinset`, `aria-level`, `aria-activedescendant`) for virtualized rows, passing axe `toHaveNoViolations()`.
- Zoneless Angular 21 and SSR safe.
- Complete documentation (EN/RU), live examples, API guard snapshots, Vitest unit specs, and Docker Playwright E2E coverage.

### Non-Goals

- **Nested trees** (`<kbq-nested-tree-node>` / `KbqTreeNestedDataSource`): virtual scroll applies to flat trees only.
- **Variable row heights**: primary support targets CDK's `FixedSizeVirtualScrollStrategy` (`itemSize`). Custom CDK `VirtualScrollStrategy` implementations attached to `<cdk-virtual-scroll-viewport>` work through the standard `CdkVirtualScrollRepeater` contract, without custom strategy code in Koobiq.
- **Built-in `[virtualScrollItemSize]` input** on `kbq-tree-selection`: rejected (see Approaches).
- **Updating the `mosaic15-to-koobiq` schematic** (`virtualScrollItemSize` migration/warning): that schematic lives in the separate `mosaic` repository and is handled as a follow-up once this Koobiq API ships.

### Anti-Goals

- **Hijacking an unrelated ancestor viewport**: a plain `kbq-tree` placed inside a card of an outer virtualized list/feed must never attach to that outer `<cdk-virtual-scroll-viewport>`.
- **O(N) re-expansion or filter wipe on scroll**: scrolling must never re-run `KbqTreeFlattener.expandFlattenedNodes()` over 20,000 nodes or discard active filter results.
- **Breaking non-virtual trees**: zero breaking changes to existing public APIs, behavior, or DOM structure when no wrapping `<cdk-virtual-scroll-viewport>` is present.
- **Relying on `zone.js` or `Element.scrollIntoView()`**: must work zoneless and without scrolling the document inside overlays.

## Constraints

- **Angular 21 zoneless + `OnPush`**: `CdkVirtualScrollViewport` runs `attach()`'s `dataStream` subscription and `renderedRangeStream` outside Angular's zone. All render updates driven by scroll must trigger change detection explicitly and refresh content queries (`unorderedOptions` / `renderedOptions`) reliably without `zone.js`.
- **SSR**: `no-restricted-globals` applies to library, docs, and examples. `ResizeObserver` and DOM geometry measurements must be gated on `Platform.isBrowser` / `afterNextRender`.
- **Entry-point boundaries**: `@koobiq/components/tree` and `@koobiq/components/tree-select` are separate entry points compiled against each other's typings. Any member `tree-select` consumes from `tree` must be public (marked `@docs-private` if not consumer-facing, never `@internal`).
- **Key manager & focus**: `KbqTreeSelection` uses Koobiq's forked `FocusKeyManager` from `@koobiq/components/core` (backed by `QueryList`, no `destroy()`). Deferred focus restoration must go through `FocusMonitor.focusVia(el, origin)` so `.cdk-keyboard-focused` renders properly.
- **Styles**: `ViewEncapsulation.None` across Koobiq components — all CDK wrapper overrides must be scoped to Koobiq tree/tree-select selectors so unrelated virtual scroll viewports are untouched.
- **API guard & typing rules**: strict TypeScript (`noUncheckedIndexedAccess`), no growth in `check-public-api-any`, updated `tools/public_api_guard/components/{tree,tree-select}.api.md`.

## Approaches Considered

### Approach 1 (Chosen): External `<cdk-virtual-scroll-viewport>` + `KbqTreeBase` as `CdkVirtualScrollRepeater`

Consumers wrap `<kbq-tree>` or `<kbq-tree-selection>` directly inside `<cdk-virtual-scroll-viewport>` (both standalone and inside `<kbq-tree-select>`). `KbqTreeBase` detects the viewport only when the tree host is a direct child of that viewport's `.cdk-virtual-scroll-content-wrapper`, implements `CdkVirtualScrollRepeater<T>`, attaches via `viewport.attach(this)`, and slices the full visible node list to `renderedRange`.

- **Why chosen:** Matches `DS-5935` and `AM-25741`, stays consistent with `kbq-select` and `kbq-list-selection`, gives consumers full control over `itemSize`, `minBufferPx`, `maxBufferPx`, `kbqScrollbarViewport`, custom scroll strategies, and `scrollToIndex()`, and avoids `*cdkVirtualFor` template recycling bugs from `DS-5144` by reusing `KbqTreeBase`'s existing `IterableDiffer` + `refreshNodeData()` pipeline.
- **Trade-offs:** Consumers migrating from Mosaic `15.9.x` wrap the tree instead of passing `[virtualScrollItemSize]`; `selectAll` inside `kbq-tree-selection` needs explicit virtual index 0 handling because CDK translates `.cdk-virtual-scroll-content-wrapper`.

### Approach 2 (Rejected): Built-in `<cdk-virtual-scroll-viewport>` via `[virtualScrollItemSize]` input

Mirror Mosaic `DS-5080`/`DS-5144` by rendering `<cdk-virtual-scroll-viewport>` inside `KbqTreeSelection`/`KbqTree` templates when `virtualScrollItemSize > 0`.

- **Why rejected:** Diverges from Koobiq's `kbq-select`/`kbq-list-selection` pattern and `DS-5935`/`AM-25741`; pulls `ScrollingModule` into every tree consumer's bundle; hides viewport configuration (`minBufferPx`, `maxBufferPx`, `kbqScrollbarViewport`, custom strategies, `scrollToIndex()`) behind a growing set of proxy inputs/methods.

### Approach 3 (Rejected): External `<cdk-virtual-scroll-viewport>` + explicit `[kbqTreeVirtualScroll]` directive

Extract viewport wiring into a separate opt-in directive `kbqTreeVirtualScroll` applied on `<kbq-tree>` / `<kbq-tree-selection>`.

- **Why rejected:** Adds an extra required attribute and import to every consumer template (whereas `kbq-select` and `kbq-list-selection` need none) and complicates the internal contract between `KbqTreeBase`, `KbqTreeSelection`, and the directive. The unrelated-ancestor risk is already solved cheaply by the direct-parent wrapper check in Approach 1.

## Detailed Design

### 1. Consumer Templates

**Standalone `kbq-tree` / `kbq-tree-selection`:**

```html
<cdk-virtual-scroll-viewport kbqScrollbarViewport itemSize="32">
    <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl" [(ngModel)]="selected">
        <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
            {{ treeControl.getViewValue(node) }}
        </kbq-tree-option>
    </kbq-tree-selection>
</cdk-virtual-scroll-viewport>
```

**Inside `kbq-tree-select`:**

```html
<kbq-tree-select [(ngModel)]="selected">
    <cdk-virtual-scroll-viewport kbqScrollbarViewport itemSize="32">
        <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
            <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                {{ treeControl.getViewValue(node) }}
            </kbq-tree-option>
        </kbq-tree-selection>
    </cdk-virtual-scroll-viewport>
</kbq-tree-select>
```

`kbqScrollbarViewport` on `<cdk-virtual-scroll-viewport>` is optional (native scrollbar works identically without it).

### 2. Viewport Detection & `CdkVirtualScrollRepeater<T>` in `KbqTreeBase`

- `KbqTreeBase` injects `CdkVirtualScrollViewport` optionally (`inject(CdkVirtualScrollViewport, { optional: true })`), `ElementRef<HTMLElement>`, `Platform`, `Injector`, and `NgZone`.
- **Direct-parent guard (`isDirectChildOfViewport`):** on init, `virtualScrollViewport` is bound **only** if `injectedViewport` exists and the tree host element's parent is that viewport's `.cdk-virtual-scroll-content-wrapper` (i.e. `parent?.classList.contains('cdk-virtual-scroll-content-wrapper') && parent.parentElement === injectedViewport.elementRef.nativeElement`). Otherwise `virtualScrollViewport` remains `null` and the tree operates in normal non-virtual mode.
- **Public/protected detection getter:** `get isVirtualScroll(): boolean` (`@docs-private` or public read-only getter — safe for `KbqTreeSelect` and `KbqTreeNode` to read across entry points).
- **`CdkVirtualScrollRepeater<T>` implementation on `KbqTreeBase`:**
    - `readonly dataStream`: `Observable<readonly T[]>` backed by an internal `BehaviorSubject<readonly T[]>` (for `CdkVirtualScrollViewport.attach(this)`, which only reads `data.length`).
    - `measureRangeSize(range: ListRange, orientation: 'horizontal' | 'vertical'): number`: measures rendered DOM row bounds within `range` when present (same strategy as CDK's `CdkVirtualForOf.measureRangeSize`), falling back to `0` on SSR or when no rows are rendered.
- **Virtual leading rows (`virtualLeadingItemsCount`):**
    - Protected getter on `KbqTreeBase`, defaulting to `0`.
    - Overridden in `KbqTreeSelection` to return `this.showSelectAll ? 1 : 0`.
    - When `virtualLeadingItemsCount === 0`, `allNodes` is emitted directly to `dataStream` without copying. When `virtualLeadingItemsCount === 1`, a 1-element-prefixed array is emitted so `viewport.getDataLength()` equals `allNodes.length + 1`.
- **Range slicing & `viewChange`:**
    - `KbqTreeBase` stores `protected allNodes: readonly T[] = []` (the latest full expanded/filtered array from `dataSource`) and `protected renderedRange: ListRange = { start: 0, end: 0 }`.
    - When `virtualScrollViewport` is active:
        1. `viewport.attach(this)` is called in `ngOnInit` (and `viewport.detach()` in `ngOnDestroy`).
        2. Subscribe to `viewport.renderedRangeStream` (`takeUntilDestroyed(this.destroyRef)`):
            - Re-enter Angular (`ngZone.run` when in a zoned app; works transparently in zoneless) to update `this.renderedRange`.
            - Compute data slice bounds: `offset = this.virtualLeadingItemsCount`, `sliceStart = Math.max(0, range.start - offset)`, `sliceEnd = Math.max(0, range.end - offset)`.
            - Emit `{ start: sliceStart, end: sliceEnd }` on `this.viewChange` (so custom lazy/paginated `DataSource`s receive real window ranges).
            - Call `renderVirtualSlice()` → `this.renderNodeChanges(this.allNodes.slice(sliceStart, sliceEnd))`.
        3. On every `dataSource` emission in `observeRenderChanges()`:
            - Update `this.allNodes = data`.
            - Recompute sibling ARIA metadata (Section 8).
            - Push updated length to `dataStream` (which triggers `viewport`'s `_scrollStrategy.onDataLengthChanged()` and updates `renderedRange` if needed).
            - Render the current slice immediately if `renderedRange.end > renderedRange.start` (or clear if `data.length === 0`), so expansion/collapse/filter updates paint without waiting for a scroll event.
        4. Switching `dataSource` (`switchDataSource`) clears `allNodes`, resets `renderedRange` slice, and pushes `[]` to `dataStream` so the viewport spacer shrinks back to `0`.
- **Hidden container / sidebar recovery (`DS-5144` comment #2):**
    - When `isVirtualScroll && platform.isBrowser && typeof ResizeObserver !== 'undefined'`, observe `viewport.elementRef.nativeElement` with `ResizeObserver`.
    - Track the last observed block size (`lastViewportSize`). When the observed size changes (specifically `0 -> >0` after a sidebar/tab/accordion reopens, or container resize), call `viewport.checkViewportSize()` and notify subclass hook `onViewportResized()` (which calls `updateScrollSize()` and flushes any pending scroll-to-selected target).
    - Disconnect the `ResizeObserver` in `DestroyRef.onDestroy`.

### 3. `KbqTreeFlatDataSource` Update

In `packages/components/tree/data-source/flat-data-source.ts`:

- Remove `collectionViewer.viewChange` from the `merge(...)` in `KbqTreeFlatDataSource.connect(collectionViewer)`.
- Keep `merge(this.flattenedData, expansionModel.changed, filterModel.changed)`. Because `flattenedData` is already a `BehaviorSubject<F[]>`, `connect()` continues to emit synchronously on subscription.
- **Why this is critical:**
    1. Prevents `expandFlattenedNodes()` from walking all 20,000 nodes on every scroll frame.
    2. Eliminates a `viewChange → dataSource → dataStream → viewChange` feedback loop.
    3. Fixes a latent bug where any `viewChange` emission while `treeControl.hasActiveFilter` is true would fall through to `expansionHandler()` and overwrite the active filter results with the unfiltered tree.

### 4. `selectAll` Row Coordination in `KbqTreeSelection`

Because CDK translates `.cdk-virtual-scroll-content-wrapper` by `translateY(offset)`:

- Keep `<kbq-tree-option class="kbq-tree-option_select-all">` rendered only when `showSelectAll && isSelectAllRendered`, where `isSelectAllRendered` is `!this.isVirtualScroll || this.renderedRange.start === 0`.
- Treat the `selectAll` row as virtual index `0` (`virtualLeadingItemsCount = this.showSelectAll ? 1 : 0`).
- When `showSelectAll` toggles while virtualized, re-emit `dataStream` and re-render the current slice so viewport total size and row offsets stay exact.
- `isEmpty` returns `this.isVirtualScroll ? this.allNodes.length === 0 : this.sortedNodes.length === 0`.
- `nodesCount` returns `this.isVirtualScroll ? this.allNodes.length : this.sortedNodes.length`.
- `selectAllTargets`: when `treeControl.hasActiveFilter` is true, use `this.isVirtualScroll ? this.allNodes : this.renderedOptions.map(...)` so "Select All" selects **all** matched filtered nodes, not only those currently in the viewport. (Without a filter, it already uses `treeControl.dataNodes`.)

### 5. View Reuse & State Integrity (`DS-5144` Fixes)

1. **`KbqTreeOption.refresh()`:**
    - Currently updates `this.value` and calls `this.markForCheck()`.
    - Extend to also:
        - Re-sync `this.selectedState.set(data !== undefined && !!this.tree.selectionModel?.isSelected(data))`.
        - Reset `this.hasFocus = false` if this option's new `data` is not the tree's active node (prevents stuck `.kbq-focused` highlight on recycled views).
        - Call `this.syncCheckboxState()` so parent/child checkbox indicators update immediately.
    - `KbqTreeNodePadding` already subscribes to `treeNode.refreshed` and recomputes indentation.
2. **Immediate `renderedOptions` synchronization on virtual scroll:**
    - In `KbqTreeSelection.renderNodeChanges()`, when `isVirtualScroll` is true, synchronously refresh `unorderedOptionsList()` and `updateRenderedOptions()` + `updateTabIndex()` right after `changeDetectorRef.detectChanges()` (rather than waiting solely for the `delay(0)` sweep), ensuring that a pointer click or keypress right after scroll always hits up-to-date `renderedOptions` and `keyManager` indices.
    - Also schedule `afterNextRender(() => this.changeDetectorRef.markForCheck(), { injector: this.injector })` when views were added/removed so zoneless projected content queries stay in sync with the consumer's view.

### 6. Range Selection (`Shift+Click` / `Shift+Arrow`) Across the Full Tree

- Add `private shiftAnchorNode: T | null = null` (plus anchor key fallback via `treeControl.trackBy` / `getValue` for data-reload resilience) on `KbqTreeSelection`.
- **Anchor update rules (matching existing non-virtual Koobiq `KbqTreeSelection` semantics — parity between virtual and non-virtual, zero broken specs):**
    - Updated to the newly focused/active node on plain click, `Ctrl/Cmd+Click` (matching `keyManager.setActiveItem(option)` in existing `setSelectedOptionsByClick`), and plain keyboard focus movement regardless of `autoSelect` (so `Shift+Arrow` and `Shift+Click` in `multiple="checkbox"` start from the currently focused row).
    - Updated to the target node after applying a `Shift+Click` / `Shift+Arrow` range.
    - Note on `DS-5144`: Mosaic's `DS-5144` commit kept the anchor fixed on `Ctrl+Click` (and had to rewrite its own spec); Koobiq keeps its existing `keyManager.previousActiveItemIndex` anchor semantics and only adopts `DS-5144`'s core fix — storing the anchor as a logical node reference instead of a viewport-relative index and applying the range across `allNodes` instead of `renderedOptions`.
- In `selectActiveOptions()` (unified across virtual and non-virtual modes by reading `allNodes` when virtualized and `sortedNodes` otherwise):
    - Resolve `anchorIdx` and `activeIdx` in the node list (by node identity, falling back to `trackBy` key, then `getValue`).
    - Determine `selectedOptionState = this.selectionModel.isSelected(anchorNode)`.
    - Slice `sourceNodes.slice(from, to + 1)` and filter out disabled nodes (`!this.treeControl.isDisabled(node)`) and any currently rendered option where `option.disabled || !option.selectable()`.
        - Note: off-screen nodes have no `KbqTreeOption` instance, so `treeControl.isDisabled(node)` is the authoritative predicate for off-screen nodes (same contract as `selectAllTargets`).
    - Apply in a single `selectionModel.select(...rangeNodes)` or `selectionModel.deselect(...toDeselect)` call, honoring `noUnselectLast` (never dropping below 1 selected item when `noUnselectLast` is true).

### 7. Full-Tree Keyboard Navigation, Focus Continuity & Type-Ahead

Maintain logical active state in `KbqTreeSelection` alongside `keyManager`:

- `private activeNode: T | null = null` and `private activeIsSelectAll = false`.
- Synchronized whenever:
    - an option emits `optionFocusEvents` (mouse click, programmatic focus, keyboard),
    - a click selects an option,
    - virtual keyboard navigation targets a logical index.
- **Logical item list:** `[selectAll?, ...allNodes]` of length `totalCount = virtualLeadingItemsCount + allNodes.length`.
- **Key handling when `isVirtualScroll` is true** (via a shared `navigateVirtual(event)` path invoked by `handleKeydown` and delegated from `KbqTreeSelect.panelKeydownHandler`):
    - `HOME`: first enabled logical item from index `0`.
    - `END`: last enabled logical item from index `totalCount - 1`.
    - `PAGE_UP` / `PAGE_DOWN`: step by `pageSize` (`Math.max(1, Math.floor(viewport.getViewportSize() / itemSize))`, clamped to `[0, totalCount - 1]`), skipping disabled nodes in the travel direction.
    - `ARROW_DOWN` / `ARROW_UP`: next / previous enabled logical item from current logical index (if none active: `0` for Down, `totalCount - 1` for Up).
    - `ARROW_LEFT`: if active node is expandable & expanded, collapse it and `saveState()`; otherwise walk backward in `allNodes` from `activeIdx - 1` for the closest enabled ancestor (`level < currentLevel`, narrowing `level` over disabled ancestors — mirroring `setActiveParentOption`), even if off-screen!
    - `ARROW_RIGHT`: if active node is expandable & collapsed, expand it and `saveState()`; if already expanded, walk forward in `allNodes` for the first enabled child (`level > currentLevel`, stopping when `level <= currentLevel`).
    - **Type-ahead:** when `typeAhead` is true and a printable key (no `ctrl`/`meta`/`alt`) is pressed, debounce keystrokes (200ms, same `typeAheadDebounce`) and search `allNodes` starting at `(activeIdx + 1) % allNodes.length` using `treeControl.getViewValue(node)` (case-insensitive prefix match, skipping disabled nodes), then scroll & focus the match.
- **Scroll-and-focus state machine (`activateLogicalIndex(virtualIndex, opts)`):**
    - `opts`: `{ origin: FocusOrigin; moveDomFocus: boolean; alignment: 'nearest' | 'start'; keyboardSelection?: { shiftKey: boolean; ctrlKey: boolean } }`.
    - `moveDomFocus` is `true` for standalone `kbq-tree-selection` and non-search `kbq-tree-select`, and `false` when `optionShouldHoldFocusOnBlur` is true (search input in `kbq-tree-select` keeps DOM focus while `.kbq-focused` / `aria-activedescendant` tracks the option!).
    - **Fast path (target already in `renderedOptions`):**
        - Ensure the row is within the visible viewport bounds (`scrollIndexIntoView(virtualIndex, opts.alignment)` using `viewport.scrollToOffset(...)`, never `Element.scrollIntoView()`).
        - If `moveDomFocus`: `keyManager.setFocusOrigin(origin); keyManager.setActiveItem(option)` (calling `FocusMonitor.focusVia` when asynchronous).
        - If `!moveDomFocus`: update `keyManager.updateActiveItem(option)`, clear `hasFocus` on other options, set `option.hasFocus = true`, emit `navigationChange`.
        - Apply `keyboardSelection` (`setSelectedOptionsByKey`) if present.
    - **Async path (target outside `renderedOptions`):**
        - Store `pendingFocus` with `{ node, isSelectAll, ...opts }`.
        - Call `scrollIndexIntoView(virtualIndex, opts.alignment)`.
        - When `updateRenderedOptions()` next runs after the new slice renders and finds the target option, consume `pendingFocus`: focus via `FocusMonitor.focusVia(option.getHostElement(), origin)` (if `moveDomFocus`) or mark `hasFocus = true` (if `!moveDomFocus`), sync `keyManager`, emit `navigationChange`, and apply `keyboardSelection` if present.
        - Cancel `pendingFocus` on blur, another navigation, user click, or if the target node disappears from `allNodes`.
- **Focus continuity when user scrolls active row out of view (mouse wheel / scrollbar):**
    - When `updateRenderedOptions()` detects that the active option left `renderedOptions` (its DOM view was destroyed by scrolling) and `document.activeElement` fell to `document.body` (not moved to an external control):
        - Keep `activeNode` / `activeIsSelectAll` intact.
        - Call existing `restoreHostFocus()` so DOM focus remains on `<kbq-tree-selection>` and subsequent keyboard presses continue from `activeNode` instead of restarting at index 0 or losing focus to `<body>`.

### 8. Scroll to Selected (`writeValue`, `focus()`, and Public Helper)

- Add `scrollToNode(node: T, behavior: ScrollBehavior = 'auto'): void` on `KbqTreeBase` (no-op when not virtualized):
    - Finds `index` in `allNodes`; if found, computes `virtualIndex = index + virtualLeadingItemsCount`.
    - If viewport is measured (`viewport.getViewportSize() > 0`), calls `viewport.scrollToIndex(virtualIndex, behavior)` (or aligns visibly).
    - If viewport is not yet measured (e.g., `writeValue` ran before view init or while hidden), stores `pendingScrollNode` and flushes it on first non-zero viewport measurement (from `afterNextRender` or `ResizeObserver`).
- Add `scrollToSelected(behavior: ScrollBehavior = 'auto'): void` on `KbqTreeSelection` (scrolls to the first selected node present in `allNodes`).
- In `KbqTreeSelection.applyWrittenValue()` (both immediate `writeValue` and deferred `unresolvedValue` resolution): when `isVirtualScroll` is true and a selection was resolved, call `scrollToSelected()`.
- In `KbqTreeSelection.highlightSelectedOption()` (called by `focus()`): when `isVirtualScroll` is true and the first selected node is in `allNodes` but not in `renderedOptions`, invoke `activateLogicalIndex(...)` to scroll and focus it rather than falling back to row 0.

### 9. WAI-ARIA (`aria-setsize`, `aria-posinset`, `aria-level`)

- `KbqTreeNode` already binds `[attr.aria-level]="level + 1"`.
- In `KbqTreeBase`, when `isVirtualScroll` is true and `allNodes` changes, compute `{ posInSet: number; setSize: number }` for every node in a single $O(N)$ pass and store it in a `WeakMap<T, { posInSet: number; setSize: number }>`:
    - Walk `allNodes` with a level stack representing open parent scopes: each node joins the sibling list of its parent level (`level === 0` joins the root sibling list; deeper levels join the nearest preceding node with `parentLevel < nodeLevel`).
    - Assign 1-based `posInSet` and total sibling count `setSize` for each sibling group.
    - Expose `getNodeAriaPosInSet(data: T): number | null` and `getNodeAriaSetSize(data: T): number | null` (`@docs-private`) on `KbqTreeBase`, returning `null` when not virtualized (preserving existing non-virtual DOM unchanged).
- On `KbqTreeNode`: add host bindings `'[attr.aria-posinset]': 'ariaPosInSet'` and `'[attr.aria-setsize]': 'ariaSetSize'`.
- On `KbqTreeOption`: return `null` for both when `selectAllRow()` is true.

### 10. `KbqTreeSelect` Integration

- **Template (`packages/components/tree-select/tree-select.html`):**
    - Add `[kbqScrollbarMode]="scrollbarMode"` on `<div #optionsContainer kbqScrollbarViewport class="kbq-tree-select__content">`.
    - Update content projection from `<ng-content select="kbq-tree-selection" />` to `<ng-content select="cdk-virtual-scroll-viewport, kbq-tree-selection" />`.
- **Component (`packages/components/tree-select/tree-select.component.ts`):**
    - Query `readonly virtualScrollViewport = contentChild(CdkVirtualScrollViewport)`.
    - `protected get scrollbarMode()` returns `'native'` when `this.virtualScrollViewport()` is present, else `this.scrollbarOptions.mode` (mirroring `KbqSelect`).
    - **Pinned panel height (designer call, matching `KbqSelect`):** Override `protected override isListHeightPinnedToCap(): boolean` to return `!!this.virtualScrollViewport()` (same contract as `KbqSelect.isListHeightPinnedToCap()` and `select.scss:47–50`), keeping the virtualized panel pinned to `--kbq-select-panel-size-max-height` rather than shrinking dynamically. This avoids `itemSize` introspection, keeps custom CDK `VirtualScrollStrategy` implementations working, and prevents overlay jump/re-anchoring while expanding/collapsing nodes or typing in search.
    - Verify `contentChild(KbqTreeSelection)` and `treeElement` resolve through `<cdk-virtual-scroll-viewport>` (`contentChild` searches descendants by default; pin with a unit test).
    - In `onAttached()`:
        - When `virtualScrollViewport()` is present: after `detectChanges()`, call `viewport.checkViewportSize()`, skip `this.scrollbarViewport()?.scrollTo({ top: this.scrollTop })`, and scroll to the first enabled selected node (or index `0` if none selected), updating active highlight (`moveDomFocus = !this.search()`).
        - If `<cdk-virtual-scroll-viewport kbqScrollbarViewport>` is used, flash its scrollbar indicators on open.
    - **Open-panel keyboard handling (`panelKeydownHandler()`):**
        - Expose a `@docs-private` focus-only navigation method on `KbqTreeSelection` (e.g., `navigateVirtual(direction: 'first' | 'last' | 'next' | 'previous' | 'pageUp' | 'pageDown', options?: { moveDomFocus?: boolean; selectOnMove?: { shiftKey: boolean; ctrlKey: boolean } }): void`).
        - When `tree.isVirtualScroll` is true:
            - `HOME`, `END`, `PAGE_UP`, `PAGE_DOWN`: call `tree.navigateVirtual(...)` **focus-only** (no selection side effects), preserving exact parity with non-virtual `KbqTreeSelect` and `KbqSelect`.
            - `ARROW_UP`, `ARROW_DOWN`: call `tree.navigateVirtual(...)` with `selectOnMove` when `this.autoSelect` (or `shiftKey` in multiple mode), matching existing `panelKeydownHandler()` behavior.
            - Pass `moveDomFocus: !this.search()` so the search input never loses DOM focus while `.kbq-focused` and `aria-activedescendant` track the active option.
    - **Closed-panel keyboard handling (`triggerKeydownHandler()`, designer call):**
        - While the panel is closed, the projected `<cdk-virtual-scroll-viewport>` sits inside the detached overlay template (`viewportSize === 0`, `renderedOptions` empty). When `virtualScrollViewport()` is present and the user presses `ArrowUp` or `ArrowDown` on a closed single-select `kbq-tree-select`, open the panel (`event.preventDefault(); this.open()`) instead of delegating to an empty `keyManager`. This matches `multiSelection` / `Alt+Arrow`, avoids a silent no-op, and keeps `KbqTreeSelectChange` / `KbqTreeSelection.selectionChange` event payloads unchanged.
    - Verify `isEmptySearchResult`, `kbq-select-no-options`, trigger tags/chips, and `clear()` work when selected nodes are off-screen (trigger rendering already uses `selectionModel.selected` + `treeControl`, not `renderedOptions`).

### 11. Styles

- **`packages/components/tree/tree.scss` & `tree-selection.scss`:**
    - Scope CDK wrapper width strictly to viewports hosting a Koobiq tree:
        ```scss
        .cdk-virtual-scroll-viewport:has(> .cdk-virtual-scroll-content-wrapper > :is(.kbq-tree, .kbq-tree-selection)) {
            > .cdk-virtual-scroll-content-wrapper {
                width: 100%;
            }
        }
        ```
        This ensures full-width rows and proper text truncation without leaking onto unrelated `cdk-virtual-scroll-viewport` instances.
- **`packages/components/tree-select/tree-select.scss`:**
    - Mirror `packages/components/select/select.scss:47–54`: inside `.kbq-tree-select__content`, pin `.cdk-virtual-scroll-viewport` `min-height` and `max-height` to `var(--kbq-select-panel-size-max-height, 256px)` (skipped when empty-result / no-options message is rendered, `:not(:has(> .kbq-select__no-options-message))` and `:not(:has(> [kbq-select-search-empty-result]))`), with `max-width: 100%` on `.cdk-virtual-scroll-content-wrapper`.

### 12. Docs, API Guard & Verification

- **Examples (`packages/docs-examples`):**
    - Add `tree-virtual-scroll` example (flat tree with 10,000+ nodes, deep nesting, search/filter, multiple selection, `kbqScrollbarViewport`, `l10n.ts`).
    - Add `tree-select-virtual-scroll` example (`kbq-tree-select` with virtualized tree, search, multiple selection, `l10n.ts`).
    - Regenerate `packages/docs-examples/example-module.ts` and `loader/index.ts`.
- **Docs pages:**
    - Update `packages/components/tree/tree.{en,ru}.mdx` and `packages/components/tree-select/tree-select.{en,ru}.mdx` with matching EN/RU structure (usage, `itemSize`, `kbqScrollbarViewport`, `trackBy` note).
    - Mark `tree` and `tree-select` as `isUpdated` in `apps/docs/src/app/structure.ts` (14 days ahead).
- **API guard:**
    - Rebuild `@koobiq/components` and update `tools/public_api_guard/components/tree.api.md` and `tree-select.api.md`.
    - Verify `check-typings`, `check-api`, `check-public-api-any`, `docs:api-gen`, `check-api-docs`, `check-docs-pages`, `check-examples-l10n`.
- **Unit tests (Vitest, zoneless):**
    - Viewport direct-parent detection (attaches when direct child; ignores unrelated outer viewport).
    - `KbqTreeFlatDataSource`: does not re-run `expandFlattenedNodes` or lose active filter on `viewChange`.
    - `DS-5144` regressions: view reuse via `refresh()` resets stale `selected`, `hasFocus`, `value`, `checkboxState`, `padding`; immediate click after scroll updates selection; `Shift+click` / `Shift+Arrow` selects and deselects across off-screen ranges honoring `noUnselectLast`.
    - `selectAll` row at virtual index 0 hides when scrolled (`start > 0`) and selects all filtered/unfiltered nodes.
    - Full-tree keyboard navigation (`Home`, `End`, `PageUp`, `PageDown`, `ArrowUp`/`Down`/`Left`/`Right`, type-ahead) scrolling to off-screen nodes, using `FocusMonitor.focusVia`, and preserving host focus when active row scrolls out.
    - `writeValue` (sync and async) scrolling to selected node.
    - `ResizeObserver` `0 -> >0` transition calling `checkViewportSize()` (sidebar hide/show regression).
    - `aria-setsize` / `aria-posinset` / `aria-level` across nested sibling groups + axe `toHaveNoViolations()`.
    - `KbqTreeSelect` virtual scroll: projection, `scrollbarMode = 'native'`, open scrolls to selected, keyboard nav with & without search (search input keeps DOM focus), empty search result state.
- **E2E tests (Playwright in Docker):**
    - `packages/components/tree/e2e.ts` & `e2e.playwright-spec.ts`: virtual scroll rendering, scroll + selection change (verifying previous selection clears and new one highlights), `Shift`-range across scroll, keyboard `End`/`Home`/`PageDown`, hidden container reopen.
    - `packages/components/tree-select/e2e.ts` & `e2e.playwright-spec.ts`: virtualized `kbq-tree-select` open, scroll, search, selection, and visual baselines.

## Left to the Builder

- Internal helper modularization inside `packages/components/tree/` (e.g., placing sibling-group ARIA calculation or virtual navigation helpers in focused internal files).
- Exact scroll-alignment math inside `scrollIndexIntoView` (`nearest` minimal edge scroll vs `start` alignment for `writeValue`/`Home`).
- Exact E2E fixture geometry and synthetic dataset generation.
