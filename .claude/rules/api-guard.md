---
paths:
    - 'packages/{components,components-experimental,angular-luxon-adapter,angular-moment-adapter}/**/{index,public-api}.ts'
    - 'tools/{api-extractor,api-gen,check-public-api-any,check-api-docs,public_api_guard}/**'
---

# Public API guard

After changing a guarded public API, rebuild the affected package and update its API snapshot. The guard checks the entry points listed in `tools/api-extractor/config.json` against the flattened typings in `dist/components/types/koobiq-components-<name>.d.ts` (for example, `scrollbar/deprecated` becomes `koobiq-components-scrollbar-deprecated.d.ts`). A stale `dist/` produces the wrong golden file. Adding JSDoc to a public member also changes its golden file by removing the `(undocumented)` marker.

```bash
yarn run approve-api "components/<name>" # Update one single-level entry point; omit the argument to approve all changes
yarn run check-api                       # Check public API golden files
yarn run check-typings                   # Check dist/ typings with skipLibCheck off
```

For a nested entry point such as `link/deprecated`, run `yarn run approve-api` with no argument: `tools/api-extractor/api-extractor.ts` splits the argument on `/` into exactly a folder and a component, so a third segment is silently dropped and the targeted form cannot name a nested entry point.

Record new counts with `yarn run approve-public-api-any` after removing `any` or `unknown`, and with `yarn run approve-api-docs` after documenting public members. Run `yarn run docs:api-gen` before checking or approving the documentation counts. Both ratchets fail when a count changes in either direction (`yarn run check-public-api-any` and `yarn run check-api-docs`).

For regenerating the agent-facing docs after an API change, see [the docs pipeline](docs.md#pipeline).
