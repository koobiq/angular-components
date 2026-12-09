# Contribution checklist

Go through this list before you mark a pull request **Ready for review**. Branches, commit messages, review and merge are covered in [CONTRIBUTING.md](../../CONTRIBUTING.md). For a large change, open an issue to discuss it first.

## Tests

- Unit tests (`*.spec.ts`, Vitest) cover the new behavior and the fixed bug.
- A visual change has a scenario in the component's `e2e.ts` and a screenshot test in `e2e.playwright-spec.ts`, with baselines updated in Docker as [Testing](./06-testing.md) describes.
- The examples are checked by hand in Chrome, Firefox and Safari on macOS and in Chrome, Firefox and Edge on Windows.

## Documentation

- A change to behavior or API is described on the component page in both languages: `<name>.en.mdx` and `<name>.ru.mdx`. `yarn run check-docs-pages` fails when their structure differs.
- A new feature has a live example in `packages/docs-examples/components/<name>/`.
- A breaking change ships with an `ng update` migration in `packages/schematics` and a step in the migration guide (`docs/guides/migration.{en,ru}.mdx`), or at least a warning there that points to the manual steps.
- A new numbered guide under `docs/guides/` (contributor documentation, like this one) is English only, with no `.ru` counterpart — unlike the MDX guide pages of the docs site.

## Public API

- After a public API change, build the package and run `yarn run approve-api`, then commit the updated golden files under `tools/public_api_guard/`.
- New public members have a JSDoc description and concrete types instead of `any`. CI counts undocumented members and `any` in the public types and fails when a count changes in either direction: record the new counts with `yarn run approve-api-docs` (after `yarn run docs:api-gen`) and `yarn run approve-public-api-any`.

## Code

- The component passes AXE checks and meets WCAG AA: focus management, color contrast, ARIA attributes.
- Code in `packages/components` uses `KBQ_WINDOW` and `DOCUMENT` instead of browser globals, so it renders on the server.

## Registering a new component

- Add the entry point itself: `ng-package.json` (see [button/ng-package.json](../../packages/components/button/ng-package.json)) pointing at `index.ts`, which re-exports `public-api.ts`. Then add the entry point alias in `tsconfig.json` and the API guard entry in `tools/api-extractor/config.json`.
- Register the `dev-<name>` project in `angular.json` and the `dev:<name>` script in `package.json`.
- Re-export the component's `e2e.ts` from `packages/e2e/scenarios.ts`.
- Add the docs navigation entry in `apps/docs/src/app/structure.ts`, update both `docs/guides/which-component-when.{en,ru}.md` files, and add an examples folder under `packages/docs-examples/components/<name>/`. Regenerate the tracked files these changes feed — `example-module.ts`, `llms.txt`, the sitemap, the prerender routes — as [generated-files.md](../../.claude/rules/generated-files.md) and [docs-examples.md](../../.claude/rules/docs-examples.md) describe.
- Leave the commit scope configuration alone: it derives component scopes from the directory names.
