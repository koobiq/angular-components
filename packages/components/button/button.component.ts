import { FocusMonitor } from '@angular/cdk/a11y';
import { DOWN_ARROW, ENTER, LEFT_ARROW, RIGHT_ARROW, SPACE } from '@angular/cdk/keycodes';
import { CdkObserveContent } from '@angular/cdk/observers';
import {
    type AfterContentInit,
    afterNextRender,
    type AfterViewChecked,
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    contentChildren,
    Directive,
    effect,
    ElementRef,
    forwardRef,
    inject,
    Injector,
    input,
    isDevMode,
    type OnChanges,
    type OnDestroy,
    Renderer2,
    signal,
    type SimpleChanges,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import {
    getContentNodes,
    KBQ_TITLE_TEXT_REF,
    KbqColorDirective,
    KbqComponentColors,
    type KbqEnumValues,
    kbqOptionalNumberAttribute,
    kbqOverflowItemCollapseProvider,
    type KbqTitleTextRef,
    leftIconClassName,
    rightIconClassName,
    supportsNativeDisabled
} from '@koobiq/components/core';
import { KbqIcon } from '@koobiq/components/icon';

/** Visual style of a button. */
export enum KbqButtonStyles {
    Filled = 'filled',
    Outline = 'outline',
    Transparent = 'transparent'
}

/** Visual style of a button, as an enum member or its plain string form. */
export type KbqButtonStyle = KbqEnumValues<KbqButtonStyles>;

/**
 * Value accepted by the `kbqStyle` input: one of the built-in styles, or a custom string that is
 * applied verbatim as the `kbq-button_<value>` host class and themed by whoever sets it —
 * `kbq-filter-bar` defines its `changed-filter` style that way. A custom style is not covered by
 * `kbq-button-theme()` and takes the `filled` default color.
 */
export type KbqButtonStyleInput = KbqButtonStyle | (string & {});

/**
 * Colors a button can be rendered in, as an enum member or its plain string form.
 *
 * A narrower set than `KbqComponentColors`: the design system pairs each color with a subset of
 * the styles (`filled` with `contrast`/`contrast-fade`, `outline` with `theme-fade`/`contrast-fade`,
 * `transparent` with `theme`/`contrast`), and defines no button appearance for the status colors.
 * A pair the design system does not define falls back to the style's default color rather than
 * leaving the button unstyled.
 */
export type KbqButtonColor = KbqEnumValues<
    | KbqComponentColors.Theme
    | KbqComponentColors.ThemeFade
    | KbqComponentColors.Contrast
    | KbqComponentColors.ContrastFade
>;

/**
 * Default color of each visual style.
 *
 * `transparent` differs from the other two on purpose: it paints neither a fill nor a border, so
 * its color only picks the foreground, and the design system has no faded variant for it — the
 * neutral transparent button is `contrast`, not `contrast-fade`.
 */
const defaultColorForStyle: Record<KbqButtonStyle, KbqButtonColor> = {
    [KbqButtonStyles.Filled]: KbqComponentColors.ContrastFade,
    [KbqButtonStyles.Outline]: KbqComponentColors.ContrastFade,
    [KbqButtonStyles.Transparent]: KbqComponentColors.Contrast
};

/** Default color of a style. A custom style has no entry and falls back to the `filled` default. */
const getDefaultColorForStyle = (style: KbqButtonStyleInput): KbqButtonColor =>
    defaultColorForStyle[style as KbqButtonStyle] ?? defaultColorForStyle[KbqButtonStyles.Filled];

/**
 * Class set on a button host whose first visible child is an icon.
 *
 * Public CSS hook: consumed by `dropdown.scss` to detect an icon-only dropdown trigger.
 */
export const buttonLeftIconClassName = 'kbq-button-icon_left';

/**
 * Class set on a button host whose last visible child is an icon.
 *
 * Public CSS hook: consumed by `dropdown.scss` to detect an icon-only dropdown trigger.
 */
export const buttonRightIconClassName = 'kbq-button-icon_right';

/** A button containing more icons than this keeps regular (non icon-button) styling. */
const maxIconsForIconButton = 2;

/** Treat default-slot children as siblings of the prefix and suffix slots. */
const getButtonContentNodes = (wrapper: Element): Node[] => {
    const textElement = wrapper.querySelector('.kbq-button-text');

    return getContentNodes(wrapper).flatMap((node) => (node === textElement ? getContentNodes(node) : [node]));
};

/** Whether the node contributes content after the marked descendants are hidden. */
const hasVisibleContent = (node: Node, hiddenElements: readonly Element[] = []): boolean => {
    if (!(node instanceof Element)) return true;

    if (node.classList.contains('cdk-visually-hidden') || hiddenElements.includes(node)) return false;

    const children = getContentNodes(node);

    return !children.length || children.some((child) => hasVisibleContent(child, hiddenElements));
};

/**
 * Applies the `kbq-button`/`kbq-button-icon` host class and the left/right icon modifier classes.
 *
 * A button is treated as an icon button when its projected content consists only of `KbqIcon`s
 * and there are at most 2 of them. When icons are mixed with other content, only the outermost
 * icons receive the left/right classes.
 *
 * @deprecated Import KbqButton alone. This compatibility directive will be removed in 22.0.0.
 */
@Directive({
    selector: '[kbq-button]',
    host: {
        '[class.kbq-button]': '!isIconButton',
        '[class.kbq-button-icon]': 'isIconButton',
        '[class.kbq-button_no-label]': 'hasNoLabel'
    }
})
export class KbqButtonCssStyler implements AfterContentInit {
    private renderer = inject(Renderer2);
    private readonly injector = inject(Injector);

    readonly icons = contentChildren<KbqIcon>(forwardRef(() => KbqIcon));

    // A legacy template can match this directive alongside the button's composed styler.
    // Only the composed instance observes content and writes classes on that host.
    private readonly composedStyler: KbqButtonStyling | null =
        this instanceof KbqButtonStyling ? null : inject(KbqButtonStyling, { self: true, optional: true });
    private readonly _isIconButton = signal(false);
    private readonly _hasNoLabel = signal(false);
    private leftIcon: HTMLElement | null = null;
    private rightIcon: HTMLElement | null = null;

    /** Memoized `.kbq-button-wrapper`; stable for the lifetime of the host component. */
    private wrapperElement: HTMLElement | null = null;

    /** Whether the missing-accessible-name warning has already been emitted for this host. */
    private accessibleNameWarned = false;

    readonly nativeElement: HTMLElement;

    /** Whether the button contains only icons (at most 2). */
    get isIconButton(): boolean {
        return this.composedStyler?.isIconButton ?? this._isIconButton();
    }

    /** Whether the projected label holds no text at all, e.g. an icon-only button. */
    get hasNoLabel(): boolean {
        return this.composedStyler?.hasNoLabel ?? this._hasNoLabel();
    }

    constructor() {
        const elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

        this.nativeElement = elementRef.nativeElement;

        if (this.composedStyler) return;

        // The contentChildren query tracks only KbqIcon instances, and only direct ones, while icon
        // placement and `hasNoLabel` also depend on text nodes and on content a consumer nested in
        // its own element — all invisible to the query. Those are covered by the MutationObserver in
        // the component template, which is why it stays enabled even for icon-less buttons. This
        // effect covers icon creation and removal (e.g. via @if) without waiting for the observer.
        effect(() => {
            this.icons();

            untracked(() => this.updateClassModifierForIcons());
        });
    }

    ngAfterContentInit() {
        if (!this.composedStyler) this.updateClassModifierForIcons();
    }

    updateClassModifierForIcons(): void {
        if (this.composedStyler) {
            this.composedStyler.updateClassModifierForIcons();

            return;
        }

        const wrapper = this.getWrapperElement();

        if (!wrapper) {
            if (isDevMode()) {
                // eslint-disable-next-line no-console
                console.warn('KbqButtonCssStyler should be imported together with KbqButton.');
            }

            return;
        }

        const icons = this.icons();
        const textElement = wrapper.querySelector('.kbq-button-text');

        // CSS cannot see text nodes, so it can never tell an icon-only label from a text label that
        // happens to contain an icon — the label box has to be told. `textContent` walks nested
        // elements, which also covers content a consumer wrapped in its own element before
        // projecting it (e.g. KbqButtonToggle), where the icon is not a direct child at all.
        this._hasNoLabel.set(!textElement?.textContent?.trim());

        const effectiveNodes = getButtonContentNodes(wrapper).filter((node) => hasVisibleContent(node));
        const visibleIcons = icons.filter((icon) => !icon.getHostElement().closest('.cdk-visually-hidden'));

        const isIconButton =
            !!visibleIcons.length &&
            visibleIcons.length === effectiveNodes.length &&
            visibleIcons.length <= maxIconsForIconButton;

        this._isIconButton.set(isIconButton);
        // Write host classes synchronously too so `KbqOverflowFitEngine` measures the icon-only geometry
        // in the same pass, before the next change detection updates the host bindings.
        this.toggleHostClass('kbq-button', !isIconButton);
        this.toggleHostClass('kbq-button-icon', isIconButton);

        let leftIcon: HTMLElement | null = null;
        let rightIcon: HTMLElement | null = null;

        if (visibleIcons.length && effectiveNodes.length > 1) {
            for (const icon of visibleIcons) {
                const iconHostElement = icon.getHostElement();
                const iconIndex = effectiveNodes.indexOf(iconHostElement);

                if (iconIndex === 0) leftIcon = iconHostElement;

                if (iconIndex === effectiveNodes.length - 1) rightIcon = iconHostElement;
            }
        }

        this.updateIconClass(this.leftIcon, leftIcon, leftIconClassName, buttonLeftIconClassName);
        this.updateIconClass(this.rightIcon, rightIcon, rightIconClassName, buttonRightIconClassName);

        this.leftIcon = leftIcon;
        this.rightIcon = rightIcon;

        // A label bound inside an @if block is still an empty text node here, so the button would look
        // icon-only; judge the name once the content has rendered.
        afterNextRender(() => this.warnIfIconButtonHasNoAccessibleName(), { injector: this.injector });
    }

    private toggleHostClass(className: string, active: boolean): void {
        if (active) {
            this.renderer.addClass(this.nativeElement, className);
        } else {
            this.renderer.removeClass(this.nativeElement, className);
        }
    }

    private updateIconClass(
        previous: HTMLElement | null,
        current: HTMLElement | null,
        iconClassName: string,
        buttonClassName: string
    ) {
        if (previous === current) return;

        if (previous) {
            this.renderer.removeClass(previous, iconClassName);
        }

        if (current) {
            this.renderer.addClass(current, iconClassName);
            this.renderer.addClass(this.nativeElement, buttonClassName);
        } else {
            this.renderer.removeClass(this.nativeElement, buttonClassName);
        }
    }

    private getWrapperElement(): HTMLElement | null {
        return (this.wrapperElement ??= this.nativeElement.querySelector('.kbq-button-wrapper'));
    }

    /**
     * `KbqIcon` renders a decorative glyph, so an icon-only button carries no text. Without an
     * `aria-label`/`aria-labelledby`/`title` it has no accessible name at all (AXE `button-name`).
     */
    private warnIfIconButtonHasNoAccessibleName(): void {
        if (!isDevMode() || this.accessibleNameWarned || !this.isIconButton) return;

        const host = this.nativeElement;
        const hasAccessibleName =
            !!host.textContent?.trim() ||
            host.hasAttribute('aria-label') ||
            host.hasAttribute('aria-labelledby') ||
            host.hasAttribute('title');

        if (hasAccessibleName) return;

        this.accessibleNameWarned = true;

        // eslint-disable-next-line no-console
        console.warn(
            'KbqButton: icon-only button has no accessible name. Add [aria-label] or [aria-labelledby] to it.',
            host
        );
    }
}

/** Styles the button even when its compatibility directive is absent from the template scope. @docs-private */
@Directive({
    providers: [{ provide: KbqButtonCssStyler, useExisting: forwardRef(() => KbqButtonStyling) }]
})
export class KbqButtonStyling extends KbqButtonCssStyler {}

@Component({
    selector: '[kbq-button]',
    imports: [
        CdkObserveContent
    ],
    templateUrl: './button.component.html',
    styleUrls: ['./button.scss', './button-tokens.scss'],
    providers: [
        { provide: KBQ_TITLE_TEXT_REF, useExisting: KbqButton },
        kbqOverflowItemCollapseProvider(() => {
            const button = inject(KbqButton);
            const refreshContent = () => button.projectContentChanged();

            return {
                canCollapse: (context) => {
                    const wrapper = button.getHostElement().querySelector('.kbq-button-wrapper');

                    if (
                        !wrapper ||
                        !context?.hiddenElements.some((element) => !element.classList.contains('cdk-visually-hidden'))
                    ) {
                        return false;
                    }

                    return getButtonContentNodes(wrapper).some((node) =>
                        hasVisibleContent(node, context.hiddenElements)
                    );
                },
                collapse: refreshContent,
                expand: refreshContent
            };
        })
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        '[attr.disabled]': 'nativeDisabledAttribute',
        '[attr.aria-disabled]': 'ariaDisabledAttribute',
        '[class.kbq-disabled]': 'disabled',
        '[attr.tabindex]': 'tabIndexAttribute',
        '[class]': 'kbqStyle',
        '(focus)': 'onFocus()',
        '(blur)': 'onBlur()'
    },
    hostDirectives: [KbqButtonStyling]
})
export class KbqButton
    extends KbqColorDirective<KbqButtonColor>
    implements OnChanges, OnDestroy, AfterViewInit, AfterViewChecked, KbqTitleTextRef
{
    private focusMonitor = inject(FocusMonitor);

    /** @deprecated Use projectContentChanged() to refresh icon classes. Removed in 22.0.0. */
    protected styler = inject(KbqButtonCssStyler, { self: true });
    private readonly changeDetectorRef = inject(ChangeDetectorRef);
    private readonly renderer = inject(Renderer2);

    /** Lower-cased tag name of the host element. */
    private readonly hostTagName = this.elementRef.nativeElement.nodeName.toLowerCase();

    /** @docs-private */
    readonly kbqStyleInput = input<KbqButtonStyleInput | null | undefined>(undefined, { alias: 'kbqStyle' });

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly tabIndexInput = input<number | undefined, number | string | null | undefined>(undefined, {
        alias: 'tabIndex',
        transform: kbqOptionalNumberAttribute
    });

    private readonly titleText = viewChild<ElementRef<HTMLElement>>('kbqTitleText');
    private readonly parentText = viewChild<ElementRef<HTMLElement>>('parentTextElement');

    /** Whether the host element supports the native `disabled` attribute. */
    private readonly hostSupportsNativeDisabled = supportsNativeDisabled(this.elementRef.nativeElement);
    private _kbqStyle: KbqButtonStyleInput = KbqButtonStyles.Filled;
    private _kbqStyleClassName = `kbq-button_${KbqButtonStyles.Filled}`;

    /** Color propagated by a surrounding `KbqButtonGroupRoot`. */
    private groupColor: KbqButtonColor | null | undefined;

    /** Whether `kbqStyle` was set from the outside rather than propagated by a button group. */
    private kbqStyleSetExplicitly = false;

    /** Disabled state requested through the `disabled` input. */
    private ownDisabled = false;

    /** Disabled state propagated by a surrounding `KbqButtonGroupRoot`. */
    private groupDisabled = false;
    private _tabIndex = 0;

    hasFocus: boolean = false;

    /** @docs-private */
    readonly disabledSignal = signal(false);

    /** The text box of the button, measured by `kbq-title`. Always rendered by the template. */
    get textElement(): ElementRef<HTMLElement> {
        return this.titleText()!;
    }

    /** The flex row that lays out the icons and text, used as the overflow width constraint. */
    get parentTextElement(): ElementRef<HTMLElement> {
        return this.parentText()!;
    }

    /**
     * Visual style of the button. Setting it to a value marks that value as owned by the button, so
     * a surrounding `KbqButtonGroupRoot` no longer overrides it.
     *
     * Reads back as the resulting host class rather than the value that was set, because the host
     * `[class]` binding is what consumes it.
     */
    get kbqStyle(): string {
        return this._kbqStyleClassName;
    }

    set kbqStyle(value: KbqButtonStyleInput | null | undefined) {
        this.kbqStyleSetExplicitly = !!value;

        this.applyKbqStyle(value);
    }

    /**
     * Whether the button is disabled. A surrounding `KbqButtonGroupRoot` can disable the button in
     * addition to this input, but never re-enables a button disabled through it.
     */
    get disabled(): boolean {
        return this.disabledSignal();
    }

    set disabled(value: boolean) {
        this.ownDisabled = value;

        this.applyDisabledState();
    }

    get tabIndex(): number {
        return this.disabled ? -1 : this._tabIndex;
    }

    set tabIndex(value: number) {
        // Code may write NaN, which would render `tabindex="NaN"`.
        this._tabIndex = Number.isNaN(value) ? 0 : value;
    }

    /** Value rendered into the native `disabled` attribute; invalid HTML on hosts such as `<a>`. */
    protected get nativeDisabledAttribute(): true | null {
        return this.disabled && this.hostSupportsNativeDisabled ? true : null;
    }

    /** Disabled state exposed to assistive tech for hosts without native `disabled` support. */
    protected get ariaDisabledAttribute(): true | null {
        return this.disabled && !this.hostSupportsNativeDisabled ? true : null;
    }

    /**
     * Value rendered into the `tabindex` attribute. A native `<button>`/`<input>` is already in the
     * tab order, so the default needs no attribute at all. Anchors keep it: one without `href` is
     * not focusable otherwise, and whether an `href` is present cannot be decided here — directives
     * such as `RouterLink` apply theirs after this host binding runs.
     */
    protected get tabIndexAttribute(): number | null {
        if (this.disabled) return -1;

        return this.hostSupportsNativeDisabled && this._tabIndex === 0 ? null : this._tabIndex;
    }

    constructor() {
        super();

        this.applyDefaultColor();

        // Native capture-phase listeners instead of host listeners: Angular coalesces listeners
        // for the same event on the same element, so stopImmediatePropagation from a host listener
        // would not stop consumer-bound handlers. Matters for <a kbq-button> hosts only —
        // a disabled native <button> does not emit these events at all. The keydown guard covers
        // directives that activate on keydown directly (e.g. KbqDropdownTrigger, which opens on
        // ENTER/SPACE and on DOWN/LEFT/RIGHT arrows).
        this.getHostElement().addEventListener('click', this.haltDisabledEvents, true);
        this.getHostElement().addEventListener('keydown', this.haltDisabledKeydownEvents, true);
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        if (changes['kbqStyleInput']) {
            this.kbqStyle = this.kbqStyleInput();
        }

        if (changes['disabledInput']) {
            const disabled = this.disabledInput();

            if (disabled !== undefined) this.disabled = disabled;
        }

        if (changes['tabIndexInput']) this.tabIndex = this.tabIndexInput() ?? 0;
    }

    ngAfterViewInit(): void {
        this.runFocusMonitor();
        this.updateRole();
    }

    ngAfterViewChecked(): void {
        // `href` can appear or disappear long after the first check — `[attr.href]` bound to a value
        // that resolves later, or a `RouterLink` whose target becomes `null`. Running on every pass
        // costs nothing: `updateRole` leaves a host that is not an anchor alone, and writes nothing
        // while the role it would write is already there.
        this.updateRole();
    }

    ngOnDestroy() {
        this.getHostElement().removeEventListener('click', this.haltDisabledEvents, true);
        this.getHostElement().removeEventListener('keydown', this.haltDisabledKeydownEvents, true);
        this.stopFocusMonitor();
    }

    /**
     * Applies the color propagated by a surrounding `KbqButtonGroupRoot`, unless the button defines
     * its own. A falsy value — the group's `color` input is unbound — releases the button back to
     * the default color of its style.
     *
     * @docs-private
     */
    setColorFromGroup(value: KbqButtonColor | null | undefined): void {
        this.groupColor = value;
        this.applyDefaultColor();
    }

    /**
     * Applies the style propagated by a surrounding `KbqButtonGroupRoot`, unless the button defines
     * its own.
     *
     * @docs-private
     */
    setKbqStyleFromGroup(value: KbqButtonStyleInput): void {
        if (this.kbqStyleSetExplicitly) return;

        this.applyKbqStyle(value);
    }

    /**
     * Applies the disabled state propagated by a surrounding `KbqButtonGroupRoot`. It is additive:
     * a button disabled through its own input stays disabled when the group is re-enabled.
     *
     * @docs-private
     */
    setDisabledFromGroup(value: boolean): void {
        this.groupDisabled = value;

        this.applyDisabledState();
    }

    /**
     * Re-evaluates the role announced to assistive tech. Only anchors can change role, so the guard
     * lives here rather than at the call sites: this is public, and a `<button>` host must not have
     * a role stamped onto it from the outside.
     *
     * An `<a kbq-button>` without `href` does not navigate and has no implicit role, so it is
     * announced as a button. Anchors that do navigate (`href`, `routerLink`) keep their link role.
     *
     * Every other host already has an implicit role and is left exactly as it was authored — a host
     * binding would instead have to write `null` for it, which removes a `role` the consumer set
     * itself. `KbqButtonToggle` relies on that: it renders `role="radio"` on its inner button.
     *
     * @docs-private
     */
    updateRole(): void {
        if (this.hostTagName !== 'a') return;

        const host = this.getHostElement();
        const role = host.hasAttribute('href') ? null : 'button';

        // Called from every `ngAfterViewChecked`, so the write is worth skipping while the attribute
        // already reads the way it would be rewritten.
        if (host.getAttribute('role') === role) return;

        if (role) {
            this.renderer.setAttribute(host, 'role', role);
        } else {
            this.renderer.removeAttribute(host, 'role');
        }
    }

    onFocus() {
        this.hasFocus = true;
    }

    onBlur() {
        this.hasFocus = false;
    }

    getHostElement() {
        return this.elementRef.nativeElement;
    }

    focus(): void {
        if (this.disabled) return;

        this.getHostElement().focus();
    }

    focusViaKeyboard(): void {
        if (this.disabled) return;

        this.focusMonitor.focusVia(this.getHostElement(), 'keyboard');
    }

    haltDisabledEvents = (event: Event) => {
        if (this.disabled) {
            event.preventDefault();
            event.stopImmediatePropagation();
            event.stopPropagation();
        }
    };

    private haltDisabledKeydownEvents = (event: KeyboardEvent) => {
        // Keys that activate sibling host directives on the same host (e.g. KbqDropdownTrigger opens
        // on ENTER/SPACE and on DOWN/LEFT/RIGHT arrows). Tab/Escape are intentionally left untouched
        // so focus can still move away from a disabled — but still focusable — <a kbq-button> host.
        if ([ENTER, SPACE, DOWN_ARROW, LEFT_ARROW, RIGHT_ARROW].includes(event.keyCode)) {
            this.haltDisabledEvents(event);
        }
    };

    projectContentChanged() {
        this.styler.updateClassModifierForIcons();
    }

    private applyKbqStyle(value: KbqButtonStyleInput | null | undefined): void {
        const kbqStyle = value || KbqButtonStyles.Filled;

        if (kbqStyle === this._kbqStyle) return;

        this._kbqStyle = kbqStyle;
        this._kbqStyleClassName = `kbq-button_${kbqStyle}`;

        this.applyDefaultColor();

        this.changeDetectorRef.markForCheck();
    }

    /**
     * The color of a surrounding `KbqButtonGroupRoot` wins over the default color of the current `kbqStyle`:
     * the design system defines a different neutral color per style, which a button without a color of its own
     * or of its group keeps following.
     */
    private applyDefaultColor(): void {
        this.setDefaultColor(this.groupColor || getDefaultColorForStyle(this._kbqStyle));
    }

    private applyDisabledState(): void {
        this.disabledSignal.set(this.ownDisabled || this.groupDisabled);
    }

    private runFocusMonitor() {
        void this.focusMonitor.monitor(this.elementRef.nativeElement, true);
    }

    private stopFocusMonitor() {
        this.focusMonitor.stopMonitoring(this.elementRef.nativeElement);
    }
}
