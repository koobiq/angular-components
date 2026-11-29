# DS-5616: Animation inventory and standardization design

> **Scope update (2026-11-28):** This document records the original audit design. The user later approved an Angular-only implementation of motion tokens and eligible transitions, plus a local interactive comparison page. The user also asked Angular Modal to match the supplied HTML reference: 100 ms Quick opacity and an 8 px vertical shift for the dialog, with a linear 100 ms backdrop. That approval supersedes the original read-only non-goals for this follow-up; effects over 600 ms remain out of scope, and the branch stays local without a PR or push.

> **Datepicker follow-up (2026-11-29):** Replace its delayed keyframe entrance and separate leave effect with the shared Dropdown connected-overlay transition. Use Quick 100 ms for transform, Micro 120 ms for opacity, Enter easing on open, Minimal 50 ms with the Dropdown exit easing and overlay visibility delay on close. Do not add a Datepicker-specific delay token.

## Intent

Create a source-backed inventory of animation use across Koobiq Angular and React before changing either library. The inventory should make repeated timings and easing functions visible, explain each effect's purpose, and give a practical basis for a later unification proposal.

## Goals

- Record each animation use with its framework, component and element, user-facing purpose, animated properties, phase (enter, exit, state change, loop), duration, delay, timing function, named keyframes, and source location.
- Count repeated values and identify where shared timing variables are already used.
- Propose a small candidate naming set for duration, delay, and timing-function variables, and map each animation use to a candidate token where justified. Treat names and mappings as notes for a later implementation, not as approved replacements.
- Cover production component source in Angular and React, with docs examples, Angular dev applications, and Storybook examples from both React component and primitive packages inventoried and counted in separate sections.
- Read the shared `@koobiq/design-tokens` source to note existing shared motion tokens and avoid proposing duplicates; token definitions there are context, not component animation-use rows.
- Keep the report readable for review and the detailed register filterable as tabular data.

## Non-goals

- Do not edit component, example, token, or build-tool source code.
- Do not add or change animation variables in either framework or in `@koobiq/design-tokens`.
- Do not remove or rewrite animations, including deprecated or browser-workaround cases.
- Do not run tests or regenerate snapshots; this deliverable is a read-only code audit plus new report files.

## Scope and constraints

- Include authored CSS/SCSS transitions and keyframes, Angular `animate.enter` / `animate.leave` classes, React transition-library states and timeouts, and Web Animations API effects used by the component libraries.
- Include docs examples and dev/Storybook source in separate categories so their usage does not inflate production-component totals.
- Exclude tests, generated output, dependencies, and demo-only implementation of third-party widgets unless it defines a Koobiq animation use. Mark deprecated source, reduced-motion overrides, and browser-specific workarounds explicitly.
- Exclude React starter-app templates from the component/demo totals: their animated backgrounds are consumer sample-app decoration, not Koobiq component behavior or a docs/dev/Storybook example.
- Audit the current working trees as supplied, rather than committed `HEAD` alone. Record each repository's branch and `HEAD` hash, and disclose any dirty animation-relevant source that changes a registry row.
- Distinguish CSS animation/transition delay from interaction delay before a trigger opens or closes (for example a tooltip or submenu). Record both when present, but do not count interaction delay as CSS `animation-delay`.
- Count one effect site once even when its CSS transition lists multiple properties. Also record the animated properties and the number of direct references to shared timing variables so the two metrics remain distinguishable.
- Preserve the source repositories' existing changes; add only the design and deliverable files named below.

## Approaches considered

1. **Production component source only.** This keeps the report small and focuses on code that would consume shared motion variables, but omits custom animation use in examples and dev tools. Not selected because the request asks where animations are used across the design system.
2. **Production source plus separately counted examples and demos.** This gives complete practical coverage while keeping the production totals actionable. Selected.
3. **One flat count across the full workspaces, including tests and generated code.** This would mix fixtures and repeated test styles with shipped behavior and would make the totals hard to use for standardization. Not selected.

## Inventory rules

- Use the requested duration guidance as candidate buckets: Micro (100–150 ms), Transition (150–200 ms), and Press (100 ms). Where the ranges overlap at 150 ms, classify by interaction purpose and flag ambiguous cases instead of silently choosing a bucket.
- Compare current behavior with the proposed curves: Standard `cubic-bezier(.2, 0, .38, .9)`, Enter `cubic-bezier(0, 0, .38, .9)`, and Exit `cubic-bezier(.2, 0, 1, .9)`. Record the current curve verbatim and propose a mapping only when the motion purpose supports it.
- Derive candidate delay tokens from repeated CSS delays and trigger delays found in source, keeping those two delay types semantically separate. Do not invent a shared value where the audit shows no useful repetition.
- Use the provisional naming families `--kbq-animation-duration-*`, `--kbq-animation-delay-*`, and `--kbq-animation-easing-*` in the report; the audit will determine which semantic variants and values are warranted.
- Keep repeating loading animations, consumer-configurable durations, special platform workarounds, and other cases that do not fit these buckets visible as exceptions.
- Include counts by framework, component, exact duration, delay kind/value, timing function, and named keyframe. The report will state how each count is defined.
- Provide source links with repository-relative paths and line numbers where available. React links point to the sibling `react-components` repository.

## Deliverables and placement

- `reports/DS-5616-animation-inventory.md` — Russian summary, methodology, current patterns, counts, candidate mappings, and exception notes.
- `reports/DS-5616-animation-registry.csv` — one row per effect site, with source location, all timing fields, and candidate duration/delay/easing tokens.
- This design document lives at `docs/superpowers/specs/2026-11-27-ds-5616-animation-inventory-design.md` for review before the report is built.

The report and registry will be created in the supplied `angular-components` checkout because this is the task's working repository. The React code remains in its own repository and will be referenced by repo-relative paths. No source changes or commits are part of this phase.

The current Angular checkout is branch `fix/DS-5577-top-bar-title` at `8f8b2054921a491282523ff6565ac3e82b734244`; it has an uncommitted skeleton stylesheet change from `mask-position` to `background-position`, while duration and easing are unchanged. The inventory will describe the working-tree property and note the dirty source. The React checkout is branch `feat/DS-5258-form-field-label-color` at `43a47f6787153bac6d03ec49f7e942c52f437656`; its untracked changelog directory does not affect animation source. The shared-token context was checked at `design-tokens` branch `feat/DS-5873-shadow-layers`, commit `24f1a064474bf627a101effdc56e3c5dc45c74d5`.

## Remaining implementation choices

- When an effect has a dynamic or consumer-provided timing, record the default plus the customization point and its source; do not infer a single runtime value beyond the default.
- When reduced motion disables an effect, document the override alongside the animated effect rather than counting the override as a separate effect.
- Interpret the purpose from the component's behavior and source comments; mark uncertain intent as an inference in the report.
