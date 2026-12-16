import { type DocEntry, EntryType } from '../rendering/entities';
import { CORE_SUBPACKAGES, getEntryPointPackage, getSubpackagePrimaryExport } from '../subpackages';
import { splitSubpackages } from './index';

const entry = (name: string, filePath?: string): DocEntry =>
    ({
        name,
        entryType: EntryType.Constant,
        description: '',
        rawComment: '',
        jsdocTags: [],
        ...(filePath && { source: { filePath, startLine: 1, endLine: 1 } })
    }) as unknown as DocEntry;

describe(splitSubpackages.name, () => {
    it('partitions configured core subdirectories into separate packages and removes them from core', () => {
        const result = splitSubpackages(
            [
                {
                    packageName: 'button',
                    entries: [entry('KbqButton', '/repo/packages/components/button/button.component.ts')]
                },
                {
                    packageName: 'core',
                    entries: [
                        entry('KbqFormattersModule', '/repo/packages/components/core/formatters/index.ts'),
                        entry('DateFormatter', '/repo/packages/components/core/formatters/date/formatter.ts'),
                        entry(
                            'KbqDecimalPipe',
                            'C:\\repo\\packages\\components\\core\\formatters\\number\\formatter.ts'
                        ),
                        entry('KbqDataSizePipe', 'packages/components/core/formatters/filesize/formatter.ts'),
                        entry('KbqFormsModule', '/repo/packages/components/core/forms/forms-module.ts'),
                        entry('KbqFormFieldControl', '/repo/packages/components/core/form-field/form-field-control.ts'),
                        entry('WithoutSource')
                    ]
                }
            ],
            'components',
            CORE_SUBPACKAGES
        );

        expect(
            result.map(({ packageName, entryPointPackage, primaryExport, entries }) => ({
                packageName,
                entryPointPackage,
                primaryExport,
                names: entries.map(({ name }) => name)
            }))
        ).toEqual([
            { packageName: 'button', entryPointPackage: undefined, primaryExport: undefined, names: ['KbqButton'] },
            {
                packageName: 'core',
                entryPointPackage: undefined,
                primaryExport: undefined,
                names: ['KbqFormattersModule', 'KbqDataSizePipe', 'KbqFormFieldControl', 'WithoutSource']
            },
            {
                packageName: 'date-formatter',
                entryPointPackage: 'core',
                primaryExport: 'KbqFormattersModule',
                names: ['DateFormatter']
            },
            { packageName: 'forms', entryPointPackage: 'core', primaryExport: undefined, names: ['KbqFormsModule'] },
            {
                packageName: 'number-formatter',
                entryPointPackage: 'core',
                primaryExport: 'KbqFormattersModule',
                names: ['KbqDecimalPipe']
            }
        ]);
    });

    it('normalizes backslashes and leading or trailing slashes in basePath and sourceDir', () => {
        const result = splitSubpackages(
            [
                {
                    packageName: 'core',
                    entries: [
                        entry('DateFormatter', 'C:\\repo\\packages\\components\\core\\formatters\\date\\formatter.ts')
                    ]
                }
            ],
            'components',
            [{ packageName: 'date-formatter', parentPackage: 'core', sourceDir: '/formatters\\date/' }],
            '\\packages/'
        );

        expect(result.map(({ packageName, entries }) => [packageName, entries.map(({ name }) => name)])).toEqual([
            ['core', []],
            ['date-formatter', ['DateFormatter']]
        ]);
    });

    it('returns packages unchanged when no subpackages are configured', () => {
        const packages = [{ packageName: 'core', entries: [entry('DateFormatter')] }];

        expect(splitSubpackages(packages, 'components', [])).toBe(packages);
    });
});

describe(getEntryPointPackage.name, () => {
    it('maps core subpackages to core and keeps standalone packages as-is', () => {
        expect(getEntryPointPackage('date-formatter')).toBe('core');
        expect(getEntryPointPackage('forms')).toBe('core');
        expect(getEntryPointPackage('number-formatter')).toBe('core');
        expect(getEntryPointPackage('button')).toBe('button');
        expect(getEntryPointPackage('core')).toBe('core');
    });
});

describe(getSubpackagePrimaryExport.name, () => {
    it('returns the configured fallback NgModule for formatter subpackages and undefined otherwise', () => {
        expect(getSubpackagePrimaryExport('date-formatter')).toBe('KbqFormattersModule');
        expect(getSubpackagePrimaryExport('number-formatter')).toBe('KbqFormattersModule');
        expect(getSubpackagePrimaryExport('forms')).toBeUndefined();
        expect(getSubpackagePrimaryExport('button')).toBeUndefined();
    });
});
