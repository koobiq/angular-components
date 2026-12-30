import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import { DOWN_ARROW, ENTER, RIGHT_ARROW, SPACE } from '@angular/cdk/keycodes';
import { ContentObserver } from '@angular/cdk/observers';
import { _getFocusedElementPierceShadowDom, Platform } from '@angular/cdk/platform';
import {
    type AfterContentInit,
    afterNextRender,
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    computed,
    contentChild,
    contentChildren,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    inject,
    InjectionToken,
    Injector,
    input,
    type OnChanges,
    type OnDestroy,
    Renderer2,
    type Signal,
    signal,
    type SimpleChanges,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { KbqButton, KbqButtonCssStyler } from '@koobiq/components/button';
import {
    type IFocusableOption,
    KBQ_WINDOW,
    kbqAnimationsDisabled,
    kbqInjectNativeElement,
    type KbqOverflowFitItem,
    PopUpPlacements,
    PopUpTriggers
} from '@koobiq/components/core';
import { KbqDropdownTrigger } from '@koobiq/components/dropdown';
import { KbqFormField } from '@koobiq/components/form-field';
import { KbqIcon } from '@koobiq/components/icon';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { getOuterWidth } from './outer-width';

/** Orientation of the navbar an element belongs to. */
export type KbqNavbarOrientation = 'horizontal' | 'vertical';

/**
 * A custom interactive component projected into a navbar item in place of a button or a form field.
 *
 * Provide the component's own class as `KBQ_NAVBAR_ITEM_TRIGGER`, and the item hands keyboard focus and
 * activation to it: it gets no synthetic click, stays the single tab stop of the navbar, and keeps working
 * with arrow-key navigation. The component owns its overlay — a dropdown, a popover, or anything else — and
 * must not be reachable by Tab on its own (`tabindex` stays with the navbar, which moves focus between items
 * with the arrow keys).
 *
 * The item paints its hover, pressed, selected and keyboard-focus states around the component, so the
 * component styles only its content and must not add a focus outline of its own.
 */
export interface KbqNavbarItemTrigger {
    /** Whether the component currently holds focus. */
    readonly hasFocus: boolean;

    /** Moves focus into the component. */
    focus(): void;

    /**
     * Moves focus into the component as if it was reached with the keyboard — the focused element shows its
     * keyboard focus state.
     */
    focusViaKeyboard?(): void;
}

/**
 * Interactive content a navbar item recognizes as owning the interaction: a projected button or form field,
 * or a custom component provided as `KBQ_NAVBAR_ITEM_TRIGGER`.
 */
export type KbqNavbarNestedElement = KbqButton | KbqFormField | KbqNavbarItemTrigger;

/** Makes a custom component projected into a navbar item the owner of the item's interaction. */
export const KBQ_NAVBAR_ITEM_TRIGGER = new InjectionToken<KbqNavbarItemTrigger>('kbq-navbar-item-trigger');

/**
 * Elements that already turn Enter/Space into a `click` on their own. Items authored on top of them must not
 * get a synthetic activation on the same key, or the handler runs twice.
 */
const NATIVELY_ACTIONABLE_TAGS = new Set(['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA']);

/** Switches an item to its collapsed, icon-only presentation. */
const COLLAPSED_ITEM_CLASS = 'kbq-navbar-item_collapsed';

/** Paints the keyboard focus ring of an item whose custom trigger holds the focus. */
const CUSTOM_TRIGGER_KEYBOARD_FOCUS_CLASS = 'kbq-navbar-item_keyboard-focused';

/** @docs-private */
export interface KbqNavbarFocusableItemEvent {
    item: KbqNavbarFocusableItem;
}

@Directive({
    selector: 'kbq-navbar-logo, [kbq-navbar-logo]',
    host: {
        class: 'kbq-navbar-logo'
    }
})
export class KbqNavbarLogo {}

@Directive({
    selector: 'kbq-navbar-item[bento], [kbq-navbar-item][bento]',
    host: {
        class: 'kbq-navbar-bento'
    }
})
export class KbqNavbarBento {}

/** Marks content to be projected after the title of a navbar item. */
@Directive({
    selector: '[kbqNavbarItemSuffix]',
    host: {
        class: 'kbq-navbar-item-suffix'
    }
})
export class KbqNavbarItemSuffix {}

/**
 * Marks arbitrary content of a navbar item that takes the spot of the item icon.
 *
 * The navbar reserves a 40×40px square for the content and leaves the positioning inside the square to the
 * content itself: it can fill the whole square or render smaller with its own paddings. The square size is
 * controlled by the `--kbq-navbar-item-size-custom-content-width` and `--kbq-navbar-item-size-custom-content-height`
 * tokens.
 */
@Directive({
    selector: '[kbqNavbarItemContent]',
    host: {
        class: 'kbq-navbar-item-content'
    }
})
export class KbqNavbarItemContent {}

@Directive({
    selector: 'kbq-navbar-title, [kbq-navbar-title]',
    host: {
        class: 'kbq-navbar-title'
    }
})
export class KbqNavbarTitle {
    /** @docs-private */
    protected readonly isBrowser = inject(Platform).isBrowser;

    /** @docs-private */
    protected readonly nativeElement = kbqInjectNativeElement();
    private readonly window = inject(KBQ_WINDOW);

    /** Text content of the title element. */
    get text(): string {
        return this.nativeElement.textContent || '';
    }

    /** Whether the text is clipped horizontally (e.g. by `text-overflow: ellipsis`). */
    get isOverflown(): boolean {
        if (!this.isBrowser) return false;

        return this.nativeElement.scrollWidth > this.nativeElement.clientWidth;
    }

    /**
     * Whether the text is clipped vertically (e.g. by `-webkit-line-clamp`).
     *
     * Kept separate from `isOverflown` on purpose: wrapped text never exceeds its width, so only this
     * check catches a clamped title. `isOverflown` is also read by `KbqNavbarItem`, whose titles are
     * always `nowrap` — folding the two together would let sub-pixel line-height rounding enable
     * tooltips on every navbar item.
     */
    get isClamped(): boolean {
        if (!this.isBrowser) return false;

        return this.nativeElement.scrollHeight > this.nativeElement.clientHeight;
    }

    /** Outer width of the title: its border box plus horizontal margins. */
    getOuterElementWidth(): number {
        return this.isBrowser ? getOuterWidth(this.nativeElement, this.window) : 0;
    }
}

@Directive({
    selector: 'kbq-navbar-divider',
    host: {
        class: 'kbq-navbar-divider',
        role: 'separator',
        '[attr.aria-orientation]': 'ariaOrientation'
    }
})
export class KbqNavbarDivider {
    // Optional: the divider only picks up a rectangle element when both directives are imported, which is
    // what `KbqNavbarModule` does but a hand-rolled standalone import need not.
    private readonly rectangleElement = inject(KbqNavbarRectangleElement, { optional: true });

    /**
     * The separator runs across the navbar, so it is oriented the other way round: a horizontal navbar gets a
     * vertical rule and vice versa.
     */
    protected get ariaOrientation(): 'horizontal' | 'vertical' {
        return this.rectangleElement?.isHorizontal() ? 'vertical' : 'horizontal';
    }
}

@Directive({
    selector: 'kbq-navbar-item, [kbq-navbar-item], kbq-navbar-brand, [kbq-navbar-brand], kbq-navbar-toggle',
    host: {
        '[attr.tabindex]': 'tabIndex',
        // `aria-disabled` and not the `disabled` content attribute: these are custom elements, not form
        // controls, so the browser and assistive technology both ignore `disabled` on them.
        '[attr.aria-disabled]': 'explicitlyDisabled || null',

        class: 'kbq-navbar-focusable-item',
        '[class.kbq-navbar-item_has-nested]': '!!nestedElement',
        '[class.kbq-navbar-item_has-custom-trigger]': '!!customTrigger()',
        '[class.kbq-disabled]': 'explicitlyDisabled',

        '(focus)': 'onFocusHandler()',
        '(blur)': 'blur()',
        // The custom trigger takes the DOM focus from the item, so the item tracks when the focus leaves it.
        '(focusout)': 'onFocusOut($event)'
    }
})
export class KbqNavbarFocusableItem implements OnChanges, AfterContentInit, AfterViewInit, OnDestroy, IFocusableOption {
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private changeDetector = inject(ChangeDetectorRef);
    private focusMonitor = inject(FocusMonitor);
    private readonly injector = inject(Injector);
    private readonly destroyRef = inject(DestroyRef);

    // Co-located on the same element; a toggle carries no rectangle element.
    private readonly rectangleElement = inject(KbqNavbarRectangleElement, { optional: true });

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly title = contentChild(KbqNavbarTitle);

    /** @docs-private */
    readonly button = contentChild(KbqButton);

    /** @docs-private */
    readonly formField = contentChild(KbqFormField);

    /** Custom interactive component projected into the item, if any. @docs-private */
    readonly customTrigger = contentChild(KBQ_NAVBAR_ITEM_TRIGGER, { descendants: true });

    private _tooltip?: KbqTooltipTrigger;
    private readonly hasFocusState = signal(false);
    private readonly disabledState = signal(false);

    /** @docs-private */
    readonly onFocus = new Subject<KbqNavbarFocusableItemEvent>();

    /** @docs-private */
    readonly onBlur = new Subject<KbqNavbarFocusableItemEvent>();

    /**
     * Keeps an element with nothing to interact with out of the roving focus order, without announcing or
     * styling it as disabled.
     *
     * @docs-private
     */
    readonly decorative = signal(false);

    /** Interactive element projected into the item, if any. */
    get nestedElement(): KbqNavbarNestedElement | undefined {
        return this.button() || this.formField() || this.customTrigger() || undefined;
    }

    /** Tooltip of a `kbq-navbar-item`; a brand and a toggle have none. @docs-private */
    get tooltip(): KbqTooltipTrigger | undefined {
        return this._tooltip;
    }

    /** @docs-private */
    get hasFocus(): boolean {
        return !!this.nestedElement?.hasFocus || this.hasFocusState();
    }

    set hasFocus(value: boolean) {
        this.hasFocusState.set(value);
    }

    /**
     * Whether the item is disabled. Also `true` for a decorative element and for one hidden under the «More» panel
     * of a horizontal navbar, which the key manager skips as well.
     */
    // An accessor, not a signal: `FocusKeyManager` reads it as a boolean through its default skip predicate, where a
    // signal would always read truthy — the manager would skip every item and arrow navigation would stop working.
    get disabled(): boolean {
        return this.disabledState() || this.decorative() || !!this.rectangleElement?.hidden();
    }

    set disabled(value: boolean) {
        this.disabledState.set(value);
    }

    /**
     * Whether the item was disabled through `disabled`, as opposed to being decorative.
     *
     * @docs-private
     */
    get explicitlyDisabled(): boolean {
        return this.disabledState();
    }

    /**
     * Items are never in the tab order themselves: the navbar host owns the single tab stop and moves focus
     * between items with the arrow keys (roving tabindex).
     */
    get tabIndex(): number {
        return -1;
    }

    constructor() {
        this.destroyRef.onDestroy(() => {
            this.onFocus.complete();
            this.onBlur.complete();
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        if (changes['disabledInput']) {
            const disabled = this.disabledInput();

            if (disabled !== undefined) this.disabled = disabled;
        }
    }

    /** @docs-private */
    ngAfterViewInit(): void {
        void this.focusMonitor.monitor(this.elementRef);
    }

    /** @docs-private */
    ngAfterContentInit(): void {
        const button = this.button();

        if (button) {
            button.tabIndex = -1;
        }
    }

    /** @docs-private */
    ngOnDestroy() {
        this.focusMonitor.stopMonitoring(this.elementRef);
    }

    /** @docs-private */
    setTooltip(value: KbqTooltipTrigger) {
        this._tooltip = value;
    }

    /** @docs-private */
    onFocusHandler() {
        if (this.disabled || this.hasFocus) {
            return;
        }

        this.onFocus.next({ item: this });

        this.hasFocus = true;

        this.elementRef.nativeElement.focus();
    }

    /**
     * Clears the keyboard focus ring once the focus leaves the item. The custom trigger takes the DOM focus
     * from the item, so the CDK classes that drive the ring end up on the trigger and never come back.
     *
     * @docs-private
     */
    protected onFocusOut(event: FocusEvent): void {
        const next = event.relatedTarget as Node | null;

        if (next && this.elementRef.nativeElement.contains(next)) return;

        this.elementRef.nativeElement.classList.remove(CUSTOM_TRIGGER_KEYBOARD_FOCUS_CLASS);
    }

    /** @docs-private */
    focus(origin?: FocusOrigin): void {
        if (this.disabled || this.hasFocus) {
            return;
        }

        // A pointer focuses what it lands on by itself; moving the focus for it would surface a focus ring and a
        // tooltip. Focus set by code still has to reach the item, or the host keeps it while this item is active.
        const movesFocus = origin !== 'mouse' && origin !== 'touch';

        if (movesFocus) {
            this.focusMonitor.focusVia(this.elementRef, origin ?? 'program');
        }

        if (this.nestedElement) {
            const nestedElement = this.nestedElement;

            // KbqButton tracks focus via FocusMonitor; KbqFormField just delegates to control.focus.
            if (origin === 'keyboard' && 'focusViaKeyboard' in nestedElement && nestedElement.focusViaKeyboard) {
                // Only a custom trigger leaves the ring to the item: a button and a form field paint their own.
                this.elementRef.nativeElement.classList.toggle(
                    CUSTOM_TRIGGER_KEYBOARD_FOCUS_CLASS,
                    !!this.customTrigger()
                );

                nestedElement.focusViaKeyboard();
            } else if (movesFocus) {
                nestedElement.focus();
            }

            this.changeDetector.markForCheck();

            return;
        }

        if (movesFocus) {
            if (origin === 'keyboard') this.tooltip?.show();

            this.onFocusHandler();
        }
    }

    /** @docs-private */
    blur(): void {
        // Deferred until the focus has settled: an item hands its focus to its nested button or form field, which
        // registers its focus only after this blur, and the item gets no focus event of its own afterwards. A blur
        // reported before that would read as no item being focused and clear the navbar's active item. An item
        // blurred by its own destruction has nothing to update.
        if (this.destroyRef.destroyed) return;

        afterNextRender(
            () => {
                // Focus can be back by the time this runs (a blur and a focus in the same task): then nothing was lost.
                if (_getFocusedElementPierceShadowDom() === this.elementRef.nativeElement) return;

                this.hasFocusState.set(false);

                this.tooltip?.hide();

                if (this.nestedElement?.hasFocus) {
                    return;
                }

                this.onBlur.next({ item: this });
            },
            { injector: this.injector }
        );
    }

    /** @docs-private */
    getLabel(): string {
        return this.title()?.text || '';
    }
}

@Directive({
    selector: 'kbq-navbar-item, [kbq-navbar-item], kbq-navbar-divider, kbq-navbar-brand, [kbq-navbar-brand]',
    host: {
        '[class.kbq-vertical]': 'isVertical()',
        '[class.kbq-horizontal]': 'isHorizontal()',

        '[class.kbq-expanded]': 'isVertical() && !collapsed',
        '[class.kbq-collapsed]': 'isVertical() && collapsed',

        '[attr.aria-hidden]': 'hidden() || null'
    }
})
export class KbqNavbarRectangleElement implements KbqOverflowFitItem {
    /** @docs-private */
    protected readonly isBrowser = inject(Platform).isBrowser;

    /** Element the rectangle renders in, the handle the ambient navbar hides it by. @docs-private */
    readonly element = kbqInjectNativeElement();
    private readonly window = inject(KBQ_WINDOW);
    private readonly destroyRef = inject(DestroyRef);
    private readonly renderer = inject(Renderer2);

    /**
     * Element with this attribute is never hidden under the «More» panel of a horizontal navbar, whatever the
     * overflow. Defaults to `false`.
     */
    readonly alwaysVisible = input<boolean, boolean | string | null | undefined>(false, {
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly button = contentChild(KbqButtonCssStyler);

    private readonly _orientation = signal<KbqNavbarOrientation>('vertical');
    private readonly hiddenState = signal(false);

    // Deliberately left `undefined`: it is not equal to either boolean, so the guard below always lets the
    // first assignment through. Initializing it to `false` would swallow the initial `collapsed = false` of a
    // navbar that starts expanded, and with it the `updateDropdown()` that rides on that emission.
    private readonly _collapsed = signal<boolean | undefined>(undefined);

    /** Emits whenever the orientation or the collapsed state of the element changes. @docs-private */
    readonly state = new Subject<void>();

    /** Whether the element is hidden under the «More» panel of a horizontal navbar. @docs-private */
    readonly hidden = computed(() => this.hiddenState());

    /** Whether the ambient navbar is horizontal. @docs-private */
    readonly isHorizontal: Signal<boolean> = computed(() => this._orientation() === 'horizontal');

    /** Whether the ambient navbar is vertical. @docs-private */
    readonly isVertical: Signal<boolean> = computed(() => this._orientation() === 'vertical');

    /** Signal mirror of `collapsed`, for `computed()` consumers. @docs-private */
    readonly collapsedState: Signal<boolean> = computed(() => !!this._collapsed());

    /**
     * Orientation of the navbar this element belongs to. Written by the ambient `KbqNavbar` /
     * `KbqVerticalNavbar`; the element itself only reads it.
     */
    get orientation(): KbqNavbarOrientation {
        return this._orientation();
    }

    set orientation(value: KbqNavbarOrientation) {
        if (this._orientation() === value) return;

        this._orientation.set(value);

        this.state.next();
    }

    /** Whether the element is rendered in its collapsed (icon-only) form. @docs-private */
    get collapsed(): boolean {
        return !!this._collapsed();
    }

    set collapsed(value: boolean) {
        if (this._collapsed() === value) return;

        this._collapsed.set(value);

        this.state.next();
    }

    constructor() {
        this.destroyRef.onDestroy(() => this.state.complete());
    }

    /**
     * Hides the element, out of the layout flow of its container. Written by the ambient `KbqNavbar`, never by
     * the element itself.
     *
     * @docs-private
     */
    hide(): void {
        this.renderer.setStyle(this.element, 'visibility', 'hidden');
        this.renderer.setStyle(this.element, 'position', 'absolute');
        this.hiddenState.set(true);
    }

    /**
     * Restores the element into the layout flow of its container.
     *
     * @docs-private
     */
    show(): void {
        this.renderer.removeStyle(this.element, 'visibility');
        this.renderer.removeStyle(this.element, 'position');
        this.hiddenState.set(false);
    }

    /** Outer width of the element: its border box plus horizontal margins. */
    getOuterElementWidth(): number {
        return this.isBrowser ? getOuterWidth(this.element, this.window) : 0;
    }
}

@Component({
    selector: 'kbq-navbar-item, [kbq-navbar-item]',
    imports: [
        KbqIcon
    ],
    templateUrl: './navbar-item.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-navbar-item',
        [`[class.${COLLAPSED_ITEM_CLASS}]`]: 'isCollapsed()',
        '[class.kbq-navbar-item_with-title]': '!!title()',

        '[attr.role]': 'role',
        '[attr.aria-label]': 'resolvedAriaLabel',

        '(keydown)': 'onKeyDown($event)'
    },
    // Composition, not inheritance: the item is not a tooltip trigger, it merely owns one. Only the tooltip
    // inputs that make sense on a navbar item are re-exposed; `KbqNavbarToggle` uses the same pattern.
    // `kbqTooltip` is the tooltip's selector, so under its own name it would match the tooltip a second time
    // wherever that is imported (NG0309).
    hostDirectives: [
        {
            directive: KbqTooltipTrigger,
            inputs: [
                'kbqTooltip: tooltipText',
                'kbqTooltipClass',
                'kbqTooltipColor',
                'kbqTooltipContext',
                'kbqTooltipOffset',
                'kbqTrigger',
                'kbqPlacement',
                'kbqPlacementPriority',
                'kbqEnterDelay',
                'kbqLeaveDelay',
                'kbqVisible'
            ],
            outputs: [
                'kbqVisibleChange',
                'kbqPlacementChange'
            ]
        }
    ],
    exportAs: 'kbqNavbarItem'
})
export class KbqNavbarItem implements AfterContentInit {
    /** @docs-private */
    readonly rectangleElement = inject(KbqNavbarRectangleElement);

    /** @docs-private */
    readonly navbarFocusableItem = inject(KbqNavbarFocusableItem);

    /** @docs-private */
    readonly tooltip = inject(KbqTooltipTrigger, { self: true });
    private readonly nativeElement = kbqInjectNativeElement();
    private readonly changeDetectorRef = inject(ChangeDetectorRef);
    private readonly dropdownTrigger = inject(KbqDropdownTrigger, { optional: true })!;
    private readonly bento = inject(KbqNavbarBento, { optional: true });
    private readonly contentObserver = inject(ContentObserver);
    private readonly injector = inject(Injector);
    private readonly destroyRef = inject(DestroyRef);
    private readonly renderer = inject(Renderer2);

    /**
     * Text shown in the tooltip of a collapsed item, and in the row an icon-only item renders in the «More» panel
     * (where it wins over `aria-label` and the tooltip text). Defaults to the text of the projected
     * `kbq-navbar-title`.
     */
    readonly collapsedText = input<string>('');

    /** Whether the item may be collapsed when the horizontal navbar runs out of room. */
    readonly collapsable = input(true, { transform: booleanAttribute });

    /**
     * Explicitly enables or disables the item's tooltip.
     *
     * Left unset, the tooltip is enabled exactly when the title cannot be read from the item itself — the item
     * is collapsed, its title is clipped, or it has no title at all.
     */
    readonly tooltipDisabled = input<boolean | undefined, unknown>(undefined, {
        alias: 'kbqTooltipDisabled',
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value))
    });

    /**
     * Accessible name of the item. Needed for an icon-only item, which has no visible label of its own; an
     * item that renders a title is named by it.
     */
    readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

    /** @docs-private */
    readonly title = contentChild(KbqNavbarTitle);
    private readonly icons = contentChildren(KbqIcon, { descendants: true });

    // Outer widths recorded by `measureWidths()`, 0 while unknown.
    private expandedWidth = 0;
    private collapsedWidth = 0;
    private readonly ownCollapsed = signal<boolean | undefined>(undefined);

    /** Icon shown before the title; it stays visible when the item collapses. @docs-private */
    readonly icon: Signal<KbqIcon | undefined> = computed(() =>
        this.icons().find((icon) => !icon.getHostElement().closest('[kbqNavbarItemSuffix]'))
    );

    /**
     * Whether the item is currently moved into the «More» panel of a horizontal navbar: there it renders its title,
     * an icon-only item the first of its `collapsedText`, `aria-label` and tooltip text. Written by the ambient
     * `KbqNavbar`.
     *
     * @docs-private
     */
    readonly inMorePanel = signal(false);

    /** Whether the item is rendered in its collapsed (icon-only) form. */
    // todo in future need rename to 'collapsed'
    readonly isCollapsed: Signal<boolean> = computed(
        () => this.ownCollapsed() ?? this.rectangleElement.collapsedState()
    );

    /** @docs-private */
    protected readonly showVerticalDropDownAngle: Signal<boolean> = computed(
        () => !this.bento && this.hasDropDownTrigger && this.rectangleElement.isVertical() && !this.isCollapsed()
    );

    /** Keep the angle mounted so the fit can measure the expanded width synchronously. @docs-private */
    protected readonly showHorizontalDropDownAngle: Signal<boolean> = computed(
        () => this.hasDropDownTrigger && this.rectangleElement.isHorizontal()
    );

    /**
     * Whether the title of a vertical bento item slides in without motion.
     *
     * @docs-private
     */
    protected readonly animationsDisabled = kbqAnimationsDisabled();

    /**
     * Collapses the item regardless of what the ambient navbar decided. The class is written here rather than
     * only through the host binding: the navbar's fit measures the layout in the same pass it collapses items
     * in, and a binding reaches the DOM only at the next change detection.
     */
    set collapsed(value: boolean) {
        this.ownCollapsed.set(value);

        if (value) {
            this.renderer.addClass(this.nativeElement, COLLAPSED_ITEM_CLASS);
        } else {
            this.renderer.removeClass(this.nativeElement, COLLAPSED_ITEM_CLASS);
        }
    }

    /** @docs-private */
    get croppedText(): string {
        const croppedTitleText = this.title()?.isOverflown ? this.titleText : '';

        return `${croppedTitleText}`;
    }

    /** Text used for the tooltip and for the accessible name of a collapsed item. */
    get titleText(): string | null {
        return this.collapsedText() || this.title()?.text || null;
    }

    /**
     * Label an icon-only item renders in its row in the «More» panel: the first of `collapsedText`, `aria-label`
     * and the tooltip text. Without one the row would stretch to the panel width with nothing between its icon
     * and its suffix.
     */
    protected get morePanelText(): string | null {
        const tooltipText = this.tooltip.content;

        return this.collapsedText() || this.ariaLabel() || (typeof tooltipText === 'string' ? tooltipText : null);
    }

    /** @docs-private */
    get hasDropDownTrigger(): boolean {
        return !!this.dropdownTrigger;
    }

    /** @docs-private */
    get hasCroppedText(): boolean {
        return !!this.title()?.isOverflown;
    }

    /**
     * A collapsed item shows nothing but its icon, and a tooltip is a transient overlay — never an accessible
     * name. The name is therefore published on the element itself, unless the consumer named it already.
     */
    protected get resolvedAriaLabel(): string | null {
        return this.ariaLabel() ?? (this.isCollapsed() ? this.titleText : null);
    }

    /**
     * Items authored as `<kbq-navbar-item>` are custom elements with no implicit role, so they are announced as
     * plain content. Anything already actionable — a native element, or a projected button/form field that owns
     * the interaction — keeps its own semantics.
     *
     * No `aria-haspopup` for dropdown-trigger items on purpose: `KbqDropdownTrigger` deliberately omits it
     * because the panel carries no menu semantics; it does publish `aria-expanded` itself.
     */
    protected get role(): string | null {
        if (NATIVELY_ACTIONABLE_TAGS.has(this.nativeElement.tagName) || this.navbarFocusableItem.nestedElement) {
            return null;
        }

        return 'button';
    }

    /** Whether Enter/Space has to be turned into a click by hand. */
    private get needsSyntheticActivation(): boolean {
        return this.role === 'button' && !this.hasDropDownTrigger;
    }

    constructor() {
        if (this.hasDropDownTrigger) {
            this.dropdownTrigger.openByArrowDown.set(false);
        }

        this.rectangleElement.state.pipe(takeUntilDestroyed()).subscribe(() => {
            this.updateDropdown();

            this.updateTooltip();
        });

        this.navbarFocusableItem.setTooltip(this.tooltip);

        this.tooltip.arrow = false;
        this.tooltip.offset = 0;

        this.tooltip.setOverlayPanelClass('kbq-tooltip-panel_horizontal-navbar');

        // The tooltip of a collapsed item stands in for its missing title, so it must not also open on focus:
        // `KbqNavbarFocusableItem.focus()` shows it explicitly, and only for keyboard focus.
        this.tooltip.trigger = `${PopUpTriggers.Hover}`;

        effect(() => {
            // Re-read the reactive inputs the tooltip content depends on.
            this.collapsedText();
            this.ariaLabel();
            this.tooltipDisabled();
            this.isCollapsed();
            this.inMorePanel();

            this.updateTooltip();

            // Whether the title is clipped can only be measured once this change is rendered.
            afterNextRender(() => this.updateTooltip(), { injector: this.injector });
        });

        // Content changes, such as a new title text, can clip the title too.
        afterNextRender(() =>
            this.contentObserver
                .observe(this.nativeElement)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe(() => this.updateTooltip())
        );
    }

    /** @docs-private */
    ngAfterContentInit(): void {
        this.updateTooltip();
    }

    /** @docs-private */
    updateTooltip(): void {
        const titleText = this.titleText;

        // With no title or `collapsedText` to stand in, a collapsed item keeps the content bound as `tooltipText`.
        if (this.isCollapsed() && titleText) {
            this.tooltip.content = titleText;
        } else if (this.hasCroppedText) {
            this.tooltip.content = this.croppedText;
        }

        // A fully visible title needs no tooltip; for a collapsed, clipped or missing one it is the only label.
        // A «More» panel row that renders its label is in the same place: the text is read right off the row.
        this.tooltip.disabled =
            this.tooltipDisabled() ??
            ((!!this.title() && !this.isCollapsed() && !this.hasCroppedText) ||
                (this.inMorePanel() && !this.title() && !!this.morePanelText));

        if (this.rectangleElement.isVertical()) {
            this.tooltip.tooltipPlacement = PopUpPlacements.Right;
            this.tooltip.tooltipPlacementPriority = PopUpPlacements.Right;
        }

        this.changeDetectorRef.markForCheck();
    }

    /**
     * Records the outer width of the item in the presentation it is shown in, and measures the other one only while
     * it is still unknown.
     *
     * The other presentation is read by toggling the collapse class around the measurement. Restoring it within
     * the same task is safe: the browser does not paint mid-task, and the host binding only writes to the DOM when
     * its value changes. Both rely on the item having no CSS transition. A width seen in the real presentation is
     * preferred because a collapsed item does not render its dropdown chevron, so toggling it back undercounts.
     *
     * @docs-private
     */
    measureWidths(): void {
        // A hidden item has no box, and its margins alone would be recorded as a width.
        if (!this.nativeElement.getClientRects().length) return;

        const classList = this.nativeElement.classList;
        const collapsed = classList.contains(COLLAPSED_ITEM_CLASS);

        if (collapsed) {
            this.collapsedWidth = this.rectangleElement.getOuterElementWidth();
        } else {
            this.expandedWidth = this.rectangleElement.getOuterElementWidth();
        }

        if (collapsed ? this.expandedWidth : this.collapsedWidth) return;

        classList.toggle(COLLAPSED_ITEM_CLASS);

        const otherWidth = this.rectangleElement.getOuterElementWidth();

        classList.toggle(COLLAPSED_ITEM_CLASS);

        if (collapsed) {
            this.expandedWidth = otherWidth;
        } else {
            this.collapsedWidth = otherWidth;
        }
    }

    /**
     * Width the item gives back by collapsing: its expanded outer width less its collapsed one, as last recorded by
     * `measureWidths()`. It covers everything the collapse removes or changes — the title, a suffix, the dropdown
     * chevron and the padding and margins that differ between the two presentations.
     *
     * @docs-private
     */
    getCollapsibleWidth(): number {
        return Math.max(this.expandedWidth - this.collapsedWidth, 0);
    }

    /** @docs-private */
    protected onKeyDown($event: KeyboardEvent) {
        if (this.needsSyntheticActivation && [ENTER, SPACE].includes($event.keyCode)) {
            this.nativeElement.click();

            $event.preventDefault();

            return;
        }

        if (!this.hasDropDownTrigger) {
            return;
        }

        // In the «More» panel the arrow belongs to the panel: a row with a submenu is a row among others there,
        // and the arrow moves to the next one instead of opening the submenu a click on the row would.
        if (this.inMorePanel() && $event.keyCode === DOWN_ARROW) return;

        if (
            (this.rectangleElement.isHorizontal() && $event.keyCode === DOWN_ARROW) ||
            (this.rectangleElement.isVertical() && $event.keyCode === RIGHT_ARROW)
        ) {
            this.dropdownTrigger.openedBy = 'keyboard';
            this.dropdownTrigger.open();

            $event.stopPropagation();
            $event.preventDefault();
        }
    }

    private updateDropdown(): void {
        const dropdown = this.dropdownTrigger?.dropdown();

        if (!dropdown) return;

        if (this.rectangleElement.isVertical()) {
            dropdown.overlapTriggerX.set(false);
            dropdown.overlapTriggerY.set(true);
            // needs to shift dropdown to the left by 8 pixels
            this.dropdownTrigger.offsetX.set(-8);
        }
    }
}
