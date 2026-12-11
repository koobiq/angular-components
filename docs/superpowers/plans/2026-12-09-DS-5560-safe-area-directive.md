# Safe Area Directive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public `kbqSafeArea` directive that turns any pop-up trigger (popover, top-level dropdown, navbar item carrying either) into a Safe Area Trigger.

**Architecture:** Triggers announce themselves through the element-level multi token `KBQ_SAFE_AREA_TRIGGER` (same pattern as `KBQ_SIBLING_POPUP`). `KbqSafeArea` owns hover on its element (open, Safe Triangle tracking, leave delay) and coordinates with other Safe Area Triggers through the root service `KbqActiveSafeArea` (one Active Safe Area per page). Hosts step out of their own hover handling while the directive drives them, and a pop-up the directive opens never moves focus.

**Tech Stack:** Angular 21 (signals, standalone, zoneless-safe), Vitest + jsdom, MDX docs.

**Spec:** `docs/superpowers/specs/2026-12-09-DS-5560-safe-area-directive-design.md`. Glossary: `/Users/nguryev/Dev/tracker/domain/context/angular-components/CONTEXT.md`, section "Safe Area".

## Global Constraints

- Names and JSDoc use only glossary terms: Safe Area, Safe Triangle, Protected Pop-up, Safe Area Trigger, Active Safe Area. Never "submenu" except for a nested dropdown panel, never "safe zone"/"hover bridge"/"safe area group".
- Out of scope: the nested dropdown Safe Area (`safeArea` input, `KbqDropdown.activateSafeArea()`) stays untouched; tooltips get no provider; no React change.
- No behaviour change for any popover/dropdown/navbar item **without** `kbqSafeArea`; existing specs pass unchanged.
- Switch grace period `50` ms (same value as `NESTED_HOVER_SWITCH_DELAY`); leave delay `500` ms (same value as `defaultHoverLeaveDelay`). Core must not import them from `dropdown`/`popover`: declare private constants in core.
- A pop-up opened by `KbqSafeArea` never captures focus on open and never restores focus on close.
- SSR: `DOCUMENT`/`KBQ_WINDOW`, no browser globals; pointer listeners run outside the zone and re-enter it only to open/close.
- New public members of `KbqPopUpTrigger`, `KbqDropdownTrigger` and `KbqDropdown` that exist for the directive are `@docs-private`; `KbqSafeArea`, `KbqSafeAreaTrigger`, `KBQ_SAFE_AREA_TRIGGER`, `kbqSafeAreaTriggerProvider` and the geometry are documented public API; `KbqActiveSafeArea` is `@docs-private`. No `any`/`unknown` in public declarations.
- Commits are made by the user: each "Commit" step means "propose this message to the user", format `type(scope): subject (#DS-5560)`, no `Co-Authored-By`.

## Review Focus

1. A tap on a touch device fires emulated `mouseenter` → the directive must not hover-open (test in Task 2).
2. The Protected Pop-up moves mid-transit (scroll, resize) → the rect is re-measured on every `mousemove` (test in Task 2).
3. Escape / outside click closes a pop-up while its Safe Area is active → the Active Safe Area ends, a deferred neighbour can open (test in Task 2).
4. The trigger is destroyed (`@if`) while it owns the Active Safe Area → owner cleared, document listeners removed (test in Task 2).
5. A disabled popover (`kbqPopoverDisabled`) → `openProtectedPopup()` attaches nothing, the directive must not treat it as opened by hover (test in Task 3).

---

### Task 0: Branch

- [ ] **Step 1:** In `/Users/nguryev/Dev/work-opensource/angular-components`, confirm a clean tree, then `git fetch origin && git switch -c feat/DS-5560-safe-area-directive origin/main && git branch --show-current`. Expected: `feat/DS-5560-safe-area-directive`. The untracked spec and plan move with the switch.

### Task 1: Safe Triangle on any side

**Files:**

- Modify: `packages/components/core/overlay/safe-area.ts`
- Test: `packages/components/core/overlay/safe-area.spec.ts`

**Interfaces:**

- Produces: `getSafeTriangleVertices(origin: KbqPoint, targetRect: DOMRect): KbqTriangle` (same signature), now facing any side. `KbqPoint`, `KbqTriangle`, `isPointInRect`, `isPointInTriangle` unchanged in signature.

- [ ] **Step 1: Write failing tests** in the `getSafeTriangleVertices` describe:

```ts
it('should use the top corners for a pop-up below the origin', () => {
    expect(getSafeTriangleVertices({ x: 150, y: 50 }, rect(100, 100, 300, 200))).toEqual({
        a: { x: 150, y: 50 },
        b: { x: 100, y: 100 },
        c: { x: 300, y: 100 }
    });
});

it('should use the bottom corners for a pop-up above the origin', () => {
    expect(getSafeTriangleVertices({ x: 150, y: 250 }, rect(100, 100, 300, 200))).toEqual({
        a: { x: 150, y: 250 },
        b: { x: 100, y: 200 },
        c: { x: 300, y: 200 }
    });
});

it('should use the horizontal edge when the vertical gap is larger', () => {
    // origin right of the pop-up by 10px, above it by 40px: a navbar trigger wider than its dropdown
    expect(getSafeTriangleVertices({ x: 310, y: 60 }, rect(100, 100, 300, 200)).b).toEqual({ x: 100, y: 100 });
});
```

Existing side cases stay as they are.

- [ ] **Step 2:** `npx vitest run packages/components/core/overlay/safe-area.spec.ts` → the three new tests FAIL.
- [ ] **Step 3: Implement.** Compute `dx` = distance from `origin.x` to `[left, right]` (0 inside) and `dy` likewise for `[top, bottom]`. When `dy > dx`, return the corners of the horizontal edge nearest to `origin.y` (`b` = left corner, `c` = right corner); otherwise keep today's code path untouched. Drop `@docs-private` from the five declarations and rewrite their JSDoc for consumers (no "submenu", say "Protected Pop-up").
- [ ] **Step 4:** Same command → all PASS.
- [ ] **Step 5: Commit:** `feat(core): build the safe triangle on any side of the pop-up (#DS-5560)`

### Task 2: Contract, `KbqActiveSafeArea` and `KbqSafeArea`

**Files:**

- Create: `packages/components/core/overlay/safe-area-trigger.ts` (contract, token, provider)
- Create: `packages/components/core/overlay/safe-area.directive.ts` (`KbqActiveSafeArea` and `KbqSafeArea` in one file: they reference each other, and a split would be an import cycle)
- Modify: `packages/components/core/public-api.ts` (export both new files next to `./overlay/safe-area`)
- Test: `packages/components/core/overlay/safe-area.directive.spec.ts`

**Interfaces:**

- Consumes: Task 1 geometry; `KbqSiblingPopup` from `core/pop-up/constants.ts`.
- Produces:

```ts
// safe-area-trigger.ts
export interface KbqSafeAreaTrigger extends KbqSiblingPopup {
    /** Hands hover over to the directive (true) or back (false). Returns whether this trigger accepts it. */
    setSafeAreaDriven(driven: boolean): boolean;
    /** Opens the Protected Pop-up for the pointer: no focus capture now, no focus restore on close. */
    openProtectedPopup(): void;
    closeProtectedPopup(): void;
    /** The Protected Pop-up's element, `null` while closed. */
    getProtectedPopup(): HTMLElement | null;
    /** Whether `target` is inside the Protected Pop-up or a pop-up the host opened from it. */
    isWithinProtectedPopup(target: Node): boolean;
}
export const KBQ_SAFE_AREA_TRIGGER: InjectionToken<readonly KbqSafeAreaTrigger[]>; // 'kbq-safe-area-trigger'
export const kbqSafeAreaTriggerProvider: (trigger: Type<KbqSafeAreaTrigger>) => Provider; // multi, useExisting

// safe-area.directive.ts
@Injectable({ providedIn: 'root' })
export class KbqActiveSafeArea {
    readonly owner: Signal<KbqSafeArea | null>;
    readonly ended: Observable<KbqSafeArea>;
    activate(owner: KbqSafeArea): void;
    end(owner: KbqSafeArea): void;
    register(entry: KbqSafeArea): void; // pop-up opened by hover and still open
    unregister(entry: KbqSafeArea): void;
    isAncestor(ancestor: KbqSafeArea, entry: KbqSafeArea): boolean; // entry's host element is within ancestor.contains()
    closeOthers(entry: KbqSafeArea): void; // closes every registered entry that is neither `entry` nor its ancestor
}
@Directive({
    selector: '[kbqSafeArea]',
    exportAs: 'kbqSafeArea',
    host: { '(mouseenter)': 'handleMouseEnter()', '(mouseleave)': 'handleMouseLeave($event)' }
})
export class KbqSafeArea {
    readonly element: HTMLElement;
    /** Whether `target` is the trigger, its Protected Pop-up, or a registered descendant's (recursive). */
    contains(target: Node): boolean;
    close(): void; // closes the Protected Pop-up it opened and resets state
}
```

Behaviour (the spec's "Opening", "Closing", "Nesting", "One element, several triggers"):

- Constructor: `inject(KBQ_SAFE_AREA_TRIGGER, { self: true, optional: true }) ?? []`. More than one → throw in dev mode (`isDevMode()`), message names `kbqSafeArea`. None, or `setSafeAreaDriven(true)` returns `false` → inert. `DestroyRef` → `setSafeAreaDriven(false)`, `unregister`, `end`, listeners off.
- `handleMouseEnter`: ignored when `InputModalityDetector.mostRecentModality === 'touch'` or when the pop-up is attached but was not opened by this directive. Owner of the Active Safe Area is this → `end(this)`. Another owner that is not an ancestor → defer: open on `ended` while still hovered, or after 50 ms force `owner.close()` then open. Otherwise open now: `closeOthers(this)`, `openProtectedPopup()`, and only if `isAttached` afterwards mark "opened by hover" and `register(this)`.
- `handleMouseLeave(event)`: only for a pop-up opened by hover; if `relatedTarget` is inside `contains()` do nothing; else `activate(this)` and track `mousemove` on `DOCUMENT` outside the zone, re-measuring `getProtectedPopup().getBoundingClientRect()` on every move: inside rect → `end(this)`; outside `getSafeTriangleVertices(exitPoint, rect)` → `end(this)` and `close()`.
- Leave watch while opened by hover and not the owner: `mouseover` on `DOCUMENT`; target outside `contains()` → start the 500 ms close timer once; inside → clear it.
- `openedChange(false)` from any cause → reset state, `unregister`, `end` if owner.

- [ ] **Step 1: Write failing tests.** Host: a test component with a `FakeSafeAreaTrigger` directive providing `kbqSafeAreaTriggerProvider(FakeSafeAreaTrigger)`, whose `openProtectedPopup` appends a `<div class="popup">` with a stubbed `getBoundingClientRect` (`rect(0, 100, 200, 300)`, i.e. below the trigger), and a `calls: string[]` log shared by all fakes. Use `vi.useFakeTimers()` and `dispatchMouseEvent(el, type, x, y)` from `@koobiq/components/core`. Tests (name → assertions):
    - `should open on mouseenter` → `calls` is `['A:open']`.
    - `should not open after a touch` (Review Focus 1) → `touchstart` on the trigger, then `mouseenter` → `calls` empty.
    - `should keep the pop-up open inside the safe triangle` → leave at (100, 40), `mousemove` (100, 80) → no `A:close`.
    - `should close when the pointer leaves the safe triangle` → leave at (100, 40), `mousemove` (400, 60) → `calls` ends with `A:close`.
    - `should re-measure the pop-up on every move` (Review Focus 2) → stub returns a new rect after the first move; spy count equals moves.
    - `should close 500 ms after the pointer leaves the pop-up` → reach pop-up, `mouseover` on `document.body`; at 499 ms no close, at 500 ms `A:close`.
    - `should cancel the close when the pointer comes back` → body, 300 ms, `mouseover` on the pop-up, +500 ms → no close.
    - `should defer a neighbour until the safe area ends` → A active, `mouseenter` B → no `B:open`; `mousemove` outside A's triangle → `calls` ends `['A:close', 'B:open']` in that order.
    - `should switch to a neighbour after 50 ms` → B hovered inside A's triangle; at 49 ms no `B:open`, at 50 ms `['A:close', 'B:open']`.
    - `should keep the pop-up open when coming back to its trigger` → A active, `mouseenter` A → `owner()` is null, no `A:close`.
    - `should close the previous pop-up when a neighbour opens` → A opened, reached, left (leave timer pending), `mouseenter` B → `['A:close', 'B:open']`.
    - `should leave a pop-up it did not open alone` → fake attached before hover; `mouseenter`, leave, move far → no `A:close`.
    - `should not close an ancestor` → C inside A's pop-up element; hover C → no `A:close`; pointer in C's pop-up counts as inside A (`A.contains(cPopupChild)` true).
    - `should end the safe area when the pop-up closes elsewhere` (Review Focus 3) → A active, fake emits `openedChange(false)` → `owner()` null, deferred B opens.
    - `should clean up when destroyed while owning the safe area` (Review Focus 4) → destroy A's view while active → `owner()` null, `removeEventListener` called for `mousemove` and `mouseover`.
    - `should throw for two triggers on one element` → two fakes on one element → creation throws, message contains `kbqSafeArea`.
    - `should stay inert when the trigger declines` → `setSafeAreaDriven` returns `false` → `mouseenter` → `calls` empty.
- [ ] **Step 2:** `npx vitest run packages/components/core/overlay/safe-area.directive.spec.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** the three files per the interfaces and behaviour above, with JSDoc per glossary.
- [ ] **Step 4:** Same command → PASS; `npx vitest run packages/components/core/overlay` → PASS.
- [ ] **Step 5: Commit:** `feat(core): add kbqSafeArea directive for any pop-up trigger (#DS-5560)`

### Task 3: Popover as a Safe Area Trigger

**Files:**

- Modify: `packages/components/core/pop-up/pop-up-trigger.ts` (contract members, hover hand-over)
- Modify: `packages/components/popover/popover.component.ts` (provider, focus rule)
- Test: `packages/components/popover/popover.spec.ts`

**Interfaces:**

- Consumes: Task 2 `KbqSafeAreaTrigger`, `kbqSafeAreaTriggerProvider`, `KbqSafeArea`.
- Produces on `KbqPopUpTrigger` (all `@docs-private`): `setSafeAreaDriven(driven: boolean): boolean` (returns `true`), `openProtectedPopup(): void`, `closeProtectedPopup(): void`, `getProtectedPopup(): HTMLElement | null`, `isWithinProtectedPopup(target: Node): boolean`. `KbqPopoverTrigger` adds `kbqSafeAreaTriggerProvider(KbqPopoverTrigger)` to its `providers`; the tooltip gets none.

- [ ] **Step 1: Write failing tests** (a `describe('with kbqSafeArea')` block; template `<button kbqPopover [kbqPopoverContent]="..." kbqSafeArea>` plus a variant with `kbqTrigger="hover"`):
    - `should open on hover with the default click trigger` → `mouseenter` → `.kbq-popover` present.
    - `should not move focus on a hover open` → focus an `<input>` first, `mouseenter`, flush → `document.activeElement` is the input.
    - `should not hide on its own mouseleave when driven` (`kbqTrigger="hover"`) → `mouseenter`, `mouseleave` with `relatedTarget` = the pop-up, advance 600 ms → popover still present.
    - `should still capture focus on a keyboard open` → `keydown` Enter on the trigger → focus is inside the popover (same as today).
    - `should not count a disabled popover as opened` (Review Focus 5) → `kbqPopoverDisabled`, `mouseenter` → no `.kbq-popover`, and `isAttached` false.
- [ ] **Step 2:** `npx vitest run packages/components/popover/popover.spec.ts` → new tests FAIL, old PASS.
- [ ] **Step 3: Implement.** `setSafeAreaDriven` stores a private flag and re-binds listeners if already bound; while the flag is set `initListeners()` binds no `mouseenter`/`mouseleave` and `attachAndShow()` does not arm the hover watchdog. `openProtectedPopup()` sets `triggerName` to a private constant `'safe-area'` (so `KbqPopUp` binds no hide-on-mouseleave, which keys on `'mouseenter'`) and calls `show(0)`; `closeProtectedPopup()` calls `hide(0)`. `getProtectedPopup()` returns `this.overlayRef?.overlayElement` while `instance` exists, else `null`. `KbqPopoverTrigger.capturesFocusOnOpen` additionally requires `triggerName !== 'safe-area'`; `deliberateOpen` treats `'safe-area'` as passive.
- [ ] **Step 4:** `npx vitest run packages/components/popover packages/components/core/pop-up packages/components/tooltip` → PASS.
- [ ] **Step 5: Commit:** `feat(popover): support kbqSafeArea (#DS-5560)`

### Task 4: Top-level dropdown as a Safe Area Trigger

**Files:**

- Modify: `packages/components/dropdown/dropdown-trigger.directive.ts`
- Modify: `packages/components/dropdown/dropdown.component.ts`
- Test: `packages/components/dropdown/dropdown.spec.ts`

**Interfaces:**

- Consumes: Task 2 contract and directive.
- Produces on `KbqDropdownTrigger` (`@docs-private`): the five contract members; `setSafeAreaDriven` returns `!this.isNested()`. On `KbqDropdown` (`@docs-private`): `setOpenedChild(child: { overlayElement: HTMLElement; dropdown: KbqDropdown } | null): void` and `containsOpenedChildTarget(target: Node): boolean` (child overlay contains it, or recursively the child's own child).

- [ ] **Step 1: Write failing tests** (`describe('with kbqSafeArea')`, top-level `<button [kbqDropdownTriggerFor]="dropdown" kbqSafeArea>` with one nested item):
    - `should open on hover without focusing an item` → `mouseenter` → panel present, no item has focus, `document.activeElement` unchanged.
    - `should keep a hover-opened panel open on click` → `mouseenter`, `click` → still open.
    - `should not restore focus to the trigger after a hover open` → focus an input, hover open, `close()` → focus still on the input.
    - `should count an open nested panel as inside` → open the nested trigger; `trigger.isWithinProtectedPopup(nestedPanelItem)` is `true`; after it closes, `false` for a detached node.
    - `should ignore kbqSafeArea on a nested trigger` → nested trigger with `kbqSafeArea`: `setSafeAreaDriven(true)` returned `false`; nested hover behaviour unchanged (existing nested tests pass).
    - `should still focus the first item on a keyboard open` → `keydown` ArrowDown → first item focused.
- [ ] **Step 2:** `npx vitest run packages/components/dropdown/dropdown.spec.ts` → new tests FAIL.
- [ ] **Step 3: Implement.** Add `kbqSafeAreaTriggerProvider(KbqDropdownTrigger)` next to the sibling provider. `openProtectedPopup()` sets a private `openedBySafeArea` flag then `open()`; `init()` resets the active item instead of `focusFirstItem` while the flag is set; `destroy()` skips the focus restore while it is set and clears it. `handleClick` returns early (no toggle) while driven and the panel is open with the flag set. A nested trigger calls `parent.setOpenedChild({ overlayElement, dropdown })` in `init()` and `setOpenedChild(null)` in `destroy()` when `parent instanceof KbqDropdown`. `isWithinProtectedPopup` = own overlay element contains target, or `dropdown().containsOpenedChildTarget(target)` when the panel is a `KbqDropdown`.
- [ ] **Step 4:** `npx vitest run packages/components/dropdown packages/components/navbar` → PASS.
- [ ] **Step 5: Commit:** `feat(dropdown): support kbqSafeArea on top-level triggers (#DS-5560)`

### Task 5: Docs, examples and API

**Files:**

- Create: `packages/docs-examples/components/navbar/navbar-safe-area/{navbar-safe-area-example.ts,l10n.ts}` — horizontal `kbq-navbar`, 3–4 `kbq-navbar-item` with `[kbqDropdownTriggerFor]` and `kbqSafeArea`, dropdowns opening below.
- Create: `packages/docs-examples/components/popover/popover-safe-area/{popover-safe-area-example.ts,l10n.ts}` — a row of icon buttons (`color="contrast"` icons per the examples rules), each with a popover and `kbqSafeArea`.
- Modify: `packages/docs-examples/components/{navbar,popover}/index.ts`; regenerate `example-module.ts` and `loader/index.ts`.
- Modify: `packages/components/dropdown/dropdown.{en,ru}.mdx` — under the existing `### Safe Area` (keep the heading text), a subsection on `kbqSafeArea` for any trigger with `<Example id="navbar-safe-area" />`: opens on hover, never moves focus, click does not close, one per element.
- Modify: `packages/components/popover/popover.{en,ru}.mdx` — a short `### Safe Area` with `<Example id="popover-safe-area" />` linking to the dropdown section. RU: «безопасная зона», API names in backticks; same blocks in both languages.
- Modify: `apps/docs/src/app/structure.ts` — `isUpdated: expiresAt('2026-12-23')` on Dropdown and Popover (move the date if one is live).
- Modify: API goldens via the commands below.

- [ ] **Step 1:** `yarn run build:docs-examples-module && yarn run check-examples-l10n && yarn run build:docs-examples` → succeed.
- [ ] **Step 2:** `yarn run build:components && yarn run approve-api "components/core" && yarn run approve-api "components/popover" && yarn run approve-api "components/dropdown" && yarn run check-api && yarn run check-public-api-any` → `check-*` pass; review the golden diffs show only the members listed in Tasks 1–4.
- [ ] **Step 3:** `yarn run docs:api-gen && yarn run approve-api-docs && yarn run check-api-docs && yarn run check-docs-pages && yarn run cspell` → pass. Regenerate committed metadata if `generated-files.md` asks for it (llms, seo descriptions).
- [ ] **Step 4:** `yarn run unit:all && yarn run eslint:fix && yarn run stylelint:fix && yarn run prettier:fix` → tests pass, no lint warnings left.
- [ ] **Step 5: Manual check** with `yarn run dev:dropdown` and `yarn run dev:popover`: crossing neighbouring navbar items and icon buttons toward an open pop-up keeps it open; leaving the triangle switches at once; touch emulation in DevTools does not hover-open. Report what was seen to the user.
- [ ] **Step 6: Commit:** `docs(dropdown,popover): document kbqSafeArea (#DS-5560)`
