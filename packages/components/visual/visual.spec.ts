import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type KbqThemeColorScheme, KbqThemeService } from '@koobiq/components/core';
import type { KbqVisualName } from '@koobiq/visuals/types';
import { KbqVisual, kbqVisualProvider } from './visual';

@Component({
    selector: 'visual-test-host',
    imports: [KbqVisual],
    template: `
        <kbq-visual [alt]="alt()" [basePath]="basePath()" [colorScheme]="scheme()" [name]="name()" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class VisualTestHost {
    readonly name = signal<KbqVisualName>('empty_192');
    readonly alt = signal('No groups');
    readonly scheme = signal<KbqThemeColorScheme | undefined>(undefined);
    readonly basePath = signal<string | undefined>(undefined);
}

describe('KbqVisual', () => {
    const create = (): ComponentFixture<VisualTestHost> => {
        const fixture = TestBed.createComponent(VisualTestHost);

        fixture.detectChanges();

        return fixture;
    };

    const image = (fixture: ComponentFixture<VisualTestHost>): HTMLImageElement | null =>
        fixture.nativeElement.querySelector('img');

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [VisualTestHost],
            providers: [kbqVisualProvider({ basePath: 'assets/images' })]
        });
    });

    it('points the image at the light file of the current color scheme', () => {
        const fixture = create();
        const img = image(fixture);

        expect(img?.getAttribute('src')).toBe('assets/images/light/empty_192.webp');
        expect(img?.getAttribute('srcset')).toBe(
            'assets/images/light/empty_192.webp 1x, assets/images/light/empty_192@2x.webp 2x'
        );
        expect(img?.getAttribute('alt')).toBe('No groups');
        expect(img?.getAttribute('width')).toBe('192');
    });

    it('follows KbqThemeService.colorScheme', () => {
        const fixture = create();

        TestBed.inject(KbqThemeService).setMode('dark');
        fixture.detectChanges();

        expect(image(fixture)?.getAttribute('src')).toBe('assets/images/dark/empty_192.webp');
    });

    it('uses a pinned color scheme and base path', () => {
        const fixture = create();

        fixture.componentInstance.scheme.set('dark');
        fixture.componentInstance.basePath.set('https://koobiq.io/assets/images');
        fixture.componentInstance.name.set('empty_256');
        fixture.detectChanges();

        expect(image(fixture)?.getAttribute('src')).toBe('https://koobiq.io/assets/images/dark/empty_256.webp');
        expect(image(fixture)?.getAttribute('width')).toBe('256');
    });

    it('renders nothing and warns when the name is not in the catalog', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const fixture = create();

        fixture.componentInstance.name.set('empty_128' as KbqVisualName);
        fixture.detectChanges();

        expect(image(fixture)).toBeNull();
        expect(warn).toHaveBeenCalledWith('KbqVisual: "empty_128" is not in the catalog.');
        warn.mockRestore();
    });

    it('renders nothing and warns when the base path is missing', () => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [VisualTestHost] });

        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const fixture = create();

        expect(image(fixture)).toBeNull();
        expect(warn).toHaveBeenCalledWith('KbqVisual: provide kbqVisualProvider or set basePath.');
        warn.mockRestore();
    });

    it('has no accessibility violations', async () => {
        const fixture = create();

        await expect(fixture.nativeElement).toHaveNoViolations();
    });
});
