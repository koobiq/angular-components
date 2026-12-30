import { ContentObserver } from '@angular/cdk/observers';
import { DOCUMENT } from '@angular/common';
import {
    afterRenderEffect,
    booleanAttribute,
    computed,
    contentChild,
    contentChildren,
    DestroyRef,
    Directive,
    inject,
    InjectionToken,
    input,
    numberAttribute,
    output,
    Renderer2,
    signal,
    untracked
} from '@angular/core';
import { outputToObservable, takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { map, merge, Subject, switchMap } from 'rxjs';
import {
    KBQ_OVERFLOW_ITEM_COLLAPSE,
    KBQ_WINDOW,
    type KbqFlexWrap,
    kbqInjectNativeElement,
    kbqOptionalNumberAttribute,
    type KbqOrientation,
    type KbqOverflowFitCollapsibleItem,
    KbqOverflowFitEngine,
    kbqOverflowRecalculationTriggers
} from '@koobiq/components/core';

/** Identifier value emitted in `collapsedItemIDs` and `collapseChanges`. */
export type KbqOverflowItemId = string | number | boolean | symbol | object;

/**
 * Elements that `KbqOverflowItems` observes for resize changes on top of its own element and
 * `additionalResizeObserverTargets`. Provided by a component that is as wide as its content, such as the actions panel:
 * items hidden by `KbqOverflowItems` drop out of that width, so the component does not grow back by itself once there
 * is room for them again, and only the element that bounds it reports that room.
 *
 * @docs-private
 */
export const KBQ_OVERFLOW_ITEMS_RESIZE_OBSERVER_TARGETS = new InjectionToken<readonly Element[]>(
    'KBQ_OVERFLOW_ITEMS_RESIZE_OBSERVER_TARGETS',
    { factory: () => [] }
);

/**
 * Manages the visibility of the element.
 *
 * @docs-private
 */
@Directive({
    host: {
        '[attr.aria-hidden]': 'hidden()',
        '[class.kbq-overflow-item-hidden]': 'hidden()'
    }
})
export class ElementVisibilityManager {
    private readonly renderer = inject(Renderer2);

    /**
     * @docs-private
     */
    readonly element = kbqInjectNativeElement();

    private readonly hiddenState = signal(false);

    /**
     * Whether the element is hidden.
     *
     * @docs-private
     */
    readonly hidden = computed(() => this.hiddenState());

    /**
     * Hides the element.
     *
     * @docs-private
     */
    hide(): void {
        this.renderer.setStyle(this.element, 'visibility', 'hidden');
        this.renderer.setStyle(this.element, 'position', 'absolute');
        this.hiddenState.set(true);
    }

    /**
     * Shows the element.
     *
     * @docs-private
     */
    show(): void {
        this.renderer.removeStyle(this.element, 'visibility');
        this.renderer.removeStyle(this.element, 'position');
        this.hiddenState.set(false);
    }
}

/**
 * Directive for displaying the result of hidden items by the `KbqOverflowItems` directive.
 */
@Directive({
    selector: '[kbqOverflowItemsResult]',
    host: { class: 'kbq-overflow-items-result' },
    exportAs: 'kbqOverflowItemsResult'
})
export class KbqOverflowItemsResult extends ElementVisibilityManager {}

/**
 * Marks descendant content inside a `KbqOverflowItem` to be visually hidden when the item collapses into its compact
 * presentation. Uses `.cdk-visually-hidden` so label text remains available as the host's accessible name.
 */
@Directive({
    selector: '[kbqOverflowItemCollapse]',
    host: {
        class: 'kbq-overflow-item-collapse',
        '[class.cdk-visually-hidden]': 'hidden()'
    },
    exportAs: 'kbqOverflowItemCollapse'
})
export class KbqOverflowItemCollapse {
    private readonly renderer = inject(Renderer2);

    /** @docs-private */
    readonly element = kbqInjectNativeElement<Element>();

    /**
     * Defines the order in which this element collapses inside its enclosing `KbqOverflowItem`.
     * Higher values collapse first; when unset, the element's index is used so trailing elements collapse first.
     * Defaults to `undefined`.
     */
    readonly order = input<number | undefined, number | string | null | undefined>(undefined, {
        transform: kbqOptionalNumberAttribute
    });

    private addedInert = false;
    private readonly hiddenState = signal(false);

    /** Whether this content is currently hidden by a collapse. */
    readonly hidden = computed(() => this.hiddenState());

    /** Visually hides the element synchronously in the DOM. @docs-private */
    hide(): void {
        const interactive =
            'a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [tabindex], [contenteditable]';

        // Keep plain text available for accessible names, but remove clipped controls from the tab order.
        if (
            !this.element.hasAttribute('inert') &&
            (this.element.matches(interactive) || this.element.querySelector(interactive))
        ) {
            this.renderer.setAttribute(this.element, 'inert', '');
            this.addedInert = true;
        }

        this.renderer.addClass(this.element, 'cdk-visually-hidden');
        this.hiddenState.set(true);
    }

    /** Restores the element's visibility synchronously in the DOM. @docs-private */
    show(): void {
        if (this.addedInert) {
            this.renderer.removeAttribute(this.element, 'inert');
            this.addedInert = false;
        }

        this.renderer.removeClass(this.element, 'cdk-visually-hidden');
        this.hiddenState.set(false);
    }
}

/**
 * Directive for the item that can be hidden by the `KbqOverflowItems` directive.
 */
@Directive({
    selector: '[kbqOverflowItem]',
    host: {
        class: 'kbq-overflow-item',
        '[class.kbq-overflow-item_always-visible]': 'alwaysVisible()',
        '[class.kbq-overflow-item_collapsed]': 'collapsed()'
    },
    exportAs: 'kbqOverflowItem'
})
export class KbqOverflowItem extends ElementVisibilityManager implements KbqOverflowFitCollapsibleItem {
    private readonly collapseAdapter = inject(KBQ_OVERFLOW_ITEM_COLLAPSE, { self: true, optional: true });

    /**
     * Unique identifier for the item.
     */
    readonly id = input.required({ alias: 'kbqOverflowItem' });

    /**
     * Defines the order in which the item is processed in the overflow container,
     * without changing its original position in the `QueryList`.
     */
    readonly order = input(null, { transform: numberAttribute });

    /**
     * Element with this attribute will be ignored when hiding and will always remain visible. Defaults to `false`.
     */
    readonly alwaysVisible = input(false, { transform: booleanAttribute });

    /**
     * Whether the item may collapse into a compact presentation before being hidden. Defaults to `false`.
     */
    readonly collapsible = input<boolean, boolean | string | null | undefined>(false, {
        transform: booleanAttribute
    });

    private readonly collapseTargets = contentChildren(KbqOverflowItemCollapse, { descendants: true });

    private readonly collapsedState = signal(false);

    /**
     * Whether the item is currently collapsed into its compact presentation.
     */
    readonly collapsed = computed(() => this.collapsedState());

    /** @docs-private */
    readonly collapseTargetDescriptors = computed(() =>
        this.collapseTargets().map((target) => [target.element, target.order()] as const)
    );

    /**
     * @docs-private
     */
    override hide(): void {
        // Untracked: called from a consumer's `effect()`, `alwaysVisible` would make the effect run again when it changes.
        if (untracked(this.alwaysVisible)) return;

        super.hide();
    }

    /**
     * Whether this item is allowed to collapse, taking the enclosing `KbqOverflowItems` flag into account.
     *
     * @docs-private
     */
    isCollapsible(containerCollapsible: boolean): boolean {
        return this.collapsible() || containerCollapsible;
    }

    /** @docs-private */
    canCollapse(): boolean {
        const targets = untracked(this.collapseTargets);

        if (targets.length) {
            return !!this.nextCollapseTarget(targets);
        }

        if (untracked(this.collapsedState)) return false;

        return this.collapseAdapter?.canCollapse({ hiddenElements: [] }) ?? false;
    }

    /**
     * Collapses the next step of the item into its compact presentation synchronously in the DOM.
     *
     * @docs-private
     */
    collapse(): void {
        const targets = untracked(this.collapseTargets);

        if (targets.length) {
            const next = this.nextCollapseTarget(targets);

            if (!next) return;

            next.hide();
        } else {
            if (untracked(this.collapsedState)) return;

            if (!this.collapseAdapter?.canCollapse({ hiddenElements: [] })) return;
        }

        this.collapseAdapter?.collapse();
        this.collapsedState.set(true);
    }

    /**
     * Restores the item into its full presentation synchronously in the DOM.
     *
     * @docs-private
     */
    expand(): void {
        if (!untracked(this.collapsedState)) return;

        untracked(this.collapseTargets).forEach((target) => target.show());
        this.collapseAdapter?.expand();
        this.collapsedState.set(false);
    }

    private nextCollapseTarget(targets: ReadonlyArray<KbqOverflowItemCollapse>): KbqOverflowItemCollapse | undefined {
        const alreadyHidden = targets.filter((target) => untracked(target.hidden)).map((target) => target.element);

        return Array.from(targets, (target, index) => ({
            target,
            index,
            order: untracked(target.order) ?? index
        }))
            .sort((a, b) => b.order - a.order || b.index - a.index)
            .find(({ target }) => {
                if (untracked(target.hidden)) return false;

                return (
                    !this.collapseAdapter ||
                    this.collapseAdapter.canCollapse({ hiddenElements: [...alreadyHidden, target.element] })
                );
            })?.target;
    }
}

/**
 * Directive for managing the visibility of items that overflow the container.
 */
@Directive({
    selector: '[kbqOverflowItems]',
    host: { class: 'kbq-overflow-items' },
    exportAs: 'kbqOverflowItems'
})
export class KbqOverflowItems {
    private readonly contentObserver = inject(ContentObserver);
    private readonly element = kbqInjectNativeElement();
    private readonly destroyRef = inject(DestroyRef);
    private readonly renderer = inject(Renderer2);
    private readonly window = inject(KBQ_WINDOW);
    private readonly document = inject(DOCUMENT);
    private readonly resizeObserverTargets = inject(KBQ_OVERFLOW_ITEMS_RESIZE_OBSERVER_TARGETS);

    /**
     * Whether the overflow order should be reversed. Defaults to `false`.
     *
     * @example
     * ```text
     * [0, 1, hidden, hidden] ---> [hidden, hidden, 2, 3]
     * ```
     */
    readonly reverseOverflowOrder = input(false, { transform: booleanAttribute });

    /**
     * Debounce time for recalculating items visibility. Defaults to `0`.
     */
    readonly debounceTime = input(0, { transform: numberAttribute });

    /**
     * List of additional elements to observe for resize changes. Defaults to `document.body`.
     */
    readonly additionalResizeObserverTargets = input<Element | Element[]>(this.document.body);

    /**
     * Defines the orientation of the overflow items. Defaults to `'horizontal'`.
     */
    readonly orientation = input<KbqOrientation>('horizontal');

    /**
     * Defines the wrap of the overflow items. Defaults to `'nowrap'`.
     */
    readonly wrap = input<KbqFlexWrap>('nowrap');

    /**
     * Whether eligible items should collapse into their compact presentation before being hidden.
     * Individual items can also opt in via `KbqOverflowItem.collapsible`. Defaults to `false`.
     */
    readonly collapsible = input<boolean, boolean | string | null | undefined>(false, {
        transform: booleanAttribute
    });

    /**
     * Emits the set of hidden items after every recalculation, also when it has not changed: a recalculation shows every
     * item before it hides the overflown ones again, so a consumer that hides items itself re-applies that here.
     */
    readonly changes = output<ReadonlySet<unknown>>();

    /**
     * Emits the set of collapsed item IDs after every recalculation.
     */
    readonly collapseChanges = output<ReadonlySet<KbqOverflowItemId>>();

    /**
     * `KbqOverflowItem` directive references.
     */
    private readonly items = contentChildren(KbqOverflowItem);

    /**
     * `KbqOverflowItemsResult` directive reference.
     */
    private readonly result = contentChild(KbqOverflowItemsResult);

    /**
     * The measurement and hiding core, shared with the horizontal navbar, see `KbqOverflowFitEngine`.
     */
    private readonly engine = new KbqOverflowFitEngine(this.window);

    /**
     * Set of hidden item IDs.
     */
    readonly hiddenItemIDs = toSignal(outputToObservable(this.changes), {
        initialValue: new Set<unknown>([]) as ReadonlySet<unknown>
    });

    /**
     * Set of collapsed item IDs.
     */
    readonly collapsedItemIDs = toSignal(outputToObservable(this.collapseChanges), {
        initialValue: new Set<KbqOverflowItemId>() as ReadonlySet<KbqOverflowItemId>
    });

    constructor() {
        this.setStyles();
        this.setupObservers();
    }

    private setupObservers(): void {
        // What the hidden and collapsed sets depend on besides the geometry.
        const inputs = computed(() => [
            this.items().map((item) => [
                item.order(),
                item.alwaysVisible(),
                item.collapsible(),
                item.collapseTargetDescriptors()
            ]),
            this.result(),
            this.reverseOverflowOrder(),
            this.orientation(),
            this.wrap(),
            this.collapsible()
        ]);

        const idChanges = new Subject<void>();

        // Projected items can be queried before their required ID bindings have run.
        afterRenderEffect({
            read: () => {
                const items = this.items().filter((item) => item.isCollapsible(this.collapsible()));

                if (!items.length) return;

                items.forEach((item) => item.id());
                idChanges.next();
            }
        });

        // A collapsed label is out of flow, so text updates can change its expanded width without a resize.
        const collapseTargets = computed(() =>
            this.orientation() === 'horizontal'
                ? this.items()
                      .filter((item) => item.isCollapsible(this.collapsible()))
                      .flatMap((item) => item.collapseTargetDescriptors().map(([element]) => element))
                : []
        );
        const contentChanges = toObservable(collapseTargets).pipe(
            switchMap((targets) => merge(...targets.map((target) => this.contentObserver.observe(target)))),
            map(() => undefined)
        );

        kbqOverflowRecalculationTriggers({
            element: this.element,
            targets: this.resizeObserverTargets,
            additionalTargets: this.additionalResizeObserverTargets,
            debounceTime: this.debounceTime,
            extra: [toObservable(inputs).pipe(map(() => undefined)), idChanges, contentChanges]
        })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                const sortedItems = this.sortItemsByOrder(this.items());
                const hiddenItems = this.getHiddenItems(
                    sortedItems,
                    this.reverseOverflowOrder(),
                    this.result(),
                    this.element,
                    this.orientation()
                );
                const hiddenItemIDs = new Set(hiddenItems.map(({ id }) => id()));
                const collapsedItemIDs = new Set(
                    sortedItems
                        .filter((item) => item.collapsed())
                        .map(({ id }) => id())
                        .filter(
                            (id): id is KbqOverflowItemId => id !== null && id !== undefined && typeof id !== 'bigint'
                        )
                );

                this.changes.emit(hiddenItemIDs);
                this.collapseChanges.emit(collapsedItemIDs);
            });
    }

    /**
     * Manages the collapsed and hidden visibility of items based on the available space in the container and returns the
     * hidden items. Direction of collapsing and hiding is determined by the `reverseOverflowOrder` attribute.
     */
    private getHiddenItems(
        items: ReadonlyArray<KbqOverflowItem>,
        reverseOverflowOrder: boolean,
        result: KbqOverflowItemsResult | undefined,
        container: HTMLElement,
        orientation: KbqOrientation
    ): ReadonlyArray<KbqOverflowItem> {
        items.forEach((item) => item.expand());
        this.engine.showAll(items, result);

        // The engine collapses and hides in the order the items are handed in; the default order is the end of the list.
        const wrap = this.wrap();
        const subject = this.engine.containerSubject(container, orientation, wrap);
        const overflowOrder = reverseOverflowOrder ? items : [...items].reverse();

        // Stage 1: collapse eligible items for outer container overflow (horizontal only — collapsing labels does not
        // save height).
        const containerCollapsible = this.collapsible();
        const collapsibleOrder =
            orientation === 'horizontal'
                ? overflowOrder.filter((item) => item.isCollapsible(containerCollapsible))
                : [];

        if (collapsibleOrder.length) {
            this.engine.collapseOverflownItems(collapsibleOrder, subject);
        }

        // Stage 2: hide remaining overflown items and show the result slot once any item is hidden.
        this.engine.hideOverflownItems(overflowOrder, subject, result, wrap);

        // Keep collapsed and hidden states mutually exclusive: an item hidden behind the result slot is no longer
        // reported as collapsed.
        items.forEach((item) => {
            if (item.hidden() && item.collapsed()) {
                item.expand();
            }
        });

        return items.filter((item) => item.hidden());
    }

    /**
     * Sort items by their `order` attribute.
     * If an item does not have an `order` defined, its index is used as a fallback.
     */
    private sortItemsByOrder(items: ReadonlyArray<KbqOverflowItem>): ReadonlyArray<KbqOverflowItem> {
        const itemsWithOrder = Array.from(items, (item, index) => ({ item, order: item.order() ?? index }));

        return itemsWithOrder.sort((a, b) => a.order - b.order).map(({ item }) => item);
    }

    /**
     * This method sets the necessary styles for the directive.
     */
    private setStyles(): void {
        this.renderer.setStyle(this.element, 'position', 'relative');
        this.renderer.setStyle(this.element, 'overflow', 'hidden');
        this.renderer.setStyle(this.element, 'display', 'flex');
        this.renderer.setStyle(this.element, 'flex-grow', '1');

        toObservable(this.orientation)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((orientation) => {
                const { flexDirection } = this.engine.orientationConfig[orientation];

                this.renderer.setStyle(this.element, 'flex-direction', flexDirection);
            });

        toObservable(this.wrap)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((wrap) => this.renderer.setStyle(this.element, 'flex-wrap', wrap));
    }
}
