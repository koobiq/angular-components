import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { OverlayScrollbars } from 'overlayscrollbars';
import {
    KBQ_SCROLLBAR_OPTIONS,
    KbqNativeScrollbar,
    kbqNativeScrollbarOptionsProvider
} from '@koobiq/components/scrollbar';
import { DocsNextPageTitle } from './services/page-title';
import { DocsNextSlowNetworkBadge } from './ui/slow-network-badge';

@Component({
    selector: 'docs-next-app',
    imports: [RouterOutlet, DocsNextSlowNetworkBadge],
    template: '<router-outlet /><docs-next-slow-network-badge />',
    providers: [kbqNativeScrollbarOptionsProvider({ descendants: true })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [KbqNativeScrollbar]
})
export class DocsNextApp {
    constructor() {
        inject(DocsNextPageTitle);

        const document = inject(DOCUMENT);
        const destroyRef = inject(DestroyRef);
        const { hideDelay } = inject(KBQ_SCROLLBAR_OPTIONS);

        afterNextRender(() => {
            // Target the body so anchors, sticky navigation and scroll restoration still use the window.
            const scrollbar = OverlayScrollbars(document.body, {
                scrollbars: { theme: 'os-theme-dark docs-next-scrollbar', autoHide: 'scroll', autoHideDelay: hideDelay }
            });

            destroyRef.onDestroy(() => scrollbar.destroy());
        });
    }
}
