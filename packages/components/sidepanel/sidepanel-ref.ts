import { ESCAPE } from '@angular/cdk/keycodes';
import type { OverlayRef } from '@angular/cdk/overlay';
import { signal, untracked } from '@angular/core';
import { filter, merge, type Observable, Subject, take, tap } from 'rxjs';
import {
    coerceCanCloseDecision,
    isHtmlElement,
    type KbqCanClose,
    type KbqCloseReason,
    type KbqOverflowShadowState
} from '@koobiq/components/core';
import { KbqSidepanelAnimationState } from './sidepanel-animations';
import type { KbqSidepanelConfig } from './sidepanel-config';
import type { KbqSidepanelContainerComponent } from './sidepanel-container.component';

// Counter for unique sidepanel ids.
let uniqueId = 0;

export class KbqSidepanelRef<T = any, R = any> {
    /** Whether an async `canClose` decision is pending. */
    private isGuarding = false;

    /** Subject for notifying the user that the sidepanel has been closed and dismissed. */
    private readonly afterClosed$ = new Subject<R | undefined>();

    /** Subject for notifying the user that the sidepanel starting closing. */
    private readonly beforeClosed$ = new Subject<void>();

    /** Subject for notifying the user that the sidepanel has opened and appeared. */
    private readonly afterOpened$ = new Subject<void>();

    /** Result to be passed down to the `afterDismissed` stream. */
    private result: R | undefined;

    /** Whether `close()` has already started the closing animation. */
    private closing = false;

    readonly id: string;

    /**
     * Guard intercepting every close attempt. Takes precedence over `config.canClose` and can be
     * assigned or replaced after the panel was opened. Defaults to the config's `canClose`.
     */
    canClose: KbqCanClose | undefined;

    /**
     * Vertical scroll overflow state of the sidepanel body.
     * Updated on scroll and used for visual adjustments.
     */
    readonly bodyOverflow = signal<KbqOverflowShadowState>({ top: false, bottom: false });

    /** Current width in pixels. Starts at the size preset and follows a restored or dragged width. */
    readonly width = this.containerInstance.width;

    /** Instance of the component making up the content of the sidepanel, `undefined` when it was opened with a template. */
    instance: T | undefined;

    constructor(
        public readonly containerInstance: KbqSidepanelContainerComponent,
        public readonly overlayRef: OverlayRef,
        public readonly config: KbqSidepanelConfig
    ) {
        this.id = this.config.id || `kbq-sidepanel-${uniqueId++}`;
        this.containerInstance.id = this.id;
        overlayRef.backdropElement?.classList.add(config.backdropClass ?? 'kbq-overlay-dark-backdrop');

        const slideBelowStart = containerInstance.animationStateChanged.pipe(
            filter(
                (event) =>
                    event.phaseName === 'start' &&
                    [KbqSidepanelAnimationState.Lower, KbqSidepanelAnimationState.BottomPanel].includes(
                        event.toState as KbqSidepanelAnimationState
                    )
            )
        );

        // Act on close
        const beforeClosed = containerInstance.animationStateChanged.pipe(
            filter(({ phaseName, toState }) => phaseName === 'start' && toState === KbqSidepanelAnimationState.Hidden),
            take(1),
            tap(() => {
                this.beforeClosed$.next();
                this.beforeClosed$.complete();
            })
        );

        // Emit when opening animation completes
        containerInstance.animationStateChanged
            .pipe(
                filter((event) => event.phaseName === 'done' && event.toState === KbqSidepanelAnimationState.Visible),
                take(1)
            )
            .subscribe(() => {
                this.afterOpened$.next();
                this.afterOpened$.complete();
            });

        containerInstance.animationStateChanged
            .pipe(
                filter(
                    (event) =>
                        event.phaseName === 'start' && event.toState === KbqSidepanelAnimationState.BecomingNormal
                )
            )
            .subscribe(() => {
                if (overlayRef.backdropElement?.style) {
                    overlayRef.backdropElement.style.opacity = '1';
                }
            });

        merge(slideBelowStart, beforeClosed).subscribe(() => {
            if (overlayRef.backdropElement?.style) {
                overlayRef.backdropElement.style.opacity = '0';
            }
        });

        // Dispose overlay when closing animation is complete
        containerInstance.animationStateChanged
            .pipe(
                filter((event) => event.phaseName === 'done' && event.toState === KbqSidepanelAnimationState.Hidden),
                take(1)
            )
            .subscribe(() => {
                overlayRef.dispose();
                this.afterClosed$.next(this.result);
                this.afterClosed$.complete();
            });

        overlayRef.backdropClick().subscribe(() => this.requestClose('backdrop'));

        overlayRef
            .keydownEvents()
            // keyCode is deprecated, but IE11 and Edge don't support code property, which we need use instead
            .pipe(filter((event) => event.keyCode === ESCAPE))
            .subscribe((event) => {
                // CDK hands the key to this overlay after the layers above it, such as a tooltip, a popover or a
                // confirm dialog, have handled it: one that closed spent it, and the sidepanel stays open.
                if (event.defaultPrevented || this.config.disableClose) return;

                event.preventDefault();
                this.requestClose('escape');
            });

        this.containerInstance.indentClick().subscribe(() => this.requestClose('backdrop'));

        overlayRef
            .outsidePointerEvents()
            .pipe(filter((event) => this.isClickInsideSamePositionStack(event)))
            .subscribe(() => this.requestClose('backdrop'));
    }

    /** Programmatic close: goes through `canClose` with the `'programmatic'` reason. */
    close(result?: R): void {
        this.requestClose('programmatic', result);
    }

    /**
     * Asks `canClose` and closes with `result` when allowed. Backdrop and escape are dropped
     * under `disableClose`; repeated attempts are ignored while an async decision is pending.
     * A `programmatic` attempt re-reads the guard instead: assigning `canClose` and calling
     * `close()` is the way to force-close past a pending decision. `force` closes unconditionally,
     * bypassing both the guard and the lock — reserved for teardown.
     */
    requestClose(reason: KbqCloseReason, result?: R, force = false): void {
        if (this.closing || this.afterClosed$.closed) return;

        if (!force) {
            if ((reason === 'backdrop' || reason === 'escape') && this.config.disableClose) return;
            if (this.isGuarding && reason !== 'programmatic') return;
        } else {
            untracked(() => this.doClose(result));

            return;
        }

        const guard = this.canClose ?? this.config.canClose;

        // The guard reads application signals; untracked keeps them out of the reactive context
        // of a caller that closes the sidepanel from an `effect()`.
        const decision = untracked(() => guard?.(reason)) ?? true;

        if (decision === true) {
            untracked(() => this.doClose(result));

            return;
        }

        if (decision === false) return;

        this.isGuarding = true;

        coerceCanCloseDecision(decision).subscribe((allow) => {
            this.isGuarding = false;

            if (allow) untracked(() => this.doClose(result));
        });
    }

    private doClose(result?: R): void {
        if (this.closing || this.afterClosed$.closed) return;

        this.closing = true;

        // Transition the backdrop in parallel to the sidepanel.
        this.containerInstance.animationStateChanged
            .pipe(
                filter((event) => event.phaseName === 'done'),
                take(1)
            )
            .subscribe(() => this.overlayRef.detachBackdrop());

        this.result = result;
        this.containerInstance.exit();
    }

    /** Gets an observable that is notified when the sidepanel is started closing. */
    beforeClosed(): Observable<void> {
        return this.beforeClosed$.asObservable();
    }

    /** Gets an observable that is notified when the sidepanel is finished closing. */
    afterClosed(): Observable<R | undefined> {
        return this.afterClosed$.asObservable();
    }

    /** Gets an observable that is notified when the sidepanel has opened and appeared. */
    afterOpened(): Observable<void> {
        return this.afterOpened$.asObservable();
    }

    /**
     * A pointer event outside this overlay closes the sidepanel only when it lands in a sidepanel of the
     * same stack — that is the exposed strip of a panel opened over this one. Panels at other edges do
     * not overlap this one and must not close it.
     */
    private isClickInsideSamePositionStack(event: MouseEvent): boolean {
        if (!isHtmlElement(event.target)) return false;

        const container = event.target.closest('.kbq-sidepanel-container');

        return !!container && container.classList.contains(`kbq-sidepanel-container_${this.config.position}`);
    }
}
