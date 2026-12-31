# Proposal

## Why

The spec of `notification-center` (`openspec/specs/notification-center/spec.md`) describes the code on `c9c196a9b`. Since then the loader of the panel changed (9d6d57f24), and so did two pieces the panel relies on: `KbqPopUpTrigger`, which changed how a keydown opens a pop-up (de46d3de3), and the toast container, which stopped reporting a change in its size as a scroll (85314215f). This change brings the three affected requirements in line with the code.

## What Changes

- **Keyboard opens the panel**: on a `<button>` trigger, the keydown no longer schedules an opening; the panel opens through the click the browser fires for the key. Any other trigger element still opens on the next task after the keydown.
- **Outside scroll closes the panel**: a toast shown or leaving re-applies the position of the open panel instead of closing it, as the toast stack's change in size no longer reaches the `ScrollDispatcher`.
- **Loading mode**: the loader uses the card surface and carries the class `kbq-loader-overlay_card`.

These changes were checked and need no update:

- The loader overlay now makes its siblings inert and gives focus back once it leaves (efdda2819). In the panel, the loader is the only child of its container while loading, so nothing becomes inert.
- `empty` and `isRead()` of `KbqNotificationCenterService` moved from `@internal` to `@docs-private` (2266bed9a). The spec describes their effects, as it does for the other `@docs-private` members.
- The centred arrow, the origin override and the arrow point of `KbqPopUpTrigger` do not apply, because the panel has no arrow and no origin of its own.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notification-center`: three requirements updated to the code at HEAD: Keyboard opens the panel, Outside scroll closes the panel and Loading mode.

## Impact

Only OpenSpec files: this change and, once archived, `openspec/specs/notification-center/spec.md`. No source, test or documentation file changes.
