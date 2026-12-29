import { CdkMonitorFocus, FocusMonitor, InputModalityDetector, InteractivityChecker } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { type ListRange, SelectionModel } from '@angular/cdk/collections';
import {
    BACKSPACE,
    DELETE,
    DOWN_ARROW,
    END,
    ENTER,
    ESCAPE,
    hasModifierKey,
    HOME,
    LEFT_ARROW,
    PAGE_DOWN,
    PAGE_UP,
    RIGHT_ARROW,
    SPACE,
    TAB,
    UP_ARROW
} from '@angular/cdk/keycodes';
import {
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    type ConnectedPosition,
    OverlayContainer,
    type ScrollStrategy
} from '@angular/cdk/overlay';
import { _getEventTarget, _getFocusedElementPierceShadowDom, Platform } from '@angular/cdk/platform';
import { CdkVirtualForOf, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { NgTemplateOutlet } from '@angular/common';
import {
    type AfterContentChecked,
    type AfterContentInit,
    afterNextRender,
    afterRenderEffect,
    type AfterRenderRef,
    type AfterViewChecked,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    computed,
    contentChild,
    contentChildren,
    DestroyRef,
    type DoCheck,
    effect,
    ElementRef,
    EventEmitter,
    inject,
    InjectionToken,
    Injector,
    input,
    linkedSignal,
    NgZone,
    numberAttribute,
    type OnDestroy,
    type OnInit,
    output,
    type Provider,
    QueryList,
    signal,
    TemplateRef,
    untracked,
    viewChild,
    viewChildren,
    ViewEncapsulation
} from '@angular/core';
import { outputFromObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type ControlValueAccessor, FormGroupDirective, NgControl, NgForm } from '@angular/forms';
import {
    auditTime,
    BehaviorSubject,
    debounceTime,
    defer,
    delay,
    distinctUntilChanged,
    EMPTY,
    filter,
    fromEvent,
    map,
    merge,
    type Observable,
    startWith,
    Subject,
    Subscription,
    switchMap,
    take,
    takeUntil,
    tap
} from 'rxjs';
import {
    ActiveDescendantKeyManager,
    type CanUpdateErrorState,
    defaultOffsetY,
    ErrorStateMatcher,
    getKbqSelectDynamicMultipleError,
    getKbqSelectNonArrayValueError,
    getKbqSelectNonFunctionValueError,
    getSelectAllState,
    isInput,
    isSelectAll,
    KBQ_A11Y_LOCALE_CONFIGURATION,
    KBQ_CONNECTED_OVERLAY_ABOVE_CLASS,
    KBQ_CONNECTED_OVERLAY_BELOW_CLASS,
    KBQ_OPTION_PARENT_COMPONENT,
    KBQ_OVERLAY_LAYERS,
    KBQ_PANEL_DEFAULT_MIN_WIDTH,
    KBQ_PARENT_POPUP,
    KBQ_SELECT_LOCALE_CONFIGURATION,
    KBQ_SELECT_SCROLL_STRATEGY,
    KBQ_SELECT_SEARCH_POPUP,
    KbqAbstractSelect,
    kbqAnimationsDisabled,
    KbqComponentColors,
    kbqConnectedOverlayExit,
    KbqErrorStateTracker,
    kbqGetElementHeight,
    KbqLocaleOverridesDirective,
    kbqOnOptionValueChanges,
    KbqOptgroup,
    KbqOption,
    type KbqOptionBase,
    type KbqOptionParentComponent,
    type KbqOptionSelectionChange,
    type KbqPanelMaxHeight,
    type KbqPanelMaxWidth,
    type KbqPanelMinWidth,
    type KbqPanelWidth,
    KbqPseudoCheckbox,
    type KbqPseudoCheckboxState,
    kbqQueryListFrom,
    kbqResolvePanelMaxHeightToken,
    type KbqSearchFieldPopup,
    type KbqSelectAllAdapter,
    KbqSelectAllEvent,
    kbqSelectAllHandlerTransform,
    kbqSelectedOptionsMatchValues,
    KbqSelectFooter,
    kbqSelectionCoversValues,
    KbqSelectMatcher,
    KbqSelectSearch,
    KbqSelectSearchEmptyResult,
    KbqSelectTrigger,
    type KbqSelectTriggerBridge,
    KbqSelectTriggerBridgeHost,
    type KbqSiblingPopup,
    kbqSiblingPopupProvider,
    KbqTestId,
    KbqVirtualOption,
    runClearPredicate,
    runCompareWith,
    shouldSelectSearchText,
    toggleSelectAll
} from '@koobiq/components/core';
import {
    KBQ_FORM_FIELD,
    KbqCleaner,
    kbqCleanerFactoryProvider,
    KbqFormFieldControl
} from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KBQ_SCROLLBAR_OPTIONS, type KbqScrollbarMode, KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { KbqTag, KbqTagRemove } from '@koobiq/components/tags';
import { KbqSelectHiddenItemsMeasurer } from './hidden-items-measurer';

let nextUniqueId = 0;

/** Marks a footer control the consumer has disabled without the `disabled` attribute, which an `a` cannot carry. */
const FOOTER_DISABLED_CLASS = 'kbq-disabled';

const SCROLLED_TO_BOTTOM_THROTTLE_TIME = 100;

const defaultCompareWith = (o1: any, o2: any) => o1 === o2;

/** Change event object that is emitted when the select value has changed. */
export class KbqSelectChange {
    constructor(
        public source: KbqSelect,
        public value: any
    ) {}
}

/** Options for the `kbq-select` that can be configured using the `KBQ_SELECT_OPTIONS` injection token. */
export type KbqSelectOptions = Partial<{
    /**
     * Whether option text wraps onto multiple lines. When `panelWidth` is nullish, the panel matches the trigger
     * width; an explicit `panelWidth` takes precedence. Not supported with `cdk-virtual-scroll-viewport`: the panel
     * modifier and automatic width fallback are not applied. Defaults to `false`.
     */
    multilineOptions: boolean;

    /**
     * Width of the panel. If set to `auto`, the panel will match the trigger width.
     * If set to null or an empty string, the panel will grow to match the longest option's text.
     */
    panelWidth: KbqPanelWidth;

    /**
     * Minimum width of the panel. If minWidth is larger than window width or property set to null, it will be ignored.
     */
    panelMinWidth: KbqPanelMinWidth;

    /**
     * Maximum width of the panel. Caps growth by content only — it never overrides the trigger width or an
     * explicit `panelWidth`. If null, the `--kbq-panel-size-width-max` token applies.
     */
    panelMaxWidth: KbqPanelMaxWidth;

    /**
     * Maximum height of the panel's scrollable option list. Does not include the search field or the
     * footer. If null, the `--kbq-select-panel-size-max-height` token applies.
     */
    panelMaxHeight: KbqPanelMaxHeight;

    /**
     * Whether to enable hiding search by default if options is less than minimum.
     *
     * - `'auto'` uses {@link KBQ_SELECT_SEARCH_MIN_OPTIONS_THRESHOLD} as min value.
     * - number - will enables search hiding and uses value as min.
     */
    searchMinOptionsThreshold: 'auto' | number;

    /**
     * Decides which selected options the projected `KbqCleaner` removes. Disabled options are kept when
     * this is not set. Overridden per instance by the `clearPredicate` attribute.
     */
    clearPredicate: (option: KbqOptionBase) => boolean;
}>;

/** Injection token that can be used to provide the default options for the `kbq-select`. */
export const KBQ_SELECT_OPTIONS = new InjectionToken<KbqSelectOptions>('KBQ_SELECT_OPTIONS');

/** Utility provider for `KBQ_SELECT_OPTIONS`. */
export const kbqSelectOptionsProvider = (options: KbqSelectOptions): Provider => {
    return {
        provide: KBQ_SELECT_OPTIONS,
        useValue: options
    };
};

/** Delay in milliseconds before displaying a result when there are no options. */
export const delayBeforeDisplayingResultWithoutOptions = 101;
/** Minimum time in milliseconds to display the loading state. */
export const minimumTimeToDisplayLoading = 300;

@Component({
    selector: 'kbq-select',
    imports: [
        CdkOverlayOrigin,
        KbqTag,
        KbqTagRemove,
        NgTemplateOutlet,
        CdkMonitorFocus,
        CdkConnectedOverlay,
        KbqIconModule,
        KbqOption,
        KbqPseudoCheckbox,
        KbqScrollbarViewport,
        KbqTestId
    ],
    templateUrl: './select.html',
    styleUrls: ['./select.scss', './select-tokens.scss'],
    providers: [
        { provide: KbqFormFieldControl, useExisting: KbqSelect },
        kbqCleanerFactoryProvider(() => {
            const select = inject(KbqSelect);

            return {
                get control() {
                    return select;
                },
                clearByEscape: false,
                clear: () => select.clear(),
                canClear: () => select.canClear
            };
        }),
        { provide: KBQ_OPTION_PARENT_COMPONENT, useExisting: KbqSelect },
        { provide: KBQ_SELECT_SEARCH_POPUP, useFactory: () => inject(KbqSelect).searchFieldPopup },
        { provide: KBQ_PARENT_POPUP, useExisting: KbqSelect },
        kbqSiblingPopupProvider(KbqSelect),
        KbqSelectHiddenItemsMeasurer
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        '[attr.id]': 'id()',
        '[attr.tabindex]': 'tabIndex',
        '[attr.disabled]': 'disabledAttribute()',
        // The select is not a native control, so its role, states and the relationship with the panel it
        // owns have to be exposed explicitly — unless delegated to a focusable projected trigger.
        '[attr.role]': 'hasDelegatedTrigger() ? null : "combobox"',
        '[attr.aria-haspopup]': 'hasDelegatedTrigger() ? null : "listbox"',
        '[attr.aria-expanded]': 'hasDelegatedTrigger() ? null : panelOpen',
        '[attr.aria-controls]': 'hasDelegatedTrigger() ? null : hostAriaControls()',
        '[attr.aria-labelledby]': 'hasDelegatedTrigger() ? null : ariaLabelledby',
        '[attr.aria-label]': 'hasDelegatedTrigger() ? null : resolvedAriaLabel',
        '[attr.aria-invalid]': 'hasDelegatedTrigger() ? null : errorState()',
        '[attr.aria-required]': 'hasDelegatedTrigger() ? null : required()',
        '[attr.aria-disabled]': 'hasDelegatedTrigger() ? null : disabled()',
        class: 'kbq-select',
        '[class.kbq-active]': 'panelOpen',
        '[class.kbq-select_multiple]': 'multiple',
        '[class.kbq-select_multiline]': 'multiline()',
        '[class.kbq-disabled]': 'disabledClass()',
        '[class.kbq-invalid]': 'invalidClass()',
        '(click)': 'toggle()',
        '(keydown)': 'handleKeydown($event)',
        '(focus)': 'onFocus()',
        '(blur)': 'onBlur()'
    },
    hostDirectives: [
        KbqSelectTriggerBridgeHost,
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqSelect'
})
export class KbqSelect
    extends KbqAbstractSelect
    implements
        AfterViewChecked,
        AfterContentChecked,
        AfterContentInit,
        OnDestroy,
        OnInit,
        DoCheck,
        ControlValueAccessor,
        KbqFormFieldControl<any>,
        CanUpdateErrorState,
        KbqSiblingPopup,
        KbqOptionParentComponent
{
    private readonly _changeDetectorRef = inject(ChangeDetectorRef);
    private readonly _ngZone = inject(NgZone);
    private readonly injector = inject(Injector);
    private readonly hiddenItemsMeasurer = inject(KbqSelectHiddenItemsMeasurer);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly inputModalityDetector = inject(InputModalityDetector);
    private readonly interactivityChecker = inject(InteractivityChecker);
    defaultErrorStateMatcher = inject(ErrorStateMatcher);
    elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private overlayContainer = inject(OverlayContainer);
    private readonly overlayLayers = inject(KBQ_OVERLAY_LAYERS);
    private readonly _dir = inject(Directionality, { optional: true });
    parentForm = inject(NgForm, { optional: true });
    parentFormGroup = inject(FormGroupDirective, { optional: true });
    private readonly parentFormField = inject(KBQ_FORM_FIELD, { host: true, optional: true })!;
    ngControl = inject(NgControl, { self: true, optional: true });
    private readonly scrollStrategyFactory = inject(KBQ_SELECT_SCROLL_STRATEGY);
    private readonly carrier = inject(KbqLocaleOverridesDirective, { self: true });
    private readonly triggerBridgeHost = inject(KbqSelectTriggerBridgeHost, { self: true });

    private readonly animationsDisabled = kbqAnimationsDisabled();
    private readonly overlayExit = kbqConnectedOverlayExit();

    /** Localized strings of the select, following the active locale. */
    private readonly localeConfiguration = this.carrier.read('select', KBQ_SELECT_LOCALE_CONFIGURATION);

    /** @docs-private */
    protected readonly destroyRef = inject(DestroyRef);
    protected readonly isBrowser = inject(Platform).isBrowser;
    protected readonly defaultOptions = inject(KBQ_SELECT_OPTIONS, { optional: true });
    private readonly scrollbarOptions = inject(KBQ_SCROLLBAR_OPTIONS);

    private readonly errorStateTracker = new KbqErrorStateTracker(
        this.defaultErrorStateMatcher,
        this.ngControl,
        this.parentFormGroup,
        this.parentForm
    );
    private readonly hiddenItemsCount = signal(0);

    /** Whether the component is in an error state. */
    readonly errorState = this.errorStateTracker.errorState;

    /** A name for this control that can be used by `kbq-form-field`. */
    controlType = 'select';

    /**
     * A `kbq-select` is not a native labelable element, so the form-field's `<label for>` cannot
     * associate with it. The select is named through `aria-labelledby` instead.
     */
    readonly isNativeLabelSupported = false;

    /** Number of the selected items that do not fit into the trigger. */
    readonly hiddenItems = this.hiddenItemsCount.asReadonly();

    /**
     * How many of the rendered tags stay on the trigger's single line.
     *
     * `null` while the answer is unknown — the trigger has not been measured yet, or the measurement found
     * no tag on the first line at all, which a laid-out trigger never does and so means there was no layout
     * to measure. Both cases leave every tag treated as visible.
     */
    private readonly visibleTriggerItems = signal<number | null>(null);

    /** Whether the selection is being set to a written value, which is no selection of the user. */
    private writingValue = false;

    /**
     * Detached copies of the selected options, captured while the option was still rendered.
     * `cdk-virtual-scroll` recycles option views, so a `KbqOption` kept in `selectionModel` can
     * silently start carrying another item's value and label — the copy preserves the original ones.
     */
    private readonly selectedOptionCopies = new WeakMap<KbqOptionBase, KbqVirtualOption>();
    private panelRender?: AfterRenderRef;

    /** The last measured value for the trigger's client bounding rect, or `undefined` until the panel first opens. */
    protected triggerRect: DOMRect | undefined;

    /** The cached font-size of the trigger element in pixels. */
    triggerFontSize = 0;

    /**
     * Deals with the selection logic. Manages selected options and their states. Created in `ngOnInit`, with the
     * multiplicity of the first `multiple` binding.
     */
    selectionModel: SelectionModel<KbqOptionBase> | undefined;

    /** Previously selected options before the current selection was made. */
    previousSelectionModelSelected: KbqOptionBase[] = [];

    /** Manages keyboard events for options in the panel. Configured once the content is initialized. */
    keyManager: ActiveDescendantKeyManager<KbqOption>;

    /** The value of the select panel's transform-origin property. */
    transformOrigin: string = 'top';

    /** Emits once the panel has rendered (`'showing'`) or has been removed (`'void'`). */
    panelDoneAnimatingStream = new Subject<string>();

    /** Strategy that will be used to handle scrolling while the select panel is open. */
    scrollStrategy: ScrollStrategy = this.scrollStrategyFactory();

    /**
     * Trigger - is a clickable field to open select dropdown panel
     */
    readonly trigger = viewChild<ElementRef>('trigger');

    /** Reference to the overlay panel element. */
    readonly panel = viewChild<ElementRef>('panel');

    /** Reference to the container element that holds the options. */
    readonly optionsContainer = viewChild.required<ElementRef>('optionsContainer');
    private readonly scrollbarViewport = viewChild(KbqScrollbarViewport);

    // Virtual scroll projects its own viewport, which is the actual scrolling element.
    private readonly projectedScrollbarViewport = contentChild(KbqScrollbarViewport, { descendants: true });

    /** Reference to the built-in "select all" row, rendered only while `selectAll` is on. */
    readonly selectAllOption = viewChild(KbqOption);
    private readonly overlayDirQuery = viewChild(CdkConnectedOverlay);

    /** Reference to the optional footer element in the panel. */
    readonly footer = contentChild(KbqSelectFooter, { read: ElementRef });

    /** Reference to the CDK virtual scroll directive for virtual scrolling support. */
    readonly cdkVirtualForOf = contentChild(CdkVirtualForOf);

    /** Reference to the CDK virtual scroll viewport for tracking scroll position in virtual mode. */
    readonly virtualScrollViewport = contentChild(CdkVirtualScrollViewport);
    private readonly tagsQuery = viewChildren(KbqTag);

    /** User-supplied override of the trigger element for custom rendering. */
    readonly customTrigger = contentChild(KbqSelectTrigger);
    private readonly customTriggerElement = contentChild(KbqSelectTrigger, { read: ElementRef });

    /** User-supplied matcher component for custom value matching logic. */
    readonly customMatcher = contentChild(KbqSelectMatcher);
    private readonly customMatcherElement = contentChild(KbqSelectMatcher, { read: ElementRef });

    /** Custom template reference for rendering tag content. */
    readonly customTagTemplateRef = contentChild('kbqSelectTagContent', { read: TemplateRef });

    /**
     * Reference to the optional cleaner element for clearing selection.
     *
     * @docs-private
     */
    readonly cleaner = contentChild(KbqCleaner, { descendants: false });
    private readonly optionsQuery = contentChildren(KbqOption, { descendants: true });

    /** All of the defined groups of options. */
    readonly optionGroups = contentChildren(KbqOptgroup);

    /** Reference to the optional search component. */
    readonly search = contentChild(KbqSelectSearch);

    /** Reference to the optional empty search result component. */
    readonly searchEmpty = contentChild(KbqSelectSearchEmptyResult);

    private readonly tagsList = kbqQueryListFrom(this.tagsQuery);
    private readonly optionsList = kbqQueryListFrom(this.optionsQuery);

    /** Whether `ngAfterContentInit` has run. The options are not settled before that, so nothing reads them. */
    private contentReady = false;

    /** Whether a deferred {@link initializeSelection} pass is already queued for this microtask turn. */
    private pendingSelectionInit = false;

    /**
     * Minimum space to keep between the overlay and the viewport edge.
     * At least `defaultOffsetY` so CDK's fit check — which runs before the `kbq-connected-overlay_below/_above`
     * gap padding is applied to the pane — stays conservative enough to absorb that padding instead of
     * letting the panel overflow the viewport by the size of the gap.
     */
    protected readonly viewportMargin = defaultOffsetY;

    /**
     * Opens the panel below the trigger, falling back to above it when it does not fit.
     *
     * A third position is appended at runtime by `updatePanelAnchor`: a multiline trigger that has grown
     * taller than the panel gets it anchored to its first row and drawn over the rest of it.
     */
    positions: ConnectedPosition[] = [
        {
            originX: 'start',
            originY: 'bottom',
            overlayX: 'start',
            overlayY: 'top',
            panelClass: KBQ_CONNECTED_OVERLAY_BELOW_CLASS
        },
        {
            originX: 'start',
            originY: 'top',
            overlayX: 'start',
            overlayY: 'bottom',
            panelClass: KBQ_CONNECTED_OVERLAY_ABOVE_CLASS
        }
    ];

    /**
     * Everything the key manager navigates: the built-in "select all" row first, then `options`.
     *
     * The row is rendered by the select's own template, so it never reaches the `options` content query.
     * Kept as a separate list rather than folded into `options` because `options` is public API — the
     * filter-bar pipes, `firstFiltered` and the tallies below all mean "the options the consumer
     * projected", and a synthetic entry there would quietly corrupt every one of them.
     *
     * @docs-private
     */
    readonly navigableOptions = new QueryList<KbqOption>();

    /**
     * Option list that the search field filters, as the field describes it to assistive technology.
     *
     * @docs-private
     */
    readonly searchFieldPopup: KbqSearchFieldPopup = {
        comboboxPopupRole: 'listbox',
        // The list is rendered together with the panel, and its required query cannot be read before then.
        popup: () => (this.panel() ? this.optionsContainer().nativeElement : null),
        activeDescendant: () => (this.panelOpen ? this.keyManager?.activeItem?.getHostElement() : null)
    };

    /**
     * Template string for the hidden items counter. Supports the `{{ number }}` placeholder.
     *
     * Takes precedence over the value the locale service provides, and keeps it for the whole lifetime of
     * the select — switching the locale no longer overwrites what the consumer asked for.
     */
    readonly hiddenItemsText = input<string>();

    /**
     * Formats the hidden items counter.
     *
     * @param hiddenItemsText Template string with the `{{ number }}` placeholder.
     * @param hiddenItems Number of hidden items to display.
     */
    readonly hiddenItemsTextFormatter = input<(hiddenItemsText: string, hiddenItems: number) => string>(
        (hiddenItemsText, hiddenItems) => hiddenItemsText.replace('{{ number }}', hiddenItems.toString())
    );

    /**
     * Accessible name of the trigger and of the option list.
     *
     * Only needed for a select rendered without a `kbq-form-field` label or `aria-labelledby` — either
     * of those takes precedence over `aria-label`.
     */
    readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

    /**
     * Id of the element that names the trigger and the option list. Defaults to the `kbq-label` of a wrapping
     * `kbq-form-field`.
     *
     * Prefer this over `aria-label` when visible text on the page already names the select.
     */
    readonly ariaLabelledbyInput = input<string | null | undefined>(null, { alias: 'aria-labelledby' });

    /** Determines whether preselected values are displayed. */
    readonly showPreselectedValues = input<boolean>(false);

    /**
     * Specifies the maximum number of trigger values allowed.
     * This constant limits the size of the trigger values array to ensure performance
     * and prevent excessive memory usage.
     * A value of `0` indicates that there is no limit.
     */
    readonly triggerValuesLimit = input<number>(0);

    /** Classes to be passed to the select panel. Supports the same syntax as the `[class]` binding. */
    readonly panelClass = input<string | string[] | Set<string> | Record<string, boolean>>(undefined!);

    /** Classes to be passed to the overlay backdrop. */
    readonly backdropClass = input<string>('cdk-overlay-transparent-backdrop');

    /** Object used to control when error messages are shown. */
    readonly errorStateMatcher = input<ErrorStateMatcher>();

    /**
     * Function used to sort the values in a select in multiple mode.
     * Follows the same logic as `Array.prototype.sort`.
     *
     * Without one the values are emitted in panel order — the order the options are declared in, not the
     * order they were picked in. A value whose option is not rendered (a `KbqVirtualOption` under virtual
     * scroll or `showPreselectedValues`) has no place in that order and sorts after everything that has.
     */
    readonly sortComparator = input<(a: KbqOptionBase, b: KbqOptionBase, options: KbqOptionBase[]) => number>(
        undefined!
    );

    /**
     * Whether to use a multiline matcher or not. Default is false.
     * When true, allows multiple lines of text in the selected value display.
     */
    readonly multiline = input<boolean, unknown>(false, { transform: booleanAttribute });

    /**
     * Whether option text wraps onto multiple lines. When `panelWidth` is nullish, the panel matches the trigger
     * width; an explicit `panelWidth` takes precedence. Not supported with `cdk-virtual-scroll-viewport`: the panel
     * modifier and automatic width fallback are not applied. Defaults to `false`.
     */
    readonly multilineOptions = input<boolean, boolean | string | null | undefined>(
        this.defaultOptions?.multilineOptions ?? false,
        { transform: booleanAttribute }
    );

    /** @docs-private */
    readonly searchMinOptionsThresholdInput = input<'auto' | number | undefined>(undefined, {
        alias: 'searchMinOptionsThreshold'
    });

    /**
     * Controls when the search functionality is displayed based on the number of available options.
     *
     * Automatically enables search hiding if value provided, even if `defaultOptions.searchMinOptionsThreshold` is provided.
     *
     * Accepts `'auto'`, which resolves to `KBQ_SELECT_SEARCH_MIN_OPTIONS_THRESHOLD`; the getter therefore
     * reports the resolved number, never `'auto'`. Defaults to `undefined`.
     */
    readonly searchMinOptionsThreshold = computed<number | undefined>(
        () =>
            this.resolveSearchMinOptionsThreshold(this.searchMinOptionsThresholdInput()) ??
            this.resolveSearchMinOptionsThreshold(this.defaultOptions?.searchMinOptionsThreshold)
    );

    /** Combined stream of all of the child options' change events. */
    readonly optionSelectionChanges: Observable<KbqOptionSelectionChange> = defer(() => {
        const selectionModel = this.selectionModel;

        if (this.contentReady && selectionModel) {
            return merge(
                ...this.options.map((option) => option.onSelectionChange),
                this.options.changes.pipe(
                    switchMap((list: QueryList<KbqOption>) =>
                        list.length ? merge(...list.map((option) => option.onSelectionChange)) : EMPTY
                    )
                ),
                selectionModel.changed.pipe(
                    startWith(null as any),
                    switchMap(() => {
                        const optionsSet = new Set(this.options.toArray());
                        const virtualSelected = selectionModel.selected.filter(
                            (option) => !optionsSet.has(option as KbqOption)
                        );

                        return virtualSelected.length
                            ? merge(...virtualSelected.map((option) => option.onSelectionChange))
                            : EMPTY;
                    })
                )
            );
        }

        return this.contentInitialized.pipe(switchMap(() => this.optionSelectionChanges));
    }) as Observable<KbqOptionSelectionChange>;

    /**
     * Event emitted when the select panel has been toggled. Emits true when opened, false when closed.
     * Also serves as the `openedChange` member of the `KbqSiblingPopup` contract — a tooltip sharing
     * this element's host reacts to it, so its emission timing (gated on `panelDoneAnimatingStream`, see
     * `ngOnInit`) matters beyond this output's original consumers.
     */
    readonly openedChange: EventEmitter<boolean> = new EventEmitter<boolean>();

    /** @docs-private */
    readonly openedChangeOutput = outputFromObservable(this.openedChange, { alias: 'openedChange' });

    /** Event emitted before the select panel starts opening. */
    readonly beforeOpened = output<void>();

    /** Emits once the content queries are resolved, for subscribers that arrive before `options` exist. */
    private readonly contentInitialized = new Subject<void>();

    /** Event emitted when the select has been opened. */
    readonly openedStream: Observable<void> = this.openedChange.pipe(
        filter((o) => o),
        map(() => {})
    );

    /** @docs-private */
    readonly openedOutput = outputFromObservable(this.openedStream, { alias: 'opened' });

    /** Event emitted when the select has been closed. */
    readonly closedStream: Observable<void> = this.openedChange.pipe(
        filter((o) => !o),
        map(() => {})
    );

    /**
     * Distance in pixels from the bottom of the options panel at which `scrolledToBottom` fires.
     * Default `0` — emits only when the panel is fully scrolled to the bottom.
     */
    readonly scrolledToBottomOffset = input<number, unknown>(0, { transform: numberAttribute });

    /**
     * Whether the overlay should have a backdrop.
     * When true, clicking the backdrop will close the select.
     */
    readonly hasBackdrop = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /**
     * Placeholder text to be shown when no value is selected.
     * Displayed in the trigger when the select is closed and no value is selected.
     */
    readonly placeholder = input<string>();

    /**
     * Whether the select is required. Affects validation and display of placeholder.
     */
    readonly required = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly multipleInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'multiple',
        transform: booleanAttribute
    });

    /**
     * Function to compare the option values with the selected values.
     * The first argument is a value from an option.
     * The second is a value from the selection.
     * Should return true if the values match.
     * Defaults to strict equality comparison.
     */
    readonly compareWith = input<(o1: any, o2: any) => boolean, (o1: any, o2: any) => boolean>(defaultCompareWith, {
        transform: (fn) => {
            if (typeof fn !== 'function') {
                throw getKbqSelectNonFunctionValueError();
            }

            return fn;
        }
    });

    /**
     * Factory used to construct a `KbqVirtualOption` for selected values whose
     * `KbqOption` is not currently rendered (e.g. virtual scroll out of viewport,
     * programmatically set initial value, `showPreselectedValues`).
     *
     * Required when option values are objects so the trigger (and tags in
     * multiple mode) can render a human-readable label. Also lets consumers
     * customise per-value `disabled` state or any future `KbqVirtualOption`
     * fields without adding new `@Input`s.
     *
     * Defaults to `new KbqVirtualOption(value, this.disabled())`, which is correct
     * for primitive values where `value` itself is the display label.
     */
    readonly virtualOptionFactory = input<(value: any) => KbqVirtualOption>();

    /**
     * Decides which selected options the projected `KbqCleaner` removes: return `true` to clear the
     * option, `false` to keep it. Disabled options are kept by default. Bind a stable reference — a new
     * function on every change detection re-runs the predicate over the whole selection.
     *
     * Not consulted by `writeValue` / `reset()`, which always clear everything.
     */
    readonly clearPredicate = input<(option: KbqOptionBase) => boolean, (option: KbqOptionBase) => boolean>(
        this.defaultOptions?.clearPredicate ?? ((option) => !option.disabled),
        {
            transform: (fn) => {
                if (typeof fn !== 'function') {
                    throw Error('`clearPredicate` must be a function.');
                }

                return fn;
            }
        }
    );

    /** When `true`, a repeated Ctrl/Cmd+A deselects all options. Off by default (Ctrl+A only selects). */
    readonly selectAllToggle = input(false, { transform: booleanAttribute });

    /**
     * Whether to render the "select all" master checkbox above the options. Multiple selection only.
     *
     * The row acts on the options the user can actually toggle — rendered, enabled and selectable. Since
     * search filtering removes options from the DOM, "select all" under an active query selects only the
     * matches. Enabling it also makes Ctrl/Cmd + A a two-way toggle, so the shortcut and the checkbox
     * never disagree (`selectAllToggle` is implied).
     */
    readonly selectAll = input(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly selectAllHandlerInput = input<
        ((event: KeyboardEvent, select: KbqSelect) => void) | undefined,
        ((event: KeyboardEvent, select: KbqSelect) => void) | undefined
    >(undefined, {
        alias: 'selectAllHandler',
        transform: kbqSelectAllHandlerTransform
    });

    /**
     * Width of the panel. If set to `auto`, the panel will match the trigger width, but will never be
     * narrower than `panelMinWidth`. If set to null or an empty string, the panel will grow to match the
     * longest option's text. Any other value is used as an exact width, and `panelMinWidth` is not applied.
     */
    readonly panelWidth = input<KbqPanelWidth>(this.defaultOptions?.panelWidth ?? null);

    /**
     * Minimum width of the panel in pixels.
     * If minWidth is larger than window width, it will be ignored.
     */
    readonly panelMinWidth = input<KbqPanelMinWidth, unknown>(
        this.defaultOptions?.panelMinWidth === undefined
            ? KBQ_PANEL_DEFAULT_MIN_WIDTH
            : this.defaultOptions.panelMinWidth,
        { transform: numberAttribute }
    );

    /**
     * Maximum width of the panel in pixels. Caps how far the panel grows with its content — it never makes
     * the panel narrower than the trigger, and never clamps an explicit `panelWidth`.
     * When null, the `--kbq-panel-size-width-max` token applies.
     */
    readonly panelMaxWidth = input<KbqPanelMaxWidth, unknown>(
        this.defaultOptions?.panelMaxWidth === undefined ? null : this.defaultOptions.panelMaxWidth,
        { transform: numberAttribute }
    );

    /**
     * Maximum height of the panel's scrollable option list, in pixels. Applied as the
     * `--kbq-select-panel-size-max-height` custom property on the panel, so it also drives the pinned height
     * of a `cdk-virtual-scroll-viewport` — with virtual scroll the value is an exact height, not a cap.
     *
     * The search field and the footer sit outside the scrollable area and add to the panel's total height.
     * When null, the token default (256px) applies.
     */
    readonly panelMaxHeight = input<KbqPanelMaxHeight, unknown>(
        this.defaultOptions?.panelMaxHeight === undefined ? null : this.defaultOptions.panelMaxHeight,
        { transform: numberAttribute }
    );

    /** @docs-private */
    readonly valueInput = input<any>(undefined, { alias: 'value' });

    /** @docs-private */
    readonly closedOutput = outputFromObservable(this.closedStream, { alias: 'closed' });

    /** Event emitted when the selected value has been changed by the user. */
    readonly selectionChange = output<KbqSelectChange>();

    /**
     * Event emitted when all options are selected or deselected via the Ctrl/Cmd + A shortcut.
     * Not emitted when a custom `selectAllHandler` is supplied — the handler owns the behaviour then.
     */
    readonly onSelectAll = output<KbqSelectAllEvent<KbqOption, KbqSelect>>();

    /**
     * Event that emits whenever the raw value of the select changes. This is here primarily
     * to facilitate the two-way binding for the `value` input.
     *
     * @docs-private
     */
    readonly valueChange = output<any>();

    /** Emits when the options panel is scrolled to (or within `scrolledToBottomOffset` of) the bottom. */
    readonly scrolledToBottom = output<void>();

    /** The multiplicity the selection model was created with; a later binding change is refused. */
    private multipleValue: boolean | undefined;

    /**
     * `panelMaxHeight` rendered as a CSS length for the `--kbq-select-panel-size-max-height` token.
     * A non-finite value (e.g. `null`) leaves the stylesheet default in place.
     *
     * @docs-private
     */
    protected readonly panelMaxHeightToken = computed(() => kbqResolvePanelMaxHeightToken(this.panelMaxHeight()));

    /** Reference to the CDK connected overlay directive. */
    protected get overlayDir(): CdkConnectedOverlay {
        return this.overlayDirQuery()!;
    }

    /** Query list of tags displayed in multiple selection mode. */
    get tags(): QueryList<KbqTag> {
        return this.tagsList();
    }

    /** All of the defined select options. */
    get options(): QueryList<KbqOption> {
        return this.optionsList();
    }

    /** Rendered hidden items counter. */
    protected get hiddenItemsLabel(): string {
        const template = this.hiddenItemsText() ?? this.localeConfiguration().hiddenItemsText;

        return this.hiddenItemsTextFormatter()(template, this.hiddenItems());
    }

    /** Label of the "select all" row. Follows the active locale. */
    protected get selectAllText(): string {
        return this.localeConfiguration().selectAll;
    }

    /**
     * Value of the select control. Can be a single value or array of values for multiple selection. Follows
     * `[value]`, the form control and the user's selection. A value set in code selects its options on the next
     * change detection, without emitting `valueChange`.
     */
    readonly value = linkedSignal(() => this.valueInput());

    /** @docs-private */
    readonly idInput = input<string | undefined>(undefined, { alias: 'id' });

    /**
     * Sets the tabIndex of the select element.
     * Automatically set to -1 when disabled.
     */
    /** @docs-private */
    readonly tabIndexInput = input<number, number | string | null | undefined>(0, {
        alias: 'tabIndex',
        transform: numberAttribute
    });

    /** @docs-private */
    readonly disabledInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** The value the selection was last made from or reported as. */
    private selectionValue: any;

    /**
     * Unique identifier for the select component.
     * Auto-generates an ID if not provided.
     */
    readonly id = computed(() => this.idInput() || this.uid);

    /**
     * Whether the select is disabled.
     * When disabled, the select cannot be opened and its value cannot be changed. Also set by the bound form
     * control.
     */
    readonly disabled = linkedSignal(() => this.disabledInput());

    // One signal per host value. The host bindings of every select in a view run in that view's reactive consumer,
    // where a signal read again by another binding costs a scan of everything the view has read.
    private readonly resolvedTabIndex = computed(() => (this.disabled() ? -1 : this.tabIndexInput()));
    private readonly resolvedAriaLabelledby = computed(() => {
        const explicit = this.ariaLabelledbyInput();

        // `undefined` is an unbound optional input, same as `null`: keep the form-field label.
        // An empty or whitespace string is an explicit opt-out and must not render a blank IDREF.
        if (explicit != null) return explicit.trim() || null;

        return this.parentFormField?.labelId() ?? null;
    });

    // Read the protected getter, not the private computed. A subclass override of `ariaLabelledby`
    // has to name the host, the listbox and the delegated trigger, and it has to suppress this fallback.
    private readonly resolvedAriaLabelValue = computed(() =>
        this.ariaLabelledby?.trim() ? null : this.ariaLabel()?.trim() || this.placeholder()?.trim() || null
    );
    private readonly focusedValue = signal(false);
    private readonly panelOpenValue = signal(false);
    private readonly panelLeaving = signal(false);
    private readonly emptyValue = signal(false);

    /**
     * Focusable projected trigger that currently owns the combobox, or `null` when the host does.
     * Published from `afterRenderEffect`, after this render's host bindings, so the `role` change is a
     * new pass rather than an NG0100 inside the one that discovered the trigger.
     */
    private readonly delegatedTrigger = signal<HTMLElement | null>(null);

    /** Hint and error ids from the form field, written onto whichever element currently owns the combobox. */
    private describedByIds: string[] = [];

    /** Element that last received `describedByIds`, so a handoff can drop them from the previous one. */
    private describedByTarget: HTMLElement | null = null;
    private delegatedTriggerObserver: MutationObserver | null = null;
    private observedTrigger: HTMLElement | null = null;

    /**
     * Trigger state delegated to a focusable projected `kbq-select-matcher` or `kbq-select-trigger`
     * when the select host opts out of the tab order via `[tabIndex]="-1"`.
     *
     * Declared after `panelOpenValue`: the bridge reads that signal while this field initializes,
     * and class fields run in source order.
     *
     * @docs-private
     */
    readonly triggerBridge: KbqSelectTriggerBridge = {
        isDelegatedTarget: (element) => this.delegatedTrigger() === element,
        panelOpen: this.panelOpenValue.asReadonly(),
        ariaControls: () => this.hostAriaControls(),
        ariaLabelledby: () => this.ariaLabelledby,
        ariaLabel: () => this.resolvedAriaLabel,
        ariaInvalid: () => this.errorState(),
        ariaRequired: () => this.required(),
        ariaDisabled: () => this.disabled(),
        onTriggerFocus: () => this.onFocus(),
        onTriggerBlur: () => this.onBlur()
    };

    /** @docs-private */
    protected readonly disabledAttribute = computed(() => this.disabled() || null);

    /** @docs-private */
    protected readonly disabledClass = computed(() => this.disabled());

    /** @docs-private */
    protected readonly invalidClass = computed(() => this.errorState());

    /** Whether the select is focused. */
    readonly focused = computed(() => this.focusedValue() || this.panelOpenValue());

    /** Whether virtual scrolling is enabled for the options panel. Defaults to `false`. */
    withVirtualScroll = false;

    /** @docs-private */
    protected get overlayPanelOpen(): boolean {
        return this.panelOpen || this.panelLeaving();
    }

    /**
     * Whether multiple options can be selected.
     * Note: This cannot be changed dynamically after initialization.
     */
    get multiple(): boolean {
        return this.multipleValue ?? this.multipleInput();
    }

    /**
     * Function for handling the Ctrl + A (select all) keyboard combination.
     * By default, the internal handler selects all options.
     * It is called with the keyboard event that triggered it and a reference to this select component.
     */
    get selectAllHandler(): (event: KeyboardEvent, select: KbqSelect) => void {
        return this.selectAllHandlerInput() ?? this.defaultSelectAllHandler;
    }

    /** Whether no option is currently selected. */
    readonly empty = this.emptyValue.asReadonly();

    /** `panelClass` flattened into a class string. */
    private readonly customPanelClasses = computed(() => {
        const panelClass = this.panelClass();

        if (!panelClass) return '';

        if (typeof panelClass === 'string') return panelClass;

        if (Array.isArray(panelClass) || panelClass instanceof Set) return [...panelClass].filter(Boolean).join(' ');

        return Object.keys(panelClass)
            .filter((key) => panelClass[key])
            .join(' ');
    });

    /** Whether a "select all" batch is running, so the per-option changes propagate only once. */
    private selectAllInProgress = false;

    /** Subscription to the close event of the overlay. */
    private closeSubscription = Subscription.EMPTY;
    private optionPositionSubscription = Subscription.EMPTY;

    /** Subscription to the options panel scroll event used by `scrolledToBottom`. */
    private scrollSubscription = Subscription.EMPTY;

    /** The scroll offset the panel is restored to when it attaches — the list always opens at the top. */
    private scrollTop = 0;

    /** Unique id for this input. Auto-incremented for each instance. */
    private readonly uid = `kbq-select-${nextUniqueId++}`;

    /** Subject that emits when the component visibility changes. */
    private visibleChanges: BehaviorSubject<boolean> = new BehaviorSubject(false);
    private openPanelTimeout?: ReturnType<typeof setTimeout>;

    /** Pending re-highlight scheduled by a search keystroke. */
    private highlightOptionTimeout?: ReturnType<typeof setTimeout>;

    /**
     * Id of the listbox the trigger owns, referenced by `aria-controls` while the panel is open.
     *
     * @docs-private
     */
    protected readonly panelId = `${this.uid}-panel`;

    /** Origin element for the overlay panel positioning. */
    protected overlayOrigin?: CdkOverlayOrigin | ElementRef;

    get tabIndex(): number {
        return this.resolvedTabIndex();
    }

    /** Accessible names of the controls the select renders itself. */
    private readonly a11yLocaleConfiguration = this.carrier.read('a11y', KBQ_A11Y_LOCALE_CONFIGURATION);

    /** Whether the select panel is currently open. */
    get panelOpen(): boolean {
        return this.panelOpenValue();
    }

    set panelOpen(value: boolean) {
        this.panelOpenValue.set(value);
    }

    /** Whether the overlay panel is currently on screen. Part of the `KbqSiblingPopup` contract. */
    get isAttached(): boolean {
        return this.panelOpen;
    }

    protected get scrollbarMode(): KbqScrollbarMode {
        return this.withVirtualScroll ? 'native' : this.scrollbarOptions.mode;
    }

    /** Whether the search returned no results. */
    get isEmptySearchResult(): boolean {
        const search = this.search();

        return !!search && this.options?.filter((option) => option.selectable()).length === 0 && !!search.value();
    }

    /**
     * Whether the "select all" row is currently rendered.
     *
     * Unsupported whenever a selected value can exist as a synthetic `KbqVirtualOption` instead of a
     * real, projected `KbqOption` (see `selectValue`) — under `withVirtualScroll` or
     * `showPreselectedValues`. `selectAllTargets` can only see `this.options`, the currently-rendered
     * `KbqOption`s, so a checkbox built on top of it would misreport "everything selected" after only
     * touching the values that happen to have a rendered option.
     */
    protected get showSelectAll(): boolean {
        return (
            this.selectAll() &&
            this.multiSelection &&
            !this.isEmptySearchResult &&
            !this.withVirtualScroll &&
            !this.showPreselectedValues()
        );
    }

    /** Whether every option "select all" can act on is selected. */
    get allOptionsSelected(): boolean {
        const targets = this.selectAllTargets;

        // `[].every()` is `true`: with nothing for "select all" to act on, claiming "all selected" would
        // send the toggle down the deselect branch and check the master checkbox over an untouchable list.
        return targets.length > 0 && targets.every((option) => option.selected);
    }

    /** State of the "select all" master checkbox. */
    get selectAllState(): KbqPseudoCheckboxState {
        return getSelectAllState(this.selectAllAdapter);
    }

    /**
     * Options "select all" acts on, and the ones its checkbox state is derived from.
     *
     * `KbqOption.select()` and `deselect()` do not consult `disabled` or `selectable()`, so the
     * filtering has to happen here rather than being left to the options themselves.
     */
    private get selectAllTargets(): KbqOption[] {
        return this.options?.filter((option) => option.selectable() && !option.disabled) ?? [];
    }

    /** Adapter shared by the master checkbox and the Ctrl/Cmd + A handler, so the two cannot drift apart. */
    private get selectAllAdapter(): KbqSelectAllAdapter<KbqOption> {
        return {
            items: this.selectAllTargets,
            isSelectable: () => true,
            isSelected: (option) => option.selected,
            setSelected: (option, selected) => (selected ? option.select() : option.deselect())
        };
    }

    /**
     * Whether the cleaner (clear button) should be shown.
     *
     * @docs-private
     */
    get canShowCleaner(): boolean {
        return !!this.cleaner()?.canShow;
    }

    /**
     * Whether the cleaner still has an option to remove.
     *
     * @docs-private
     */
    get canClear(): boolean {
        return !!this.selectionModel?.selected.some((option) => this.shouldClear(option));
    }

    /** Selected options the cleaner removes, in selection order. */
    private get clearTargets(): KbqOptionBase[] {
        return this.selectionModel?.selected.filter((option) => this.shouldClear(option)) ?? [];
    }

    /**
     * Returns the currently selected option(s). Single value or array for multiple selection. A single select with
     * nothing selected returns `undefined`.
     */
    get selected(): KbqOptionBase | KbqOptionBase[] | undefined {
        const selected = this.selectionModel?.selected ?? [];
        const [first] = selected;

        return this.multiSelection
            ? selected.map((option) => this.resolveSelectedOption(option))
            : first && this.resolveSelectedOption(first);
    }

    /** Returns the display value for the trigger element. */
    get triggerValue(): string {
        const first = this.selectionModel?.selected[0];

        if (this.empty() || !first) return '';

        return this.resolveSelectedOption(first).viewValue;
    }

    /** Returns all selected options in display order. */
    get triggerValues(): KbqOptionBase[] {
        if (this.empty()) {
            return [];
        }

        // `map` also makes the copy that the in-place `reverse()` below needs: `SelectionModel.selected`
        // is memoised by CDK, and reversing it would reorder the selection itself.
        const selectedOptions = (this.selectionModel?.selected ?? []).map((option) =>
            this.resolveSelectedOption(option)
        );

        if (this.isRtl()) {
            selectedOptions.reverse();
        }

        return this.triggerValuesLimit() > 0 ? selectedOptions.slice(0, this.triggerValuesLimit()) : selectedOptions;
    }

    /** Whether there are no options available. */
    get noOptions(): boolean {
        return this.options?.length === 0;
    }

    /** Returns the first selected option that is not disabled. */
    get firstSelected(): KbqOptionBase | null {
        return (
            (this.selectionModel?.selected ?? [])
                .map((option) => this.resolveSelectedOption(option))
                .find((option) => !option.disabled) || null
        );
    }

    /** Whether the first selected option is filtered (not visible in the list). */
    get firstFiltered(): boolean {
        return !this.options.find((option: KbqOption) => option === this.firstSelected);
    }

    /** @docs-private */
    get colorForState(): KbqComponentColors {
        if (this.disabled()) return KbqComponentColors.Empty;

        return this.errorState() ? KbqComponentColors.Error : KbqComponentColors.ContrastFade;
    }

    /** Whether multiple choice is enabled. True if multiple or multiline mode is active. */
    get multiSelection(): boolean {
        return this.multiple || this.multiline();
    }

    /**
     * Id of the element naming this select: its own `aria-labelledby`, or else the `kbq-form-field` label.
     *
     * A `<label for>` does not associate with a custom element, so the relationship is expressed the
     * other way around — from the control to the label.
     *
     * @docs-private
     */
    protected get ariaLabelledby(): string | null {
        return this.resolvedAriaLabelledby();
    }

    /**
     * Accessible name put on the trigger and on the option list.
     *
     * Both a `combobox` and a `listbox` are required to have one, and neither takes its name from its
     * contents — the placeholder is rendered as a plain `<span>`, so it names nothing. Falling back to it
     * keeps the ordinary label-less select named. A form-field label still wins: it names the select
     * through `aria-labelledby`, which takes precedence over `aria-label`.
     *
     * @docs-private
     */
    protected get resolvedAriaLabel(): string | null {
        return this.resolvedAriaLabelValue();
    }

    /**
     * Whether the option list is currently showing something other than options — the loading, error or
     * empty state, or an empty search result.
     *
     * The same container is both the `listbox` and the projection target for those states, and a `listbox`
     * is required to own `option` children. `aria-busy` says the list is still being filled in rather than
     * malformed, and keeps it from being announced as an option list with nothing in it.
     *
     * @docs-private
     */
    protected get isOptionsListBusy(): boolean {
        return this.noOptions && !this.showSelectAll;
    }

    constructor() {
        super();

        this.triggerBridgeHost.bridge = this.triggerBridge;

        // After the DOM this render produced. Reads the signals that add, remove or disable the projected
        // trigger, including a local `empty()` change under OnPush, and skips `getComputedStyle` until one
        // of them changes. Writing the signal here is a later pass, so host `role` does not change mid-check.
        afterRenderEffect(() => {
            this.tabIndexInput();
            this.empty();
            this.customMatcher();
            this.customMatcherElement();
            this.customTrigger();
            this.customTriggerElement();
            this.trigger();
            this.disabled();

            const candidate = this.projectedTriggerCandidate();

            untracked(() => {
                this.watchDelegatedCandidate(candidate);
                this.publishDelegatedTrigger();
            });
        });

        // Over the list that the content fills later, so that the manager exists from the start. Its options depend on
        // the projected search field, and `initKeyManager()` sets them once the content is initialized.
        this.keyManager = new ActiveDescendantKeyManager<KbqOption>(this.navigableOptions);

        let widthInputsInitialized = false;

        // The overlay width bindings are plain fields, so refresh them after render rather than in this effect.
        effect(() => {
            this.getEffectivePanelWidth();
            this.panelMinWidth();

            if (!widthInputsInitialized) {
                widthInputsInitialized = true;

                return;
            }

            if (!untracked(() => this.panelOpen)) return;

            afterNextRender(
                () => {
                    if (!untracked(() => this.panelOpen)) return;

                    this.updatePanelWidth();
                    this._changeDetectorRef.markForCheck();
                },
                { injector: this.injector }
            );
        });

        // A different comparator means a different set of options can match the value.
        let comparatorBound = false;

        effect(() => {
            this.compareWith();

            untracked(() => {
                if (comparatorBound && this.selectionModel) this.initializeSelection();

                comparatorBound = true;
            });
        });

        // An option view rebound in place to another item (a loop tracked by index, a virtual scroll) changes
        // the value behind the same option instance without `options.changes` emitting, so the selection has
        // to be matched against the new values the way it is after a comparator change.
        kbqOnOptionValueChanges(
            this.optionsQuery,
            (option) => option.valueInput(),
            (options) => {
                if (!this.selectionModel) return;

                const value = this.ngControl ? this.ngControl.value : this.value();

                // A template building fresh values on every pass keeps writing option values; when the
                // selection already reflects the current value, another pass would only loop.
                if (this.selectionMatchesValue(value, options)) return;

                // Keep a rendered selected option whose value was the model value itself rather than
                // detaching it into a hidden virtual option when fresh objects no longer match by identity.
                if (this.shouldKeepReboundSelection(value, options)) return;

                this.initializeSelection();
            }
        );

        // The selection model is created with the multiplicity of the first binding and cannot follow a change.
        effect(() => {
            const multiple = this.multipleInput();

            if (this.multipleValue !== undefined && multiple !== this.multipleValue) {
                throw getKbqSelectDynamicMultipleError();
            }
        });

        // A value bound or set in code selects its options, as long as it differs from the one the selection holds.
        effect(() => {
            const value = this.value();

            untracked(() => {
                if (value !== this.selectionValue) {
                    this.applyValue(value);
                }
            });
        });

        // A disabled select reports no focus to its form field.
        let wasDisabled = false;

        effect(() => {
            const disabled = this.disabled();

            if (disabled === wasDisabled) return;

            wasDisabled = disabled;

            const formField = this.parentFormField;

            if (formField) {
                void Promise.resolve().then(() =>
                    this.disabled() ? formField.stopFocusMonitor() : formField.runFocusMonitor()
                );
            }
        });

        // The "select all" row only exists while the panel is attached, so the key manager's list has to
        // be rebuilt whenever the view query resolves or drops it — `options.changes` alone never fires
        // for it.
        effect(() => {
            this.selectAllOption();

            // Untracked: the options are read here too, and their changes are handled by `options.changes`.
            untracked(() => this.syncNavigableOptions());
        });

        if (this.ngControl) {
            // Note: we provide the value accessor through here, instead of
            // the `providers` to avoid running into a circular import.
            this.ngControl.valueAccessor = this;
        }

        // Inside `kbq-form-field`, the form field monitors its own subtree and hides its focus ring
        // whenever a descendant carries `.cdk-keyboard-focused`, so only a standalone select monitors
        // its own host.
        if (!this.parentFormField) {
            void this.focusMonitor.monitor(this.elementRef.nativeElement, false);
            this.destroyRef.onDestroy(() => this.focusMonitor.stopMonitoring(this.elementRef.nativeElement));
        }

        afterNextRender(() => {
            this.observeVisibility();

            if (this.multiple && !this.multiline()) {
                merge(fromEvent(this.window, 'resize'), this.tags.changes)
                    .pipe(delay(0), debounceTime(50), takeUntilDestroyed(this.destroyRef))
                    .subscribe(this.calculateHiddenItems);
            }
        });
    }

    /** Lifecycle hook called after component initialization. Initializes selection model and subscriptions. */
    ngOnInit() {
        this.multipleValue = this.multipleInput();

        const selectionModel = new SelectionModel<KbqOptionBase>(this.multiSelection);

        this.selectionModel = selectionModel;
        this.emptyValue.set(selectionModel.isEmpty());
        selectionModel.changed
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.emptyValue.set(selectionModel.isEmpty()));

        // A reopened panel needs focus even when its queued close report was replaced before rendering.
        this.panelDoneAnimatingStream
            .pipe(
                tap(() => {
                    if (this.panelOpen) {
                        this.scrollTop = 0;

                        const search = this.search();

                        if (search) {
                            search.focus();
                        }

                        this.scrollbarViewport()?.flashScrollIndicators();
                        this.projectedScrollbarViewport()?.flashScrollIndicators();
                    }
                }),
                distinctUntilChanged(),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => this.openedChange.emit(this.panelOpen));

        // `debounceTime(0)` rather than a `setTimeout` per event: a burst (Ctrl + A over a long list) then
        // costs one measurement instead of one per option, and the pending work is owned by the pipe —
        // `takeUntilDestroyed` cancels it instead of leaving a timer to run against a destroyed view.
        merge(this.optionSelectionChanges, this.visibleChanges)
            // `delay(0)` rather than a `setTimeout` inside the subscriber: `takeUntilDestroyed` cancels a
            // scheduled emission, but not a timer the subscriber has already started, which would then run
            // its measurements against a destroyed view.
            .pipe(distinctUntilChanged(), delay(0), takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.calculateHiddenItems();

                if (this.multiline()) {
                    // A multiline trigger grows with every selected option, and this is the one signal
                    // guaranteed to arrive for it. The trigger's height has changed whatever the anchor
                    // decides, so the panel is repositioned either way.
                    this.updatePanelAnchor();
                    this.setOverlayPosition();
                }
            });
    }

    /** Lifecycle hook for change detection. Updates the error state. */
    ngDoCheck() {
        if (this.ngControl) {
            this.updateErrorState();
        }
    }

    /** Lifecycle hook after content initialization. Sets up key manager and option subscriptions. */
    ngAfterContentInit() {
        this.contentReady = true;
        this.withVirtualScroll = !!this.cdkVirtualForOf();
        this.initKeyManager();
        this.initVirtualScrollActiveSync();

        // Created in `ngOnInit`, which runs first.
        this.selectionModel?.changed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
            event.added.forEach((option) => option.select());
            event.removed.forEach((option) => option.deselect());
        });

        this.options.changes.pipe(startWith(null), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            this.syncNavigableOptions();
            this.resetOptions();
            this.initializeSelection();
        });

        this.search()
            ?.changes.pipe(
                takeUntilDestroyed(this.destroyRef),
                delay(0),
                // Only while the panel is open. `beforeOpened` gives consumers a chance to (re)load
                // options, and with no options the panel itself opens with a delay, so search changes
                // can land while the panel is still closed. Moving the highlight then is read as
                // keyboard navigation of a closed select and silently overwrites the value.
                filter(() => this.panelOpen && this.keyManager.isActiveItemStale())
            )
            .subscribe(() => this.keyManager.setFirstItemActive());

        this.contentInitialized.next();
        this.contentInitialized.complete();
    }

    ngAfterContentChecked(): void {
        // Syncs the list here so `changes` emits after the projected items are bound and before the host bindings.
        this.optionsList();
    }

    ngAfterViewChecked(): void {
        // Syncs the list here so `changes` emits once this view is checked.
        this.tagsList();
    }

    /** Lifecycle hook when component is destroyed. Cleans up subscriptions. */
    ngOnDestroy() {
        this.delegatedTriggerObserver?.disconnect();
        this.visibleChanges.complete();
        // Before `openedChange`: the panel stream is what emits into it.
        this.panelDoneAnimatingStream.complete();
        this.openedChange.complete();

        this.closeSubscription.unsubscribe();
        this.optionPositionSubscription.unsubscribe();
        this.unsubscribeFromPanelResize();

        clearTimeout(this.openPanelTimeout);
        clearTimeout(this.highlightOptionTimeout);
    }

    /**
     * Passes the resolved option, so a view recycled by `cdk-virtual-scroll` cannot answer for another
     * item.
     */
    private shouldClear(option: KbqOptionBase): boolean {
        return runClearPredicate(this.clearPredicate(), this.resolveSelectedOption(option));
    }

    /**
     * Whether the tag at `index` is one the trigger actually shows.
     *
     * The trigger renders every selected value and clips the overflow with `overflow: hidden`, so a tag
     * that wrapped past the single line is still in the DOM. Its remove control has to leave the tab order
     * with it, or focus lands on something the user cannot see — and the browser scrolls the clipped list
     * to reveal it, shifting the row that is on screen.
     *
     * @docs-private
     */
    protected isTriggerValueVisible(index: number): boolean {
        const visibleTriggerItems = this.visibleTriggerItems();

        return visibleTriggerItems === null || index < visibleTriggerItems;
    }

    /** Updates the error state based on the error state matcher. */
    updateErrorState() {
        this.errorStateTracker.errorStateMatcher = this.errorStateMatcher();
        this.errorStateTracker.updateErrorState();
    }

    /**
     * Selects every option "select all" can act on, or deselects them all when they are already selected.
     *
     * Backs both the master checkbox and Ctrl/Cmd + A while `selectAll` is on. Emits a single
     * `selectionChange` for the whole batch, followed by `onSelectAll`.
     */
    protected toggleSelectAll(): void {
        const targets = this.selectAllTargets;

        if (!targets.length) return;

        // The per-option selection events are what keep `selectionModel` in step, but each of them would
        // otherwise propagate a value of its own. Suppressing that and propagating once at the end turns
        // N events into the single change the user actually performed.
        this.selectAllInProgress = true;

        try {
            toggleSelectAll(this.selectAllAdapter, { allowDeselect: true });
        } finally {
            this.selectAllInProgress = false;
        }

        this.propagateChanges();

        this.onSelectAll.emit(new KbqSelectAllEvent(this, targets, this.allOptionsSelected));
    }

    /**
     * Clears the options `clearPredicate` accepts, which by default leaves the disabled ones selected.
     *
     * @docs-private
     */
    clear(): void {
        untracked(() => {
            this.selectionModel?.deselect(...this.clearTargets);
            this.keyManager.setActiveItem(-1);

            this.propagateChanges();
        });
    }

    /**
     * Called when the value changes. Needed to properly implement `ControlValueAccessor`.
     *
     * @docs-private
     */
    onChange: (value: any) => void = () => {};

    /**
     * Called when the control is blurred. Needed to properly implement `ControlValueAccessor`.
     *
     * @docs-private
     */
    onTouched = () => {};

    /** Resets the search component if present. */
    resetSearch(): void {
        untracked(() => {
            const search = this.search();

            if (!search) {
                return;
            }

            search.reset();
            /*
            todo the incorrect behaviour of keyManager is possible here
            to avoid first item selection (to provide correct options flipping on closed select)
            we should process options update like it is the first options appearance
            */
            search.isSearchChanged = false;
        });
    }

    /** Toggles the overlay panel open or closed. */
    toggle(): void {
        // Untracked, like the other imperative methods: called from a consumer's `effect()`, the state read on the
        // way — `panelOpen`, `disabled`, the options, the inputs — would make the effect run again on every open
        // and close.
        untracked(() => {
            if (this.panelOpen) {
                this.close();
            } else {
                this.open();
            }
        });
    }

    /**
     * Triggers the opening of the panel component.
     * If the component is disabled or the panel is already open, the call is ignored.
     * Otherwise, the (beforeOpened) event is emitted.
     * When no options are available, the panel is opened after a short delay;
     * if options exist, it opens immediately.
     */
    open(): void {
        untracked(() => {
            if (this.disabled() || this.panelOpen) return;

            this.beforeOpened.emit();

            if (this.noOptions) {
                clearTimeout(this.openPanelTimeout);

                this.openPanelTimeout = setTimeout(() => this.openPanel(), delayBeforeDisplayingResultWithoutOptions);
            } else {
                this.openPanel();
            }
        });
    }

    /**
     * Internal method to open the panel. Handles overlay positioning and sizing.
     * Sets up the overlay dimensions based on trigger size and configured options.
     */
    openPanel(): void {
        untracked(() => this.attachPanel());
    }

    private updatePanelWidth(): void {
        this.updateOverlayWidth(
            this.getEffectivePanelWidth(),
            this.panelMinWidth(),
            this.overlayOrigin ?? this.elementRef
        );
    }

    private getEffectivePanelWidth(): KbqPanelWidth {
        return this.panelWidth() ?? (this.multilineOptions() && !this.withVirtualScroll ? 'auto' : null);
    }

    private attachPanel(): void {
        const trigger = this.trigger();

        if (!trigger || !this.contentReady) return;

        const reopensBeforeDetach = !this.panelOpen && this.overlayDirQuery()?.overlayRef?.hasAttached();

        if (reopensBeforeDetach) {
            this.overlayExit.finish();
            this.overlayDir.detachOverlay();
        }

        // add check for form-field bounding rectangles, since it adds extra padding around the trigger
        this.triggerRect = (
            this.parentFormField?.getConnectedOverlayOrigin().nativeElement || trigger.nativeElement
        ).getBoundingClientRect();

        // Note: The computed font-size will be a string pixel value (e.g. "16px").
        // `parseInt` ignores the trailing 'px' and converts this to a number.
        this.triggerFontSize = parseInt(this.window.getComputedStyle(trigger.nativeElement).fontSize);

        // It's important that we read this as late as possible, because doing so earlier will
        // return a different element since it's based on queries in the form field which may
        // not have run yet. Also this needs to be assigned before we measure the overlay width.
        if (this.parentFormField) {
            this.overlayOrigin = this.parentFormField.getConnectedOverlayOrigin();
        }

        this.updatePanelWidth();

        this.panelOpen = true;

        this.keyManager.withHorizontalOrientation(null);
        this.highlightCorrectOption();

        if (reopensBeforeDetach) this.overlayDir.attachOverlay();

        this._changeDetectorRef.markForCheck();

        // Set the font size on the panel element once it exists.
        afterNextRender(
            () => {
                if (!this.panelOpen) return;

                this.scrollActiveOptionIntoView();

                if (this.triggerFontSize && this.overlayDir.overlayRef && this.overlayDir.overlayRef.overlayElement) {
                    this.overlayDir.overlayRef.overlayElement.style.fontSize = `${this.triggerFontSize}px`;
                }

                if (this.search()) {
                    this.lockOverlayWidthForSearch(this.panel());
                }
            },
            { injector: this.injector }
        );

        this.reportPanelRendered('showing');
    }

    /** Closes the overlay panel. */
    close(): void {
        untracked(() => {
            if (!this.panelOpen) return;

            this.panelRender?.destroy();
            this.panelOpen = false;
            this.closeSubscription.unsubscribe();
            this.optionPositionSubscription.unsubscribe();
            this.scrollSubscription.unsubscribe();
            this.unsubscribeFromPanelResize();
            this.keyManager.withHorizontalOrientation(this.isRtl() ? 'rtl' : 'ltr');

            const finish = () => {
                this.panelLeaving.set(false);
                this.resetSearch();
                this.positions = this.withOverlapPosition(this.positions, null) ?? this.positions;
                this.reportPanelRendered('void');
            };

            if (this.overlayExit.start(this.overlayDirQuery()?.overlayRef, this.panel()?.nativeElement, finish)) {
                this.panelLeaving.set(true);
            } else {
                finish();
            }

            this._changeDetectorRef.markForCheck();
            this.onTouched();
        });
    }

    /**
     * Reports the panel rendered or removed once the next render has applied `panelOpen`; only the latest
     * report of a frame is delivered.
     */
    private reportPanelRendered(state: 'showing' | 'void'): void {
        this.panelRender?.destroy();

        // The overlay detaching while the select is destroyed closes it too.
        if (this.destroyRef.destroyed) return;

        this.panelRender = afterNextRender(() => this.panelDoneAnimatingStream.next(state), {
            injector: this.injector
        });
    }

    /**
     * Sets the select's value. Part of the ControlValueAccessor interface
     * required to integrate with Angular's core forms API.
     *
     * @param value New value to be written to the model.
     */
    writeValue(value: any): void {
        // Untracked: a form control set from an `effect()` writes here synchronously.
        untracked(() => this.applyValue(value));
        this.value.set(value);
    }

    /**
     * Saves a callback function to be invoked when the select's value
     * changes from user input. Part of the ControlValueAccessor interface
     * required to integrate with Angular's core forms API.
     *
     * @param fn Callback to be triggered when the value changes.
     */
    registerOnChange(fn: (value: any) => void): void {
        this.onChange = fn;
    }

    /**
     * Saves a callback function to be invoked when the select is blurred
     * by the user. Part of the ControlValueAccessor interface required
     * to integrate with Angular's core forms API.
     *
     * @param fn Callback to be triggered when the component has been touched.
     */
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    registerOnTouched(fn: () => {}): void {
        this.onTouched = fn;
    }

    /**
     * Disables the select. Part of the ControlValueAccessor interface required
     * to integrate with Angular's core forms API.
     *
     * @param isDisabled Sets whether the component is disabled.
     */
    setDisabledState(isDisabled: boolean): void {
        this.disabled.set(isDisabled);
    }

    /**
     * Checks if the current direction is RTL (right-to-left).
     *
     * @returns True if RTL mode is active, false otherwise.
     */
    isRtl(): boolean {
        return this._dir ? this._dir.value === 'rtl' : false;
    }

    /**
     * Handles all keyboard events for the select.
     * Delegates to appropriate handler based on panel state.
     *
     * @param event The keyboard event to handle.
     */
    handleKeydown(event: KeyboardEvent): void {
        if (this.disabled()) return;

        if (this.panelOpen) {
            this.handleOpenKeydown(event);
        } else {
            this.handleClosedKeydown(event);
        }
    }

    /** Handles focus event on the select element. */
    onFocus() {
        if (!this.disabled()) {
            this.focusedValue.set(true);
        }
    }

    /**
     * Calls the touched callback only if the panel is closed. Otherwise, the trigger will
     * "blur" to the panel when it opens, causing a false positive.
     */
    onBlur() {
        this.focusedValue.set(false);

        if (!this.disabled() && !this.panelOpen) {
            this.onTouched();
        }
    }

    /**
     * Callback that is invoked when the overlay panel has been attached.
     * Sets up position change subscription and closing actions.
     */
    onAttached(): void {
        // `cdkConnectedOverlay` creates and attaches the overlay in one go, so this is the first point it exists.
        this.overlayLayers.adopt(this.overlayDir.overlayRef, this.elementRef.nativeElement);

        this.overlayDir.positionChange.pipe(take(1)).subscribe(() => {
            this._changeDetectorRef.detectChanges();
            this.setOverlayPosition();
            this.scrollbarViewport()?.scrollTo({ top: this.scrollTop });

            this.updateScrollSize();
            this.subscribeToScrolledToBottom();
            // Deliberately out of this frame — see `reanchorPanel`. A microtask still lands before paint.
            queueMicrotask(() => this.reanchorPanel());
        });

        // The option list drives the panel's height, so a change to it can settle the anchor question
        // differently — and the panel is realigned on every such change regardless.
        //
        // Both subscriptions belong to this panel session: `onAttached` runs again on every open, and
        // without the per-session teardown each one would be layered on top of the previous ones. The
        // teardown sits after `delay(1)`, so closing also drops a repositioning that was scheduled but
        // has not fired yet — by then there is no overlay left to position.
        this.optionPositionSubscription.unsubscribe();
        this.optionPositionSubscription = this.options.changes.pipe(delay(1)).subscribe(() => {
            this.updatePanelAnchor();
            this.setOverlayPosition();
        });

        this.subscribeToPanelResize();

        this.closeSubscription.unsubscribe();
        this.closeSubscription = this.closingActions().subscribe(() => this.close());
    }

    /** Element the overlay is positioned and sized against. */
    protected getOverlayOriginElement(): HTMLElement | undefined {
        return this.parentFormField?.getConnectedOverlayOrigin().nativeElement ?? this.trigger()?.nativeElement;
    }

    protected isPanelOpen(): boolean {
        return this.panelOpen;
    }

    /**
     * A `cdk-virtual-scroll-viewport` pins its height to `--kbq-select-panel-size-max-height` in both
     * directions, so its `scrollHeight` follows the cap rather than the content.
     */
    protected override isListHeightPinnedToCap(): boolean {
        return this.withVirtualScroll;
    }

    /** Returns the theme to be used on the panel based on parent form field color. */
    getPanelTheme(): string {
        return this.parentFormField ? `kbq-${this.parentFormField.color()}` : '';
    }

    /**
     * Returns the full set of classes for the panel: base class, multiline modifier, theme and custom `panelClass`.
     *
     * The theme comes from the form field, which does not expose its color as a signal, while the `panelClass`
     * expansion is memoised.
     */
    protected getPanelClasses(): string {
        return [
            'kbq-select__panel',
            this.multilineOptions() && !this.withVirtualScroll ? 'kbq-select__panel_multiline' : '',
            this.getPanelTheme(),
            this.customPanelClasses(),
            this.animationsDisabled ? 'kbq-animations-disabled' : ''
        ]
            .filter(Boolean)
            .join(' ');
    }

    /** Focuses the select element. */
    focus(): void {
        untracked(() => {
            const target = this.getFocusTarget();
            const origin = this.inputModalityDetector.mostRecentModality ?? 'program';

            this.focusMonitor.focusVia(target, origin);
        });
    }

    /** @docs-private */
    protected hasDelegatedTrigger(): boolean {
        return this.delegatedTrigger() !== null;
    }

    /** @docs-private */
    protected hostAriaControls(): string | null {
        return this.panelOpen && !!this.panel() ? this.panelId : null;
    }

    /**
     * Puts the form field's hint and error ids on the current combobox.
     *
     * The form field would otherwise write them on this host. Once the combobox role moves to the
     * projected trigger, the description has to follow it. Ids the consumer already set on that element
     * stay.
     *
     * @docs-private
     */
    setDescribedByIds(ids: string[]): void {
        this.describedByIds = ids;
        this.applyDescribedByIds();
    }

    private getFocusTarget(): HTMLElement {
        // The render effect may not have published the trigger yet. Resolving here covers `focus()` in the
        // same turn as the first render, before that effect runs.
        return this.delegatedTrigger() ?? this.resolveDelegatedTrigger() ?? this.elementRef.nativeElement;
    }

    /**
     * Resolves the projected element that takes over focus, combobox ARIA and active state when the
     * select host has `[tabIndex]="-1"`.
     *
     * Matches `select.html` precedence (`customMatcher` wins over `customTrigger`, and `customTrigger`
     * is not rendered while `empty()`). Only a real, visible, enabled, tabbable DOM element qualifies;
     * `ng-container` or a non-focusable `<kbq-select-matcher>` leaves the host in charge.
     */
    private publishDelegatedTrigger(): void {
        const resolved = this.resolveDelegatedTrigger();

        if (resolved !== this.delegatedTrigger()) {
            this.delegatedTrigger.set(resolved);
        }

        this.applyDescribedByIds();
    }

    /**
     * The projected matcher or trigger, before the focusability check. Attribute changes on this
     * element do not touch the select's inputs, so a mutation observer is what republishes delegation.
     */
    private projectedTriggerCandidate(): HTMLElement | null {
        if (this.tabIndexInput() >= 0) return null;

        const candidate = this.customMatcher()
            ? this.customMatcherElement()?.nativeElement
            : !this.empty() && this.customTrigger()
              ? this.customTriggerElement()?.nativeElement
              : null;

        if (!candidate || typeof candidate !== 'object' || (candidate as { nodeType?: number }).nodeType !== 1) {
            return null;
        }

        return candidate as HTMLElement;
    }

    private watchDelegatedCandidate(element: HTMLElement | null): void {
        if (element === this.observedTrigger) return;

        this.delegatedTriggerObserver?.disconnect();
        this.delegatedTriggerObserver = null;
        this.observedTrigger = element;

        if (!element || typeof MutationObserver === 'undefined') return;

        this.delegatedTriggerObserver = new MutationObserver(() => this.publishDelegatedTrigger());
        this.delegatedTriggerObserver.observe(element, {
            attributes: true,
            attributeFilter: ['disabled', 'hidden', 'tabindex', 'style', 'class', 'aria-hidden', 'href']
        });
    }

    private resolveDelegatedTrigger(): HTMLElement | null {
        const candidate = this.projectedTriggerCandidate();

        return this.isDelegatableTriggerElement(candidate) ? candidate : null;
    }

    private isDelegatableTriggerElement(element: HTMLElement | null): element is HTMLElement {
        if (!this.isBrowser || !element) return false;

        if (!element.isConnected) return false;

        const triggerElement = this.trigger()?.nativeElement as HTMLElement | undefined;

        if (triggerElement && !triggerElement.contains(element)) return false;

        // `combobox` is not a permitted override for a link with an `href`.
        if ((element.tagName === 'A' || element.tagName === 'AREA') && element.hasAttribute('href')) return false;

        // A nonnegative `tabIndex` is not proof the browser can focus the element. `isFocusable`
        // without `ignoreVisibility` also demands layout geometry, which a `display: none` ancestor
        // removes in a browser and which jsdom never has — so the ancestor styles are checked here,
        // and the checker still rejects a disabled control or `tabindex="-1"`.
        if (!this.isShownForFocus(element)) return false;

        return (
            this.interactivityChecker.isFocusable(element, { ignoreVisibility: true }) &&
            this.interactivityChecker.isTabbable(element)
        );
    }

    /**
     * Whether `element` is hidden by its own or an ancestor's `hidden` attribute, `display: none`,
     * or `visibility`. The button's own computed `display` stays untouched when a wrapper is hidden.
     */
    private isShownForFocus(element: HTMLElement): boolean {
        const view = element.ownerDocument.defaultView;

        for (let node: Element | null = element; node; node = node.parentElement) {
            if (node instanceof HTMLElement && node.hasAttribute('hidden')) return false;

            if (!view) continue;

            const style = view.getComputedStyle(node);

            if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') {
                return false;
            }
        }

        return true;
    }

    private applyDescribedByIds(): void {
        const host = this.elementRef.nativeElement;
        const target = untracked(this.delegatedTrigger) ?? host;

        if (this.describedByTarget && this.describedByTarget !== target) {
            writeDescribedByIds(this.describedByTarget, []);
        }

        writeDescribedByIds(target, this.describedByIds);
        this.describedByTarget = target;
    }

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    onContainerClick(event?: MouseEvent) {
        // The click that opened the panel reaches the form field after the select. In an application with zone.js
        // the panel has rendered and focused its active option by then, so the focus is left to the panel. Any
        // other click on the field, such as one on a prefix that blurred the panel to the body, brings the focus back.
        const target = event && _getEventTarget(event);

        if (this.panelOpen && target instanceof Node && this.elementRef.nativeElement.contains(target)) return;

        this.focus();
    }

    /**
     * Handles removal of a matched item in the trigger.
     *
     * @param option The option to remove from selection.
     * @param $event The mouse or keyboard event that triggered the removal.
     */
    onRemoveMatcherItem(option: KbqOptionBase, $event: Event): void {
        // The trigger toggles the panel on click and on Enter/Space — neither belongs to this control.
        $event.stopPropagation();
        $event.preventDefault();

        const triggerElement = this.trigger()?.nativeElement as HTMLElement | undefined;
        const activeElement = _getFocusedElementPierceShadowDom();
        const hadFocus = !!triggerElement && !!activeElement && triggerElement.contains(activeElement);
        const eventTarget = $event.target instanceof Element ? $event.target : null;
        const removedControl = eventTarget?.closest<HTMLElement>('[kbqTagRemove]') ?? null;
        // Index among the buttons that are actually in the tab order. A custom tag can omit the
        // button, so the option's place in the selection is not the button's place.
        const controlsBefore = triggerElement
            ? Array.from(triggerElement.querySelectorAll<HTMLElement>('[kbqTagRemove]')).filter(
                  (control) => control.tabIndex >= 0
              )
            : [];
        const removedIndex = removedControl ? controlsBefore.indexOf(removedControl) : -1;
        const origin = this.inputModalityDetector.mostRecentModality ?? 'program';

        option.deselect();

        if (!hadFocus || !triggerElement) return;

        // A click on the remove control focuses that button. With the panel open, following focus onto the
        // next chip pulls it out of the search field and the option list. Put it back on the search, or on
        // the combobox when the panel has no search. With the panel closed, the removed control is destroyed
        // on the next render, so move focus to the next visible remove control or back to the select
        // (WCAG 2.4.3). A `selectionChange` handler may have moved focus on purpose; that target wins.
        afterNextRender(
            () => {
                const activeNow = _getFocusedElementPierceShadowDom();
                const host = this.elementRef.nativeElement;
                const insideHost = !!activeNow && host.contains(activeNow);
                const focusDropped =
                    !activeNow ||
                    activeNow === host.ownerDocument.body ||
                    activeNow === host.ownerDocument.documentElement;

                if (!insideHost && !focusDropped) return;

                if (this.panelOpen) {
                    // The search field is projected into the overlay, outside the select host.
                    const panelElement = this.panel()?.nativeElement as HTMLElement | undefined;
                    const searchInput = panelElement?.querySelector<HTMLElement>('.kbq-select__search-container input');

                    if (searchInput && this.search() && this.shouldShowSearch()) {
                        this.focusMonitor.focusVia(searchInput, origin);
                    } else {
                        this.focusMonitor.focusVia(host, origin);
                    }

                    return;
                }

                const removeControls = Array.from(
                    triggerElement.querySelectorAll<HTMLElement>('[kbqTagRemove]')
                ).filter((control) => control.tabIndex >= 0);
                const next =
                    removedIndex < 0
                        ? undefined
                        : removeControls[Math.min(removedIndex, Math.max(removeControls.length - 1, 0))];

                this.focusMonitor.focusVia(next ?? host, origin);
            },
            { injector: this.injector }
        );
    }

    /** Accessible name of the control that removes a selected value from the trigger. */
    protected removeItemAriaLabel(option: KbqOptionBase): string {
        return `${this.a11yLocaleConfiguration().remove} ${option.viewValue}`.trim();
    }

    /** Calculates the number of hidden items in multiple selection mode and updates `hiddenItems`. */
    calculateHiddenItems = (): void => untracked(() => this.measureHiddenItems());

    private measureHiddenItems(): void {
        if (
            !this.isBrowser ||
            this.customTrigger() ||
            this.customMatcher() ||
            this.empty() ||
            !this.multiple ||
            this.multiline()
        )
            return;

        const { totalItemsWidth, visibleItems } = this.hiddenItemsMeasurer.measure(this.trigger()!.nativeElement);

        this.hiddenItemsCount.set((this.selected as ArrayLike<KbqOptionBase>).length - visibleItems);
        this.visibleTriggerItems.set(visibleItems || null);

        if (!this.hiddenItems()) return;

        // The counter is measured below, so it has to be rendered with the new count first.
        this._changeDetectorRef.detectChanges();

        const itemsCounter = this.trigger()!.nativeElement.querySelector('.kbq-select__match-hidden-text');
        const matcherList = this.trigger()!.nativeElement.querySelector('.kbq-select__match-list');

        if (!itemsCounter || !matcherList) return;

        const itemsCounterShowed = itemsCounter.offsetTop < itemsCounter.offsetHeight;
        const itemsCounterWidth: number = Math.floor(itemsCounter.getBoundingClientRect().width);
        const matcherListWidth: number = Math.floor(matcherList.getBoundingClientRect().width);
        const matcherWidth: number = matcherListWidth + (itemsCounterShowed ? itemsCounterWidth : 0);

        if (itemsCounterShowed && totalItemsWidth < matcherWidth) {
            // Everything fits once the counter goes away, so nothing is clipped after all.
            this.hiddenItemsCount.set(0);
            this.visibleTriggerItems.set(null);
        }
    }

    /**
     * Gets the height of a single option item.
     *
     * @returns The height in pixels of the first option, or 0 if no options exist.
     */
    getItemHeight(): number {
        // TODO: nothing in the library uses it; kept as public API at the DS-2196 review. Document or deprecate it.
        return this.options.first ? this.options.first.getHeight() : 0;
    }

    /**
     * Handles click events on the select.
     * Closes the panel if click is inside the footer.
     *
     * @param $event The mouse event to handle.
     */
    handleClick($event: MouseEvent) {
        const footer = this.footer()?.nativeElement;

        if (!footer?.contains($event.target as Node)) return;

        // The click closes the panel, so whatever holds focus inside it is about to be detached along with
        // it: a footer control, the search field, or the option the panel focused when it opened. Safari
        // and Firefox do not focus a button on click at all, and clicking a part of the footer that takes
        // no focus of its own — a caption, the padding around a row — blurs to the body; either way the
        // reader would be left with the tab order restarted at the top of the document, so the field takes
        // focus back. Focus a handler moved somewhere of its own is outside the panel and stays put.
        const activeElement = _getFocusedElementPierceShadowDom();
        const shouldRestoreFocus =
            !activeElement ||
            activeElement === footer.ownerDocument.body ||
            this.panel()?.nativeElement.contains(activeElement) === true;

        this.close();

        if (shouldRestoreFocus) {
            this.focus();
        }
    }

    /** Whether TAB should stop on a footer control. */
    private isFooterTabStop(element: HTMLElement): boolean {
        // The checker reads the `disabled` attribute, which an `a` cannot carry — the class is what marks
        // one, and the theme greys it out and takes it out of the pointer's reach to match.
        if (element.classList.contains(FOOTER_DISABLED_CLASS)) {
            return false;
        }

        // `ignoreVisibility` skips the one check that needs layout, which the panel does not always have
        // when the key arrives; the rest is attribute reading, so this answers under jsdom too.
        return (
            this.interactivityChecker.isFocusable(element, { ignoreVisibility: true }) &&
            this.interactivityChecker.isTabbable(element)
        );
    }

    /**
     * Moves focus to the footer control next to `current` — the first one when focus is still outside the
     * footer — and reports whether it landed. Every element is offered to `InteractivityChecker` rather
     * than matched against a hand-written selector, which would drift from what the browser considers a
     * tab stop.
     */
    private focusNextInFooter(footer: HTMLElement, current: HTMLElement | null, backwards: boolean): boolean {
        const candidates = Array.from(footer.querySelectorAll<HTMLElement>('*')).filter((element) =>
            this.isFooterTabStop(element)
        );
        const index = current ? candidates.indexOf(current) : -1;

        // Focus sits on something in the footer that is not a tab stop of its own, so there is no position
        // to walk from. Leave TAB to close the panel rather than restarting the walk from either end.
        if (current && index < 0) return false;

        const remaining = backwards ? candidates.slice(0, Math.max(index, 0)).reverse() : candidates.slice(index + 1);

        for (const candidate of remaining) {
            // `preventScroll` because WebKit defers the implicit reveal to a later rendering update, where
            // it lands after — and undoes — any scrolling the reader did in the meantime.
            candidate.focus({ preventScroll: true });

            // A control can still refuse focus, so the next candidate gets its turn and TAB falls through
            // to close the panel once none of them take it.
            if (_getFocusedElementPierceShadowDom() === candidate) return true;
        }

        return false;
    }

    /** @docs-private */
    setSelectedOptionsByClick(option: KbqOption) {
        // `KbqOption.handleClick` routes a shift-click straight here, skipping the `disabled`/`selectable`
        // check that `selectViaInteraction` applies to a plain click — so the guard has to live here.
        // It precedes `setActiveItem` deliberately: the range anchor must not come to rest on an option
        // the user cannot toggle, or the next shift-range would take its direction from that option's
        // (unchangeable) selected state. Mirrors `KbqTreeSelection.setSelectedOptionsByClick`.
        if (option.disabled || !option.selectable()) {
            return;
        }

        if (this.multiple || this.multiline()) {
            this.keyManager.setActiveItem(option);
            // The key manager's list, not `options`: with the "select all" row rendered the two are offset
            // by one, and a range read off `options` would land on the wrong options entirely.
            const options = this.navigableOptions.toArray();

            let fromIndex = this.keyManager.previousActiveItemIndex;
            let toIndex = (this.keyManager.previousActiveItemIndex = this.keyManager.activeItemIndex);

            // There is no anchor to build a range from — `clear()` resets the active item to `-1`, and
            // `slice(-1, …)` would silently resolve to an empty range and select nothing at all.
            if (fromIndex < 0) {
                this.toggleOption(option);

                return;
            }

            const selectedOptionState = options[fromIndex]?.selected;

            if (toIndex === fromIndex) {
                this.toggleOption(option);

                return;
            }

            if (fromIndex > toIndex) {
                [fromIndex, toIndex] = [toIndex, fromIndex];
            }

            options
                .slice(fromIndex, toIndex + 1)
                .filter((item) => !item.disabled && item.selectable())
                .forEach((option) => {
                    if (selectedOptionState) {
                        option.select();
                    } else {
                        option.deselect();
                    }
                });
        } else {
            this.toggleOption(option);
        }
    }

    /**
     * Flips the selected state of a single option through the option itself.
     *
     * Toggling the selection model directly would not do: only the option's own selection change reaches
     * `onSelect`, which is what writes the value back to the form control — every branch above relies on
     * the same path.
     */
    private toggleOption(option: KbqOption): void {
        if (option.selected) {
            option.deselect();
        } else {
            option.select();
        }
    }

    /** @docs-private */
    protected shouldShowSearch(): boolean {
        return this.isSearchVisible(this.searchMinOptionsThreshold(), this.search(), this.options?.length ?? 0);
    }

    /**
     * Reports whether the trigger is on screen, so the hidden items are re-measured once it appears.
     *
     * An `IntersectionObserver` rather than a geometry probe in `ngDoCheck`: reading `offsetTop` forces a
     * synchronous layout, and `ngDoCheck` runs on every change detection cycle of every ancestor.
     */
    private observeVisibility(): void {
        // TypeScript declares the observer constructors on `globalThis` rather than on `Window`, so the
        // injected window has to be widened before one of them can be read off it.
        const view = this.window as Window & typeof globalThis;

        if (!this.isBrowser || typeof view.IntersectionObserver !== 'function') return;

        const observer = new view.IntersectionObserver(
            ([entry]) => entry && this.visibleChanges.next(entry.isIntersecting)
        );

        observer.observe(this.elementRef.nativeElement);
        this.destroyRef.onDestroy(() => observer.disconnect());
    }

    /** Whether a modal paints over the panel, so that clicks inside the modal leave the panel open. */
    private isCoveredByModal(): boolean {
        const host = this.overlayDir.overlayRef.hostElement;
        const overlays = Array.from(this.overlayContainer.getContainerElement().children);
        const modalIndex = overlays.findIndex((overlay) => overlay.classList.contains('kbq-modal-overlay'));

        if (modalIndex === -1) {
            return false;
        }

        const panelIndex = overlays.indexOf(host);

        // A panel on an overlay layer paints under the whole application-wide container.
        return panelIndex === -1 || panelIndex < modalIndex;
    }

    /**
     * Creates an observable of actions that should close the select panel.
     * Includes outside pointer events and overlay detachments.
     */
    private closingActions() {
        const overlay = this.overlayDir.overlayRef;
        // used for calling toggle on select from outside of component
        const outsidePointerEvents = overlay
            .outsidePointerEvents()
            .pipe(delay(0))
            .pipe(filter(() => !this.isCoveredByModal()));
        const escape = overlay.keydownEvents().pipe(
            filter((event) => event.keyCode === ESCAPE && !hasModifierKey(event)),
            tap((event) => event.preventDefault())
        );

        return merge(outsidePointerEvents, escape, overlay.detachments());
    }

    /** Gets the height of the options container element. */
    private getHeightOfOptionsContainer(): number {
        return kbqGetElementHeight(this.optionsContainer().nativeElement);
    }

    /** Updates the keyboard manager scroll size based on options container height. */
    protected override updateScrollSize(): void {
        if (!this.options.first) {
            return;
        }

        const optionHeight = this.options.first.getHeight();

        // `getHeight()` is 0 whenever the option is not laid out (SSR, jsdom, `display: none`);
        // dividing by it would hand the key manager a `NaN` page size.
        if (!optionHeight) {
            return;
        }

        this.keyManager.withScrollSize(Math.floor(this.getHeightOfOptionsContainer() / optionHeight));
    }

    /**
     * Subscribes to scroll events of the options panel and emits `scrolledToBottom`
     * when the panel reaches `scrolledToBottomOffset` pixels from the bottom.
     * Re-subscribes on every panel attach; auto-unsubscribes when the panel closes
     * or the component is destroyed.
     */
    private subscribeToScrolledToBottom(): void {
        this.scrollSubscription.unsubscribe();

        const virtualScrollViewport = this.virtualScrollViewport();
        const distance =
            this.withVirtualScroll && virtualScrollViewport
                ? virtualScrollViewport
                      .elementScrolled()
                      .pipe(map(() => this.virtualScrollViewport()!.measureScrollOffset('bottom')))
                : fromEvent(this.optionsContainer().nativeElement, 'scroll').pipe(
                      map(() => {
                          const element = this.optionsContainer().nativeElement;

                          return element.scrollHeight - element.scrollTop - element.clientHeight;
                      })
                  );

        this._ngZone.runOutsideAngular(() => {
            this.scrollSubscription = distance
                .pipe(
                    auditTime(SCROLLED_TO_BOTTOM_THROTTLE_TIME),
                    map((distance) => distance <= this.scrolledToBottomOffset()),
                    distinctUntilChanged(),
                    filter(Boolean),
                    takeUntilDestroyed(this.destroyRef),
                    takeUntil(this.closedStream)
                )
                .subscribe(() => this._ngZone.run(() => this.scrolledToBottom.emit()));
        });
    }

    /** Handles keyboard events while the select is closed. */
    private handleClosedKeydown(event: KeyboardEvent): void {
        const keyCode = event.keyCode;
        const isArrowKey = [DOWN_ARROW, UP_ARROW, LEFT_ARROW, RIGHT_ARROW].includes(keyCode);
        const isOpenKey = [ENTER, SPACE].includes(keyCode);

        // Open the select on ALT + arrow key to match the native <select>
        if (isOpenKey || ((this.multiSelection || event.altKey) && isArrowKey)) {
            event.preventDefault(); // prevents the page from scrolling down when pressing space
            this.open();
        } else if (!this.multiSelection) {
            this.keyManager.onKeydown(event);
        }
    }

    /** Handles keyboard events when the select is open. */
    private handleOpenKeydown(event: KeyboardEvent): void {
        const keyCode = event.keyCode;
        const isArrowKey = keyCode === DOWN_ARROW || keyCode === UP_ARROW;

        const footer = this.footer()?.nativeElement;
        const focusInFooter = !!footer && footer.contains(event.target as Node);
        const closesPanel = (isArrowKey && event.altKey) || keyCode === ESCAPE || keyCode === TAB;

        // TAB otherwise closes the panel outright, which leaves everything in the footer reachable by
        // mouse alone — an action row, but equally the plain link the docs show. Walking the footer's
        // focusable content rather than one known element keeps every variant reachable and lets TAB
        // step through several of them, in either direction, before it finally closes. A SHIFT + TAB
        // from outside the footer is left alone, so it still closes the panel instead of entering it
        // backwards.
        if (
            keyCode === TAB &&
            footer &&
            (focusInFooter || !event.shiftKey) &&
            this.focusNextInFooter(footer, focusInFooter ? (event.target as HTMLElement) : null, event.shiftKey)
        ) {
            event.preventDefault();

            return;
        }

        // Once focus is in the footer the select must stop steering: the branches below `preventDefault()`
        // ENTER/SPACE, which would cancel the focused control's own activation, and hand every other key
        // to the key manager, which drags focus back into the option list. Closing the panel stays the
        // select's business — ALT + arrow included; everything else belongs to the footer.
        if (focusInFooter && !closesPanel) {
            return;
        }

        if (closesPanel) {
            // Close the select on ALT + arrow key to match the native <select>
            event.preventDefault();

            // Prevent ESCAPE from bubbling to ancestor (when inside overlay)
            if (keyCode === ESCAPE) {
                event.stopPropagation();
            }

            this.close();
            this.focus();
        } else if (keyCode === HOME) {
            event.preventDefault();

            this.keyManager.setFirstItemActive();
        } else if (keyCode === END) {
            event.preventDefault();

            this.keyManager.setLastItemActive();
        } else if (keyCode === PAGE_UP) {
            event.preventDefault();

            this.keyManager.setPreviousPageItemActive();
        } else if (keyCode === PAGE_DOWN) {
            event.preventDefault();

            this.keyManager.setNextPageItemActive();
        } else if ((keyCode === ENTER || keyCode === SPACE) && this.keyManager.activeItem) {
            event.preventDefault();

            // The row is not selectable, so `selectViaInteraction()` would be a no-op on it. Handling it
            // here covers both focus positions — the row itself and the search field the panel keeps
            // focus in while the row is merely active.
            if (this.keyManager.activeItem === this.selectAllOption()) {
                this.toggleSelectAll();
            } else {
                this.keyManager.activeItem.selectViaInteraction();
            }
        } else if (this.multiSelection && isSelectAll(event)) {
            this.selectAllHandler(event, this);
        } else {
            const previouslyFocusedIndex = this.keyManager.activeItemIndex;

            this.keyManager.onKeydown(event);

            if (
                this.multiSelection &&
                isArrowKey &&
                event.shiftKey &&
                this.keyManager.activeItem &&
                this.keyManager.activeItemIndex !== previouslyFocusedIndex
            ) {
                this.keyManager.activeItem.selectViaInteraction();
            }

            // Ensure the active option's keyboard-focus indicator is shown even when the
            // index didn't change (e.g. ArrowDown on a single-option list) — without this
            // the panel never gains `cdk-keyboard-focused` and the active border is hidden.
            if (isArrowKey && this.keyManager.activeItemIndex === previouslyFocusedIndex) {
                this.keyManager.activeItem?.focus();
            }

            const search = this.search();

            if (search && this.shouldShowSearch()) {
                search.focus();
            }

            if (search && (this.keyManager.isTyping() || [BACKSPACE, DELETE].includes(keyCode))) {
                clearTimeout(this.highlightOptionTimeout);

                this.highlightOptionTimeout = setTimeout(() => this.highlightCorrectOption());
            }
        }
    }

    /**
     * Initializes the selection based on the current value.
     * Defers execution to avoid change detection errors.
     */
    private initializeSelection(): void {
        // Several triggers land in the same turn — `options.changes`, the comparator effect, a value change.
        // They would all apply the identical value, so the first one queued does the work for all of them.
        if (this.pendingSelectionInit) return;

        this.pendingSelectionInit = true;

        // Defer setting the value in order to avoid the "Expression
        // has changed after it was checked" errors from Angular.
        void Promise.resolve().then(() => {
            this.pendingSelectionInit = false;

            this.setSelectionByValue(this.ngControl ? this.ngControl.value : this.value());
        });
    }

    /**
     * Whether every rendered option already carries the selected state that applying `value` would
     * produce, matching how {@link setSelectionByValue} and {@link getCorrespondOption} resolve values.
     */
    private selectionMatchesValue(value: any, options: readonly KbqOption[]): boolean {
        const selected = options.filter((option) => option.selected);

        if (this.multiSelection && value) {
            if (!Array.isArray(value)) return false;

            const matches = (option: KbqOption, currentValue: any) =>
                this.optionMatchesValue(option, currentValue, true);

            return (
                kbqSelectedOptionsMatchValues(selected, value, matches) &&
                kbqSelectionCoversValues(options, selected, value, matches)
            );
        }

        const matches = (option: KbqOption, currentValue: any) => this.optionMatchesValue(option, currentValue, false);

        return (
            kbqSelectedOptionsMatchValues(selected, [value], matches) &&
            kbqSelectionCoversValues(options, selected, [value], matches)
        );
    }

    /** Whether any rendered option matches the model value. */
    private optionsMatchValue(value: any, options: readonly KbqOption[]): boolean {
        if (this.multiSelection && value) {
            if (!Array.isArray(value)) return false;

            return value.some((currentValue) =>
                options.some((option) => this.optionMatchesValue(option, currentValue, true))
            );
        }

        return options.some((option) => this.optionMatchesValue(option, value, false));
    }

    /**
     * Whether a rendered selected option keeps the selection when its value changes to a fresh object
     * that the default comparator cannot match to the model value: the captured value is the model value
     * itself, no option matches it, and the row still displays the captured label, so re-applying would
     * only replace the rendered option with a hidden copy. A custom comparator answers identity itself,
     * and a primitive has no fresh-object rebuild — a rebound primitive is another item — so both detach.
     */
    private shouldKeepReboundSelection(value: any, options: readonly KbqOption[]): boolean {
        if (this.withVirtualScroll || this.showPreselectedValues()) return false;
        if (this.compareWith() !== defaultCompareWith) return false;
        if (this.optionsMatchValue(value, options)) return false;

        const selected = options.filter((option) => option.selected);

        if (!selected.length) return false;

        const values = this.multiSelection && Array.isArray(value) ? value : [value];

        return selected.every((option) => {
            const copy = this.selectedOptionCopies.get(option);

            return (
                !!copy &&
                typeof copy.value === 'object' &&
                copy.value !== null &&
                option.viewValue === copy.viewValue &&
                values.some((currentValue) => Object.is(copy.value, currentValue))
            );
        });
    }

    /**
     * Whether `option` carries `value` under the current comparator. A nullish value normally matches no
     * option (null is the reset value); `allowNullish` lets multi-select writes pair null with null.
     */
    private optionMatchesValue(option: KbqOptionBase, value: any, allowNullish: boolean): boolean {
        if (option.value == null || value == null) {
            return allowNullish && option.value == null && value == null;
        }

        return runCompareWith(this.compareWith(), option.value, value);
    }

    /**
     * Rebuilds the key manager's list — the "select all" row first, then the projected options — and
     * re-applies the panel's initial highlight whenever the row is what just joined that list.
     *
     * Both callers have to be able to do the second part: whichever of the view query and
     * `options.changes` runs first is the one that brings the row in, and the other then sees a list
     * it is already part of.
     */
    private syncNavigableOptions(): void {
        const selectAllOption = this.selectAllOption();
        const options = this.options?.toArray() ?? [];
        // The row is created together with the overlay, so the highlight `openPanel()` applies is
        // computed against a list that does not hold it yet and lands on the option below it instead.
        // Re-apply it the moment the row takes the lead — the call is idempotent for every other case.
        const selectAllOptionAppeared = !!selectAllOption && this.navigableOptions.first !== selectAllOption;

        this.navigableOptions.reset(selectAllOption ? [selectAllOption, ...options] : options);
        this.navigableOptions.notifyOnChanges();

        if (this.withVirtualScroll && this.keyManager.activeItem) {
            const activeItem = this.keyManager.activeItem;

            // Under virtual scroll the active option either left the rendered window (stale) or had its
            // view recycled for another item (which resets `active` via `valueInput`). Drop it from the
            // key manager so keyboard actions and `aria-activedescendant` do not target an offscreen or
            // recycled option.
            if (this.keyManager.isActiveItemStale() || !activeItem.active) {
                this.clearActiveItem(activeItem);
            }
        }

        if (selectAllOptionAppeared && this.panelOpen) {
            this.highlightCorrectOption();
        }
    }

    /** Selects the options of `value` once the options are settled; until then `initializeSelection` does. */
    private applyValue(value: any): void {
        this.selectionValue = value;

        if (this.contentReady) {
            this.setSelectionByValue(value);
        }
    }

    /**
     * Sets the selected option based on a value.
     * If no option can be found with the designated value, the select trigger is cleared.
     *
     * @param value The value to select. Can be a single value or array for multiple selection.
     */
    private setSelectionByValue(value: any | any[]): void {
        const selectionModel = this.selectionModel;

        // Created in `ngOnInit`, before the options a value is selected among.
        if (!selectionModel) return;

        // Restored rather than cleared: a value written while this one is applied must not end the outer write.
        const wasWritingValue = this.writingValue;

        this.writingValue = true;

        try {
            this.previousSelectionModelSelected = selectionModel.selected;

            if (this.multiSelection && value) {
                if (!Array.isArray(value)) {
                    throw getKbqSelectNonArrayValueError();
                }

                selectionModel.clear();
                const usedOptions = new Set<KbqOptionBase>();

                value.forEach((currentValue: any) => this.selectValue(currentValue, selectionModel, usedOptions, true));
                this.sortValues();
            } else {
                selectionModel.clear();
                const correspondingOption = this.selectValue(value, selectionModel);

                // Shift focus to the active item. Note that we shouldn't do this in multiple
                // mode, because we don't know what option the user interacted with last.
                // While the panel is open and the user is already navigating a still-present
                // active item, keep it as is: `options.changes` re-runs this method on every
                // appended chunk (e.g. paging), and re-activating the selected option would
                // focus it and scroll the list back to it.
                if (
                    correspondingOption &&
                    !this.withVirtualScroll &&
                    (!this.panelOpen || this.keyManager.isActiveItemStale())
                ) {
                    this.keyManager.setActiveItem(correspondingOption);
                }
            }
        } finally {
            this.writingValue = wasWritingValue;
        }

        this._changeDetectorRef.markForCheck();
    }

    /**
     * Finds the option that corresponds to the given value.
     *
     * @param value The value to find.
     * @param usedOptions Options already selected for an earlier entry of the same value array.
     * @param allowNullish Whether a nullish value may match a nullish option value.
     * @returns The matching option or undefined if not found.
     */
    private getCorrespondOption(
        value: any,
        usedOptions?: Set<KbqOptionBase>,
        allowNullish = false
    ): KbqOptionBase | undefined {
        return [
            ...this.options.toArray(),
            ...this.previousSelectionModelSelected.map((option) => this.resolveSelectedOption(option))
            // Treat null as a special reset value.
        ].find((option: KbqOptionBase) => {
            if (usedOptions?.has(option)) return false;

            return this.optionMatchesValue(option, value, allowNullish);
        });
    }

    /**
     * Finds and selects an option based on its value.
     *
     * @returns Option that has the corresponding value, when it is currently rendered.
     */
    private selectValue(
        value: any,
        selectionModel: SelectionModel<KbqOptionBase>,
        usedOptions?: Set<KbqOptionBase>,
        allowNullish = false
    ): KbqOption | undefined {
        const correspondingOption = this.getCorrespondOption(value, usedOptions, allowNullish);

        if (correspondingOption) {
            selectionModel.select(correspondingOption);
            this.captureSelectedOptionCopy(correspondingOption);
            usedOptions?.add(correspondingOption);

            // Only a currently rendered option can be activated in the key manager.
            return this.options.find((option) => option === correspondingOption);
        }

        const virtualOption = this.createVirtualOptionForValue(value);

        if (virtualOption) {
            selectionModel.select(virtualOption);
        }

        return undefined;
    }

    /**
     * Builds a detached option for a value whose `KbqOption` is not rendered, or returns `undefined`
     * when the value cannot be resolved and the consumer gave no way to render it.
     */
    private createVirtualOptionForValue(value: any): KbqVirtualOption | undefined {
        // Treat null as a special reset value, the same way `getCorrespondOption` does.
        if (value == null) return undefined;

        if (this.withVirtualScroll) {
            const source = this.cdkVirtualForOf()?.cdkVirtualForOf;
            const correspondingOptionVirtual =
                source instanceof Array ? source.find((item) => this.compareWith()(item, value)) : undefined;

            if (correspondingOptionVirtual) {
                return this.createVirtualOption(correspondingOptionVirtual);
            }

            // The value is missing from the currently loaded data (server-side search, a narrowed down
            // source) — it can still be rendered when a `virtualOptionFactory` maps it to a label.
            return this.virtualOptionFactory() ? this.createVirtualOption(value) : undefined;
        }

        // Without virtual scroll the whole list is rendered, so a value that matched nothing is only
        // kept in the selection when the consumer opted into unresolved values.
        return this.showPreselectedValues() ? this.createVirtualOption(value) : undefined;
    }

    /**
     * Single entry point for building a `KbqVirtualOption` from a raw value.
     * Uses the consumer-provided `virtualOptionFactory` when set, otherwise
     * wraps the raw value with the select's current `disabled` state.
     */
    private createVirtualOption(value: any): KbqVirtualOption {
        const virtualOptionFactory = this.virtualOptionFactory();

        return virtualOptionFactory ? virtualOptionFactory(value) : new KbqVirtualOption(value, this.disabled());
    }

    /**
     * Remembers the value and the label of a selected option while its view is still live, so that the
     * selection survives the view being recycled by `cdk-virtual-scroll` for another item.
     */
    private captureSelectedOptionCopy(option: KbqOptionBase): void {
        if (option instanceof KbqVirtualOption) return;

        this.selectedOptionCopies.set(option, new KbqVirtualOption(option.value, option.disabled, option.viewValue));
    }

    /** Copy of `option` when its view has been recycled for another item, otherwise `option` itself. */
    private resolveSelectedOption(option: KbqOptionBase): KbqOptionBase {
        const copy = this.selectedOptionCopies.get(option);

        if (!copy) return option;

        // A value that no longer matches the copy means the view was recycled for another item. A
        // comparator that throws reads as "no match" here too, falling back to the value actually selected.
        return runCompareWith(this.compareWith(), option.value, copy.value) ? option : copy;
    }

    /** Clears the active highlight on `option` and drops it from `keyManager` without emitting `change`. */
    private clearActiveItem(option: KbqOption): void {
        option.setInactiveStyles();
        this.keyManager.updateActiveItem(-1);
    }

    /**
     * Clears the active option before change detection when `cdk-virtual-scroll` scrolls it out of the
     * rendered window or replaces its data slot with a different item. Covers in-place rewrites with
     * `Object.is`-equal values (duplicate primitive values or options without `[value]`) where
     * `KbqOption.valueInput` alone does not change, while preserving equal-value immutable refreshes.
     */
    private initVirtualScrollActiveSync(): void {
        const cdkVirtualForOf = this.cdkVirtualForOf();
        const viewport = this.virtualScrollViewport();

        if (!cdkVirtualForOf || !viewport) return;

        let renderedData: readonly unknown[] = [];
        let renderedRange: ListRange = { start: 0, end: 0 };

        cdkVirtualForOf.dataStream.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((nextData) => {
            const activeItem = this.keyManager.activeItem;

            if (activeItem) {
                const optionIndex = this.options.toArray().indexOf(activeItem);

                if (optionIndex > -1) {
                    const absoluteIndex = renderedRange.start + optionIndex;
                    const prevItem = renderedData[absoluteIndex];
                    const nextItem = nextData[absoluteIndex];
                    const isSameItem =
                        absoluteIndex < nextData.length && runCompareWith(this.compareWith(), prevItem, nextItem);

                    if (!isSameItem) {
                        this.clearActiveItem(activeItem);
                    }
                }
            }

            renderedData = nextData;
        });

        viewport.renderedRangeStream.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((nextRange) => {
            const activeItem = this.keyManager.activeItem;

            if (activeItem) {
                const optionIndex = this.options.toArray().indexOf(activeItem);

                if (optionIndex > -1) {
                    const absoluteIndex = renderedRange.start + optionIndex;

                    if (absoluteIndex < nextRange.start || absoluteIndex >= nextRange.end) {
                        this.clearActiveItem(activeItem);
                    }
                }
            }

            renderedRange = nextRange;
        });
    }

    /** Sets up a key manager to listen to keyboard events on the overlay panel. */
    private initKeyManager() {
        const typeAheadDebounce = 200;

        this.keyManager
            .withTypeAhead(typeAheadDebounce, this.search() ? -1 : 0)
            .withVerticalOrientation()
            .withHorizontalOrientation(this.isRtl() ? 'rtl' : 'ltr');

        this.keyManager.change.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            if (this.panelOpen && this.panel()) {
                this.scrollActiveOptionIntoView();

                this.search()?.focus();
            } else if (
                !this.panelOpen &&
                !this.multiSelection &&
                this.keyManager.activeItem &&
                // The active option follows a written value; selecting it again would report it as the user's.
                !this.writingValue
            ) {
                this.keyManager.activeItem.selectViaInteraction();
            }
        });
    }

    /** Drops current option subscriptions and IDs and resets from scratch. */
    private resetOptions(): void {
        this.optionSelectionChanges
            .pipe(takeUntilDestroyed(this.destroyRef), takeUntil(this.options.changes))
            .subscribe((event) => {
                this.onSelect(event.source, event.isUserInput);

                if (event.isUserInput && !this.multiSelection && this.panelOpen) {
                    this.close();
                    this.focus();
                }
            });

        // Listen to changes in the internal state of the options and react accordingly.
        // Handles cases like the labels of the selected options changing.
        (this.options.length ? merge(...this.options.map((option) => option.stateChanges)) : EMPTY)
            .pipe(takeUntilDestroyed(this.destroyRef), takeUntil(this.options.changes))
            .subscribe(() => this._changeDetectorRef.markForCheck());
    }

    /** Invoked when an option is clicked. */
    private onSelect(option: KbqOption, isUserInput: boolean): void {
        const selectionModel = this.selectionModel;

        // Options report selections once the content is initialized, after `ngOnInit` created the model.
        if (!selectionModel) return;

        const wasSelected = selectionModel.isSelected(option);

        if (option.value == null && !this.multiSelection) {
            option.deselect();
            selectionModel.clear();
            this.propagateChanges(option.value);
        } else {
            if (option.selected) {
                selectionModel.select(option);
                this.captureSelectedOptionCopy(option);
            } else {
                selectionModel.deselect(option);
            }

            if (isUserInput) {
                this.keyManager.setActiveItem(option);
            }

            if (this.multiSelection) {
                this.sortValues();
            }
        }

        // `toggleSelectAll` propagates once for the whole batch instead.
        if (!this.selectAllInProgress && wasSelected !== selectionModel.isSelected(option)) {
            this.propagateChanges();
        }

        this._changeDetectorRef.markForCheck();
    }

    /** Sorts the selected values based on their order in the panel. */
    private sortValues() {
        const selectionModel = this.selectionModel;

        if (this.multiSelection && selectionModel) {
            const options = this.options.toArray();
            const sortComparator = this.sortComparator();

            if (sortComparator) {
                selectionModel.sort((a, b) => sortComparator(a, b, options));
            } else {
                // Panel order is fixed for the whole sort, so it is indexed once rather than rescanned
                // by an `indexOf` on each of the comparator's O(n log n) calls.
                const panelOrder = new Map<KbqOptionBase, number>(options.map((option, index) => [option, index]));

                selectionModel.sort((a, b) => {
                    // See `sortComparator`. A selected value with no rendered option — a
                    // `KbqVirtualOption` under virtual scroll or `showPreselectedValues` — is not in
                    // `options` at all, and sorts after everything that is.
                    const indexA = panelOrder.get(a) ?? -1;
                    const indexB = panelOrder.get(b) ?? -1;

                    if (indexA === indexB) return 0;
                    if (indexA === -1) return 1;
                    if (indexB === -1) return -1;

                    return indexA - indexB;
                });
            }
        }
    }

    /** Emits change event to set the model value. */
    private propagateChanges(fallbackValue?: any): void {
        let valueToEmit: any;

        if (this.multiSelection) {
            valueToEmit = (this.selected as KbqOption[]).map((option) => option.value);
        } else {
            valueToEmit = this.selected ? (this.selected as KbqOption).value : fallbackValue;
        }

        this.selectionValue = valueToEmit;
        this.value.set(valueToEmit);
        this.valueChange.emit(valueToEmit);
        this.onChange(valueToEmit);
        this.selectionChange.emit(new KbqSelectChange(this, valueToEmit));
        this._changeDetectorRef.markForCheck();
    }

    /**
     * Highlights the selected item. If no option is selected, it will highlight
     * the first item instead.
     */
    private highlightCorrectOption(): void {
        if (this.contentReady) {
            if (this.empty() || !this.firstSelected || this.firstFiltered) {
                this.keyManager.setFirstItemActive();
            } else {
                this.keyManager.setActiveItem(this.firstSelected as KbqOption);
            }
        }
    }

    private scrollActiveOptionIntoView(): void {
        this.keyManager.activeItem?.focus();
    }

    /** Function for handling the combination Ctrl + A (select all). By default, the internal handler is used. */
    private defaultSelectAllHandler(event: KeyboardEvent, select: KbqSelect): void {
        const searchInput = isInput(event) ? (event.target as HTMLInputElement) : null;

        if (shouldSelectSearchText(searchInput)) {
            searchInput!.select();
            event.preventDefault();

            return;
        }

        event.preventDefault();

        // With the master checkbox on screen the shortcut has to behave exactly like clicking it,
        // otherwise the same action would leave the checkbox showing something the selection contradicts.
        if (select.selectAll()) {
            select.toggleSelectAll();

            return;
        }

        const options = select.options.toArray();
        const selectableOptions = options.filter((option) => !option.disabled && option.selectable());

        toggleSelectAll<KbqOption>(
            {
                items: options,
                // A non-selectable option is not one the user could ever toggle by hand — sweeping it up
                // here would select the consumer's own "select all" row along with the real options.
                isSelectable: (option) => !option.disabled && option.selectable(),
                isSelected: (option) => option.selected,
                setSelected: (option, selected) => (selected ? option.select() : option.deselect())
            },
            { allowDeselect: select.selectAllToggle() }
        );

        // `selected` per the KbqSelectAllEvent contract: `true` only when every selectable option is
        // now selected, `false` otherwise (deselected or partial). Reading the live option state keeps
        // this correct even on a no-op (Ctrl+A while everything is already selected, selectAllToggle off).
        const selected = selectableOptions.length > 0 && selectableOptions.every((option) => option.selected);

        select.onSelectAll.emit(new KbqSelectAllEvent(select, selectableOptions, selected));
    }
}

/** Ids this helper wrote, so a later update keeps ids the consumer set on the same element. */
const describedByOwnedIds = new WeakMap<HTMLElement, string[]>();

function writeDescribedByIds(element: HTMLElement, ids: string[]): void {
    const previouslyOwned = describedByOwnedIds.get(element) ?? [];

    if (!previouslyOwned.length && !ids.length) return;

    const current = (element.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    const next = Array.from(new Set([...current.filter((id) => !previouslyOwned.includes(id)), ...ids]));

    describedByOwnedIds.set(element, ids);

    if (next.length) {
        element.setAttribute('aria-describedby', next.join(' '));
    } else {
        element.removeAttribute('aria-describedby');
    }
}
