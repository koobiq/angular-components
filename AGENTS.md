# AGENTS.md

> Context file for AI agents working in this repository.

## Getting Started

Use the Node.js version specified in [.nvmrc](.nvmrc); CI installs from the same file.

Use yarn as the package manager. Yarn 4 is checked in under `.yarn/releases` and uses the `node-modules` linker. Install dependencies with:

```bash
yarn install
```

`postinstall` compiles the custom Angular builder in `tools/builders` that every library build goes through.

Setup git hooks:

```bash
npx husky
```

The hooks run `lint-staged` before each commit (prettier, stylelint and eslint with `--fix`, cspell on Markdown) and `commitlint` on the commit message.

## Common Commands

### Build

Libraries are built by the custom `@koobiq/builders:packager` builder around ng-packagr. It replaces `{{VERSION}}` and `{{NG_VERSION}}` in the package manifests (and `{{VERSION}}` in `packages/components/core/version.ts`); `{{NG_VERSION}}` comes from `requiredAngularVersion` in the root `package.json`. Never hardcode a version in those files.

The docs app resolves `@koobiq/*` from `dist/` (see `apps/docs/tsconfig.app.json`), so rebuild the libraries before `docs:build`, and again after changing a component you want to see on the site. `yarn run docs` runs the whole chain in the right order.

`docs:build`, `ssr:build` and the dev-e2e build behind `serve:e2e` fail on any builder warning (`tools/build-strict.mjs`). Fix the cause, or silence an expected warning where it comes from: `allowedCommonJsDependencies` in `angular.json` for the package the warning names, the budgets, `stylePreprocessorOptions.sass.silenceDeprecations`. Angular's extended diagnostics are errors (`extendedDiagnostics.defaultCategory` in `tsconfig.angular.json`); a tsconfig that declares its own `extendedDiagnostics` repeats it.

The Angular CLI cache (`.angular/cache`) is on locally and off in CI; `yarn run clean` empties it. Every published Angular library sets `"incremental": false` in its `tsconfig.lib.json`, or its typings would depend on the cache.

### Development

```bash
yarn run "dev:<COMPONENT_NAME>" # Start dev server for specific component on http://localhost:3003 (e.g., yarn run dev:button)
yarn run dev:all                # Every component in one app
yarn run dev:e2e                # The e2e app on http://localhost:4200 with navigation and source maps
yarn run serve:e2e              # Build dev-e2e in its production configuration and serve dist/e2e/browser — what Playwright starts (builds once; restart it after a change)
yarn run ssr:dev                # SSR dev app; `ssr:build` is what CI runs to prove the library renders on the server
yarn run docs-next:dev          # The unified docs site on http://localhost:4310
tools/worktree-dev.sh [port]    # The same from a git worktree, which has no dependencies or dist of its own: links them from the main checkout
```

A dev app lives in `packages/components-dev/<name>/` (`main.ts`, `module.ts`, `template.html`, `styles.scss`) and usually embeds the component's docs examples module and its `e2e.ts` scenarios.

### Testing

There are two types of test files per component:

- `*.spec.ts` — Vitest unit tests
- `*.playwright-spec.ts` — Playwright E2E / visual regression tests

```bash
npx vitest run "<TEST_PATH_PATTERN>" # Run specific tests (e.g., npx vitest run packages/components/button/button.component.spec.ts)
npx vitest run "<TEST_PATH_PATTERN>" -t "<test name pattern>"
npx playwright test "<TEST_PATH_PATTERN>" # Run specific E2E tests (e.g., npx playwright test packages/components/button/e2e.playwright-spec.ts)

# Screenshots differ across operating systems — always use Docker for anything visual:
yarn run e2e:docker                                                                    # Run E2E tests in Docker (matches CI)
yarn run e2e:docker:update-snapshots                                                   # Run E2E tests in Docker and update the baselines
yarn run e2e:docker yarn playwright test packages/components/select -g "single select" # One spec inside the container
```

How specs are written and how screenshots stay stable is in [unit-tests.md](.claude/rules/unit-tests.md) and [e2e.md](.claude/rules/e2e.md).

### Linting

```bash
yarn run eslint:fix && yarn run stylelint:fix && yarn run prettier:fix # Auto-fix all
```

CI runs ESLint and stylelint with `--max-warnings=0`, so a warning fails the build. Formatting is prettier with 120 columns, 4-space indent, single quotes and no trailing commas, plus the `multiline-arrays` and `sh` plugins — let it break arrays rather than fighting it. Imports are up to ESLint (`tools/eslint/imports.ts`): `--fix` sorts imports into one block (`node:`, `@angular/*`, the other packages, `@koobiq/*`, relative paths) and re-exports, adds `type` to an import used as a type only, and removes the unused imports, and `import-x/no-cycle` fails on a cycle between modules. The `sh` plugin formats shell scripts, the Dockerfile, husky hooks, ignore files and the shell snippets in Markdown. Quote placeholders in those snippets (`--project "<your project>"`): unquoted, `<` and `>` are redirects, and the plugin either rewrites the command or silently skips the block.

## CI Gates

Every pull request runs these workflows:

| Workflow                          | What it runs                                                                                                                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linters                           | `cspell`, `prettier`, `stylelint --max-warnings=0`, `eslint --max-warnings=0`, `check-peer-deps`, `check-e2e-types`, `check-spec-types`, `check-tokens-data`, `check-examples-l10n`, `check-docs-pages` |
| Action lint                       | `actionlint` checks workflows, and `zizmor` audits workflows and local actions for security issues. See [local commands](docs/guides/07-linting.md#action-lint)                                         |
| Unit tests                        | `unit:all` (the `angular` and `node` Vitest projects)                                                                                                                                                   |
| MCP                               | `build:mcp` on its own (needs no `@koobiq/components` build), `check-mcp-data` and `unit:mcp`                                                                                                           |
| E2E tests                         | `e2e:docker` (component screenshots) and `e2e:docs` (docs smoke)                                                                                                                                        |
| API                               | build the packages, then `check-typings`, `check-api`, `check-public-api-any`, `docs:api-gen`, `check-api-docs`, `check-llms` and `check-skills`                                                        |
| Build                             | build the packages, `check-npm-resolution` (npm rejects peer conflicts that Yarn only warns about), build the docs and `ssr:build`, both fail on a warning                                              |
| Commitlint                        | the PR **title** must be a valid conventional commit — it becomes the squash commit and drives the release-notes label                                                                                  |
| License validation, Audit, CodeQL | `validate:license`, `yarn npm audit` (exceptions live in `.yarnrc.yml`, each with a justification), CodeQL                                                                                              |

A docs preview is deployed to Firebase for pull requests opened from this repository.

A pull request that conflicts with `main` gets no check runs at all: rebase it rather than waiting. When CI fails on a file the branch did not change, look at `main`'s own runs first: pull requests merge on old green checks, so `main` can be red.

## Architecture Notes

The details of each area live in the rule files listed under [Agent Rules](#agent-rules).

### Library packaging

- `@koobiq/components` has an empty root barrel; consumers import from `@koobiq/components/<name>`. `core` is the shared entry point: common behaviors (`disabled`, `color`, `tabindex`, `error-state`), a11y, keycodes, datetime and formatters, forms, locales, overlay helpers (panel width and height resolvers, scroll strategies), the pop-up base classes, option and selection models, theme configuration and stores, the testing helpers, utils and validators.
- An export that exists for the library's own entry points rather than for consumers, such as a token that wires two components together or a helper or constant the components share, gets `@docs-private`, so that the API tab and the files for agents show only what a consumer uses; the tab of `core` also has to stay under the 750 records per page that the site search indexes. A declaration that a docs example or a dev app uses is public and stays on the tab; a mention on an MDX page alone does not keep it there. A published declaration stays in the typings, since `@internal` breaks whoever imports it; `@internal` is for a new declaration used only inside its own entry point (see [components.md](.claude/rules/components.md)).
- Supported release lines: `main` is `21.x`; `20.4.x` (the 20 line), `19.x` and `18.x` have their own branches and receive backports. Releases are cut by maintainers with `yarn run release:stage:commit`; the tag push publishes the packages listed under `release.packages` in the root `package.json` (see `docs/guides/05-releasing-packages.md`). A maintenance branch runs push CI from its own copies of the workflows, so it is added to `push.branches` on that branch, not on `main`.

### SSR

- Use `KBQ_WINDOW` from `@koobiq/components/core` and Angular's `DOCUMENT` instead of browser globals in every file where ESLint keeps `no-restricted-globals` on — the library, the docs app and its live examples — not only in code that runs on the server: a browser-only callback is no exception. Specs and E2E code are exempt.

## Conventions

- When adding a component, follow the [registration checklist](docs/guides/01-contribution-checklist.md#registering-a-new-component) even if the change only touches configuration or navigation.
- When changing a published API, follow the [API guard workflow](.claude/rules/api-guard.md).

- Commits and PR titles follow `type(scope): subject` (conventional commits, header at most 120 characters). Scopes are the directory names under `apps/` and `packages/components/` plus `components`, `experimental`, `schematics`, `cli`, `mcp`, `skills`, `e2e`, `examples`, `dev`, `deps`, `deps-dev` and the rest of the list in the commitlint config at the repo root. Tracker references go in the subject as `(#DS-1234)`, for example `fix(select): panel scrolling in Safari (#DS-3299)`.
- Public symbols are prefixed `Kbq` (classes, enums, interfaces), `kbq` (functions, directive attributes, CSS classes) or `KBQ_` (injection tokens); selectors are `kbq-<name>` or `[kbq-<name>]`.
- Code comments and commit messages are written in English; user-facing documentation exists in English and Russian.
- Fill the PR template: summary, list of notable changes, what reviewers should focus on.
- Do not name a branch `test/<name>`: origin has a plain `test` branch, so git rejects the push of a nested ref.
- After a rebase, check what git merges silently: a `####` subsection of `docs/guides/migration.{en,ru}.mdx` still sits under its own `###` step (the look-alike subsections of another step match as context), and no `var()` is left pointing at a token that upstream removed.

## Agent Rules

- This file holds what applies to any task. A rule about some files only goes to `.claude/rules/<topic>.md`, with the globs it covers in a `paths` frontmatter list: Claude Code loads it once it reads or edits a matching file, so it costs no context before.
- List each rule file in the table below with a plain Markdown link, so that agents that read only this file can open it. An `@` import would load the file at startup.
- A rule a linter can check goes to its config (`eslint.config.ts`, `stylelint.config.ts`, the commitlint config, cspell); the text keeps only the reason.
- Write rules in English, one per bullet, each with its reason, and keep every rule in one place.
- Claude Code reads this file natively from version 2.1.277 and stops doing so as soon as a `CLAUDE.md` or `CLAUDE.local.md` exists in the repository or a directory above it: add neither here, and keep personal notes in `~/.claude/CLAUDE.md`, which does not count.

| Rule file                                              | Applies to                                                                       |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| [components.md](.claude/rules/components.md)           | Angular TS/HTML, packaging, typings, JSDoc, `scrollChanges`, and `LiveAnnouncer` |
| [overlays.md](.claude/rules/overlays.md)               | Overlays, panels, lists and selection models                                     |
| [styles.md](.claude/rules/styles.md)                   | SCSS and theming                                                                 |
| [unit-tests.md](.claude/rules/unit-tests.md)           | Vitest specs                                                                     |
| [e2e.md](.claude/rules/e2e.md)                         | `e2e.ts` scenarios, Playwright specs and baselines                               |
| [docs.md](.claude/rules/docs.md)                       | MDX pages, the docs app and its pipeline                                         |
| [docs-examples.md](.claude/rules/docs-examples.md)     | Docs examples and dev apps                                                       |
| [api-guard.md](.claude/rules/api-guard.md)             | Public API snapshots, typings and ratchets                                       |
| [generated-files.md](.claude/rules/generated-files.md) | Committed generated files and how to regenerate them                             |
| [schematics.md](.claude/rules/schematics.md)           | `ng add` and `ng update` migrations                                              |
| [deps.md](.claude/rules/deps.md)                       | Dependencies, patches, tsconfigs and licenses                                    |
| [release.md](.claude/rules/release.md)                 | Release CLI                                                                      |
| [adapters.md](.claude/rules/adapters.md)               | Luxon and Moment date adapters                                                   |

## Best Practices

<!-- Adapted from Angular team recommendations: https://v20.angular.dev/assets/context/best-practices.md -->

You are an expert in TypeScript, Angular, and scalable web application development.

### TypeScript Best Practices

- `tsconfig.strict.json` holds the type-checking strictness: `strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `noPropertyAccessFromIndexSignature`, `noUncheckedSideEffectImports` and no unused locals, parameters, unreachable code or labels. The root `tsconfig.json`, and every project that extends it, gets it through `tsconfig.angular.json`, the strictness of the Angular compiler. A Node tool that ts-node has to type-check when it runs extends `tsconfig.strict.json` directly, since ts-node inherits the root's `transpileOnly` along `extends`: `tools/api-extractor`, `tools/api-gen`, `tools/docs-pages`, `tools/llms`, `tools/skills` and the scripts directly under `tools/` use the root config and run unchecked, each passing `--project ./tsconfig.json` because ts-node searches for a tsconfig from the entry file's folder and would otherwise load the editor stub `tools/tsconfig.json`, and `packages/cli` and `packages/mcp` set their own options. Rely on inference where the type is obvious
- `tsconfig.spec.json` and `tsconfig.playwright-spec.json` turn `noUncheckedIndexedAccess` and `strictPropertyInitialization` off: a spec fails right away on a missing item or field, so both checks would only add `!` all over it. The project configs leave the specs out, and `packages/tsconfig.json`, `apps/tsconfig.json` (plus `tools/tsconfig.json` for unit specs) lead the editor to those configs
- An indexed access gives `T | undefined`: take `for...of`, `.entries()`, destructuring with a check, an early return or `?.`. `!` goes only next to the check of the length or index that the compiler does not see, since it is otherwise the same `undefined` at runtime
- A private field that may stay unset is optional (`?:`), so that the compiler makes every read of it handle `undefined`
- A field says what it holds: an initializer of its type where "not set yet" behaves like that value, a constructor parameter for data a class is created with, `abstract` for a member a subclass provides, otherwise `T | undefined` with every read handling it. ESLint rejects `!` on a field of the library: the typings would promise a value that is `undefined` until something sets it
- A change to the declared type of a public or protected member changes the published typings, which `check-api` shows, and ships with an `ng update` migration, a warn-only one when no rewrite is safe. A parameter that was implicitly `any` is typed with what it receives
- Avoid `any`, and use `unknown` for a value of uncertain type — but not in published declarations: `check-public-api-any` counts both and fails when a package's count grows, so give new public members concrete or generic types
- Prefer `readonly` where appropriate (e.g., signals, injections)
- Use `protected` for template bindings

### Angular Best Practices

- Components and directives are standalone; each entry point's `Kbq<Name>Module` only re-exports them for NgModule consumers
- Don't write `standalone: true` in Angular decorators; it has been the default since Angular 19
- Use signals for state management
- Put host bindings and listeners in the `host` object of the `@Component` or `@Directive` decorator, not in `@HostBinding` / `@HostListener`
- Use `NgOptimizedImage` for all static images (does not work for inline base64 images).

### Accessibility Requirements

- Components, docs examples and the docs site must pass all AXE checks and meet WCAG AA, including focus management, color contrast, and ARIA attributes.

### Components

- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Set `changeDetection: ChangeDetectionStrategy.OnPush` in `@Component` decorator
- Prefer inline templates for small components
- Form controls are used with both reactive and template-driven forms, and the docs examples show both
- Use `class` bindings instead of `ngClass`
- Use `style` bindings instead of `ngStyle`
- When using external templates/styles, use paths relative to the component TS file.
- When a projected child depends on its host component, inject a narrow `InjectionToken` scoped to the members it uses, not the host's concrete class.

### Form Validation

- Use `ErrorStateMatcher` to control **when** errors are shown

### Templates

- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

### Services

- Use the `providedIn: 'root'` option for singleton services
- Use the `inject()` function instead of constructor injection

### Comments

- Prefer clear naming and structure over comments. Add concise comments only to explain non-obvious rationale or constraints; never restate the code
- Use `/** JSDoc */` for user-facing public API documentation and `//` for implementation comments. Omit details apparent from names, types, or signatures
- Keep one comment block over a declaration rather than stacking a `//` note on its `/** */`, which reads as two unrelated comments: merge the note into the JSDoc when the declaration is hidden with `@docs-private` or `@internal`, and move it next to the code it explains when the JSDoc is public documentation. A TODO stays a `//` comment either way: the published typings carry JSDoc into every consumer's editor
- Don't commit commented-out code or comments describing change history
- Update or remove comments that become outdated because of your changes
