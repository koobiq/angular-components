# DS-5556 — Inline Edit Presets

Covers DS-5652. The primitive learns when View Mode may change. Presets render that value for the base control types.

## Decision

An Inline Edit Preset is a ready Inline Edit for one control type. The base set is text, textarea, select, multiple select, date, and date-time. Tree select, a custom view, and the action menu stay on the primitive Inline Edit.

View Mode renders the Displayed Value. The form control still follows the Draft and still reverts on cancel. A consumer does not keep a parallel signal for what View Mode shows.

## Displayed Value

`KbqInlineEdit.displayedValue` is a readonly signal. React `renderView` receives the Displayed Value. React `renderEdit` and the form control still receive the Draft.

The primitive reads the value through the existing `getValue()` path. A preset always supplies `getValueHandler`, so the value exists before Edit Mode has ever opened.

| Moment                            | Displayed Value                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------- |
| View Mode, save idle              | Follows the control, including `writeValue` and `setValue` from outside                           |
| Edit Mode open                    | Stays on the value Edit Mode opened with                                                          |
| Validation failed                 | Stays. Edit Mode stays open                                                                       |
| Edit Mode closes on a valid Draft | Becomes that Draft in the same turn, before the save request starts                               |
| Save pending or in progress       | Stays on the value committed at close                                                             |
| Save rejected                     | Stays on the rejected value                                                                       |
| `rollback()`                      | Becomes the Last Saved Value. The control is written back in the same call                        |
| Cancel                            | Stays on the value Edit Mode opened with. The control is restored before View Mode reads it again |

`rollback()` does not grow a new output. A view that reads Displayed Value updates on its own. A hand-kept mirror updated only from `saved` stays stale, and the examples drop those mirrors.

React `renderView` stops receiving the controlled value. A parent that updates its state from `onChange` and renders `renderView`'s argument shows the new value as soon as Edit Mode closes, including while `onSave` is in flight.

## Presets

Each preset is a form control in Angular (`ControlValueAccessor`, `formControlName` and `ngModel`) and a `value` / `defaultValue` / `onChange` component in React. `onChange` reports the Draft.

Shared inputs, forwarded to the primitive: `placeholder`, `disabled`, `showActions`, `saveHandler` / `onSave`, validation tooltip / `validate`, `mode`, `compareWith`, `aria-label`, `editModeWidth`, and the save and save-error outputs. The label is projected `kbq-label` in Angular and the `label` prop in React.

`placeholder` replaces the empty-state string. When it is unset, View Mode uses the `inlineEdit.empty` locale string. That string is visible, so it does not go into the `a11y` section.

| Locale | `inlineEdit.empty` |
| ------ | ------------------ |
| en-US  | Not filled         |
| ru-RU  | Не заполнено       |
| es-LA  | Sin completar      |
| pt-BR  | Não preenchido     |
| tk-TM  | Doldurylmady       |

React `intl.json` carries `en-US` and `ru-RU` only.

An `ng-template[kbqInlineEditViewMode]` (`let-value`) replaces the preset's default View Mode. The primitive grows a directive for that template and renders it with the Displayed Value as `$implicit`. An element that already carries the attribute keeps being projected as it is today. React presets take an optional `renderView(value)`.

### Text Preset

`KbqInlineEditInput` / `kbq-inline-edit-input` / `InlineEditInput`.

View Mode is the Displayed Value string, one line, ellipsis. An empty string shows the placeholder. `showActions` defaults to false.

### Textarea Preset

`KbqInlineEditTextarea` / `kbq-inline-edit-textarea` / `InlineEditTextarea`.

View Mode keeps line breaks (`pre-wrap`). Enter inserts a line break. `showActions` defaults to true. Saving stays Ctrl/Cmd+Enter or the save action.

### Select Preset

`KbqInlineEditSelect` / `kbq-inline-edit-select` / `InlineEditSelect`.

Options are data in Angular: an `options` input of `KbqInlineEditSelectOption<T>` (`value`, `label`, optional `disabled`), and the preset renders the `kbq-option`s itself. Projected `kbq-option` children cannot work: `kbq-select` finds its options and the options find their parent by where they are declared, so options re-projected through the preset's `ng-content` are invisible to the inner select. An optional `ng-template[kbqInlineEditSelectOption]` (`let-option`) replaces the content of each option. React keeps `SelectNext` items as children. View Mode reads the label from the data (Angular) or from the item props (React), without opening Edit Mode. View Mode shows the text of the option whose value matches the Displayed Value. `compareWith` is forwarded to the select and to the primitive. No matching option, and an empty value, show the placeholder.

Edit Mode is the borderless select. Choosing an option commits and closes Edit Mode.

`multiple` in Angular and `selectionMode="multiple"` in React is the Multiple Select Preset on the same component. Edit Mode keeps the bordered select and its cleaner, and does not commit on selection. View Mode shows one badge per selected value, wrapping. A value with no matching option is skipped. An empty selection shows the placeholder. The primitive's existing per-element array comparison decides whether the value changed.

A select with wrapping option text stays this preset. The consumer styles the options. There is no separate multiline preset.

### Date Preset

`KbqInlineEditDate` / `kbq-inline-edit-date` / `InlineEditDate`.

The value is one calendar day: the active Angular `DateAdapter` date type, and React `CalendarDate`. View Mode uses `DateFormatter.absoluteLongDate`. React View Mode matches that method for `en-US` and `ru-RU`, including the year omitted when it is the current year. Edit Mode is the datepicker. `showActions` defaults to false.

### Date-time Preset

`KbqInlineEditDateTime` / `kbq-inline-edit-datetime` / `InlineEditDateTime`.

The value is one date-time: the adapter date type in Angular, `CalendarDateTime` in React. View Mode uses `DateFormatter.absoluteLongDateTime`. React View Mode matches that method for `en-US` and `ru-RU`.

`getValueHandler` returns that one value, not the pair of fields. While either part is empty, the handler keeps returning the value Edit Mode opened with. When both parts are filled, it returns the combination: the calendar day from the date field and the time of day from the time field, through `DateAdapter.createDateTime` in Angular and `CalendarDateTime` in React. The outer control follows the handler, so it changes once both parts are filled.

Edit Mode is a datepicker and a timepicker: in Angular the existing `kbq-datetime` control, whose value is `null` until both parts are filled. Both parts are required. A missing part keeps Edit Mode open.

The preset's `compareWith` treats the same instant as unchanged. A consumer `compareWith` replaces it.

## Examples

Docs examples whose control is one of the base types use the preset. These stay on the primitive and read Displayed Value: username option, link, tags, icon plus text, error-colored badges, the action menu, the editable header. `inline-edit-overview`, `inline-edit-date-time`, and the textarea in `inline-edit-controls` delete the signal they update from `saved`.

## Tests

- Displayed Value does not follow keystrokes while Edit Mode is open.
- A failed validation leaves Displayed Value and Edit Mode as they are.
- A valid close updates Displayed Value before the save request resolves.
- A rejected save leaves the rejected value visible.
- `rollback()` makes View Mode show the Last Saved Value without a `saved` emission.
- Cancel leaves View Mode on the value Edit Mode opened with.
- An external `setValue` while idle and not failed updates View Mode.
- Text Preset shows `inlineEdit.empty` for an empty value and ellipsis for a long one.
- Textarea Preset defaults `showActions` to true, and Enter does not save.
- Select Preset closes on selection and shows the option text.
- Multiple Select Preset shows one badge per value and stays open across selections.
- A custom view template receives the Displayed Value.
- Date Preset and Date-time Preset format with `absoluteLongDate` and `absoluteLongDateTime`. Date-time Preset stays in Edit Mode when either part is missing.

## Out of scope

- A tree-select preset.
- Isolating the form control from the Draft. The control still changes while editing.
- A `rollback` output.
- A `+N` overflow on multiple-select badges.
- An `ng update` migration. Angular gains components and a signal. React changes the value `renderView` is called with.

## Order

1. Displayed Value on the primitive in both repositories, with the tests above that do not require a preset.
2. Text, Textarea, Select (including multiple), Date, and Date-time, plus the locale strings and their tests.
3. Docs examples and the preset section of the inline-edit page, in both languages.

New Angular public symbols go through `check-api`. New React exports go through `approve-api`.
