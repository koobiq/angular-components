---
name: koobiq-angular-upgrade
description: Upgrades an Angular project to a newer version of the Koobiq design system (@koobiq/components) with ng update and resolves migration warnings, build errors and test failures. Use when the user asks to update, upgrade or migrate Koobiq or @koobiq/components, to fix what broke after such an update, or to move code off a deprecated or removed Koobiq API.
license: MIT
compatibility: Upgrades to @koobiq/components 21 or later. Requires the Angular CLI, npm and access to the project's package registry for updates.
---

# Upgrading Koobiq

## Choose the target

1. Check `git status` and the installed versions of `@koobiq/components` and `@angular/core` in `node_modules` or the lockfile. The ranges in `package.json` may cover several releases.
2. If the user only wants to fix a previous upgrade or replace a deprecated API, review the installed version, existing diff and any migration output. Skip to **Review and verify**.
3. Use the version the user requested, or resolve the latest release with `npm view @koobiq/components@latest version`. For a major or minor version, use `npm view "@koobiq/components@<version>" version --json` and pick the highest matching stable version. Keep the exact version as the final target.
4. This skill targets Koobiq 21 and later. Stop if the target is older than 21, would downgrade the project or cannot be resolved. If it is already installed, go straight to review and verification.

## Run the migrations

Start with a clean working tree so you can review the migration diff. Use the project's Angular CLI and package manager. Upgrade one major at a time. For each intermediate major, resolve its latest stable release as above. Use the exact version for the current step as `<target>`.

1. Check `npm view "@koobiq/components@<target>" peerDependencies --json` for the Angular and CDK versions each step requires. Use npm metadata only to resolve versions and compatibility.
2. Run `ng update @koobiq/components@<target>`. If Angular needs an upgrade too, include `@angular/core@<major> @angular/cli@<major> @angular/cdk@<major>` in the same command so the peer dependencies agree.
3. Keep the migration output. If an update fails, inspect the installed versions and diff before retrying. Resolve dependency conflicts without `--force`. Review and verify each step before moving to the next major.

## Review and verify

1. Resolve migration warnings using the installed package's typings and the surrounding code. Flag changes that require a decision.
2. Check for usages missed by the migrations, especially aliased imports, local variables and re-exports.
3. Run the project's existing build and tests for the affected code. Fix regressions introduced by the upgrade.
4. Report unresolved warnings and changes that need manual review.
