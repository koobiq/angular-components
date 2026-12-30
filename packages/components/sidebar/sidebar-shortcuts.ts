import { InjectionToken, type Provider } from '@angular/core';
import type { KbqShortcutBinding } from '@koobiq/components/core';

export const DEFAULT_SIDEBAR_SHORTCUTS = {
    toggleLeft: 'BracketLeft',
    toggleRight: 'BracketRight'
} as const;

/**
 * Keyboard shortcut configuration for `KbqSidebar`.
 *
 * @docs-private
 */
export interface KbqSidebarShortcutsConfig {
    /**
     * Shortcut that toggles a left-positioned sidebar. Set to `null` to disable. Defaults to `'BracketLeft'`.
     */
    readonly toggleLeft?: KbqShortcutBinding;

    /**
     * Shortcut that toggles a right-positioned sidebar. Set to `null` to disable. Defaults to `'BracketRight'`.
     */
    readonly toggleRight?: KbqShortcutBinding;
}

/**
 * Configures the keyboard shortcuts for `KbqSidebar`.
 *
 * @docs-private
 */
export const KBQ_SIDEBAR_SHORTCUTS = new InjectionToken<KbqSidebarShortcutsConfig>('[KBQ_SIDEBAR_SHORTCUTS]', {
    factory: (): KbqSidebarShortcutsConfig => ({
        ...DEFAULT_SIDEBAR_SHORTCUTS
    })
});

/**
 * Provides keyboard shortcut overrides for `KbqSidebar`.
 *
 * @docs-private
 */
export function kbqSidebarShortcutsProvider(config: KbqSidebarShortcutsConfig): Provider {
    return {
        provide: KBQ_SIDEBAR_SHORTCUTS,
        useValue: config
    };
}
