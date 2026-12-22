import { normalizePassiveListenerOptions, Platform } from '@angular/cdk/platform';
import { DOCUMENT } from '@angular/common';
import {
    DestroyRef,
    Directive,
    ElementRef,
    inject,
    Injectable,
    isDevMode,
    NgZone,
    type Signal,
    signal,
    untracked
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    animationFrameScheduler,
    filter,
    interval,
    merge,
    type Observable,
    of,
    Subject,
    Subscription,
    switchMap,
    take,
    takeUntil,
    tap,
    timer
} from 'rxjs';
import { getSafeTriangleVertices, isPointInRect, isPointInTriangle, type KbqPoint } from './safe-area';
import { KBQ_SAFE_AREA_TRIGGER, type KbqSafeAreaTrigger } from './safe-area-trigger';

/**
 * How long the pointer may rest on a trigger inside another trigger's Safe Triangle before that Protected Pop-up
 * closes and this one opens. Same value as the switch delay of nested dropdowns.
 */
const SWITCH_GRACE_PERIOD = 50;

/** How long a Protected Pop-up stays open after the pointer has left it. Same value as the popover's hover delay. */
const LEAVE_DELAY = 500;

/**
 * How long after a `touchstart` a mouse event counts as one the browser emulates for the touch. Same value as the
 * CDK's touch buffer.
 */
const TOUCH_BUFFER = 650;

const passiveEventListenerOptions = normalizePassiveListenerOptions({ passive: true }) as EventListenerOptions;

const passiveCaptureEventListenerOptions = normalizePassiveListenerOptions({
    passive: true,
    capture: true
}) as EventListenerOptions;

/**
 * Keeps the Active Safe Area, the one Safe Area tracked in the page at a time, and the Safe Area Triggers whose
 * Protected Pop-up `kbqSafeArea` opened by hover and that are still open.
 *
 * @docs-private
 */
@Injectable({ providedIn: 'root' })
export class KbqActiveSafeArea {
    private readonly activeOwner = signal<KbqSafeArea | null>(null);
    private readonly endedSubject = new Subject<KbqSafeArea>();
    private readonly registered = new Set<KbqSafeArea>();
    private lastTouchTime = 0;

    /** The trigger that owns the Active Safe Area, `null` while none does. */
    readonly owner: Signal<KbqSafeArea | null> = this.activeOwner.asReadonly();

    /** Emits the trigger whose Safe Area has just ended. */
    readonly ended: Observable<KbqSafeArea> = this.endedSubject.asObservable();

    /** The triggers whose Protected Pop-up was opened by hover and is still open. */
    readonly entries: ReadonlySet<KbqSafeArea> = this.registered;

    constructor() {
        if (!inject(Platform).isBrowser) return;

        const document = inject(DOCUMENT);
        const listener = () => (this.lastTouchTime = Date.now());

        inject(NgZone).runOutsideAngular(() =>
            document.addEventListener('touchstart', listener, passiveCaptureEventListenerOptions)
        );
        inject(DestroyRef).onDestroy(() =>
            document.removeEventListener('touchstart', listener, passiveCaptureEventListenerOptions)
        );
    }

    /** Whether a mouse event fired now would be one the browser emulates after a touch. */
    followsTouch(): boolean {
        return Date.now() - this.lastTouchTime < TOUCH_BUFFER;
    }

    /** Makes the Safe Area of `owner` the Active Safe Area, ending the one that was active. */
    activate(owner: KbqSafeArea): void {
        const current = untracked(this.activeOwner);

        if (current === owner) return;

        if (current) this.end(current);

        this.activeOwner.set(owner);
    }

    /** Ends the Safe Area of `owner` if it is the Active Safe Area. */
    end(owner: KbqSafeArea): void {
        if (untracked(this.activeOwner) !== owner) return;

        this.activeOwner.set(null);
        this.endedSubject.next(owner);
    }

    /** Records a trigger whose Protected Pop-up was opened by hover. */
    register(entry: KbqSafeArea): void {
        this.registered.add(entry);
    }

    /** Forgets a trigger whose Protected Pop-up has closed. */
    unregister(entry: KbqSafeArea): void {
        this.registered.delete(entry);
    }

    /** Whether `entry` sits inside the Protected Pop-up of `ancestor` or of one of its descendants. */
    isAncestor(ancestor: KbqSafeArea, entry: KbqSafeArea): boolean {
        return ancestor !== entry && ancestor.contains(entry.element);
    }

    /** Closes the Protected Pop-up of every recorded trigger other than `entry` and its ancestors. */
    closeOthers(entry: KbqSafeArea): void {
        for (const other of [...this.registered]) {
            if (other !== entry && !this.isAncestor(other, entry)) other.close();
        }
    }
}

/**
 * Turns a pop-up trigger into a Safe Area Trigger: opens its Protected Pop-up when the pointer enters the trigger
 * and keeps it open while the pointer travels to it inside the Safe Triangle. The pop-up closes when the pointer
 * leaves the Safe Triangle before reaching it, or 500 ms after the pointer has left it. While the Safe Area of
 * another trigger is active, opening waits until it ends; a neighbor under the pointer opens after 50 ms or once
 * the pointer leaves the Safe Triangle. Only one Protected Pop-up of these triggers is open at a time, except a
 * pop-up opened from inside another, which stays open with it.
 *
 * A hover open does not move focus, and on close focus returns to the trigger only if it was inside the Protected
 * Pop-up. A click on the trigger does not close a pop-up opened by hover: move the pointer away or press `Escape`
 * inside the panel. On a dropdown trigger, `ArrowDown`, `Enter` and `Space` move focus into a panel opened by hover;
 * `ArrowDown` does so while `openByArrowDown` is `true`. A pop-up opened by hover has no backdrop. A pop-up opened
 * by keyboard, click or program is left to its trigger.
 *
 * A touch screen has no hover: a tap opens the pop-up as a click does, also on a popover with `kbqTrigger="hover"`.
 * In development mode the directive throws when the element carries several Safe Area Triggers, such as a popover
 * and a dropdown; a tooltip on the same element is fine. It does not work on nested dropdown triggers, which keep
 * the `safeArea` of their panel, or on `kbqPopoverConfirm`: a confirmation must not open on hover.
 *
 * The trigger provides `KBQ_SAFE_AREA_TRIGGER` on the same element; without one the directive does nothing. A
 * custom trigger implements `KbqSafeAreaTrigger` and adds `kbqSafeAreaTriggerProvider` to its providers.
 */
@Directive({
    selector: '[kbqSafeArea]',
    host: {
        '(mouseenter)': 'handleMouseEnter()',
        '(mouseleave)': 'handleMouseLeave($event)'
    },
    exportAs: 'kbqSafeArea'
})
export class KbqSafeArea {
    /** The element of the Safe Area Trigger. */
    readonly element: HTMLElement = inject(ElementRef).nativeElement;
    private readonly document = inject(DOCUMENT);
    private readonly ngZone = inject(NgZone);
    private readonly activeSafeArea = inject(KbqActiveSafeArea);

    private readonly trigger: KbqSafeAreaTrigger | null;
    private openedByHover = false;

    /** Pop-up still attached after a hover-driven close until it detaches. */
    private hidingFromHover = false;
    private pendingOpen = Subscription.EMPTY;
    private readonly skipDetachReset = new Subject<void>();
    private leaveTimer = Subscription.EMPTY;
    private trackingCleanup: (() => void) | null = null;
    private leaveWatchCleanup: (() => void) | null = null;

    constructor() {
        const triggers = inject(KBQ_SAFE_AREA_TRIGGER, { self: true, optional: true }) ?? [];

        if (triggers.length > 1 && isDevMode()) {
            throw new Error(
                `kbqSafeArea supports one Safe Area Trigger per element, but found ${triggers.length} on this element.`
            );
        }

        const [trigger] = triggers;

        this.trigger = triggers.length === 1 && trigger?.setSafeAreaDriven(true) ? trigger : null;

        if (!this.trigger) return;

        const driven = this.trigger;

        (driven as { registerSafeAreaHoverRelease?(release: () => void): void }).registerSafeAreaHoverRelease?.(() =>
            this.releaseHoverRegistration()
        );
        const destroyRef = inject(DestroyRef);

        driven.openedChange
            .pipe(
                filter((opened) => !opened),
                switchMap(() =>
                    driven.isAttached
                        ? interval(0, animationFrameScheduler).pipe(
                              filter(() => !driven.isAttached),
                              take(1),
                              takeUntil(this.skipDetachReset)
                          )
                        : of(undefined)
                ),
                takeUntilDestroyed(destroyRef)
            )
            .subscribe(() => this.reset());

        this.activeSafeArea.ended
            .pipe(
                filter((owner) => owner === this),
                takeUntilDestroyed(destroyRef)
            )
            .subscribe(() => {
                this.stopTracking();

                if (this.openedByHover) this.startLeaveWatch();
            });

        destroyRef.onDestroy(() => {
            this.pendingOpen.unsubscribe();
            this.reset();
            this.skipDetachReset.complete();
            driven.setSafeAreaDriven(false);
        });
    }

    /** Whether `target` is the trigger, its Protected Pop-up, or the trigger or pop-up of a nested Safe Area Trigger. */
    contains(target: Node): boolean {
        if (this.containsDirectly(target)) return true;

        for (const entry of this.activeSafeArea.entries) {
            if (entry !== this && this.containsDirectly(entry.element) && entry.contains(target)) return true;
        }

        return false;
    }

    /**
     * Starts closing the Protected Pop-up when the directive opened it by hover. The Safe Area ends when the pop-up
     * detaches, or on `openedChange(false)` if it is already detached.
     */
    close(): void {
        if (!this.openedByHover) return;

        this.hidingFromHover = true;
        this.trigger?.closeProtectedPopup();
    }

    /** Forgets a hover open once the Protected Pop-up is left to its trigger; does not close the pop-up. */
    private releaseHoverRegistration(): void {
        if (!this.openedByHover) return;

        this.openedByHover = false;
        this.hidingFromHover = false;
        this.stopTracking();
        this.stopLeaveWatch();
        this.activeSafeArea.unregister(this);
    }

    protected handleMouseEnter(): void {
        if (!this.trigger || this.activeSafeArea.followsTouch()) return;

        if (this.isHostDisabled()) return;

        if (this.hidingFromHover && this.trigger.isAttached) {
            this.pendingOpen.unsubscribe();
            this.skipDetachReset.next();
            this.hidingFromHover = false;
            this.openedByHover = true;
            this.trigger.openProtectedPopup();
            this.activeSafeArea.register(this);
            this.startLeaveWatch();

            return;
        }

        // Opened by keyboard, by a click or by program: the pop-up stays its trigger's business.
        if (this.trigger.isAttached && !this.openedByHover && !this.hidingFromHover) return;

        if (untracked(this.activeSafeArea.owner) === this) {
            this.activeSafeArea.end(this);

            return;
        }

        if (!this.openedByHover) this.openOrDefer(this.trigger);
    }

    protected handleMouseLeave(event: MouseEvent): void {
        this.pendingOpen.unsubscribe();

        if (!this.openedByHover || !this.trigger?.getProtectedPopup()) return;

        // Straight into the Protected Pop-up: there is no way left to protect.
        if (event.relatedTarget instanceof Node && this.contains(event.relatedTarget)) return;

        this.startSafeArea({ x: event.clientX, y: event.clientY });
    }

    private containsDirectly(target: Node): boolean {
        return this.element.contains(target) || !!this.trigger?.isWithinProtectedPopup(target);
    }

    private openOrDefer(trigger: KbqSafeAreaTrigger): void {
        if (trigger.isAttached && !this.openedByHover) return;

        const owner = untracked(this.activeSafeArea.owner);

        if (owner && owner !== this && !this.activeSafeArea.isAncestor(owner, this)) {
            this.deferOpen(owner, trigger);

            return;
        }

        this.activeSafeArea.closeOthers(this);

        if (this.hasPeerHoverEntry()) return;

        trigger.openProtectedPopup();

        if (!trigger.isAttached) return;

        this.skipDetachReset.next();
        this.hidingFromHover = false;
        this.openedByHover = true;
        this.activeSafeArea.register(this);
        this.startLeaveWatch();
    }

    private deferOpen(owner: KbqSafeArea, trigger: KbqSafeAreaTrigger): void {
        this.pendingOpen.unsubscribe();

        // Closing the owner ends its Safe Area, so after the grace period the pop-up opens through `ended` as well.
        const gracePeriod = timer(SWITCH_GRACE_PERIOD).pipe(
            tap(() => owner.close()),
            filter(() => !this.activeSafeArea.entries.has(owner))
        );

        this.pendingOpen = merge(this.activeSafeArea.ended, gracePeriod)
            .pipe(take(1))
            .subscribe(() => this.openOrDefer(trigger));
    }

    private startSafeArea(origin: KbqPoint): void {
        this.stopLeaveWatch();
        this.activeSafeArea.activate(this);
        this.stopTracking();

        this.trackingCleanup = this.ngZone.runOutsideAngular(() => {
            const listener = (event: MouseEvent) => {
                const popup = this.trigger?.getProtectedPopup();

                if (!popup) return;

                const point: KbqPoint = { x: event.clientX, y: event.clientY };
                // Measured on every move: the pop-up can still be moving into place or resizing.
                const popupRect = popup.getBoundingClientRect();

                if (isPointInRect(point, popupRect)) {
                    this.ngZone.run(() => this.activeSafeArea.end(this));
                } else if (!isPointInTriangle(point, getSafeTriangleVertices(origin, popupRect))) {
                    this.ngZone.run(() => this.close());
                }
            };

            this.document.addEventListener('mousemove', listener, passiveEventListenerOptions);

            return () => this.document.removeEventListener('mousemove', listener, passiveEventListenerOptions);
        });
    }

    private stopTracking(): void {
        this.trackingCleanup?.();
        this.trackingCleanup = null;
    }

    /** Closes the Protected Pop-up once the pointer has stayed outside it and its trigger for the leave delay. */
    private startLeaveWatch(): void {
        if (this.leaveWatchCleanup) return;

        this.leaveWatchCleanup = this.ngZone.runOutsideAngular(() => {
            const listener = (event: MouseEvent) => {
                if (event.target instanceof Node && this.contains(event.target)) {
                    this.leaveTimer.unsubscribe();
                } else if (this.leaveTimer.closed) {
                    this.leaveTimer = timer(LEAVE_DELAY).subscribe(() => this.ngZone.run(() => this.close()));
                }
            };

            this.document.addEventListener('mouseover', listener, passiveEventListenerOptions);

            return () => this.document.removeEventListener('mouseover', listener, passiveEventListenerOptions);
        });
    }

    private stopLeaveWatch(): void {
        this.leaveWatchCleanup?.();
        this.leaveWatchCleanup = null;
        this.leaveTimer.unsubscribe();
    }

    private reset(): void {
        this.skipDetachReset.next();
        this.stopTracking();
        this.stopLeaveWatch();
        this.openedByHover = false;
        this.hidingFromHover = false;
        this.activeSafeArea.unregister(this);
        this.activeSafeArea.end(this);
    }

    private isHostDisabled(): boolean {
        return this.element.matches(':disabled, [disabled], [aria-disabled="true"]');
    }

    private hasPeerHoverEntry(): boolean {
        for (const entry of this.activeSafeArea.entries) {
            if (entry !== this && !this.activeSafeArea.isAncestor(entry, this)) return true;
        }

        return false;
    }
}
