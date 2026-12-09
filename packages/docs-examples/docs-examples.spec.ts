import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { importProvidersFrom, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import {
    dispatchKeyboardEvent,
    ENTER,
    KbqFormattersModule,
    KbqLocaleService,
    kbqLocaleServiceProvider,
    SPACE
} from '@koobiq/components/core';
import { defaultFilterBarPipes, KbqBasePipe } from '@koobiq/components/filter-bar';
import { TRANSLATIONS as INLINE_EDIT_MENU_TRANSLATIONS } from './components/inline-edit/inline-edit-menu/l10n';
import { TRANSLATIONS as TAG_EDITABLE_TRANSLATIONS } from './components/tags/tag-editable/l10n';
import { TRANSLATIONS as TAG_EDITABLE_WITH_VALIDATION_TRANSLATIONS } from './components/tags/tag-editable-with-validation/l10n';
import { TRANSLATIONS as TAG_LIST_DRAGGABLE_TRANSLATIONS } from './components/tags/tag-list-draggable/l10n';
import { TRANSLATIONS as TAG_LIST_EDITABLE_TRANSLATIONS } from './components/tags/tag-list-editable/l10n';
import { TRANSLATIONS as TAG_LIST_OVERVIEW_TRANSLATIONS } from './components/tags/tag-list-overview/l10n';
import { TRANSLATIONS as TAG_LIST_REMOVABLE_TRANSLATIONS } from './components/tags/tag-list-removable/l10n';
import { TRANSLATIONS as TAG_REMOVABLE_TRANSLATIONS } from './components/tags/tag-removable/l10n';
import { TRANSLATIONS as TOP_BAR_ACTIONS_TRANSLATIONS } from './components/top-bar/top-bar-actions/l10n';
import { EXAMPLE_COMPONENTS } from './example-module';
import { loadExampleComponent } from './loader';

const examplesBySection = new Map<string, string[]>();

for (const [id, meta] of Object.entries(EXAMPLE_COMPONENTS)) {
    const ids = examplesBySection.get(meta.importPath) ?? [];

    ids.push(id);
    examplesBySection.set(meta.importPath, ids);
}

const exampleProviders = () => [
    provideRouter([]),
    provideHttpClient(),
    provideHttpClientTesting(),
    kbqLocaleServiceProvider(),
    importProvidersFrom(KbqLuxonDateModule, KbqFormattersModule)
];

const mountExample = async (id: string): Promise<ComponentFixture<unknown>> => {
    const component = await loadExampleComponent(id);

    expect(component, `Missing component for example "${id}"`).toBeDefined();

    TestBed.configureTestingModule({ imports: [component!], providers: exampleProviders() });

    const fixture = TestBed.createComponent(component!);

    fixture.detectChanges();
    await fixture.whenStable();

    return fixture;
};

/** Clicks every remove button until none is left, so the example reaches its removed/empty state. */
const removeAllTags = (fixture: ComponentFixture<unknown>): HTMLElement => {
    const element = fixture.nativeElement as HTMLElement;

    // Bounded so an example whose removal broke fails the assertions below instead of looping forever.
    for (let clicks = 0; clicks < 10; clicks++) {
        const removeButton = element.querySelector<HTMLElement>('[kbqtagremove]');

        if (!removeButton) break;

        removeButton.click();
        fixture.detectChanges();
    }

    return element;
};

/**
 * Warning emitted by `@koobiq/ag-grid-angular-theme`, compiled against Angular 18's `effect({ allowSignalWrites })`.
 * Everything else still reaches `fail-on-console`.
 */
const isExternalAgGridWarning = (message: unknown): boolean =>
    typeof message === 'string' && message.startsWith("The 'allowSignalWrites' flag is deprecated");

describe('docs-examples', () => {
    it.each([...examplesBySection.entries()])(
        'renders %s examples without console warnings or errors',
        async (importPath, ids) => {
            const loaded = await Promise.all(
                ids.map(async (id) => {
                    const component = await loadExampleComponent(id);

                    expect(component, `Missing component for example "${id}"`).toBeDefined();

                    return [id, component!] as const;
                })
            );

            TestBed.configureTestingModule({
                imports: loaded.map(([, component]): Type<unknown> => component),
                providers: exampleProviders()
            });

            if (importPath === 'components/filter-bar' || importPath === 'components/username') {
                // Built-in pipe components alias themselves to `KbqBasePipe` with `useExisting: this`,
                // which does not resolve under JIT compilation in unit specs (see `pipe-state.spec.ts`).
                for (const [, pipeComponent] of defaultFilterBarPipes) {
                    TestBed.overrideComponent(pipeComponent, {
                        set: { providers: [{ provide: KbqBasePipe, useExisting: pipeComponent }] }
                    });
                }
            }

            const originalWarn = console.warn;
            const warnSpy =
                importPath === 'components/ag-grid'
                    ? vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
                          if (!isExternalAgGridWarning(args[0])) originalWarn(...args);
                      })
                    : undefined;

            try {
                for (const [id, component] of loaded) {
                    const fixture = TestBed.createComponent(component);

                    try {
                        fixture.detectChanges();
                        await fixture.whenStable();
                    } catch (error) {
                        throw new Error(`Failed to render example "${id}"`, { cause: error });
                    } finally {
                        fixture.destroy();
                    }
                }
            } finally {
                warnSpy?.mockRestore();
            }
        },
        30_000
    );

    // The section test above only mounts each example: a control that renders later — the tags examples'
    // restore button, the edit submit button — is never created, so dropping its aria-label would ship
    // the AXE button-name failure DS-5905 tracks. These specs drive the examples into those states:
    // fail-on-console catches a missing accessible name, and the keydown assertions pin the
    // Enter/Space activation KbqIconButton deliberately leaves to the use site.
    describe('state-gated icon buttons', () => {
        const restoreExamples = [
            { id: 'tag-editable', restore: TAG_EDITABLE_TRANSLATIONS['ru-RU'].restore },
            { id: 'tag-editable-with-validation', restore: TAG_EDITABLE_WITH_VALIDATION_TRANSLATIONS['ru-RU'].restore },
            { id: 'tag-list-draggable', restore: TAG_LIST_DRAGGABLE_TRANSLATIONS['ru-RU'].restore },
            { id: 'tag-list-editable', restore: TAG_LIST_EDITABLE_TRANSLATIONS['ru-RU'].restore },
            { id: 'tag-list-overview', restore: TAG_LIST_OVERVIEW_TRANSLATIONS['ru-RU'].restore },
            { id: 'tag-list-removable', restore: TAG_LIST_REMOVABLE_TRANSLATIONS['ru-RU'].restore },
            { id: 'tag-removable', restore: TAG_REMOVABLE_TRANSLATIONS['ru-RU'].restore }
        ];

        it.each(restoreExamples)(
            '$id: labels the restore button and activates it from the keyboard',
            async ({ id, restore }) => {
                const fixture = await mountExample(id);
                const element = removeAllTags(fixture);
                const restoreButton = element.querySelector<HTMLElement>('i[kbq-icon-button]');

                expect(
                    restoreButton,
                    `Example "${id}" shows no restore button once its tags are removed`
                ).not.toBeNull();
                expect(restoreButton!.getAttribute('aria-label')).toBe(restore);

                dispatchKeyboardEvent(restoreButton!, 'keydown', ENTER, undefined, 'Enter');
                fixture.detectChanges();

                expect(
                    element.querySelector('kbq-tag'),
                    `Enter on the restore button of "${id}" did not bring the tags back`
                ).not.toBeNull();

                removeAllTags(fixture);

                const restoreButtonAgain = element.querySelector<HTMLElement>('i[kbq-icon-button]');

                dispatchKeyboardEvent(restoreButtonAgain!, 'keydown', SPACE, undefined, ' ');
                fixture.detectChanges();

                expect(
                    element.querySelector('kbq-tag'),
                    `Space on the restore button of "${id}" did not bring the tags back`
                ).not.toBeNull();
            }
        );

        const editableExamples = [
            { id: 'tag-editable', save: TAG_EDITABLE_TRANSLATIONS['ru-RU'].save },
            { id: 'tag-editable-with-validation', save: TAG_EDITABLE_WITH_VALIDATION_TRANSLATIONS['ru-RU'].save },
            { id: 'tag-list-editable', save: TAG_LIST_EDITABLE_TRANSLATIONS['ru-RU'].save }
        ];

        it.each(editableExamples)('$id: labels the edit submit button while editing', async ({ id, save }) => {
            const fixture = await mountExample(id);
            const element = fixture.nativeElement as HTMLElement;
            const tag = element.querySelector<HTMLElement>('kbq-tag');

            expect(tag, `Example "${id}" renders no tag to edit`).not.toBeNull();

            tag!.dispatchEvent(new MouseEvent('dblclick'));

            await fixture.whenStable();
            fixture.detectChanges();

            const submitButton = element.querySelector<HTMLElement>('[kbqtageditsubmit]');

            expect(submitButton, `Example "${id}" shows no submit button while editing`).not.toBeNull();
            expect(submitButton!.getAttribute('aria-label')).toBe(save);
        });

        const resetCases = [0, 1].flatMap((icon) =>
            [
                { key: 'Enter', keyCode: ENTER, eventKey: 'Enter' },
                { key: 'Space', keyCode: SPACE, eventKey: ' ' }
            ].map((resetKey) => ({ icon, ...resetKey }))
        );

        it.each(resetCases)(
            'inline-edit-menu: reset icon #$icon restores the default value on $key',
            async ({ icon, keyCode, eventKey }) => {
                const fixture = await mountExample('inline-edit-menu');
                const element = fixture.nativeElement as HTMLElement;
                const foundDateViews = () =>
                    [...element.querySelectorAll<HTMLElement>('.example-inline-text')].map((view) =>
                        view.textContent?.trim()
                    );

                expect(foundDateViews()).toEqual(['1929', '1929']);

                const resetButtons = element.querySelectorAll<HTMLElement>('i[kbq-icon-button="kbq-undo_16"]');

                expect(resetButtons).toHaveLength(2);
                expect(resetButtons[icon]!.getAttribute('aria-label')).toBe(
                    INLINE_EDIT_MENU_TRANSLATIONS['ru-RU'].reset
                );

                dispatchKeyboardEvent(resetButtons[icon]!, 'keydown', keyCode, undefined, eventKey);
                fixture.detectChanges();

                expect(foundDateViews()).toEqual(['1991', '1991']);
            }
        );
    });

    describe('locale reactivity', () => {
        it('top-bar-actions: relabels actions when the locale changes', async () => {
            const fixture = await mountExample('top-bar-actions');
            const element = fixture.nativeElement as HTMLElement;
            const ruSearch = TOP_BAR_ACTIONS_TRANSLATIONS['ru-RU'].search;
            const button = element.querySelector<HTMLElement>(`button[aria-label="${ruSearch}"]`);

            expect(button, 'The search action has no aria-label in the default locale').not.toBeNull();

            TestBed.inject(KbqLocaleService).setLocale('en-US');
            fixture.detectChanges();

            expect(button!.getAttribute('aria-label')).toBe(TOP_BAR_ACTIONS_TRANSLATIONS.default.search);
        });
    });
});
