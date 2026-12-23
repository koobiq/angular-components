import { CdkObserveContent } from '@angular/cdk/observers';
import { Platform } from '@angular/cdk/platform';
import {
    type AfterContentInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    contentChildren,
    Directive,
    type ElementRef,
    forwardRef,
    inject,
    input,
    type QueryList,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { isUndefined, kbqQueryListFrom } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { KbqPaginatedTabHeader } from './paginated-tab-header';
import { KBQ_TAB_ACTION } from './tab-action.directive';
import { KbqTabLink } from './tab-link';
import { KBQ_TAB_NAV_BAR } from './tab-nav-bar.token';

// Increasing integer for generating unique ids for tab nav components.
let nextUniqueId = 0;

/** Corresponds to `--kbq-tabs-size-tab-item-padding-horizontal` on text tabs in underlined mode. */
const TAB_PADDING = 12;

/**
 * Navigation component matching the styles of the tab group header.
 */
@Component({
    selector: '[kbqTabNavBar], [kbq-tab-nav-bar]',
    imports: [
        KbqIconModule,
        CdkObserveContent,
        KbqScrollbarViewport
    ],
    templateUrl: './tab-nav-bar.html',
    styleUrls: [
        './tab-nav-bar.scss',
        './tabs-tokens.scss',
        './tab-link.scss'
    ],
    providers: [{ provide: KBQ_TAB_NAV_BAR, useExisting: KbqTabNavBar }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-tab-nav-bar',
        '[class.kbq-tab-nav-bar_filled]': '!transparent()',
        '[class.kbq-tab-nav-bar_transparent]': 'transparent()',
        '[class.kbq-tab-nav-bar_on-background]': '!onSurface()',
        '[class.kbq-tab-nav-bar_on-surface]': 'onSurface()',
        '[class.kbq-tab-header_underlined]': 'underlined()',
        '[class.kbq-tab-group_vertical]': 'vertical',
        '[class.kbq-tab-header__pagination-controls_enabled]': 'showPaginationControls',
        '[class.kbq-tab-header_rtl]': "getLayoutDirection() == 'rtl'",
        '[attr.role]': 'role',
        '[attr.aria-orientation]': 'ariaOrientation'
    },
    exportAs: 'kbqTabNavBar'
})
export class KbqTabNavBar extends KbqPaginatedTabHeader implements AfterContentInit {
    private readonly isBrowser = inject(Platform).isBrowser;

    /** Whether the nav bar background should be transparent. */
    readonly transparent = input<boolean, unknown>(false, { transform: booleanAttribute });
    readonly onSurface = input<boolean, unknown>(false, { transform: booleanAttribute });

    /** Whether the nav bar should be underlined. */
    readonly underlined = input<boolean, unknown>(false, { transform: booleanAttribute });

    /**
     * Associated tab panel controlled by the nav bar.
     */
    readonly tabNavPanel = input<KbqTabNavPanel>();

    private readonly tabListContainerQuery = viewChild.required<ElementRef>('tabListContainer');
    private readonly scrollbarViewportQuery = viewChild.required('tabListContainer', { read: KbqScrollbarViewport });
    private readonly tabListQuery = viewChild.required<ElementRef>('tabList');
    private readonly nextPaginatorQuery = viewChild.required<ElementRef<HTMLElement>>('nextPaginator');
    private readonly previousPaginatorQuery = viewChild.required<ElementRef<HTMLElement>>('previousPaginator');
    private readonly itemsQuery = contentChildren(
        forwardRef(() => KbqTabLink),
        { descendants: true }
    );
    private readonly linkTabActionsQuery = contentChildren(KBQ_TAB_ACTION, { descendants: true });

    private readonly itemsList = kbqQueryListFrom(this.itemsQuery);

    /** `activeTabDisabled` as this view last rendered it: a link's `disabled` input gives this view no notice. */
    private checkedActiveTabDisabled = false;

    /** The scroll container of the tab links. */
    get tabListContainer(): ElementRef {
        return this.tabListContainerQuery();
    }

    protected get scrollbarViewport(): KbqScrollbarViewport {
        return this.scrollbarViewportQuery();
    }

    /** The element that holds the tab links. */
    get tabList(): ElementRef {
        return this.tabListQuery();
    }

    /** The pagination arrow towards the end of the tab list. */
    get nextPaginator(): ElementRef<HTMLElement> {
        return this.nextPaginatorQuery();
    }

    /** The pagination arrow towards the beginning of the tab list. */
    get previousPaginator(): ElementRef<HTMLElement> {
        return this.previousPaginatorQuery();
    }

    /** The tab links of the nav bar. */
    get items(): QueryList<KbqTabLink> {
        return this.itemsList();
    }

    get role(): string | null {
        if (!this.tabNavPanel()) {
            return this.elementRef.nativeElement.getAttribute('role');
        }

        if (this.hasTabActionSlots()) {
            return null;
        }

        return 'tablist';
    }

    /** Tab ids for a visually hidden tablist when action buttons cannot sit inside it. */
    protected get tablistOwnedTabIds(): string | null {
        if (!this.tabNavPanel() || !this.hasTabActionSlots()) {
            return null;
        }

        const ids = this.items
            .map((item) => item.elementRef.nativeElement.querySelector('[role="tab"]')?.id)
            .filter((id): id is string => !!id);

        return ids.length ? ids.join(' ') : null;
    }

    protected get detachedTablist(): boolean {
        return !!this.tablistOwnedTabIds;
    }

    /**
     * Vertical tablists are walked with ↑/↓ — ←/→ do nothing — so the orientation has to be announced.
     * `aria-orientation` is only meaningful on a role that supports it, hence nothing without a panel.
     */
    protected get ariaOrientation(): string | null {
        return this.role === 'tablist' && this.vertical ? 'vertical' : null;
    }

    protected get activeTabOffsetWidth(): number | undefined {
        if (!this.isBrowser) return undefined;

        const width = this.items.get(this.selectedIndex)?.elementRef?.nativeElement?.offsetWidth;

        if (!width) return width;

        return width - TAB_PADDING * 2;
    }

    protected get activeTabOffsetLeft(): number | undefined {
        if (!this.isBrowser) return undefined;

        const left = this.items.get(this.selectedIndex)?.elementRef?.nativeElement?.offsetLeft;

        if (isUndefined(left)) return left;

        return left + TAB_PADDING;
    }

    protected get activeTabDisabled(): boolean {
        return !!this.items.get(this.selectedIndex)?.disabled;
    }

    override ngAfterContentInit() {
        // We need this to run before the `changes` subscription in parent to ensure that the `selectedIndex` is
        // up-to-date by the time the `KbqPaginatedTabHeader` starts looking for it.
        this.items.changes.pipe(startWith(null), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            this.updateActiveLink();
        });

        super.ngAfterContentInit();
    }

    override ngAfterContentChecked(): void {
        super.ngAfterContentChecked();

        const activeTabDisabled = this.activeTabDisabled;

        if (activeTabDisabled !== this.checkedActiveTabDisabled) {
            this.checkedActiveTabDisabled = activeTabDisabled;
            this.changeDetectorRef.markForCheck();
        }
    }

    /** @docs-private */
    hasDetachedTablist(): boolean {
        return this.detachedTablist;
    }

    private hasTabActionSlots(): boolean {
        return this.linkTabActionsQuery().length > 0;
    }

    protected itemSelected() {}

    /** Notifies the component that the active link has been changed. */
    updateActiveLink(): void {
        if (!this.items) {
            return;
        }

        const items = this.items.toArray();

        for (const [i, item] of items.entries()) {
            if (item.active) {
                this.selectedIndex = i;
                // Also marks the ancestors, whose check runs `ngAfterContentChecked` and scrolls to the link.
                this.changeDetectorRef.markForCheck();

                const tabNavPanel = this.tabNavPanel();

                if (tabNavPanel) {
                    const tabId =
                        item.elementRef.nativeElement.querySelector<HTMLElement>('[role="tab"]')?.id ?? item.id;

                    tabNavPanel.activeTabId = tabId;
                }

                return;
            }
        }

        // The ink bar should hide itself if no items are active.
        this.selectedIndex = -1;
    }
}

export { KbqTabLink } from './tab-link';

/**
 * Tab panel component associated with KbqTabNav.
 */
@Directive({
    selector: '[kbqTabNavPanel]',
    host: {
        class: 'kbq-tab-nav-panel',

        '[attr.id]': 'id()',
        '[attr.aria-labelledby]': 'activeTabId',

        role: 'tabpanel'
    },
    exportAs: 'kbqTabNavPanel'
})
export class KbqTabNavPanel {
    /** Unique id for the tab panel. */
    readonly id = input(`kbq-tab-nav-panel-${nextUniqueId++}`);

    /** Id of the active tab in the nav bar. */
    activeTabId?: string;
}
