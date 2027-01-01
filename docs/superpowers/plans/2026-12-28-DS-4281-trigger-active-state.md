# Active state of Dropdown/Popover triggers — Implementation Plan (Angular)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Angular dropdown/popover trigger stays visually active (`kbq-active`) while the overlay is open, including `kbq-icon-button` dropdown triggers, with duplicate manual bindings removed and Tooltip untouched.

**Architecture:** `KbqPopoverTrigger` (and its inheriting `KbqPopoverConfirmTrigger`), `KbqAppSwitcherTrigger`, `KbqNotificationCenterTrigger` and `KbqButtonDropdownTrigger` already bind `kbq-active` from open state. Only `kbq-icon-button` dropdown triggers lack it: a new `KbqDropdownIconButtonTrigger` directive in the dropdown package binds the class from `KbqDropdownTrigger.opened`. Two redundant template bindings are removed.

**Tech Stack:** Angular 21, Vitest (`@analogjs/vitest-angular`), SCSS themes, Playwright e2e in Docker, API Extractor (`check-api` / `approve-api`).

**Spec:** [docs/superpowers/specs/2026-12-28-DS-4281-trigger-active-state-design.md](../specs/2026-12-28-DS-4281-trigger-active-state-design.md)

## Global Constraints

- Branch `fix/DS-4281`, worktree `C:/proj/wt/DS-4281`; commit subjects end with `(#DS-4281)`; no AI attribution anywhere; push/PR only after explicit user request.
- Do not touch `KbqTooltipTrigger` or `KbqPopUpTrigger` host bindings.
- Do not add or change any `aria-*` bindings (main already has `aria-expanded` on dropdown/popover triggers).
- Do not extend `KbqButtonDropdownTrigger` to `[kbq-icon-button]` (needs `KbqButtonModule`) and do not add an icon → dropdown dependency.
- Worktree setup before tests: `HUSKY=0 yarn install` in `C:/proj/wt/DS-4281` (Node from `.nvmrc`, `yarn`).
- Unit tests run with Vitest: `npx vitest run --project angular <paths>`.
- Formatting: Prettier 120 columns, 4-space indent, single quotes. `yarn run eslint`, `yarn run stylelint`, `yarn run prettier`.
- Playwright screenshots are Linux-only through Docker: `node tools/e2e/run.js yarn playwright test <paths>`; never update baselines natively.

## Review Focus

1. **`kbq-icon-button` dropdown trigger gets the active icon color while open and loses it on close** — pinned by the new dropdown spec in Task 1.
2. **`KbqPopoverConfirmTrigger` inherits `kbq-active` from `KbqPopoverTrigger`** — Angular composes host bindings across inherited directives; pinned by the confirm spec in Task 2 (fails if inheritance is lost, e.g. through a refactor).
3. **Removing `[class.kbq-pressed]` in `app-switcher.html` does not drop the pressed class** — `KbqDropdownTrigger` binds it itself; pinned by existing app-switcher specs and dropdown spec in Task 2.
4. **Removing the manual `kbq-active` in `filter-bar/pipes/pipe-text.html` does not drop active state** — `KbqPopoverTrigger` binds it itself; pinned by filter-bar pipe specs in Task 2.

---

### Task 1: `KbqDropdownIconButtonTrigger` directive

**Files:**

- Create: `packages/components/dropdown/dropdown-icon-button-trigger.directive.ts`
- Modify: `packages/components/dropdown/dropdown.module.ts` (imports + exports)
- Modify: `packages/components/dropdown/public-api.ts`
- Modify (generated): `tools/public_api_guard/components/dropdown.api.md`
- Test: `packages/components/dropdown/dropdown.spec.ts`

**Interfaces:**

- Produces: `KbqDropdownIconButtonTrigger` — directive, selector `[kbq-icon-button][kbqDropdownTriggerFor]`, host binding `'[class.kbq-active]': 'dropdownTrigger.opened'`, `protected readonly dropdownTrigger = inject(KbqDropdownTrigger)`. Exported from `@koobiq/components/dropdown` and declared/exported by `KbqDropdownModule`; `KbqButtonDropdownTrigger` extends it.

- [ ] **Step 1: Write the failing test**

In `dropdown.spec.ts`, inside `describe('KbqDropdown')`, add:

```ts
it('should set kbq-active on an icon-button trigger while the dropdown is open', async () => {
    vi.useFakeTimers();

    const fixture = createComponent(IconButtonDropdown);
    fixture.detectChanges();

    const trigger = fixture.componentInstance.trigger();
    const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

    expect(triggerEl.classList).not.toContain('kbq-active');

    trigger.open();
    fixture.detectChanges();
    expect(triggerEl.classList).toContain('kbq-active');

    trigger.close();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(500);
    fixture.detectChanges();
    expect(triggerEl.classList).not.toContain('kbq-active');
});
```

Add the host component next to `HostClassDropdown`:

```ts
@Component({
    imports: [KbqDropdownModule, KbqIconModule],
    template: `
        <i kbq-icon-button="kbq-gear_16" #triggerEl aria-label="Open menu" [kbqDropdownTriggerFor]="dropdown"></i>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class IconButtonDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
}
```

(`KbqIconModule` is already imported in the spec; add `KbqIconModule` to the host `imports`.)

- [ ] **Step 2: Run the test, verify it fails**

Run: `npx vitest run --project angular packages/components/dropdown/dropdown.spec.ts -t "icon-button trigger"`
Expected: FAIL — `kbq-active` not present after `trigger.open()`.

- [ ] **Step 3: Implement the directive and export it**

Create `dropdown-icon-button-trigger.directive.ts`:

```ts
import { Directive, inject } from '@angular/core';
import { KbqDropdownTrigger } from './dropdown-trigger.directive';

/**
 * Enhances `kbq-icon-button` elements acting as dropdown triggers,
 * visually indicating the active state with the `kbq-active` class.
 *
 * The directive relies on a separate `KbqDropdownTrigger` directive to get dropdown's state.
 */
@Directive({
    selector: `[kbq-icon-button][kbqDropdownTriggerFor]`,
    host: {
        '[class.kbq-active]': 'dropdownTrigger.opened'
    }
})
export class KbqDropdownIconButtonTrigger {
    protected readonly dropdownTrigger = inject(KbqDropdownTrigger);
}
```

Add it to `dropdown.module.ts` imports and exports, and `export * from './dropdown-icon-button-trigger.directive';` to `dropdown/public-api.ts`.

- [ ] **Step 4: Run the test, verify it passes**

Run: `npx vitest run --project angular packages/components/dropdown/dropdown.spec.ts -t "icon-button trigger"`
Expected: PASS.

- [ ] **Step 5: Approve API and verify the golden**

Run: `yarn run approve-api && yarn run check-api`
Expected: `dropdown.api.md` gains `KbqDropdownIconButtonTrigger` (with `protected readonly dropdownTrigger`); `button.api.md` shows `KbqButtonDropdownTrigger extends KbqDropdownIconButtonTrigger` keeping its public `dropdownTrigger`; `check-api` passes.

- [ ] **Step 6: Commit**

```bash
git add packages/components/dropdown/dropdown-icon-button-trigger.directive.ts packages/components/dropdown/dropdown.module.ts packages/components/dropdown/public-api.ts packages/components/dropdown/dropdown.spec.ts tools/public_api_guard/components/dropdown.api.md
git commit -m "feat(dropdown): highlight icon-button trigger while open (#DS-4281)"
```

---

### Task 2: Pin inherited `kbq-active` on Popover Confirm and remove duplicate bindings

**Files:**

- Test: `packages/components/popover/popover.spec.ts`
- Modify: `packages/components/app-switcher/app-switcher.html`
- Modify: `packages/components/filter-bar/pipes/pipe-text.html`

**Interfaces:**

- Consumes: `KbqPopoverTrigger` host binding `'[class.kbq-active]': 'hasClickTrigger && isOpen'` (inherited by `KbqPopoverConfirmTrigger`); `KbqDropdownTrigger` host binding `'[class.kbq-pressed]': 'opened'`; `KbqPopoverTrigger` host binding for click-triggered popovers.

- [ ] **Step 1: Add the inheritance regression test**

In `popover.spec.ts`, inside the `describe` block for `PopoverConfirmTestComponent`, add:

```ts
it('should set kbq-active on the confirm trigger while the panel is open', async () => {
    vi.useFakeTimers();

    const fixture = createComponent(PopoverConfirmTestComponent);
    const { componentInstance, debugElement } = fixture;

    readOverlayContainer();

    const trigger = componentInstance.test11().nativeElement;

    expect(trigger.classList).not.toContain('kbq-active');

    dispatchMouseEvent(trigger, 'click');
    await runDueTimers();
    fixture.detectChanges();
    expect(trigger.classList).toContain('kbq-active');

    dispatchMouseEvent(debugElement.query(By.css('.kbq-popover-confirm button')).nativeElement, 'click');
    await settleClose(fixture);
    expect(trigger.classList).not.toContain('kbq-active');
});
```

- [ ] **Step 2: Run the test**

Run: `npx vitest run --project angular packages/components/popover/popover.spec.ts -t "confirm trigger"`
Expected: PASS — `KbqPopoverConfirmTrigger` inherits the `kbq-active` host binding from `KbqPopoverTrigger`. If it fails, add `'[class.kbq-active]': 'hasClickTrigger && isOpen'` to the `KbqPopoverConfirmTrigger` host metadata and re-run to PASS.

- [ ] **Step 3: Remove duplicate bindings**

- `app-switcher.html`: delete `[class.kbq-pressed]="dropdownWithGroupedAppsTrigger.opened"` from the nested dropdown trigger — `KbqDropdownTrigger` already binds `kbq-pressed` from `opened`.
- `filter-bar/pipes/pipe-text.html`: delete `[class]="{ 'kbq-active': popover().isOpen }"` — `KbqPopoverTrigger` already binds `kbq-active` for the default click trigger. Keep `readonly popover = viewChild.required(KbqPopoverTrigger)` in `pipe-text.ts` (used by `show()/hide()`).

- [ ] **Step 4: Run affected specs**

Run: `npx vitest run --project angular packages/components/app-switcher packages/components/filter-bar packages/components/dropdown/dropdown.spec.ts packages/components/popover/popover.spec.ts`
Expected: all PASS. If an app-switcher spec fails on a missing `kbq-pressed`, the removed binding was not redundant — restore it and report.

- [ ] **Step 5: Commit**

```bash
git add packages/components/app-switcher/app-switcher.html packages/components/filter-bar/pipes/pipe-text.html packages/components/popover/popover.spec.ts
git commit -m "refactor: rely on trigger host bindings for active state (#DS-4281)"
```

---

### Task 3: Verification gates and Docker e2e

**Files:** none modified in the final state (unless a baseline legitimately changes).

- [ ] **Step 1: Run unit tests for every touched package**

Run: `npx vitest run --project angular packages/components/button packages/components/dropdown packages/components/popover packages/components/app-switcher packages/components/filter-bar packages/components/icon`
Expected: all PASS.

- [ ] **Step 2: Run lint, format, spelling, API checks**

Run: `yarn run eslint && yarn run stylelint && yarn run prettier && yarn run check-api && yarn run cspell --no-progress`
Expected: all exit 0. Auto-fix formatter issues with `yarn run eslint:fix`, `yarn run stylelint:fix`, `yarn run prettier:fix` and re-run.

- [ ] **Step 3: Run targeted e2e in Docker**

Run:
`node tools/e2e/run.js yarn playwright test packages/components/button/e2e.playwright-spec.ts packages/components/dropdown/e2e.playwright-spec.ts packages/components/popover/e2e.playwright-spec.ts packages/components/app-switcher/e2e.playwright-spec.ts packages/components/filter-bar/e2e.playwright-spec.ts packages/components/icon/e2e.playwright-spec.ts packages/components/inline-edit/e2e.playwright-spec.ts`
Expected: all PASS with no changed baselines: inline-edit e2e stories use `kbq-icon-button` dropdown triggers, but `KbqInlineEditMenu` already binds `kbq-active` from the same `dropdownTrigger.opened`, so no baseline change is expected; the new dropdown scenario pins the directive's own active state (its triggers use `color="theme"` so the icon-button theme mixin's `&.kbq-active` matches). If a screenshot legitimately changed, update with `node tools/e2e/run.js yarn playwright test <paths> --update-snapshots` (flag last), inspect the binary diff, and commit the updated baseline with the message `fix(dropdown): update e2e snapshots for active trigger (#DS-4281)`.

- [ ] **Step 4: Report**

Report test counts, API golden change, and any baseline changes. Do not push or open a PR without an explicit request.
