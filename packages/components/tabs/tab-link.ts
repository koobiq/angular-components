import { FocusMonitor } from '@angular/cdk/a11y';
import { ENTER, SPACE } from '@angular/cdk/keycodes';
import { CdkPortalOutlet } from '@angular/cdk/portal';
import {
    type AfterContentChecked,
    type AfterViewChecked,
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    contentChild,
    ElementRef,
    inject,
    input,
    type OnChanges,
    type OnDestroy,
    Renderer2,
    signal,
    type SimpleChanges,
    ViewEncapsulation
} from '@angular/core';
import { kbqOptionalNumberAttribute } from '@koobiq/components/core';
import { KBQ_TAB_ACTION, type KbqTabAction } from './tab-action.directive';
import {
    handleTabActionFocusIn,
    handleTabActionKeydown,
    handleTabLabelActionKeydown,
    lockActionTabIndex
} from './tab-action-a11y';
import { KBQ_TAB_NAV_BAR } from './tab-nav-bar.token';
// Increasing integer for generating unique ids for tab nav components.
let nextUniqueId = 0;

/**
 * Link inside of a KbqTabNavBar.
 */
@Component({
    selector: '[kbqTabLink], [kbq-tab-link]',
    imports: [CdkPortalOutlet],
    templateUrl: './tab-link.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-tab-link',
        '[class.kbq-selected]': 'active',
        '[class.kbq-tab-label_vertical]': 'vertical',
        '[class.kbq-tab-label_horizontal]': '!vertical',
        '[class.kbq-tab-label_underlined]': 'underlined',
        '[class.kbq-disabled]': 'disabled',

        '[attr.id]': 'hostId',
        '[attr.tabindex]': 'hostTabIndex',
        '[attr.aria-disabled]': 'hostAriaDisabled',
        '[attr.aria-selected]': 'hostAriaSelected',
        '[attr.role]': 'hostRole',
        '[attr.aria-controls]': 'hostAriaControls',
        '[attr.aria-current]': 'hostAriaCurrent',

        '(focus)': 'handleHostFocus()',
        '(keydown)': 'handleHostKeydown($event)',
        '(focusin)': 'handleChromeFocusIn($event)',
        '(focusout)': 'handleChromeFocusOut($event)'
    },
    exportAs: 'kbqTabLink'
})
export class KbqTabLink implements OnChanges, OnDestroy, AfterViewInit, AfterContentChecked, AfterViewChecked {
    readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly renderer = inject(Renderer2);
    private readonly changeDetectorRef = inject(ChangeDetectorRef);
    private readonly tabNavBar = inject(KBQ_TAB_NAV_BAR);

    /** @docs-private */
    readonly idInput = input<string | undefined>(undefined, { alias: 'id' });

    /** @docs-private */
    readonly activeInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'active',
        transform: booleanAttribute
    });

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

    private readonly actionQuery = contentChild(KBQ_TAB_ACTION);

    private readonly uniqueId = `kbq-tab-link-${nextUniqueId++}`;
    private readonly actionAccessible = signal(false);

    /** Whether the tab link is active or not. */
    private _active: boolean = false;
    private _tabIndex: number = 0;
    private tabFocusElement?: HTMLElement;
    private focusMonitorTarget?: HTMLElement;

    /** Unique id for the link. */
    id = this.uniqueId;

    /** Whether the tab link is disabled. */
    disabled: boolean = false;
    protected handleActionKeydown = handleTabActionKeydown;
    protected handleActionFocusIn = handleTabActionFocusIn;
    protected lockActionTabIndex = lockActionTabIndex;

    /** Whether the link is active. */
    get active(): boolean {
        return this._active;
    }

    set active(value: boolean) {
        if (value !== this._active) {
            this._active = value;
            this.tabNavBar.updateActiveLink();
        }
    }

    get vertical(): boolean {
        return this.tabNavBar.vertical;
    }

    get underlined(): boolean {
        return this.tabNavBar.underlined();
    }

    /** Link tab index. */
    get tabIndex(): number {
        if (this.tabNavBar.tabNavPanel()) {
            return this.active && !this.disabled ? this._tabIndex : -1;
        } else {
            return this.disabled ? -1 : this._tabIndex;
        }
    }

    set tabIndex(value: number) {
        this._tabIndex = value;
    }

    protected get hostId(): string | null {
        return this.usesChromeWrapper() ? null : this.id;
    }

    protected get hostTabIndex(): number | null {
        return this.usesChromeWrapper() ? null : this.tabIndex;
    }

    protected get hostAriaDisabled(): string | null {
        return this.disabled ? 'true' : null;
    }

    protected get hostAriaSelected(): string | null {
        if (this.usesChromeWrapper()) {
            return null;
        }

        return this.ariaSelected;
    }

    protected get hostRole(): string | null {
        if (this.usesChromeWrapper()) {
            return 'none';
        }

        return this.role;
    }

    protected get hostAriaControls(): string | null {
        if (this.usesChromeWrapper()) {
            return null;
        }

        return this.ariaControls;
    }

    protected get hostAriaCurrent(): string | null {
        if (this.usesChromeWrapper()) {
            return null;
        }

        return this.ariaCurrent;
    }

    /** Link aria-selected attribute value. */
    private get ariaSelected(): string | null {
        if (this.tabNavBar.tabNavPanel()) {
            return this.active ? 'true' : 'false';
        } else {
            return this.elementRef.nativeElement.getAttribute('aria-selected');
        }
    }

    /** Link role attribute value. */
    private get role(): string | null {
        return this.tabNavBar.tabNavPanel() ? 'tab' : this.elementRef.nativeElement.getAttribute('role');
    }

    /** Link aria-controls attribute value. */
    private get ariaControls(): string | null {
        const tabNavPanel = this.tabNavBar.tabNavPanel();

        return tabNavPanel ? tabNavPanel?.id() : this.elementRef.nativeElement.getAttribute('aria-controls');
    }

    /** Link aria-current attribute value. */
    private get ariaCurrent(): string | null {
        return this.active && !this.tabNavBar.tabNavPanel() ? 'page' : null;
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['idInput']) {
            this.id = this.idInput() ?? this.uniqueId;
        }

        if (changes['disabledInput']) {
            const disabled = this.disabledInput();

            if (disabled !== undefined) this.disabled = disabled;
        }

        if (changes['tabIndexInput']) this.tabIndex = this.tabIndexInput() ?? 0;

        if (changes['activeInput']) {
            const active = this.activeInput();

            if (active !== undefined) this.active = active;
        }
    }

    ngAfterContentChecked(): void {
        if (this.actionQuery() || this.chromeHostsTab()) {
            this.syncTabSemantics();
            this.changeDetectorRef.markForCheck();
        }
    }

    ngAfterViewInit(): void {
        const label =
            this.elementRef.nativeElement.querySelector(':scope > a, :scope > .kbq-tab-label__content') ??
            this.elementRef.nativeElement;

        this.addClassModifierForIcons(Array.from(label.querySelectorAll('.kbq-icon')));
        this.syncTabSemantics();
        this.syncFocusMonitor();
    }

    ngAfterViewChecked(): void {
        this.syncTabSemantics();
        this.syncFocusMonitor();

        const actionHost = this.elementRef.nativeElement.querySelector('.kbq-tab-label__action') as HTMLElement | null;

        if (actionHost) {
            lockActionTabIndex(actionHost);
        }
    }

    ngOnDestroy() {
        if (this.focusMonitorTarget) {
            this.focusMonitor.stopMonitoring(this.focusMonitorTarget);
        }
    }

    /** @docs-private */
    protected actionTemplate(): KbqTabAction | undefined {
        return this.actionQuery();
    }

    /**
     * Whether this link projects a tab action.
     *
     * @docs-private
     */
    protected hasAction(): boolean {
        return !this.disabled && !!this.actionQuery();
    }

    /**
     * Whether the action is omitted from the accessibility tree on this chrome.
     *
     * @docs-private
     */
    protected actionAriaHidden(): boolean {
        return !this.actionAccessible();
    }

    private usesTabPanel(): boolean {
        return !!this.tabNavBar.tabNavPanel();
    }

    private usesChromeWrapper(): boolean {
        return this.usesTabPanel() && (this.hasAction() || this.chromeHostsTab());
    }

    private chromeHostsTab(): boolean {
        return (
            !!this.tabNavBar.tabNavPanel() &&
            this.tabNavBar.hasDetachedTablist() &&
            !!this.elementRef.nativeElement.querySelector('a')
        );
    }

    private syncTabSemantics(): void {
        const host = this.elementRef.nativeElement;

        if (!this.usesChromeWrapper()) {
            this.tabFocusElement = undefined;
            this.clearDetachedTabSemantics();

            return;
        }

        const anchor = host.querySelector('a') as HTMLElement | null;

        const tabEl =
            anchor ?? (host.querySelector(':scope > .kbq-tab-label__content') as HTMLElement | null) ?? undefined;

        if (!tabEl) {
            this.tabFocusElement = undefined;

            return;
        }

        this.tabFocusElement = tabEl;
        this.renderer.setAttribute(tabEl, 'id', this.id);
        this.renderer.setAttribute(tabEl, 'role', 'tab');
        this.renderer.setAttribute(tabEl, 'aria-selected', this.active ? 'true' : 'false');
        this.renderer.setAttribute(tabEl, 'aria-disabled', this.disabled ? 'true' : 'false');
        this.renderer.setAttribute(tabEl, 'aria-controls', this.tabNavBar.tabNavPanel()!.id());
        this.renderer.setProperty(tabEl, 'tabIndex', this.tabIndex);

        tabEl.removeEventListener('keydown', this.boundTabKeydown);
        tabEl.removeEventListener('focus', this.boundTabFocus);
        tabEl.addEventListener('keydown', this.boundTabKeydown);
        tabEl.addEventListener('focus', this.boundTabFocus);
    }

    private clearDetachedTabSemantics(): void {
        const host = this.elementRef.nativeElement;
        const tabEl = host.querySelector<HTMLElement>('a[role="tab"], .kbq-tab-label__content[role="tab"]');

        tabEl?.removeEventListener('keydown', this.boundTabKeydown);
        tabEl?.removeEventListener('focus', this.boundTabFocus);

        if (tabEl) {
            this.renderer.removeAttribute(tabEl, 'role');
            this.renderer.removeAttribute(tabEl, 'aria-selected');
            this.renderer.removeAttribute(tabEl, 'aria-controls');
            this.renderer.removeAttribute(tabEl, 'aria-disabled');
        }
    }

    private syncFocusMonitor(): void {
        const target =
            this.tabFocusElement ??
            (this.hasAction() ? (this.elementRef.nativeElement.querySelector('a') as HTMLElement | null) : null) ??
            this.elementRef.nativeElement;

        if (target === this.focusMonitorTarget) {
            return;
        }

        if (this.focusMonitorTarget) {
            this.focusMonitor.stopMonitoring(this.focusMonitorTarget);
        }

        this.focusMonitorTarget = target;
        void this.focusMonitor.monitor(target);
    }

    private readonly boundTabKeydown = (event: KeyboardEvent) => this.handleTabKeydown(event);

    private readonly boundTabFocus = () => {
        this.actionAccessible.set(true);
        this.tabNavBar.focusIndex = this.tabNavBar.items.toArray().indexOf(this);
    };

    /**
     * Focuses the tab link.
     *
     * `preventScroll: true`: `FocusKeyManager.setActiveItem` calls this itself, right after (and
     * unconditionally on) the `change` emission that runs `KbqPaginatedTabHeader.setTabFocus` — so
     * without the guard here too, that call's own `preventScroll: true` is immediately undone by
     * this one, and an overflowing nav bar double-jumps (native scroll-into-view, then the
     * paginator-aware `scrollCorrection`) on every arrow-key press.
     */
    focus(): void {
        const target = this.tabFocusElement ?? this.elementRef.nativeElement;

        target.focus({ preventScroll: true });
    }

    protected handleHostFocus() {
        if (this.hasAction()) {
            return;
        }

        this.tabNavBar.focusIndex = this.tabNavBar.items.toArray().indexOf(this);
    }

    protected handleChromeFocusIn(event: FocusEvent): void {
        if (!this.usesChromeWrapper() && !this.hasAction()) {
            return;
        }

        const target = event.target as Node;
        const tab = this.tabFocusElement ?? this.elementRef.nativeElement.querySelector('a');

        if (tab?.contains(target) || target === tab) {
            if (this.hasAction()) {
                this.actionAccessible.set(true);
            }

            this.tabNavBar.focusIndex = this.tabNavBar.items.toArray().indexOf(this);
        }
    }

    protected handleChromeFocusOut(event: FocusEvent): void {
        if (!this.hasAction()) {
            return;
        }

        if (this.elementRef.nativeElement.contains(event.relatedTarget as Node)) {
            return;
        }

        this.actionAccessible.set(false);
    }

    protected handleHostKeydown(event: KeyboardEvent) {
        if (this.hasAction()) {
            return;
        }

        this.handleKeydown(event);
    }

    private handleTabKeydown(event: KeyboardEvent): void {
        handleTabLabelActionKeydown(event);
        this.handleKeydown(event);
    }

    protected handleKeydown(event: KeyboardEvent) {
        if (event.keyCode === SPACE || event.keyCode === ENTER) {
            if (this.disabled) {
                event.preventDefault();
            } else if (this.tabNavBar.tabNavPanel()) {
                if (event.keyCode === SPACE) {
                    event.preventDefault();
                }

                (this.tabFocusElement ?? this.elementRef.nativeElement).click();
            }
        }
    }

    private addClassModifierForIcons(icons: HTMLElement[]) {
        const twoIcons = 2;
        const [firstIconElement, secondIconElement] = icons;

        if (firstIconElement && icons.length === 1) {
            const COMMENT_NODE = 8;

            if (firstIconElement.nextSibling && firstIconElement.nextSibling.nodeType !== COMMENT_NODE) {
                this.renderer.addClass(firstIconElement, 'kbq-icon_left');
            }

            if (firstIconElement.previousSibling && firstIconElement.previousSibling.nodeType !== COMMENT_NODE) {
                this.renderer.addClass(firstIconElement, 'kbq-icon_right');
            }
        } else if (icons.length === twoIcons) {
            this.renderer.addClass(firstIconElement, 'kbq-icon_left');
            this.renderer.addClass(secondIconElement, 'kbq-icon_right');
        }
    }
}
