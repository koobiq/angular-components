# Proposal

## Why

The spec of `filter-bar` (`openspec/specs/filter-bar/spec.md`) describes the code on `c9c196a9b`. Since then:

- The tree pipes gained captions, custom node templates and a collapsed-by-default mode (1e2e98c99, ca9f50566, cf70c9b13).
- The multi-select pipes gained a counter next to "Select all" (04f0e200b).
- The select pipes highlight the search query (ca9f50566).
- The tree search moved to the tree's new `applyFilter` and `resetFilter` (8b70744fd).
- `valueTemplate` now follows every later template.

This change brings the spec in line with the code.

## What Changes

- **Select-all counter** and **Select-all counter in tree pipes** (new): `selectAllCounter` on a `multiselect` or `multi-tree-select` pipe shows how many elements "Select all" would toggle. While searching it counts only the matches. It never counts locked values. In a tree it counts leaves only, including those of collapsed branches.
- **Tree pipes collapsed on open** (new): `defaultExpanded: false` opens a tree pipe with every branch collapsed except the ancestors of the selected nodes.
- **Search in tree pipes**, **Tree search state** and **Ending a tree search** (new):
    - The tree search matches the whole query in the name, or in the caption when no `TemplateRef` renders the nodes, and lists the matches with their ancestors expanded.
    - While a query is entered, the toggles do nothing and the match is highlighted.
    - Erasing the query restores the earlier expansion, with one exception. After a query that matched nothing in a pipe opened with `defaultExpanded: false` and no branch expanded, the list stays empty until the panel closes.
    - A query that the cleaner, Escape or closing the panel sets to `null` is matched as the text "null".
- **Search highlighting in select pipes** (new): `select` and `multiselect` highlight every word of the query in the name and caption of a captioned option.
- **Multiline panel classes** (new): `multilineOptions` adds a panel class in all four select-family pipes, whether or not a `valueTemplate` renders the options.
- **Custom node template in tree pipes** (new): tree pipes render `valueTemplate` with `{ $implicit, option, search }` after the branch toggle and, in `multi-tree-select`, the checkbox. A `multi-tree-select` panel then carries `kbq-pipe-multi-tree-select__panel_custom-value`.
- **Pipe options follow the templates**: a later template without `values` keeps only the previous `values`. `valueTemplate` follows the new template like the other options.
- **Tree-select pipe** and **Multi-tree-select pipe**: the panel opens fully expanded only without `defaultExpanded: false`. With a query, "select all" also toggles the branches listed above the matches.
- **Option captions and wrapping**: captions also apply to the tree pipes, which show no tooltip on a clipped node. Without a template, the type-ahead uses the name alone. The panel classes move to "Multiline panel classes".
- **Custom option template**: in `select` and `multiselect` the trigger shows the text the template renders. The tree pipes are covered by "Custom node template in tree pipes".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `filter-bar`:
    - Nine requirements added: Select-all counter, Select-all counter in tree pipes, Tree pipes collapsed on open, Search in tree pipes, Tree search state, Ending a tree search, Search highlighting in select pipes, Multiline panel classes, and Custom node template in tree pipes.
    - Five requirements updated to the code at HEAD: Pipe options follow the templates, Tree-select pipe, Multi-tree-select pipe, Option captions and wrapping, and Custom option template.

## Impact

Only OpenSpec files: this change and, once archived, `openspec/specs/filter-bar/spec.md`. No source, test or documentation file changes.
