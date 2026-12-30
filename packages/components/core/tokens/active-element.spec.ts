import { DOCUMENT } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KBQ_ACTIVE_ELEMENT } from './active-element';
import { KBQ_WINDOW } from './window';

describe('KBQ_ACTIVE_ELEMENT', () => {
    it('tracks focus transitions and emits null when blurred', () => {
        TestBed.configureTestingModule({});

        const doc = TestBed.inject(DOCUMENT);
        const activeElement$ = TestBed.inject(KBQ_ACTIVE_ELEMENT);

        const first = doc.createElement('button');
        const second = doc.createElement('input');

        doc.body.append(first, second);

        const emitted: (Element | null)[] = [];
        const sub = activeElement$.subscribe((el) => emitted.push(el));

        expect(emitted).toEqual([null]);

        first.focus();
        expect(emitted).toEqual([null, first]);

        second.focus();
        expect(emitted).toEqual([null, first, second]);

        second.blur();
        expect(emitted).toEqual([null, first, second, null]);

        sub.unsubscribe();
        first.remove();
        second.remove();
    });

    it('pierces open Shadow DOM roots', () => {
        TestBed.configureTestingModule({});

        const doc = TestBed.inject(DOCUMENT);
        const activeElement$ = TestBed.inject(KBQ_ACTIVE_ELEMENT);

        const host = doc.createElement('div');
        const shadow = host.attachShadow({ mode: 'open' });
        const innerInput = doc.createElement('input');

        const innerButton = doc.createElement('button');

        shadow.append(innerInput, innerButton);
        doc.body.appendChild(host);

        let latest: Element | null = null;
        const sub = activeElement$.subscribe((el) => (latest = el));

        innerInput.focus();
        expect(latest).toBe(innerInput);

        innerButton.focus();
        expect(latest).toBe(innerButton);

        sub.unsubscribe();
        host.remove();
    });

    it('emits null when window loses focus', () => {
        TestBed.configureTestingModule({});

        const doc = TestBed.inject(DOCUMENT);
        const activeElement$ = TestBed.inject(KBQ_ACTIVE_ELEMENT);
        const button = doc.createElement('button');

        doc.body.appendChild(button);

        let latest: Element | null = null;
        const sub = activeElement$.subscribe((el) => (latest = el));

        button.focus();
        expect(latest).toBe(button);

        doc.defaultView?.dispatchEvent(new FocusEvent('blur'));
        expect(latest).toBeNull();

        sub.unsubscribe();
        button.remove();
    });

    it('listens for blur on the injected KBQ_WINDOW token', () => {
        const mockWindow = new EventTarget() as unknown as Window;

        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_WINDOW, useValue: mockWindow }]
        });

        const doc = TestBed.inject(DOCUMENT);
        const activeElement$ = TestBed.inject(KBQ_ACTIVE_ELEMENT);
        const button = doc.createElement('button');

        doc.body.appendChild(button);

        let latest: Element | null = null;
        const sub = activeElement$.subscribe((el) => (latest = el));

        button.focus();
        expect(latest).toBe(button);

        mockWindow.dispatchEvent(new FocusEvent('blur'));
        expect(latest).toBeNull();

        sub.unsubscribe();
        button.remove();
    });

    it('replays the current active element to late subscribers and cleans up on refCount zero', () => {
        TestBed.configureTestingModule({});

        const doc = TestBed.inject(DOCUMENT);
        const addSpy = vi.spyOn(doc, 'addEventListener');
        const removeSpy = vi.spyOn(doc, 'removeEventListener');
        const activeElement$ = TestBed.inject(KBQ_ACTIVE_ELEMENT);
        const button = doc.createElement('button');

        doc.body.appendChild(button);
        button.focus();

        let latestA: Element | null = null;
        let latestB: Element | null = null;

        const subA = activeElement$.subscribe((el) => (latestA = el));
        const subB = activeElement$.subscribe((el) => (latestB = el));

        expect(latestA).toBe(button);
        expect(latestB).toBe(button);
        expect(addSpy).toHaveBeenCalledTimes(2);

        subA.unsubscribe();
        expect(removeSpy).not.toHaveBeenCalled();

        subB.unsubscribe();
        expect(removeSpy).toHaveBeenCalledTimes(2);

        button.remove();
    });

    it('emits null and completes on the server', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: PLATFORM_ID, useValue: 'server' }]
        });

        const activeElement$ = TestBed.inject(KBQ_ACTIVE_ELEMENT);
        const values: (Element | null)[] = [];
        let completed = false;

        activeElement$.subscribe({
            next: (value) => values.push(value),
            complete: () => (completed = true)
        });

        expect(values).toEqual([null]);
        expect(completed).toBe(true);
    });
});
