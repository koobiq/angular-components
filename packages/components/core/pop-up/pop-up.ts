import { coerceCssPixelValue } from '@angular/cdk/coercion';
import {
    ChangeDetectorRef,
    DestroyRef,
    Directive,
    ElementRef,
    EventEmitter,
    inject,
    Injector,
    type OnDestroy,
    Renderer2,
    RendererStyleFlags2,
    type Signal,
    signal,
    TemplateRef
} from '@angular/core';
import { type Observable, Subject } from 'rxjs';
import { kbqAfterAnimations, kbqAnimationsDisabled } from '../animation/animations-state';
import { KBQ_POINTER_INTERACTION } from '../pointer-interaction/pointer-interaction';
import { PopUpPlacements, PopUpVisibility } from './constants';
import { kbqGetPopUpArrowShift } from './pop-up-positioning';
import type { KbqPopUpTrigger } from './pop-up-trigger';

@Directive({
    host: {
        '(mouseenter)': 'setHovered(true)',
        '(mouseleave)': 'setHovered(false)'
    }
})
export abstract class KbqPopUp implements OnDestroy {
    protected readonly renderer: Renderer2 = inject(Renderer2);
    private readonly hostElementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    protected readonly changeDetectorRef: ChangeDetectorRef = inject(ChangeDetectorRef);
    readonly destroyRef = inject(DestroyRef);
    private readonly hostInjector = inject(Injector);
    private readonly pointerInteraction = inject(KBQ_POINTER_INTERACTION);

    private readonly hoveredState = signal(false);

    /**
     * Whether the pop-up appears without motion.
     *
     * @docs-private
     */
    protected readonly animationsDisabled = kbqAnimationsDisabled();

    /** Whether the pointer is over the pop-up. */
    readonly hovered: Signal<boolean> = this.hoveredState.asReadonly();

    private readonly classMapState = signal({});
    private resolvedPlacement = 'top';
    private appliedArrowShift: { x: string; y: string } | null = null;
    private readonly visibilityState = signal(PopUpVisibility.Initial);
    private showTimeoutId: any;
    private hideTimeoutId: any;

    /** Handler bound on the pop-up element to hide it on `mouseleave`, or `null` while none is bound. */
    private hideOnMouseLeave: (() => void) | null = null;
    private showAnimation?: { destroy(): void };
    private hideAnimation?: { destroy(): void };

    trigger: KbqPopUpTrigger<unknown> | undefined;
    header: string | TemplateRef<unknown> = '';
    content: string | TemplateRef<unknown> = '';
    context: { $implicit: unknown } | null = null;
    arrow: boolean = false;

    /** Whether the arrow points at the origin center while the panel keeps its placement. Defaults to `false`. */
    arrowCentered = false;

    /** Distance from a panel edge to the arrow center, in pixels. Defaults to `0`. */
    protected arrowCenterInset = 0;
    defaultPaddings: boolean = false;
    offset: number | null = null;
    visibleChange = new EventEmitter<boolean>();
    protected abstract prefix: string;

    /** Subject for notifying that the tooltip has been hidden from the view */
    protected readonly onHideSubject = new Subject<void>();

    /** The element the pop-up measures and decorates: its host, unless a subclass renders a panel of its own. */
    protected get elementRef(): ElementRef<HTMLElement> {
        return this.hostElementRef;
    }

    /** CSS classes of the pop-up element: the placement, the custom class and the modifiers of the subclass. */
    get classMap() {
        return this.classMapState();
    }

    set classMap(value) {
        this.classMapState.set(value);
    }

    /** Stage of the pop-up's life: not shown yet, visible, or hidden. */
    get visibility(): PopUpVisibility {
        return this.visibilityState();
    }

    set visibility(value: PopUpVisibility) {
        this.visibilityState.set(value);
    }

    ngOnDestroy() {
        clearTimeout(this.showTimeoutId);
        clearTimeout(this.hideTimeoutId);
        this.hideAnimation?.destroy();

        this.removeEventListenerForHide();

        this.onHideSubject.complete();
        // Completed here rather than left dangling: the trigger subscribes to it once per show and keeps that
        // subscription for its own lifetime, so a trigger that outlives many pop-ups would otherwise accumulate
        // one live subscriber per show.
        this.visibleChange.complete();
    }

    isTemplateRef<C>(value: unknown): value is TemplateRef<C> {
        return value instanceof TemplateRef;
    }

    show(delay: number): void {
        // Symmetrical to the clearing `hide()` does: `KbqPopUpTrigger.show()` re-enters this method on every
        // re-hover while the pop-up stays attached, and without this each re-entry queues another show task.
        // The extra tasks outlive the very teardown meant to cancel them — the first one to fire resets
        // `showTimeoutId`, so `hide()` and `ngOnDestroy` then clear nothing and the rest run against a
        // destroyed component.
        if (this.showTimeoutId) {
            clearTimeout(this.showTimeoutId);
        }

        if (this.hideTimeoutId) {
            clearTimeout(this.hideTimeoutId);
        }

        this.hideAnimation?.destroy();
        this.hideAnimation = undefined;

        this.showTimeoutId = setTimeout(() => {
            this.showTimeoutId = undefined;

            // A re-hover re-enters `show()` on a pop-up already on screen, which has no entrance to wait for.
            const appearing = !this.isVisible();

            this.visibility = PopUpVisibility.Visible;
            this.visibleChange.emit(true);

            if (appearing) {
                this.waitForShowAnimation();
            }

            if (this.trigger?.triggerName === 'mouseenter') {
                this.addEventListenerForHide();
            }
        }, delay);
    }

    /**
     * Hides the popup after a specified delay.
     *
     * The hide timeout triggers the hiding of the popup by updating visibility and emitting relevant events.
     *
     * @param delay - The delay in milliseconds before hiding the popup.
     */
    hide(delay: number): void {
        if (this.showTimeoutId) {
            clearTimeout(this.showTimeoutId);
        }

        // Repeated `hide()` calls must not stack timers: without this the earliest pending timeout still
        // fires, hiding the pop-up before the delay of the call that actually replaced it has elapsed.
        if (this.hideTimeoutId) {
            clearTimeout(this.hideTimeoutId);
        }

        this.hideTimeoutId = setTimeout(() => {
            this.hideTimeoutId = undefined;
            if (this.hideAnimation) return;

            const waitForExit =
                !this.animationsDisabled &&
                this.visibility !== PopUpVisibility.Initial &&
                this.elementRef?.nativeElement.classList.contains('kbq-pop-up_exit-animated');

            this.visibility = PopUpVisibility.Hidden;

            if (waitForExit) {
                this.showAnimation?.destroy();
                this.removeEventListenerForHide();
                this.hideAnimation = kbqAfterAnimations(
                    () => this.elementRef?.nativeElement,
                    () => {
                        this.hideAnimation = undefined;
                        this.onHideSubject.next();
                    },
                    this.hostInjector
                );
            }

            this.visibleChange.emit(false);

            if (!waitForExit) this.onHideSubject.next();
        }, delay);
    }

    isVisible(): boolean {
        return this.visibility === PopUpVisibility.Visible;
    }

    updateClassMap(placement: string, customClass: string, classMap?: any): void {
        this.resolvedPlacement = placement;

        // `customClass` may be a whitespace-separated list of class names; expand it into
        // individual keys so the native `[class]` binding (which doesn't tokenise object keys)
        // applies each class correctly.
        const customClasses: Record<string, boolean> = {};

        for (const token of (customClass ?? '').split(/\s+/).filter(Boolean)) {
            customClasses[token] = true;
        }

        this.classMap = {
            [`${this.prefix}_placement-${placement}`]: true,
            ...customClasses,
            ...classMap
        };
    }

    /** Returns an observable that notifies when the tooltip has been hidden from view. */
    afterHidden(): Observable<void> {
        return this.onHideSubject.asObservable();
    }

    /** Records whether the pointer is over the pop-up, and lets the trigger re-evaluate its delayed hide. */
    protected setHovered(value: boolean): void {
        this.hoveredState.set(value);
        // Optional: a panel rendered on its own, without a trigger, is hoverable too.
        this.trigger?.handleHoverChange();
    }

    detectChanges(): void {
        this.changeDetectorRef.detectChanges();
    }

    /** Updates arrow geometry after the connected overlay applies a position. @docs-private */
    updateArrowPosition(): void {
        const element = this.elementRef?.nativeElement;

        if (!element) return;

        const point = this.trigger?.getArrowPoint();

        if (!point || !this.arrow || this.trigger?.stickToWindow) {
            this.resetArrowShift();

            return;
        }

        const panelRect = this.getPanelViewportRect(element);

        // Not laid out (detached or `display: none`): a stale shift is as wrong as a made-up one.
        if (!panelRect) {
            this.resetArrowShift();

            return;
        }

        const shift = kbqGetPopUpArrowShift(this.resolvedPlacement, panelRect, point, this.arrowCenterInset);
        const nextShift = { x: `${shift.x}px`, y: `${shift.y}px` };

        if (this.appliedArrowShift?.x === nextShift.x && this.appliedArrowShift.y === nextShift.y) return;

        this.renderer.setStyle(element, `--${this.prefix}-arrow-shift-x`, nextShift.x, RendererStyleFlags2.DashCase);
        this.renderer.setStyle(element, `--${this.prefix}-arrow-shift-y`, nextShift.y, RendererStyleFlags2.DashCase);
        this.appliedArrowShift = nextShift;
    }

    /**
     * Border box of the panel in viewport coordinates. `getBoundingClientRect` reflects the entrance
     * `scale(...)` transform — an empty box at `scale(0)` — while the `offset*` reads describe the laid-out
     * panel regardless of transforms; measuring the transformed box makes the arrow jump whenever this runs
     * between attach and the end of the show animation.
     */
    private getPanelViewportRect(element: HTMLElement): DOMRect | null {
        const { offsetWidth, offsetHeight } = element;

        if (!offsetWidth || !offsetHeight) return null;

        const offsetParent = element.offsetParent as HTMLElement | null;

        if (!offsetParent) return null;

        const parentRect = offsetParent.getBoundingClientRect();

        return new DOMRect(
            parentRect.left + element.offsetLeft,
            parentRect.top + element.offsetTop,
            offsetWidth,
            offsetHeight
        );
    }

    /** Removes the arrow shift written earlier, if any. */
    private resetArrowShift(): void {
        if (!this.appliedArrowShift) return;

        const element = this.elementRef?.nativeElement;

        if (!element) return;

        this.renderer.removeStyle(element, `--${this.prefix}-arrow-shift-x`, RendererStyleFlags2.DashCase);
        this.renderer.removeStyle(element, `--${this.prefix}-arrow-shift-y`, RendererStyleFlags2.DashCase);
        this.appliedArrowShift = null;
    }

    /**
     * Called once the pop-up has animated in.
     */
    protected afterShowAnimation(): void {}

    /** Calls `afterShowAnimation()` once the pop-up has animated in. */
    private waitForShowAnimation(): void {
        this.showAnimation?.destroy();
        this.showAnimation = kbqAfterAnimations(
            // Read once rendered: a subclass queries the animated element from its view.
            () => this.elementRef?.nativeElement,
            () => this.afterShowAnimation(),
            this.hostInjector
        );
    }

    /** Binds the `mouseleave` hide listener on the pop-up element, at most once per instance. */
    protected addEventListenerForHide() {
        if (this.hideOnMouseLeave) return;

        this.hideOnMouseLeave = () => {
            if (!this.pointerInteraction.active()) this.hide(0);
        };

        this.elementRef.nativeElement.addEventListener('mouseleave', this.hideOnMouseLeave);
    }

    /** Unbinds the `mouseleave` hide listener bound by {@link addEventListenerForHide}. */
    private removeEventListenerForHide() {
        if (!this.hideOnMouseLeave) return;

        this.elementRef.nativeElement.removeEventListener('mouseleave', this.hideOnMouseLeave);

        this.hideOnMouseLeave = null;
    }

    protected setStickPosition() {
        const trigger = this.trigger;

        if (!trigger?.stickToWindow) return;

        const oppositeSide = {
            [PopUpPlacements.Top]: PopUpPlacements.Bottom,
            [PopUpPlacements.Bottom]: PopUpPlacements.Top,
            [PopUpPlacements.Right]: PopUpPlacements.Left,
            [PopUpPlacements.Left]: PopUpPlacements.Right
        }[trigger.stickToWindow];

        if (!oppositeSide) return;

        this.arrow = false;

        if (trigger.container) {
            const { width, height } = this.elementRef.nativeElement.getBoundingClientRect();
            const { right, left, top, bottom } = trigger.container.getBoundingClientRect();

            if (trigger.stickToWindow === PopUpPlacements.Right) {
                this.renderer.setStyle(trigger.overlayRef?.overlayElement, 'left', coerceCssPixelValue(right - width));
            } else if (trigger.stickToWindow === PopUpPlacements.Left) {
                this.renderer.setStyle(trigger.overlayRef?.overlayElement, 'left', coerceCssPixelValue(left));
            } else if (trigger.stickToWindow === PopUpPlacements.Top) {
                this.renderer.setStyle(trigger.overlayRef?.overlayElement, 'top', coerceCssPixelValue(top));
            } else if (trigger.stickToWindow === PopUpPlacements.Bottom) {
                this.renderer.setStyle(trigger.overlayRef?.overlayElement, 'top', coerceCssPixelValue(bottom - height));
            }

            this.renderer.setStyle(trigger.overlayRef?.overlayElement, 'right', 'unset');
            this.renderer.setStyle(trigger.overlayRef?.overlayElement, 'bottom', 'unset');
        } else {
            this.renderer.setStyle(trigger.overlayRef?.overlayElement, trigger.stickToWindow, 0);
            this.renderer.setStyle(trigger.overlayRef?.overlayElement, oppositeSide, 'unset');
        }
    }
}
