# Testing

## Unit tests

Unit tests check individual modules and components of the application in isolation. They are run using
[Vitest](https://vitest.dev/).

### Setup

```bash
yarn install
```

### Available commands

```bash
yarn run unit:all
yarn run unit:components
yarn run unit:components-experimental
yarn run unit:angular-moment-adapter
yarn run unit:angular-luxon-adapter
yarn run unit:schematics
yarn run unit:cli
yarn run unit:koobiq-docs
yarn run unit:tools
```

Vitest compiles the specs without type-checking them. Run the type check with:

```bash
yarn run check-spec-types
```

## E2E tests

E2E (end-to-end) tests check the application as a whole, simulating user interactions. They are run using
[Playwright](https://playwright.dev/).

### Setup

```bash
yarn install
yarn run e2e:setup
```

### Available commands

```bash
yarn run e2e:components
```

The suite brings its own server: `tools/e2e/serve.mjs` builds `dev-e2e` in its production
configuration and serves the output as static files. That build happens once, at startup, and a
server already listening on 4200 is reused exactly as it is — so a standing `yarn run serve:e2e`, or
one left behind by another checkout, has to be restarted after any change it serves. `ng serve`
watched; this does not. The build goes through `tools/build-strict.mjs`, so a builder warning fails
it the same way an error does.

The documentation site has its own smoke suite. It runs against the prerendered build, so that has to
exist first:

```bash
yarn run docs:build
yarn run e2e:docs
```

### Visual regression tests and Docker

The screenshot baselines committed under `__screenshots__` are compared with `threshold: 0` and carry
no platform suffix, so they are tied to one operating system and one browser build. Running the suite
natively on Windows or macOS compares your machine's font rasterization against Linux bytes and fails
regardless of whether anything actually changed.

Run anything visual in Docker instead. The image is built from the Playwright release matching
`@playwright/test` in `package.json`, which is what CI runs too:

```bash
yarn run e2e:docker
```

To accept intentional visual changes, regenerate the baselines the same way and commit the result:

```bash
yarn run e2e:docker:update-snapshots
```

Arguments are passed through, replacing the container's command — for example, to run one component:

```bash
yarn run e2e:docker yarn playwright test packages/components/button
```

The container always runs with `CI=true`, so that Playwright behaves the way it does on the runner.
The consequence that matters when debugging inside it is that `test.only` is rejected outright
rather than honoured (`forbidOnly`). Retries are not one of the differences — they are 0 in the
container, on the runner and locally alike, see Retries below. Narrow a run with a path and `-g`
instead of `test.only`:

```bash
yarn run e2e:docker yarn playwright test packages/components/select -g "single select"
```

Requires Docker with Compose v2. On Windows carrying Docker Engine inside WSL rather than Docker
Desktop, `docker.exe` is often missing from the Windows PATH altogether — the Linux binary cannot be
projected onto it — but the wrapper also falls back to WSL when a `docker.exe` is present yet broken
(no Compose v2 plugin, a stale install). Either way it forwards the run through `wsl.exe` and
translates the paths it passes, so the commands above work unchanged from PowerShell. It looks for
Docker inside WSL's default distribution; set `WSL_DISTRIBUTION` to a distribution name if Docker
lives elsewhere. That check only confirms the CLI and Compose v2 plugin are present, not that the
daemon itself is reachable — a stopped daemon, or a WSL user outside the `docker` group, still
surfaces later, when the actual `docker compose run` fails.

### Retries

A test that passes on a retry is reported as flaky and does not fail the run, which means a suite
can be reliably green and still be unreliable. Retries are therefore 0 everywhere — locally, in the
container and on the runner: an unstable test fails the run and gets named instead of absorbed.

Set `PLAYWRIGHT_RETRIES` when a run has to be nursed through a known flake:

```bash
PLAYWRIGHT_RETRIES=2 yarn run e2e:docker
```

Repeating each test is what turns a single red run into evidence, since one failure on its own does
not distinguish a flake from a regression. Traces come with the failure — the config records them
`retain-on-failure` — so there is nothing extra to pass:

```bash
node tools/e2e/run.js yarn playwright test packages/components --repeat-each=5
```

A failure leaves its trace at `test-results/<test-dir>/trace.zip` — copied out of the container at
the end of a Docker run, so that reaches it too — and the report embeds a copy. Open either:

```bash
npx playwright show-trace "test-results/<test-dir>/trace.zip"
npx playwright show-report # the same traces, per failed test
```

The trace carries the DOM snapshots, the network log and the action log, which is what separates
"the wait resolved a frame early" from "the pixels really changed". The screencast is turned off
in the config — the pixels are already attached as `-actual.png`, `-expected.png` and `-diff.png`.

On PowerShell the assignment is separate: `$env:PLAYWRIGHT_RETRIES = '2'; yarn run e2e:docker`.

The `E2E tests` workflow takes the same value as a `retries` input through `workflow_dispatch`.

### Burn-in on pull requests

After the full run, the `tests` job of a pull request runs again the specs the change adds, edits or
reaches through its component, so a test that passes only most of the time fails on the pull request
that brings it. `tools/e2e/changed-specs.mjs` picks them and how many times over: ten for up to five
specs, three for up to twenty, twice beyond that. The same selection locally, from what the branch has
committed since `origin/main` — the guard keeps an empty selection from running the whole suite:

```bash
out=$(node tools/e2e/changed-specs.mjs)
specs=$(echo "$out" | sed -n 's/^specs=//p')
[ -n "$specs" ] && node tools/e2e/run.js yarn playwright test $specs --repeat-each="$(echo "$out" | sed -n 's/^repeat=//p')"
```

The unit tests have no burn-in: they have not flaked on CI. Locally they time out under load
instead — the first test of a file pays its cold start — which is why `testTimeout` is 10 seconds
there and 2 seconds on CI.

[e2e-flakiness.md](../e2e-flakiness.md) records what the first run at zero retries found: the
mechanisms behind each flake the suite had, and which ones remain unexplained.

[e2e-performance.md](../e2e-performance.md) records where the time of a test goes: why the e2e app
is served minified and without source maps, and what a page load costs with tracing on.

### Worker count

A container reports every core on the host, and Playwright sizes its worker pool from that. The
compose file defaults to `50%` of them: measured on a 64-thread machine, the suite stops getting
faster at 32 workers (66–72 s for the test phase against 132 s at 8), while 48 and 64 only raise
the per-test latency and bring back the contention flakes recorded in
[e2e-flakiness.md](../e2e-flakiness.md). Override it when a machine wants something different — a
number or a percentage:

```bash
PLAYWRIGHT_WORKERS=16 yarn run e2e:docker
```

Two more things the image does for speed, both measured in [e2e-performance.md](../e2e-performance.md):
the production build of the e2e app is a cached image layer, so a run that changed only specs, docs
pages or baselines does not build it again; and Playwright writes `test-results` and
`playwright-report` inside the container, which the entrypoint copies onto the host once the run
ends. It empties both host directories before the run as well, so what is in them always belongs to
the last run that produced anything.

Baselines can also be regenerated without a local Docker install by commenting `/approve-snapshots`
on a pull request. The branch has to be up to date with its base: the E2E run compares the
screenshots on the merge with the base, so the workflow answers a branch that is behind with a
request to rebase instead of committing baselines of a tree that run never renders.

## Test ids

Library-owned internal elements carry `data-testid` attributes with the default prefix `kbq`: for example,
`kbq-tabs-next` on the next-page control of the tab header. Consumer content and host elements are not marked;
add your own `data-testid` there when a test needs to find them.

Override the prefix for a component instance or any wrapper with the `kbqTestIdPrefix` directive:

```html
<kbq-tab-group kbqTestIdPrefix="orders">...</kbq-tab-group>
```

All internal markers under it lose the `kbq` prefix in favour of `orders` (`orders-tabs-next`). An empty
prefix removes it entirely. Nested directives use the nearest prefix. For an application-wide prefix, provide
`kbqTestIdPrefixProvider('app')` in the root injector.

The suffix identifies the element's role, never its text, class or index. Repeated elements (tabs, nodes,
options) share a suffix; locate a concrete one through its accessible role and name, the component host, or a
prefix. Values are a stable test contract: renaming a suffix breaks consumer tests even though it is not part
of the typed public API.

### Catalog

| Component           | Suffix                                                                                                                                                                                                                                                         | Element                                                |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| tabs                | `tabs-previous`                                                                                                                                                                                                                                                | previous-page control of the tab header                |
| tabs                | `tabs-next`                                                                                                                                                                                                                                                    | next-page control of the tab header                    |
| tabs                | `tabs-scroll-container`                                                                                                                                                                                                                                        | scroll container of the tab header                     |
| tabs                | `tabs-body`                                                                                                                                                                                                                                                    | content container of an active tab                     |
| tab nav bar         | `tab-nav-bar-previous`                                                                                                                                                                                                                                         | previous-page control                                  |
| tab nav bar         | `tab-nav-bar-next`                                                                                                                                                                                                                                             | next-page control                                      |
| tab nav bar         | `tab-nav-bar-scroll-container`                                                                                                                                                                                                                                 | scroll container                                       |
| notification center | `notification-item`                                                                                                                                                                                                                                            | notification row                                       |
| actions panel       | `actions-panel-container`                                                                                                                                                                                                                                      | dialog container                                       |
| actions panel       | `actions-panel-close-button`                                                                                                                                                                                                                                   | built-in close button                                  |
| autocomplete        | `autocomplete-panel`                                                                                                                                                                                                                                           | overlay panel                                          |
| autocomplete        | `autocomplete-listbox`                                                                                                                                                                                                                                         | options list                                           |
| breadcrumbs         | `breadcrumbs-expand`                                                                                                                                                                                                                                           | overflow expand/collapse button                        |
| dropdown            | `dropdown-panel`                                                                                                                                                                                                                                               | overlay panel                                          |
| list                | `list-select-all`                                                                                                                                                                                                                                              | built-in select-all row                                |
| modal               | `modal-container`                                                                                                                                                                                                                                              | dialog panel                                           |
| modal               | `modal-backdrop`                                                                                                                                                                                                                                               | dialog mask                                            |
| modal               | `modal-close-button`                                                                                                                                                                                                                                           | header close button                                    |
| modal               | `modal-footer-button`                                                                                                                                                                                                                                          | predefined footer button                               |
| modal               | `modal-ok-button`, `modal-cancel-button`                                                                                                                                                                                                                       | predefined OK and Cancel buttons                       |
| navbar              | `navbar-more-trigger`                                                                                                                                                                                                                                          | overflow «More» trigger                                |
| navbar              | `navbar-toggle`                                                                                                                                                                                                                                                | vertical navbar toggle                                 |
| notification center | `notification-center-silent-mode-toggle`                                                                                                                                                                                                                       | silent mode toggle                                     |
| notification center | `notification-center-remove-all-button`                                                                                                                                                                                                                        | remove-all button                                      |
| notification center | `notification-center-close-button`                                                                                                                                                                                                                             | panel close button                                     |
| notification center | `notification-center-status`                                                                                                                                                                                                                                   | panel status                                           |
| notification center | `notification-center-container`                                                                                                                                                                                                                                | panel container                                        |
| notification center | `notification-center-group`                                                                                                                                                                                                                                    | notification group                                     |
| notification center | `notification-center-remove-group-button`                                                                                                                                                                                                                      | group remove button                                    |
| notification center | `notification-center-empty`                                                                                                                                                                                                                                    | empty state                                            |
| notification center | `notification-center-load-more`                                                                                                                                                                                                                                | load-more button                                       |
| notification center | `notification-center-load-more-error`                                                                                                                                                                                                                          | load-more error                                        |
| notification center | `notification-center-load-more-retry-button`                                                                                                                                                                                                                   | load-more retry button                                 |
| notification center | `notification-center-loader`                                                                                                                                                                                                                                   | loader                                                 |
| notification center | `notification-center-error`                                                                                                                                                                                                                                    | error state                                            |
| notification center | `notification-center-reload-button`                                                                                                                                                                                                                            | reload button                                          |
| notification center | `notification-center-show-notifications-button`                                                                                                                                                                                                                | show-notifications button                              |
| notification center | `notification-center-do-not-disturb-button`                                                                                                                                                                                                                    | do-not-disturb button                                  |
| notification center | `notification-item-title`                                                                                                                                                                                                                                      | notification row title                                 |
| notification center | `notification-item-time`, `notification-item-time-value`                                                                                                                                                                                                       | notification row time                                  |
| notification center | `notification-item-remove-button`                                                                                                                                                                                                                              | notification row remove button                         |
| popover             | `popover-panel`                                                                                                                                                                                                                                                | panel root                                             |
| popover             | `popover-close-button`                                                                                                                                                                                                                                         | built-in close button                                  |
| popover             | `popover-confirm-panel`                                                                                                                                                                                                                                        | confirmation panel root                                |
| popover             | `popover-confirm-button`, `popover-confirm-cancel-button`                                                                                                                                                                                                      | confirmation actions                                   |
| select              | `select-trigger`                                                                                                                                                                                                                                               | trigger wrapper                                        |
| select              | `select-panel`                                                                                                                                                                                                                                                 | overlay panel                                          |
| select              | `select-search`                                                                                                                                                                                                                                                | search container                                       |
| select              | `select-listbox`                                                                                                                                                                                                                                               | options list                                           |
| select              | `select-select-all`                                                                                                                                                                                                                                            | built-in select-all row                                |
| toast               | `toast-container`                                                                                                                                                                                                                                              | toast container                                        |
| toast               | `toast-close-button`                                                                                                                                                                                                                                           | built-in close button                                  |
| tooltip             | `tooltip-panel`                                                                                                                                                                                                                                                | tooltip panel                                          |
| datepicker          | `datepicker-calendar`                                                                                                                                                                                                                                          | calendar panel                                         |
| datepicker          | `datepicker-month-select`, `datepicker-year-select`                                                                                                                                                                                                            | calendar header selects                                |
| datepicker          | `datepicker-prev-month`, `datepicker-next-month`, `datepicker-today`                                                                                                                                                                                           | calendar navigation controls                           |
| datepicker          | `datepicker-month-view`                                                                                                                                                                                                                                        | day grid                                               |
| datetime            | `datetime-date-input`, `datetime-time-input`                                                                                                                                                                                                                   | internal date and time inputs                          |
| time range          | `time-range-trigger`                                                                                                                                                                                                                                           | trigger                                                |
| time range          | `time-range-editor`                                                                                                                                                                                                                                            | editor panel                                           |
| time range          | `time-range-apply`, `time-range-cancel`                                                                                                                                                                                                                        | editor footer actions                                  |
| time range          | `time-range-editor-presets`                                                                                                                                                                                                                                    | preset group                                           |
| time range          | `time-range-editor-range`                                                                                                                                                                                                                                      | manual range container                                 |
| time range          | `time-range-editor-from-time`, `time-range-editor-from-date`                                                                                                                                                                                                   | range start fields                                     |
| time range          | `time-range-editor-to-time`, `time-range-editor-to-date`                                                                                                                                                                                                       | range end fields                                       |
| time range          | `time-range-editor-from-date-toggle`, `time-range-editor-to-date-toggle`                                                                                                                                                                                       | datepicker toggles                                     |
| filter bar          | `filter-bar-filters-button`                                                                                                                                                                                                                                    | saved-filter trigger                                   |
| filter bar          | `filter-bar-filters-save-new-button`                                                                                                                                                                                                                           | save-new-filter action                                 |
| filter bar          | `filter-bar-filters-actions-button`                                                                                                                                                                                                                            | filter actions trigger                                 |
| filter bar          | `filter-bar-filters-search-input`                                                                                                                                                                                                                              | saved-filter search                                    |
| filter bar          | `filter-bar-save-popover-error`, `filter-bar-save-popover-name-input`                                                                                                                                                                                          | save popover error and name input                      |
| filter bar          | `filter-bar-save-popover-save-button`, `filter-bar-save-popover-cancel-button`                                                                                                                                                                                 | save popover actions                                   |
| filter bar          | `filter-bar-reset-button`                                                                                                                                                                                                                                      | reset button                                           |
| filter bar          | `filter-bar-refresher-refresh`, `filter-bar-refresher-settings`                                                                                                                                                                                                | refresher controls                                     |
| filter bar          | `filter-bar-pipe-add-button`                                                                                                                                                                                                                                   | pipe-add button                                        |
| filter bar          | `filter-bar-pipe-remove-button`                                                                                                                                                                                                                                | pipe clear/remove button                               |
| filter bar          | `filter-bar-pipe-select-button`, `filter-bar-pipe-select-search`                                                                                                                                                                                               | select pipe trigger and search                         |
| filter bar          | `filter-bar-pipe-multi-select-button`, `filter-bar-pipe-multi-select-search`                                                                                                                                                                                   | multi-select pipe trigger and search                   |
| filter bar          | `filter-bar-pipe-tree-select-button`, `filter-bar-pipe-tree-select-search`                                                                                                                                                                                     | tree-select pipe trigger and search                    |
| filter bar          | `filter-bar-pipe-multi-tree-select-button`, `filter-bar-pipe-multi-tree-select-search`                                                                                                                                                                         | multi-tree-select pipe trigger and search              |
| filter bar          | `filter-bar-pipe-date-button`, `filter-bar-pipe-date-back`, `filter-bar-pipe-date-start-input`, `filter-bar-pipe-date-end-input`, `filter-bar-pipe-date-apply`                                                                                                 | date pipe controls                                     |
| filter bar          | `filter-bar-pipe-datetime-button`, `filter-bar-pipe-datetime-back`, `filter-bar-pipe-datetime-start-input`, `filter-bar-pipe-datetime-start-time`, `filter-bar-pipe-datetime-end-input`, `filter-bar-pipe-datetime-end-time`, `filter-bar-pipe-datetime-apply` | datetime pipe controls                                 |
| filter bar          | `filter-bar-pipe-text-button`, `filter-bar-pipe-text-input`, `filter-bar-pipe-text-apply`                                                                                                                                                                      | text pipe controls                                     |
| filter bar          | `filter-bar-pipe-input-control`                                                                                                                                                                                                                                | input pipe control                                     |
| filter bar          | `filter-bar-pipe-readonly-button`                                                                                                                                                                                                                              | readonly pipe button                                   |
| tree                | `tree-selection-select-all-row`                                                                                                                                                                                                                                | internal select-all row                                |
| tree                | `tree-option-checkbox`                                                                                                                                                                                                                                         | internal node checkbox                                 |
| tree select         | `tree-select-trigger`                                                                                                                                                                                                                                          | trigger container                                      |
| tree select         | `tree-select-tag-remove`                                                                                                                                                                                                                                       | tag remove button                                      |
| tree select         | `tree-select-panel`                                                                                                                                                                                                                                            | overlay panel                                          |
| tree select         | `tree-select-options`                                                                                                                                                                                                                                          | options container                                      |
| accordion           | `accordion-content-body`                                                                                                                                                                                                                                       | content container                                      |
| app switcher        | `app-switcher-search-input`                                                                                                                                                                                                                                    | search input                                           |
| app switcher        | `app-switcher-search-results`                                                                                                                                                                                                                                  | search results container                               |
| app switcher        | `app-switcher-empty-search-result`                                                                                                                                                                                                                             | empty-search message                                   |
| app switcher        | `app-switcher-list-item-toggle`                                                                                                                                                                                                                                | group expand/collapse toggle                           |
| content panel       | `content-panel-header-close`                                                                                                                                                                                                                                   | header close button                                    |
| content panel       | `content-panel-body-content`                                                                                                                                                                                                                                   | body content container                                 |
| content panel       | `content-panel-panel`                                                                                                                                                                                                                                          | sliding panel container                                |
| content panel       | `content-panel-resizer`                                                                                                                                                                                                                                        | resize handle                                          |
| file upload         | `file-upload-dropzone`, `file-upload-remove`                                                                                                                                                                                                                   | single-upload drop target and remove button            |
| file upload         | `file-upload-multiple-dropzone`, `file-upload-multiple-remove`                                                                                                                                                                                                 | multiple-upload drop target and per-file remove button |
| file upload         | `file-upload-multiple-dropzone-footer`                                                                                                                                                                                                                         | footer drop target                                     |
| file upload         | `file-upload-input`                                                                                                                                                                                                                                            | library file input                                     |
| file upload         | `file-upload-overlay-content`                                                                                                                                                                                                                                  | full-screen dropzone                                   |
| inline edit         | `inline-edit-view-content`, `inline-edit-focus-anchor`                                                                                                                                                                                                         | view content and keyboard focus anchor                 |
| inline edit         | `inline-edit-panel`, `inline-edit-save`, `inline-edit-cancel`                                                                                                                                                                                                  | edit panel and actions                                 |
| search expandable   | `search-expandable-button`, `search-expandable-input`, `search-expandable-suffix-button`                                                                                                                                                                       | collapsed trigger, input and clear button              |
| sidepanel           | `sidepanel-resizer`, `sidepanel-content`                                                                                                                                                                                                                       | resize handle and content container                    |
| sidepanel           | `sidepanel-header-close`                                                                                                                                                                                                                                       | header close button                                    |
| slider              | `slider-input`                                                                                                                                                                                                                                                 | native range input behind a thumb                      |
| slider              | `slider-mark-label`                                                                                                                                                                                                                                            | clickable mark label                                   |
| slider              | `slider-value-input`                                                                                                                                                                                                                                           | numeric input of the input slider                      |
| splitter            | `splitter-separator`                                                                                                                                                                                                                                           | resize handle                                          |
| tags                | `tags-list-container`                                                                                                                                                                                                                                          | tags list container                                    |
