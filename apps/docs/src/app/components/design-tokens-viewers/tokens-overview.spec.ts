import { Directive, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { BehaviorSubject, map, of } from 'rxjs';
import type { Mock } from 'vitest';
import { KBQ_WINDOW } from '@koobiq/components/core';
import { DocsLocale } from '../../constants/locale';
import { DocsLocaleService } from '../../services/locale';
import { DocsStructureTokensTab } from '../../structure';
import { DocsAnchorsComponent } from '../anchors/anchors.component';
import { DocsComponentViewerWrapperComponent } from '../component-viewer/component-viewer-wrapper';
import { DocsTokensOverview } from './tokens-overview';

@Directive({
    selector: '[docsStubWrapper]',
    providers: [{ provide: DocsComponentViewerWrapperComponent, useExisting: StubWrapperDirective }]
})
class StubWrapperDirective {
    scrollToSelectedContentSection = () => {};
}

@Directive({
    selector: '[docsStubAnchors]',
    providers: [{ provide: DocsAnchorsComponent, useExisting: StubAnchorsDirective }]
})
class StubAnchorsDirective {
    setScrollPosition = () => {};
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
            isRuLocale: changes.pipe(map((value) => value === DocsLocale.Ru)),
            isSupportedLocale: (value: string) => value === DocsLocale.Ru || value === DocsLocale.En
        }
    };
};

type TokensOverviewInternals = {
    calculateViewData(): unknown[];
    tokensInfo: WritableSignal<unknown[]>;
};

describe('DocsTokensOverview token value caching (PERF-02)', () => {
    const setup = (getPropertyValue: Mock) => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [DocsTokensOverview],
            providers: [
                provideDocsLocale(DocsLocale.En),
                provideRouter([]),
                { provide: ActivatedRoute, useValue: { url: of([{ path: DocsStructureTokensTab.Colors }]) } },
                {
                    provide: KBQ_WINDOW,
                    useValue: {
                        getComputedStyle: () => ({ getPropertyValue }),
                        addEventListener: () => {},
                        removeEventListener: () => {},
                        matchMedia: () => ({
                            matches: false,
                            addEventListener: () => {},
                            removeEventListener: () => {}
                        })
                    }
                }
            ]
        });

        // Replace heavy child viewers with minimal stubs so `viewChild.required` resolves cleanly.
        TestBed.overrideComponent(DocsTokensOverview, {
            set: {
                imports: [StubWrapperDirective, StubAnchorsDirective],
                template: '<div docsStubWrapper></div><div docsStubAnchors></div>'
            }
        });

        return TestBed.createComponent(DocsTokensOverview);
    };

    it('reads each token via getComputedStyle only once per theme', () => {
        const getPropertyValue = vi.fn((token: string) => `value-of-${token}`);
        const component = setup(getPropertyValue).componentInstance as unknown as TokensOverviewInternals;

        const first = component.calculateViewData();
        const readsAfterFirstPass = getPropertyValue.mock.calls.length;

        // A real token set must have been read on the first pass.
        expect(readsAfterFirstPass).toBeGreaterThan(0);

        const second = component.calculateViewData();

        // The second pass is served entirely from the per-theme cache — no additional reads...
        expect(getPropertyValue.mock.calls.length).toBe(readsAfterFirstPass);
        // ...and produces byte-identical view data (the optimization is behavior-preserving).
        expect(second).toEqual(first);
    });

    it('toggles docs-tokens-overview_empty according to tokensInfo', () => {
        const getPropertyValue = vi.fn((token: string) => `value-of-${token}`);
        const fixture = setup(getPropertyValue);
        const component = fixture.componentInstance as unknown as TokensOverviewInternals;
        const host = fixture.nativeElement as HTMLElement;

        fixture.detectChanges();

        expect(host.classList).toContain('docs-tokens-overview');
        expect(host.classList).not.toContain('docs-tokens-overview_empty');

        component.tokensInfo.set([]);
        fixture.detectChanges();

        expect(host.classList).toContain('docs-tokens-overview_empty');

        component.tokensInfo.set(component.calculateViewData());
        fixture.detectChanges();

        expect(host.classList).not.toContain('docs-tokens-overview_empty');
    });
});
