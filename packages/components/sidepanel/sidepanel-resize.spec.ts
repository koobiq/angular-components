import { describe, expect, it } from 'vitest';
import { KbqSidepanelPosition, KbqSidepanelSize } from './sidepanel-config';
import {
    kbqSidepanelClampWidth,
    kbqSidepanelKeyboardDelta,
    kbqSidepanelPresetWidth,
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

    it('lets the minimum win when it passes the maximum or the viewport', () => {
        expect(kbqSidepanelClampWidth(100, 400, 960, 2000)).toBe(400);
        expect(kbqSidepanelClampWidth(2000, 400, 960, 2000)).toBe(960);
        expect(kbqSidepanelClampWidth(700, 400, 960, 500)).toBe(500);
        expect(kbqSidepanelClampWidth(100, 800, 500, 2000)).toBe(800);
        expect(kbqSidepanelClampWidth(100, 400, 960, 300)).toBe(400);
        expect(kbqSidepanelClampWidth(Number.NaN, 400, 960, 2000)).toBe(400);
    });

    it('moves by one pixel, by ten with Shift, and consumes vertical arrows', () => {
        expect(kbqSidepanelKeyboardDelta('ArrowRight', false, -1)).toEqual({ consume: true, delta: -1 });
        expect(kbqSidepanelKeyboardDelta('ArrowLeft', true, -1)).toEqual({ consume: true, delta: 10 });
        expect(kbqSidepanelKeyboardDelta('ArrowRight', false, 1)).toEqual({ consume: true, delta: 1 });
        expect(kbqSidepanelKeyboardDelta('ArrowUp', false, -1)).toEqual({ consume: true, delta: 0 });
        expect(kbqSidepanelKeyboardDelta('ArrowDown', true, 1)).toEqual({ consume: true, delta: 0 });
        expect(kbqSidepanelKeyboardDelta('Home', false, -1)).toEqual({ consume: false });
        expect(kbqSidepanelKeyboardDelta('End', false, -1)).toEqual({ consume: false });
    });
});
