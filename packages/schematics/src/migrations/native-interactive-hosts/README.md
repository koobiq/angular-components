# native-interactive-hosts

Warn-only migration (registered for `21.3.0`) that inspects Angular templates (external `.html` and inline `@Component({ template })`) via the template AST and reports legacy non-native interactive hosts for:

- `kbq-icon-button` on non-button elements with `(click)` or `(keydown.*)` (excluding navigation anchors with `href` / `routerLink`)
- `kbqLink` / deprecated `kbq-link` on non-button, non-label elements with `(click)` or `(keydown.*)` (excluding navigation anchors with `href` / `routerLink`)
- `kbqTagRemove` on non-button elements, or on `<button kbq-icon kbqTagRemove>` where `kbq-icon` hides the button with `aria-hidden="true"`

Nothing is rewritten automatically because changing the host element can affect template references, CSS selectors, custom event handlers, or decorative `kbq-icon` directives on the same element.

## Usage

```bash
ng g @koobiq/components:native-interactive-hosts --project "<your project>"
```
