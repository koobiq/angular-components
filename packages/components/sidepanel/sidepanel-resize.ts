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
 * Cursor for the remaining drag: `col-resize` while both ways are open,
 * `e-resize` / `w-resize` at a bound, `default` when min equals max.
 * Vertical panels have no handle.
 */
export function kbqSidepanelResizeCursor(
    position: KbqSidepanelPosition,
    width: number,
    minWidth: number,
    maxWidth: number
): string | null {
    const direction = kbqSidepanelResizeDirection(position);

    if (!direction) return null;

    const atMin = width <= minWidth;
    const atMax = width >= maxWidth;

    if (atMin && atMax) return 'default';

    const growsLeft = direction[0] < 0;

    if (atMin) return growsLeft ? 'w-resize' : 'e-resize';
    if (atMax) return growsLeft ? 'e-resize' : 'w-resize';

    return 'col-resize';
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
