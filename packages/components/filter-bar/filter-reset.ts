import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqTestId } from '@koobiq/components/core';
import { KBQ_FILTER_BAR_HOST, type KbqFilter } from './filter-bar.types';

@Component({
    selector: 'kbq-filter-reset',
    imports: [KbqButtonModule, KbqTestId],
    template: `
        <button
            kbq-button
            kbqTestId="filter-bar-reset-button"
            type="button"
            color="theme"
            kbqStyle="transparent"
            (click)="resetFilter()"
        >
            <ng-content>{{ buttonName() }}</ng-content>
        </button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-filter-reset'
    }
})
export class KbqFilterReset {
    /** KbqFilterBar host seam */
    private readonly filterBar = inject(KBQ_FILTER_BAR_HOST);

    /** Event that is generated whenever the user reset a filter. */
    readonly onResetFilter = output<KbqFilter | null>();

    /**
     * Default label of the reset button, shown when no content is projected.
     *
     * @docs-private
     */
    protected readonly buttonName = computed(() => this.filterBar.localeConfiguration().reset.buttonName);

    protected resetFilter() {
        this.onResetFilter.emit(this.filterBar.filter()!);

        this.filterBar.onResetFilter.next(true);
    }
}
