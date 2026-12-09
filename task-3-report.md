# Task 3 follow-up: restore segment selection in time mask

## Root cause

The timepicker mask rewrite in `feat(timepicker): derive input mask from date adapter (#DS-5891)` kept the digit-by-digit insertion logic but did not preserve two caret/selection behaviors that the datepicker mask already has:

1. When the input is empty and receives focus or click, the caret should land on the first segment (e.g. `[0, 2]` for `HH:mm`) so the user can replace it in one keystroke.
2. When a typed digit completes a segment, the selection should move to the next whole segment (e.g. typing `12` in `HH:mm` highlights minutes `[3, 5]`) rather than collapsing to a single caret position.

Without these, keyboard navigation feels inconsistent between date and time inputs.

## What changed

- `packages/components/timepicker/timepicker.directive.ts`
    - Added `(click): 'onClick()'` host binding.
    - Added `onClick()` that normalizes selection to the first segment when the input is empty.
    - Updated `focusChanged()` to select the first segment on focus when the input is empty.
    - Added private `selectFirstSegment()` helper.
    - Updated `insertDigit()` to highlight the next segment when the inserted digit completes the current one; the last segment keeps the existing caret-at-end behavior.

- `packages/components/timepicker/timepicker.spec.ts`
    - Added tests under `describe('input mask')`:
        - `selects the first segment when focus reaches an empty input`
        - `selects the first segment on click in an empty input`
        - `does not override the selection when clicking a value that already has digits`
        - `selects the next segment after typing the last digit of a segment`

## Verification

```bash
# Focused unit tests (deliberately failed before the fix)
npx vitest run packages/components/timepicker/timepicker.spec.ts -t "input mask"
# Result: 11 passed

# Full timepicker spec
npx vitest run packages/components/timepicker/timepicker.spec.ts
# Result: 126 passed

# Datetime spec
npx vitest run packages/components/datetime/datetime.spec.ts
# Result: 47 passed

# E2E app type check
npx tsc --noEmit -p packages/e2e/tsconfig.app.json
# Result: no errors

# Docker E2E for timepicker + datetime
yarn run e2e:docker yarn playwright test packages/components/timepicker packages/components/datetime
# Result: 5 passed, 1 failed
# The single failure is an expected screenshot diff in
# `KbqTimepickerModule › E2eTimepickerStates › states` (01-light.png,
# 2115 pixels / ratio 0.01) caused by the new empty-input segment selection.
# Baselines were not updated.
```

## Commit

`fix(timepicker): restore segment selection in time mask (#DS-5891)`
