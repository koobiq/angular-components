import type { FocusOrigin } from '@angular/cdk/a11y';
import type { Direction } from '@angular/cdk/bidi';
import { DOWN_ARROW, ENTER, ESCAPE, LEFT_ARROW, RIGHT_ARROW, UP_ARROW } from '@angular/cdk/keycodes';
import { MutationObserverFactory } from '@angular/cdk/observers';
import { normalizePassiveListenerOptions, Platform } from '@angular/cdk/platform';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
    type AfterContentInit,
    afterEveryRender,
    afterNextRender,
    afterRenderEffect,
    type AfterRenderRef,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    contentChildren,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    type EmbeddedViewRef,
    inject,
    Injector,
    input,
    model,
    NgZone,
    numberAttribute,
    type OnDestroy,
    output,
    QueryList,
    Renderer2,
    type Signal,
    signal,
    TemplateRef,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    delay,
    filter,
    map,
    merge,
    type Observable,
    startWith,
    Subject,
    Subscription,
    switchMap,
    takeUntil,
    timer
} from 'rxjs';
import {
    ActiveDescendantKeyManager,
    FocusKeyManager,
    getSafeTriangleVertices,
    isExplicitPanelWidth,
    isPointInRect,
    isPointInTriangle,
    isVerticalMovement,
    KBQ_PANEL_DEFAULT_MIN_WIDTH,
    kbqAnimationsDisabled,
    type KbqPanelMaxWidth,
    type KbqPanelMinWidth,
    type KbqPanelWidth,
    type KbqPoint,
    type KbqSearchFieldPopup,
    KbqTestId,
    type ListKeyManager
} from '@koobiq/components/core';
import { KBQ_FORM_FIELD_PARENT, type KbqFormField } from '@koobiq/components/form-field';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import {
    type DropdownCloseReason,
    KBQ_DROPDOWN_DEFAULT_OPTIONS,
    KBQ_DROPDOWN_PANEL,
    type KbqDropdownDefaultOptions,
    type KbqDropdownPanel,
    type KbqDropdownPositionX,
    type KbqDropdownPositionY
} from './dropdown.types';
import { KbqDropdownContent } from './dropdown-content.directive';
import { throwKbqDropdownInvalidPositionX, throwKbqDropdownInvalidPositionY } from './dropdown-errors';
import { KbqDropdownItem } from './dropdown-item.component';
import type { KbqDropdownSearch } from './dropdown-search';

/** Options for binding a passive event listener. */
const passiveEventListenerOptions = normalizePassiveListenerOptions({ passive: true }) as EventListenerOptions;

/**
 * Grace period before switching to a different nested trigger hovered while a safe area is
 * protecting the currently open submenu. Without it, sweeping the pointer down a long list of
 * nested triggers on the way to the submenu would flicker each row's submenu open and closed.
 */
export const NESTED_HOVER_SWITCH_DELAY = 50;

/** Class applied to the panel while its safe area is protecting an open submenu, see `activateSafeArea`. */
const SAFE_AREA_ACTIVE_CLASS = 'kbq-dropdown__panel_safe-area-active';

@Directive({
    selector: '[kbqDropdownStaticContent]'
})
export class KbqDropdownStaticContent {}

/** Footer that is rendered below the dropdown options panel. */
@Directive({
    selector: '[kbqDropdownFooter], kbq-dropdown-footer',
    host: { class: 'kbq-dropdown-footer' }
})
export class KbqDropdownFooter {}

/** Header of a group of items in the dropdown panel. */
@Directive({
    selector: '[kbqDropdownGroupHeader]',
    host: { class: 'kbq-dropdown__group-header' }
})
export class KbqDropdownGroupHeader {}

@Component({
    selector: 'kbq-dropdown',
    imports: [NgTemplateOutlet, KbqScrollbarViewport, KbqTestId],
    templateUrl: './dropdown.html',
    /* Component inherits styles from `list`, so `list` variables are imported as the single source of truth. */
    styleUrls: ['./dropdown.scss', './dropdown-tokens.scss'],
    providers: [
        { provide: KBQ_DROPDOWN_PANEL, useExisting: KbqDropdown },
        { provide: KBQ_FORM_FIELD_PARENT, useExisting: KbqDropdown }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        // Remove the TemplatePortal host box from layout while keeping kbqDropdownStaticContent in the document flow.
        style: 'display: contents'
    },
    exportAs: 'kbqDropdown'
})
export class KbqDropdown implements AfterContentInit, KbqDropdownPanel, OnDestroy {
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private ngZone = inject(NgZone);
    private readonly injector = inject(Injector);
    private document = inject(DOCUMENT);
    private readonly renderer = inject(Renderer2);
    private defaultOptions = inject<KbqDropdownDefaultOptions>(KBQ_DROPDOWN_DEFAULT_OPTIONS);
    private readonly destroyRef = inject(DestroyRef);

    /**
     * Whether the arrow keys move a highlight instead of the DOM focus. Turn it on when the keyboard belongs to
     * something outside the panel — an editor whose caret the panel is anchored to, for instance — and forward
     * the keys with {@link handleKeydown}.
     */
    readonly activeDescendantNavigation = input(false, { transform: booleanAttribute });

    private readonly animationsDisabled = kbqAnimationsDisabled();

    /** The pending deferred initial focus, see `focusFirstItem`. */
    private initialFocusRef: AfterRenderRef | null = null;
    private readonly formFields = new Set<KbqFormField>();
    private fieldRender?: AfterRenderRef;
    private readonly searches = new Map<KbqFormField, KbqDropdownSearch>();
    private readonly search = signal<KbqDropdownSearch | undefined>(undefined);
    private readonly hasAttachedField = signal(false);

    /** Whether the dropdown contains a form field. @docs-private */
    readonly hasSearch = this.hasAttachedField.asReadonly();

    /** Whether the panel highlights the active item instead of focusing it. @docs-private */
    readonly inSearchMode: Signal<boolean> = computed(() => !!this.search() || this.activeDescendantNavigation());

    /**
     * Panel that its search field filters, as the field describes it to assistive technology. The items are actions
     * rather than options, so the field keeps its native role and is not a combobox.
     *
     * @docs-private
     */
    readonly searchFieldPopup: KbqSearchFieldPopup = {
        comboboxPopupRole: null,
        popup: () => this.panelElement()?.nativeElement,
        activeDescendant: () => (this.inSearchMode() ? this.keyManager?.activeItem?.getHostElement() : null)
    };

    private readonly platform = inject(Platform);
    private readonly observerFactory = inject(MutationObserverFactory);

    readonly navigationWithWrap = input<boolean>(false);

    // The position members are `model()`s because `kbq-split-button` and `kbq-navbar-item` write them.
    /** Position of the dropdown in the X axis. */
    readonly xPosition = model<KbqDropdownPositionX>(this.defaultOptions.xPosition);

    /** Position of the dropdown in the Y axis. */
    readonly yPosition = model<KbqDropdownPositionY>(this.defaultOptions.yPosition);

    /** Whether the dropdown should overlap its trigger vertically. */
    readonly overlapTriggerY = model<boolean>(this.defaultOptions.overlapTriggerY);

    /** Whether the dropdown should overlap its trigger horizontally. */
    readonly overlapTriggerX = model<boolean>(this.defaultOptions.overlapTriggerX);

    /** Whether the dropdown has a backdrop. */
    readonly hasBackdrop = input(this.defaultOptions.hasBackdrop, { transform: booleanAttribute });

    /** Classes set on the host `kbq-dropdown` element, transferred onto the panel in the overlay container. */
    readonly panelClass = input<string>('', { alias: 'class' });

    /** Class to be added to the backdrop element. */
    readonly backdropClass = input<string>(this.defaultOptions.backdropClass);

    /**
     * Width of the panel. If set to `auto`, the panel will match the trigger width, but will never be
     * narrower than `panelMinWidth`. If set to null, the panel will grow to match its content.
     * Any other value is used as an exact width, and `panelMinWidth` is not applied.
     */
    readonly panelWidth = input<KbqPanelWidth>(this.defaultOptions.panelWidth ?? null);

    /**
     * Minimum width of the panel in pixels. The panel is never narrower than this, nor than its trigger.
     */
    readonly panelMinWidth = input<KbqPanelMinWidth, unknown>(
        this.defaultOptions.panelMinWidth === undefined
            ? KBQ_PANEL_DEFAULT_MIN_WIDTH
            : this.defaultOptions.panelMinWidth,
        { transform: numberAttribute }
    );

    /**
     * Maximum width of the panel in pixels. Caps how far the panel grows with its content — it never makes
     * the panel narrower than the trigger, and never clamps an explicit `panelWidth`.
     * When null, the `--kbq-dropdown-size-container-width-max` token applies.
     */
    readonly panelMaxWidth = input<KbqPanelMaxWidth, unknown>(
        this.defaultOptions.panelMaxWidth === undefined ? null : this.defaultOptions.panelMaxWidth,
        { transform: numberAttribute }
    );

    /**
     * Whether nested dropdowns opened from this dropdown's items use a "safe area": while the
     * pointer moves from a trigger toward its open submenu, sibling items it crosses over on the way
     * don't prematurely close the submenu. Set on the panel that contains the nested triggers.
     */
    readonly safeArea = input(this.defaultOptions.safeArea ?? true, { transform: booleanAttribute });

    /** Event emitted when the dropdown is closed. */
    readonly closed = output<DropdownCloseReason>();

    /** @docs-private */
    readonly templateRef = viewChild.required('panelTemplate', { read: TemplateRef });
    private readonly projectedContent = viewChild<TemplateRef<unknown>>('projectedContent');
    private readonly footerContent = viewChild<TemplateRef<unknown>>('footerContent');
    private readonly scrollbarViewport = viewChild(KbqScrollbarViewport);

    /** Element of the open panel, the one that scrolls. */
    private readonly panelElement = viewChild<KbqScrollbarViewport, ElementRef<HTMLElement>>(KbqScrollbarViewport, {
        read: ElementRef
    });

    // Preserve the query order for projected items (including items declared inside nested menus).
    private readonly queriedItems = contentChildren(KbqDropdownItem, { descendants: true });

    /**
     * Dropdown content that will be rendered lazily.
     *
     * @docs-private
     */
    readonly lazyContent = contentChild(KbqDropdownContent);

    private projectionViews?: EmbeddedViewRef<unknown>[];
    private readonly registeredItems = new Map<Element, KbqDropdownItem>();
    private readonly membershipVersion = signal(0);
    private readonly orderVersion = signal(0);
    private readonly childViewItems = computed(() => {
        this.membershipVersion();
        const projected = new Set(this.queriedItems());

        return Array.from(this.registeredItems.values()).filter((item) => !projected.has(item));
    });

    // A single traversal gives the composed order across slots and shadow roots, where
    // compareDocumentPosition treats nodes as disconnected. Registration alone also includes detached views.
    private readonly renderedContent = computed(() => {
        const panel = this.panelElement()?.nativeElement;
        const children = this.childViewItems();

        if (!children.length || !this.platform.isBrowser) return;

        this.orderVersion();
        const items: KbqDropdownItem[] = [];
        const roots = new Set<HTMLElement | ShadowRoot>();
        const visit = (element: Element) => {
            const item = this.registeredItems.get(element);

            if (item) items.push(item);

            const shadow = element.shadowRoot;

            if (shadow) roots.add(shadow);

            const descendants =
                element instanceof HTMLSlotElement
                    ? element.assignedElements({ flatten: true })
                    : (shadow ?? element).children;

            for (const child of descendants) visit(child);
        };

        if (panel) {
            roots.add(panel);
            visit(panel);
        } else {
            // Before the portal mounts, projected nodes need not share a DOM ancestor. Angular
            // exposes their declaration order and attached embedded views through rootNodes.
            const content = this.projectedContent();
            const footer = this.footerContent();

            if (content && footer) {
                this.projectionViews ??= [content.createEmbeddedView({}), footer.createEmbeddedView({})];

                for (const view of this.projectionViews) {
                    for (const root of view.rootNodes) {
                        if (root instanceof Element) visit(root);
                        if (root instanceof HTMLElement) roots.add(root);
                    }
                }
            }
        }

        return { items, roots };
    });

    /** The position the trigger resolved; supersedes the inputs until one of them changes. */
    private readonly positionOverride = signal<{ posX: KbqDropdownPositionX; posY: KbqDropdownPositionY } | null>(null);

    /** Whether a safe area is protecting an open submenu, see `activateSafeArea`. */
    private readonly safeAreaActive = signal(false);

    /** Whether a trigger has the panel attached, see `setOpened`. */
    private opened = false;
    private managesFocus = false;
    private openedRender?: AfterRenderRef;

    /** Items borrowed from the parent panel, see `adoptItems`. Used only while this panel has none of its own. */
    private readonly adoptedItems = signal<readonly KbqDropdownItem[] | null>(null);
    private keyManager?: ListKeyManager<KbqDropdownItem>;
    private activeDescendantKeyManager?: ActiveDescendantKeyManager<KbqDropdownItem>;
    private focusKeyManager?: FocusKeyManager<KbqDropdownItem>;
    private focusOrigin: FocusOrigin = 'program';

    /** Only the direct descendant menu items. */
    private directDescendantItems = new QueryList<KbqDropdownItem>();

    /** Subscription to tab events on the dropdown panel */
    private tabSubscription = Subscription.EMPTY;

    /** Cleans up the safe-area `mousemove` listener. `null` when no safe area is being tracked. */
    private safeAreaCleanup: (() => void) | null = null;

    /** The nested trigger currently protected by the active safe area, if any. */
    private safeAreaOwner: KbqDropdownItem | null = null;

    /**
     * The most recently hovered item, tracked independently of the safe area so that leaving it
     * straight onto a sibling's nested trigger can switch to it immediately instead of waiting for a
     * `mouseenter` that already happened.
     */
    private currentHovered: KbqDropdownItem | null = null;

    /** Emits when the pointer reaches the panel the active safe area protects. */
    private readonly panelReached = new Subject<void>();

    /** Emits the sibling trigger that should open once a forced switch has closed the current one. */
    private readonly switchTarget = new Subject<KbqDropdownItem>();

    /** Watches for a forced switch to a sibling trigger while a safe area is active. */
    private switchTargetSubscription = Subscription.EMPTY;

    /** The submenu open from one of this panel's items, see `setOpenedChild`. */
    private openedChild: { readonly overlayElement: HTMLElement; readonly dropdown: KbqDropdownPanel } | null = null;

    /** Config object passed into the dropdown panel's `[class]` binding. */
    protected readonly classList = computed<Record<string, boolean>>(() => {
        const { posX, posY } = this.positionOverride() ?? { posX: this.xPosition(), posY: this.yPosition() };

        const classes: Record<string, boolean> = {
            'kbq-animations-disabled': this.animationsDisabled,
            'kbq-dropdown-before': posX === 'before',
            'kbq-dropdown-after': posX === 'after',
            'kbq-dropdown-center': posX === 'center',
            'kbq-dropdown-above': posY === 'above',
            'kbq-dropdown-below': posY === 'below',
            [SAFE_AREA_ACTIVE_CLASS]: this.safeAreaActive()
        };

        for (const className of this.panelClass().split(' ')) {
            if (className) classes[className] = true;
        }

        return classes;
    });

    /** Parent dropdown of the current dropdown panel. */
    parent: KbqDropdownPanel | undefined;

    /** Layout direction of the dropdown, which its trigger sets on opening. */
    direction: Direction | undefined;

    /**
     * `panelMinWidth` as a CSS length for `--kbq-dropdown-size-container-width-min`.
     *
     * @docs-private
     */
    protected readonly panelMinWidthToken = computed(() => {
        const minWidth = this.panelMinWidth();

        // Always a length: dropping the token would fall back to the static 200px floor. It collapses
        // wherever `kbqResolvePanelWidth` applies no minimum, or the panel would overflow its pane.
        if (isExplicitPanelWidth(this.panelWidth()) || !Number.isFinite(minWidth)) return '0px';

        return `${minWidth}px`;
    });

    /** List of the items inside of a dropdown. */
    readonly items: Signal<readonly KbqDropdownItem[]> = computed(() => {
        const projected = this.queriedItems();
        const children = this.childViewItems();

        if (!children.length) return projected.length ? projected : (this.adoptedItems() ?? projected);

        const rendered = this.renderedContent();

        if (!rendered) return [...projected, ...children];

        // A nested panel renders in its own portal. Retain its projected entries at their
        // query positions while merging the visible items in composed DOM order.
        const positions = new Map(rendered.items.map((item, index) => [item, index]));
        const items: KbqDropdownItem[] = [];
        let next = 0;

        for (const item of projected) {
            const position = positions.get(item);

            if (position === undefined) {
                items.push(item);
            } else {
                while (next <= position) items.push(rendered.items[next++]!);
            }
        }

        for (; next < rendered.items.length; next++) items.push(rendered.items[next]!);

        return items.length ? items : (this.adoptedItems() ?? items);
    });

    /**
     * Whether the `closed` being emitted closes the panels this one is nested in too, see `closeChain`.
     *
     * @docs-private
     */
    closingChain = false;

    constructor() {
        // The search field can show up long after content init — rendered by `kbqDropdownContent` when
        // the panel first opens, or revealed by a structural directive — so the key manager follows the
        // mode instead of being decided once.
        effect(() => {
            const inSearchMode = this.inSearchMode();

            if (!this.keyManager || this.keyManagerInstalledForSearch() === inSearchMode) return;

            this.initKeyManager();

            // A flip while the panel is open leaves focus wherever the previous mode put it: on an item
            // the new manager will not track, or on an input that is being destroyed. Hand it over the
            // same way opening does, deferred so the write lands outside this change detection pass.
            if (this.opened && this.managesFocus) {
                this.applyInitialFocusAfterRender(this.focusOrigin);
            }
        });

        effect(() => this.syncDirectDescendants(this.items()));

        // Angular can move tracked views without recreating their items. The query already reports
        // those moves in projected content; only a child component's view needs DOM observation.
        const observers = new Map<HTMLElement | ShadowRoot, MutationObserver>();
        const onMutation = (records: MutationRecord[]) => {
            if (records.some((record) => this.affectsItemOrder(record))) {
                this.orderVersion.update((version) => version + 1);
            }
        };

        afterRenderEffect(() => {
            const roots = this.renderedContent()?.roots;

            for (const [root, observer] of observers) {
                if (roots?.has(root)) continue;

                observer.disconnect();
                observers.delete(root);
            }

            if (!roots) return;

            for (const root of roots) {
                if (observers.has(root)) continue;
                const observer = this.observerFactory.create(onMutation);

                if (observer) {
                    observer.observe(root, {
                        childList: true,
                        subtree: true,
                        attributes: true,
                        attributeFilter: ['slot', 'name']
                    });
                    observers.set(root, observer);
                }
            }
        });
        this.destroyRef.onDestroy(() => observers.forEach((observer) => observer.disconnect()));

        // A partial `KBQ_DROPDOWN_DEFAULT_OPTIONS` can leave these undefined, so the default is not validated.
        const defaultPosX = untracked(this.xPosition);
        const defaultPosY = untracked(this.yPosition);

        // Validates the position (`model()` has no `transform`) and drops the trigger's resolved override.
        effect(() => {
            const posX = this.xPosition();
            const posY = this.yPosition();

            if (posX !== defaultPosX && posX !== 'before' && posX !== 'after' && posX !== 'center') {
                throwKbqDropdownInvalidPositionX();
            }

            if (posY !== defaultPosY && posY !== 'above' && posY !== 'below') {
                throwKbqDropdownInvalidPositionY();
            }

            untracked(() => this.positionOverride.set(null));
        });

        // `class` also lands on the host as an attribute. Strip only the transferred names, so classes
        // other directives put on `<kbq-dropdown>` survive.
        let previousPanelClass = '';

        effect(() => {
            const classes = this.panelClass();

            for (const className of `${previousPanelClass} ${classes}`.split(' ')) {
                if (className) {
                    this.renderer.removeClass(this.elementRef.nativeElement, className);
                }
            }

            previousPanelClass = classes;
        });
    }

    ngAfterContentInit() {
        // Not waiting for the effect: `initKeyManager` and `focusFirstItem` need the descendants now.
        this.syncDirectDescendants(untracked(this.items));

        this.initKeyManager();

        // If a user manually (programmatically) focuses a menu item, we need to reflect that focus
        // change back to the key manager. Note that we don't need to unsubscribe here because focused
        // is internal and we know that it gets completed on destroy.
        this.directDescendantItems.changes
            .pipe(
                startWith(this.directDescendantItems),
                switchMap((items) => merge(...items.map((item: KbqDropdownItem) => item.focused)))
            )
            .subscribe((focusedItem) => this.keyManager?.updateActiveItem(focusedItem as KbqDropdownItem));

        // Driven by the item list rather than by the query, because consumers commonly debounce their
        // own filtering. `delay(0)` keeps the write out of the pass that reported the new items.
        this.directDescendantItems.changes
            .pipe(
                filter(() => !!this.search()),
                delay(0),
                filter(() => this.keyManager?.isActiveItemStale() ?? true),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => {
                // An item the highlight sat on is gone. With a query in the field the top result takes
                // over, so that ENTER picks it; with the field cleared nothing is highlighted — but the
                // stale instance still has to be dropped, or ENTER would replay a click on a detached
                // element and the arrows would resume from its index.
                if (this.search()?.value()) {
                    this.keyManager?.setFirstItemActive();
                } else {
                    this.resetActiveItem();
                }
            });

        // Internal and completes with the items on destroy, so no explicit unsubscribe is needed.
        this.hovered().subscribe((item) => {
            this.currentHovered = item;

            // Hovering doesn't focus the item in search mode, so arrowing on has to resume from it.
            // Disabled items are skipped, the same way the key manager skips them for the arrows.
            if (this.inSearchMode() && !item.disabled()) {
                this.keyManager?.setActiveItem(item);
            }
        });
    }

    ngOnDestroy() {
        this.projectionViews?.forEach((view) => view.destroy());
        this.directDescendantItems.destroy();
        this.tabSubscription.unsubscribe();
        this.deactivateSafeArea();
        this.openedChild = null;
        this.panelReached.complete();
        this.switchTarget.complete();
    }

    /** Stream that emits whenever the hovered dropdown item changes. */
    hovered(): Observable<KbqDropdownItem> {
        const itemChanges = this.directDescendantItems.changes as Observable<QueryList<KbqDropdownItem>>;

        return itemChanges.pipe(
            startWith(this.directDescendantItems),
            switchMap((items) => merge(...items.map((item: KbqDropdownItem) => item.hovered)))
        ) as Observable<KbqDropdownItem>;
    }

    /**
     * Tracks the pointer against the triangle spanned by `origin` and the protected submenu, closing
     * `owner`'s submenu via `onExit` if the pointer leaves the triangle without first reaching the
     * panel. Meanwhile, if a different nested trigger is hovered, `switchTarget()` emits it —
     * immediately if it's outside the triangle, otherwise after a grace period (see
     * `NESTED_HOVER_SWITCH_DELAY`). Replaces any safe area already being tracked.
     *
     * @docs-private
     */
    activateSafeArea(owner: KbqDropdownItem, origin: KbqPoint, getPanelRect: () => DOMRect, onExit: () => void): void {
        this.deactivateSafeArea();
        this.safeAreaOwner = owner;
        this.safeAreaActive.set(true);

        this.safeAreaCleanup = this.ngZone.runOutsideAngular(() => {
            const listener = (event: MouseEvent) => {
                const point: KbqPoint = { x: event.clientX, y: event.clientY };
                const panelRect = getPanelRect();

                if (isPointInRect(point, panelRect)) {
                    this.panelReached.next();
                    this.deactivateSafeArea();

                    return;
                }

                if (!isPointInTriangle(point, getSafeTriangleVertices(origin, panelRect))) {
                    const switchTo =
                        this.currentHovered?.isNested &&
                        this.currentHovered !== owner &&
                        !this.currentHovered.disabled()
                            ? this.currentHovered
                            : null;

                    this.deactivateSafeArea();

                    this.ngZone.run(() => {
                        onExit();

                        if (switchTo) {
                            this.switchTarget.next(switchTo);
                        }
                    });
                }
            };

            this.document.addEventListener('mousemove', listener, passiveEventListenerOptions);

            return () => this.document.removeEventListener('mousemove', listener, passiveEventListenerOptions);
        });

        this.switchTargetSubscription = this.hovered()
            .pipe(
                filter((active) => active.isNested && active !== owner && !active.disabled()),
                switchMap((active) =>
                    timer(NESTED_HOVER_SWITCH_DELAY).pipe(
                        map(() => active),
                        takeUntil(this.panelReached)
                    )
                )
            )
            .subscribe((active) => {
                this.deactivateSafeArea();
                onExit();
                this.switchTarget.next(active);
            });
    }

    /**
     * Stops tracking the current safe area, if any.
     *
     * @docs-private
     */
    deactivateSafeArea(): void {
        this.safeAreaCleanup?.();
        this.safeAreaCleanup = null;
        this.safeAreaOwner = null;
        this.switchTargetSubscription.unsubscribe();
        this.switchTargetSubscription = Subscription.EMPTY;

        if (untracked(this.safeAreaActive)) {
            // The mousemove listener that can reach this runs outside the Angular zone, so re-enter it
            // to make sure the class update is picked up by change detection.
            this.ngZone.run(() => this.safeAreaActive.set(false));
        }
    }

    /**
     * Whether a safe area is currently being tracked.
     *
     * @docs-private
     */
    isSafeAreaActive(): boolean {
        return this.safeAreaCleanup !== null;
    }

    /**
     * Whether `item` is the nested trigger currently protected by an active safe area.
     *
     * @docs-private
     */
    isSafeAreaOwner(item: KbqDropdownItem): boolean {
        return this.safeAreaOwner === item;
    }

    /**
     * Stream that emits the sibling trigger that should open once a forced safe-area switch has
     * closed the trigger it was protecting.
     *
     * @docs-private
     */
    onSwitchTarget(): Observable<KbqDropdownItem> {
        return this.switchTarget.asObservable();
    }

    /** Handle a keyboard event from the dropdown, delegating to the appropriate action. */
    handleKeydown(event: KeyboardEvent) {
        const keyCode = event.keyCode;

        switch (keyCode) {
            case ESCAPE:
                // Spent by a pop-up inside the panel, such as the tooltip of a truncated item, which closes alone.
                if (!event.defaultPrevented) {
                    this.closed.emit('keydown');
                }

                break;
            case LEFT_ARROW:
                if (this.parent && this.direction === 'ltr') {
                    this.closed.emit('keydown');
                }

                break;
            case RIGHT_ARROW:
                if (this.parent && this.direction === 'rtl') {
                    this.closed.emit('keydown');
                }

                break;
            case ENTER: {
                // The highlighted item never sees the key event itself, so replay it as a click and let
                // consumer handlers and nested triggers behave exactly as they do for the mouse.
                const activeElement = this.keyManager?.activeItem?.getHostElement();

                // The consumer can detach the active view before Angular refreshes the item list.
                if (this.inSearchMode() && activeElement) {
                    event.preventDefault();
                    // The click can close the dropdown synchronously, unregistering the overlay from the
                    // CDK keyboard dispatcher before this keydown reaches `body` — where it would be
                    // handed to whichever overlay was opened earlier.
                    event.stopPropagation();
                    if (activeElement.isConnected) activeElement.click();
                }

                return;
            }
            default:
                // Home/End too: with a stale `mouse` origin the item they move to is not scrolled into view.
                if (isVerticalMovement(event)) {
                    this.setFocusOrigin('keyboard');
                    this.keyManager?.onKeydown(event);

                    // Only the arrows reveal: other keys would scroll the list back on each keystroke.
                    if (keyCode === UP_ARROW || keyCode === DOWN_ARROW) {
                        this.revealActiveItem();
                    }
                } else {
                    this.keyManager?.onKeydown(event);
                }

                return;
        }

        // Don't allow the event to propagate if we've already handled it, or it may
        // end up reaching other overlays that were opened earlier.
        event.stopPropagation();
    }

    /**
     * Applies the panel's initial focus, see `applyInitialFocus`.
     *
     * @param origin Action from which the focus originated. Used to set the correct styling.
     */
    focusFirstItem(origin: FocusOrigin = 'program'): void {
        this.managesFocus = true;
        // Consumers can request focus from an effect. Keep the current items and search state out of its dependencies.
        untracked(() => {
            // When the content is rendered lazily, it takes a bit before the items are inside the DOM.
            if (this.lazyContent()) {
                this.applyInitialFocusAfterRender(origin);
            } else {
                this.applyInitialFocus(origin);
            }
        });
    }

    private applyInitialFocusAfterRender(origin: FocusOrigin): void {
        this.initialFocusRef?.destroy();
        this.initialFocusRef = afterNextRender(() => this.applyInitialFocus(origin), { injector: this.injector });
    }

    /**
     * Applies focus when the dropdown is opened.
     *
     * A projected search field takes the caret for every origin and keeps it: the first arrow key press
     * only highlights an item. Without one, opening by mouse or touch focuses the panel rather than an
     * item, so that nothing is highlighted while keyboard events still reach the panel; any other origin
     * highlights the first item. A submenu of a search panel focuses nothing at all, so that hovering it
     * does not pull the caret out of the query.
     */
    private applyInitialFocus(origin: FocusOrigin): void {
        // The origin should be set even when no item gets activated,
        // since `close` relies on it to emit the correct close reason.
        this.setFocusOrigin(origin);

        // Eager projected nodes can be disconnected until the portal attaches. Resolve their order
        // now so keyboard opening can focus the first rendered item in the same turn.
        if (this.childViewItems().length) {
            this.orderVersion.update((version) => version + 1);
            this.syncDirectDescendants(this.items());
        }

        this.syncAttachedFields();
        if (this.keyManager && this.keyManagerInstalledForSearch() !== this.inSearchMode()) this.initKeyManager();
        const search = this.search();

        if (search) {
            search.focus();
        } else if (this.parent?.inSearchMode?.()) {
            return;
        } else if (origin === 'mouse' || origin === 'touch') {
            this.focusPanel();
        } else {
            this.keyManager?.setFirstItemActive();
        }
    }

    /**
     * Moves focus back into the projected search field, reporting whether there was one. A nested panel
     * restores focus through this instead of onto its trigger item, which would strand the caret outside
     * the query.
     *
     * @docs-private
     */
    restoreFocus(): boolean {
        this.syncAttachedFields();
        const search = this.search();

        search?.focus();

        return !!search;
    }

    /** Moves DOM focus onto the dropdown panel so that keydown events keep being handled. */
    private focusPanel(): void {
        if (this.directDescendantItems.length) {
            this.panelElement()?.nativeElement.focus({ preventScroll: true });
        }
    }

    /**
     * Resets the active item in the dropdown. This is used when the dropdown is opened, allowing
     * the user to start from the first option when pressing the down arrow.
     */
    resetActiveItem() {
        if (!this.keyManager) return;

        this.keyManager.activeItem?.resetStyles();
        this.keyManager.setActiveItem(-1);
    }

    /**
     * Lends this panel the parent's items, for a submenu whose own items were initialised as children of
     * the root panel. Ignored once the panel has items of its own.
     *
     * @docs-private
     */
    adoptItems(items: readonly KbqDropdownItem[]): void {
        this.adoptedItems.set(items);
    }

    /**
     * Adds classes to the dropdown panel based on its position. Can be used by
     * consumers to add specific styling based on the position.
     *
     * @param posX Position of the dropdown along the x axis.
     * @param posY Position of the dropdown along the y axis.
     *
     * @docs-private
     */
    setPositionClasses(
        posX: KbqDropdownPositionX = untracked(this.xPosition),
        posY: KbqDropdownPositionY = untracked(this.yPosition)
    ) {
        this.positionOverride.set({ posX, posY });
    }

    /**
     * Called by the trigger when it attaches the panel and when it detaches it.
     *
     * @docs-private
     */
    setOpened(opened: boolean): void {
        this.opened = opened;
        this.openedRender?.destroy();

        this.updateFieldTracking();

        if (!opened) {
            this.managesFocus = false;
            this.initialFocusRef?.destroy();
            this.hasAttachedField.set(false);
            this.search.set(undefined);

            return;
        }

        this.syncAttachedFields();
        this.openedRender = afterNextRender(
            () => {
                // Focus moves to the first item before the panel has rendered, which can throw the browser off
                // when it determines the scroll position.
                if (!this.keyManager || this.keyManager.activeItemIndex <= 0) {
                    this.scrollbarViewport()?.scrollToTop();
                }

                this.scrollbarViewport()?.flashScrollIndicators();
            },
            { injector: this.injector }
        );
    }

    /**
     * Records the submenu a nested trigger of this panel has open, or `null` once it closes, so that the Safe Area
     * Trigger of the top-level panel counts the submenus as part of its Protected Pop-up.
     *
     * @docs-private
     */
    setOpenedChild(child: { overlayElement: HTMLElement; dropdown: KbqDropdownPanel } | null): void {
        this.openedChild = child;
    }

    /**
     * Whether `target` is inside the submenu open from this panel, or inside one open from that submenu.
     *
     * @docs-private
     */
    containsOpenedChildTarget(target: Node): boolean {
        const child = this.openedChild;

        if (!child) return false;

        return (
            child.overlayElement.contains(target) ||
            (child.dropdown instanceof KbqDropdown && child.dropdown.containsOpenedChildTarget(target))
        );
    }

    close() {
        this.closeChain(this.focusOrigin === 'keyboard' ? 'keydown' : 'click');
    }

    /**
     * Emits `closed` for an activated item, which closes every panel up to the root. Its reason follows the focus
     * origin, so after keyboard navigation it is the `'keydown'` that Escape reports for closing one panel alone.
     *
     * @docs-private
     */
    closeChain(reason: DropdownCloseReason): void {
        this.closingChain = true;
        this.closed.emit(reason);
        this.closingChain = false;
    }

    /**
     * With a search field the caret has to stay in the input, so the active item is only highlighted and
     * typeahead is left off — it would race the query the user is typing.
     */
    private initKeyManager(): void {
        // The forked `ListKeyManager` subscribes to the item list in its constructor and has no teardown,
        // so a manager is built once per mode and kept — rebuilding on every switch would strand the
        // previous one, twice per open/close cycle with lazy content. The outgoing manager's highlight
        // has to go with it: the incoming one will never call `setInactiveStyles` on an item it does not
        // know about.
        if (this.keyManager) {
            this.resetActiveItem();
        }

        if (this.inSearchMode()) {
            this.activeDescendantKeyManager ??= this.configureKeyManager(
                new ActiveDescendantKeyManager<KbqDropdownItem>(this.directDescendantItems)
            );
            this.keyManager = this.activeDescendantKeyManager;
        } else {
            // Home/End only without a search field, where they belong to the caret.
            this.focusKeyManager ??= this.configureKeyManager(
                new FocusKeyManager<KbqDropdownItem>(this.directDescendantItems).withTypeAhead().withHomeAndEnd()
            );
            this.keyManager = this.focusKeyManager;
        }

        this.tabSubscription.unsubscribe();
        this.tabSubscription = this.keyManager.tabOut.subscribe(() => this.closed.emit('tab'));
    }

    /** Which mode the installed key manager serves; the wanted one is `inSearchMode()`. */
    private keyManagerInstalledForSearch(): boolean {
        return this.keyManager === this.activeDescendantKeyManager;
    }

    private configureKeyManager<T extends ListKeyManager<KbqDropdownItem>>(keyManager: T): T {
        return untracked(this.navigationWithWrap) ? (keyManager.withWrap() as T) : keyManager;
    }

    private setFocusOrigin(origin: FocusOrigin): void {
        this.focusOrigin = origin;

        if (this.keyManager instanceof FocusKeyManager) {
            this.keyManager.setFocusOrigin(origin);
        }
    }

    /**
     * Reveals the highlighted item, which the browser only does on its own for real focus. Mirrors the
     * reveal `kbqFocusAndReveal` performs for focused elements.
     */
    private revealActiveItem(): void {
        if (!this.inSearchMode()) return;

        this.keyManager?.activeItem?.getHostElement().scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }

    /** Registers an item with the panel that owns it across component views. @docs-private */
    registerItem(item: KbqDropdownItem): () => void {
        const host = item.getHostElement();

        this.registeredItems.set(host, item);
        this.membershipVersion.update((version) => version + 1);

        return () => {
            this.registeredItems.delete(host);
            this.membershipVersion.update((version) => version + 1);
        };
    }

    /** Registers a field that keeps keyboard focus during navigation. @docs-private */
    registerSearch(search: KbqDropdownSearch, field: KbqFormField): () => void {
        this.searches.set(field, search);

        return () => this.searches.delete(field);
    }

    /** Applies overlay styling and tracks plain form fields for panel sizing as well. @docs-private */
    registerFormField(field: KbqFormField): () => void {
        field.inOverlay.set(true);
        this.formFields.add(field);

        this.updateFieldTracking();

        return () => {
            this.formFields.delete(field);
            this.updateFieldTracking();
            if (this.opened) this.syncAttachedFields();
        };
    }

    private updateFieldTracking(): void {
        if (this.opened && this.formFields.size) {
            // A detached embedded view keeps its directives alive, including its registered fields.
            this.fieldRender ??= afterEveryRender(() => this.syncAttachedFields(), { injector: this.injector });
        } else {
            this.fieldRender?.destroy();
            this.fieldRender = undefined;
        }
    }

    private syncAttachedFields(): void {
        let hasField = false;
        let search: KbqDropdownSearch | undefined;

        for (const field of this.formFields) {
            if (field.elementRef.nativeElement.isConnected) {
                hasField = true;
                search = this.searches.get(field);
                if (search) break;
            }
        }

        this.hasAttachedField.set(hasField);
        this.search.set(search);
    }

    private affectsItemOrder(record: MutationRecord): boolean {
        if (record.type === 'attributes')
            return record.attributeName === 'slot' || record.target instanceof HTMLSlotElement;

        const containsItemOrSlot = (node: Node): boolean =>
            node instanceof Element &&
            (this.registeredItems.has(node) ||
                !!node.shadowRoot ||
                node instanceof HTMLSlotElement ||
                Array.from(node.children).some(containsItemOrSlot));

        return (
            Array.from(record.addedNodes).some(containsItemOrSlot) ||
            Array.from(record.removedNodes).some(containsItemOrSlot)
        );
    }

    /** Nested and borrowed items belong to their own panel's key manager and hover streams. */
    private syncDirectDescendants(items: readonly KbqDropdownItem[]): void {
        const owned = this.renderedContent()?.items ?? items.filter((item) => item.parentDropdownPanel === this);
        const current = this.directDescendantItems.toArray();

        // Re-notifying an unchanged list would restart every stream keyed on `changes`.
        if (owned.length === current.length && owned.every((item, index) => item === current[index])) return;

        this.directDescendantItems.reset(owned);
        this.directDescendantItems.notifyOnChanges();
    }
}
