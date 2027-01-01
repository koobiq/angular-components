import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    NavigationCancel,
    NavigationEnd,
    NavigationError,
    NavigationSkipped,
    NavigationStart,
    Router
} from '@angular/router';
import { DocsNextLoading } from '../services/loading';

// Skip the indicator entirely for near-instant page changes.
const SHOW_DELAY = 30;

@Component({
    selector: 'docs-next-route-progress',
    template: '',
    styleUrl: './route-progress.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        role: 'progressbar',
        '(animationend)': "state() === 'finishing' && state.set('idle')",
        'aria-hidden': 'true',
        '[class.docs-next-route-progress_running]': 'state() === "running"',
        '[class.docs-next-route-progress_finishing]': 'state() === "finishing"'
    }
})
export class DocsNextRouteProgress {
    private readonly loading = inject(DocsNextLoading);

    private readonly navigating = signal(false);
    private readonly busy = computed(() => this.navigating() || this.loading.busy());

    protected readonly state = signal<'idle' | 'running' | 'finishing'>('idle');

    constructor() {
        const router = inject(Router);

        router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
            if (event instanceof NavigationStart && event.url.split(/[?#]/)[0] !== router.url.split(/[?#]/)[0]) {
                this.navigating.set(true);
            } else if (
                event instanceof NavigationEnd ||
                event instanceof NavigationCancel ||
                event instanceof NavigationError ||
                event instanceof NavigationSkipped
            ) {
                this.navigating.set(false);
            }
        });

        effect((onCleanup) => {
            if (this.busy()) {
                const timer = setTimeout(() => {
                    if (this.busy()) this.state.set('running');
                }, SHOW_DELAY);

                onCleanup(() => clearTimeout(timer));
            } else if (untracked(this.state) === 'running') {
                this.state.set('finishing');
            }
        });
    }
}
