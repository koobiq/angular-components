import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type KbqThemeColorScheme, KbqThemeService } from '@koobiq/components/core';
import type { KbqVisualName } from '@koobiq/visuals/types';
import { KbqVisual, KbqVisualFallback, kbqVisualProvider } from './visual';
import { kbqVisualWarnings } from './visual-warnings';

@Component({
    selector: 'visual-test-host',
    imports: [KbqVisual],
    template: `
        <kbq-visual [alt]="alt()" [basePath]="basePath()" [colorScheme]="scheme()" [name]="name()" [sizes]="sizes()" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class VisualTestHost {
    readonly name = signal<KbqVisualName>('empty_192');
    readonly alt = signal('No groups');
    readonly scheme = signal<KbqThemeColorScheme | undefined>(undefined);
    readonly basePath = signal<string | undefined>(undefined);
    readonly sizes = signal<string | undefined>(undefined);
}

@Component({
    selector: 'visual-fallback-host',
    imports: [KbqVisual, KbqVisualFallback],
    template: `
        <kbq-visual [alt]="alt()" [basePath]="basePath()" [colorScheme]="scheme()" [name]="name()">
            <ng-template kbqVisualFallback>
                <span class="custom-fallback">missing</span>
            </ng-template>
        </kbq-visual>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class VisualFallbackHost {
    readonly name = signal<KbqVisualName>('empty_192');
    readonly alt = signal('No groups');
    readonly scheme = signal<KbqThemeColorScheme | undefined>(undefined);
    readonly basePath = signal<string | undefined>(undefined);
}

describe('KbqVisual', () => {
    const create = (patch?: (host: VisualTestHost) => void): ComponentFixture<VisualTestHost> => {
        const fixture = TestBed.createComponent(VisualTestHost);

        patch?.(fixture.componentInstance);
        fixture.detectChanges();

        return fixture;
    };

    const createWithFallback = (patch?: (host: VisualFallbackHost) => void): ComponentFixture<VisualFallbackHost> => {
        const fixture = TestBed.createComponent(VisualFallbackHost);

        patch?.(fixture.componentInstance);
        fixture.detectChanges();

        return fixture;
    };

    const image = (fixture: ComponentFixture<VisualTestHost | VisualFallbackHost>): HTMLImageElement | null =>
        fixture.nativeElement.querySelector('img');

    const fallback = (fixture: ComponentFixture<VisualFallbackHost>): HTMLElement | null =>
        fixture.nativeElement.querySelector('.custom-fallback');

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [VisualTestHost, VisualFallbackHost],
            providers: [kbqVisualProvider({ basePath: 'assets/images' })]
        });
    });

    afterEach(() => {
        TestBed.resetTestingModule();
        localStorage.clear();
        document.body.className = '';
        kbqVisualWarnings.reset();
    });

    it('points the image at the light file of the current color scheme', () => {
        const fixture = create();
        const img = image(fixture);

        expect(img?.getAttribute('src')).toBe('assets/images/light/empty_192.webp');
        expect(img?.getAttribute('srcset')).toBe(
            'assets/images/light/empty_192.webp 192w, assets/images/light/empty_192@2x.webp 384w'
        );
        expect(img?.getAttribute('sizes')).toBe('192px');
        expect(img?.getAttribute('alt')).toBe('No groups');
        expect(img?.getAttribute('width')).toBe('192');
        expect(img?.getAttribute('height')).toBe('192');
        expect(img?.getAttribute('loading')).toBe('lazy');
        expect(img?.getAttribute('decoding')).toBe('async');
    });

    it('follows KbqThemeService.colorScheme', () => {
        const fixture = create();

        TestBed.inject(KbqThemeService).setMode('dark');
        fixture.detectChanges();

        const img = image(fixture);

        expect(img?.getAttribute('src')).toBe('assets/images/dark/empty_192.webp');
        expect(img?.getAttribute('srcset')).toBe(
            'assets/images/dark/empty_192.webp 192w, assets/images/dark/empty_192@2x.webp 384w'
        );
    });

    it('uses a pinned color scheme and base path', () => {
        const fixture = create((host) => {
            host.scheme.set('dark');
            host.basePath.set('https://koobiq.io/assets/images');
            host.name.set('empty_256');
        });
        const img = image(fixture);

        expect(img?.getAttribute('src')).toBe('https://koobiq.io/assets/images/dark/empty_256.webp');
        expect(img?.getAttribute('srcset')).toBe(
            'https://koobiq.io/assets/images/dark/empty_256.webp 256w, https://koobiq.io/assets/images/dark/empty_256@2x.webp 512w'
        );
        expect(img?.getAttribute('sizes')).toBe('256px');
        expect(img?.getAttribute('width')).toBe('256');
        expect(img?.getAttribute('height')).toBe('256');
    });

    it('uses a pinned sizes hint', () => {
        const fixture = create((host) => host.sizes.set('80px'));

        expect(image(fixture)?.getAttribute('sizes')).toBe('80px');
        expect(image(fixture)?.getAttribute('srcset')).toBe(
            'assets/images/light/empty_192.webp 192w, assets/images/light/empty_192@2x.webp 384w'
        );
    });

    it('falls back to the catalog size when sizes is empty', () => {
        const fixture = create((host) => host.sizes.set('   '));

        expect(image(fixture)?.getAttribute('sizes')).toBe('192px');
    });

    it('does not rewrite the body theme when colorScheme is pinned', () => {
        document.body.className = 'kbq-app-background kbq-dark';

        const fixture = create((host) => host.scheme.set('dark'));

        expect(image(fixture)?.getAttribute('src')).toBe('assets/images/dark/empty_192.webp');
        expect(document.body.className).toBe('kbq-app-background kbq-dark');
    });

    it('falls back to the provider when the basePath input is empty', () => {
        const fixture = create((host) => host.basePath.set('   '));

        expect(image(fixture)?.getAttribute('src')).toBe('assets/images/light/empty_192.webp');
    });

    it('strips a trailing slash from basePath', () => {
        const fixture = create((host) => host.basePath.set('assets/images/'));

        expect(image(fixture)?.getAttribute('src')).toBe('assets/images/light/empty_192.webp');
    });

    it('warns and renders nothing when the name is not in the catalog', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const fixture = create();

        fixture.componentInstance.name.set('empty_128' as KbqVisualName);
        fixture.detectChanges();

        expect(image(fixture)).toBeNull();
        expect(warn).toHaveBeenCalledWith('KbqVisual: "empty_128" is not in the catalog.');

        fixture.componentInstance.name.set('missing_192' as KbqVisualName);
        fixture.detectChanges();
        fixture.componentInstance.name.set('empty_128' as KbqVisualName);
        fixture.detectChanges();

        expect(warn.mock.calls.filter((call) => String(call[0]).includes('empty_128'))).toHaveLength(1);
        warn.mockRestore();
    });

    it('warns and renders nothing when the base path is missing', () => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [VisualTestHost] });

        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const fixture = create();

        expect(image(fixture)).toBeNull();
        expect(warn).toHaveBeenCalledWith('KbqVisual: provide kbqVisualProvider or set basePath.');
        warn.mockRestore();
    });

    it('uses a basePath input when the provider is missing', () => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [VisualTestHost] });

        const fixture = create((host) => host.basePath.set('https://cdn.example.com/assets/images'));

        expect(image(fixture)?.getAttribute('src')).toBe('https://cdn.example.com/assets/images/light/empty_192.webp');
    });

    it('warns and renders nothing when colorScheme is not light or dark', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const fixture = create((host) => host.scheme.set('sepia' as KbqThemeColorScheme));

        expect(image(fixture)).toBeNull();
        expect(warn).toHaveBeenCalledWith('KbqVisual: colorScheme must be "light" or "dark".');
        warn.mockRestore();
    });

    it('hides the image when it fails to load', () => {
        const fixture = create();
        const img = image(fixture);

        img?.dispatchEvent(new Event('error'));
        fixture.detectChanges();

        expect(image(fixture)).toBeNull();
    });

    it('projects kbqVisualFallback when the name is not in the catalog', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const fixture = createWithFallback((host) => host.name.set('empty_128' as KbqVisualName));

        expect(image(fixture)).toBeNull();
        expect(fallback(fixture)?.textContent).toBe('missing');
        warn.mockRestore();
    });

    it('projects kbqVisualFallback when the image fails to load', () => {
        const fixture = createWithFallback();
        const img = image(fixture);

        expect(fallback(fixture)).toBeNull();

        img?.dispatchEvent(new Event('error'));
        fixture.detectChanges();

        expect(image(fixture)).toBeNull();
        expect(fallback(fixture)?.textContent).toBe('missing');
    });

    it('has no accessibility violations', async () => {
        const fixture = create();

        await expect(fixture.nativeElement).toHaveNoViolations();
    });
});
