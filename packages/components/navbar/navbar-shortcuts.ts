import { InjectionToken, type Provider } from '@angular/core';
import type { KbqShortcutBinding } from '@koobiq/components/core';

export const DEFAULT_NAVBAR_TOGGLE_SHORTCUT = ['ctrl+Slash', 'ctrl+NumpadDivide'] as const;

/**
 * Keyboard shortcut configuration for `KbqNavbarToggle`.
 *
 * @docs-private
 */
export interface KbqNavbarShortcutsConfig {
    /**
     * Shortcut that expands or collapses the vertical navbar. Set to `null` to disable.
     * Defaults to `['ctrl+Slash', 'ctrl+NumpadDivide']`.
     */
    readonly toggle?: KbqShortcutBinding;
}

/**
 * Configures the keyboard shortcuts for `KbqNavbarToggle`.
 *
 * @docs-private
 */
export const KBQ_NAVBAR_SHORTCUTS = new InjectionToken<KbqNavbarShortcutsConfig>('[KBQ_NAVBAR_SHORTCUTS]', {
    factory: (): KbqNavbarShortcutsConfig => ({
        toggle: [...DEFAULT_NAVBAR_TOGGLE_SHORTCUT]
    })
});

/**
 * Provides keyboard shortcut overrides for `KbqNavbarToggle`.
 *
 * @docs-private
 */
export function kbqNavbarShortcutsProvider(config: KbqNavbarShortcutsConfig): Provider {
    return {
        provide: KBQ_NAVBAR_SHORTCUTS,
        useValue: config
    };
}
