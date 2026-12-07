# Standalone button and badge imports

`KbqButton` and `KbqBadge` now style their projected icons themselves. Import the component in standalone templates or keep using its NgModule.

The schematic removes the styler from named imports and from literal `imports` and `exports` arrays that already contain its component. It recognizes aliased named imports. For other uses, including DI, queries and re-exports, it reports the file for manual review. Replace the styler with the component where it was used alone. The migration also flags direct uses of the inherited `this.styler` and the `button` query on a typed `KbqNavbarRectangleElement`. In a button subclass, use `super.projectContentChanged()` to refresh icon classes.

```bash
ng g @koobiq/components:button-badge-stylers --project "<your project>"
```

Named styler imports from a project barrel such as `./ui` are reported in the importing file for manual review, including when the import uses an alias.

Pass `--fix=false` to preview changes.
