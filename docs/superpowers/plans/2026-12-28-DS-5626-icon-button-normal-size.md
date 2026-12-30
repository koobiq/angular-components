# DS-5626 — Icon Button Normal Size Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `KbqIconButton` use the same 16px icon in `normal` and `compact`, with the hit area defined only by padding: `normal` 24×24 (4px padding), `compact` 16×16 (0 padding).

**Architecture:** Pure CSS-token and docs change plus a Playwright geometry test. `KbqIconButton` stays a container that does not resize the icon; the icon name suffix (`_16`) selects the glyph size, like `KbqButton` / `kbq-button-icon`. `box-sizing: border-box` keeps the 4px padding inside fixed-size wrappers.

**Tech Stack:** Angular 21 (standalone, `OnPush`, signals), SCSS custom properties, Vitest, Playwright, MDX docs and docs examples.

**Spec:** `docs/superpowers/specs/2026-12-28-DS-5626-icon-button-normal-size-design.md`

## Global Constraints

- Worktree: `C:\proj\koobiq\.claude\worktrees\DS-5626`, branch `fix/DS-5626`; it has no `node_modules` until `HUSKY=0 yarn install` is run in it.
- Do not resize icons in the component: no `font-size`/`svg` width override; `_24` icons and `[iconSize]` keep working.
- Padding values: normal `var(--kbq-size-xxs)` (4px); compact token names stay `--kbq-icon-button-size-small-*` = `0`.
- Docs pages exist in both languages and must keep the same block structure; `check-docs-pages` validates parity.
- Specs and examples: no `Kbq`/`kbq-` prefix on local test helpers; e2e scenarios are standalone `E2e...` classes, routed automatically by export name.
- Commit or push only if the user explicitly asks; otherwise leave changes in the working tree.
- E2E screenshots are compared with `threshold: 0`; regenerate baselines only through Docker (`tools/e2e/run.js`).

## Review Focus

1. `normal` with an explicit `_24` icon must still render a 24px icon (32×32 box), not be silently shrunk to 16px. _(Pinned in Task 1: `e2eIconButtonWideIcon`.)_
2. `normal` must be a 24×24 box with 4px padding for both `<button>` and `<i>` hosts. _(Pinned in Task 1.)_
3. `compact` must be a 16×16 box with 0 padding for both hosts. _(Pinned in Task 1.)_
4. Fixed-size wrappers (`kbq-cleaner`, `kbq-password-toggle > .kbq-icon`, `.kbq-search-expandable__search .kbq-icon-button.kbq-suffix`) must not grow past their 24/26px boxes or overflow. _(Checked via Docker baselines in Task 3.)_
5. Number-input stepper arrows must stay 16×16 each so both fit a 32px field. _(Checked via Docker baselines in Task 3.)_

---

## File Structure

- **Modify component:**
    - `packages/components/icon/icon-button-tokens.scss` — swap normal/compact padding values.
    - `packages/components/icon/icon-button.scss` — `box-sizing: border-box`.
    - `packages/components/icon/icon-button.component.ts` — `KbqIconButtonSize` JSDoc only.
    - `packages/components/form-field/stepper.ts` — both arrows `size="compact"`.
- **Test component:**
    - `packages/components/icon/e2e.ts` — new `E2eIconButtonSize` scenario.
    - `packages/components/icon/e2e.playwright-spec.ts` — geometry and no-resize assertions.
- **Modify docs/examples/dev:**
    - `packages/docs-examples/components/icon/icon-button-size/icon-button-size-example.ts`
    - `packages/docs-examples/components/icon/icon-button-custom-size/icon-button-custom-size-example.ts`
    - `packages/docs-examples/components/icon/icon-button-style/icon-button-style-example.ts`
    - `packages/components/icon/icon-button.en.mdx`, `packages/components/icon/icon-button.ru.mdx`
    - `packages/components-dev/icon/template.html`
    - `apps/docs/src/app/structure.ts`
- **E2E baselines:** `packages/components/{icon,tags,datepicker,datetime,time-range,form-field,input,file-upload,search-expandable,filter-bar,inline-edit,dropdown}/__screenshots__/*` as changed by the run.

---

### Task 1: Component geometry and Playwright regression test

**Files:**

- Modify: `packages/components/icon/icon-button-tokens.scss:4-7`
- Modify: `packages/components/icon/icon-button.scss:3-12`
- Modify: `packages/components/icon/icon-button.component.ts:19-24`
- Modify: `packages/components/form-field/stepper.ts:87,97`
- Modify: `packages/components/icon/e2e.ts` (add `E2eIconButtonSize` near `E2eIconButtonNativeActivation`)
- Modify: `packages/components/icon/e2e.playwright-spec.ts`

**Interfaces:**

- Consumes: `KbqIconButton` inputs `size: 'normal' | 'compact'` and `kbq-icon-button` icon name.
- Produces: DOM contract — `.kbq-icon-button` (normal) is 24×24 with 4px padding; `.kbq-icon-button.kbq-icon-button_compact` is 16×16 with 0 padding; both `box-sizing: border-box`; icon size stays whatever the icon name/`iconSize` resolves to.

- [ ] **Step 1: Add the failing scenario and Playwright test**

Add to `packages/components/icon/e2e.ts`:

```ts
/** Icon size stays from the icon name; size only changes the padding/hit area. */
@Component({
    selector: 'e2e-icon-button-size',
    imports: [KbqIconButton],
    template: `
        <button
            type="button"
            kbq-icon-button="kbq-chevron-down-s_16"
            data-testid="e2eIconButtonNormalButton"
            aria-label="Normal button"
        ></button>
        <i kbq-icon-button="kbq-chevron-down-s_16" data-testid="e2eIconButtonNormalIcon" aria-label="Normal icon"></i>
        <button
            type="button"
            kbq-icon-button="kbq-chevron-down-s_16"
            size="compact"
            data-testid="e2eIconButtonCompactButton"
            aria-label="Compact button"
        ></button>
        <i
            kbq-icon-button="kbq-chevron-down-s_16"
            size="compact"
            data-testid="e2eIconButtonCompactIcon"
            aria-label="Compact icon"
        ></i>
        <i kbq-icon-button="kbq-magnifying-glass_24" data-testid="e2eIconButtonWideIcon" aria-label="Wide icon"></i>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-gap-s',
        'data-testid': 'e2eIconButtonSize'
    }
})
export class E2eIconButtonSize {}
```

Add to `packages/components/icon/e2e.playwright-spec.ts`:

```ts
test.describe('E2eIconButtonSize', () => {
    test('normal is 24×24 with 4px padding, compact is 16×16 with no padding', async ({ page }) => {
        await page.goto('/E2eIconButtonSize');

        const cases = [
            ['e2eIconButtonNormalButton', '4px', 24],
            ['e2eIconButtonNormalIcon', '4px', 24],
            ['e2eIconButtonCompactButton', '0px', 16],
            ['e2eIconButtonCompactIcon', '0px', 16]
        ] as const;

        for (const [testId, padding, size] of cases) {
            const host = page.getByTestId(testId);

            await expect(host).toHaveCSS('padding-top', padding);
            await expect(host).toHaveCSS('padding-right', padding);
            await expect(host).toHaveCSS('padding-bottom', padding);
            await expect(host).toHaveCSS('padding-left', padding);
            await expect(host).toHaveCSS('box-sizing', 'border-box');

            const box = await host.boundingBox();

            expect(box).not.toBeNull();
            expect(box?.width).toBe(size);
            expect(box?.height).toBe(size);
        }

        const wideIcon = page.getByTestId('e2eIconButtonWideIcon');

        await expect(wideIcon).toHaveCSS('font-size', '24px');
        await expect(wideIcon).toHaveCSS('padding-top', '4px');
    });
});
```

- [ ] **Step 2: Run the new test and watch it fail**

Run: `npx playwright test packages/components/icon/e2e.playwright-spec.ts -g "normal is 24×24"` (after `HUSKY=0 yarn install`; the config starts `tools/e2e/serve.mjs`, which builds dev-e2e; if port 4200 already serves another checkout, stop it or set `BASE_URL`/`WEB_SERVER_COMMAND` for a free port).
Expected: FAIL — normal buttons report `0px` padding and 16×16 box; compact report `4px` and 24×24.

- [ ] **Step 3: Implement the geometry**

In `packages/components/icon/icon-button-tokens.scss`:

```scss
--kbq-icon-button-size-normal-horizontal-padding: var(--kbq-size-xxs);
--kbq-icon-button-size-normal-vertical-padding: var(--kbq-size-xxs);
--kbq-icon-button-size-small-horizontal-padding: 0;
--kbq-icon-button-size-small-vertical-padding: 0;
```

In `packages/components/icon/icon-button.scss`, add `box-sizing: border-box;` to the `.kbq-icon-button` block (before `padding`).

In `packages/components/icon/icon-button.component.ts`, replace the `KbqIconButtonSize` JSDoc with:

```ts
/**
 * Size options for `KbqIconButton`. Both use a 16px icon; the size only changes the padding.
 * - `compact`: no padding, 16×16px hit area.
 * - `normal`: 4px padding, 24×24px hit area.
 */
```

In `packages/components/form-field/stepper.ts`, add `size="compact"` to both the `.kbq-stepper-step-up` and `.kbq-stepper-step-down` `<i>` elements (next to `kbq-icon-button="kbq-chevron-up-s_16"` / `kbq-chevron-down-s_16`).

- [ ] **Step 4: Re-run the new test and existing checks**

Run: `npx playwright test packages/components/icon/e2e.playwright-spec.ts -g "normal is 24×24"`
Expected: PASS.

Run: `npx vitest run packages/components/icon/icon-button.component.spec.ts && npx tsc --noEmit -p packages/e2e/tsconfig.app.json && yarn run check-e2e-types`
Expected: PASS (unit specs unchanged, e2e scenarios and spec type-check).

### Task 2: Documentation, examples and dev template

**Files:**

- Modify: `packages/docs-examples/components/icon/icon-button-size/icon-button-size-example.ts:19`
- Modify: `packages/docs-examples/components/icon/icon-button-custom-size/icon-button-custom-size-example.ts:19,33,46-54`
- Modify: `packages/docs-examples/components/icon/icon-button-style/icon-button-style-example.ts:21-27`
- Modify: `packages/components/icon/icon-button.en.mdx:5-9`
- Modify: `packages/components/icon/icon-button.ru.mdx:5-9`
- Modify: `packages/components-dev/icon/template.html:353`
- Modify: `apps/docs/src/app/structure.ts:660-668`

**Interfaces:**

- Consumes: new padding contract from Task 1.
- Produces: examples and docs that pass `_16` in both sizes, show non-default custom paddings, and describe the padding-based sizing.

- [ ] **Step 1: Update docs examples**

- `icon-button-size-example.ts`: Normal button — `kbq-icon-button="kbq-magnifying-glass_24"` → `kbq-magnifying-glass_16`.
- `icon-button-custom-size-example.ts`: both Normal and Compact — `_24` → `_16`; `.custom-icon-button_normal` sets `--kbq-icon-button-size-normal-{vertical,horizontal}-padding: var(--kbq-size-s)`; `.custom-icon-button_compact` sets `--kbq-icon-button-size-small-{vertical,horizontal}-padding: var(--kbq-size-xxs)`.
- `icon-button-style-example.ts`: remove the `size="compact"` attribute from the button; keep the rest of the template and styles unchanged (the gallery now shows the default `normal`).

- [ ] **Step 2: Update both MDX pages**

Replace the Size section paragraph in `icon-button.en.mdx`:

```mdx
### Size

Icon buttons always use a 16px icon. The size changes only the padding: `normal` adds 4px on each side (a 24×24px hit area), while `compact` has no padding (16×16px).
```

Replace the Size section paragraph in `icon-button.ru.mdx`:

```mdx
### Размер

Иконки-кнопки всегда используют иконку 16px. Размер меняет только отступы: `normal` добавляет по 4px с каждой стороны (зона нажатия 24×24), а `compact` — без отступов (16×16).
```

Keep the same heading level and the `<Example id="icon-button-size" />` line directly after the paragraph in both files.

- [ ] **Step 3: Update the dev template and docs structure badge**

- `packages/components-dev/icon/template.html`: `kbq-icon-button="kbq-key_24"` → `kbq-icon-button="kbq-key_16"`.
- `apps/docs/src/app/structure.ts`: on the `DocsStructureItemId.IconButton` item, after `hasExamples: false`, add `isUpdated: expiresAt('2027-01-11')` as the last property on its own line without a trailing comma.

- [ ] **Step 4: Verify docs and examples**

Run: `yarn run check-docs-pages`
Expected: PASS (EN/RU block parity).

Run: `rg -n "kbq-icon-button=\"kbq-[a-z0-9-]+_24\"" packages/docs-examples packages/components-dev`
Expected: no output.

### Task 3: E2E baselines and final gates

**Files:**

- Modify (generated by Docker): affected `__screenshots__/*.png` under `packages/components/*`.
- Modify only if a baseline review exposes a clipped/overflowing dense context: the corresponding internal component or example (e.g. add `size="compact"` to an icon button that must keep a 16×16 box).

**Interfaces:**

- Consumes: Tasks 1–2.
- Produces: updated Linux baselines that match the new hit-area geometry, green gates.

- [ ] **Step 1: Update affected baselines in Docker**

Run in the worktree:

```bash
node tools/e2e/run.js yarn playwright test packages/components/icon packages/components/tags packages/components/datepicker packages/components/datetime packages/components/time-range packages/components/form-field packages/components/input packages/components/file-upload packages/components/search-expandable packages/components/filter-bar packages/components/inline-edit packages/components/dropdown --update-snapshots
```

Expected: the command passes and `git status` lists changed PNGs only under `__screenshots__` and the files from Tasks 1–2.

- [ ] **Step 2: Review every changed baseline**

Use `git diff --stat -- packages/components/*/__screenshots__` and inspect the changed images (or pixel diff). Expected: icons look identical; only hit-area/spacing changes are visible (normal 16→24 box, compact 24→16 box). If a dense layout overflows or clips (for example stepper, tags, search close, filter-bar indicator), fix that consumer with explicit `size="compact"` or zero padding tokens, then re-run the affected spec in Docker with `--update-snapshots`. Do not update baselines for unrelated diffs.

- [ ] **Step 3: Run final checks**

Run:

```bash
npx vitest run packages/components/icon/icon-button.component.spec.ts
npx tsc --noEmit -p packages/e2e/tsconfig.app.json
yarn run check-e2e-types
yarn run check-docs-pages
yarn run eslint:fix && yarn run stylelint:fix && yarn run prettier:fix
```

Expected: all pass; review any fixes made by the formatters.

cspell scans 0 files inside `.claude/worktrees` (its config honors `.gitignore`), so run `yarn run cspell --no-progress` only from a checkout outside `.claude/worktrees` (e.g. after the branch is checked out in the root) or rely on CI; a mention in `icon-button.{en,ru}.mdx` uses only existing words.
