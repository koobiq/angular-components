# Standalone button and badge imports

`KbqButton` and `KbqBadge` now style their projected icons themselves. Import the component in standalone templates or keep using its NgModule.

The schematic removes the styler from named imports and from literal Angular `imports` arrays that already contain its component. It recognizes aliased named imports and preserves public NgModule exports for downstream templates. For other uses, including DI, queries and re-exports, it reports the file for manual review. Replace the styler with the component where it was used alone. The deprecated directives, navbar query and inherited `this.styler` remain available in 21.x. The migration flags potential uses of `this.styler` in subclasses for review before 22.0.0. In a button subclass, use `super.projectContentChanged()` to refresh icon classes.

```bash
ng g @koobiq/components:button-badge-stylers --project "<your project>"
```

Named and namespace imports from project barrels such as `./ui` are reported at the file that references the styler.

Pass `--fix=false` to preview changes.
