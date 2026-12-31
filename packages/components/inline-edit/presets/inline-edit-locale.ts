import { InjectionToken, type Provider } from '@angular/core';
import {
    type KbqDeepPartial,
    type KbqInlineEditLocaleConfiguration,
    kbqLocaleConfigurationOverrideProvider,
    ruRULocaleData
} from '@koobiq/components/core';

/** Localization configuration for the empty value of an inline edit. */
export const KBQ_INLINE_EDIT_LOCALE_CONFIGURATION = new InjectionToken<KbqInlineEditLocaleConfiguration>(
    'KbqInlineEditLocaleConfiguration',
    { factory: () => ruRULocaleData.inlineEdit }
);

/**
 * Utility provider for `KBQ_INLINE_EDIT_LOCALE_CONFIGURATION`. Only the strings you pass are overridden;
 * the rest keep following the active locale.
 */
export const kbqInlineEditLocaleConfigurationProvider = (
    configuration: KbqDeepPartial<KbqInlineEditLocaleConfiguration>
): Provider => kbqLocaleConfigurationOverrideProvider('inlineEdit', configuration);
