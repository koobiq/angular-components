import { docsGetItemById, DocsStructureCategoryId, DocsStructureItemId } from '../../apps/docs/src/app/structure';
import { type ClassEntry, type DocEntry, EntryType } from '../api-gen/rendering/entities';
import { renderItemMarkdown } from './item-markdown';
import type * as sources from './sources';
import { readApiManifest } from './sources';

vi.mock('./sources', async (importOriginal) => {
    const actual = await importOriginal<typeof sources>();

    return {
        ...actual,
        readApiManifest: vi.fn(actual.readApiManifest)
    };
});

describe(renderItemMarkdown.name, () => {
    it('renders the real core entry point and fallback NgModule for a core subpackage', () => {
        vi.mocked(readApiManifest).mockReturnValueOnce([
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

        const markdown = renderItemMarkdown(
            docsGetItemById(DocsStructureItemId.DateFormatter, DocsStructureCategoryId.Other)!,
            new Map(),
            new Map()
        );

        expect(markdown).toContain('- Entry point: `@koobiq/components/core`');
        expect(markdown).toContain('- NgModule: `KbqFormattersModule`');
    });
});
