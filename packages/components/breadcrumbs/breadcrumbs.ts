import { NgTemplateOutlet } from '@angular/common';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    contentChildren,
    Directive,
    forwardRef,
    inject,
    InjectionToken,
    input,
    type OnInit,
    type Provider,
    TemplateRef,
    viewChild,
    viewChildren,
    ViewEncapsulation
} from '@angular/core';
import { outputToObservable, takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, merge, skip, switchMap } from 'rxjs';
import { KbqButton, KbqButtonModule, KbqButtonStyles } from '@koobiq/components/button';
import {
    KBQ_A11Y_LOCALE_CONFIGURATION,
    KbqComponentColors,
    type KbqDefaultSizes,
    kbqInjectNativeElement,
    KbqLocaleOverridesDirective,
    PopUpPlacements
} from '@koobiq/components/core';
import { KbqDropdownModule, KbqDropdownTrigger } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import {
    KbqOverflowItem,
    KbqOverflowItems,
    KbqOverflowItemsModule,
    KbqOverflowItemsResult
} from '@koobiq/components/overflow-items';
import { KbqTitleModule } from '@koobiq/components/title';
import type { KbqBreadcrumbsConfiguration, KbqBreadcrumbsWrapMode } from './breadcrumbs.types';
import { RdxRovingFocusGroupDirective } from './roving-focus-group.directive';
import { RdxRovingFocusItemDirective } from './roving-focus-item.directive';

const KBQ_BREADCRUMBS_DEFAULT_CONFIGURATION: KbqBreadcrumbsConfiguration = {
    max: 4,
    size: 'normal',
    firstItemNegativeMargin: true,
    wrapMode: 'auto'
};

/** Breadcrumbs options global configuration provider. */
export const KBQ_BREADCRUMBS_CONFIGURATION = new InjectionToken<KbqBreadcrumbsConfiguration>(
    'KBQ_BREADCRUMBS_CONFIGURATION',
    { factory: () => KBQ_BREADCRUMBS_DEFAULT_CONFIGURATION }
);

/** Utility provider for `KBQ_BREADCRUMBS_CONFIGURATION`. */
export const kbqBreadcrumbsConfigurationProvider = (configuration: Partial<KbqBreadcrumbsConfiguration>): Provider => ({
    provide: KBQ_BREADCRUMBS_CONFIGURATION,
    useValue: { ...KBQ_BREADCRUMBS_DEFAULT_CONFIGURATION, ...configuration }
});

@Directive({
    selector: 'ng-template[kbqBreadcrumbsSeparator]',
    host: {
        class: 'kbq-breadcrumbs-separator'
    }
})
export class KbqBreadcrumbsSeparator {
    // TODO: the library reads the template with `{ read: TemplateRef }`; kept as public API at the DS-2196 review.
    readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * Directive to style and configure buttons used as breadcrumb items.
 * - Takes part in the roving focus of `KbqBreadcrumbs`: the arrow keys move between the items.
 * - Optionally injects `KbqButton` to customize its style for breadcrumb usage.
 * - Sets `type="button"` on a `<button>` host, so a breadcrumb never submits a surrounding form.
 */
@Directive({
    selector: '[kbq-button][kbqBreadcrumb]',
    host: {
        class: 'kbq-breadcrumb-item',
        '[attr.type]': 'element.nodeName === "BUTTON" ? "button" : null'
    },
    hostDirectives: [
        {
            directive: RdxRovingFocusItemDirective,
            inputs: ['focusable']
        }
    ]
})
export class KbqBreadcrumbButton implements OnInit {
    private readonly button = inject(KbqButton, { optional: true, self: true });
    protected readonly element = kbqInjectNativeElement();

    ngOnInit() {
        // Applied through the seams that yield to the consumer: writing `color`/`kbqStyle` directly marks
        // the value as owned by the button, which overwrites a binding the consumer authored and opts the
        // button out of a surrounding `KbqButtonGroupRoot` for good.
        this.button?.setKbqStyleFromGroup(KbqButtonStyles.Transparent);
        this.button?.setColorFromGroup(KbqComponentColors.Contrast);
    }
}

/**
 * Directive provides a way to define a custom template for breadcrumb rendering, leveraging TemplateRef
 *
 */
@Directive({
    selector: '[kbqBreadcrumbView]'
})
export class KbqBreadcrumbView {
    // TODO: the library reads the template with `{ read: TemplateRef }`; kept as public API at the DS-2196 review.
    readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * Component represents an individual breadcrumb item with optional support for router navigation and styling.
 */
@Component({
    selector: 'kbq-breadcrumb-item',
    template: `
        <ng-content />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class KbqBreadcrumbItem {
    /**
     * An optional `RouterLink` instance for navigating to a specific route.
     * Injected from the host element, if available and projecting to the hidden breadcrumb item in dropdown.
     */
    readonly routerLink = inject(RouterLink, { optional: true, host: true });

    /**
     * The text displayed for the breadcrumb item.
     * This text will be shown if breadcrumb item is hidden in dropdown.
     */
    readonly text = input<string>('');

    /**
     * Indicates whether the breadcrumb item is disabled.
     */
    readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

    /**
     * Indicates whether the breadcrumb item is the current/active item, which the trail exposes as
     * `aria-current="page"`. The last item of a trail is current regardless of this input.
     */
    readonly current = input<boolean, unknown>(false, { transform: booleanAttribute });

    /**
     * Template of this item as a row of the collapsed-items dropdown.
     * When unset, the dropdown uses `customTemplateRef`, then `text`.
     * Defaults to `undefined`.
     */
    readonly dropdownItemTemplate = input<TemplateRef<unknown> | undefined>();

    /**
     * A reference to a custom template provided for the breadcrumb item content.
     * The template can be used to override the default appearance of the breadcrumb.
     */
    readonly customTemplateRef = contentChild<KbqBreadcrumbView, TemplateRef<unknown>>(KbqBreadcrumbView, {
        read: TemplateRef
    });
}

@Component({
    selector: 'kbq-breadcrumbs,[kbq-breadcrumbs]',
    imports: [
        NgTemplateOutlet,
        RouterLink,
        KbqIconModule,
        KbqButtonModule,
        KbqDropdownModule,
        KbqBreadcrumbButton,
        KbqTitleModule,
        KbqOverflowItemsModule
    ],
    templateUrl: './breadcrumbs.html',
    styleUrls: ['./breadcrumbs.scss', './breadcrumbs-tokens.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-breadcrumbs',
        '[class.kbq-breadcrumbs_compact]': 'size() === "compact"',
        '[class.kbq-breadcrumbs_normal]': 'size() === "normal"',
        '[class.kbq-breadcrumbs_big]': 'size() === "big"',
        '[class.kbq-breadcrumbs_wrap]': 'wrapMode() === "wrap"',
        '[class.kbq-breadcrumbs_first-item-negative-margin]': 'firstItemNegativeMargin()',
        '[class.kbq-disabled]': 'disabled()',
        '[attr.role]': 'hostRole',
        '[attr.aria-label]': 'resolvedAriaLabel()'
    },
    hostDirectives: [
        {
            directive: RdxRovingFocusGroupDirective,
            inputs: ['dir', 'loop']
        },
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ]
})
export class KbqBreadcrumbs {
    protected readonly configuration = inject(KBQ_BREADCRUMBS_CONFIGURATION);

    /** Accessible names of the landmark itself and of the icon-only button revealing the collapsed items. */
    protected readonly a11yLocaleConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'a11y',
        KBQ_A11Y_LOCALE_CONFIGURATION
    );

    /**
     * `<nav>` is a landmark already, so the role is written only onto the other host forms. Resolved once:
     * the tag name of a host element never changes.
     */
    protected readonly hostRole = kbqInjectNativeElement().tagName === 'NAV' ? null : 'navigation';

    /**
     * Accessible name of the navigation landmark. Set it whenever a page renders more than one trail, so
     * assistive technology can tell them apart. Left unset, the name comes from the active locale.
     */
    readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

    /**
     * Determines if a negative margin should be applied to the first breadcrumb item. The default comes from
     * {@link KbqBreadcrumbsConfiguration}.
     */
    readonly firstItemNegativeMargin = input<boolean, unknown>(this.configuration.firstItemNegativeMargin, {
        transform: booleanAttribute
    });

    /**
     * Size of the breadcrumbs. Affects font size.
     * Default value is taken from the global configuration.
     */
    readonly size = input<KbqDefaultSizes>(this.configuration.size);

    /**
     * Maximum number of visible breadcrumb items.
     * Remaining items are collapsed into a dropdown if the total exceeds this value.
     * Default value is taken from the global configuration.
     */
    readonly max = input<number | null>(this.configuration.max);

    /**
     * Indicates whether the breadcrumbs are disabled.
     * When disabled, every item and the expand button stop navigating and leave the tab order.
     */
    readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

    /**
     * Wrapping behavior of the breadcrumb items.
     */
    readonly wrapMode = input<KbqBreadcrumbsWrapMode>(this.configuration.wrapMode);

    protected readonly separator = contentChild<KbqBreadcrumbsSeparator, TemplateRef<unknown>>(
        KbqBreadcrumbsSeparator,
        { read: TemplateRef }
    );
    protected readonly items = contentChildren<KbqBreadcrumbItem>(forwardRef(() => KbqBreadcrumbItem));
    private readonly resultDropdownTrigger = viewChild('breadcrumbsResult', { read: KbqDropdownTrigger });
    private readonly result = viewChild(KbqOverflowItemsResult);
    private readonly overflowItems = viewChildren<KbqOverflowItem>(forwardRef(() => KbqOverflowItem));
    private readonly overflowItemsDir = viewChild(KbqOverflowItems);

    private readonly maxHiddenItems = new Set<KbqOverflowItem>();

    /**
     * Ensures at least minimum number of breadcrumb items are shown.
     */
    protected readonly minVisibleItems = 2;
    protected readonly KbqComponentColors = KbqComponentColors;
    protected readonly PopUpPlacements = PopUpPlacements;

    /** Consumer-authored name of the landmark, falling back to the active locale. */
    protected readonly resolvedAriaLabel = computed(
        () => this.ariaLabel() ?? this.a11yLocaleConfiguration().breadcrumbs
    );

    /** @docs-private */
    protected readonly itemsExcludingEdges = computed(() => this.items().slice(1, -1));
    protected readonly hiddenItemIDs = computed(
        () =>
            new Set(
                this.overflowItems()
                    .filter((item) => item.hidden())
                    .map((item) => item.id())
            )
    );

    /** @docs-private */
    protected readonly maxVisibleItems = computed((): number | null => {
        const max = this.max();
        const count = this.items().length;

        if (max === null || max >= count || max < this.minVisibleItems) return null;

        return max - 1;
    });

    constructor() {
        const group = inject(RdxRovingFocusGroupDirective, { self: true });

        group.orientation = 'horizontal';

        merge(
            toObservable(this.overflowItemsDir).pipe(
                switchMap((dir) => (dir ? outputToObservable(dir.changes) : EMPTY))
            ),
            toObservable(this.max).pipe(skip(1))
        )
            .pipe(takeUntilDestroyed())
            .subscribe(() => this.enforceMaxVisible());
    }

    private enforceMaxVisible(): void {
        const max = this.maxVisibleItems();
        const items = this.overflowItems();
        const result = this.result();
        const overflowHiddenIds = this.overflowItemsDir()?.hiddenItemIDs() ?? new Set();

        this.maxHiddenItems.forEach((item) => {
            if (!overflowHiddenIds.has(item.id())) {
                item.show();
            }
        });
        this.maxHiddenItems.clear();

        const allVisibleItems = items
            .map((item, index) => ({ item, order: item.order() ?? index }))
            .filter(({ item }) => !item.hidden());

        const extraToHide = max === null ? 0 : allVisibleItems.length - max;

        const hideResultIfAllVisible = () => {
            if (allVisibleItems.length === items.length) {
                result?.hide();
                this.resultDropdownTrigger()?.close();
            }
        };

        if (extraToHide <= 0) {
            hideResultIfAllVisible();

            return;
        }

        const hideable = allVisibleItems
            .filter(({ item }) => !item.alwaysVisible())
            .sort((a, b) => a.order - b.order)
            .map(({ item }) => item);

        for (const item of hideable.slice(0, extraToHide)) {
            item.hide();
            this.maxHiddenItems.add(item);
            result?.show();
        }
    }
}
