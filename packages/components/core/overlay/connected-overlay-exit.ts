import { OverlayKeyboardDispatcher, OverlayOutsideClickDispatcher, OverlayRef } from '@angular/cdk/overlay';
import { Platform } from '@angular/cdk/platform';
import { DestroyRef, inject, MAX_ANIMATION_TIMEOUT } from '@angular/core';
import { Subscription, take } from 'rxjs';
import { kbqAnimationsSettled } from '../animation';

const closingClass = 'kbq-connected-overlay_closing';
const closingBackdropClass = 'kbq-connected-overlay_backdrop-closing';

/**
 * Keeps a connected overlay mounted during its CSS exit as a noninteractive surface.
 * A new open calls `finish()` before reusing the overlay, so the old exit cannot detach the new panel.
 *
 * @docs-private
 */
export function kbqConnectedOverlayExit(): {
    start(overlay: OverlayRef | undefined | null, panel: HTMLElement | undefined | null, done: () => void): boolean;
    cancel(): boolean;
    finish(): void;
} {
    const keyboard = inject(OverlayKeyboardDispatcher);
    const outsideClicks = inject(OverlayOutsideClickDispatcher);
    const isBrowser = inject(Platform).isBrowser;
    const timeout = inject(MAX_ANIMATION_TIMEOUT);
    const destroyRef = inject(DestroyRef);
    let pending:
        | {
              overlay: OverlayRef;
              restore(): void;
              done(): void;
              detachments: Subscription;
          }
        | undefined;

    const finish = (): void => {
        const exit = pending;

        if (exit) {
            pending = undefined;
            exit.done();
        }
    };

    destroyRef.onDestroy(() => {
        pending?.restore();
        pending?.detachments.unsubscribe();
        pending = undefined;
    });

    return {
        start(overlay, panel, done) {
            if (!isBrowser || destroyRef.destroyed || !overlay?.hasAttached() || !panel) return false;

            overlay.addPanelClass(closingClass);
            const settled = kbqAnimationsSettled(panel, timeout);

            if (!settled) {
                overlay.removePanelClass(closingClass);

                return false;
            }

            const pane = overlay.overlayElement;
            const backdrop = overlay.backdropElement;
            const wasInert = pane.inert;

            pane.inert = true;
            // The overlay stays visible briefly, but stops consuming events and blocking scroll immediately.
            keyboard.remove(overlay);
            outsideClicks.remove(overlay);
            backdrop?.classList.add(closingBackdropClass);
            overlay.getConfig().scrollStrategy?.disable();

            const exit = {
                overlay,
                detachments: Subscription.EMPTY,
                restore: () => {
                    pane.inert = wasInert;
                    overlay.removePanelClass(closingClass);
                    backdrop?.classList.remove(closingBackdropClass);
                },
                done
            };

            pending = exit;
            exit.detachments = overlay
                .detachments()
                .pipe(take(1))
                .subscribe(() => {
                    exit.restore();
                    if (pending === exit) finish();
                });
            settled.then(() => {
                if (pending === exit) finish();
            });

            return true;
        },
        cancel() {
            const exit = pending;

            if (!exit) return false;

            pending = undefined;
            exit.detachments.unsubscribe();
            exit.restore();
            keyboard.add(exit.overlay);
            outsideClicks.add(exit.overlay);
            exit.overlay.getConfig().scrollStrategy?.enable();

            return true;
        },
        finish
    };
}
