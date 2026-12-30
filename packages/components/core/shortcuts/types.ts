import type { ElementRef, Signal } from '@angular/core';
import type { KbqHotkeyScope } from './scope';

/**
 * Physical key codes defined by the W3C UI Events `KeyboardEvent.code` specification.
 */
export type KbqKeyboardCode =
    | 'KeyA'
    | 'KeyB'
    | 'KeyC'
    | 'KeyD'
    | 'KeyE'
    | 'KeyF'
    | 'KeyG'
    | 'KeyH'
    | 'KeyI'
    | 'KeyJ'
    | 'KeyK'
    | 'KeyL'
    | 'KeyM'
    | 'KeyN'
    | 'KeyO'
    | 'KeyP'
    | 'KeyQ'
    | 'KeyR'
    | 'KeyS'
    | 'KeyT'
    | 'KeyU'
    | 'KeyV'
    | 'KeyW'
    | 'KeyX'
    | 'KeyY'
    | 'KeyZ'
    | 'Digit0'
    | 'Digit1'
    | 'Digit2'
    | 'Digit3'
    | 'Digit4'
    | 'Digit5'
    | 'Digit6'
    | 'Digit7'
    | 'Digit8'
    | 'Digit9'
    | 'Enter'
    | 'NumpadEnter'
    | 'Escape'
    | 'Space'
    | 'Tab'
    | 'Backspace'
    | 'Delete'
    | 'Insert'
    | 'ArrowUp'
    | 'ArrowDown'
    | 'ArrowLeft'
    | 'ArrowRight'
    | 'Home'
    | 'End'
    | 'PageUp'
    | 'PageDown'
    | 'BracketLeft'
    | 'BracketRight'
    | 'Slash'
    | 'Backslash'
    | 'IntlBackslash'
    | 'Minus'
    | 'Equal'
    | 'Comma'
    | 'Period'
    | 'Semicolon'
    | 'Quote'
    | 'Backquote'
    | 'Numpad0'
    | 'Numpad1'
    | 'Numpad2'
    | 'Numpad3'
    | 'Numpad4'
    | 'Numpad5'
    | 'Numpad6'
    | 'Numpad7'
    | 'Numpad8'
    | 'Numpad9'
    | 'NumpadAdd'
    | 'NumpadSubtract'
    | 'NumpadMultiply'
    | 'NumpadDivide'
    | 'NumpadDecimal'
    | 'F1'
    | 'F2'
    | 'F3'
    | 'F4'
    | 'F5'
    | 'F6'
    | 'F7'
    | 'F8'
    | 'F9'
    | 'F10'
    | 'F11'
    | 'F12'
    | 'F13'
    | 'F14'
    | 'F15'
    | 'F16'
    | 'F17'
    | 'F18'
    | 'F19'
    | 'F20'
    | 'F21'
    | 'F22'
    | 'F23'
    | 'F24';

/**
 * Modifier tokens supported in shortcut expressions.
 *
 * `mod` resolves to `metaKey` (Command) on macOS (`KBQ_PLATFORM_MAC`) and `ctrlKey` elsewhere.
 */
export type KbqShortcutModifier = 'mod' | 'ctrl' | 'meta' | 'alt' | 'shift';

type KbqPrimaryModifier = Extract<KbqShortcutModifier, 'mod' | 'ctrl' | 'meta'>;

type KbqModifierPrefix =
    | ''
    | `${KbqShortcutModifier}+`
    | `${KbqPrimaryModifier}+shift+`
    | `${KbqPrimaryModifier}+alt+`
    | 'alt+shift+'
    | `${KbqPrimaryModifier}+alt+shift+`;

/**
 * Keyboard shortcut expression combining optional modifiers with a physical {@link KbqKeyboardCode}
 * (for example, `'mod+KeyK'`, `'ctrl+Slash'`, `'BracketLeft'`, `'mod+shift+KeyP'`).
 */
export type KbqShortcut = `${KbqModifierPrefix}${KbqKeyboardCode}`;

/**
 * Shortcut binding accepting a single expression, multiple alternative expressions, or `null` to disable.
 */
export type KbqShortcutBinding = KbqShortcut | readonly KbqShortcut[] | null;

/**
 * Configuration options for {@link kbqInjectShortcut}.
 */
export interface KbqShortcutOptions {
    /**
     * Whether to call `event.preventDefault()` when the shortcut matches. Defaults to `true`.
     */
    readonly preventDefault?: boolean;

    /**
     * Whether the shortcut triggers while focus is in an editable element
     * (`<input>`, `<textarea>`, or `[contenteditable]`). Defaults to `false`.
     */
    readonly allowInInput?: boolean;

    /**
     * Reactive guard controlling whether the shortcut is active without re-subscribing.
     * Defaults to always enabled.
     */
    readonly enabled?: Signal<boolean> | (() => boolean);

    /**
     * Where focus must reside for the shortcut to fire: `'document'` listens anywhere within the
     * active scope, `'host'` requires focus inside the component or directive's `ElementRef`, and
     * an explicit `ElementRef` (or a `viewChild` signal of one) restricts handling to that subtree.
     * Defaults to `'document'`.
     */
    readonly target?: 'document' | 'host' | ElementRef<Element> | Signal<ElementRef<Element> | undefined>;

    /**
     * Scope that gates this shortcut: omit to inherit `KBQ_HOTKEY_SCOPE` from DI (or the root scope
     * when none is provided), pass a `KbqHotkeyScope` explicitly, or pass `'global'` to fire
     * regardless of the active scope stack. Defaults to the inherited DI scope.
     */
    readonly scope?: KbqHotkeyScope | 'global';

    /**
     * Whether to ignore events that already have `event.defaultPrevented === true`. Defaults to `true`.
     */
    readonly ignorePrevented?: boolean;
}
