import { Clipboard } from '@angular/cdk/clipboard';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject, map } from 'rxjs';
import type { Mock } from 'vitest';
import { KbqCodeBlock, kbqCodeBlockHighlightJsConfigProvider } from '@koobiq/components/code-block';
import { KbqStateSavingService } from '@koobiq/components/core';
import { EXAMPLE_COMPONENTS } from '@koobiq/docs-examples';
import { DOCS_HIGHLIGHT_JS_LANGUAGES } from '../../constants/highlight-js';
import { DocsLocale } from '../../constants/locale';
import { DocsLocaleService } from '../../services/locale';
import { DocsLiveExampleViewerComponent } from './docs-live-example-viewer';

const EXAMPLE_ID = 'basic-select-example';
const EXAMPLE_SOURCE_PATH = 'docs-content/examples-source/select';

/** Stands in for the example class a page compiled from MDX passes to the viewer. */
@Component({
    selector: 'docs-basic-select-example',
    template: 'Basic select'
})
class BasicSelectExample {
    readonly markdownSource = signal<string | null>('# Draft');
    readonly locale = signal<DocsLocale>(DocsLocale.En);
    readonly t = computed(() => ({
        article: this.locale() === DocsLocale.En ? 'Localized article' : 'Русский текст'
    }));
}

const provideDocsLocale = (locale: DocsLocale) => {
    const changes = new BehaviorSubject<DocsLocale>(locale);

    return {
        provide: DocsLocaleService,
        useValue: {
            get locale() {
                return changes.value;
            },
            changes: changes.asObservable(),
            isRuLocale: changes.pipe(map((value) => value === DocsLocale.Ru))
        }
    };
};

describe(DocsLiveExampleViewerComponent.name, () => {
    let fixture: ComponentFixture<DocsLiveExampleViewerComponent>;
    let httpMock: HttpTestingController;
    let requestFullscreen: Mock<() => Promise<void>>;
    let exitFullscreen: Mock<() => Promise<void>>;

    const fullscreenEnabledDescriptor = Object.getOwnPropertyDescriptor(document, 'fullscreenEnabled');
    const fullscreenElementDescriptor = Object.getOwnPropertyDescriptor(document, 'fullscreenElement');
    const exitFullscreenDescriptor = Object.getOwnPropertyDescriptor(document, 'exitFullscreen');
    const requestFullscreenDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'requestFullscreen');

    const toggle = (): HTMLElement => fixture.nativeElement.querySelector('.docs-live-example__footer [kbqLink]');
    const fullscreenButton = (): HTMLButtonElement =>
        fixture.nativeElement.querySelector('[aria-label="Enter full screen"]');
    const setFullscreenElement = (element: Element | null): void => {
        Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: element });
    };

    // Separate from `beforeEach` so a spec can re-create the component after changing the Fullscreen
    // API stubs: the capability is resolved once, by the root service, on the first render.
    const createFixture = async (
        url = '/en/components/select/overview',
        languages = DOCS_HIGHLIGHT_JS_LANGUAGES
    ): Promise<void> => {
        TestBed.configureTestingModule({
            imports: [DocsLiveExampleViewerComponent],
            providers: [
                provideDocsLocale(DocsLocale.En),
                provideHttpClient(),
                provideHttpClientTesting(),
                provideRouter([{ path: '**', children: [] }]),
                kbqCodeBlockHighlightJsConfigProvider({ languages })
            ]
        });

        await TestBed.inject(Router).navigateByUrl(url);

        fixture = TestBed.createComponent(DocsLiveExampleViewerComponent);
        httpMock = TestBed.inject(HttpTestingController);
        fixture.componentRef.setInput('example', EXAMPLE_ID);
        fixture.componentRef.setInput('component', BasicSelectExample);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    };

    beforeEach(async () => {
        EXAMPLE_COMPONENTS[EXAMPLE_ID] = {
            title: 'Basic Select',
            componentName: 'BasicSelectExample',
            selector: 'basic-select-example',
            primaryFile: 'basic-select-example.ts',
            files: ['basic-select-example.ts', 'basic-select-example.html'],
            localImportFiles: [] as string[],
            packagePath: 'select',
            importPath: 'select'
        };

        requestFullscreen = vi.fn().mockResolvedValue(undefined);
        exitFullscreen = vi.fn().mockResolvedValue(undefined);

        Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
        setFullscreenElement(null);
        Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exitFullscreen });
        Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
            configurable: true,
            value: requestFullscreen
        });

        await createFixture();
    });

    // `verify()` throws on an outstanding request, so the restore has to be unconditional: leaving
    // `document` and `HTMLElement.prototype` patched would break every spec that runs after.
    afterEach(() => {
        try {
            httpMock.verify();
        } finally {
            Reflect.deleteProperty(EXAMPLE_COMPONENTS, EXAMPLE_ID);

            for (const [target, property, descriptor] of [
                [document, 'fullscreenEnabled', fullscreenEnabledDescriptor],
                [document, 'fullscreenElement', fullscreenElementDescriptor],
                [document, 'exitFullscreen', exitFullscreenDescriptor],
                [HTMLElement.prototype, 'requestFullscreen', requestFullscreenDescriptor]
            ] as const) {
                if (descriptor) {
                    Object.defineProperty(target, property, descriptor);
                } else {
                    Reflect.deleteProperty(target, property);
                }
            }
        }
    });

    it('has no axe violations', async () => {
        await expect(fixture.nativeElement).toHaveNoViolations();
    });

    // The toggle used to be announced as a link with no state and no Space activation (A11Y-02).
    it('announces the source-view toggle as a button with its expanded state', () => {
        expect(toggle().getAttribute('role')).toBe('button');
        expect(toggle().getAttribute('tabindex')).toBe('0');
        expect(toggle().getAttribute('aria-expanded')).toBe('false');
    });

    // A plain link rather than a router link, so the browser opens the tab even before hydration.
    it('links to the page of the example, opened in a new tab', () => {
        const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a[aria-label="Open in new tab"]');

        expect(link.getAttribute('href')).toBe(`/examples/${EXAMPLE_ID}`);
        expect(link.target).toBe('_blank');
        expect(link.rel).toBe('nofollow');
    });

    it.each([
        ['click', () => new MouseEvent('click', { bubbles: true })],
        ['Enter', () => new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })],
        ['Space', () => new KeyboardEvent('keydown', { key: ' ', bubbles: true })]
    ])('toggles the source view on %s', (_name, createEvent) => {
        toggle().dispatchEvent(createEvent());
        fixture.detectChanges();

        expect(toggle().getAttribute('aria-expanded')).toBe('true');
        expect(toggle().textContent?.trim()).toBe('Hide code');

        // Showing the source fetches it: answer, so that no request is left open.
        httpMock.match(() => true).forEach((request) => request.flush(''));
    });

    // The viewer element itself has to go fullscreen: `:fullscreen` styles key off
    // `.docs-live-example-viewer`, so requesting it for any other element renders an unstyled overlay.
    it('enters fullscreen mode for the whole viewer', async () => {
        fullscreenButton().click();
        await fixture.whenStable();

        expect(requestFullscreen).toHaveBeenCalledTimes(1);
        expect(requestFullscreen.mock.contexts[0]).toBe(fixture.nativeElement);
    });

    it('updates the fullscreen action when the browser enters or exits fullscreen mode', () => {
        setFullscreenElement(fixture.nativeElement);
        document.dispatchEvent(new Event('fullscreenchange'));
        fixture.detectChanges();

        expect(fullscreenButton()).toBeNull();
        expect(fixture.nativeElement.querySelector('[aria-label="Exit full screen"]')).not.toBeNull();

        setFullscreenElement(null);
        document.dispatchEvent(new Event('fullscreenchange'));
        fixture.detectChanges();

        expect(fullscreenButton()).not.toBeNull();
        expect(fixture.nativeElement.querySelector('[aria-label="Exit full screen"]')).toBeNull();
    });

    // Without the capability guard the action would render on platforms with no element Fullscreen
    // API (iOS Safari supports it for video only), where the click rejects into an empty `catch`.
    it('does not render the fullscreen action or placeholder when the Fullscreen API is unavailable', async () => {
        TestBed.resetTestingModule();
        Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: false });

        await createFixture();

        expect(fullscreenButton()).toBeNull();
        expect(fixture.nativeElement.querySelector('[aria-label="Exit full screen"]')).toBeNull();
        expect(fixture.nativeElement.querySelector('.docs-live-example__fullscreen-placeholder')).toBeNull();
    });

    it('exits fullscreen mode from the action button', async () => {
        setFullscreenElement(fixture.nativeElement);
        document.dispatchEvent(new Event('fullscreenchange'));
        fixture.detectChanges();

        fixture.nativeElement.querySelector('[aria-label="Exit full screen"]').click();
        await fixture.whenStable();

        expect(exitFullscreen).toHaveBeenCalledTimes(1);
    });

    describe('with a registered example', () => {
        const flushSource = (): void => {
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.ts`).flush('export class X {}');
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.html`).flush('<p>\n\tOne\n</p>');
            fixture.detectChanges();
        };

        const showSource = (): void => {
            toggle().click();
            fixture.detectChanges();
            flushSource();
        };

        const replaceExample = (overrides: Partial<(typeof EXAMPLE_COMPONENTS)[string]>): void => {
            EXAMPLE_COMPONENTS[EXAMPLE_ID] = {
                ...EXAMPLE_COMPONENTS[EXAMPLE_ID],
                ...overrides
            };

            fixture.componentRef.setInput('example', 'temp');
            fixture.componentRef.setInput('example', EXAMPLE_ID);
            fixture.detectChanges();
        };

        const withCssAndLocalImports = (localImportFiles: string[]) => ({
            files: [...EXAMPLE_COMPONENTS[EXAMPLE_ID].files, 'basic-select-example.css'],
            localImportFiles
        });

        const renderedExample = (): HTMLElement | null =>
            fixture.nativeElement.querySelector('.docs-live-example__example docs-basic-select-example');

        const sourceTabs = () =>
            Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('kbq-code-block [role="tab"]'));

        const tabLabels = () => sourceTabs().map((tab) => tab.textContent?.trim());

        const code = (): HTMLElement | null => fixture.nativeElement.querySelector('kbq-code-block code');

        const exampleInstance = (): BasicSelectExample =>
            fixture.debugElement.query(By.directive(BasicSelectExample)).componentInstance;

        // Fetched on the server, the sources would be serialized into the prerendered page.
        it('loads the example source only when it is shown', () => {
            expect(fixture.componentInstance.exampleData()).toBeDefined();
            httpMock.expectNone(`${EXAMPLE_SOURCE_PATH}/basic-select-example.ts`);

            showSource();

            expect(fixture.componentInstance.files()).toHaveLength(2);
            expect(fixture.nativeElement.querySelector('kbq-code-block')).not.toBeNull();
        });

        it('ignores a failed source request after the viewer is destroyed', () => {
            toggle().click();
            fixture.detectChanges();
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.ts`).flush('export class X {}');
            const pending = httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.html`);

            fixture.destroy();
            const error = vi.spyOn(console, 'error').mockImplementation(() => {});

            try {
                // The document loader keeps shared requests alive after the last viewer unsubscribes.
                pending.flush('', { status: 503, statusText: 'Unavailable' });
                expect(error).not.toHaveBeenCalled();
            } finally {
                error.mockRestore();
            }
        });

        it('keeps the new source open when a previous example fails to load', () => {
            const otherId = 'other-select-example';
            const error = vi.spyOn(console, 'error').mockImplementation(() => {});

            EXAMPLE_COMPONENTS[otherId] = { ...EXAMPLE_COMPONENTS[EXAMPLE_ID], files: ['other.ts'] };

            try {
                toggle().click();
                fixture.detectChanges();
                httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.ts`).flush('export class X {}');
                const pending = httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.html`);

                fixture.componentRef.setInput('example', otherId);
                fixture.detectChanges();
                httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/other.ts`).flush('export class Other {}');
                fixture.detectChanges();
                pending.flush('', { status: 503, statusText: 'Unavailable' });
                fixture.detectChanges();

                expect(toggle().getAttribute('aria-expanded')).toBe('true');
                expect(fixture.nativeElement.querySelector('kbq-code-block code')?.textContent).toBe(
                    'export class Other {}'
                );
                expect(error).not.toHaveBeenCalled();
            } finally {
                error.mockRestore();
                Reflect.deleteProperty(EXAMPLE_COMPONENTS, otherId);
            }
        });

        it('shows the l10n source tab when l10n.ts is a local import', () => {
            replaceExample(withCssAndLocalImports(['l10n.ts']));

            showSource();
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.css`).flush('.x {}');
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/l10n.ts`).flush('export const strings = {};');
            fixture.detectChanges();

            expect(fixture.componentInstance.files().map((file) => file.filename)).toEqual([
                'HTML',
                'TS',
                'l10n',
                'CSS'
            ]);
            expect(fixture.componentInstance.files()[2]).toMatchObject({ filename: 'l10n', language: 'typescript' });
            expect(tabLabels()).toEqual(['HTML', 'TS', 'l10n', 'CSS']);
        });

        it('shows a single l10n tab when l10n.ts is listed in both files and local imports', () => {
            replaceExample({
                files: ['basic-select-example.ts', 'l10n.ts'],
                localImportFiles: ['l10n.ts']
            });

            toggle().click();
            fixture.detectChanges();

            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.ts`).flush('export class X {}');
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/l10n.ts`).flush('export const strings = {};');
            fixture.detectChanges();

            expect(fixture.componentInstance.files().map((file) => file.filename)).toEqual(['TS', 'l10n']);
        });

        it('does not show shared local imports other than l10n.ts as tabs', () => {
            replaceExample(withCssAndLocalImports(['../../../i18n/index.ts', 'l10n.ts']));

            showSource();
            httpMock.expectNone(`${EXAMPLE_SOURCE_PATH}/../../../i18n/index.ts`);
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.css`).flush('.x {}');
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/l10n.ts`).flush('export const strings = {};');
            fixture.detectChanges();

            expect(fixture.componentInstance.files().map((file) => file.filename)).toEqual([
                'HTML',
                'TS',
                'l10n',
                'CSS'
            ]);
        });

        it('keeps the example source tabs when the l10n file fails to load', () => {
            replaceExample(withCssAndLocalImports(['l10n.ts']));

            showSource();
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.css`).flush('.x {}');
            httpMock
                .expectOne(`${EXAMPLE_SOURCE_PATH}/l10n.ts`)
                .flush('Not found', { status: 404, statusText: 'Not Found' });
            fixture.detectChanges();

            expect(fixture.componentInstance.files().map((file) => file.filename)).toEqual(['HTML', 'TS', 'CSS']);
            expect(fixture.nativeElement.querySelector('kbq-code-block')).not.toBeNull();
        });

        it('keeps the existing source tabs when Markdown source is not enabled', () => {
            showSource();

            expect(tabLabels()).toEqual(['HTML', 'TS']);
        });

        it('shows authored Markdown first and updates it with the example', () => {
            fixture.componentRef.setInput('showMarkdownSource', true);
            fixture.detectChanges();
            showSource();

            expect(tabLabels()).toEqual(['MDX', 'HTML', 'TS']);
            expect(code()?.textContent).toContain('# Draft');

            exampleInstance().markdownSource.set('# Updated');
            fixture.detectChanges();

            expect(code()?.textContent).toContain('# Updated');
            expect(code()?.textContent).not.toContain('# Draft');
        });

        it('shows Markdown while source files load and labels the only non-empty file', () => {
            fixture.componentRef.setInput('showMarkdownSource', true);
            fixture.detectChanges();
            toggle().click();
            fixture.detectChanges();

            expect(tabLabels()).toEqual(['MDX']);
            expect(code()?.textContent).toBe('# Draft');

            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.ts`).flush('export class X {}');
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.html`).flush('');
            fixture.detectChanges();

            expect(tabLabels()).toEqual(['MDX', 'TS']);

            sourceTabs()[1].click();
            fixture.detectChanges();

            expect(code()?.textContent).toBe('export class X {}');
        });

        it.each([
            { source: '# Draft', tabs: ['MDX'] },
            { source: null, tabs: [] }
        ])('handles a source request failure with Markdown source $source', ({ source, tabs }) => {
            const error = vi.spyOn(console, 'error').mockImplementation(() => {});

            try {
                exampleInstance().markdownSource.set(source);
                fixture.componentRef.setInput('showMarkdownSource', true);
                fixture.detectChanges();
                toggle().click();
                fixture.detectChanges();

                expect(code()?.textContent ?? null).toBe(source);

                httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.html`).flush('<p></p>');
                httpMock
                    .expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.ts`)
                    .flush('Not found', { status: 404, statusText: 'Not Found' });
                fixture.detectChanges();

                expect(error).toHaveBeenCalledTimes(1);
                expect(tabLabels()).toEqual(tabs);
                expect(code()?.textContent ?? null).toBe(source);
            } finally {
                error.mockRestore();
            }
        });

        it('shows localized data in TypeScript and preserves HTML and CSS verbatim', () => {
            replaceExample({
                localImportFiles: ['basic-select-example.css', 'l10n.ts', '../../../i18n/index.ts']
            });
            const html = '<p>injectTranslation(TRANSLATIONS)</p>';
            const css = 'p::before { content: "injectTranslation(TRANSLATIONS)"; }';

            fixture.componentRef.setInput('showMarkdownSource', true);
            fixture.detectChanges();
            toggle().click();
            fixture.detectChanges();

            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.ts`).flush(
                [
                    "import { Component } from '@angular/core';",
                    "import { injectTranslation } from '@koobiq/docs-examples/i18n';",
                    "import { TRANSLATIONS } from './l10n';",
                    '/** Example */',
                    'class Example { readonly t = injectTranslation(TRANSLATIONS); }'
                ].join('\n')
            );
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.html`).flush(html);
            httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.css`).flush(css);
            fixture.detectChanges();

            expect(tabLabels()).toEqual(['MDX', 'HTML', 'TS', 'CSS']);
            sourceTabs()[2].click();
            fixture.detectChanges();

            expect(code()?.textContent).toContain('import { signal, Component }');
            expect(code()?.textContent).toContain('signal(EXAMPLE_TEXT)');
            expect(code()?.textContent).toContain('Localized article');
            expect(code()?.textContent).not.toContain('injectTranslation');
            httpMock.expectNone(`${EXAMPLE_SOURCE_PATH}/l10n.ts`);

            exampleInstance().locale.set(DocsLocale.Ru);
            fixture.detectChanges();

            expect(tabLabels()).toEqual(['MDX', 'HTML', 'TS', 'CSS']);
            expect(code()?.textContent).toContain('Русский текст');
            expect(code()?.textContent).not.toContain('Localized article');

            sourceTabs()[1].click();
            fixture.detectChanges();
            expect(code()?.textContent).toBe(html);

            sourceTabs()[3].click();
            fixture.detectChanges();
            expect(code()?.textContent).toBe(css);
        });

        it('renders the example class the page passes', () => {
            expect(renderedExample()?.textContent).toBe('Basic select');
        });

        // The server runs no render hooks, so an example given as a loader is left out of the prerendered page.
        it('holds the place of an example given as a loader with a skeleton until it has loaded', async () => {
            const viewer = TestBed.createComponent(DocsLiveExampleViewerComponent);
            const example = (): HTMLElement => viewer.nativeElement.querySelector('.docs-live-example__example');
            const load = vi.fn(() => Promise.resolve(BasicSelectExample));

            viewer.componentRef.setInput('example', EXAMPLE_ID);
            viewer.componentRef.setInput('component', { load });
            viewer.detectChanges();

            expect(example().querySelector('kbq-skeleton')).not.toBeNull();
            expect(example().querySelector('docs-basic-select-example')).toBeNull();
            expect(example().getAttribute('aria-busy')).toBe('true');

            await viewer.whenStable();
            viewer.detectChanges();

            expect(load).toHaveBeenCalledTimes(1);
            expect(example().querySelector('kbq-skeleton')).toBeNull();
            expect(example().querySelector('docs-basic-select-example')?.textContent).toBe('Basic select');
            expect(example().hasAttribute('aria-busy')).toBe(false);
        });

        // The example used to be torn down and loaded again asynchronously; a class that is already known
        // has to come back as a new instance in the same pass.
        it('re-creates the example on reset', () => {
            const before = renderedExample();

            (fixture.componentInstance as unknown as { reload(): void }).reload();
            fixture.detectChanges();

            expect(renderedExample()).not.toBeNull();
            expect(renderedExample()).not.toBe(before);
        });

        // Showing the source again used to append to `files` and duplicate every source tab.
        it('reloads the same example without duplicating its source tabs', () => {
            showSource();

            (fixture.componentInstance as unknown as { reload(): void }).reload();
            toggle().click();
            toggle().click();
            fixture.detectChanges();

            expect(fixture.componentInstance.files()).toHaveLength(2);
            expect(fixture.componentInstance.exampleData()).toBeDefined();
        });

        describe('link to lines of the source', () => {
            const scrollIntoView = vi.fn();
            const selectedLines = (): string[] =>
                Array.from<HTMLElement>(
                    fixture.nativeElement.querySelectorAll('kbq-code-block .kbq-code-block__line_selected')
                ).map(({ textContent }) => textContent?.trim() ?? '');

            // jsdom does not implement scrolling into view.
            beforeEach(() => (Element.prototype.scrollIntoView = scrollIntoView));
            afterEach(() => Reflect.deleteProperty(Element.prototype, 'scrollIntoView'));

            it('opens the source at the lines of the file the address names and scrolls to them', async () => {
                TestBed.resetTestingModule();
                await createFixture(`/en/components/select/overview?example=${EXAMPLE_ID}&file=html&lines=2-3`);
                fixture.componentRef.setInput('marks', ['<p>']);
                flushSource();
                await fixture.whenStable();

                expect(fixture.nativeElement.querySelector('kbq-code-block mark')?.textContent).toBeTruthy();
                expect(toggle().getAttribute('aria-expanded')).toBe('true');
                expect(selectedLines()).toEqual(['One', '</p>']);
                expect(scrollIntoView).toHaveBeenCalledTimes(1);
                expect(scrollIntoView.mock.contexts[0]).toHaveProperty('textContent', '\tOne\n');
            });

            it('distinguishes the l10n source from the component TypeScript when linking lines', async () => {
                replaceExample({ localImportFiles: ['l10n.ts'] });
                const router = TestBed.inject(Router);
                const url = `/en/components/select/overview?example=${EXAMPLE_ID}&file=l10n&lines=1`;

                await router.navigateByUrl(url);
                await fixture.whenStable();
                httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/l10n.ts`).flush('export const strings = {};');
                flushSource();
                await fixture.whenStable();

                expect(selectedLines()).toEqual(['export const strings = {};']);
                const block: KbqCodeBlock = fixture.debugElement.query(By.directive(KbqCodeBlock)).componentInstance;
                const link = new URL(block.lineLink()!({ fileIndex: 2, start: 1, end: 1 }));

                expect(link.pathname + link.search).toBe(url);
                await router.navigateByUrl(url.replace('file=l10n', 'file=ts'));
                await fixture.whenStable();
                expect(selectedLines()).toEqual(['export class X {}']);
            });

            it('resolves line links and marks against the tabs including the authored Markdown', async () => {
                fixture.componentRef.setInput('showMarkdownSource', true);
                fixture.componentRef.setInput('marks', ['Draft']);
                fixture.detectChanges();
                const router = TestBed.inject(Router);
                const url = `/en/components/select/overview?example=${EXAMPLE_ID}&file=html&lines=2`;

                await router.navigateByUrl(url);
                await fixture.whenStable();
                expect(tabLabels()).toEqual(['MDX']);
                flushSource();
                await fixture.whenStable();
                expect(selectedLines()).toEqual(['One']);
                expect(scrollIntoView).toHaveBeenCalledTimes(1);

                const block: KbqCodeBlock = fixture.debugElement.query(By.directive(KbqCodeBlock)).componentInstance;
                const link = new URL(block.lineLink()!({ fileIndex: 0, start: 1, end: 1 }));

                expect(link.searchParams.get('file')).toBe('mdx');
                await router.navigateByUrl(link.pathname + link.search);
                await fixture.whenStable();
                expect(selectedLines()).toEqual(['# Draft']);
                expect(code()?.querySelector('mark')?.textContent).toBe('Draft');
            });

            it('opens and copies SCSS line links by file extension', async () => {
                TestBed.resetTestingModule();
                EXAMPLE_COMPONENTS[EXAMPLE_ID].files.push('basic-select-example.scss');
                await createFixture(
                    '/en/components/select/overview?examples-lang=ru-RU&example=' + EXAMPLE_ID + '&file=scss&lines=2'
                );
                httpMock.expectOne(EXAMPLE_SOURCE_PATH + '/basic-select-example.scss').flush('p {\n    color: red;\n}');
                flushSource();
                await fixture.whenStable();

                expect(selectedLines()).toEqual(['color: red;']);
                const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);
                const source: HTMLElement = fixture.nativeElement.querySelector('kbq-code-block');

                source
                    .querySelector('.kbq-code-block__line')!
                    .dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
                fixture.detectChanges();
                source.querySelector<HTMLButtonElement>('.kbq-code-block__line-link')!.click();
                await fixture.whenStable();
                const link = new URL(copy.mock.calls[0][0]);

                expect(link.searchParams.get('file')).toBe('scss');
                expect(link.searchParams.get('lines')).toBe('1');
                expect(link.searchParams.get('examples-lang')).toBe('ru-RU');
                expect(TestBed.inject(Router).url).toBe(link.pathname + link.search);
                toggle().click();
                await fixture.whenStable();
                expect(TestBed.inject(Router).url).toBe('/en/components/select/overview?examples-lang=ru-RU');
            });

            it('retries a failed source request when returning to a link on the same page', async () => {
                TestBed.resetTestingModule();
                const url = `/en/components/select/overview?example=${EXAMPLE_ID}&file=html&lines=2`;

                await createFixture(url);
                const router = TestBed.inject(Router);
                const error = vi.spyOn(console, 'error').mockImplementation(() => {});

                try {
                    httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.ts`).flush('export class X {}');
                    httpMock
                        .expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.html`)
                        .flush('', { status: 503, statusText: 'Unavailable' });
                    expect(error).toHaveBeenCalledTimes(1);
                } finally {
                    error.mockRestore();
                }

                await fixture.whenStable();
                expect(router.url).toBe(url);
                expect(toggle().getAttribute('aria-expanded')).toBe('false');
                await router.navigateByUrl('/en/components/select/overview#heading');
                await fixture.whenStable();
                await router.navigateByUrl(url);
                await fixture.whenStable();
                httpMock.expectOne(`${EXAMPLE_SOURCE_PATH}/basic-select-example.html`).flush('<p>\nOne\n</p>');
                await fixture.whenStable();
                expect(selectedLines()).toEqual(['One']);
                expect(scrollIntoView).toHaveBeenCalledTimes(1);
            });

            it('opens the linked tab even when another tab has author marks', async () => {
                TestBed.resetTestingModule();
                await createFixture(`/en/components/select/overview?example=${EXAMPLE_ID}&file=ts&lines=1`);
                fixture.componentRef.setInput('marks', ['<p>']);
                flushSource();
                await fixture.whenStable();

                expect(selectedLines()).toEqual(['export class X {}']);
                expect(scrollIntoView).toHaveBeenCalledTimes(1);
            });

            it('marks nothing for an address that names another example', async () => {
                TestBed.resetTestingModule();
                await createFixture('/en/components/select/overview?example=other-example&file=html&lines=2');

                expect(toggle().getAttribute('aria-expanded')).toBe('false');
                httpMock.expectNone(`${EXAMPLE_SOURCE_PATH}/basic-select-example.ts`);
            });

            it('puts the lines the reader selects into the address, and takes them out with the source', async () => {
                const router = TestBed.inject(Router);

                showSource();

                const codeBlock: KbqCodeBlock = fixture.debugElement.query(
                    By.directive(KbqCodeBlock)
                ).componentInstance;

                const selection = { fileIndex: 0, start: 2, end: 3 };
                const link = new URL(codeBlock.lineLink()!(selection));

                expect(link.pathname + link.search).toBe(
                    `/en/components/select/overview?example=${EXAMPLE_ID}&file=html&lines=2-3`
                );
                expect(router.url).toBe('/en/components/select/overview');
                codeBlock.selectedLines.set(selection);
                await fixture.whenStable();

                expect(router.url).toBe(`/en/components/select/overview?example=${EXAMPLE_ID}&file=html&lines=2-3`);
                expect(selectedLines()).toEqual(['One', '</p>']);
                // The reader is at the lines already.
                expect(scrollIntoView).not.toHaveBeenCalled();

                toggle().click();
                await fixture.whenStable();

                expect(router.url).toBe('/en/components/select/overview');
            });

            const selectLines = async (fileIndex: number, markedLines: [number, number][]): Promise<void> => {
                const codeBlock: KbqCodeBlock = fixture.debugElement.query(
                    By.directive(KbqCodeBlock)
                ).componentInstance;

                const [range] = markedLines;

                codeBlock.selectedLines.set(range ? { fileIndex, start: range[0], end: range[1] } : null);
                await fixture.whenStable();
            };

            it('keeps the reading position when only the examples language changes', async () => {
                const router = TestBed.inject(Router);

                showSource();
                await selectLines(0, [[2, 3]]);
                await router.navigate([], { queryParams: { 'examples-lang': 'ru-RU' }, queryParamsHandling: 'merge' });
                await fixture.whenStable();

                expect(router.url).toContain('examples-lang=ru-RU');
                expect(selectedLines()).toEqual(['One', '</p>']);
                expect(scrollIntoView).not.toHaveBeenCalled();
            });

            it('scrolls once to plain source rows when a language fails to load', async () => {
                TestBed.resetTestingModule();
                const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

                try {
                    await createFixture(
                        '/en/components/select/overview?example=' + EXAMPLE_ID + '&file=html&lines=2-3',
                        {
                            html: vi.fn().mockRejectedValue(new Error('offline'))
                        }
                    );
                    flushSource();
                    await fixture.whenStable();

                    expect(selectedLines()).toEqual(['One', '</p>']);
                    expect(scrollIntoView).toHaveBeenCalledTimes(1);
                    expect(scrollIntoView.mock.contexts[0]).toHaveProperty('textContent', '\tOne\n');
                    const source: HTMLElement = fixture.nativeElement.querySelector('kbq-code-block');
                    const lookup = vi.spyOn(source, 'querySelector');

                    fixture.detectChanges();
                    expect(lookup).not.toHaveBeenCalled();
                } finally {
                    warn.mockRestore();
                }
            });

            it('reopens the same selection when returning from a heading', async () => {
                const router = TestBed.inject(Router);

                showSource();
                await selectLines(0, [[2, 3]]);
                const link = router.url;

                await router.navigateByUrl('/en/components/select/overview#heading');
                await fixture.whenStable();
                toggle().click();
                await fixture.whenStable();
                expect(toggle().getAttribute('aria-expanded')).toBe('false');

                await router.navigateByUrl(link);
                await fixture.whenStable();
                expect(selectedLines()).toEqual(['One', '</p>']);
                expect(scrollIntoView).toHaveBeenCalledTimes(1);
            });

            it('keeps the reader on the file they unmark the lines of', async () => {
                showSource();

                const tabs: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.kbq-tab-link'));

                tabs[1]?.click();
                await selectLines(1, [[1, 1]]);
                await selectLines(1, []);

                expect(TestBed.inject(Router).url).toBe('/en/components/select/overview');
                expect(fixture.nativeElement.querySelector('kbq-code-block code')?.textContent).toBe(
                    'export class X {}'
                );
            });

            it('marks the code the page names, and opens the first file that has it', async () => {
                fixture.componentRef.setInput('marks', ['class X']);
                showSource();
                await fixture.whenStable();

                const code: HTMLElement = fixture.nativeElement.querySelector('kbq-code-block code');

                expect(code.textContent).toBe('export class X {}');
                // highlight.js splits the code into tokens, and the mark into pieces with them.
                expect(Array.from(code.querySelectorAll('mark'), ({ textContent }) => textContent).join('')).toBe(
                    'class X'
                );
                expect(fixture.componentInstance.files().map(({ markedText }) => markedText)).toEqual([
                    undefined,
                    ['class X']
                ]);
            });

            it('scrolls to the same file and range when a different example is linked', async () => {
                const other = 'other-select-example';
                const router = TestBed.inject(Router);

                EXAMPLE_COMPONENTS[other] = EXAMPLE_COMPONENTS[EXAMPLE_ID]!;

                try {
                    showSource();
                    await selectLines(0, [[2, 3]]);
                    expect(scrollIntoView).not.toHaveBeenCalled();

                    fixture.componentRef.setInput('example', other);
                    await router.navigate([], {
                        queryParams: { example: other, file: 'html', lines: '2-3' }
                    });
                    await fixture.whenStable();

                    expect(scrollIntoView).toHaveBeenCalledTimes(1);
                    expect(selectedLines()).toEqual(['One', '</p>']);
                } finally {
                    Reflect.deleteProperty(EXAMPLE_COMPONENTS, other);
                }
            });

            it('opens the source of another example on its first file with marked code', async () => {
                const OTHER_ID = 'other-select-example';

                EXAMPLE_COMPONENTS[OTHER_ID] = EXAMPLE_COMPONENTS[EXAMPLE_ID]!;

                try {
                    fixture.componentRef.setInput('marks', ['<p>']);
                    showSource();
                    (fixture.nativeElement.querySelectorAll('.kbq-tab-link')[1] as HTMLElement).click();
                    await fixture.whenStable();

                    // The other example has the same files, which the document loader answers from its cache.
                    fixture.componentRef.setInput('example', OTHER_ID);
                    await fixture.whenStable();

                    expect(fixture.nativeElement.querySelector('kbq-code-block code')?.textContent).toBe(
                        '<p>\n\tOne\n</p>'
                    );
                } finally {
                    Reflect.deleteProperty(EXAMPLE_COMPONENTS, OTHER_ID);
                }
            });

            it.each(['file=html&lines=99', 'file=unknown&lines=1'])(
                'stops looking for a missing target after rendering %s',
                async (params) => {
                    TestBed.resetTestingModule();
                    await createFixture(`/en/components/select/overview?example=${EXAMPLE_ID}&${params}`);
                    flushSource();
                    await fixture.whenStable();

                    const source: HTMLElement = fixture.nativeElement.querySelector('kbq-code-block');
                    const lookup = vi.spyOn(source, 'querySelector');

                    fixture.detectChanges();
                    expect(lookup).not.toHaveBeenCalled();
                    expect(scrollIntoView).not.toHaveBeenCalled();
                }
            );

            it('scrolls to none of the lines the reader selects after a link to lines the source lacks', async () => {
                TestBed.resetTestingModule();
                await createFixture(`/en/components/select/overview?example=${EXAMPLE_ID}&file=html&lines=99`);
                flushSource();
                await fixture.whenStable();

                expect(selectedLines()).toEqual([]);
                await selectLines(0, [[2, 2]]);

                expect(selectedLines()).toEqual(['One']);
                expect(scrollIntoView).not.toHaveBeenCalled();
            });
        });

        it('clears what the components inside the example persisted, and leaves the rest alone', () => {
            const exampleElement: HTMLElement = fixture.nativeElement.querySelector('.docs-live-example__example');
            const insideHost = document.createElement('div');
            const outsideHost = document.createElement('div');

            exampleElement.appendChild(insideHost);
            document.body.appendChild(outsideHost);

            const inside = { name: 'inside', key: 'a', enabled: true, state: null, host: insideHost, clear: vi.fn() };
            // The documentation site persists state of its own, and so do the other examples on the page.
            const outside = {
                name: 'outside',
                key: 'b',
                enabled: true,
                state: null,
                host: outsideHost,
                clear: vi.fn()
            };

            vi.spyOn(TestBed.inject(KbqStateSavingService), 'components').mockReturnValue([inside, outside]);

            try {
                (fixture.componentInstance as unknown as { reload(): void }).reload();
                fixture.detectChanges();

                expect(inside.clear).toHaveBeenCalled();
                expect(outside.clear).not.toHaveBeenCalled();
            } finally {
                outsideHost.remove();
            }
        });
    });
});
