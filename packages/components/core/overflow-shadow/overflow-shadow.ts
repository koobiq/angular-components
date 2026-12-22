import { MutationObserverFactory } from '@angular/cdk/observers';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import {
    afterEveryRender,
    afterNextRender,
    type AfterRenderRef,
    DestroyRef,
    Directive,
    inject,
    InjectionToken,
    Injector,
    input,
    NgZone,
    numberAttribute,
    type OnInit,
    signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, fromEvent, type Observable } from 'rxjs';
import { KBQ_WINDOW } from '../tokens/window';
import { kbqInjectNativeElement } from '../utils';

/** Shadow visibility state — which of the two shadows should be rendered. */
export interface KbqOverflowShadowState {
    /** Whether the top (header) shadow should be visible — content is scrolled past the top. */
    top: boolean;
    /** Whether the bottom (footer) shadow should be visible — more content remains below the fold. */
    bottom: boolean;
}

/**
 * Source of scroll events and scroll metrics. Can be provided by a component that wraps
 * the scrollable element (e.g. `KbqScrollbar`) so that `KbqOverflowShadowContainer` does
 * not have to subscribe to the native `scroll` event directly.
 */
export interface KbqOverflowShadowSource {
    /** Emits whenever the wrapped element scrolls. */
    readonly onScroll: Observable<unknown>;
    /** The element whose `scrollTop`/`clientHeight`/`scrollHeight` drive the shadows, or `null` if not ready yet. */
    getScrollElement(): HTMLElement | null;
}

/**
 * DI token a scrollable wrapper component can provide to expose itself as the scroll source
 * for a co-located `KbqOverflowShadowContainer` (see `KbqScrollbar`).
 */
export const KBQ_OVERFLOW_SHADOW_SOURCE = new InjectionToken<KbqOverflowShadowSource>('KBQ_OVERFLOW_SHADOW_SOURCE');

/**
 * Container directive that sits on the scrollable element. Listens for scroll events and
 * keeps the `overflow` signal up to date, which is then read by `KbqOverflowShadowTop` and
 * `KbqOverflowShadowBottom`.
 *
 * The scroll source is auto-detected: if `KBQ_OVERFLOW_SHADOW_SOURCE` is provided in the
 * host's DI, that source is used; otherwise the native `scroll` event on the host element
 * is observed.
 *
 * In addition to scroll events, the directive observes the scroll source's box-size changes
 * via CDK's `SharedResizeObserver` — this covers layout changes that happen without a scroll
 * and alter the viewport size (modal open/close animation, window resize, reflow that resizes
 * the element). A resize can fire while the layout is still settling (the box has already
 * shrunk, `scrollHeight` still counts content that is leaving), so the directive checks again
 * on the next frame. Content that changes `scrollHeight` without resizing the box — a node
 * added or removed, text, a class, the end of a transition — is observed directly.
 */
@Directive({
    selector: '[kbqOverflowShadowContainer]',
    exportAs: 'kbqOverflowShadowContainer'
})
export class KbqOverflowShadowContainer implements OnInit {
    private readonly destroyRef = inject(DestroyRef);
    private readonly hostElement = kbqInjectNativeElement();
    private readonly externalSource = inject(KBQ_OVERFLOW_SHADOW_SOURCE, { optional: true, self: true });
    private readonly sharedResizeObserver = inject(SharedResizeObserver);
    private readonly mutationObserverFactory = inject(MutationObserverFactory);
    private readonly ngZone = inject(NgZone);
    private readonly window = inject(KBQ_WINDOW);
    private readonly injector = inject(Injector);

    /** Optional debounce for scroll events, in milliseconds. Default is 0. */
    readonly debounce = input(0, { transform: numberAttribute });

    /** Coalesces the follow-up check. `0` means none is waiting. */
    private settledFrame = 0;

    /** Whether the resize and content observers are attached to the resolved scroll source. */
    private sourceObserved = false;

    /** Waits for a scroll source that is not ready on the first render. */
    private sourceRender?: AfterRenderRef;

    /** Current shadow state. Re-checked on scroll, resize, content and motion changes; changes only when an edge does. */
    readonly overflow = signal<KbqOverflowShadowState>(
        { top: false, bottom: false },
        { equal: (a, b) => a.top === b.top && a.bottom === b.bottom }
    );

    constructor() {
        // In the read phase, so that containers rendered together measure in one layout rather than one each.
        afterNextRender({
            read: () => {
                this.checkOverflow();
                this.observeSource();
            }
        });

        this.destroyRef.onDestroy(() => this.cancelSettledCheck());
    }

    ngOnInit(): void {
        const source$ = this.externalSource
            ? this.externalSource.onScroll
            : fromEvent(this.hostElement, 'scroll', { passive: true });

        const stream$ = this.debounce() > 0 ? source$.pipe(debounceTime(this.debounce())) : source$;

        stream$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.checkOverflow());
    }

    /**
     * Force-rechecks overflow and updates the signal. Scroll, resize, content and motion changes
     * cover the standard scenarios; call this when external code changes the scroll metrics
     * without any of those signals, for example after an image or a font loads.
     */
    checkOverflow(): void {
        const source = this.getScrollSource();

        if (!source) return;

        // `clientHeight` (content-box) is the visible scroll-viewport height. `Math.round` on the
        // bottom comparison absorbs sub-pixel scroll metrics (HiDPI / browser zoom) so the bottom
        // shadow reliably clears at the very bottom instead of lingering on a fractional gap.
        const { scrollTop, clientHeight, scrollHeight } = source;

        this.overflow.set({
            top: scrollTop > 0,
            bottom: Math.round(scrollTop + clientHeight) < scrollHeight
        });
    }

    private getScrollSource(): HTMLElement | null {
        return this.externalSource ? this.externalSource.getScrollElement() : this.hostElement;
    }

    private observeSource(): void {
        if (this.sourceObserved) return;

        const source = this.getScrollSource();

        if (!source) {
            this.sourceRender ??= afterEveryRender(
                {
                    read: () => {
                        if (!this.getScrollSource()) return;

                        this.sourceRender?.destroy();
                        this.sourceRender = undefined;
                        this.observeSource();
                        this.checkOverflow();
                    }
                },
                { injector: this.injector }
            );

            return;
        }

        this.sourceObserved = true;
        this.observeResize(source);
        this.observeContent(source);
    }

    private observeResize(source: HTMLElement): void {
        this.sharedResizeObserver
            .observe(source)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.checkOverflow();
                // The callback can run on a transitional layout: the box has shrunk, but
                // `scrollHeight` still includes content that is leaving. The next frame sees
                // the settled metrics, and nothing else fires for that change.
                this.scheduleSettledCheck();
            });
    }

    /**
     * `scrollHeight` changes that do not resize the scrollport: DOM edits inside it, and the end
     * of a transition or animation that only then drops the leftover height.
     */
    private observeContent(source: HTMLElement): void {
        const observer = this.mutationObserverFactory.create((records) => {
            if (records.some((record) => this.affectsScrollHeight(record))) {
                this.scheduleSettledCheck();
            }
        });

        observer?.observe(source, {
            attributes: true,
            characterData: true,
            childList: true,
            subtree: true
        });

        const onMotionEnd = (event: Event) => {
            if (!this.isInsideScrollbarTrack(event.target as Node)) {
                this.scheduleSettledCheck();
            }
        };

        source.addEventListener('transitionend', onMotionEnd, { capture: true });
        source.addEventListener('animationend', onMotionEnd, { capture: true });

        this.destroyRef.onDestroy(() => {
            observer?.disconnect();
            source.removeEventListener('transitionend', onMotionEnd, { capture: true });
            source.removeEventListener('animationend', onMotionEnd, { capture: true });
        });
    }

    /** Skips comment anchors and the scrollbar track, which moves on every scroll and never changes the content size. */
    private affectsScrollHeight(record: MutationRecord): boolean {
        if (this.isInsideScrollbarTrack(record.target) || record.target.nodeType === Node.COMMENT_NODE) {
            return false;
        }

        if (record.type !== 'childList') {
            return true;
        }

        return [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)].some(
            (node) => node.nodeType !== Node.COMMENT_NODE && !this.isInsideScrollbarTrack(node)
        );
    }

    private isInsideScrollbarTrack(node: Node | null): boolean {
        let current = node;

        while (current) {
            if (current instanceof Element && current.localName === 'kbq-scrollbar-track') {
                return true;
            }

            current = current.parentNode;
        }

        return false;
    }

    /** One check on the next frame. Outside the zone, so the wait does not keep the application unstable. */
    private scheduleSettledCheck(): void {
        if (this.settledFrame) return;

        this.ngZone.runOutsideAngular(() => {
            this.settledFrame = this.window.requestAnimationFrame(() => {
                this.settledFrame = 0;
                this.checkOverflow();
            });
        });
    }

    private cancelSettledCheck(): void {
        if (!this.settledFrame) return;

        this.window.cancelAnimationFrame(this.settledFrame);
        this.settledFrame = 0;
    }
}

/**
 * Marker directive for the top-shadow indicator. Linked to the container directive via a
 * template ref: `<header [kbqOverflowShadowTop]="containerRef">`.
 *
 * Sets an inline `box-shadow` on the host element using the value from the `shadow` input
 * (the Koobiq token by default). Consumers can override the shadow from the outside by
 * overriding the token `--kbq-shadow-overflow-normal-bottom` (or whichever token is passed
 * via the `shadow` input) in the relevant cascade scope.
 */
@Directive({
    selector: '[kbqOverflowShadowTop]',
    host: {
        '[style.box-shadow]': 'ref()?.overflow()?.top ? shadow() : null'
    },
    exportAs: 'kbqOverflowShadowTop'
})
export class KbqOverflowShadowTop {
    /**
     * Reference to the container directive. May be `undefined` if the container has not
     * been rendered yet (e.g. the indicator lives in one `@if` block and the container in
     * another).
     */
    readonly ref = input<KbqOverflowShadowContainer | undefined>(undefined, { alias: 'kbqOverflowShadowTop' });

    /** Value of `box-shadow` when the shadow is active. Defaults to the standard Koobiq token. */
    readonly shadow = input<string>('var(--kbq-shadow-overflow-normal-bottom)');
}

/**
 * Marker directive for the bottom-shadow indicator. Linked to the container directive via a
 * template ref: `<footer [kbqOverflowShadowBottom]="containerRef">`.
 *
 * Sets an inline `box-shadow` on the host element. See {@link KbqOverflowShadowTop}.
 */
@Directive({
    selector: '[kbqOverflowShadowBottom]',
    host: {
        '[style.box-shadow]': 'ref()?.overflow()?.bottom ? shadow() : null'
    },
    exportAs: 'kbqOverflowShadowBottom'
})
export class KbqOverflowShadowBottom {
    /** Reference to the container directive. See {@link KbqOverflowShadowTop.ref}. */
    readonly ref = input<KbqOverflowShadowContainer | undefined>(undefined, { alias: 'kbqOverflowShadowBottom' });

    /** Value of `box-shadow` when the shadow is active. Defaults to the standard Koobiq token. */
    readonly shadow = input<string>('var(--kbq-shadow-overflow-normal-top)');
}
