import type { CdkDrag } from '@angular/cdk/drag-drop';
import { _CdkPrivateStyleLoader } from '@angular/cdk/private';
import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    InjectionToken,
    NgZone,
    signal,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, Subject, Subscription } from 'rxjs';
import { KBQ_WINDOW } from '../tokens/window';

@Component({
    selector: 'kbq-pointer-interaction-style-loader',
    template: '',
    styleUrl: './pointer-interaction.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
class PointerInteractionStyleLoader {}

/** @docs-private */
export interface KbqPointerInteractionRef {
    setCursor(cursor: string): void;
    end(): void;
}

/** @docs-private */
export interface KbqPointerInteractionOptions {
    target: HTMLElement;
    /** Original location when the capture target is outside the component, as in CDK drag and drop. */
    origin?: HTMLElement;
    /** Omit for touch drags handled by CDK, which keep their implicit capture. */
    pointerId?: number;
    /** Overrides the default grabbing cursor, including while a resize is clamped. */
    cursor?: string;
    /** Runs once, including when capture or window focus is lost. */
    onEnd?: () => void;
}

/** Coordinates pointer capture and hover-triggered pop-ups across component boundaries. @docs-private */
export const KBQ_POINTER_INTERACTION = new InjectionToken('KBQ_POINTER_INTERACTION', {
    factory: () => {
        const document = inject(DOCUMENT);
        const window = inject(KBQ_WINDOW);
        const styleLoader = inject(_CdkPrivateStyleLoader);
        const active = signal(false);
        const changes = new Subject<HTMLElement | null>();

        const start = (options: KbqPointerInteractionOptions): KbqPointerInteractionRef | undefined => {
            if (active()) return;

            styleLoader.load(PointerInteractionStyleLoader);

            const { target, pointerId, cursor, onEnd } = options;
            const root = document.documentElement;
            const listeners = new Subscription();
            let currentCursor: string | undefined;

            const setCursor = (value: string) => {
                if (listeners.closed || value === currentCursor) return;

                for (const style of [root.style, document.body.style]) {
                    if (currentCursor === undefined) {
                        const previous = style.cursor;
                        const priority = style.getPropertyPriority('cursor');

                        listeners.add(() => style.setProperty('cursor', previous, priority));
                    }

                    style.setProperty('cursor', value, 'important');
                }

                currentCursor = value;
            };

            const end = () => {
                if (listeners.closed) return;

                listeners.unsubscribe();
                root.classList.remove('kbq-pointer-interaction');
                active.set(false);
                changes.next(null);

                if (pointerId !== undefined && target.hasPointerCapture?.(pointerId)) {
                    target.releasePointerCapture(pointerId);
                }

                onEnd?.();
            };

            if (pointerId !== undefined) {
                try {
                    target.setPointerCapture?.(pointerId);
                } catch {
                    // Capture may be unavailable by the time CDK crosses its drag threshold.
                    // Document listeners still drive the gesture.
                }

                // CDK starts during mousemove, after the browser has already hit-tested the first move.
                // Clear that hover until capture takes effect, before CDK searches for the next drop target.
                if (target === document.body && target.hasPointerCapture?.(pointerId)) {
                    const clearPending = () => target.classList.remove('kbq-pointer-capture-pending');

                    target.classList.add('kbq-pointer-capture-pending');
                    listeners.add(clearPending);
                    listeners.add(
                        fromEvent<PointerEvent>(target, 'gotpointercapture').subscribe((event) => {
                            if (event.pointerId === pointerId && event.target === target) clearPending();
                        })
                    );
                }

                const finish = (event: PointerEvent) => {
                    if (event.pointerId === pointerId) end();
                };

                listeners.add(fromEvent<PointerEvent>(document, 'pointercancel', { capture: true }).subscribe(finish));
                listeners.add(
                    fromEvent<PointerEvent>(target, 'lostpointercapture').subscribe((event) => {
                        if (event.target === target) finish(event);
                    })
                );
            }

            listeners.add(fromEvent(window, 'blur').subscribe(end));

            // Let the list and tag styles choose grabbing or no-drop even when the page sets an inline cursor.
            setCursor(cursor ?? '');

            root.classList.add('kbq-pointer-interaction');
            active.set(true);
            // A mouseenter can precede CDK's first mousemove in the same turn. Cancel pending shows synchronously.
            changes.next(options.origin ?? target);

            return { end, setCursor };
        };

        return { active: active.asReadonly(), changes: changes.asObservable(), start };
    }
});

/** Binds a CDK drag to the document's pointer interaction for the lifetime of the host. @docs-private */
export function kbqBindDragInteraction<T>(drag: CdkDrag<T>): void {
    const interaction = inject(KBQ_POINTER_INTERACTION);
    const document = inject(DOCUMENT);
    const destroyRef = inject(DestroyRef);
    const zone = inject(NgZone);
    let pointerId: number | undefined;
    let current: KbqPointerInteractionRef | undefined;

    // CDK starts from a MouseEvent without a pointerId. Leave ordinary clicks and touch scrolling alone.
    afterNextRender(() =>
        zone.runOutsideAngular(() => {
            fromEvent<PointerEvent>(drag.element.nativeElement, 'pointerdown', { capture: true })
                .pipe(takeUntilDestroyed(destroyRef))
                .subscribe((event) => {
                    if (event.isPrimary && event.button === 0 && event.pointerType !== 'touch') {
                        pointerId = event.pointerId;
                    }
                });
        })
    );

    drag.started.pipe(takeUntilDestroyed(destroyRef)).subscribe(({ event }) => {
        // CDK moves the host to the body before emitting started. Capturing on a stable ancestor preserves
        // elementFromPoint for connected drop lists and mixed sorting.
        current = interaction.start({
            target: document.body,
            origin: drag.getPlaceholderElement() ?? drag.getRootElement(),
            pointerId: event.type === 'mousemove' ? pointerId : undefined
        });
        pointerId = undefined;
    });

    const finish = () => {
        current?.end();
        current = undefined;
    };

    drag.released.pipe(takeUntilDestroyed(destroyRef)).subscribe(finish);
    destroyRef.onDestroy(finish);
}
