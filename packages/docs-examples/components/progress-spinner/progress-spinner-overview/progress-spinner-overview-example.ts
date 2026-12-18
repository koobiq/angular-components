import { afterNextRender, ChangeDetectionStrategy, Component, type OnDestroy, signal } from '@angular/core';
import { KbqProgressSpinnerModule } from '@koobiq/components/progress-spinner';

const DELAY: number = 300;
const STEP: number = 4;
const MAX_PERCENT: number = 100;

/**
 * @title Basic progress spinner
 */
@Component({
    selector: 'progress-spinner-overview-example',
    imports: [KbqProgressSpinnerModule],
    template: `
        <small [style.width.px]="40">{{ percent() }}%</small>
        <kbq-progress-spinner [value]="percent()" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-row'
    }
})
export class ProgressSpinnerOverviewExample implements OnDestroy {
    private intervalId?: ReturnType<typeof setInterval>;

    readonly percent = signal(0);

    constructor() {
        afterNextRender(() => {
            this.intervalId = setInterval(
                () => this.percent.update((value) => (value + STEP) % (MAX_PERCENT + STEP)),
                DELAY
            );
        });
    }

    ngOnDestroy() {
        clearInterval(this.intervalId);
    }
}
