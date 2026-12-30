import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KBQ_PLATFORM_MAC, KbqHotkeyScopeStack } from '@koobiq/components/core';
import { KbqNavbarModule, kbqNavbarShortcutsProvider, type KbqVerticalNavbar } from './index';

@Component({
    imports: [KbqNavbarModule],
    template: `
        <kbq-vertical-navbar>
            <kbq-navbar-container>
                <kbq-navbar-toggle />
            </kbq-navbar-container>
        </kbq-vertical-navbar>
    `
})
class VerticalNavbarHost {}

describe('KBQ_NAVBAR_SHORTCUTS', () => {
    it('supports disabling the toggle shortcut with null', () => {
        TestBed.configureTestingModule({
            imports: [VerticalNavbarHost],
            providers: [kbqNavbarShortcutsProvider({ toggle: null })]
        });

        const fixture = TestBed.createComponent(VerticalNavbarHost);

        fixture.detectChanges();

        const navbar = fixture.debugElement.children[0].componentInstance as KbqVerticalNavbar;

        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Slash', ctrlKey: true }));
        fixture.detectChanges();

        expect(navbar.expanded()).toBe(false);
    });

    it('supports overriding the toggle shortcut with mod modifier', () => {
        TestBed.configureTestingModule({
            imports: [VerticalNavbarHost],
            providers: [
                { provide: KBQ_PLATFORM_MAC, useValue: true },
                kbqNavbarShortcutsProvider({ toggle: 'mod+KeyB' })
            ]
        });

        const fixture = TestBed.createComponent(VerticalNavbarHost);

        fixture.detectChanges();

        const navbar = fixture.debugElement.children[0].componentInstance as KbqVerticalNavbar;

        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Slash', ctrlKey: true }));
        expect(navbar.expanded()).toBe(false);

        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB', metaKey: true }));
        fixture.detectChanges();

        expect(navbar.expanded()).toBe(true);
    });

    it('silences the navbar shortcut while a higher hotkey scope is active', () => {
        TestBed.configureTestingModule({
            imports: [VerticalNavbarHost]
        });

        const fixture = TestBed.createComponent(VerticalNavbarHost);

        fixture.detectChanges();

        const navbar = fixture.debugElement.children[0].componentInstance as KbqVerticalNavbar;
        const scope = TestBed.inject(KbqHotkeyScopeStack).createScope(true);

        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Slash', ctrlKey: true }));
        expect(navbar.expanded()).toBe(false);

        scope.deactivate();

        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Slash', ctrlKey: true }));
        fixture.detectChanges();

        expect(navbar.expanded()).toBe(true);
    });
});
