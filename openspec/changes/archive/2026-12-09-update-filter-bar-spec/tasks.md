# Tasks

No source, test or docs file changes in this change. Each task re-reads the evidence behind one added or updated requirement in `specs/filter-bar/spec.md`.

## 1. Verify the new requirements

- [ ] 1.1 "Select-all counter" and "Select-all counter in tree pipes": verify `selectAllCount` in `pipes/pipe-multi-select.ts` and `pipes/pipe-multi-tree-select.ts`, the `.kbq-pipe-select-all__counter` element in both templates, and that no other pipe template reads `selectAllCounter`. Then verify the `selectAllCounter` tests of `pipe-multi-select.spec.ts` and `pipe-multi-tree-select.spec.ts`
- [ ] 1.2 "Tree pipes collapsed on open": verify `onOpen` and `expandSelectedNodeAncestors` in `pipes/tree-select-pipe-base.ts`, `getSelectedValues` in both tree pipes, and the `defaultExpanded: false` tests of `pipe-tree-select.spec.ts` and `pipe-multi-tree-select.spec.ts`
- [ ] 1.3 "Search in tree pipes" and "Tree search state": verify the filters set in the constructor of `pipes/tree-select-pipe-base.ts`, `applyFilter` and `resetFilter` in `packages/components/tree/control/flat-tree-control.ts`, the toggles that are ignored in `base-tree-control.ts` while a filter is active, and the highlight in both tree pipe templates
- [ ] 1.4 "Ending a tree search":
    - Verify that `applyFilter('')` resets the filter and restores the expansion a microtask later.
    - Verify that a `null` query (`ngControl.reset()` from the cleaner, from Escape in `core/select/common.ts`, and from closing in `tree-select.component.ts`) still runs `FilterByViewValue`.
    - Verify that neither `filterModel.clear()` nor `restoreExpansionState` emits when both models are already empty. Then reproduce both cases with a throwaway spec.
- [ ] 1.5 "Search highlighting in select pipes": verify `searchTokens` and the `kbqHighlightBackground` bindings in `pipe-select.html` and `pipe-multi-select.html`, and the tests "should highlight the name and caption matched by the search" and "should highlight every search token and fold diacritics"
- [ ] 1.6 "Multiline panel classes": verify the four `_multiline` panel classes in the four select-family templates, and the test "should control multiline text independently of valueTemplate"
- [ ] 1.7 "Custom node template in tree pipes": verify the template context in `pipe-tree-select.html` and `getValueTemplateContext` in `pipe-multi-tree-select.ts`, the `_custom-value` panel class, and the `valueTemplate` tests of `pipe-multi-tree-select.spec.ts`

## 2. Verify the updated requirements

- [ ] 2.1 "Pipe options follow the templates": verify in `updateTemplates` of `pipes/base-pipe.ts` that `valueTemplate` is assigned from every matching template, and only `values` waits for a template that has them. Then verify the test "should apply and remove a template without replacing values"
- [ ] 2.2 "Tree-select pipe" and "Multi-tree-select pipe": verify the expansion on open as in 1.2, and that "select all" with a query toggles every rendered row except the "select all" node
- [ ] 2.3 "Option captions and wrapping": verify the second line and `viewValue` in all four select-family templates, and that no tooltip directive applies to `kbq-tree-option`
- [ ] 2.4 "Custom option template": verify the context passed in `pipe-select.html` and `pipe-multi-select.html`, the empty `viewValue` that makes a templated option take its text from the template, and the test "should let a valueTemplate own the option and its view value"
- [ ] 2.5 Run `openspec validate update-filter-bar-spec --strict` and verify it passes

## Workflow follow-up

- Archive the change with `/opsx:archive`, which merges the requirements into `openspec/specs/filter-bar/spec.md`.
