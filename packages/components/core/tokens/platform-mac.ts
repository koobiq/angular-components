import { isPlatformBrowser } from '@angular/common';
import { inject, InjectionToken, PLATFORM_ID } from '@angular/core';
import { KBQ_WINDOW } from './window';

interface NavigatorWithUserAgentData extends Navigator {
    readonly userAgentData?: {
        readonly platform?: string;
    };
}

/**
 * Whether the current platform is macOS.
 *
 * Returns `false` outside a browser environment unless overridden via dependency injection
 * (for example, from the `User-Agent` header during server-side rendering or in unit tests).
 */
export const KBQ_PLATFORM_MAC = new InjectionToken<boolean>('[KBQ_PLATFORM_MAC]', {
    factory: (): boolean => {
        if (!isPlatformBrowser(inject(PLATFORM_ID))) {
            return false;
        }

        const navigator = inject(KBQ_WINDOW).navigator as NavigatorWithUserAgentData | undefined;
        const platform = navigator?.userAgentData?.platform || navigator?.platform || '';

        return /^mac/i.test(platform);
    }
});
