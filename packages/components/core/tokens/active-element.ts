import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, InjectionToken, NgZone, PLATFORM_ID } from '@angular/core';
import { distinctUntilChanged, Observable, of, shareReplay } from 'rxjs';
import { KBQ_WINDOW } from './window';

const pierceShadowRoot = (element: Element | null): Element | null => {
    let active = element;

    while (active?.shadowRoot?.activeElement) {
        active = active.shadowRoot.activeElement;
    }

    return active;
};

const normalizeActiveElement = (document: Document, element: Element | null): Element | null => {
    const active = pierceShadowRoot(element);

    if (!active || active === document.body || active === document.documentElement) {
        return null;
    }

    return active;
};

/**
 * Shared stream of the currently focused element in `DOCUMENT`, piercing open Shadow DOM roots.
 *
 * Emits the current active element on subscribe and updates on `focusin`, `focusout`, and `window`
 * `blur` outside Angular's zone. Emits `null` when nothing specific is focused (`document.body`,
 * `document.documentElement`, or blurred window). Returns `of(null)` outside a browser environment.
 */
export const KBQ_ACTIVE_ELEMENT = new InjectionToken<Observable<Element | null>>('[KBQ_ACTIVE_ELEMENT]', {
    factory: (): Observable<Element | null> => {
        if (!isPlatformBrowser(inject(PLATFORM_ID))) {
            return of(null);
        }

        const document = inject(DOCUMENT);
        const ngZone = inject(NgZone);
        const windowRef = inject(KBQ_WINDOW);

        return new Observable<Element | null>((subscriber) =>
            ngZone.runOutsideAngular(() => {
                let observedRoots = new Set<ShadowRoot>();

                const observeFocus = (element: Element | null) => {
                    // Moves within one shadow root are retargeted to the same host at document.
                    const roots = new Set<ShadowRoot>();
                    let root = element?.getRootNode();

                    while (root instanceof ShadowRoot) {
                        roots.add(root);
                        root = root.host.getRootNode();
                    }

                    for (const observed of observedRoots) {
                        if (roots.has(observed)) continue;

                        observed.removeEventListener('focusin', onFocusIn, true);
                        observed.removeEventListener('focusout', onFocusOut, true);
                    }

                    for (const next of roots) {
                        if (observedRoots.has(next)) continue;

                        next.addEventListener('focusin', onFocusIn, true);
                        next.addEventListener('focusout', onFocusOut, true);
                    }

                    observedRoots = roots;
                    subscriber.next(element);
                };

                const onFocusIn = (event: Event) => {
                    const active = normalizeActiveElement(document, document.activeElement);

                    if (active) {
                        observeFocus(active);

                        return;
                    }

                    const target = event.composedPath?.()[0] ?? event.target;

                    observeFocus(target instanceof Element ? normalizeActiveElement(document, target) : null);
                };

                const onFocusOut = (event: Event) => {
                    const related = event instanceof FocusEvent ? event.relatedTarget : null;

                    observeFocus(related instanceof Element ? normalizeActiveElement(document, related) : null);
                };

                const onWindowBlur = () => subscriber.next(null);

                document.addEventListener('focusin', onFocusIn, true);
                document.addEventListener('focusout', onFocusOut, true);
                windowRef?.addEventListener?.('blur', onWindowBlur);
                observeFocus(normalizeActiveElement(document, document.activeElement));

                return () => {
                    for (const root of observedRoots) {
                        root.removeEventListener('focusin', onFocusIn, true);
                        root.removeEventListener('focusout', onFocusOut, true);
                    }

                    document.removeEventListener('focusin', onFocusIn, true);
                    document.removeEventListener('focusout', onFocusOut, true);
                    windowRef?.removeEventListener?.('blur', onWindowBlur);
                };
            })
        ).pipe(distinctUntilChanged(), shareReplay({ bufferSize: 1, refCount: true }));
    }
});
