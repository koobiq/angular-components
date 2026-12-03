# DS-3913 — Dropdown Item Template for collapsed breadcrumbs

## Overlap with PR 2460

None. [PR 2460](https://github.com/koobiq/angular-components/pull/2460) (`fix/DS-5480`) changes keyboard navigation of `kbq-dropdown` when items are declared in a child component. Breadcrumbs already declare collapsed rows as direct `kbq-dropdown-item` children. This task only swaps the row's inner template.

## Decision

- The Collapsed Items Dropdown still wraps each hidden Breadcrumb Item in `<a kbq-dropdown-item>`.
- **Dropdown Item Template** (`dropdownItemTemplate` / React `dropdownContent`) is the row content when set.
- Otherwise the dropdown reuses the **Breadcrumb View** (`customTemplateRef` / React `children`).
- Otherwise Angular uses `text`. React has no separate `text` and stays on `children`.

## Angular

`KbqBreadcrumbItem.dropdownItemTemplate = input<TemplateRef<unknown> | undefined>()`.

Resolution in `breadcrumbs.html`:

```
item.dropdownItemTemplate() ?? item.customTemplateRef()
```

then `{{ item.text() }}`.

## React

`BreadcrumbItemBaseProps.dropdownContent?: ReactNode`.

Default collapsed `Menu.Item` renders `dropdownContent ?? children`. `dropdownContent` is not forwarded to the trail DOM.
