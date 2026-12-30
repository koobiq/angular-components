# Round Number Fraction Carry Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `kbqRoundNumber` carry a rounded tenth of `10` into the integer part (`1,10 М` → `2,0 М`) and ship PRs to `main`, `20.4.x`, `20.3.x` and `19.x`.

**Architecture:** Replace the independent `Math.trunc` + `calculateDecimal` computation in `KbqRoundDecimalPipe` with one private helper that rounds `num / divider` to integer tenths and splits it into `{ num, fraction }`. Formatting of integer and fraction stays unchanged. Backports cherry-pick the code+test commit onto each maintenance branch.

**Tech Stack:** Angular 21 / TypeScript, Vitest on `main`, Jest (`@angular-builders/jest`) on `20.4.x`/`20.3.x`/`19.x`, Yarn 4, GitHub CLI (`gh`).

**Spec:** `docs/superpowers/specs/2026-12-30-DS-6019-round-number-carry-design.md`

## Global Constraints

- No public API changes; `transform(value: any, locale?: string): any` signature unchanged.
- Commit header: `fix(core): carry rounded fraction into integer part in kbqRoundNumber (#DS-6019)`; body lines at most 100 characters; no AI attribution (`Co-authored-by` or tool mentions).
- Do not push to or open PRs against `main` or `master` directly: all delivery goes through pull requests. Do not push or PR `18.x`.
- Backport labels: `20.x` on `20.4.x` and `20.3.x`, `19.x` on `19.x`; every PR self-assigned.

## Review Focus

- Fraction `10` concatenated after `groupSeparator`: covered by the issue's three values in Task 1.
- Fraction `0` must still render as `.0` (`2,0 М`, not `2 М`): pinned by `fraction: 0` on the precision paths and the issue's expected strings.
- Locales outside `intervalsConfig.supportedLanguages` (fallback branch, and `tk-TM` on backport lines): covered by explicit-locale assertions including `tk-TM`.
- Existing interval outputs (`1,0 М` for `1_034_000`, `2,0 К` for `2_015`, `10 М` for `10_434_000`): guarded by existing `ROUNDED_BY_LOCALE` and `2k` tests staying green.

---

### Task 1: Fix `KbqRoundDecimalPipe` carry on `main` (TDD)

**Files:**

- Modify: `packages/components/core/formatters/number/formatter.ts` (`KbqRoundDecimalPipe` `transform` and `calculateDecimal`)
- Test: `packages/components/core/formatters/number/formatter.spec.ts`

**Interfaces:**

- Produces: `private calculateRoundedParts(num: number, divider: number): { num: number; fraction: number }` on `KbqRoundDecimalPipe` (private, not in public typings).

- [ ] **Step 1: Write the failing tests**

Add inside `describe('KbqRoundDecimalPipe')`, right after the `'should handle 2k and 2,0k case'` test:

- A test `'should carry rounded fraction into the integer part in every locale'` with expected records for
  `'ru-RU'` (`['2,0 М', '2,0 B', '10,0 B']`), `'en-US'` (`['2.0M', '2.0B', '10.0B']`), `'es-LA'`
  (`['2,0M', '2,0MRD', '10,0MRD']`), `'pt-BR'` (`['2,0 mi', '2,0 bi', '10,0 bi']`), `'tk-TM'`
  (`['2,0 Mn', '2,0 Mr', '10,0 Mr']`), checking both `pipe.transform(value, locale)` and
  `localeService.setLocale(locale)` followed by `pipe.transform(value)` for `[1_990_000, 1_990_000_000, 9_999_999_999]`.
- A test `'should round tenth boundaries in en-US'` with `en-US` active asserting:
  `1_949_999` → `'1.9M'`, `1_950_000` → `'2.0M'`, `9_999_999` → `'10.0M'`, `1_950_000_000` → `'2.0B'`,
  `9_950_000_000` → `'10.0B'`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run packages/components/core/formatters/number/formatter.spec.ts`
Expected: FAIL on the new tests showing `'1,10 М'` / `'1,10B'` etc. instead of the expected strings.

- [ ] **Step 3: Implement the minimal fix**

In `packages/components/core/formatters/number/formatter.ts`:

- Replace `private calculateDecimal(num: number, divider: number)` with:

```ts
private calculateRoundedParts(num: number, divider: number): { num: number; fraction: number } {
    const tenths = Math.round((num / divider) * 10);

    return { num: Math.trunc(tenths / 10), fraction: tenths % 10 };
}
```

- In the `precision` branch (non-`thousand` unit), assign `parts = this.calculateRoundedParts(num, ROUNDING_UNITS[unit])`.
- In the `const { num: integer, fraction } = parts.num ? ... : ...` fallback, replace the object literal with the
  result of `this.calculateRoundedParts(num, ROUNDING_UNITS[unit])` (for example
  `const { num: integer, fraction } = parts.num ? { num: parts.num, fraction: parts.fraction } : this.calculateRoundedParts(num, ROUNDING_UNITS[unit]);`).

- [ ] **Step 4: Run tests and lint/type gates**

Run:

- `npx vitest run packages/components/core/formatters/number/formatter.spec.ts` — Expected: all tests PASS.
- `yarn run check-spec-types` — Expected: exit 0.
- `npx eslint packages/components/core/formatters/number/formatter.ts packages/components/core/formatters/number/formatter.spec.ts --max-warnings=0` — Expected: exit 0.
- `npx prettier --check packages/components/core/formatters/number/formatter.ts packages/components/core/formatters/number/formatter.spec.ts` — Expected: clean (run `--write` first if needed).

- [ ] **Step 5: Commit docs separately from the fix, then commit the fix**

```bash
git add docs/superpowers/specs/2026-12-30-DS-6019-round-number-carry-design.md docs/superpowers/plans/2026-12-30-DS-6019-round-number-carry.md
git commit -m "docs(core): add DS-6019 round number carry design and plan (#DS-6019)"
git add packages/components/core/formatters/number/formatter.ts packages/components/core/formatters/number/formatter.spec.ts
git commit -m "fix(core): carry rounded fraction into integer part in kbqRoundNumber (#DS-6019)"
```

Verify `git show --stat HEAD` contains only the two formatter files.

- [ ] **Step 6: Push and open PR to `main`**

- `git push -u origin fix/DS-6019`
- `gh pr create --repo koobiq/angular-components --base main --head fix/DS-6019 --assignee lskramarov --title "fix(core): carry rounded fraction into integer part in kbqRoundNumber (#DS-6019)" --body-file <body>`
- Fill the repository PR template (summary, notable changes, review focus). Labels on `main` are applied by the title workflow.

### Task 2: Backport PRs to `20.4.x`, `20.3.x` and `19.x`

**Files:**

- Modify on each branch: `packages/components/core/formatters/number/formatter.ts`, `packages/components/core/formatters/number/formatter.spec.ts`

**Interfaces:**

- Consumes: the squash-free fix commit SHA from Task 1 Step 5.

- [ ] **Step 1: Create a short-path worktree per line off `origin/<line>`**

For `<line>` in `20.4.x`, `20.3.x`, `19.x`:

- `git worktree add C:/proj/wt/DS-6019-<line> -b fix/DS-6019-<line> origin/<line>`
- Run `HUSKY=0 yarn install` inside `C:/proj/wt/DS-6019-<line>` (each line has its own Angular version; never reuse `main` `node_modules`).

- [ ] **Step 2: Cherry-pick the fix commit and resolve spec context**

- `git -c core.hooksPath=/dev/null cherry-pick -x <fix-sha>` (or cherry-pick then resolve before committing).
- `formatter.ts` hunks apply to `KbqRoundDecimalPipe` methods that are identical on all three lines.
- If `formatter.spec.ts` conflicts (the lines lack `ROUNDED_BY_LOCALE` and use `fakeAsync` for `should handle 2k and 2,0k case`), keep the line's existing specs untouched and insert the self-contained tests inside `describe('KbqRoundDecimalPipe')`, converting the active-locale check to synchronous `pipe.transform(value, locale)` assertions (or `fakeAsync` + `flush()` matching the line's style). On `tk-TM` fallback both paths give `'2,0 Mn'`, `'2,0 Mr'`, `'10,0 Mr'`.
- Complete the cherry-pick with `git -c core.hooksPath=/dev/null cherry-pick --continue` (use `GIT_EDITOR=true`).

- [ ] **Step 3: Verify each line with its own tooling**

In `C:/proj/wt/DS-6019-<line>`:

- Run targeted Jest on `packages/components/core/formatters/number/formatter.spec.ts` via `./node_modules/.bin/jest` with `--testPathIgnorePatterns` scoped so it does not pick up other worktrees (e.g. `--testMatch "**/packages/components/core/formatters/number/formatter.spec.ts" --ci` and positional filter). Confirm the new tests fail if the `formatter.ts` fix is temporarily reverted (`git show origin/<line>:... > file`, run, restore).
- Run `npx eslint packages/components/core/formatters/number/formatter.ts packages/components/core/formatters/number/formatter.spec.ts` and prettier on those files; run TypeScript check of the spec project or compare baseline `tsc` errors if full project has pre-existing errors.
- Reset `core.hooksPath` or commit with normal repo lint-staged checks (hooks must not be skipped silently on the final commit — run eslint/prettier explicitly and commit with `-c core.hooksPath=` only if the worktree shares a stale hook path).

- [ ] **Step 4: Push and open a PR per line**

For each `<line>` with label `<label>` (`20.4.x` → `20.x`, `20.3.x` → `20.x`, `19.x` → `19.x`):

- `git push -u origin fix/DS-6019-<line>`
- `gh pr create --repo koobiq/angular-components --base <line> --head fix/DS-6019-<line> --assignee lskramarov --label <label> --title "fix(core): carry rounded fraction into integer part in kbqRoundNumber (#DS-6019)" --body-file <body>`
- Body mentions it is a backport of the `main` PR, links DS-6019, and contains no AI attribution.
