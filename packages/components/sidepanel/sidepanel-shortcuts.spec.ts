import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KBQ_PLATFORM_MAC, kbqInjectShortcut } from '@koobiq/components/core';
import { KbqSidepanelModule, KbqSidepanelService } from './index';

@Component({
    template: `
        <div>Sidepanel body</div>
    `
})
class ScopedSidepanelBody {
    readonly onPanelShortcut = vi.fn();

    constructor() {
        kbqInjectShortcut('mod+KeyS', () => this.onPanelShortcut());
    }
}

@Component({
    imports: [KbqSidepanelModule],
    template: ''
})
class SidepanelPageHost {
    readonly sidepanelService = inject(KbqSidepanelService);

    readonly onPageShortcut = vi.fn();

    constructor() {
        kbqInjectShortcut('mod+KeyK', () => this.onPageShortcut());
    }
}

describe('KbqSidepanel KBQ_HOTKEY_SCOPE', () => {
    it('isolates background shortcuts when opened with a backdrop and restores them on close', () => {
        TestBed.configureTestingModule({
            imports: [SidepanelPageHost],
            providers: [{ provide: KBQ_PLATFORM_MAC, useValue: false }]
        });

        const fixture = TestBed.createComponent(SidepanelPageHost);

        fixture.detectChanges();

        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
        expect(fixture.componentInstance.onPageShortcut).toHaveBeenCalledTimes(1);

        const ref = fixture.componentInstance.sidepanelService.open(ScopedSidepanelBody, { hasBackdrop: true });

        fixture.detectChanges();

        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', ctrlKey: true }));

        expect(fixture.componentInstance.onPageShortcut).toHaveBeenCalledTimes(1);
        expect(ref.instance?.onPanelShortcut).toHaveBeenCalledTimes(1);

        ref.close();
        fixture.detectChanges();

        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
        expect(fixture.componentInstance.onPageShortcut).toHaveBeenCalledTimes(2);
    });

    it('keeps background shortcuts active when opened without a backdrop', () => {
        TestBed.configureTestingModule({
            imports: [SidepanelPageHost],
            providers: [{ provide: KBQ_PLATFORM_MAC, useValue: false }]
        });

        const fixture = TestBed.createComponent(SidepanelPageHost);

        fixture.detectChanges();

        const ref = fixture.componentInstance.sidepanelService.open(ScopedSidepanelBody, { hasBackdrop: false });

        fixture.detectChanges();

        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', ctrlKey: true }));

        expect(fixture.componentInstance.onPageShortcut).toHaveBeenCalledTimes(1);
        expect(ref.instance?.onPanelShortcut).toHaveBeenCalledTimes(1);

        ref.close();
    });
});
