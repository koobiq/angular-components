import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KBQ_PLATFORM_MAC } from './platform-mac';
import { KBQ_WINDOW } from './window';

describe('KBQ_PLATFORM_MAC', () => {
    it('returns true when navigator.userAgentData.platform starts with mac', () => {
        TestBed.configureTestingModule({
            providers: [
                {
                    provide: KBQ_WINDOW,
                    useValue: {
                        navigator: { userAgentData: { platform: 'macOS' }, platform: 'Win32' }
                    } as unknown as Window
                }
            ]
        });

        expect(TestBed.inject(KBQ_PLATFORM_MAC)).toBe(true);
    });

    it('falls back to navigator.platform when userAgentData is absent', () => {
        TestBed.configureTestingModule({
            providers: [
                {
                    provide: KBQ_WINDOW,
                    useValue: { navigator: { platform: 'MacIntel' } } as unknown as Window
                }
            ]
        });

        expect(TestBed.inject(KBQ_PLATFORM_MAC)).toBe(true);
    });

    it('returns false on non-Mac platforms', () => {
        TestBed.configureTestingModule({
            providers: [
                {
                    provide: KBQ_WINDOW,
                    useValue: { navigator: { platform: 'Linux x86_64' } } as unknown as Window
                }
            ]
        });

        expect(TestBed.inject(KBQ_PLATFORM_MAC)).toBe(false);
    });

    it('returns false on the server without reading window', () => {
        TestBed.configureTestingModule({
            providers: [
                { provide: PLATFORM_ID, useValue: 'server' },
                {
                    provide: KBQ_WINDOW,
                    useValue: { navigator: { platform: 'MacIntel' } } as unknown as Window
                }
            ]
        });

        expect(TestBed.inject(KBQ_PLATFORM_MAC)).toBe(false);
    });

    it('can be overridden explicitly via DI', () => {
        TestBed.configureTestingModule({
            providers: [
                { provide: PLATFORM_ID, useValue: 'server' },
                { provide: KBQ_PLATFORM_MAC, useValue: true }
            ]
        });

        expect(TestBed.inject(KBQ_PLATFORM_MAC)).toBe(true);
    });
});
