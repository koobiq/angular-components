import { Platform } from '@angular/cdk/platform';
import { afterNextRender, DestroyRef, inject, Injector, runInInjectionContext } from '@angular/core';
import { KBQ_WINDOW, kbqAnimationsDisabled } from '@koobiq/components/core';
import { EasingNormal } from '@koobiq/design-tokens';

const DEFAULT_DURATION = 100;
const DEFAULT_EASING = EasingNormal;

function parseCssTime(value: string): number | undefined {
    const match = value.trim().match(/^([+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?)(ms|s)$/i);

    if (!match) return undefined;

    const milliseconds = Number(match[1]) * (match[2]?.toLowerCase() === 's' ? 1000 : 1);

    return Number.isFinite(milliseconds) && milliseconds >= 0 ? milliseconds : undefined;
}

function readDefaultDuration(
    browserWindow: Window | null,
    element: HTMLElement,
    styles: CSSStyleDeclaration | undefined
): number {
    const value = styles?.getPropertyValue('--kbq-duration-s').trim();

    if (!value) return DEFAULT_DURATION;

    const milliseconds = parseCssTime(value);

    if (milliseconds !== undefined) return milliseconds;
    if (!browserWindow?.getComputedStyle || !element.isConnected) return DEFAULT_DURATION;

    const probe = element.ownerDocument.createElement('span');

    probe.style.setProperty('display', 'none', 'important');
    probe.style.setProperty('animation-delay', `calc(${value})`, 'important');

    if (!probe.style.animationDelay) return DEFAULT_DURATION;

    element.append(probe);

    try {
        return parseCssTime(browserWindow.getComputedStyle(probe).animationDelay) ?? DEFAULT_DURATION;
    } finally {
        probe.remove();
    }
}

function readNormalEasing(element: HTMLElement, styles: CSSStyleDeclaration | undefined): string {
    const easing = styles?.getPropertyValue('--kbq-easing-normal').trim();
    const KeyframeEffect = element.ownerDocument.defaultView?.KeyframeEffect;

    if (!easing || !KeyframeEffect) return DEFAULT_EASING;

    try {
        return new KeyframeEffect(null, null, { easing }).getTiming().easing ?? DEFAULT_EASING;
    } catch {
        return DEFAULT_EASING;
    }
}

/**
 * Creates a runner that animates `block-size` of an element across a state change made by the user
 * and returns a promise that settles when the motion ends or is cancelled. The promise resolves
 * right away when the change is not animated: the Web Animations API is missing, the motion is
 * turned off, the duration is not a non-negative number, or the height did not change.
 *
 * A running animation is cancelled and the next one starts from the visible height; destroying the
 * injector cancels the animation it owns. A fixed `block-size` makes a flex host squeeze its
 * children when it is smaller than the content and spread wrapped lines when it is larger, so the
 * host keeps its children's size and packs the lines to the start.
 *
 * The heights come from `getBoundingClientRect`, which reads the border box, so an element with a
 * padding or a border under a `content-box` box-sizing snaps when the animation ends.
 *
 * Must be called in an injection context.
 */
export function kbqInjectCollapseAnimation(): (
    element: HTMLElement,
    duration: number | undefined,
    change: () => void
) => Promise<void> {
    const injector = inject(Injector);
    const destroyRef = inject(DestroyRef);
    const browserWindow = inject(Platform).isBrowser ? inject(KBQ_WINDOW) : null;
    let animations: Animation[] = [];

    destroyRef.onDestroy(() => animations.forEach((animation) => animation.cancel()));

    return (element, duration, change) => {
        if (
            typeof element.animate !== 'function' ||
            (duration !== undefined && (!Number.isFinite(duration) || duration < 0)) ||
            runInInjectionContext(injector, kbqAnimationsDisabled)
        ) {
            change();

            return Promise.resolve();
        }

        const styles = browserWindow?.getComputedStyle?.(element);
        const timing = {
            duration: duration ?? readDefaultDuration(browserWindow, element, styles),
            easing: readNormalEasing(element, styles)
        };
        const from = element.getBoundingClientRect().height;

        animations.forEach((animation) => animation.cancel());
        change();

        return new Promise<void>((resolve) => {
            afterNextRender(
                () => {
                    const to = element.getBoundingClientRect().height;

                    if (from === to) {
                        resolve();

                        return;
                    }

                    const children = Array.from(element.children).map((child) =>
                        child.animate({ flexShrink: [0, 0] }, timing)
                    );
                    const host = element.animate(
                        {
                            blockSize: [`${from}px`, `${to}px`],
                            overflow: ['clip', 'clip'],
                            alignContent: ['flex-start', 'flex-start']
                        },
                        timing
                    );

                    animations = [host, ...children];
                    // A cancelled animation rejects `finished`; the promise settles either way, so the caller's
                    // follow-up still runs.
                    host.finished.then(
                        () => resolve(),
                        () => resolve()
                    );
                },
                { injector }
            );
        });
    };
}
