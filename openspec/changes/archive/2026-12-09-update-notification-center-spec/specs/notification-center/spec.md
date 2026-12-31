# notification-center Specification Delta

## MODIFIED Requirements

### Requirement: Keyboard opens the panel

While the trigger has focus, pressing Enter or Space SHALL open the panel. On a trigger element other than a `<button>`, the panel SHALL open on the next task after the keydown, not synchronously with it. On a `<button>`, the trigger MUST NOT schedule an opening of its own on the keydown: the panel opens through the click that the browser fires when the key activates the button.

#### Scenario: Enter on the trigger

- **WHEN** a trigger that is not a `<button>` has focus and the user presses Enter
- **THEN** the panel opens once the pending task has run

#### Scenario: Enter on a button trigger

- **WHEN** a `<button kbqNotificationCenterTrigger>` has focus and the user presses Enter
- **THEN** the panel opens through the click the browser fires for the button
- **AND** a keydown event dispatched on the button without that click does not open it

### Requirement: Outside scroll closes the panel

While the panel is open, a scroll of the page or of any registered scroll container outside the panel SHALL close it. Scrolling the panel's own list MUST NOT close it. A change in the size of the toast stack, as when a toast is shown or leaves, MUST NOT count as a scroll: it SHALL re-apply the position of the open panel instead of closing it. A scroll of the toast stack itself still closes the panel like any other registered container.

#### Scenario: Scrolling the panel's list

- **WHEN** the panel is open and its list is scrolled
- **THEN** the panel stays open

#### Scenario: Scrolling a container outside the panel

- **WHEN** the panel is open and a `cdkScrollable` container elsewhere on the page scrolls
- **THEN** the panel closes

#### Scenario: A toast appears while the panel is open

- **WHEN** the panel is open, silent mode is off and `push()` shows a toast
- **THEN** the panel stays open and its position is re-applied

### Requirement: Loading mode

While `setLoadingMode(true)` is in effect and the error mode is off, the panel SHALL replace the list, the empty state and the bottom rows with a full-size loader on the card surface, which carries the class `kbq-loader-overlay_card`.

#### Scenario: Loading over an existing list

- **WHEN** the list holds notifications and `setLoadingMode(true)` is called
- **THEN** the loader is shown and no row is rendered

#### Scenario: Loader surface

- **WHEN** the loader is shown
- **THEN** it has the class `kbq-loader-overlay_card`
