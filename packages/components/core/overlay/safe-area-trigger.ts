import { InjectionToken, type Provider, type Type } from '@angular/core';
import type { KbqSiblingPopup } from '../pop-up/constants';

/**
 * Contract of a Safe Area Trigger: a trigger of a pop-up that `kbqSafeArea` on the same element opens on hover and
 * keeps open while the pointer travels to its Protected Pop-up. Members added to it in later versions will be
 * optional, so a trigger of your own that implements it keeps compiling.
 */
export interface KbqSafeAreaTrigger extends KbqSiblingPopup {
    /**
     * Hands hover handling over to `kbqSafeArea` (`true`) or back to the trigger (`false`).
     *
     * @returns Whether the trigger lets `kbqSafeArea` drive it.
     */
    setSafeAreaDriven(driven: boolean): boolean;

    /**
     * Opens the Protected Pop-up for the pointer: the pop-up does not capture focus when it opens, and when it closes
     * returns focus to the trigger only if focus is inside the Protected Pop-up at that moment. The Protected Pop-up is
     * attached by the time this returns, unless the trigger is disabled.
     */
    openProtectedPopup(): void;
    /** Closes the Protected Pop-up. */
    closeProtectedPopup(): void;
    /** The element of the Protected Pop-up, `null` while it is closed. */
    getProtectedPopup(): HTMLElement | null;
    /** Whether `target` is inside the Protected Pop-up or inside a pop-up the trigger opened from it. */
    isWithinProtectedPopup(target: Node): boolean;
}

/**
 * Element-level token through which a Safe Area Trigger announces itself to `kbqSafeArea` on the same element.
 * Multi-provided, like `KBQ_SIBLING_POPUP`, since one element can carry several pop-up triggers.
 */
export const KBQ_SAFE_AREA_TRIGGER = new InjectionToken<readonly KbqSafeAreaTrigger[]>('kbq-safe-area-trigger');

/**
 * Builds the multi-provider entry a Safe Area Trigger adds to its own `providers`. Every concrete trigger adds it
 * on its own: Angular copies `providers` to a subclass only when that subclass has no decorator of its own.
 */
export const kbqSafeAreaTriggerProvider = (trigger: Type<KbqSafeAreaTrigger>): Provider => ({
    provide: KBQ_SAFE_AREA_TRIGGER,
    useExisting: trigger,
    multi: true
});

/**
 * Whether `target` sits in a dropdown panel that is not `protectedPopup` and not covered by `isNestedTarget`.
 *
 * @docs-private
 */
export const kbqIsInPeerDropdownPanel = (
    protectedPopup: HTMLElement,
    target: Node,
    isNestedTarget?: (target: Node) => boolean
): boolean => {
    const element = target instanceof Element ? target : target.parentElement;
    const panel = element?.closest('.kbq-dropdown__panel');

    if (!panel || protectedPopup.contains(panel)) return false;

    return !isNestedTarget?.(target);
};

/**
 * Whether `target` is inside the overlay of `overlayHost`, the host element of a Protected Pop-up's overlay, or inside
 * an overlay attached after it: a pop-up opened from its content, such as a select, a popover or a dropdown. A Safe
 * Area Trigger counts such a pop-up as part of its Protected Pop-up in `isWithinProtectedPopup`.
 *
 * @docs-private
 */
export const kbqIsWithinPopupOpenedAfter = (overlayHost: HTMLElement, target: Node): boolean => {
    const element = target instanceof Element ? target : target.parentElement;
    const pane = element?.closest('.cdk-overlay-pane');

    // A detached overlay keeps its empty pane in the document until the next render.
    if (!pane?.firstElementChild) return false;

    const position = overlayHost.compareDocumentPosition(pane);

    // Overlay hosts are appended in the order they attach, so a later one follows this one in the document. A host
    // out of the document has no order, and the browser reports either one.
    return !(position & Node.DOCUMENT_POSITION_DISCONNECTED) && !!(position & Node.DOCUMENT_POSITION_FOLLOWING);
};
