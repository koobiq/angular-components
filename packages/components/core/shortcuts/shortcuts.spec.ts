import { Component, type ElementRef, inject, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { KBQ_DOCUMENT_KEYDOWN_EVENTS, KBQ_PLATFORM_MAC } from '../tokens/index';
import { kbqInjectShortcut } from './inject-shortcut';
import { KBQ_HOTKEY_SCOPE, kbqHotkeyScopeProvider } from './scope';
import type { KbqShortcutBinding } from './types';

describe('kbqInjectShortcut & KBQ_HOTKEY_SCOPE', () => {
    it('triggers on matching shortcut, prevents default, and cleans up on destroy', () => {
        const keydown$ = new Subject<KeyboardEvent>();
        const onTrigger = vi.fn();

        @Component({ template: '' })
        class TestHost {
            constructor() {
                kbqInjectShortcut('mod+KeyK', (event) => onTrigger(event));
            }
        }

        TestBed.configureTestingModule({
            imports: [TestHost],
            providers: [
                { provide: KBQ_DOCUMENT_KEYDOWN_EVENTS, useValue: keydown$ },
                { provide: KBQ_PLATFORM_MAC, useValue: true }
            ]
        });

        const fixture = TestBed.createComponent(TestHost);

        fixture.detectChanges();

        const nonMatching = new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true, cancelable: true });

        keydown$.next(nonMatching);
        expect(onTrigger).not.toHaveBeenCalled();
        expect(nonMatching.defaultPrevented).toBe(false);

        const matching = new KeyboardEvent('keydown', { code: 'KeyK', metaKey: true, cancelable: true });

        keydown$.next(matching);
        expect(onTrigger).toHaveBeenCalledTimes(1);
        expect(matching.defaultPrevented).toBe(true);

        fixture.destroy();

        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyK', metaKey: true }));
        expect(onTrigger).toHaveBeenCalledTimes(1);
    });

    it('suppresses shortcuts in editable fields unless allowInInput is true', () => {
        const onGlobal = vi.fn();
        const onSave = vi.fn();

        @Component({
            template: `
                <input class="field" type="text" />
                <input class="checkbox" type="checkbox" />
                <div class="editable" contenteditable="true"><span class="nested"></span></div>
                <div class="non-editable" contenteditable="false" tabindex="0"></div>
                <div class="invalid-editable" contenteditable="invalid" tabindex="0"></div>
            `
        })
        class TestHost {
            constructor() {
                kbqInjectShortcut('mod+KeyK', onGlobal);
                kbqInjectShortcut('mod+KeyS', onSave, { allowInInput: true });
            }
        }

        TestBed.configureTestingModule({
            imports: [TestHost],
            providers: [{ provide: KBQ_PLATFORM_MAC, useValue: false }]
        });

        const fixture = TestBed.createComponent(TestHost);

        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();

        const input = fixture.nativeElement.querySelector('.field') as HTMLInputElement;
        const checkbox = fixture.nativeElement.querySelector('.checkbox') as HTMLInputElement;
        const nestedEditable = fixture.nativeElement.querySelector('.nested') as HTMLSpanElement;
        const nonEditable = fixture.nativeElement.querySelector('.non-editable') as HTMLDivElement;
        const invalidEditable = fixture.nativeElement.querySelector('.invalid-editable') as HTMLDivElement;

        input.focus();
        input.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true, bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', ctrlKey: true, bubbles: true }));

        expect(onGlobal).not.toHaveBeenCalled();
        expect(onSave).toHaveBeenCalledTimes(1);

        input.blur();
        nestedEditable.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true, bubbles: true }));
        expect(onGlobal).not.toHaveBeenCalled();

        checkbox.focus();
        checkbox.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true, bubbles: true }));
        expect(onGlobal).toHaveBeenCalledTimes(1);

        nonEditable.focus();
        nonEditable.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true, bubbles: true }));
        expect(onGlobal).toHaveBeenCalledTimes(2);

        invalidEditable.focus();
        invalidEditable.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true, bubbles: true }));
        expect(onGlobal).toHaveBeenCalledTimes(3);

        fixture.destroy();
        fixture.nativeElement.remove();
    });

    it('supports reactive enabled guard and reactive shortcut binding signal', () => {
        const keydown$ = new Subject<KeyboardEvent>();
        const onTrigger = vi.fn();

        @Component({ template: '' })
        class TestHost {
            readonly enabled = signal(false);
            readonly binding = signal<KbqShortcutBinding>('KeyA');

            constructor() {
                kbqInjectShortcut(this.binding, onTrigger, { enabled: this.enabled });
            }
        }

        TestBed.configureTestingModule({
            imports: [TestHost],
            providers: [{ provide: KBQ_DOCUMENT_KEYDOWN_EVENTS, useValue: keydown$ }]
        });

        const fixture = TestBed.createComponent(TestHost);

        fixture.detectChanges();

        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyA' }));
        expect(onTrigger).not.toHaveBeenCalled();

        fixture.componentInstance.enabled.set(true);
        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyA' }));
        expect(onTrigger).toHaveBeenCalledTimes(1);

        fixture.componentInstance.binding.set('KeyB');
        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyA' }));
        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyB' }));
        expect(onTrigger).toHaveBeenCalledTimes(2);

        fixture.componentInstance.binding.set(null);
        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyB' }));
        expect(onTrigger).toHaveBeenCalledTimes(2);
    });

    it('restricts target: "host" and explicit ElementRef targets to their focused subtree', () => {
        const onHostDelete = vi.fn();
        const onZoneDelete = vi.fn();

        @Component({
            selector: 'inner-box',
            template: `
                <button class="inside">Inside</button>
            `
        })
        class InnerBox {
            constructor() {
                kbqInjectShortcut('Delete', onHostDelete, { target: 'host' });
            }
        }

        @Component({
            imports: [InnerBox],
            template: `
                <button class="outside">Outside</button>
                <inner-box />
                <div #zone tabindex="0" class="zone">Zone</div>
            `
        })
        class TestHost {
            readonly zone = viewChild<ElementRef<HTMLElement>>('zone');

            constructor() {
                kbqInjectShortcut('Backspace', onZoneDelete, { target: this.zone });
            }
        }

        TestBed.configureTestingModule({ imports: [TestHost] });

        const fixture = TestBed.createComponent(TestHost);

        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();

        const outside = fixture.nativeElement.querySelector('.outside') as HTMLButtonElement;
        const inside = fixture.nativeElement.querySelector('.inside') as HTMLButtonElement;
        const zone = fixture.nativeElement.querySelector('.zone') as HTMLDivElement;

        outside.focus();
        outside.dispatchEvent(new KeyboardEvent('keydown', { code: 'Delete', bubbles: true }));
        outside.dispatchEvent(new KeyboardEvent('keydown', { code: 'Backspace', bubbles: true }));

        expect(onHostDelete).not.toHaveBeenCalled();
        expect(onZoneDelete).not.toHaveBeenCalled();

        inside.focus();
        inside.dispatchEvent(new KeyboardEvent('keydown', { code: 'Delete', bubbles: true }));
        expect(onHostDelete).toHaveBeenCalledTimes(1);

        zone.focus();
        zone.dispatchEvent(new KeyboardEvent('keydown', { code: 'Backspace', bubbles: true }));
        expect(onZoneDelete).toHaveBeenCalledTimes(1);

        fixture.destroy();
        fixture.nativeElement.remove();
    });

    it('isolates lower scopes while a child KbqHotkeyScope is active and restores them on close', () => {
        const keydown$ = new Subject<KeyboardEvent>();
        const onPage = vi.fn();
        const onModal = vi.fn();
        const onGlobal = vi.fn();

        @Component({
            selector: 'scoped-panel',
            template: '',
            providers: [kbqHotkeyScopeProvider()]
        })
        class ScopedPanel {
            constructor() {
                kbqInjectShortcut('mod+Enter', onModal);
            }
        }

        @Component({
            imports: [ScopedPanel],
            template: `
                @if (showPanel()) {
                    <scoped-panel />
                }
            `
        })
        class TestPage {
            readonly showPanel = signal(false);

            constructor() {
                kbqInjectShortcut('mod+KeyK', onPage);
                kbqInjectShortcut('F1', onGlobal, { scope: 'global' });
            }
        }

        TestBed.configureTestingModule({
            imports: [TestPage],
            providers: [
                { provide: KBQ_DOCUMENT_KEYDOWN_EVENTS, useValue: keydown$ },
                { provide: KBQ_PLATFORM_MAC, useValue: false }
            ]
        });

        const fixture = TestBed.createComponent(TestPage);

        fixture.detectChanges();

        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
        expect(onPage).toHaveBeenCalledTimes(1);

        // Open scoped panel: page shortcut is silenced, panel shortcut and global shortcut fire.
        fixture.componentInstance.showPanel.set(true);
        fixture.detectChanges();

        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
        keydown$.next(new KeyboardEvent('keydown', { code: 'Enter', ctrlKey: true }));
        keydown$.next(new KeyboardEvent('keydown', { code: 'F1' }));

        expect(onPage).toHaveBeenCalledTimes(1);
        expect(onModal).toHaveBeenCalledTimes(1);
        expect(onGlobal).toHaveBeenCalledTimes(1);

        // Close scoped panel: page shortcut resumes.
        fixture.componentInstance.showPanel.set(false);
        fixture.detectChanges();

        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true }));
        expect(onPage).toHaveBeenCalledTimes(2);
    });

    it('toggles scope activation dynamically via activate() and deactivate()', () => {
        const keydown$ = new Subject<KeyboardEvent>();
        const onPage = vi.fn();
        const onScoped = vi.fn();

        @Component({
            selector: 'scoped-panel',
            template: '',
            providers: [kbqHotkeyScopeProvider({ active: false })]
        })
        class ManualScopedPanel {
            readonly scope = inject(KBQ_HOTKEY_SCOPE, { self: true });

            constructor() {
                kbqInjectShortcut('KeyS', onScoped);
            }
        }

        @Component({
            imports: [ManualScopedPanel],
            template: `
                <scoped-panel />
            `
        })
        class TestHost {
            readonly panel = viewChild.required(ManualScopedPanel);

            constructor() {
                kbqInjectShortcut('KeyP', onPage);
            }
        }

        TestBed.configureTestingModule({
            imports: [TestHost],
            providers: [{ provide: KBQ_DOCUMENT_KEYDOWN_EVENTS, useValue: keydown$ }]
        });

        const fixture = TestBed.createComponent(TestHost);

        fixture.detectChanges();

        // Scope starts inactive: page works, child scope does not.
        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyP' }));
        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyS' }));
        expect(onPage).toHaveBeenCalledTimes(1);
        expect(onScoped).not.toHaveBeenCalled();

        // Activate scope: child works, page is silenced.
        fixture.componentInstance.panel().scope.activate();

        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyP' }));
        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyS' }));
        expect(onPage).toHaveBeenCalledTimes(1);
        expect(onScoped).toHaveBeenCalledTimes(1);

        // Deactivate scope: page resumes.
        fixture.componentInstance.panel().scope.deactivate();

        keydown$.next(new KeyboardEvent('keydown', { code: 'KeyP' }));
        expect(onPage).toHaveBeenCalledTimes(2);
    });
});
