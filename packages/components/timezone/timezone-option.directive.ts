import { ContentObserver } from '@angular/cdk/observers';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import type { ConnectionPositionPair } from '@angular/cdk/overlay';
import { Platform } from '@angular/cdk/platform';
import { type AfterViewInit, Directive, inject, input, type OnDestroy } from '@angular/core';
import { debounceTime, Subscription, throttleTime } from 'rxjs';
import { KBQ_OPTION_TOOLTIP_FALLBACK_PLACEMENTS, PopUpPlacements } from '@koobiq/components/core';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { KbqTimezoneOption } from './timezone-option.component';

/**
 * Rows of the city list an option shows before it clamps. Kept in step with the `-webkit-line-clamp` of
 * `.kbq-timezone-option__cities`.
 *
 * @docs-private
 */
export const TOOLTIP_VISIBLE_ROWS_COUNT = 3;

@Directive({
    selector: 'kbq-timezone-option',
    host: {
        '(mouseenter)': 'handleElementEnter()',
        '(mouseleave)': 'handleElementLeave()'
    }
})
export class KbqTimezoneOptionTooltip extends KbqTooltipTrigger implements AfterViewInit, OnDestroy {
    private readonly option = inject(KbqTimezoneOption);
    private readonly resizeObserver = inject(SharedResizeObserver);
    private readonly contentObserver = inject(ContentObserver);
    private readonly platform = inject(Platform);

    /**
     * Overrides the tooltip's hoverable default. The overflow hint floats over the neighbouring options of a
     * scrolling list, so a pointer-capturing pane would swallow the click that selects them.
     */
    override readonly ignoreTooltipPointerEvents = input<boolean>(true);

    private readonly debounceInterval = 100;
    private resizeSubscription = Subscription.EMPTY;
    private contentObserverSubscription = Subscription.EMPTY;
    private focusMonitorSubscription = Subscription.EMPTY;

    /**
     * The hint shows rows the option had to clip, so `kbqTooltipDisabled="false"` cannot conjure one for an
     * option that fits.
     *
     * @docs-private
     */
    protected override readonly derivedDisabledWins = true;

    constructor() {
        super();
        this.tooltipPlacement = PopUpPlacements.Right;
    }

    override ngAfterViewInit(): void {
        if (!this.platform.isBrowser) return;

        super.ngAfterViewInit();

        const tooltipContentWrapper = this.option.tooltipContentWrapper();

        this.content = this.option.tooltipViewValue;
        this.checkTooltipDisabled();

        this.resizeSubscription = this.resizeObserver
            .observe(tooltipContentWrapper.nativeElement)
            .pipe(debounceTime(this.debounceInterval))
            .subscribe(this.checkTooltipDisabled);

        this.contentObserverSubscription = this.contentObserver
            .observe(this.option.tooltipContent().nativeElement)
            .pipe(throttleTime(this.debounceInterval))
            .subscribe(() => {
                this.content = this.option.tooltipViewValue;
                this.checkTooltipDisabled();
            });

        this.focusMonitorSubscription = this.focusMonitor
            .monitor(this.elementRef)
            .subscribe((origin) => (origin === 'keyboard' ? this.handleElementEnter() : this.handleElementLeave()));
    }

    override ngOnDestroy(): void {
        this.resizeSubscription.unsubscribe();
        this.contentObserverSubscription.unsubscribe();
        this.focusMonitorSubscription.unsubscribe();

        super.ngOnDestroy();
    }

    /**
     * Opens beside the option — right first, left as the only fallback — so the hint never covers the
     * neighbouring options. Resolved per positioning, not materialized into `placementPriority`, so an
     * explicit consumer `kbqPlacementPriority` or `kbqPlacement` wins at any point, including a binding that
     * only later receives a value.
     */
    protected override getPrioritizedPositions(): ConnectionPositionPair[] {
        if (!this.placementPriority && this.tooltipPlacementInput() === undefined) {
            return this.getPriorityPlacementStrategy([...KBQ_OPTION_TOOLTIP_FALLBACK_PLACEMENTS]);
        }

        return super.getPrioritizedPositions();
    }

    handleElementEnter(): void {
        // Re-read rather than trust the content observer: it is throttled, so a hover landing right after a
        // keystroke would otherwise open a hint listing the cities the search has just removed.
        this.content = this.option.tooltipViewValue;
        this.checkTooltipDisabled();
    }

    handleElementLeave(): void {
        this.setDerivedDisabled(true);
    }

    /**
     * Derived rather than assigned: writing `disabled` directly would be read back as the consumer's own
     * `kbqTooltipDisabled` (see `KbqTooltipTrigger.setDerivedDisabled`), so a later measurement could
     * silently overwrite an explicit binding and vice versa. `applyDisabled` already no-ops when the folded
     * value is unchanged, so a resize frame that reports the same line count still costs nothing extra.
     */
    private checkTooltipDisabled = () => {
        if (!this.platform.isBrowser) return;

        const count: number = this.option.tooltipContent().nativeElement.getClientRects().length;

        this.setDerivedDisabled(count <= TOOLTIP_VISIBLE_ROWS_COUNT);
    };
}
