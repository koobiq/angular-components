import {
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    computed,
    effect,
    inject,
    input,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqTestId } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { KBQ_FILTER_BAR_HOST } from '../filter-bar.types';
import { KbqBasePipe } from './base-pipe';
import { KbqPipeState } from './pipe-state';

@Component({
    selector: 'kbq-pipe-button',
    imports: [
        KbqIconModule,
        KbqButtonModule,
        KbqPipeState,
        KbqTooltipTrigger,
        KbqTestId
    ],
    template: `
        @let strings = localeConfiguration().pipe;

        <button
            type="button"
            class="kbq-pipe__remove-button"
            kbq-button
            kbqTestId="filter-bar-pipe-remove-button"
            [kbqTooltip]="pipe.data.cleanable ? strings.clearButtonTooltip : strings.removeButtonTooltip"
            [attr.aria-label]="pipe.data.cleanable ? strings.clearButtonTooltip : strings.removeButtonTooltip"
            [disabled]="pipe.data.disabled"
            [kbqPipeState]="pipe.data"
            [kbqTooltipDisabled]="pipe.data.disabled"
            (click)="pipe.data.cleanable ? pipe.onClear() : pipe.onRemove()"
        >
            <i kbq-icon="kbq-xmark-s_16" aria-hidden="true" [color]="pipe.data.disabled ? 'empty' : 'contrast'"></i>
        </button>
    `,
    styleUrl: 'pipe-button.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-pipe-button'
    }
})
export class KbqPipeButton {
    /** KbqPipe instance */
    protected readonly pipe = inject(KbqBasePipe);

    /** KbqFilterBar instance */
    protected readonly filterBar = inject(KBQ_FILTER_BAR_HOST);

    /** @docs-private */
    protected readonly changeDetectorRef = inject(ChangeDetectorRef);

    /** enables/disables read-only state */
    readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });

    /**
     * Localized strings of the filter-bar.
     *
     * @docs-private
     */
    protected readonly localeConfiguration = computed(() => this.filterBar.localeConfiguration());

    constructor() {
        this.pipe.stateChanges.pipe(takeUntilDestroyed()).subscribe(() => this.changeDetectorRef.markForCheck());

        // Reading the filter signal subscribes this effect; the pipe template renders plain `data`
        // (not signals), so mark it for check whenever the filter changes — replaces the retired `changes` bus.
        effect(() => {
            this.filterBar.filter();
            this.changeDetectorRef.markForCheck();
        });
    }
}
