import { coerceCssPixelValue } from '@angular/cdk/coercion';
import { CdkOverlayOrigin } from '@angular/cdk/overlay';
import { ElementRef } from '@angular/core';

/**
 * Default minimum width of an overlay panel, in pixels.
 *
 * Kept in sync by hand with `--kbq-dropdown-size-container-width-min` in `dropdown-tokens.scss`,
 * which expresses the same default for the dropdown's CSS-driven sizing.
 */
export const KBQ_PANEL_DEFAULT_MIN_WIDTH = 200;

/**
 * Width of an overlay panel.
 *
 * - `'auto'` — matches the trigger width, but never narrower than `panelMinWidth`.
 * - `number` — an explicit width in pixels. `panelMinWidth` is not applied.
 * - `string` — an explicit CSS width (e.g. `fit-content`, `20rem`). `panelMinWidth` is not applied.
 * - `null`/`''` — the panel sizes to its content, but never narrower than the trigger or `panelMinWidth`.
 */
// `string & {}` keeps the literal members visible to autocomplete while still allowing any CSS width.
export type KbqPanelWidth = 'auto' | number | (string & {}) | null | '';

/** Minimum width of an overlay panel, in pixels. `null` applies no additional minimum. */
export type KbqPanelMinWidth = number | null;

/**
 * Maximum width of an overlay panel, in pixels. `null` falls back to the `--kbq-panel-size-width-max`
 * design token.
 *
 * The cap is soft: it limits how far a panel grows with its content, but never makes a panel narrower
 * than its trigger, and never overrides an explicit `panelWidth`.
 */
export type KbqPanelMaxWidth = number | null;

/**
 * Anything an overlay panel can be measured against.
 *
 * @docs-private
 */
export type KbqPanelWidthOrigin = ElementRef<HTMLElement> | CdkOverlayOrigin | HTMLElement;

/**
 * Resolved size of an overlay pane.
 *
 * Both keys are always present so that the result can be passed straight to `OverlayRef.updateSize()`,
 * which shallow-merges into the existing config — an omitted key would leave a stale value applied.
 *
 * @docs-private
 */
export interface KbqResolvedPanelWidth {
    width: number | string;
    minWidth: number | string;
}

/**
 * Measures the rendered width of a panel's trigger.
 *
 * Uses `getBoundingClientRect()` because `getComputedStyle().width` resolves to the used
 * content-box width regardless of `box-sizing`, so subtracting borders from it double-counts them.
 *
 * @docs-private
 */
export function kbqGetPanelWidthOrigin(origin: KbqPanelWidthOrigin): number {
    const element =
        origin instanceof CdkOverlayOrigin
            ? origin.elementRef.nativeElement
            : origin instanceof ElementRef
              ? origin.nativeElement
              : origin;

    return element.getBoundingClientRect().width;
}

/**
 * Whether `panelWidth` is an explicit width rather than `'auto'` or content-sized.
 *
 * @docs-private
 */
export function isExplicitPanelWidth(panelWidth: KbqPanelWidth | undefined): panelWidth is number | string {
    if (panelWidth === 'auto' || panelWidth == null || panelWidth === '') return false;

    return !(typeof panelWidth === 'number' && !Number.isFinite(panelWidth));
}

/**
 * Resolves `panelWidth` and `panelMinWidth` into the `width` and `minWidth` of the overlay pane.
 *
 * `panelWidth` selects the sizing policy. The "never narrower than the trigger" rule belongs to the
 * automatic policies (`null` and `'auto'`); an explicit width is taken at face value.
 *
 * @docs-private
 */
export function kbqResolvePanelWidth(
    panelWidth: KbqPanelWidth | undefined,
    panelMinWidth: KbqPanelMinWidth | undefined,
    triggerWidth: number
): KbqResolvedPanelWidth {
    // `numberAttribute` coerces `null` and other invalid bindings to `NaN`, so guard on finiteness
    // rather than on `null`, which never reaches us from a template binding.
    const min = Number.isFinite(panelMinWidth) ? Math.max(panelMinWidth as number, 0) : 0;
    const floor = Math.max(min, Number.isFinite(triggerWidth) ? triggerWidth : 0);

    // Trigger-sized. The floor is resolved here rather than emitted as `minWidth` because the clamp
    // used when neither side of the viewport can hold the panel clears `minWidth` (min-width overrides
    // max-width). A floor stored only as `minWidth` would disappear on that pass. A floor of `0` means
    // the trigger could not be measured, not that a zero-width panel was asked for, so the width stays
    // unset and the panel sizes to its content.
    if (panelWidth === 'auto') {
        return { width: floor > 0 ? coerceCssPixelValue(floor) : '', minWidth: '' };
    }

    // Content-sized. Only `null`/`undefined`/`''` opt in — `0` is an explicit width. A non-finite
    // `panelWidth` (e.g. `NaN` from an upstream computation) is treated the same way rather than
    // reaching the DOM unguarded, mirroring how `panelMinWidth`/`triggerWidth` are handled above.
    if (!isExplicitPanelWidth(panelWidth)) {
        return { width: '', minWidth: floor };
    }

    // Explicit width. `panelMinWidth` is not applied. Rendered as CSS so that a zero survives the
    // truthy check `CdkConnectedOverlay._getWidth()` applies to the width it was given (CDK 22+).
    return { width: coerceCssPixelValue(panelWidth), minWidth: '' };
}
