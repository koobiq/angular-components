import { docsGetItemById, DocsStructureCategoryId, DocsStructureItemId } from '../../apps/docs/src/app/structure';
import { type ClassEntry, type DocEntry, EntryType } from '../api-gen/rendering/entities';
import { findTokensFiles, ownsExample, renderItemPage } from './item-page';
import type * as sources from './sources';
import { readApiManifest } from './sources';

vi.mock('./sources', async (importOriginal) => {
    const actual = await importOriginal<typeof sources>();

    return {
        ...actual,
        readApiManifest: vi.fn(actual.readApiManifest)
    };
});

const item = (id: DocsStructureItemId, categoryId: DocsStructureCategoryId) => docsGetItemById(id, categoryId)!;

describe(findTokensFiles.name, () => {
    it('takes the tokens file of the item first, then those of its parts no other item is named after', () => {
        expect(
            findTokensFiles(item(DocsStructureItemId.FormField, DocsStructureCategoryId.Components), undefined)
        ).toEqual([
            'packages/components/form-field/form-field-tokens.scss',
            'packages/components/form-field/fieldset-tokens.scss',
            'packages/components/form-field/hint-tokens.scss'
        ]);
        expect(
            findTokensFiles(item(DocsStructureItemId.Timezone, DocsStructureCategoryId.Components), undefined)
        ).toEqual(['packages/components/timezone/timezone-option-tokens.scss']);
    });

    it('leaves the tokens file of another item in the same directory to that item', () => {
        expect(
            findTokensFiles(item(DocsStructureItemId.TagInput, DocsStructureCategoryId.Components), undefined)
        ).toEqual(['packages/components/tags/tag-input-tokens.scss']);
    });

    it('looks next to the overview of an item without a path of its own', () => {
        expect(
            findTokensFiles(
                item(DocsStructureItemId.Forms, DocsStructureCategoryId.Other),
                'packages/components/core/forms/forms.en.mdx'
            )
        ).toEqual(['packages/components/core/forms/forms-tokens.scss']);
    });
});

describe(ownsExample.name, () => {
    it('gives an example to the item whose directory holds it, not to another page that shows it', () => {
        expect(
            ownsExample(
                item(DocsStructureItemId.Select, DocsStructureCategoryId.Components),
                'select-locale-configuration'
            )
        ).toBe(true);
        expect(
            ownsExample(
                item(DocsStructureItemId.Localization, DocsStructureCategoryId.Main),
                'select-locale-configuration'
            )
        ).toBe(false);
    });
});

describe(renderItemPage.name, () => {
    it('disambiguates the API title and includes the fallback NgModule for a core subpackage', () => {
        vi.mocked(readApiManifest).mockReturnValue([
            {
                name: 'DateFormatter',
                entryType: EntryType.UndecoratedClass,
                description: 'Formats dates.',
                rawComment: '',
                jsdocTags: [],
                isAbstract: false,
                isService: false,
                generics: [],
                implements: [],
                members: []
            } as ClassEntry as DocEntry
        ]);

        const files = new Map<string, string>();
        const page = renderItemPage(item(DocsStructureItemId.DateFormatter, DocsStructureCategoryId.Other), {
            sources: new Map(),
            files,
            exampleItems: new Map()
        });

        expect(page).toContain('- Entry point: `@koobiq/components/core`');
        expect(page).toContain('- NgModule: `KbqFormattersModule`');

        const apiFile = files.get('api/date-formatter.md');

        expect(apiFile).toContain('# API of `@koobiq/components/core` (date-formatter)');
        expect(apiFile).toContain('NgModule: `KbqFormattersModule`.');
    });
});
