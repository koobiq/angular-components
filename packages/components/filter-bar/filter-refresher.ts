import { ChangeDetectionStrategy, Component, computed, inject, ViewEncapsulation } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqTestId } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION, KBQ_FILTER_BAR_HOST } from './filter-bar.types';

@Component({
    selector: 'kbq-filter-refresher, [kbq-filter-refresher]',
    imports: [
        KbqButtonModule,
        KbqIconModule,
        KbqTestId
    ],
    template: `
        <button
            kbq-button
            kbqTestId="filter-bar-refresher-refresh"
            type="button"
            color="contrast"
            kbqStyle="transparent"
            [attr.aria-label]="localeConfiguration().refresher.refresh"
        >
            <i kbq-icon="kbq-arrow-rotate-right_16" aria-hidden="true"></i>
        </button>
        <button
            kbq-button
            kbqTestId="filter-bar-refresher-settings"
            type="button"
            color="contrast"
            kbqStyle="transparent"
            [attr.aria-label]="localeConfiguration().refresher.settings"
        >
            <i kbq-icon="kbq-chevron-down_16" aria-hidden="true"></i>
        </button>
    `,
    styleUrl: 'filter-refresher.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-filter-refresher'
    }
})
export class KbqFilterRefresher {
    /** KbqFilterBar host seam */
    private readonly filterBar = inject(KBQ_FILTER_BAR_HOST, { optional: true });

    /**
     * Localized strings of the filter-bar, falling back to the defaults outside a bar.
     *
     * @docs-private
     */
    protected readonly localeConfiguration = computed(
        () => this.filterBar?.localeConfiguration() ?? KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION
    );
}
