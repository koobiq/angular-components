import { ContentObserver } from '@angular/cdk/observers';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import type { ConnectionPositionPair } from '@angular/cdk/overlay';
import { Platform } from '@angular/cdk/platform';
import { type AfterViewInit, Directive, inject, input, type OnDestroy } from '@angular/core';
import { debounceTime, Subscription, throttleTime } from 'rxjs';
import {
    KBQ_OPTION_TOOLTIP_FALLBACK_PLACEMENTS,
    KBQ_WINDOW,
    KbqOption,
    PopUpPlacements
} from '@koobiq/components/core';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';

/**
 * Built-in overflow tooltip of a `kbq-option`: shows the full option text when the option clips it.
 * Opens beside the option — on the right, or on the left when nothing fits on the right — so it never
 * covers the neighbouring options; an explicit `kbqPlacement`/`kbqPlacementPriority` on the option wins.
 */
@Directive({
    selector: 'kbq-option',
    host: {
        '(mouseenter)': 'handleElementEnter()',
        '(mouseleave)': 'handleElementLeave()'
    }
})
export class KbqOptionTooltip extends KbqTooltipTrigger implements AfterViewInit, OnDestroy {
    private readonly option = inject(KbqOption);
    private readonly resizeObserver = inject(SharedResizeObserver);
    private readonly contentObserver = inject(ContentObserver);
    private readonly isBrowser = inject(Platform).isBrowser;
    private readonly window = inject(KBQ_WINDOW);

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
     * The hint repeats text the option had to clip, so `kbqTooltipDisabled="false"` cannot conjure one for an
     * option that fits.
     *
     * @docs-private
     */
    protected override readonly derivedDisabledWins = true;

    get textElement(): HTMLElement {
        return this.option.textElement!.nativeElement;
    }

    get isOverflown(): boolean {
        if (!this.isBrowser) return false;

        const textElement = this.textElement;

        // A two-line option's lines clip themselves, so they never widen this element's `scrollWidth`.
        return textElement.clientWidth < textElement.scrollWidth || this.hasClippedLine(textElement);
    }

    override ngAfterViewInit() {
        super.ngAfterViewInit();

        this.content = this.option.viewValue;
        this.setDerivedDisabled(!this.isOverflown);

        this.resizeSubscription = this.resizeObserver
            .observe(this.textElement)
            .pipe(debounceTime(this.debounceInterval))
            .subscribe(() => this.setDerivedDisabled(!this.isOverflown));

        this.contentObserverSubscription = this.contentObserver
            .observe(this.textElement)
            .pipe(throttleTime(this.debounceInterval))
            .subscribe(() => {
                this.setDerivedDisabled(!this.isOverflown);
                this.content = this.option.viewValue;
            });

        this.focusMonitorSubscription = this.focusMonitor
            .monitor(this.elementRef)
            .subscribe((origin) => (origin === 'keyboard' ? this.handleElementEnter() : this.handleElementLeave()));
    }

    override ngOnDestroy() {
        this.resizeSubscription.unsubscribe();
        this.contentObserverSubscription.unsubscribe();
        this.focusMonitorSubscription.unsubscribe();

        super.ngOnDestroy();
    }

    /**
     * Opens beside the option — right first, left as the only fallback — so the hint never covers the
     * neighbouring options. Resolved per positioning, not materialized into `placementPriority`, so an
     * explicit consumer `kbqPlacementPriority` or `kbqPlacement` (even `top`, the unset default) wins at
     * any point, including a binding that only later receives a value.
     */
    protected override getPrioritizedPositions(): ConnectionPositionPair[] {
        if (
            !this.placementPriority &&
            this.tooltipPlacementInput() === undefined &&
            this.placement === PopUpPlacements.Top
        ) {
            return this.getPriorityPlacementStrategy([...KBQ_OPTION_TOOLTIP_FALLBACK_PLACEMENTS]);
        }

        return super.getPrioritizedPositions();
    }

    /**
     * Whether one of the option's own line boxes is truncating its text. The ellipsis is part of the
     * condition, so a child clipping for another reason is not read as truncated text.
     */
    private hasClippedLine(textElement: HTMLElement): boolean {
        for (const line of Array.from(textElement.children)) {
            if (
                line.clientWidth < line.scrollWidth &&
                this.window.getComputedStyle(line).textOverflow.includes('ellipsis')
            ) {
                return true;
            }
        }

        return false;
    }

    handleElementEnter() {
        this.setDerivedDisabled(!this.isOverflown);
    }

    handleElementLeave() {
        this.setDerivedDisabled(true);
    }
}
