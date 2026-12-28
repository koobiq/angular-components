import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    computed,
    type ElementRef,
    inject,
    Injectable,
    Injector,
    type Signal,
    signal
} from '@angular/core';
import { Router } from '@angular/router';
import { defer, finalize, Observable, of, switchMap } from 'rxjs';
import { KBQ_WINDOW } from '@koobiq/components/core';

/** What the site is waiting for besides a navigation, such as the content of the open page: the progress bar shows it. */
@Injectable({ providedIn: 'root' })
export class DocsNextLoading {
    private readonly document = inject(DOCUMENT);
    private readonly window = inject(KBQ_WINDOW);
    private readonly injector = inject(Injector);
    private readonly router = inject(Router);

    private readonly pending = signal(0);

    readonly busy = computed(() => this.pending() > 0);

    /** Counts the source as a wait from its subscription until it completes or is unsubscribed from. */
    track<T>(source: Observable<T>, skeleton: Signal<ElementRef<HTMLElement> | undefined>): Observable<T> {
        return defer(() => {
            this.pending.update((count) => count + 1);

            return source.pipe(
                switchMap((value) => this.reveal(value, skeleton()?.nativeElement)),
                finalize(() => this.pending.update((count) => count - 1))
            );
        });
    }

    private reveal<T>(value: T, skeleton?: HTMLElement): Observable<T> {
        // Cached responses arrive before the skeleton fades in. Leave those to the route transition.
        if (
            !skeleton ||
            !this.document.startViewTransition ||
            this.router.currentNavigation() ||
            this.window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
            Number(this.window.getComputedStyle(skeleton).opacity) === 0
        ) {
            return of(value);
        }

        return new Observable<T>((subscriber) => {
            const root = this.document.documentElement;

            root.classList.add('docs-next-content-transition');
            const transition = this.document.startViewTransition(() => {
                if (subscriber.closed) return;

                // Capture the new page only after Angular has replaced the skeleton and rendered the lead.
                return new Promise<void>((resolve) => {
                    afterNextRender(() => resolve(), { injector: this.injector });
                    subscriber.next(value);
                    subscriber.complete();
                });
            });

            // A second navigation can supersede this snapshot.
            const reset = () => root.classList.remove('docs-next-content-transition');

            transition.ready.then(reset, reset);
        });
    }
}
