import { describe, expect, it } from 'vitest';
import { KbqSidepanelPosition, KbqSidepanelSize } from './sidepanel-config';
import {
    kbqSidepanelClampWidth,
    kbqSidepanelPresetWidth,
    kbqSidepanelResizeCursor,
    kbqSidepanelResizeDirection
} from './sidepanel-resize';

describe('kbqSidepanelResize', () => {
    it('maps presets to pixels and treats an unset size as medium', () => {
        expect(kbqSidepanelPresetWidth(KbqSidepanelSize.Small)).toBe(400);
        expect(kbqSidepanelPresetWidth(KbqSidepanelSize.Medium)).toBe(640);
        expect(kbqSidepanelPresetWidth(KbqSidepanelSize.Large)).toBe(960);
        expect(kbqSidepanelPresetWidth(undefined)).toBe(640);
    });

    it('points the handle at the inner edge and skips vertical panels', () => {
        expect(kbqSidepanelResizeDirection(KbqSidepanelPosition.Right)).toEqual([-1, 0]);
        expect(kbqSidepanelResizeDirection(KbqSidepanelPosition.Left)).toEqual([1, 0]);
        expect(kbqSidepanelResizeDirection(KbqSidepanelPosition.Top)).toBeNull();
        expect(kbqSidepanelResizeDirection(KbqSidepanelPosition.Bottom)).toBeNull();
    });

    it('advertises the remaining resize direction through the cursor', () => {
        expect(kbqSidepanelResizeCursor(KbqSidepanelPosition.Right, 640, 400, 960)).toBe('col-resize');
        expect(kbqSidepanelResizeCursor(KbqSidepanelPosition.Right, 400, 400, 960)).toBe('w-resize');
        expect(kbqSidepanelResizeCursor(KbqSidepanelPosition.Right, 960, 400, 960)).toBe('e-resize');
        expect(kbqSidepanelResizeCursor(KbqSidepanelPosition.Left, 400, 400, 960)).toBe('e-resize');
        expect(kbqSidepanelResizeCursor(KbqSidepanelPosition.Left, 960, 400, 960)).toBe('w-resize');
        expect(kbqSidepanelResizeCursor(KbqSidepanelPosition.Right, 400, 400, 400)).toBe('default');
        expect(kbqSidepanelResizeCursor(KbqSidepanelPosition.Top, 640, 400, 960)).toBeNull();
    });

    it('lets the minimum win when it passes the maximum or the viewport', () => {
        expect(kbqSidepanelClampWidth(100, 400, 960, 2000)).toBe(400);
        expect(kbqSidepanelClampWidth(2000, 400, 960, 2000)).toBe(960);
        expect(kbqSidepanelClampWidth(700, 400, 960, 500)).toBe(500);
        expect(kbqSidepanelClampWidth(100, 800, 500, 2000)).toBe(800);
        expect(kbqSidepanelClampWidth(100, 400, 960, 300)).toBe(400);
        expect(kbqSidepanelClampWidth(Number.NaN, 400, 960, 2000)).toBe(400);
    });
});
