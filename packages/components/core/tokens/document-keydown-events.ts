import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, InjectionToken, NgZone, PLATFORM_ID } from '@angular/core';
import { EMPTY, Observable, share } from 'rxjs';

/**
 * Shared stream of `keydown` events dispatched on `DOCUMENT`.
 *
 * Uses a single native event listener registered outside Angular's zone and torn down automatically
 * once the last subscriber unsubscribes. Subscribers receive events synchronously, so calling
 * `event.preventDefault()` takes effect immediately. Returns `EMPTY` outside a browser environment.
 */
export const KBQ_DOCUMENT_KEYDOWN_EVENTS = new InjectionToken<Observable<KeyboardEvent>>(
    '[KBQ_DOCUMENT_KEYDOWN_EVENTS]',
    {
        factory: (): Observable<KeyboardEvent> => {
            if (!isPlatformBrowser(inject(PLATFORM_ID))) {
                return EMPTY;
            }

            const document = inject(DOCUMENT);
            const ngZone = inject(NgZone);
            const KeyboardEventType = document.defaultView?.KeyboardEvent ?? KeyboardEvent;

            return new Observable<KeyboardEvent>((subscriber) =>
                ngZone.runOutsideAngular(() => {
                    const listener = (event: Event) => {
                        if (event instanceof KeyboardEventType) subscriber.next(event);
                    };

                    document.addEventListener('keydown', listener);

                    return () => document.removeEventListener('keydown', listener);
                })
            ).pipe(share());
        }
    }
);
