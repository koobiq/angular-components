import type { SubpackageConfig } from './types';

/**
 * Submodules of `@koobiq/components/core` that get their own API tabs in the documentation.
 * Their declarations are still imported from `@koobiq/components/core`, so both the API page
 * and the Markdown for agents resolve their real entry point through this list.
 */
export const CORE_SUBPACKAGES: readonly SubpackageConfig[] = [
    {
        packageName: 'date-formatter',
        parentPackage: 'core',
        sourceDir: 'formatters/date',
        primaryExport: 'KbqFormattersModule'
    },
    { packageName: 'forms', parentPackage: 'core', sourceDir: 'forms' },
    {
        packageName: 'number-formatter',
        parentPackage: 'core',
        sourceDir: 'formatters/number',
        primaryExport: 'KbqFormattersModule'
    }
];

const parentBySubpackage = new Map<string, string>(
    CORE_SUBPACKAGES.map(({ packageName, parentPackage }) => [packageName, parentPackage])
);

const primaryExportBySubpackage = new Map<string, string>(
    CORE_SUBPACKAGES.flatMap(({ packageName, primaryExport }) => (primaryExport ? [[packageName, primaryExport]] : []))
);

/** Real `@koobiq/components/<entryPoint>` subpath a consumer imports the API of `apiId` from. */
export const getEntryPointPackage = (apiId: string): string => parentBySubpackage.get(apiId) ?? apiId;

/** Configured fallback NgModule for a subpackage that declares none of its own, or `undefined`. */
export const getSubpackagePrimaryExport = (apiId: string): string | undefined => primaryExportBySubpackage.get(apiId);
