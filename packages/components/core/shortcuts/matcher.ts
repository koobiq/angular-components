import type { KbqShortcutBinding } from './types';

interface ParsedShortcut {
    readonly ctrl: boolean;
    readonly meta: boolean;
    readonly alt: boolean;
    readonly shift: boolean;
    readonly mod: boolean;
    readonly code: string;
}

const parsedShortcutCache = new Map<string, ParsedShortcut | null>();

const parseShortcut = (expression: string): ParsedShortcut | null => {
    const parts = expression
        .split('+')
        .map((part) => part.trim().toLowerCase())
        .filter(Boolean);
    const code = parts.pop();

    if (!code) {
        return null;
    }

    let ctrl = false;
    let meta = false;
    let alt = false;
    let shift = false;
    let mod = false;

    for (const token of parts) {
        switch (token) {
            case 'mod':
                mod = true;
                break;
            case 'ctrl':
            case 'control':
                ctrl = true;
                break;
            case 'meta':
            case 'cmd':
            case 'command':
                meta = true;
                break;
            case 'alt':
            case 'option':
                alt = true;
                break;
            case 'shift':
                shift = true;
                break;
            default:
                return null;
        }
    }

    return { ctrl, meta, alt, shift, mod, code };
};

const getParsedShortcut = (expression: string): ParsedShortcut | null => {
    const cached = parsedShortcutCache.get(expression);

    if (cached !== undefined) {
        return cached;
    }

    const parsed = parseShortcut(expression);

    parsedShortcutCache.set(expression, parsed);

    return parsed;
};

const matchesParsedShortcut = (event: KeyboardEvent, parsed: ParsedShortcut, isMac: boolean): boolean => {
    const expectedCtrl = parsed.ctrl || (parsed.mod && !isMac);
    const expectedMeta = parsed.meta || (parsed.mod && isMac);

    if (
        event.ctrlKey !== expectedCtrl ||
        event.metaKey !== expectedMeta ||
        event.altKey !== parsed.alt ||
        event.shiftKey !== parsed.shift
    ) {
        return false;
    }

    return event.code.toLowerCase() === parsed.code;
};

/**
 * Whether `event` matches `binding`.
 *
 * Matches against the physical `KeyboardEvent.code` so shortcuts work regardless of keyboard layout
 * or macOS Option characters. Ignores events without a code and IME composition events, and enforces
 * exact modifier matching.
 * Resolves the `'mod'` modifier to `metaKey` when `isMac` is `true` and `ctrlKey` otherwise.
 *
 * @docs-private
 */
export function kbqMatchShortcut(event: KeyboardEvent, binding: KbqShortcutBinding, isMac = false): boolean {
    if (!binding || !event.code || event.isComposing || event.keyCode === 229) {
        return false;
    }

    const shortcuts = typeof binding === 'string' ? [binding] : binding;

    for (const expression of shortcuts) {
        const parsed = getParsedShortcut(expression);

        if (parsed && matchesParsedShortcut(event, parsed, isMac)) {
            return true;
        }
    }

    return false;
}
