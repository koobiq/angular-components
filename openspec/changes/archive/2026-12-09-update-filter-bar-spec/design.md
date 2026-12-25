# Design

## Context

The baseline spec of `filter-bar` was written from the code on `c9c196a9b` and corrected by a static audit. This change records what the commits since then changed: the select-all counter, the collapsed-by-default tree pipes, captions and custom templates in the tree pipes, and the tree search built on `applyFilter`. It also records the fact that `valueTemplate` now follows every later template.

## Goals / Non-Goals

**Goals:**

- Every requirement that the code at HEAD contradicts is updated, and every new option that a consumer can set has a requirement.

**Non-Goals:**

- Fixing anything. The spec describes the code as it is.
- Correcting statements that were already wrong on `c9c196a9b`. They are listed under Findings.

## Decisions

- The tree search gets requirements of its own: "Search in tree pipes" says what it lists, "Tree search state" what else holds while a query is entered, and "Ending a tree search" how the search ends, with the two defects found there. It differs from the search of `select` and `multiselect` in every respect that matters: it matches the whole query rather than each word, keeps the ancestors of the matches, does not fold diacritics, and disables the toggles. "Search in pipes" stays as it was, since its one sentence about tree pipes still holds.
- `defaultExpanded` gets a requirement of its own, "Tree pipes collapsed on open". The two tree pipe requirements say that they open expanded only without it.
- The counter gets "Select-all counter" for both pipes and "Select-all counter in tree pipes" for what only the tree counts, so "Select-all row" stays as it was.
- OpenSpec rejects a requirement statement longer than 500 characters under `--strict`. Where a restated requirement grew past that, the new part went into a requirement of its own: "Search highlighting in select pipes", "Multiline panel classes" and "Custom node template in tree pipes".

## Risks / Trade-offs

- [Layout is not computed in jsdom] → The panel classes, the highlighting and the counter's markup are backed by unit tests. The wrapping and the tree templates are backed by the Playwright suite.

## Findings

These are recorded, not fixed, in this change.

**Defects reproduced during the audit of this change**

Both were reproduced in a throwaway Vitest spec, built on the fixtures of `pipe-tree-select.spec.ts` and `pipe-multi-tree-select.spec.ts`. "Ending a tree search" states them as the code behaves.

1. A search query that becomes `null` is still matched as the text "null". The field's cleaner, Escape in the field, and every closing of the panel all set it to `null`. Since 8b70744fd, deleting the text resets the search. Where a node's name or caption contains "null", though, the tree stays filtered with an empty field, and the branch toggles stay inert after the panel is reopened. With `defaultExpanded: false`, the next opening then cannot expand the ancestors of the selection. This partly changes the `[tree]` entry "An empty query reaches the default matcher as null" in `docs/review/defect-triage.md`.
2. Take a tree pipe opened with `defaultExpanded: false` and nothing selected. Erasing a query that matched nothing leaves the list empty, without `pipe.emptySearchResult`, until the panel closes. Neither the filter model nor the expansion model emits, so the data source keeps its last, empty emission. Both tree pipes show it, `multi-tree-select` with `selectAll` included.

**Suspected defects (from reading the code, not reproduced)**

1. In a `multi-tree-select` pipe the trigger badge (`numberOfSelectedLeaves`) counts selected branches as well as leaves, while the new counter counts leaves only, so the same pipe shows two different numbers.
2. With a query entered, "select all" in a `multi-tree-select` pipe also toggles the branches listed above the matches. Those branches then enter the value even when only some of their children are selected.

**Docs and JSDoc that disagree with the code**

1. The docs say to pass `defaultExpanded: false` in the pipe template. The code reads the flag from the pipe object, so the template's value reaches only pipes added or restored from it. A pipe that the application puts into the filter itself has to carry the flag.
2. The JSDoc of `KbqPipeTemplate.valueTemplate` says that tree templates receive a `KbqMultiTreeSelectValueTemplateContext`. The `tree-select` pipe passes an untyped object whose `$implicit` is `KbqPipeTreeSelectComponent`.

**Spec statements that were already wrong on `c9c196a9b`**

1. "Pipe trigger layout" says that a clipped pipe shows a tooltip with the full name and value. In a `multi-tree-select` pipe the tooltip's value line is empty. `select.triggerValue` hands the array of selected nodes to the patched `getViewValue`, which returns `undefined`. For the same reason, the value of a pipe with one selected node carries `kbq-pipe__value_empty`.

**Other observations**

1. The `tree-select` pipe gets no `_custom-value` panel class. Its toggle therefore stays centred next to a custom template that spans several lines.
2. From reading the code only: an application-wide `KBQ_SELECT_OPTIONS` with `multilineOptions` may reach the `select` and `multiselect` pipes, whatever their template says.
