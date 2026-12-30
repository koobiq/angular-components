import { Component, inject, signal, type TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KBQ_PLATFORM_MAC, kbqInjectShortcut } from '@koobiq/components/core';
import { KbqModalModule, KbqModalRef, KbqModalService, kbqModalShortcutsProvider } from './index';

@Component({
    selector: 'scoped-modal-body',
    template: `
        <div>Modal body</div>
    `
})
class ScopedModalBody {
    private readonly modalRef = inject(KbqModalRef, { optional: true });

    readonly onModalShortcut = vi.fn();

    constructor() {
        kbqInjectShortcut('mod+KeyS', () => this.triggerShortcut());
        kbqInjectShortcut('mod+KeyW', () => this.modalRef?.close());
    }

    triggerShortcut(): void {
        this.onModalShortcut();
    }
}

@Component({
    imports: [KbqModalModule, ScopedModalBody],
    template: `
        <ng-template #bodyTemplate>
            <scoped-modal-body />
        </ng-template>

        @if (showDeclarative()) {
            <kbq-modal [kbqContent]="bodyTemplate" [(kbqVisible)]="visible" />
        }
    `
})
class PageHost {
    readonly modalService = inject(KbqModalService);

    readonly bodyTemplate = viewChild.required<TemplateRef<object>>('bodyTemplate');

    readonly showDeclarative = signal(false);
    readonly visible = signal(false);
    readonly onPageShortcut = vi.fn();

    constructor() {
        kbqInjectShortcut('mod+KeyK', () => this.onPageShortcut());
    }
}

describe('KBQ_MODAL_SHORTCUTS & KBQ_HOTKEY_SCOPE', () => {
    it('confirms on Cmd+Enter when KBQ_PLATFORM_MAC is true', () => {
        const onOk = vi.fn();

        TestBed.configureTestingModule({
            imports: [KbqModalModule],
            providers: [{ provide: KBQ_PLATFORM_MAC, useValue: true }]
        });

        const modalService = TestBed.inject(KbqModalService);
        const modalRef = modalService.confirm({
            kbqContent: 'Confirm?',
            kbqOkText: 'OK',
            kbqOkClick: onOk
        });

        TestBed.tick();

        modalRef.getElement().dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', metaKey: true }));

        expect(onOk).toHaveBeenCalledTimes(1);
    });

    it('allows disabling the confirm shortcut via kbqModalShortcutsProvider', () => {
        const onOk = vi.fn();

        TestBed.configureTestingModule({
            imports: [KbqModalModule],
            providers: [
                { provide: KBQ_PLATFORM_MAC, useValue: false },
                kbqModalShortcutsProvider({ confirm: null })
            ]
        });

        const modalService = TestBed.inject(KbqModalService);
        const modalRef = modalService.confirm({
            kbqContent: 'Confirm?',
            kbqOkText: 'OK',
            kbqOkClick: onOk
        });

        TestBed.tick();

        modalRef.getElement().dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', ctrlKey: true }));

        expect(onOk).not.toHaveBeenCalled();
    });

    it('uses the configured Ctrl+Escape confirmation instead of canceling', () => {
        const onOk = vi.fn();
        const onCancel = vi.fn();

        TestBed.configureTestingModule({
            providers: [
                { provide: KBQ_PLATFORM_MAC, useValue: false },
                kbqModalShortcutsProvider({ confirm: 'ctrl+Escape' })
            ]
        });

        const modalRef = TestBed.inject(KbqModalService).confirm({
            kbqContent: 'Confirm?',
            kbqOkClick: onOk,
            kbqCancelClick: onCancel
        });

        TestBed.tick();
        modalRef.getElement().dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', ctrlKey: true }));
        expect(onOk).not.toHaveBeenCalled();

        const event = new KeyboardEvent('keydown', { code: 'Escape', ctrlKey: true });

        Object.defineProperty(event, 'keyCode', { get: () => 27 });
        modalRef.getElement().dispatchEvent(event);

        expect(onOk).toHaveBeenCalledTimes(1);
        expect(onCancel).not.toHaveBeenCalled();
    });

    it('preserves Ctrl+Enter confirmation on the numeric keypad', () => {
        const onOk = vi.fn();

        TestBed.configureTestingModule({ providers: [{ provide: KBQ_PLATFORM_MAC, useValue: false }] });
        const modalRef = TestBed.inject(KbqModalService).confirm({ kbqContent: 'Confirm?', kbqOkClick: onOk });

        TestBed.tick();
        modalRef.getElement().dispatchEvent(new KeyboardEvent('keydown', { code: 'NumpadEnter', ctrlKey: true }));

        expect(onOk).toHaveBeenCalledTimes(1);
    });

    it('isolates background shortcuts while open and lets shortcuts inside modal content run', () => {
        TestBed.configureTestingModule({
            imports: [PageHost],
            providers: [{ provide: KBQ_PLATFORM_MAC, useValue: false }]
        });

        const fixture = TestBed.createComponent(PageHost);

        fixture.detectChanges();

        // Page shortcut works before opening modal.
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
        expect(fixture.componentInstance.onPageShortcut).toHaveBeenCalledTimes(1);

        // Open modal with component content registering its own shortcut.
        const modalRef = fixture.componentInstance.modalService.create({
            kbqContent: ScopedModalBody,
            kbqVisible: true
        });

        fixture.detectChanges();

        const body = modalRef.getContentComponent() as ScopedModalBody;

        // Background page shortcut is silenced; modal body shortcut works.
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', ctrlKey: true }));

        expect(fixture.componentInstance.onPageShortcut).toHaveBeenCalledTimes(1);
        expect(body.onModalShortcut).toHaveBeenCalledTimes(1);

        // Close modal: page shortcut resumes.
        modalRef.close();
        fixture.detectChanges();

        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
        expect(fixture.componentInstance.onPageShortcut).toHaveBeenCalledTimes(2);
    });

    it('scopes template content on open and reopen and restores the page on close', () => {
        TestBed.configureTestingModule({
            imports: [PageHost],
            providers: [{ provide: KBQ_PLATFORM_MAC, useValue: false }]
        });

        const fixture = TestBed.createComponent(PageHost);
        const page = fixture.componentInstance;
        const bodyShortcut = vi.spyOn(ScopedModalBody.prototype, 'triggerShortcut');
        const pressShortcuts = () => {
            document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
            document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', ctrlKey: true }));
        };

        page.showDeclarative.set(true);
        fixture.detectChanges();
        pressShortcuts();
        expect(page.onPageShortcut).toHaveBeenCalledTimes(1);
        expect(bodyShortcut).not.toHaveBeenCalled();

        page.visible.set(true);
        fixture.detectChanges();
        pressShortcuts();
        expect(page.onPageShortcut).toHaveBeenCalledTimes(1);
        expect(bodyShortcut).toHaveBeenCalledTimes(1);

        page.visible.set(false);
        fixture.detectChanges();
        pressShortcuts();
        expect(page.onPageShortcut).toHaveBeenCalledTimes(2);
        expect(bodyShortcut).toHaveBeenCalledTimes(1);

        page.visible.set(true);
        fixture.detectChanges();
        pressShortcuts();
        expect(page.onPageShortcut).toHaveBeenCalledTimes(2);
        expect(bodyShortcut).toHaveBeenCalledTimes(2);
    });
});
