import { InjectionToken, type Provider } from '@angular/core';
import type { KbqShortcutBinding } from '@koobiq/components/core';

export const DEFAULT_MODAL_CONFIRM_SHORTCUT = [
    'ctrl+Enter',
    'mod+Enter',
    'ctrl+NumpadEnter',
    'mod+NumpadEnter'
] as const;

/**
 * Keyboard shortcut configuration for `KbqModalComponent`.
 *
 * @docs-private
 */
export interface KbqModalShortcutsConfig {
    /**
     * Shortcut that triggers the primary action (`[kbq-modal-main-action]` or confirm OK).
     * Set to `null` to disable. Defaults to Ctrl+Enter and platform Mod+Enter on either Enter key.
     */
    readonly confirm?: KbqShortcutBinding;
}

/**
 * Configures the keyboard shortcuts for `KbqModalComponent`.
 *
 * @docs-private
 */
export const KBQ_MODAL_SHORTCUTS = new InjectionToken<KbqModalShortcutsConfig>('[KBQ_MODAL_SHORTCUTS]', {
    factory: (): KbqModalShortcutsConfig => ({
        confirm: [...DEFAULT_MODAL_CONFIRM_SHORTCUT]
    })
});

/**
 * Provides keyboard shortcut overrides for `KbqModalComponent`.
 *
 * @docs-private
 */
export function kbqModalShortcutsProvider(config: KbqModalShortcutsConfig): Provider {
    return {
        provide: KBQ_MODAL_SHORTCUTS,
        useValue: config
    };
}
