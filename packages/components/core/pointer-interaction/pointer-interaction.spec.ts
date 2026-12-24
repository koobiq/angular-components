import { TestBed } from '@angular/core/testing';
import { KBQ_POINTER_INTERACTION } from './pointer-interaction';

describe('KBQ_POINTER_INTERACTION', () => {
    const target = document.documentElement;

    it('keeps the first owner and ignores late cleanup from a previous drag', () => {
        const interaction = TestBed.inject(KBQ_POINTER_INTERACTION);
        const first = interaction.start({ target, cursor: 'col-resize' })!;

        expect(interaction.start({ target, cursor: 'row-resize' })).toBeUndefined();
        expect(target.style.cursor).toBe('col-resize');

        first.end();
        const second = interaction.start({ target, cursor: 'ew-resize' })!;

        first.setCursor('wait');
        first.end();

        expect(interaction.active()).toBe(true);
        expect(target.style.cursor).toBe('ew-resize');

        second.end();
        expect(interaction.active()).toBe(false);
        expect(target.style.cursor).toBe('');
    });

    it('clears pending body capture on blur before gotpointercapture arrives', () => {
        const interaction = TestBed.inject(KBQ_POINTER_INTERACTION);
        const body = document.body;
        const pending = 'kbq-pointer-capture-pending';
        const release = vi.fn();

        Object.defineProperties(body, {
            setPointerCapture: { configurable: true, value: vi.fn() },
            hasPointerCapture: { configurable: true, value: () => true },
            releasePointerCapture: { configurable: true, value: release }
        });

        try {
            interaction.start({ target: body, pointerId: 7 });
            expect(body.classList.contains(pending)).toBe(true);

            window.dispatchEvent(new Event('blur'));

            expect(release).toHaveBeenCalledWith(7);
            expect(body.classList.contains(pending)).toBe(false);
            expect(interaction.active()).toBe(false);
        } finally {
            Reflect.deleteProperty(body, 'setPointerCapture');
            Reflect.deleteProperty(body, 'hasPointerCapture');
            Reflect.deleteProperty(body, 'releasePointerCapture');
        }
    });

    it('restores root styles on blur when the pointer is no longer available for capture', () => {
        const interaction = TestBed.inject(KBQ_POINTER_INTERACTION);
        const handle = document.createElement('div');
        const onEnd = vi.fn();

        handle.setPointerCapture = () => {
            throw new DOMException('Inactive pointer', 'NotFoundError');
        };

        target.style.setProperty('cursor', 'help', 'important');

        try {
            const gesture = interaction.start({ target: handle, pointerId: 7, cursor: 'col-resize', onEnd })!;

            expect(interaction.active()).toBe(true);
            expect(target.style.cursor).toBe('col-resize');
            window.dispatchEvent(new Event('blur'));
            gesture.end();

            expect(onEnd).toHaveBeenCalledTimes(1);
            expect(interaction.active()).toBe(false);
            expect(target.classList.contains('kbq-pointer-interaction')).toBe(false);
            expect(target.style.cursor).toBe('help');
            expect(target.style.getPropertyPriority('cursor')).toBe('important');
        } finally {
            target.style.removeProperty('cursor');
        }
    });
});
