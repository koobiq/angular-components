import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import { ENTER, SPACE, TAB } from '@angular/cdk/keycodes';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    inject,
    input,
    type OnDestroy,
    signal,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { Subject } from 'rxjs';
import {
    type Highlightable,
    type IFocusableOption,
    KBQ_OPTION_TITLE,
    KBQ_TITLE_TEXT_REF,
    kbqAnimationsDisabled,
    KbqComponentColors,
    type KbqTitleTextRef
} from '@koobiq/components/core';
import { KbqIcon } from '@koobiq/components/icon';
import { KBQ_DROPDOWN_PANEL, type KbqDropdownPanel } from './dropdown.types';
import {
    KBQ_DROPDOWN_ITEM_ACTION_HOST,
    KbqDropdownItemAction,
    type KbqDropdownItemActionHost
} from './dropdown-item-action';

/** Elements that carry no label text of their own and are skipped when reading an item's label. */
const NON_LABEL_SELECTOR = '[kbq-icon], .kbq-icon, [kbqDropdownItemAction]';

/** Hosts that already turn ENTER/SPACE into a click, or handle activation themselves (app-switcher items). */
const SELF_ACTIVATING_HOST_SELECTOR = 'button, a[href], [role="menuitem"]';

/** Secondary line of a `kbq-dropdown-item`, shown under the item's text. */
@Directive({
    selector: '[kbqDropdownItemCaption]',
    host: { class: 'kbq-dropdown-item__caption' }
})
export class KbqDropdownItemCaption {}

/**
 * This directive is intended to be used inside an kbq-dropdown tag.
 *
 * Note that it sets no ARIA role: neither the panel nor its items currently carry menu semantics, so
 * triggers must not advertise a popup they cannot describe.
 */
@Component({
    selector: 'kbq-dropdown-item, [kbq-dropdown-item]',
    imports: [
        KbqIcon
    ],
    templateUrl: './dropdown-item.html',
    styleUrl: './dropdown-item.scss',
    providers: [
        { provide: KBQ_OPTION_TITLE, useValue: true },
        { provide: KBQ_TITLE_TEXT_REF, useExisting: KbqDropdownItem },
        { provide: KBQ_DROPDOWN_ITEM_ACTION_HOST, useExisting: KbqDropdownItem }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-dropdown-item',
        // Only the class reads `disabled`, and the three attributes, which run back to back before every class
        // binding, read `disabledAttribute`: the host bindings of every item in a view run in that view's reactive
        // consumer, where a signal read again after others costs a scan of all it has read so far. A signal read twice
        // in a row costs none.
        '[class.kbq-dropdown-item_highlighted]': 'highlighted',
        '[class.kbq-dropdown-item_active]': 'active()',
        '[class.kbq-disabled]': 'disabled()',
        '[class.kbq-progress]': 'progress()',
        '[class.kbq-dropdown-item_has-action]': '!!itemAction()',

        '[attr.disabled]': 'disabledAttribute()',
        // `disabled` is inert on `<div>`/`<a>` hosts.
        '[attr.aria-disabled]': 'disabledAttribute()',
        '[attr.tabindex]': 'getTabIndex()',

        '(click)': 'checkDisabled($event)',
        '(mouseenter)': 'handleMouseEnter()',
        '(keydown)': 'handleKeydown($event)'
    },
    exportAs: 'kbqDropdownItem'
})
export class KbqDropdownItem
    implements KbqTitleTextRef, KbqDropdownItemActionHost, IFocusableOption, Highlightable, OnDestroy
{
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private focusMonitor = inject(FocusMonitor);
    parentDropdownPanel? = inject<KbqDropdownPanel>(KBQ_DROPDOWN_PANEL, { optional: true });

    /** Whether the dropdown item is disabled. */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Whether the dropdown item is in a loading state. */
    readonly progress = input(false, { transform: booleanAttribute });

    private readonly textElementQuery = viewChild<ElementRef>('kbqTitleText');
    readonly icon = contentChild(KbqIcon);

    /** Secondary, independently-focusable icon action projected into the item (e.g. a settings link). */
    readonly itemAction = contentChild(KbqDropdownItemAction);

    private readonly highlightedState = signal(false);

    /** Memoised `getLabel()` result, keyed on the raw text it was derived from. */
    private cachedLabel?: { text: string; label: string };

    /**
     * Value of the `disabled` and `aria-disabled` attributes.
     *
     * @docs-private
     */
    protected readonly disabledAttribute = computed(() => this.disabled() || null);

    /** Stream that emits when the dropdown item is hovered. */
    readonly hovered = new Subject<KbqDropdownItem>();

    /** Stream that emits when the menu item is focused. */
    readonly focused = new Subject<KbqDropdownItem>();

    /** Whether the item is the panel's active item while DOM focus is held elsewhere. */
    protected readonly active = signal(false);

    /** Whether the dropdown item acts as a trigger for a nested dropdown. */
    isNested: boolean = false;

    /** @docs-private */
    protected readonly componentColors = KbqComponentColors;

    /**
     * Whether the progress shimmer stands still.
     *
     * @docs-private
     */
    protected readonly animationsDisabled = kbqAnimationsDisabled();

    /** Element holding the text of the item, measured by `kbq-title`. */
    get textElement(): ElementRef {
        return this.textElementQuery()!;
    }

    /** Whether the dropdown item is highlighted. */
    get highlighted(): boolean {
        return this.highlightedState();
    }

    set highlighted(value: boolean) {
        this.highlightedState.set(value);
    }

    constructor() {
        const unregister = this.parentDropdownPanel?.registerItem?.(this);

        if (unregister) inject(DestroyRef).onDestroy(unregister);

        effect(() => {
            // Start monitoring the element so it gets the appropriate focused classes. We want to
            // show the focus style for menu items only when the focus was not caused by a mouse or
            // touch interaction. When `itemAction` is present, focus can land on it instead of the
            // host, so children must be checked too for the focused classes to still be applied to
            // the host. `monitor()` doesn't update `checkChildren` on an already-monitored element,
            // so this restarts monitoring whenever `itemAction()` changes to keep it in sync.
            this.focusMonitor.stopMonitoring(this.elementRef);
            void this.focusMonitor.monitor(this.elementRef, !!this.itemAction());
        });
    }

    ngOnDestroy() {
        if (this.focusMonitor) {
            this.focusMonitor.stopMonitoring(this.elementRef);
        }

        this.hovered.complete();
        this.focused.complete();
    }

    resetStyles() {
        this.getHostElement().classList.remove('cdk-keyboard-focused');
    }

    /** Styles the item as active without focusing it. */
    setActiveStyles(): void {
        this.active.set(true);
    }

    /** Removes the styles applied by `setActiveStyles`. */
    setInactiveStyles(): void {
        this.active.set(false);
    }

    /**
     * Focuses the dropdown item and reveals it.
     *
     * The reveal is explicit because the one `focus()` performs implicitly is not portable: WebKit defers
     * it to a later rendering update, where it lands after — and undoes — any scrolling the reader did in
     * the meantime. `preventScroll` is therefore always forced on, overriding `options`.
     */
    focus(origin?: FocusOrigin, options?: FocusOptions): void {
        // Untracked: called from a consumer's `effect()`, `disabled` and what the focus listeners read on the way would
        // make the effect run again whenever they change.
        untracked(() => this.focusItem(origin, options));
    }

    /** Body of `focus()`. */
    private focusItem(origin: FocusOrigin | undefined, options: FocusOptions | undefined): void {
        if (this.disabled()) return;

        const element = this.getHostElement();
        const focusOptions: FocusOptions = { ...options, preventScroll: true };

        if (this.focusMonitor && origin) {
            this.focusMonitor.focusVia(element, origin, focusOptions);
        } else {
            element.focus(focusOptions);
        }

        // With the pointer already on this item, revealing it would shift the list out from under it.
        if (origin !== 'mouse') {
            element.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        }

        this.focused.next(this);
    }

    /** Returns the host DOM element. */
    getHostElement(): HTMLElement {
        return this.elementRef.nativeElement;
    }

    /** Used to set the `tabindex`. */
    getTabIndex(): string {
        // The attributes' signal rather than `disabled`: the binding runs right after theirs.
        return this.disabledAttribute() ? '-1' : '0';
    }

    /** Prevents the default element actions if it is disabled. Bound via `host` metadata. */
    checkDisabled(event: Event): void {
        if (this.disabled()) {
            event.preventDefault();
            event.stopPropagation();
        }
    }

    /** Emits to the hover stream. Bound via `host` metadata. */
    handleMouseEnter() {
        this.hovered.next(this);

        // In search mode the panel makes the hovered item active instead, keeping the caret in the query.
        if (this.parentDropdownPanel?.inSearchMode?.()) return;

        this.focus('mouse');
    }

    /** Handles key presses on the item. Bound via `host` metadata. */
    protected handleKeydown(event: KeyboardEvent): void {
        if (this.disabled() || this.progress()) return;

        if (event.keyCode === ENTER || event.keyCode === SPACE) {
            this.handleActivationKeydown(event);

            return;
        }

        this.handleActionKeydown(event);
    }

    /** Replays ENTER/SPACE as a click on a non-interactive host (e.g. a `<div>` item with a secondary action). */
    private handleActivationKeydown(event: KeyboardEvent): void {
        const hostElement = this.getHostElement();

        // A nested trigger opens its submenu on these keys instead.
        if (this.isNested || event.target !== hostElement) return;

        if (hostElement.matches(SELF_ACTIVATING_HOST_SELECTOR)) return;

        event.preventDefault();
        // SPACE must not also reach the panel's typeahead.
        event.stopPropagation();
        hostElement.click();
    }

    /**
     * Lets Tab move focus between the host and `itemAction` without leaving the dropdown
     * (`stopPropagation` only — the browser's native focus move still happens). Any other Tab
     * press, i.e. actually leaving the item, is left untouched and still closes the dropdown via
     * the panel's `FocusKeyManager.tabOut`.
     */
    private handleActionKeydown(event: KeyboardEvent): void {
        const action = this.itemAction();

        if (!action || event.keyCode !== TAB) return;

        const target = event.target as HTMLElement;
        const hostEl = this.getHostElement();
        const actionEl = action.getHostElement();

        const movesToAction = !event.shiftKey && target === hostEl;
        const movesBackToHost = event.shiftKey && target === actionEl;

        if (movesToAction || movesBackToHost) {
            event.stopPropagation();
        }
    }

    /** Gets the label to be used when determining whether the option should be focused. */
    getLabel(): string {
        const hostElement = this.getHostElement();
        const text = hostElement.textContent || '';

        // Typeahead reads every label on each keystroke, so the walk is memoised on the raw text.
        if (this.cachedLabel?.text !== text) {
            this.cachedLabel = { text, label: this.readLabel(hostElement).trim() };
        }

        return this.cachedLabel.label;
    }

    /** Concatenates the item's own text, skipping icons and the projected action. */
    private readLabel(element: HTMLElement): string {
        let label = '';

        element.childNodes.forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE) {
                label += node.textContent;
            } else if (node.nodeType === Node.ELEMENT_NODE && !(node as HTMLElement).matches(NON_LABEL_SELECTOR)) {
                label += this.readLabel(node as HTMLElement);
            }
        });

        return label;
    }

    haltDisabledEvents(event: Event) {
        if (this.disabled() || this.progress()) {
            event.preventDefault();
            event.stopImmediatePropagation();
            event.stopPropagation();
        }
    }
}
