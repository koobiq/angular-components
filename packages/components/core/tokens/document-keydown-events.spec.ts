import { DOCUMENT } from '@angular/common';
import { NgZone, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KBQ_DOCUMENT_KEYDOWN_EVENTS } from './document-keydown-events';

describe('KBQ_DOCUMENT_KEYDOWN_EVENTS', () => {
    it('shares a single document keydown listener across subscribers and removes it on last unsubscribe', () => {
        TestBed.configureTestingModule({});

        const doc = TestBed.inject(DOCUMENT);
        const addSpy = vi.spyOn(doc, 'addEventListener');
        const removeSpy = vi.spyOn(doc, 'removeEventListener');
        const keydown$ = TestBed.inject(KBQ_DOCUMENT_KEYDOWN_EVENTS);

        expect(addSpy).not.toHaveBeenCalled();

        const receivedA: string[] = [];
        const receivedB: string[] = [];

        const subA = keydown$.subscribe((event) => receivedA.push(event.code));
        const subB = keydown$.subscribe((event) => receivedB.push(event.code));

        expect(addSpy).toHaveBeenCalledTimes(1);
        expect(addSpy).toHaveBeenCalledWith('keydown', expect.any(Function));

        doc.dispatchEvent(new Event('keydown'));
        doc.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK' }));

        expect(receivedA).toEqual(['KeyK']);
        expect(receivedB).toEqual(['KeyK']);

        subA.unsubscribe();
        expect(removeSpy).not.toHaveBeenCalled();

        subB.unsubscribe();
        expect(removeSpy).toHaveBeenCalledTimes(1);
        expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    });

    it('delivers events synchronously so preventDefault takes effect immediately', () => {
        TestBed.configureTestingModule({});

        const doc = TestBed.inject(DOCUMENT);
        const keydown$ = TestBed.inject(KBQ_DOCUMENT_KEYDOWN_EVENTS);

        const sub = keydown$.subscribe((event) => event.preventDefault());
        const event = new KeyboardEvent('keydown', { code: 'KeyK', cancelable: true });

        doc.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(true);
        sub.unsubscribe();
    });

    it('registers the listener outside NgZone', () => {
        TestBed.configureTestingModule({});

        const ngZone = TestBed.inject(NgZone);
        const runOutsideSpy = vi.spyOn(ngZone, 'runOutsideAngular');
        const keydown$ = TestBed.inject(KBQ_DOCUMENT_KEYDOWN_EVENTS);

        const sub = keydown$.subscribe();

        expect(runOutsideSpy).toHaveBeenCalledTimes(1);
        sub.unsubscribe();
    });

    it('returns EMPTY on the server without touching the document', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: PLATFORM_ID, useValue: 'server' }]
        });

        const doc = TestBed.inject(DOCUMENT);
        const addSpy = vi.spyOn(doc, 'addEventListener');
        const keydown$ = TestBed.inject(KBQ_DOCUMENT_KEYDOWN_EVENTS);

        let completed = false;
        const sub = keydown$.subscribe({ complete: () => (completed = true) });

        expect(completed).toBe(true);
        expect(addSpy).not.toHaveBeenCalled();
        sub.unsubscribe();
    });
});
