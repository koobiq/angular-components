import { Platform } from '@angular/cdk/platform';
import { afterNextRender, DestroyRef, inject, Injector, runInInjectionContext } from '@angular/core';
import { KBQ_WINDOW, kbqAnimationsDisabled } from '@koobiq/components/core';
import type { KbqOverflowItem } from '@koobiq/components/overflow-items';

function replaceStyles(element: HTMLElement, styles: Record<string, string>, priority = ''): () => void {
    const original = Object.keys(styles).map((property) => ({
        property,
        value: element.style.getPropertyValue(property),
        priority: element.style.getPropertyPriority(property)
    }));

    Object.entries(styles).forEach(([property, value]) => element.style.setProperty(property, value, priority));

    return () => {
        original.forEach(({ property, value, priority }) => element.style.setProperty(property, value, priority));
    };
}

function clipBehind(row: DOMRect, bounds: readonly DOMRect[]): string | undefined {
    if (!row.width || !row.height) return undefined;

    const point = (x: number, y: number) =>
        `${((x - row.left) / row.width) * 100}% ${((y - row.top) / row.height) * 100}%`;
    const origin = '-200vmax -200vmax';
    const outer = `${origin}, 200vmax -200vmax, 200vmax 200vmax, -200vmax 200vmax, ${origin}`;
    const holes = bounds.flatMap(({ left, right, top, bottom }) =>
        left < row.right && right > row.left && top < row.bottom && bottom > row.top
            ? [point(left, top), point(right, top), point(right, bottom), point(left, bottom), point(left, top), origin]
            : []
    );

    return holes.length ? `polygon(evenodd, ${outer}, ${holes.join(', ')})` : undefined;
}

export function kbqInjectClampedListExit() {
    const injector = inject(Injector);
    const destroyRef = inject(DestroyRef);
    const browserWindow = inject(Platform).isBrowser ? inject(KBQ_WINDOW) : null;
    let active: { items: readonly KbqOverflowItem[]; current: () => boolean; finish: () => void } | undefined;

    const cancel = () => active?.finish();

    destroyRef.onDestroy(cancel);

    const prepare = (
        host: HTMLElement,
        items: readonly KbqOverflowItem[],
        duration: number | undefined,
        event: Event
    ) => {
        if (
            !browserWindow ||
            !items.length ||
            (duration !== undefined && (!Number.isFinite(duration) || duration <= 0)) ||
            runInInjectionContext(injector, () => kbqAnimationsDisabled(false))
        ) {
            return undefined;
        }

        const hostStyles = browserWindow.getComputedStyle(host);
        const needsPosition = hostStyles.position === 'static' || !hostStyles.position;
        const keepsOverflowVisible = hostStyles.overflowX === 'visible' && hostStyles.overflowY === 'visible';
        const hostLeft = host.offsetLeft + host.clientLeft;
        const hostTop = host.offsetTop + host.clientTop;
        const offsetParent = host.offsetParent;
        const rows = items.flatMap((item) => {
            const { element } = item;
            const rowOffsetParent = element.offsetParent;
            const relativeToHost = rowOffsetParent === host;

            if (!relativeToHost && rowOffsetParent !== offsetParent) return [];

            const elementStyles = browserWindow.getComputedStyle(element);

            if (elementStyles.visibility === 'hidden' || elementStyles.display === 'none') return [];

            return [
                {
                    item,
                    element,
                    canClip: !elementStyles.clipPath || elementStyles.clipPath === 'none',
                    styles: {
                        left: `${element.offsetLeft - (relativeToHost ? 0 : hostLeft)}px`,
                        top: `${element.offsetTop - (relativeToHost ? 0 : hostTop)}px`,
                        right: 'auto',
                        bottom: 'auto',
                        width: `${element.offsetWidth}px`,
                        height: `${element.offsetHeight}px`,
                        'box-sizing': 'border-box',
                        'margin-top': '0',
                        'margin-right': '0',
                        'margin-bottom': '0',
                        'margin-left': '0',
                        'pointer-events': 'none',
                        'z-index': '-1',
                        opacity: elementStyles.opacity || '1',
                        'transition-property': 'none',
                        'transition-duration': 'var(--kbq-duration-minimal, 50ms)',
                        'transition-timing-function': 'var(--kbq-easing-exit, cubic-bezier(0.2, 0, 1, 0.9))',
                        'transition-delay': '0s',
                        visibility: 'visible'
                    }
                }
            ];
        });

        if (!rows.length) return undefined;

        const focus = host.ownerDocument.activeElement;
        const reducedMotion = browserWindow.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const trigger =
            (event.currentTarget as Element | null)?.closest?.<HTMLElement>('.kbq-clamped-list__trigger') ??
            host.querySelector<HTMLElement>('.kbq-clamped-list__trigger');

        if (rows.some(({ element }) => element.contains(focus))) {
            trigger?.focus({ preventScroll: true });
        }

        return (current: () => boolean) => {
            const restoreHost = replaceStyles(
                host,
                needsPosition ? { position: 'relative', isolation: 'isolate' } : { isolation: 'isolate' }
            );
            const restoreOverflow = keepsOverflowVisible
                ? replaceStyles(host, { 'overflow-x': 'visible', 'overflow-y': 'visible' }, 'important')
                : undefined;
            const restoreRows = rows.map(({ element, styles }) => {
                const restoreStyles = replaceStyles(element, styles);
                const inert = element.getAttribute('inert');

                element.setAttribute('inert', '');
                element.setAttribute('aria-hidden', 'true');

                return () => {
                    restoreStyles();
                    if (inert === null) element.removeAttribute('inert');
                    else element.setAttribute('inert', inert);
                };
            });

            return new Promise<void>((resolve) => {
                const restoreClips: (() => void)[] = [];
                const finish = () => {
                    if (active?.finish !== finish) return;

                    active = undefined;
                    renderRef.destroy();
                    restoreClips.forEach((restore) => restore());
                    restoreRows.forEach((restore) => restore());
                    restoreOverflow?.();
                    restoreHost();
                    resolve();
                };
                const renderRef = afterNextRender(
                    () => {
                        if (!current()) return finish();

                        const hostRect = host.getBoundingClientRect();
                        const triggerRect = trigger?.getBoundingClientRect();
                        const nextRect = reducedMotion ? host.nextElementSibling?.getBoundingClientRect() : undefined;
                        const bounds = [
                            triggerRect,
                            nextRect && nextRect.top >= hostRect.bottom ? nextRect : undefined
                        ].filter((rect) => rect !== undefined);
                        const clips = rows.map(({ element, canClip }) =>
                            bounds.length && canClip ? clipBehind(element.getBoundingClientRect(), bounds) : undefined
                        );

                        rows.forEach(({ element }, index) => {
                            const clip = clips[index];

                            if (clip) restoreClips.push(replaceStyles(element, { 'clip-path': clip }));
                            element.style.setProperty('transition-property', 'opacity');
                            element.style.setProperty('opacity', '0');
                        });

                        const transitions = rows.flatMap(({ element }) =>
                            (element.getAnimations?.() ?? []).filter(
                                (animation) => (animation as CSSTransition).transitionProperty === 'opacity'
                            )
                        );

                        if (transitions.length)
                            void Promise.allSettled(transitions.map(({ finished }) => finished)).then(finish);
                        else finish();
                    },
                    { injector }
                );

                active = { items: rows.map(({ item }) => item), current, finish };
            });
        };
    };

    return {
        prepare,
        cancel,
        cancelIfStale: () => {
            if (active && !active.current()) cancel();
        },
        keepsVisible: (item: KbqOverflowItem) => active?.items.includes(item) ?? false
    };
}
