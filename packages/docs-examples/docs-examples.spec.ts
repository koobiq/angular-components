import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { importProvidersFrom, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { KbqFormattersModule, kbqLocaleServiceProvider } from '@koobiq/components/core';
import { defaultFilterBarPipes, KbqBasePipe } from '@koobiq/components/filter-bar';
import { EXAMPLE_COMPONENTS } from './example-module';
import { loadExampleComponent } from './loader';

const examplesBySection = new Map<string, string[]>();

for (const [id, meta] of Object.entries(EXAMPLE_COMPONENTS)) {
    const ids = examplesBySection.get(meta.importPath) ?? [];

    ids.push(id);
    examplesBySection.set(meta.importPath, ids);
}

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
                providers: [
                    provideRouter([]),
                    provideHttpClient(),
                    provideHttpClientTesting(),
                    kbqLocaleServiceProvider(),
                    importProvidersFrom(KbqLuxonDateModule, KbqFormattersModule)
                ]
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
});
