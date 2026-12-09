# Standalone button and badge imports

`KbqButton` and `KbqBadge` now style their projected icons themselves. Import the component in standalone templates or keep using its NgModule.

The schematic removes the styler from named imports and from literal Angular `imports` arrays that already contain its component. It recognizes aliased named imports. If it cannot establish whether an NgModule re-exports the styler (for example, through an imported array), it keeps the import and reports the file for manual review. It also reports DI, queries and public re-exports.

For a template that renders a custom `KbqButton` subclass, keep the subclass in `imports` and remove only the styler from that array. The subclass inherits the styling directive. Adding `KbqButton` alongside it can make both components match the same button (NG0300).

The deprecated directives, navbar query and inherited `this.styler` remain available in 21.x. The migration flags potential uses of `this.styler` in subclasses for review before 22.0.0. In a button subclass, use `super.projectContentChanged()` to refresh icon classes.

```bash
ng g @koobiq/components:button-badge-stylers --project "<your project>"
```

Named and namespace imports from project barrels such as `./ui` are reported at the file that references the styler.

Pass `--fix=false` to preview changes.
