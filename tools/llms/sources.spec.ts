import { type DocEntry, EntryType } from '../api-gen/rendering/entities';
import { createExampleResolver, getApiNgModuleNames, getEntryPoint, resolveSiteUrl } from './sources';

describe(resolveSiteUrl.name, () => {
    it('leads a link to an item, in any locale, to its Markdown in English', () => {
        expect(resolveSiteUrl('/en/components/select/overview#search')).toBe(
            'https://koobiq.io/en/components/select.md#search'
        );
        expect(resolveSiteUrl('/ru/main/design-tokens/colors')).toBe('https://koobiq.io/en/main/design-tokens.md');
    });

    it('leads a link to the API tab to the API of the entry point, which the Markdown of the item only links', () => {
        expect(resolveSiteUrl('/en/components/tag/api')).toBe('https://koobiq.io/api/tags.md');
    });

    it('reads a link written with the address of koobiq.io as a link within the site', () => {
        expect(resolveSiteUrl('https://koobiq.io/en/main/theming/overview')).toBe(
            'https://koobiq.io/en/main/theming.md'
        );
    });

    it('reads a link without the leading slash from the root of the site, as its base href does', () => {
        expect(resolveSiteUrl('en/components/button')).toBe('https://koobiq.io/en/components/button.md');
    });

    it('gives any other link within the site the origin of the site', () => {
        expect(resolveSiteUrl('/en/main/icons')).toBe('https://koobiq.io/en/main/icons');
        expect(resolveSiteUrl('/en/components/unknown')).toBe('https://koobiq.io/en/components/unknown');
    });

    it('leaves links elsewhere and within the page as they are', () => {
        expect(resolveSiteUrl('https://semver.org/')).toBe('https://semver.org/');
        expect(resolveSiteUrl('mailto:team@koobiq.io')).toBe('mailto:team@koobiq.io');
        expect(resolveSiteUrl('#size')).toBe('#size');
    });
});

describe(createExampleResolver.name, () => {
    it('gives a document the file its examples share with the first of them only', () => {
        const resolveExample = createExampleResolver();
        const names = (id: string): string[] => resolveExample(id).files.map(({ name }) => name);

        expect(names('timezone-overview')).toContain('../timezone-data.ts');
        expect(names('timezone-search-overview')).not.toContain('../timezone-data.ts');
        expect(names('timezone-search-overview')).toContain('timezone-search-overview-example.ts');
    });

    it('leaves out the JSDoc that only carries the title the caption already shows', () => {
        const [primary] = createExampleResolver()('alert-overview').files;

        expect(primary.content).not.toContain('@title');
    });

    it('fails on an example the catalogue does not have', () => {
        expect(() => createExampleResolver()('missing')).toThrow('Unknown example "missing"');
    });
});

describe(getEntryPoint.name, () => {
    it('resolves core subpackages to @koobiq/components/core and standalone packages to themselves', () => {
        expect(getEntryPoint('date-formatter')).toBe('@koobiq/components/core');
        expect(getEntryPoint('forms')).toBe('@koobiq/components/core');
        expect(getEntryPoint('number-formatter')).toBe('@koobiq/components/core');
        expect(getEntryPoint('button')).toBe('@koobiq/components/button');
    });
});

describe(getApiNgModuleNames.name, () => {
    const docEntry = (name: string, entryType: EntryType): DocEntry => ({ name, entryType }) as unknown as DocEntry;

    it('returns declared NgModules from the manifest when present', () => {
        expect(getApiNgModuleNames('forms', [docEntry('KbqFormsModule', EntryType.NgModule)])).toEqual([
            'KbqFormsModule'
        ]);
    });

    it('prefers declared NgModules over the subpackage fallback primaryExport when both exist', () => {
        expect(getApiNgModuleNames('date-formatter', [docEntry('KbqDateFormatterModule', EntryType.NgModule)])).toEqual(
            ['KbqDateFormatterModule']
        );
    });

    it('falls back to the subpackage primaryExport when the manifest declares no NgModule', () => {
        expect(getApiNgModuleNames('date-formatter', [docEntry('DateFormatter', EntryType.UndecoratedClass)])).toEqual([
            'KbqFormattersModule'
        ]);
        expect(getApiNgModuleNames('number-formatter', [docEntry('KbqDecimalPipe', EntryType.Pipe)])).toEqual([
            'KbqFormattersModule'
        ]);
        expect(getApiNgModuleNames('button', [docEntry('KbqButton', EntryType.Component)])).toEqual([]);
    });
});
