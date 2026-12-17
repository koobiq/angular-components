---
name: koobiq-angular-upgrade
description: Upgrades an Angular project to a newer version of the Koobiq design system (@koobiq/components) with ng update and resolves migration warnings, build errors and test failures. Use when the user asks to update, upgrade or migrate Koobiq or @koobiq/components, to fix what broke after such an update, or to move code off a deprecated or removed Koobiq API.
license: MIT
compatibility: Upgrades to @koobiq/components 21 or later. Requires the Angular CLI, npm and access to the project's package registry for updates.
---

# Upgrading Koobiq

## Choose the target

1. Check `git status` and the installed versions of `@koobiq/components` and `@angular/core` in `node_modules` or the lockfile. The ranges in `package.json` may cover several releases.
2. For an API replacement alone, skip to **Review and verify**. To finish a previous upgrade, use the installed version as the target, recover the original version from the lockfile diff or migration output and go to **Check manual steps**.
3. Use the version the user requested, or resolve the latest release with `npm view @koobiq/components@latest version`. For a major or minor version, use `npm view "@koobiq/components@<version>" version --json` and pick the highest matching stable version. Keep the exact version as the final target.
4. This skill targets Koobiq 21 and later. Stop if the target is older than 21, would downgrade the project or cannot be resolved. If it is already installed, skip to **Review and verify**.

## Check manual steps

Use only a local copy of the target release's upgrade guide (`docs/guides/migration.en.mdx` or `docs/guides/migration.ru.mdx` in the release source). List the manual changes and standalone schematics that `ng update` skips, in version order, from the original version (exclusive) to the target (inclusive).

If the original version or guide is missing, ask the user for it and mark the range as unverified. Compare the installed `@koobiq/components` package's `schematics/collection.json` with `schematics/migrations.json` to identify standalone schematics. Only apply steps that match the project and version range.

For a previous upgrade, check the diff for steps already applied, complete the remaining steps and skip to **Review and verify**.

## Run the migrations

Start with a clean working tree so you can review the migration diff. Use the project's Angular CLI and package manager. Before leaving the original major, handle any remaining steps for that major. Upgrade one major at a time. For each intermediate major, resolve its latest stable release as above. Use the exact version for the current step as `<target>`.

1. Check `npm view "@koobiq/components@<target>" peerDependencies --json` for the Angular and CDK versions each step requires. Use npm metadata only to resolve versions and compatibility.
2. Run `ng update @koobiq/components@<target>`. To avoid peer conflicts, include each installed date adapter in the same command at the matching version (`@koobiq/angular-luxon-adapter@<target>` or `@koobiq/angular-moment-adapter@<target>`). If Angular needs an upgrade too, include `@angular/core@<major> @angular/cli@<major> @angular/cdk@<major>` in the same command.
3. Keep the migration output. If an update fails, inspect the installed versions and diff before retrying. Resolve dependency conflicts without `--force`. Apply the manual changes and standalone schematics for this step, then review and verify before moving to the next major.

## Review and verify

1. Resolve migration warnings and check any outstanding manual steps, even if the build passes. Review changes to styles, tokens and imports redirected to deprecated entry points.
2. For deprecated or removed APIs, find the replacement in the installed typings, including `@deprecated` notes, and check the surrounding code. Rewrite confirmed usages, including aliased imports, local variables and re-exports, even when no migration ran. Flag ambiguous replacements.
3. Run the project's existing build and tests for the affected code. If the environment blocks the build, check templates with the project's own command or use the local Angular compiler with `-p <project-tsconfig> --noEmit`. Fix regressions introduced by the upgrade.
4. Report unresolved warnings, skipped checks and manual work that remains. Do not report the upgrade as complete while steps are outstanding or unverified.
