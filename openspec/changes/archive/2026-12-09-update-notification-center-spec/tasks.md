# Tasks

No source, test or docs file changes in this change. Each task re-reads the evidence behind one updated requirement in `specs/notification-center/spec.md`.

## 1. Verify the updates

- [ ] 1.1 "Keyboard opens the panel": in `initListeners` of `packages/components/core/pop-up/pop-up-trigger.ts`, verify that the `keydown` listener skips its `setTimeout(() => this.show())` when the host is a `BUTTON` and the triggers include `click`. Then verify that `KbqNotificationCenterTrigger` keeps the default `trigger` of `click, keydown`, does not override `initListeners`, and that the test "opens from the keyboard" clicks the button after the keydown
- [ ] 1.2 "Outside scroll closes the panel": in `packages/components/toast/toast-container.component.ts`, verify that the `SharedResizeObserver` subscription calls `repositionConnectedOverlays`, which calls `updatePosition()` on every attached overlay with a `FlexibleConnectedPositionStrategy`, and that the container no longer feeds the observer into `elementScrolled()`. Then verify with the `toast.spec.ts` tests "does not notify the global ScrollDispatcher when the stack reflows" and "keeps the container registered as a scrollable, so a real scroll still reaches the dispatcher"
- [ ] 1.3 "Loading mode": verify that `notification-center.html` renders `<kbq-loader-overlay surface="card">`, that `KbqLoaderOverlay` binds `kbq-loader-overlay_card` for that surface, and that `notification-center.spec.ts` asserts the class
- [ ] 1.4 Run `openspec validate update-notification-center-spec --strict` and verify it passes

## Workflow follow-up

- Archive the change with `/opsx:archive`, which merges the updated requirements into `openspec/specs/notification-center/spec.md`.
