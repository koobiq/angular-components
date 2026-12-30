import { InjectionToken, type Provider } from '@angular/core';

/**
 * Context passed to {@link KbqOverflowItemCollapseHandler.canCollapse} by `KbqOverflowItem`.
 *
 * @docs-private
 */
export interface KbqOverflowItemCollapseContext {
    /**
     * Descendant elements inside the overflow item that are already collapsed or about to be collapsed by the next
     * step.
     */
    readonly hiddenElements: readonly Element[];
}

/**
 * Contract for a component that `KbqOverflowItems` can collapse into a compact presentation before hiding it.
 *
 * `collapse()` and `expand()` must apply their DOM changes synchronously: `KbqOverflowFitEngine` measures the
 * container again in the same pass, so a change that lands only on the next change detection pass measures as zero
 * width saved.
 *
 * @docs-private
 */
export interface KbqOverflowItemCollapseHandler {
    /** Whether the element can collapse further in its current state. */
    canCollapse(context?: KbqOverflowItemCollapseContext): boolean;

    /** Switches the element into its compact (collapsed) presentation synchronously in the DOM. */
    collapse(): void;

    /** Restores the element into its full (expanded) presentation synchronously in the DOM. */
    expand(): void;
}

/**
 * Element-level token through which a component announces its collapse handler to `KbqOverflowItem` on the same
 * element.
 *
 * @docs-private
 */
export const KBQ_OVERFLOW_ITEM_COLLAPSE = new InjectionToken<KbqOverflowItemCollapseHandler>(
    'kbq-overflow-item-collapse'
);

/**
 * Builds the provider entry a component adds to its `providers` to teach `KbqOverflowItem` how to collapse it.
 * The factory runs in an injection context, so it may call `inject()` to obtain the host component.
 *
 * @docs-private
 */
export const kbqOverflowItemCollapseProvider = (factory: () => KbqOverflowItemCollapseHandler): Provider => ({
    provide: KBQ_OVERFLOW_ITEM_COLLAPSE,
    useFactory: factory
});
