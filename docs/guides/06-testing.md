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
`kbq-tabs-next` on the next-page control of the tab header. Consumer content and elements the consumer owns
are not marked; add your own `data-testid` there when a test needs to find them.

Override the prefix for a component, or for everything rendered from a template under an element, with the
`kbqTestIdPrefix` directive:

```html
<kbq-tab-group kbqTestIdPrefix="orders">...</kbq-tab-group>
```

All internal markers under it swap the `kbq` prefix for `orders` (`orders-tabs-next`). An empty prefix removes
it entirely. Nested directives use the nearest prefix. For an application-wide prefix, provide
`kbqTestIdPrefixProvider('app')` in the root injector.

Overlays opened from a template (popover, tooltip, dropdown, select, datepicker and the rest) inherit the
prefix from their trigger. Overlays opened through root services — `KbqModalService`, `KbqSidepanelService`,
`KbqActionsPanel`, `KbqToastService` and the notification center — do not see a directive around the call
site: they use the root prefix unless the open call receives an `injector` carrying one (the `injector` field
of `KbqModalService.create`, `KbqSidepanelService.open` or `KbqActionsPanel.open` config) or the application
sets a global prefix.

The suffix identifies the element's role, never its text, class or index. Repeated elements (tabs, nodes,
options) share a suffix; locate a concrete one through its accessible role and name, the component host, or a
prefix. Values are a stable test contract: renaming a suffix breaks consumer tests even though it is not part
of the typed public API.
