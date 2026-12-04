import type { KbqResizerDirection } from '@koobiq/components/resizer';
import { KbqSidepanelPosition, KbqSidepanelSize } from './sidepanel-config';

const presetWidth: Record<KbqSidepanelSize, number> = {
    [KbqSidepanelSize.Small]: 400,
    [KbqSidepanelSize.Medium]: 640,
    [KbqSidepanelSize.Large]: 960
};

/** Pixel width of a side panel size. An unset size is medium. */
export function kbqSidepanelPresetWidth(size: KbqSidepanelSize | undefined): number {
    return presetWidth[size ?? KbqSidepanelSize.Medium];
}

/** Inner-edge direction for a horizontal panel. Vertical panels are not resizable. */
export function kbqSidepanelResizeDirection(position: KbqSidepanelPosition): KbqResizerDirection | null {
    if (position === KbqSidepanelPosition.Right) return [-1, 0];
    if (position === KbqSidepanelPosition.Left) return [1, 0];

    return null;
}

/**
 * Holds a width inside the minimum, the maximum, and the viewport.
 * The minimum wins when it is greater than either upper bound. A non-positive viewport is ignored.
 */
export function kbqSidepanelClampWidth(width: number, minWidth: number, maxWidth: number, viewport: number): number {
    const min = Number.isFinite(minWidth) ? minWidth : 400;
    const maxBound = Number.isFinite(maxWidth) ? maxWidth : 960;
    const viewportBound = Number.isFinite(viewport) && viewport > 0 ? viewport : Number.POSITIVE_INFINITY;
    const max = Math.max(min, Math.min(maxBound, viewportBound));

    if (!Number.isFinite(width)) return min;

    return Math.min(max, Math.max(min, width));
}

/**
 * Keyboard delta along the handle direction.
 * `consume: true` and `delta: 0` is Arrow Up or Arrow Down: the handle eats the key and the width stays.
 */
export function kbqSidepanelKeyboardDelta(
    key: string,
    shiftKey: boolean,
    directionX: -1 | 1
): { delta: number; consume: true } | { consume: false } {
    if (key === 'ArrowUp' || key === 'ArrowDown') return { consume: true, delta: 0 };

    const step = shiftKey ? 10 : 1;

    if (key === 'ArrowRight' || key === 'Right') return { consume: true, delta: step * directionX };
    if (key === 'ArrowLeft' || key === 'Left') return { consume: true, delta: -step * directionX };

    return { consume: false };
}
