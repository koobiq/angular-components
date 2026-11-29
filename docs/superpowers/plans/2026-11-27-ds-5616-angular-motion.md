# DS-5616 Angular Motion Implementation Plan

> **Datepicker follow-up (2026-11-29):** The dedicated calendar-enter delay was removed when Datepicker adopted Dropdown's connected-overlay motion. The original plan below records the earlier design; `--kbq-animation-delay-calendar-enter` is no longer part of the public token set.

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` to implement this plan task by task. Each task needs an independent review before the next task starts. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Standardize Angular motion durations, CSS delays and easing functions on a small set of public CSS custom properties, and record their actual use in DS-5616.

**Architecture:** Emit motion tokens from the shared `kbq-core()` styles under `:root`, then consume them from component styles, Angular examples and the docs app. Preserve component inputs and behavioral delays; resolve the default Clamped Text/List Web Animations API duration from the global token only when the consumer did not set an explicit duration.

**Tech Stack:** Angular, Sass, CSS custom properties, TypeScript, Markdown, CSV.

**Spec:** `docs/superpowers/specs/2026-11-27-ds-5616-angular-motion-design.md`

## Global Constraints

- Product effects below 80 ms use `--kbq-animation-duration-minimal: 50ms`.
- Source values 80, 90 and 100 ms use `--kbq-animation-duration-quick: 100ms`.
- Source value 110 ms uses `--kbq-animation-duration-micro: 120ms`.
- Other product durations up to and including 600 ms map by purpose to `micro: 120ms`, `reveal: 150ms` or `transition: 200ms`.
- A duration above 600 ms leaves its entire animation declaration unchanged, including easing and delay.
- The 1 ms CDK/size-observer sentinel uses `--kbq-animation-duration-compatibility: 1ms`; zero duration and `none` remain zero/no motion.
- Use Standard `cubic-bezier(.2, 0, .38, .9)`, Enter `cubic-bezier(0, 0, .38, .9)`, Exit `cubic-bezier(.2, 0, 1, .9)` and Linear `linear` only for constant-speed cycles.
- CSS `animation-delay` and `transition-delay` use the named delay tokens. Tooltip/Popover trigger delays, debounce and message/loading timers retain their behavioral values.
- Motion tokens are emitted from core styles in `:root`; preserve the existing Sass override hooks for the overlay backdrop.
- Clamped Text/List public `duration` input types and default numeric value (`100`) remain unchanged. Explicit input wins; when input is omitted, Web Animations API reads the computed quick token and falls back to 100 ms if styles are unavailable.
- Clamped Text/List state-change motion uses `--kbq-animation-easing-standard` for Web Animations API, with the specified cubic-bezier as its fallback.
- Preserve named keyframes, `prefers-reduced-motion`, `.kbq-animations-disabled` and `kbq-animations-off()` behavior.
- Modify Angular only. Do not change React, `@koobiq/design-tokens` or the supplied Motion Lab HTML.

## Review Focus

- **Long loops and special timings:** compare every changed declaration to the registry and confirm values over 600 ms are byte-for-byte unchanged; leave 1 ms sentinels and zero-motion rules in their dedicated cases.
- **Duration boundary precedence:** confirm sub-80 ms product timings map to minimal; 80/90/100 to quick; 110 to micro; assign remaining values by effect purpose.
- **Clamped duration precedence:** an explicit `duration` input must win, an omitted input must read the CSS token, and unavailable styles must fall back to 100 ms without changing the public input contract.
- **CSS versus interaction delays:** convert only animation/transition delays; retain Tooltip/Popover trigger delays, debounce and message timers.
- **Reduced motion and easing roles:** retain all existing reduced-motion handling and select Enter/Exit/Standard by the actual direction and purpose of the effect; reserve Linear for constant-speed cycles.

---

### Task 1: Add core motion tokens and document the contract

**Files:**

- Create: `packages/components/core/styles/common/_motion-tokens.scss`
- Modify: `packages/components/core/styles/_core.scss`
- Modify: `packages/components/core/styles/common/_overlay.scss`
- Modify: `packages/components/core/core.en.mdx`
- Modify: `packages/components/core/core.ru.mdx`

**Interfaces:**

- Produces public CSS properties `--kbq-animation-duration-minimal`, `--kbq-animation-duration-quick`, `--kbq-animation-duration-micro`, `--kbq-animation-duration-reveal`, `--kbq-animation-duration-transition`, `--kbq-animation-duration-compatibility`, `--kbq-animation-easing-standard`, `--kbq-animation-easing-enter`, `--kbq-animation-easing-exit`, `--kbq-animation-easing-linear` and `--kbq-animation-delay-after-exit`.
- Token values are exactly those in the spec; the `after-exit` delay refers to `--kbq-animation-duration-transition`.

- [x] Create the shared token mixin with the duration, easing and delay properties from the spec, emitted at `:root` so body-level CDK overlays inherit them.
- [x] Include the token mixin from `kbq-core()` without nesting its `:root` output under a theme or component selector.
- [x] Update the overlay backdrop to consume the new duration/easing tokens by default while preserving the Sass `!default` customization hooks; use the compatibility token for the transparent-backdrop 1 ms sentinel.
- [x] Add equivalent Russian and English Core styles documentation with the token table, purpose and delay boundary.
- [x] Run `yarn run styles:build-all`; confirm the compiled core styles expose each property once with the agreed value.

### Task 2: Migrate Angular production motion

**Files:**

- Modify: the 42 unique remaining `source_path` files in `reports/DS-5616-animation-registry.csv` where `framework=Angular` and `source_category=production` at the audited revision.
- Exclude `packages/components/core/styles/common/_overlay.scss`; Task 1 owns its complete migration, including the backdrop timing and transparent-backdrop sentinel.
- Within that set, update `packages/components/clamped-text/collapse-animation.ts`, `clamped-text.ts` and `clamped-list.ts` for the Web Animations API default and explicit-input precedence.
- Modify additional production style sources discovered during the complete repository search if the audit missed a motion declaration; add those rows to the registry in Task 4.

**Interfaces:**

- Consumes: core CSS properties from Task 1.
- `kbqInjectCollapseAnimation()` accepts an explicit numeric duration or an omitted duration. Explicit numbers retain existing behavior; omitted values resolve the computed `--kbq-animation-duration-quick`, with a 100 ms fallback when styles are unavailable. Its easing resolves `--kbq-animation-easing-standard`, with `cubic-bezier(.2, 0, .38, .9)` as fallback.

- [x] Migrate every production CSS transition, animation and CSS delay at or below 600 ms using the token precedence in the spec; retain existing named `@keyframes` and change their timing declarations only, except for the separately scoped Scrollbar exit keyframe below. This includes the Datepicker's 100 ms calendar-enter delay.
- For Scrollbar's reversed fade, preserve its existing named entrance keyframe and add a forward 1-to-0 exit keyframe if needed so the effective close curve is the Exit token.
- [x] Use Standard, Enter, Exit or Linear according to the state change, entrance, exit or constant-speed cycle.
- [x] Replace the production Scrollbar size-observer 1 ms sentinel with `--kbq-animation-duration-compatibility`; Task 1 replaces the Core overlay sentinel. Keep zero/no-motion declarations unchanged.
- [x] For Clamped Text/List, track whether `duration` was supplied (for example, set a private flag in `ngOnChanges` when that input changes). Pass `undefined` to the helper only when the input was not bound; otherwise pass the public input value. Resolve the duration token through `KBQ_WINDOW.getComputedStyle()` only in a browser and only for the omitted case; always resolve Standard easing from that token, with `cubic-bezier(.2, 0, .38, .9)` fallback. Inject `KBQ_WINDOW` only when `Platform.isBrowser` so server rendering stays safe. Preserve current behavior for invalid or negative explicit values and the existing zero-duration behavior.
- If the lifecycle hook is needed to detect whether `duration` was bound, implement `OnChanges` as required by repository linting, mark the hook `@docs-private` so it remains in typings but hidden from the API docs, and regenerate the Clamped Text API golden if the output changes.
- [x] Confirm every animated rule still includes its existing reduced-motion/animation-disabled handling.
- [x] Review production paths in the registry against `git diff`; no production motion row may be skipped or reclassified as a behavioral timer.

### Task 3: Migrate Angular examples, dev apps and docs app

**Files:**

- Modify: every unique `source_path` in `reports/DS-5616-animation-registry.csv` where `framework=Angular` and `source_category=docs-example` (22 files), `dev-app` (4 files) or `docs-app` (7 files at the audited revision).
- Main files include `apps/docs/src/app/app.component.scss`, `apps/docs/src/app/components/sidenav/sidenav.scss` and the validation, Alert, AG Grid, Loader Overlay, Select, Toast and Tooltip example files listed in the CSV.

**Interfaces:**

- Consumes: core CSS properties from Task 1.
- `--kbq-animation-delay-after-exit` tracks the standardized 200 ms exit before `visibility` changes. The dedicated Datepicker delay from the original plan was superseded on 2026-11-29; Datepicker now uses Dropdown's shared connected-overlay timing.

- [x] Replace direct CSS durations and non-linear easing values in Angular examples, dev applications and the docs app with the selected motion properties.
- [x] Convert the docs app's post-exit `visibility` delays to `--kbq-animation-delay-after-exit`; the production Datepicker delay is handled by Task 2.
- [x] Keep example waits, demo timers, trigger delays and debounce values unchanged because they control interaction or example logic, not CSS motion.
- [x] Confirm source paths from all three registry categories are covered and that no React or design-token file changed.

### Task 4: Reconcile the DS-5616 registry and report

**Files:**

- Modify: `reports/DS-5616-animation-registry.csv`
- Modify: `reports/DS-5616-animation-inventory.md`

**Interfaces:**

- Consumes: final implementation from Tasks 1–3.
- Produces: actual token mappings and counts by Angular production, docs-example, dev-app and docs-app category.

- Add `applied_duration_token`, `applied_delay_token` and `applied_easing_token` columns for the implemented mapping. Keep the original `candidate_*` columns as the pre-implementation audit proposals so reviewers can compare proposal with result; populate actual mappings only for Angular rows and leave React source descriptions and counts unchanged.
- [x] Fill the registry's applied duration, delay and easing token columns with the values actually used; keep a reason for each exception.
- [x] Add any motion declaration found outside the original registry with its component/element, purpose, duration, delay, easing, keyframe and source location.
- [x] Update the report's Angular totals and the count/purpose for each motion token; leave React counts and source descriptions unchanged.
- [x] Recount from the CSV and compare the totals to the report before accepting the updated inventory.

### Task 5: Run static checks and review the final diff

**Files:**

- Review all files changed by Tasks 1–4.

- [x] Run `yarn run styles:build-all` and `yarn run build:components` to catch Sass and Angular compilation errors.
- [x] Run `yarn run stylelint`, `yarn run eslint`, `yarn run prettier` and `yarn run cspell` for the changed styles, TypeScript and Markdown.
- [x] Search the Angular motion scope for remaining raw timing values. Each remaining value must be zero/`none`, above 600 ms, the 1 ms compatibility sentinel, a documented public input, or a behavioral delay outside CSS motion.
- [x] Check `git diff --check`, confirm the exact `>600ms` declarations did not change, and review `git status` for out-of-scope files.
- [x] Mark Core as updated for the new substantive motion-token section and regenerate docs sitemap, prerender routes, llms.txt and SEO descriptions as required by the docs rules.
- [x] Include the approved design specification and this implementation plan in the final change so the chosen token policy accompanies the code.
- [x] Commit the reviewed implementation with a conventional title such as `feat(core): standardize Angular motion tokens (#DS-5616)`.

No tests are added or run as part of this plan. Existing public API defaults and behavior remain covered by the current component contract; the checks above compile and lint the changed sources.
