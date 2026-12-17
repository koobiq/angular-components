import type * as fs from 'fs';
import type { DocsApiEntryPoint } from '../../../apps/docs/src/app/components/api-page/api-page.types';
import { type ClassEntry, type DocEntry, EntryType, MemberType, type PropertyEntry } from './entities';
import { generateApiPages } from './index';

const writtenFiles = new Map<string, string>();

vi.mock('fs', async (importOriginal) => {
    const actual = await importOriginal<typeof fs>();

    return {
        ...actual,
        mkdirSync: vi.fn(),
        readdirSync: vi.fn(() => []),
        rmSync: vi.fn(),
        writeFileSync: vi.fn((path: string, content: string) => {
            writtenFiles.set(path.replace(/\\/g, '/'), content);
        })
    };
});

const classEntry = (patch: Partial<ClassEntry> & Record<string, unknown>): ClassEntry =>
    ({
        name: '',
        entryType: EntryType.UndecoratedClass,
        description: '',
        rawComment: '',
        jsdocTags: [],
        isAbstract: false,
        generics: [],
        implements: [],
        members: [],
        ...patch
    }) as ClassEntry;

const property = (patch: Partial<PropertyEntry>): PropertyEntry => ({
    name: '',
    memberType: MemberType.Property,
    memberTags: [],
    type: '',
    description: '',
    jsdocTags: [],
    ...patch
});

const parseEmittedEntryPoint = (fileContent: string): DocsApiEntryPoint => {
    const match = fileContent.match(/const entryPoint: DocsApiEntryPoint = ([\s\S]*);\n\nexport default entryPoint;/);

    if (!match?.[1]) throw new Error('Could not parse emitted DocsApiEntryPoint');

    return JSON.parse(match[1]) as DocsApiEntryPoint;
};

describe(generateApiPages.name, () => {
    beforeEach(() => {
        writtenFiles.clear();
    });

    it('wires subpackage entryPointPackage, primaryExport and per-tab type links end-to-end', () => {
        const pageCount = generateApiPages(
            [
                {
                    moduleName: 'components',
                    packagesApiInfo: [
                        {
                            packageName: 'core',
                            entries: [
                                classEntry({ name: 'KbqLocaleService', description: 'Locale service.' }) as DocEntry
                            ]
                        },
                        {
                            packageName: 'date-formatter',
                            entryPointPackage: 'core',
                            primaryExport: 'KbqFormattersModule',
                            entries: [
                                classEntry({ name: 'DateFormatter', description: 'Formats dates.' }) as DocEntry,
                                classEntry({
                                    name: 'KbqAbsoluteLongDatePipe',
                                    entryType: EntryType.Pipe,
                                    members: [
                                        property({
                                            name: 'formatter',
                                            type: 'DateFormatter',
                                            description: 'Date formatter instance.'
                                        }),
                                        property({
                                            name: 'localeService',
                                            type: 'KbqLocaleService',
                                            description: 'Locale service instance.'
                                        })
                                    ]
                                }) as DocEntry
                            ]
                        }
                    ]
                }
            ],
            new Map()
        );

        expect(pageCount).toBe(2);

        const emitted = writtenFiles.get('dist/docs-pages-api/components-date-formatter.api.ts');

        expect(emitted).toBeDefined();

        const entryPoint = parseEmittedEntryPoint(emitted!);

        expect(entryPoint.path).toBe('@koobiq/components/core');
        expect(entryPoint.primaryExport).toBe('KbqFormattersModule');

        const pipe = entryPoint.groups
            .flatMap(({ entries }) => entries)
            .find(({ name }) => name === 'KbqAbsoluteLongDatePipe');

        expect(pipe?.members?.map(({ name, type }) => ({ name, type }))).toEqual([
            { name: 'formatter', type: [{ text: 'DateFormatter', link: {} }] },
            { name: 'localeService', type: [{ text: 'KbqLocaleService', link: { page: 'components/core/api' } }] }
        ]);
    });
});
