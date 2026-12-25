# Tasks

No source, test or docs file changes in this change. Each task re-reads the evidence behind one updated requirement in `specs/app-switcher/spec.md`.

## 1. Verify the update

- [ ] 1.1 "Enter and Space on the trigger open the switcher": in `initListeners` of `packages/components/core/pop-up/pop-up-trigger.ts`, verify that the `keydown` listener skips its `setTimeout(() => this.show())` when the host is a `BUTTON` and the triggers include `click`; then verify that `KbqAppSwitcherTrigger` in `packages/components/app-switcher/app-switcher.ts` keeps the default `trigger` of `click, keydown` and does not override `initListeners`
- [ ] 1.2 Run `openspec validate update-app-switcher-spec --strict` and verify it passes

## Workflow follow-up

- Archive the change with `/opsx:archive`, which merges the updated requirement into `openspec/specs/app-switcher/spec.md`.
