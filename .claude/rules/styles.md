---
paths:
    - 'packages/components/**/*.scss'
    - 'packages/components-experimental/**/*.scss'
    - 'packages/components-dev/**/*.scss'
    - 'packages/docs-examples/**/*.{scss,css}'
    - 'packages/e2e/**/*.scss'
    - 'apps/docs/**/*.scss'
---

# Styles and theming

- Components use `ViewEncapsulation.None`, so every class is global: that is why they carry the `kbq-` prefix (`dev-`, `e2e-`, `example-`, `docs-` in the other packages; `cdk-` and `ng-` are always allowed) and why stylelint checks it and the kebab-case mixin names.
- `<name>-tokens.scss` declares the component's `--kbq-<name>-*` custom properties in terms of the global `--kbq-*` tokens from `@koobiq/design-tokens`; `_<name>-theme.scss` consumes them. A component-specific look is expressed by redefining that component's tokens, not by editing the shared theme mixins.
- `stylelint --fix` puts the `@include` calls of a block before its declarations, which override what the mixins set, as the rows over `kbq-list-item-base()` do. A mixin that has to win over the block wins wherever it stands, as `kbq-animations-off()` does with a class and `!important` and `kbq-squircle()` with a custom property only its `@supports` branch sets.
- `packages/components/_index.scss` forwards `core`, the theming API and `_koobiq-theme.scss`, whose `koobiq-theme()` and `koobiq-typography()` mixins aggregate the global (directive-level) themes. `styles:build-all` compiles every SCSS file to `dist/scss-compiled` and copies the prebuilt theme (`theme.css`, light and dark in one file) into `dist/components/prebuilt-themes`, which is what the package `exports` expose.
- Read token values from `@koobiq/design-tokens/web/new/` or from computed styles, not from the legacy top-level `css-tokens*.css`: the page resolves the new set, and the two disagree (a token that is a light translucent surface in the legacy set is a near-black scrim in the live one).
- `kbq-form-field` alone owns the 12px left inset, and the controls zero their own padding. To change a control inside a form field, redefine `--kbq-form-field-*` tokens in the control's own stylesheet under its host type class — `.kbq-form-field-type-select` (select, tree-select, time-range), `.kbq-form-field-type-tag-list`, `.kbq-form-field-type-input:has(.kbq-autocomplete-trigger)` — never in the shared `_form-field-theme.scss`, which every control uses.
- When a container theme restyles a nested `kbq-button`, include the button's style class in the selector (`> .kbq-button.kbq-button_transparent`): a bare `> .kbq-button` has the specificity of `kbq-button-theme()`, so the winner depends on the order an app injects styles.
- Highlight options and menu items from the one signal that follows both mouse and keyboard — `.kbq-active` (options), `.cdk-focused` (dropdown items), `.kbq-focused` (tree-select panel) — never from `:hover`, so only one item is lit at a time.
- `.kbq-active` means highlighted in `KbqOption` but pressed in list, tree and dropdown, so the pressed hook of `KbqOption` is `.kbq-pressed`.
- `_tree-select-theme.scss` re-maps every tree-option state inside `.kbq-tree-select__panel` at a higher specificity, with the keyboard item marked `.kbq-focused`: a new tree-option state needs its own block there, and the shared `_tree-theme.scss` stays untouched (a standalone `kbq-tree` keeps its focus frame). Its `:hover:not(.kbq-focused)` rules are the one allowed use of `:hover` there: they reset the shared tree hover to the default look, they do not highlight.
- The app-switcher list-item and dropdown-site rows are projected through `kbqDropdownStaticContent`, outside `.kbq-dropdown__panel`, where `--kbq-list-*` is not declared, so a `var(--kbq-list-…)` there resolves to nothing: style them with the global `--kbq-states-*` tokens (the dropdown-app rows sit inside the panel and may use `--kbq-list-*`). Check a token's scope in `dist/scss-compiled` before relying on it.
- Skeleton never gets `kbq-squircle()`: it would scale its radius and turn a consumer's `border-radius: 50%` circle into a squircle.
- There is no semantic token for a slightly translucent card; derive it like `_loader-overlay-theme.scss`: `color-mix(in srgb, var(--kbq-background-card) calc(var(--kbq-opacity-overlay) * 100%), transparent)`. `--kbq-background-overlay-inverse` is a scrim, near-black in the dark theme.
- Do not join two elements with a `-1px` margin unless the covering element is opaque: the `--kbq-states-background-*` tokens are translucent, and the overlap doubles the alpha into a visible hairline.
- To truncate a label next to icons, give the label its own block box (`kbq-truncate-line()`, `min-width: 0`) inside a flex row, with the icons beside it, and put `#kbqTitleContainer` and `#kbqTitleText` on that box so the tooltip measures what actually truncates. An empty label box needs `:empty { display: none }`, or the row's `gap` shifts a lone icon off centre.
- A CSS transition does not run on an element's first style resolution, so an entrance set before the first render needs keyframes. Every animated rule includes `kbq-animations-off()` (see `components.md`).
- `kbq-tag` themes only `theme`, `contrast-fade`, `error` and `warning`: `success` and `theme-fade` have no tag theme and render transparent.
