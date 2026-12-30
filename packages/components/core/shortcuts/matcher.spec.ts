import { kbqMatchShortcut } from './matcher';

describe('kbqMatchShortcut', () => {
    it('matches physical KeyboardEvent.code regardless of event.key (e.g. Russian layout)', () => {
        const russianCtrlK = new KeyboardEvent('keydown', { code: 'KeyK', key: 'л', ctrlKey: true });

        expect(kbqMatchShortcut(russianCtrlK, 'ctrl+KeyK')).toBe(true);
        expect(kbqMatchShortcut(russianCtrlK, 'mod+KeyK', false)).toBe(true);
        expect(kbqMatchShortcut(russianCtrlK, 'mod+KeyK', true)).toBe(false);
    });

    it('resolves mod to metaKey on macOS and ctrlKey on other platforms', () => {
        const metaK = new KeyboardEvent('keydown', { code: 'KeyK', metaKey: true });
        const ctrlK = new KeyboardEvent('keydown', { code: 'KeyK', ctrlKey: true });

        expect(kbqMatchShortcut(metaK, 'mod+KeyK', true)).toBe(true);
        expect(kbqMatchShortcut(metaK, 'mod+KeyK', false)).toBe(false);
        expect(kbqMatchShortcut(ctrlK, 'mod+KeyK', false)).toBe(true);
        expect(kbqMatchShortcut(ctrlK, 'mod+KeyK', true)).toBe(false);
    });

    it('ignores logical and legacy keys when the physical code does not match', () => {
        const event = new KeyboardEvent('keydown', { code: 'NumpadEnter', key: 'Enter' });

        Object.defineProperty(event, 'keyCode', { get: () => 13 });

        expect(kbqMatchShortcut(event, 'Enter')).toBe(false);
        expect(kbqMatchShortcut(event, 'NumpadEnter')).toBe(true);
    });

    it('enforces exact modifier matching', () => {
        const shiftBracket = new KeyboardEvent('keydown', { code: 'BracketLeft', shiftKey: true });
        const plainBracket = new KeyboardEvent('keydown', { code: 'BracketLeft' });
        const modShiftP = new KeyboardEvent('keydown', { code: 'KeyP', ctrlKey: true, shiftKey: true });

        expect(kbqMatchShortcut(shiftBracket, 'BracketLeft')).toBe(false);
        expect(kbqMatchShortcut(plainBracket, 'BracketLeft')).toBe(true);
        expect(kbqMatchShortcut(modShiftP, 'mod+shift+KeyP', false)).toBe(true);
        expect(kbqMatchShortcut(modShiftP, 'mod+KeyP', false)).toBe(false);
    });

    it('supports arrays of alternative bindings and null to disable', () => {
        const numpadDivide = new KeyboardEvent('keydown', { code: 'NumpadDivide', ctrlKey: true });
        const slash = new KeyboardEvent('keydown', { code: 'Slash', ctrlKey: true });

        expect(kbqMatchShortcut(numpadDivide, ['ctrl+Slash', 'ctrl+NumpadDivide'])).toBe(true);
        expect(kbqMatchShortcut(slash, ['ctrl+Slash', 'ctrl+NumpadDivide'])).toBe(true);
        expect(kbqMatchShortcut(slash, null)).toBe(false);
    });

    it('ignores IME composition events', () => {
        const composing = new KeyboardEvent('keydown', { code: 'Enter', isComposing: true });

        const legacyComposing = new KeyboardEvent('keydown', { code: 'Enter' });

        Object.defineProperty(legacyComposing, 'keyCode', { get: () => 229 });

        expect(kbqMatchShortcut(composing, 'Enter')).toBe(false);
        expect(kbqMatchShortcut(legacyComposing, 'Enter')).toBe(false);
    });

    it('ignores events without code even when key or keyCode matches', () => {
        const keyOnly = new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true });

        expect(kbqMatchShortcut(keyOnly, 'ctrl+Enter')).toBe(false);

        const legacyKeyCodeOnly = new KeyboardEvent('keydown', { ctrlKey: true });

        Object.defineProperty(legacyKeyCodeOnly, 'keyCode', { get: () => 191 });
        expect(kbqMatchShortcut(legacyKeyCodeOnly, 'ctrl+Slash')).toBe(false);
    });
});
