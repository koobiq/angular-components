# app-switcher Specification Delta

## MODIFIED Requirements

### Requirement: Enter and Space on the trigger open the switcher

With the default triggers (`click` and `keydown`), Enter or Space pressed while the trigger element has focus SHALL open the popup. On a trigger element other than a `<button>`, the directive SHALL open the popup in the next task after the keydown. On a `<button>`, the directive MUST NOT schedule an opening of its own on the keydown: the popup opens through the click that the browser fires when the key activates the button.

#### Scenario: Keyboard opens the popup

- **WHEN** a closed, enabled trigger that is not a `<button>` has focus and the user presses Enter or Space
- **THEN** the popup opens in the next task

#### Scenario: Keyboard opens a button trigger

- **WHEN** a closed, enabled `<button kbqAppSwitcher>` has focus and the user presses Enter or Space
- **THEN** the popup opens through the click the browser fires for the button
- **AND** a keydown event dispatched on the button without that click does not open it
