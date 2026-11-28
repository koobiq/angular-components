# DS-5616 Motion Playground Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a local Angular dev page where the user can replay selected pre-DS-5616 animations beside their tokenized equivalents, including the requested Dropdown, Select, Popover, Modal, Accordion, underlined Tabs, layered SidePanel and Content Panel examples.

**Architecture:** Add a lazy `/motion` route to `dev-all`; its standalone component owns demo state and renders “Было” and “Стало” samples with real Koobiq components. The old side uses source values recorded in the DS-5616 CSV, applied through scoped dev-only CSS overrides. The new side inherits the existing Core motion tokens. Global Modal and SidePanel overlays get separate before/after controls because their services manage a shared application-wide stack.

**Tech Stack:** Angular standalone component, signals, HTML, SCSS, existing `dev-all` lazy router, CSS custom properties.

**Spec:** `docs/superpowers/specs/2026-11-28-ds-5616-motion-playground-design.md`

## Global Constraints

- Keep implementation within `packages/components-dev/all`.
- Use the old values from `reports/DS-5616-animation-registry.csv` and the new values from `packages/components/core/styles/common/_motion-tokens.scss`.
- Keep each “Было / Стало” pair synchronized from one manual control; do not start it automatically.
- Keep the route lazy so the page stays out of the `dev-all` initial chunk.
- Do not change production components, tokens, public API, React, or create a PR.
- Respect `prefers-reduced-motion` in the demo styles.

## Review Focus

- **Pair synchronization:** one click must start both samples together and repeated clicks must replay each direction; verify all three cards in the browser.
- **Source fidelity:** old labels and CSS must match the recorded Toggle, Toast, and Actions Panel values; compare against the CSV rows.
- **Token wiring:** new samples must use CSS variables, and their visible labels must match Quick 100 ms / Standard, Reveal 150 ms / Enter or Exit, and Transition 200 ms / Enter or Exit.
- **Route and layout:** `/motion` must appear in the derived sidebar, load on direct navigation, and keep the two columns usable at narrow widths; inspect in the dev app.
- **Reduced motion:** samples must be effectively motionless under the operating system’s reduced-motion setting, and Toast states must still settle after each effect; inspect in the browser with that preference enabled.
- **Expanded inventory:** the component-specific before labels match the CSV; Dropdown and Select remain immediate, Popover enters only, and global overlays are not presented as synchronized when their shared manager cannot show both versions.

---

### Task 1: Add the interactive motion comparison page

**Files:**

- Create: `packages/components-dev/all/motion/module.ts`
- Create: `packages/components-dev/all/motion/template.html`
- Create: `packages/components-dev/all/motion/styles.scss`
- Modify: `packages/components-dev/all/routes.ts`

**Interfaces:**

- Consumes: the existing Core CSS properties `--kbq-animation-duration-quick`, `--kbq-animation-duration-reveal`, `--kbq-animation-duration-transition`, `--kbq-animation-easing-standard`, `--kbq-animation-easing-enter`, and `--kbq-animation-easing-exit`.
- Produces: standalone `DevMotionApp` loaded lazily at `/motion`; route registration automatically adds `motion` to `devAppNames` and the sidebar.

- [x] **Step 1: Register the lazy route.** Add `{ path: 'motion', loadComponent: () => import('./motion/module').then((m) => m.DevMotionApp) }` to `devAppRoutes`; keep the route file limited to router imports and dynamic imports.
- [x] **Step 2: Create the standalone page component.** In `module.ts`, define `DevMotionApp` with `ChangeDetectionStrategy.OnPush` and signal state for Toggle and Actions Panel. Track Toast phases separately for old and new samples so each can finish its own keyframe animation; a phase control starts both samples together, and each sample returns to its resting phase when its keyframe animation ends.
- [x] **Step 3: Build the paired demos and labels.** In `template.html`, render “Было” and “Стало” columns for each card, plus controls that trigger both sides simultaneously and the effect’s duration/easing/keyframe labels. Show the values as follows:
    - Toggle: old `100ms ease`; new `--kbq-animation-duration-quick` (100 ms) and `--kbq-animation-easing-standard`.
    - Toast enter: old `150ms ease-out`, `kbq-toast-enter`; Toast exit: old `300ms ease-in`, `kbq-toast-leave`. Provide separate enter and exit controls that start both sides together. For both, new `--kbq-animation-duration-reveal` (150 ms), with `--kbq-animation-easing-enter` or `--kbq-animation-easing-exit` by phase.
    - Actions Panel: old enter `125ms` and exit `150ms`, both `cubic-bezier(0.4, 0, 0.2, 1)`; new `--kbq-animation-duration-transition` (200 ms), with Enter on open and Exit on close. Keep the panel’s enter keyframe effect based on the recorded `kbq-actions-panel-enter` source animation.
- [x] **Step 4: Style the two versions.** In `styles.scss`, scope the old literal timings to the “Было” samples and reference Core CSS properties in the “Стало” samples. Match the same visual endpoints and layout on both sides, keep captions readable, stack the comparison columns when the viewport is narrow, and reduce animation and transition durations to `1ms` under `prefers-reduced-motion: reduce` so Toast cleanup events still run.
- [x] **Step 5: Verify through the dev app.** Run `yarn run dev:all`, open `http://localhost:3003/motion`, and manually verify the route, sidebar entry, all three paired effects, repeatability, displayed values, narrow layout, and reduced-motion behavior. Do not add or run automated tests for this dev-only page.

### Task 2: Add the requested component motion examples

**Files:**

- Modify: `packages/components-dev/all/motion/module.ts`
- Modify: `packages/components-dev/all/motion/template.html`
- Modify: `packages/components-dev/all/motion/styles.scss`

**Implementation decisions:**

- Use real Koobiq Angular components for all eight requested examples; keep production component/token/API files untouched.
- Keep Dropdown and Select open/close immediate and label them as unanimated. Use populated Select options so the unrelated 101 ms empty-result behavioral wait does not run; do not include Dropdown’s 1 s progress loop.
- Use paired manual triggers for Dropdown, Select and Popover. Popover's “Было” side uses its recorded 120 ms curve; “Стало” uses Reveal and Enter.
- Open Modal versions one at a time with separate buttons. Override the before dialog and mask locally; retain the real focus trap and close controls.
- Use the real SidePanel service to open two stacked panels for one selected version. Disable the other version button until the stack closes; keep the real nested-panel behavior and close controls.
- Synchronize Accordion expanded state, underlined Tabs active index and Content Panel opened state across both columns. Set Tabs body `animationDuration` to `0ms` so the underlined indicator is the motion under comparison.
- Keep visible captions aligned with the registry: Accordion icon/body, Tabs hover/indicator, SidePanel enter/stack/exit, Content Panel main-area/panel enter/exit. Read current easing strings from the same inherited Core properties.
- Do not change or demonstrate any animation over 600 ms, and do not convert component behavioral delays into CSS motion.

- [x] **Step 1: Add the eight examples and state.** Import the required Koobiq modules in the lazy page and add the documented component markup, paired controls, local state and global-overlay callbacks.
- [x] **Step 2: Add before-only overrides and labels.** Override only the production animation properties needed to reproduce the registry’s source values; let the after side inherit Core motion tokens. Show no-motion labels for Dropdown and Select.
- [x] **Step 3: Format and lint.** Run Prettier, ESLint and Stylelint on changed dev files; do not add or run tests.
- [x] **Step 4: Verify in the browser.** Check the dropdown and select, Popover and Modal entrance/exit, paired Accordion and Tabs, two-level SidePanel stacking, Content Panel open/close and overlay placement. Keep `/motion` open. The page was inspected at the embedded browser’s 776 CSS pixel width, where Content Panel text did not overflow; the viewport override did not change the hidden review tab to 520 px, so that exact width was not measured. The reduced-motion rule for the Tabs hover underline was checked in source; the system preference was not changed during browser review.
