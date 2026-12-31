---
paths:
    - 'packages/components/**/*-tokens.scss'
---

# Component token naming

Component tokens are the `--kbq-*` custom properties declared in `*-tokens.scss`. They are public API: applications override them to theme a component. Global tokens follow [`TOKENS-WORKFLOW.md#naming`](https://github.com/koobiq/design-tokens/blob/main/TOKENS-WORKFLOW.md#naming).

## Grammar

```
--kbq-<component>-<part?>-<size|theme>-<variant>-<state>-<property>
```

- `<component>` is the kebab-case component or entry point name (`button`, `file-upload`, `tabs`); use one spelling.
- `<part?>` is the component part before `<size|theme>` (`tab-item`, `grid-cell`) or the inner element before `<property>` (`container`, `content`, `header`, `icon`).
- `<size|theme>` is the literal `size` for a dimension token, or the start of the theme variant chain; there is no literal `theme` keyword.
- `<variant>` is the visual or semantic variant (`filled`, `outline`, `contrast`, `error`, `fade-off`). A theme token has a variant or a state.
- `<state>` is the interaction or selection state. The base state omits `default`; other states use `states-` (`states-hover`, `states-selected-disabled`).
- `<property>` is the controlled property (`background`, `foreground`, `text-color`, `border-radius`, `padding-horizontal`).

## Closed keyword lists

Use only these keywords; compound values are kebab-case combinations.

- **Parts:** `actionbar`, `actions`, `addon`, `arrow`, `bar`, `body`, `brand`, `button`, `button-stack`, `caption`, `cell`, `circle`, `close-button`, `collapse`, `column`, `container`, `content`, `control`, `divider`, `drag-preview`, `dragged-indicator`, `dropzone`, `dropzone-icon`, `empty-search-result`, `error-icon`, `file-size`, `footer`, `grid`, `grid-cell`, `handle`, `header`, `hint`, `icon`, `icon-button`, `indicator`, `infix`, `inner-circle`, `item`, `label`, `left-icon`, `legend`, `line`, `list`, `list-item`, `loader`, `more-panel`, `navbar`, `optgroup-label`, `option`, `outer-circle`, `overlay`, `panel`, `pipe`, `placeholder`, `plate`, `refresher`, `resizer`, `right-icon`, `row`, `spacer`, `stack`, `sub-header`, `switcher`, `tab`, `tab-item`, `tab-stack`, `text`, `text-block`, `thumb`, `title`, `toggle`, `track`, `tree-toggle`, `upload-icon`, `vertical-divider`, `viewport`, `warning-icon`, `success-icon`, `info-icon`.
- **Variants:** `filled`, `outline`, `transparent`, `theme`, `contrast`, `error`, `warning`, `success`, `info`, `colored`, `neutral`, `primary`, `secondary`, `multiple`, `single`, `vertical`, `horizontal`, `compact`, `big`, `normal`, `small`, `medium`, `large`, `expanded`, `collapsed`, `today`, `empty`, `multiline`, `inline`, `custom`, `fade-on`, `fade-off`, `on-background`, `on-surface`, `on-contrast`, `on-theme`, `with-header`, `no-header`, `without-header`, `without-footer`, `drag`, `open`.
- **States:** `hover`, `active`, `focused`, `disabled`, `selected`, `checked`, `error`, `dragged`, `on-drag`, `autofill`, `visited`; combined as `states-<primary>-<modifier>` (`states-selected-hover`, `states-checked-disabled`). Use `focused`, never `focus`; use `states-`, never `state-`.
- **Properties:** `background`, `foreground`, `text-color`, `icon-color`, `border-color`, `caption-color`, `title-color`, `outline-color`, `shadow`, `fill`, `line-color`, `placeholder`, `color` (only in a part + `color` compound); `width`, `height`, `size`, `radius`, `border-radius`, `border-width`, `outline-width`, `padding`, `padding-horizontal`, `padding-vertical`, `padding-top`, `padding-right`, `padding-bottom`, `padding-left`, `margin`, `margin-horizontal`, `margin-vertical`, `margin-top`, `margin-right`, `margin-bottom`, `margin-left`, `gap`, `content-gap`, `content-gap-horizontal`, `content-gap-vertical`, `row-gap`, `column-gap`, `top`, `right`, `bottom`, `left`, `min-width`, `max-width`, `min-height`, `max-height`, `z-index`, `position`, `inset`, `offset`, `thickness`, `length`, `hit-area`, `max-rows`, `min-rows`, `aspect-ratio`, `text-align`, `font-size`, `line-height`, `stroke-width`, `transition-duration`, `delay-content-reveal`, `shadow-transition`, `indent`, `level`.
- **Sizes:** `normal`, `compact`, `big`, `small`, `medium`, `large`, `single`, `multiple`, `horizontal`, `vertical`, `multiline`, `inline`, `expanded`, `collapsed`, `custom`, `with-header`, `no-header`, `without-header`, `without-footer`, `active`, `focused`, `state-focused`, `dragged`, `level`.

## Rules

- **Default state is omitted:** write `--kbq-button-filled-contrast-fade-off-background`, not `...-default-background`.
- **States use `states-`:** `states-hover`, `states-selected-disabled`, `states-focused`; never `state-hover`, `hover`, `disabled`, or `states-focus`.
- **States do not go into size tokens:** a state-dependent dimension is a theme token with a state slot.
- **Size tokens always carry `size`:** `--kbq-navbar-item-size-height`, not `--kbq-navbar-item-vertical-size-height`.
- **No abbreviations:** write `background`, not `bg`; `description-list`, not `dl`; `ordered-list`/`unordered-list`, not `ol`/`ul`. Standard `h1`–`h6`, `min`, `max`, `z-index` are allowed.
- **Use one property word per meaning:** `background` over `background-color`, `shadow` over `box-shadow`, `foreground`/`text-color`/`icon-color` over bare `color`.
- **Theme tokens name a variant or a state:** a flat `--kbq-<component>-<property>` is legacy.
- **Singular and plural are consistent:** use the component's public name for `<component>` and singular part names.

## Change policy

- New tokens are added only by this convention.
- Existing public names are not mass-renamed: consumers override them, and a rename is a breaking change.
- Fix an explicit outlier through an alias or in the next major; document the replacement and remove the alias with a migration note.
- When a component gains a new state or variant, add the missing tokens in the convention's shape instead of extending the legacy shorthand.
