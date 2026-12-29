# Filter Bar option loops tracked by index (DS-5568)

## Intent

When a consumer rebuilds the options of a filter-bar pipe (for example from an external condition such as the
user's license) with fresh object references, `@for (...; track item)` in the pipe templates tracks by identity,
destroys and recreates every option view and Angular logs NG0956. The decision recorded in DS-5568 is to track
these loops by `$index` and stop asking consumers to cache option objects.

Tracking by index reuses the option views in place, so the selection state has to follow option values that change
on a reused view: `kbq-option` keeps `selected` on the view, and `kbq-select` / `kbq-list-selection` re-apply the
selection only on `options.changes`, which does not emit when the collection keeps its length and only the values
behind the existing views change.

## Goals

- The option loops of filter-bar use `track $index`: `pipe-select.html`, `pipe-multi-select.html`, `pipe-date.html`,
  `pipe-datetime.html`, and — as the remaining option `@for` loops in filter-bar — `filters.html` (saved filters
  dropdown) and `pipe-add.ts` (pipe templates dropdown).
- `KbqSelect` and `KbqListSelection` re-apply the selection when an option's value changes in place: a view rebound
  to a value the model does not select loses its selected state, and a view rebound to the selected value gains it.
- Unit tests pin both halves: no NG0956 when options or presets are recreated with new objects, and correct
  selection state on in-place same-length swaps.

## Non-goals

- Tree-select pipes: `kbq-tree-selection` renders its own nodes and has no `@for` in filter-bar templates.
- `KbqSelect`'s own templates (`select.html` trigger tags) and option loops of other components.
- `@for` loops over pipes, filters, or templates in spec and e2e hosts.

## Anti-goals

- Any public API change, and any change to behaviour when option references are stable or the collection length
  changes.
- Selection state derived outside the selection model (for example a second parallel flag on the option).

## Constraints

- Signals and zoneless: an effect must not write state the bindings read during change detection (the exhaustive
  `checkNoChanges` check fails it). `initializeSelection()` already defers its write to a microtask through
  `pendingSelectionInit`; that existing path is reused.
- `tools/vitest/fail-on-console.ts` silences NG0956 on purpose, so a regression test has to spy on `console.warn`
  itself and look for messages starting with `NG0956`.
- Specs follow `.claude/rules/unit-tests.md` (zoneless TestBed, no fakeAsync).

## Approaches

- **A. Only `track $index` in the templates.** Simplest and literally what the issue asks for, but leaves a stale
  `selected` mark on a recycled option view whenever the option count stays the same (two search queries matching
  the same number of different options; replacing values with another same-length list).
- **B. `track $index` + re-apply the selection when an option value changes in place (chosen).** Covers the
  recycled-view case everywhere `kbq-option` and `kbq-list-option` are reused in place, virtual scroll's index
  tracking included; no public API change; the selection stays model-driven.
- **C. Keep `track item` and stabilize option references in the pipes.** Reuse the previous object for a logically
  equal option (by id, else name/value). No view recycling at all, but needs explicit equality rules, custom
  `compareWith` handling, and still re-creates views when options really differ.

Picked B.

## Design

### Templates

`track item` becomes `track $index` in the six loops listed under Goals. In `pipe-date.html` and
`pipe-datetime.html` the loop renders `kbq-list-option` rows; in `pipe-select.html`, `pipe-multi-select.html` and
`pipe-add.ts` it renders `kbq-option` rows, whose selected state the select owns. The `filters.html` rows are plain
dropdown buttons with no per-view state and only need the track change.

### Selection follows in-place value changes

- **`KbqSelect`** (`packages/components/select/select.component.ts`): an effect in the constructor beside the
  comparator effect reads `optionsQuery()` and every option's `valueInput()` (both signal reads are tracked), then
  calls `initializeSelection()` inside `untracked()` once a first run has passed and `selectionModel` exists — the
  same `comparatorBound` shape as the comparator effect. `initializeSelection()` re-applies
  `ngControl.value ?? value()` through `setSelectionByValue` in a microtask: options matching the current values are
  selected, the rest deselected, which also cleans a stale mark and covers reordering. `KbqOption` itself is not
  changed; selection stays in the select's model.
- **`KbqListSelection`** (`packages/components/list/list-selection.component.ts`): the same effect next to its
  comparator effect, reading `optionsQuery()` and each option's `valueInput()`, untracked `initializeSelection()`.
  The existing `KbqListOption` value-change effect stays: it clears the selection on a list without a written form
  value, while with a written value `initializeSelection()` re-applies `_value` and selects the option that now
  carries it.
- No new public declarations, so API goldens stay untouched.

### Tests

- `select.component.spec.ts` (beside the existing `NonVirtualRebindSelect` / in-place rebind cases): index-tracked
  options swapped for same-length different items lose the old `kbq-selected` and mark the option whose value
  matches the selection, single and multiple; an equal-value immutable refresh keeps the selection.
- `list-selection.component.spec.ts`: the same scenario for `kbq-list-selection` with a written form value,
  including a reordered preset list.
- `pipe-select.spec.ts`, `pipe-multi-select.spec.ts`, `pipe-date.spec.ts`, `pipe-datetime.spec.ts`: a template
  update with recreated option / preset objects (new references, same content) renders the options and records no
  `console.warn` call starting with `NG0956`. For multi-select and select, a search query matching a different set
  of the same size moves the selected mark with the option, not with the reused view.
- `filters` / `pipe-add`: recreating `filters` / `pipeTemplates` with new objects records no NG0956, where the
  existing spec hosts allow it cheaply; the select and list specs already pin the shared selection behaviour.
- Checks: targeted vitest specs, `check-spec-types`, eslint and prettier on the touched files.

## Left to the builder

- The exact effect guard (`optionValuesBound` flag versus `contentReady` / `selectionModel`) and whether the
  selection re-sync helper is shared between select and list-selection.
- Whether the NG0956 assertion becomes a shared spec helper or stays inline in each spec.
- Exact test hosts, and whether filters / pipe-add get dedicated specs or ride on the existing filter-bar specs.
