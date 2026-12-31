# Proposal

## Why

The spec of `app-switcher` (`openspec/specs/app-switcher/spec.md`) describes the code on `c9c196a9b`. Since then the switcher's own files changed only in their JSDoc, but `KbqPopUpTrigger`, which `KbqAppSwitcherTrigger` extends, changed how a keydown opens a pop-up (de46d3de3). This change brings the one affected requirement in line with the code.

## What Changes

- **Enter and Space on the trigger open the switcher**: on a `<button>` trigger, the default triggers no longer schedule an opening on the keydown; the popup opens through the click the browser fires for the key. Any other trigger element still opens in the next task after the keydown.

The other inherited changes do not reach the switcher: the centred arrow and the arrow point (the switcher has no arrow), the origin override (the switcher never sets one), the new `readonly` input of `KbqInput` (the search field does not bind it), and the dropdown, badge, divider, scrollbar, overlay and locale diffs (comments and design tokens only).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-switcher`: one requirement updated to the code at HEAD: Enter and Space on the trigger open the switcher.

## Impact

Only OpenSpec files: this change and, once archived, `openspec/specs/app-switcher/spec.md`. No source, test or documentation file changes.
