# Safe Area for any pop-up trigger (DS-5560)

Canonical terms — Safe Area, Safe Triangle, Protected Pop-up, Safe Area Trigger, Active Safe Area — are defined in the
shared glossary `tracker/domain/context/angular-components/CONTEXT.md` (section "Safe Area"). Use them, and their
`_Avoid_` lists, in names, JSDoc and docs.

## Intent

Today the Safe Area exists only between nested dropdown items (`KbqDropdown.activateSafeArea()`, `safeArea` input).
Anywhere else, a pointer moving from a hover-opened pop-up's trigger to that pop-up crosses neighbouring triggers — a
navbar row, a row of icon buttons with popovers — and they open their own pop-ups while the intended one closes.
DS-5560 makes the Safe Area available to any trigger of a pop-up through a public directive placed on that trigger.

## Goals

- A public directive `KbqSafeArea` (selector `[kbqSafeArea]`) in `@koobiq/components/core`. Placed on a Safe Area
  Trigger, it:
    - opens the Protected Pop-up when the pointer enters the trigger;
    - when the pointer leaves the trigger, keeps the Protected Pop-up open while the pointer stays inside the Safe
      Triangle, and ends the Safe Area once the pointer reaches the Protected Pop-up;
    - closes the Protected Pop-up when the pointer leaves the Safe Triangle without reaching it, or later leaves the
      Protected Pop-up (see "Closing" below);
    - honours the Active Safe Area: while another trigger's Safe Area is active, it defers opening.
- Works out of the box on `kbqPopover` triggers, top-level `kbqDropdownTriggerFor` triggers, and `kbq-navbar-item`
  carrying either of them.
- A public contract so that a consumer's own pop-up trigger can become a Safe Area Trigger.
- The Safe Triangle supports a Protected Pop-up on any side of the trigger (above, below, left, right).
- The existing geometry in `core/overlay/safe-area.ts` becomes documented public API (drop `@docs-private`).

## Non-goals

- Moving the nested dropdown's Safe Area onto the new shared code. It stays as it is (`safeArea` input,
  `KbqDropdown.activateSafeArea()`); aligning it is a follow-up after a manual check of this feature.
- Tooltips: not a target, not documented, no examples. The directive may technically work on one; nothing promises it.
- React components: they have no hover-opened menus and no Safe Area; no change there.
- Select, tree-select, autocomplete and other pop-ups.

## Anti-goals

- Any change in behaviour of a popover, dropdown or navbar item **without** `kbqSafeArea`.
- Any regression of the nested dropdown Safe Area.
- Two Protected Pop-ups of Safe Area Triggers on screen at once as a result of crossing triggers.

## Constraints

- SSR: no browser globals (`KBQ_WINDOW`, `DOCUMENT`); no listeners or measurement on the server.
- Pointer tracking (`mousemove`) runs outside the Angular zone and re-enters it only to change state, as
  `KbqDropdown.activateSafeArea()` does; works without zone.js.
- Keyboard, focus and touch behaviour of the hosting trigger stays as it is; the directive reacts to mouse pointers only.
- Public API rules of the repo apply: `Kbq`/`kbq`/`KBQ_` prefixes, `check-api`, `check-public-api-any` (no `any`/
  `unknown` in new public declarations), JSDoc rules, `KbqSafeArea` standalone.

## Approaches

- **A. The directive takes over hover (chosen).** Each trigger announces itself to the directive on the same element
  through an element-level provider, like the existing `kbqSiblingPopupProvider`. The directive owns
  `mouseenter`/`mouseleave`, the Safe Triangle and the Active Safe Area; a trigger that finds `KbqSafeArea` on its
  element skips its own hover handling. The dropdown gets hover-open for free; a future trigger needs one provider.
- **B. A guard only.** Triggers keep their hover logic and ask the directive whether they may open or close. Smaller
  change to the popover, but the dropdown still needs its own new hover-open code, so hover logic lives in two places.
- **C. DOM-only directive.** Intercepts `mouseleave` in the capture phase with no contract; would work on third-party
  triggers, but depends on listener order and is fragile.

Picked A: the behaviour lives in one place, and "any trigger" means any trigger that provides the contract.

## Design

### Public API (all in `@koobiq/components/core`)

- `KbqSafeAreaTrigger` — the contract a Safe Area Trigger implements:
    - whether its Protected Pop-up is open (synchronous, like `KbqSiblingPopup.isAttached`);
    - the Protected Pop-up's element, or `null` while closed;
    - `open()` and `close()`;
    - whether a pointer target lies inside the Protected Pop-up **or a pop-up opened from it** (a nested dropdown
      panel is a separate overlay, and the pointer inside it must count as inside).
- `KBQ_SAFE_AREA_TRIGGER` — element-level injection token, and `kbqSafeAreaTriggerProvider(type)` building the
  provider, following the `KBQ_SIBLING_POPUP` / `kbqSiblingPopupProvider` pattern.
- `KbqSafeArea` — the directive. Injects `KBQ_SAFE_AREA_TRIGGER` with `{ self: true }`; without one it does nothing
  (dev-mode warning is the builder's call).
- `KbqActiveSafeArea` — root service holding the single Active Safe Area (owner, activate, end, "is someone else's
  active"). `@docs-private`: consumers use the directive.
- Geometry (`KbqPoint`, `KbqTriangle`, `isPointInRect`, `isPointInTriangle`, `getSafeTriangleVertices`) — documented,
  no longer `@docs-private`.

Exact member names inside the contract are the builder's call, within the glossary.

### Safe Triangle on any side

`getSafeTriangleVertices(origin, rect)` today always uses the left or right edge of the rect. It must pick the edge of
the Protected Pop-up facing the origin: the vertical edges when the pop-up is to the side, the horizontal edges (top or
bottom corners) when it is above or below. Results for a side pop-up (the nested dropdown case) must stay identical;
the existing `safe-area.spec.ts` cases keep passing unchanged.

### Opening

- `mouseenter` on the trigger opens the Protected Pop-up via the contract, for every host — including a popover whose
  `kbqTrigger` is `click` and a top-level dropdown. **Rule: `kbqSafeArea` means "opens on hover, and the way to the
  pop-up is protected".**
- While another trigger's Safe Area is active, opening is deferred: it happens when that Safe Area ends (pointer left
  its triangle → its pop-up closes first), or after a grace period of 50 ms while the pointer rests on this trigger
  inside the other triangle — the same rule and value as `NESTED_HOVER_SWITCH_DELAY`. The old pop-up always closes
  before the new one opens.
- Coming back to the trigger that owns the Active Safe Area ends the Safe Area and keeps its pop-up open.
- **A hover-open never moves focus** (my call): no focus capture or first-item focus on open, and on close focus returns to
  the trigger only if it is inside the Protected Pop-up at that moment (so it never drops to the page body and is never
  pulled from elsewhere), for a pop-up the directive opened. Arrow Down on the trigger of a hover-opened dropdown moves
  focus to its first item. Today a hover through the directive would trap focus in a
  `click` popover (`capturesFocusOnOpen`) and focus the first dropdown item, pulling focus out of whatever the user is
  typing in. The contract's `open()` therefore tells the host the pop-up was opened by the pointer, and each host turns
  that into "no focus capture, no focus restore". This follows the popover's existing rule that hover-opened popovers
  do not steal focus.

### Closing

- Pointer leaves the trigger → Safe Area starts from the exit point. Pointer reaches the Protected Pop-up → Safe Area
  ends, pop-up stays. Pointer leaves the Safe Triangle first → pop-up closes.
- Pointer leaves the Protected Pop-up (and every pop-up opened from it) → pop-up closes after a leave delay, so
  returning to the trigger across the gap does not close it. Default: the popover's hover default, 500 ms
  (`defaultHoverLeaveDelay`); re-entering the trigger or the pop-up cancels it.
- A click on the trigger of an already hover-opened pop-up keeps it open (it must not toggle it shut). With the
  directive, a mouse user closes the pop-up by moving away or with Escape, not by clicking the trigger again (my call).
- **The directive manages only pop-ups it opened by hover** (my call). A pop-up opened by keyboard, by program
  (`kbqPopoverVisible`, `open()`) or by a click before any hover is left to its host: the directive neither closes it
  when the pointer leaves, nor makes it an Active Safe Area owner, nor closes it under the one-at-a-time rule. It
  stays one state flag on the directive.
- Escape, outside click, scroll strategy and other closing paths of the host keep working as today.

### Nesting

- A Safe Area Trigger may sit inside another's Protected Pop-up (a popover inside a popover, a popover trigger inside
  a hover-opened navbar dropdown). My call: an ancestor is never deferred to or closed by its descendant. The service
  recognises an ancestor with the contract's "inside the Protected Pop-up" check against the new trigger's element,
  so a single Active Safe Area slot is enough and no stack or DI parent link is needed. The one-at-a-time rule applies
  only between pop-ups that are not ancestors of each other.

### One element, several triggers

- `KBQ_SAFE_AREA_TRIGGER` is multi-provided, like `KBQ_SIBLING_POPUP`, because one element can carry a popover and a
  dropdown (the filter-bar button). My call: `kbqSafeArea` supports exactly one Safe Area Trigger per element and
  throws a dev-mode error when it finds several; a host steps out of hover handling only when it is the one the
  directive drives. Supporting a choice between several triggers is a later, additive change.

### Host integration

- **Popover (`KbqPopUpTrigger`)**: provides `KBQ_SAFE_AREA_TRIGGER`. With `KbqSafeArea` on the element it binds no
  hover listeners and arms no hover watchdog (`hideWithTimeout` path); click, focus and keydown triggers stay. Its
  pop-up's own `mouseleave` hide must not fight the directive's leave delay.
- **Dropdown (`KbqDropdownTrigger`)**: provides `KBQ_SAFE_AREA_TRIGGER` on top-level triggers; nested triggers ignore
  the directive (their Safe Area stays the panel's). The "inside the pop-up" check covers open nested submenus.
- **Navbar item**: nothing to add if it carries a popover or dropdown trigger; the consumer puts `kbqSafeArea` on the
  `kbq-navbar-item`. Its tooltip host directive is already muted by `KBQ_SIBLING_POPUP` while the pop-up is open.
- Shared directives must not special-case hosts (no `:not(kbq-navbar-item)` in selectors).

### Docs, examples, tests

- Docs (en + ru): a Safe Area section on the popover and dropdown pages and a navbar example; the RU text uses a real
  Russian term, API names in backticks.
- Examples: a horizontal navbar whose items open dropdowns on hover with `kbqSafeArea`; a row of icon buttons with
  popovers. Both shown with the dev app; e2e scenarios as the builder sees fit.
- Unit specs: geometry on all four sides; directive open/close/defer/grace/return-to-owner; leave delay; click keeps
  open; popover and dropdown step aside only when the directive is present; no change without it.
- Gates: `check-api` golden updates for the new exports, `check-public-api-any`, docs pages and l10n checks.

## Left to the builder

- Member names of the contract and the service, within the glossary terms.
- Whether the directive exposes inputs (e.g. leave delay) or reads them from the host; default is the 500 ms above.
- Whether to warn in dev mode when `kbqSafeArea` has no `KBQ_SAFE_AREA_TRIGGER` on its element.
- E2E coverage shape and which docs page hosts the navbar example.
