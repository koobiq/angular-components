# DS-5616 Animation Inventory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a source-backed animation report and a filterable registry for Koobiq Angular and React, with examples and demos counted separately.

**Architecture:** Keep the detailed evidence in one CSV row per effect site and summarize it in a Russian Markdown report. Inventory the current working trees, preserve production versus example categories, and record candidate tokens without changing library or design-token source.

**Tech Stack:** Markdown, CSV, read-only searches of SCSS/CSS/HTML/TypeScript/TSX and DTCG JSON5 token sources.

**Spec:** `docs/superpowers/specs/2026-11-27-ds-5616-animation-inventory-design.md`

## Global Constraints

> These constraints describe the original read-only inventory phase. On 2026-11-28, the user explicitly extended DS-5616 to implement approved motion tokens and transitions in Angular and to update the local comparison page. That later instruction supersedes the source-code prohibition below for the authorized Angular work. The branch remains local; no PR or push is requested.

> **Datepicker follow-up (2026-11-29):** Match Dropdown's connected-overlay timing and transition mechanism for both phases. Remove its obsolete 100 ms calendar-entry delay token and the now-unused Datepicker keyframes.

- Do not edit component, example, token, or build-tool source code.
- Do not add or change animation variables in either framework or in `@koobiq/design-tokens`.
- Do not remove or rewrite animations, including deprecated or browser-workaround cases.
- Do not run tests or regenerate snapshots; this deliverable is a read-only code audit plus new report files.
- Use the current working trees and record each repository branch and `HEAD` hash.
- Record CSS animation/transition delay separately from interaction delay before a trigger opens or closes.
- Count one effect site once even when its CSS transition lists multiple properties.
- Record reduced-motion overrides with their animated effect instead of counting each override as a second effect.
- Use candidate durations Micro: 100–150 ms, Transition: 150–200 ms, and Press: 100 ms; classify the 150 ms boundary by purpose and flag ambiguity.
- Compare against Standard `cubic-bezier(.2, 0, .38, .9)`, Enter `cubic-bezier(0, 0, .38, .9)`, and Exit `cubic-bezier(.2, 0, 1, .9)`.
- Treat the duration buckets, easing curves, and token names as candidates for later implementation, not approved source replacements.

### User-approved implementation scope extension (2026-11-28)

- Add Angular Core motion tokens and migrate eligible Angular animation usages; leave effects longer than 600 ms unchanged.
- Use the approved duration scale, including the 50 ms token for effects below 80 ms, and the approved Standard, Enter, and Exit curves.
- Update the local `/motion` comparison page with Tooltip and tooltip group, Dropdown, Select, and Popover demonstrations. Keep these examples separate from production counts.
- Keep Tree Select and Autocomplete production motion in the shared implementation, but omit their repetitive comparison sections from `/motion`.
- Add shared opening motion for Dropdown, Select-family panels, Tree Select, and Autocomplete; redesign Popover motion from the supplied local HTML reference.
- Match Angular Modal to the local HTML reference with a 100 ms Quick opacity and 8 px vertical shift on the dialog, plus a linear 100 ms backdrop fade; preserve the previous animation in the comparison page's "Было" column.
- Keep React and `@koobiq/design-tokens` out of this implementation. Do not create a PR or push the branch.

## Review Focus

- **Longhand overrides:** A later `transition-duration` may override the shorthand; record the effective source value and note the override at that effect site.
- **Multiple animated properties:** Count one effect site, but list every property so one declaration is not mistaken for several independent animations.
- **Dynamic or consumer-configurable timing:** Record the default and customization point; don't invent one runtime value.
- **Interaction delays:** Tooltip and submenu delays are not CSS animation delays; keep them in a separate delay category.
- **Exceptions and local edits:** Keep infinite loops, reduced-motion overrides, deprecated code, browser workarounds, and the dirty Angular skeleton change visible without merging them into standard timing counts.

---

### Task 1: Inventory Angular component source and examples

**Files:**

- Create/update: `reports/DS-5616-animation-registry.csv`
- Read: `packages/components/**/*.{scss,css,html,ts}`
- Read: `packages/docs-examples/**/*.{scss,css,html,ts}`, `packages/components-dev/**/*.{scss,css,html,ts}`, and `apps/docs/**/*.{scss,css,html,ts}`

**Interfaces:**

- Consumes: The plan's Global Constraints and the source tree in the current Angular checkout.
- Produces: `reports/DS-5616-animation-registry.csv` with these columns in order: `repository`, `source_category`, `framework`, `component`, `element_or_selector`, `purpose`, `phase`, `animated_properties`, `animation_type`, `duration`, `delay_type`, `delay_value`, `timing_function`, `keyframes`, `current_token`, `candidate_duration_token`, `candidate_delay_token`, `candidate_easing_token`, `mapping_note`, `exception`, `source_path`, `line_start`, `line_end`, `working_tree_note`; `source_category` is `production`, `docs-example`, `dev-app`, `docs-app`, or `storybook`; `delay_type` is `css`, `trigger`, or `none`.

- [x] **Step 1: Inventory production effects.** Search authored component source for CSS transitions, keyframes, Angular enter/leave classes, timing tokens, and trigger delays. Include deprecated components but mark them as deprecated. Exclude tests, e2e source, generated output, and dependencies.
- [x] **Step 2: Create the registry header and record effect rows.** Use the exact column order in this task's `Produces` interface. For each distinct selector/phase effect, capture component/element, purpose, phase, properties, duration, delay kind/value, easing, keyframe name, current token, candidate tokens, source path, and line number. Record dynamic defaults and reduced-motion behavior with the row.
- [x] **Step 3: Inventory Angular examples separately.** Add docs-example, component dev-app, and docs-app effects under non-production source categories. Do not add e2e fixture animation as a product use.
- [x] **Step 4: Reconcile the dirty skeleton source.** Record its current `background-position` animation and note that the uncommitted diff changes the property from `mask-position`; duration and easing remain unchanged.

### Task 2: Inventory React component source and Storybook examples

**Files:**

- Update: `reports/DS-5616-animation-registry.csv`
- Read: `react-components/packages/components/src/**/*.{css,ts,tsx}`
- Read: React Storybook sources in `react-components/packages/components/src` and `react-components/packages/primitives/src`
- Read: `react-components/docs/**/*.mdx`
- Read: `design-tokens/packages/design-tokens/web/components/skeleton.json5`
- Read: the design-tokens repository snapshot and any shared motion-token definitions

**Interfaces:**

- Consumes: The existing registry file created by Task 1. Read its header and preserve its column order and category values.
- Produces: React production and Storybook rows, plus shared-token source context for the report.

- [x] **Step 1: Inventory production effects.** Search authored component CSS/TSX for transitions, keyframes, React Transition Group timeouts, Web Animations API effects, and tooltip/submenu interaction delays. Record configurable defaults, reduced-motion behavior, and easing separately from trigger delays.
- [x] **Step 2: Inventory examples separately.** Include React docs pages, component and primitive stories, and their story-only styles. Use `docs-example` for docs pages and `storybook` for stories, with `production` reserved for shipped component source. Exclude tests and starter-app templates.
- [x] **Step 3: Record shared-token context.** Note existing global transition variables and relevant duration/easing definitions from the token source; don't turn token definitions into effect-use rows.

### Task 3: Reconcile counts and write the report

**Files:**

- Update: `reports/DS-5616-animation-registry.csv`
- Create: `reports/DS-5616-animation-inventory.md`

**Interfaces:**

- Consumes: Angular and React rows from Tasks 1 and 2.
- Produces: Final Markdown report with grouped counts derived from the CSV header and rows.

- [x] **Step 1: Normalize units for aggregation.** Compare equivalent values such as `0.3s` and `300ms` as one duration while preserving the exact source value in each row.
- [x] **Step 2: Count repetitions.** Summarize effect-site counts by framework, source category, exact duration, CSS delay, interaction delay, easing function, keyframe name, and existing shared variable. Keep property counts separate from effect-site counts.
- [x] **Step 3: Map candidates.** Compare each effect with Micro (100–150 ms), Transition (150–200 ms), and Press (100 ms). Compare easing with Standard `cubic-bezier(.2, 0, .38, .9)`, Enter `cubic-bezier(0, 0, .38, .9)`, and Exit `cubic-bezier(.2, 0, 1, .9)`. Use interaction purpose for the shared 150 ms boundary and flag ambiguous mappings. Keep infinite loops and special workarounds as exceptions.
- [x] **Step 4: Write the Russian report.** Include scope and exclusions, audited snapshots, methodology, current repetitions, existing cross-framework token state, candidate names from `--kbq-animation-duration-*`, `--kbq-animation-delay-*`, and `--kbq-animation-easing-*`, plus their values, mapping rationale, and exceptions. Mark uncertain intent as an inference. Keep baseline totals intact and describe later approved source changes in a dated addendum.
- [x] **Step 5: Review the CSV against source.** Confirm every row has a source location, each usage is classified as production or example, delays use the correct category, and the report's totals match the grouped CSV rows. Check the files manually; do not run tests.
