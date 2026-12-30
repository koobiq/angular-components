# Round number fraction carry into the integer part (DS-6019)

## Intent

`kbqRoundNumber` (`KbqRoundDecimalPipe`) renders values whose rounded tenth digit is `10` with a two-digit
fraction glued after the decimal mark: `1 990 000` becomes `1,10 М`, `9 999 999 999` becomes `9,10 B`.
Rounding the fraction must carry into the integer part: `2,0 М`, `2,0 B` and `10,0 B`.

## Goals

- `KbqRoundDecimalPipe.transform` rounds a value to one decimal place as a single rounded number, so a tenth
  digit that rounds up to `10` increments the integer part and leaves fraction `0`.
- The output format stays as it is today: one digit after `roundingOptions.groupSeparator` on the paths that
  show a fraction, followed by `roundingOptions.separator` and the unit label.
- All five shipped locales (`ru-RU`, `en-US`, `es-LA`, `pt-BR`, `tk-TM`) produce the expected strings, both for
  the active locale and for an explicitly passed locale argument.
- The same fix lands on `main` and through backport pull requests on `20.4.x`, `20.3.x` and `19.x` (not `18.x`).

## Non-goals

- Promoting a value to the next unit label after rounding: unit selection still happens before rounding, so
  `999_999_999` stays `1000 М` and `9_999_999` becomes `10,0 М`.
- Changing `calculatePartsForThousands` or the intervals that render no fraction (`[10^4, 10^6)` and
  `[10^7, 10^9)`).
- Negative numbers, `transform`'s return type, public API goldens, docs pages or visual e2e baselines.

## Anti-goals

- A fraction value outside `0..9` (such as `10`) concatenated after `groupSeparator`.
- Changing custom `roundingOptions.groupSeparator` behavior by handing decimal formatting over to `Intl`.

## Constraints

- Private members only (`calculateDecimal` is private and absent from `core.api.md`); no public API change.
- Unit tests follow `.claude/rules/unit-tests.md` on `main` (Vitest, zoneless TestBed, no `fakeAsync`). Backport
  lines run Jest (`@angular-builders/jest`) and keep `fakeAsync` in existing specs.
- Commit messages follow `type(scope): subject (#DS-6019)` with body lines at most 100 characters and no AI
  attribution. Branches are `fix/DS-6019` and `fix/DS-6019-<line>`.

## Approaches

- **A. Round to integer tenths once and split it (chosen).** Compute `tenths = Math.round((num / divider) * 10)`,
  then `num = Math.trunc(tenths / 10)` and `fraction = tenths % 10`. Minimal change in both places that today
  compute integer and fraction separately; keeps custom `groupSeparator` and existing `parts` structure.
- **B. Format `num / divider` with `Intl.NumberFormat` `minimumFractionDigits: 1, maximumFractionDigits: 1`.**
  Also rounds with carry, but replaces the separate integer/fraction formatting and ignores the locale's custom
  `roundingOptions.groupSeparator`.
- **C. Rework interval and unit selection tables.** Wider scope that changes adjacent rounding rules beyond the
  reported bug; rejected for a P0 bugfix.

Picked A.

## Design

### Pipe (`packages/components/core/formatters/number/formatter.ts`)

Replace `private calculateDecimal(num: number, divider: number): number` with
`private calculateRoundedParts(num: number, divider: number): { num: number; fraction: number }`:

- `const tenths = Math.round((num / divider) * 10);`
- `return { num: Math.trunc(tenths / 10), fraction: tenths % 10 };`

In `transform`, use it in both places that currently build `{ num: Math.trunc(num / unitValue), fraction:
this.calculateDecimal(num, unitValue) }`:

1. The `precision` branch for units other than `thousand`: `parts = this.calculateRoundedParts(num,
ROUNDING_UNITS[unit])`.
2. The fallback object (when `parts` was not filled by `intervalsConfig` or `currentLocale` is not listed in
   `supportedLanguages`): destructure `this.calculateRoundedParts(num, ROUNDING_UNITS[unit])` into `num` and
   `fraction` instead of `Math.trunc` + `calculateDecimal`.

Downstream formatting (`fraction === undefined ? ... : `${formatter.format(integer)}${groupSeparator}${formatter.format(fraction)}``)
is unchanged. `fraction` is always an integer in `0..9`.

### Tests (`packages/components/core/formatters/number/formatter.spec.ts`)

Add self-contained cases inside `describe('KbqRoundDecimalPipe')` that do not depend on `ROUNDED_BY_LOCALE` so
the same block ports cleanly to the Jest-based lines:

- The three values from the issue (`1_990_000`, `1_990_000_000`, `9_999_999_999`) for every locale, passed both
  as `locale` argument and as active locale via `localeService.setLocale`:
    - `ru-RU`: `'2,0 М'`, `'2,0 B'`, `'10,0 B'`
    - `en-US`: `'2.0M'`, `'2.0B'`, `'10.0B'`
    - `es-LA`: `'2,0M'`, `'2,0MRD'`, `'10,0MRD'`
    - `pt-BR`: `'2,0 mi'`, `'2,0 bi'`, `'10,0 bi'`
    - `tk-TM`: on `main` (`tk-TM` is in `supportedLanguages`) `'2,0 Mn'`, `'2,0 Mr'`, `'10,0 Mr'`; on backport lines
      where `tk-TM` is not in `supportedLanguages`, fallback rounding also gives `'2,0 Mn'`, `'2,0 Mr'`, `'10,0 Mr'`
      because million/billion labels and `groupSeparator: ','` are the same.
- Boundaries around a half-tenth and around a full unit carry: `1_949_999` → `'1.9M'`, `1_950_000` → `'2.0M'`,
  `9_999_999` → `'10.0M'` (`en-US`).
- Existing cases (`ROUNDED_BY_LOCALE`, thousands `2k`/`2,0k`) stay unchanged and pass.

## Backport plan

- Target lines: `origin/20.4.x`, `origin/20.3.x`, `origin/19.x` (explicitly excluding `18.x`).
- Branch names `fix/DS-6019-20.4.x`, `fix/DS-6019-20.3.x`, `fix/DS-6019-19.x` in short-path worktrees under
  `C:/proj/wt/` with their own `HUSKY=0 yarn install` (branches have different Angular versions than `main`).
- Cherry-pick the code+test commit; if the spec hunk conflicts with the pre-`ROUNDED_BY_LOCALE` spec on those
  lines, keep the self-contained `it(...)` block inside `describe('KbqRoundDecimalPipe')` and run the line's Jest
  for `formatter.spec.ts` plus eslint/prettier on changed files.
- Each line gets a PR with the same conventional-commit title `fix(core): carry rounded fraction into integer part
in kbqRoundNumber (#DS-6019)` (`< 120` chars), self-assigned, labels `20.x` for `20.4.x`/`20.3.x` and `19.x` for
  `19.x`, with no AI attribution.

## Left to the builder

- Exact placement of the helper and test block formatting (prettier-compliant).
- Worktree and dependency installation details for backports, keeping commits clean of build artifacts.
