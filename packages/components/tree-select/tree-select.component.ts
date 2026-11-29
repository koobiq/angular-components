import { CdkMonitorFocus } from '@angular/cdk/a11y';
import { SelectionModel } from '@angular/cdk/collections';
import {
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
    type ScrollStrategy
} from '@angular/cdk/overlay';
import { _getEventTarget, Platform } from '@angular/cdk/platform';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { NgTemplateOutlet } from '@angular/common';
import {
    type AfterContentInit,
    afterNextRender,
    type AfterRenderRef,
    type AfterViewChecked,
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    computed,
    contentChild,
    DestroyRef,
    type DoCheck,
    effect,
    ElementRef,
    EventEmitter,
    inject,
    InjectionToken,
    Injector,
    input,
    type InputSignal,
    linkedSignal,
    numberAttribute,
    type OnDestroy,
    type OnInit,
    output,
    type Provider,
    type QueryList,
    Renderer2,
    signal,
    TemplateRef,
    untracked,
    viewChild,
    viewChildren,
    ViewEncapsulation
} from '@angular/core';
import { outputFromObservable, outputToObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type ControlValueAccessor, FormGroupDirective, NgControl, NgForm } from '@angular/forms';
import {
    audit,
    debounceTime,
    defer,
    delay,
    distinctUntilChanged,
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
    tap,
    timer
} from 'rxjs';
import {
    type CanUpdateErrorState,
    defaultOffsetY,
    ErrorStateMatcher,
    getKbqSelectDynamicMultipleError,
    getKbqSelectNonArrayValueError,
    isInput,
    isSelectAll,
    KBQ_A11Y_LOCALE_CONFIGURATION,
    KBQ_CONNECTED_OVERLAY_ABOVE_CLASS,
    KBQ_CONNECTED_OVERLAY_BELOW_CLASS,
    KBQ_OVERLAY_LAYERS,
    KBQ_PANEL_DEFAULT_MIN_WIDTH,
    KBQ_PARENT_POPUP,
    KBQ_SELECT_LOCALE_CONFIGURATION,
    KBQ_SELECT_SCROLL_STRATEGY,
    KBQ_SELECT_SEARCH_POPUP,
    KbqAbstractSelect,
    KbqComponentColors,
    KbqErrorStateTracker,
    KbqLocaleOverridesDirective,
    type KbqPanelMaxHeight,
    type KbqPanelMaxWidth,
    type KbqPanelMinWidth,
    type KbqPanelWidth,
    kbqQueryListFrom,
    kbqResolvePanelMaxHeightToken,
    type KbqSearchFieldPopup,
    KbqSelectAllEvent,
    kbqSelectAllHandlerTransform,
    KbqSelectMatcher,
    KbqSelectSearch,
    KbqSelectTrigger,
    type KbqSiblingPopup,
    kbqAnimationsDisabled,
    kbqConnectedOverlayExit,
    kbqSiblingPopupProvider,
    MultipleMode,
    runClearPredicate,
    shouldSelectSearchText
} from '@koobiq/components/core';
import {
    KBQ_FORM_FIELD,
    KbqCleaner,
    kbqCleanerFactoryProvider,
    KbqFormFieldControl
} from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KBQ_SCROLLBAR_OPTIONS, type KbqScrollbarMode, KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { KbqSelectNoOptions } from '@koobiq/components/select';
import { KbqTag, KbqTagRemove } from '@koobiq/components/tags';
import { type KbqTreeOption, KbqTreeSelection } from '@koobiq/components/tree';
import { SizeXxs as SelectSizeMultipleContentGap } from '@koobiq/design-tokens';

let nextUniqueId = 0;

/** Tree select trigger value type. */
export type KbqTreeSelectTriggerValue = {
    disabled: boolean;
    value: string;
    viewValue: string;
};

/**
 * Orders the values of a tree select in multiple mode, as `Array.prototype.sort` does. Receives two selected data
 * nodes and every data node of the tree in panel order.
 */
export type KbqTreeSelectSortComparator<T = any> = (a: T, b: T, nodes: T[]) => number;

/** Options for the `kbq-tree-select` that can be configured using the `KBQ_TREE_SELECT_OPTIONS` injection token. */
export type KbqTreeSelectOptions = Partial<{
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
     * Decides which selected nodes the projected `KbqCleaner` removes. Disabled nodes are kept when this
     * is not set. Overridden per instance by the `clearPredicate` attribute.
     */
    clearPredicate: (node: any) => boolean;
}>;

/** Injection token that can be used to provide the default options for the `kbq-tree-select`. */
export const KBQ_TREE_SELECT_OPTIONS = new InjectionToken<KbqTreeSelectOptions>('KBQ_TREE_SELECT_OPTIONS');

/** Utility provider for `KBQ_TREE_SELECT_OPTIONS`. */
export const kbqTreeSelectOptionsProvider = (options: KbqTreeSelectOptions): Provider => {
    return {
        provide: KBQ_TREE_SELECT_OPTIONS,
        useValue: options
    };
};

/** Change event object that is emitted when the select value has changed. */
export class KbqTreeSelectChange<T = any> {
    constructor(
        /** Select the change comes from. */
        public source: KbqTreeSelect,

        /**
         * Option the change is about — a `KbqTreeOption` whenever the changed node is rendered, and the
         * raw value of the node when it is not. `null` when the change is not about a single option,
         * which today means the cleaner was activated; `values` then carries the nodes it removed.
         */
        public value: T,
        /** Whether the change was made by the user rather than written to the model. */
        public isUserInput = false,
        /** Every option the change is about, when it covers more than one. */
        public values?: unknown[]
    ) {}
}

@Component({
    selector: 'kbq-tree-select',
    imports: [
        CdkOverlayOrigin,
        KbqIconModule,
        KbqTagRemove,
        CdkConnectedOverlay,
        CdkMonitorFocus,
        KbqTag,
        KbqScrollbarViewport,
        NgTemplateOutlet
    ],
    templateUrl: './tree-select.html',
    styleUrls: ['./tree-select.scss', './tree-select-tokens.scss'],
    providers: [
        { provide: KbqFormFieldControl, useExisting: KbqTreeSelect },
        kbqCleanerFactoryProvider(() => {
            const treeSelect = inject(KbqTreeSelect);

            return {
                get control() {
                    return treeSelect;
                },
                clearByEscape: false,
                clear: () => treeSelect.clear(),
                canClear: () => treeSelect.canClear
            };
        }),
        { provide: KBQ_SELECT_SEARCH_POPUP, useFactory: () => inject(KbqTreeSelect).searchFieldPopup },
        { provide: KBQ_PARENT_POPUP, useExisting: KbqTreeSelect },
        kbqSiblingPopupProvider(KbqTreeSelect)
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-tree-select',
        '[class.kbq-select_multiple]': 'multiple',
        '[class.kbq-select_multiline]': 'multiline()',
        '[class.kbq-disabled]': 'disabledClass()',
        '[class.kbq-invalid]': 'invalidClass()',
        // The tree-select is not a native control, so its combobox semantics, its accessible name and
        // its invalid/required/disabled states all have to be exposed explicitly.
        //
        // No `aria-haspopup` here: the panel carries no `role="tree"` yet, and announcing a popup that
        // the assistive technology then cannot find is worse than announcing none — the same call
        // `KbqDropdownTrigger` made. Add it together with the tree roles.
        //
        // No `aria-activedescendant` either: it is only read off the element that HAS the focus, and this
        // control moves the focus into the panel — onto the option, or into the projected search field —
        // for as long as the panel is open. It can only start telling the truth once the option highlight
        // stops being driven by real DOM focus (`KbqTreeOption` paints `kbq-focused` from `hasFocus`),
        // which is `@koobiq/components/tree`'s call to make.
        role: 'combobox',
        '[attr.id]': 'id()',
        '[attr.aria-expanded]': 'panelOpen',
        '[attr.aria-controls]': 'panelOpen ? panelId : null',
        '[attr.aria-label]': 'ariaLabelText',
        '[attr.aria-labelledby]': 'resolvedAriaLabelledby()',
        '[attr.aria-invalid]': 'errorState()',
        '[attr.aria-required]': 'required()',
        '[attr.aria-disabled]': 'disabled() || null',
        '[attr.tabindex]': 'tabIndex',
        '[attr.disabled]': 'disabledAttribute()',
        '(click)': 'handleClick()',
        '(keydown)': 'handleKeydown($event)',
        '(focus)': 'onFocus()',
        '(blur)': 'onBlur()'
    },
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqTreeSelect'
})
export class KbqTreeSelect<T = any, K = T>
    extends KbqAbstractSelect
    implements
        AfterViewChecked,
        AfterContentInit,
        AfterViewInit,
        OnDestroy,
        OnInit,
        DoCheck,
        ControlValueAccessor,
        KbqFormFieldControl<KbqTreeOption>,
        CanUpdateErrorState,
        KbqSiblingPopup
{
    elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    protected override readonly changeDetectorRef = inject(ChangeDetectorRef);
    private readonly injector = inject(Injector);
    private readonly renderer = inject(Renderer2);
    defaultErrorStateMatcher = inject(ErrorStateMatcher);
    private readonly scrollStrategyFactory = inject(KBQ_SELECT_SCROLL_STRATEGY);
    private readonly overlayLayers = inject(KBQ_OVERLAY_LAYERS);
    private readonly animationsDisabled = kbqAnimationsDisabled();
    private readonly overlayExit = kbqConnectedOverlayExit();
    parentForm = inject(NgForm, { optional: true });
    parentFormGroup = inject(FormGroupDirective, { optional: true });
    private readonly parentFormField = inject(KBQ_FORM_FIELD, { host: true, optional: true })!;
    ngControl = inject(NgControl, { optional: true, self: true });
    protected readonly isBrowser = inject(Platform).isBrowser;
    private readonly defaultOptions = inject(KBQ_TREE_SELECT_OPTIONS, { optional: true });
    private readonly scrollbarOptions = inject(KBQ_SCROLLBAR_OPTIONS);

    private readonly errorStateTracker = new KbqErrorStateTracker(
        this.defaultErrorStateMatcher,
        this.ngControl,
        this.parentFormGroup,
        this.parentForm
    );
    private panelRender?: AfterRenderRef;

    /** Whether the component is in an error state. */
    readonly errorState = this.errorStateTracker.errorState;

    /** A name for this control that can be used by `kbq-form-field`. */
    controlType = 'select';

    /**
     * A `kbq-tree-select` is not a native labelable element, so the form-field's `<label for>` cannot
     * associate with it. The control is named through `aria-labelledby` instead.
     */
    readonly isNativeLabelSupported = false;

    /** Number of the selected items that do not fit into the trigger. */
    readonly hiddenItems = signal(0);

    /** The last measured value for the trigger's client bounding rect, or `undefined` until the panel first opens. */
    protected triggerRect: DOMRect | undefined;

    /** The cached font-size of the trigger element. */
    triggerFontSize = 0;

    /**
     * Deals with the selection logic. The projected `kbq-tree-selection` shares the same instance.
     *
     * `T` is the type of the data nodes, the same as the projected tree's. A template infers it from `[clearPredicate]`
     * alone, apart from the tree; a query names it: `viewChild.required<KbqTreeSelect<Node>>(KbqTreeSelect)`, and a
     * select whose tree control has a `trackBy` names the key type too: `KbqTreeSelect<Node, string>`.
     *
     * Created once the content is initialized, and only with a projected tree.
     */
    selectionModel: SelectionModel<T> | undefined;

    /** Emits once the panel has rendered (`'showing'`) or has been removed (`'void'`). */
    protected readonly panelDoneAnimatingStream = new Subject<string>();

    /** Strategy that will be used to handle scrolling while the select panel is open. */
    scrollStrategy: ScrollStrategy = this.scrollStrategyFactory();

    /**
     * Trigger - is a clickable field to open select dropdown panel
     */
    readonly trigger = viewChild.required<ElementRef>('trigger');

    /** Reference to the overlay panel element. */
    readonly panel = viewChild<ElementRef>('panel');

    /** Scrollable option list inside the panel. */
    protected readonly optionsContainer = viewChild<ElementRef<HTMLElement>>('optionsContainer');

    /** The options container's custom scrollbar viewport, flashed when the panel opens. */
    private readonly scrollbarViewport = viewChild(KbqScrollbarViewport);
    private readonly overlayDirQuery = viewChild(CdkConnectedOverlay);
    private readonly tagsQuery = viewChildren(KbqTag);

    /**
     * Reference to the optional cleaner element for clearing selection.
     *
     * @docs-private
     */
    readonly cleaner = contentChild(KbqCleaner, { descendants: false });

    /** User-supplied override of the trigger element. */
    readonly customTrigger = contentChild(KbqSelectTrigger);
    readonly customMatcher = contentChild(KbqSelectMatcher);
    readonly customTagTemplateRef = contentChild('kbqSelectTagContent', { read: TemplateRef });

    /** Reference to the CDK virtual scroll viewport when virtual scrolling is used in the panel. */
    readonly virtualScrollViewport = contentChild(CdkVirtualScrollViewport);

    /** Custom scrollbar viewport placed on the projected `cdk-virtual-scroll-viewport`, if any. */
    private readonly virtualScrollbarViewport = contentChild(KbqScrollbarViewport);
    readonly tree = contentChild<KbqTreeSelection<T, K>>(KbqTreeSelection);
    readonly search = contentChild(KbqSelectSearch);

    private readonly tagsList = kbqQueryListFrom(this.tagsQuery);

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

    /** Rendered options of the projected tree, once the content is initialized. */
    protected options: QueryList<KbqTreeOption<T>> | undefined;

    /**
     * Tree that the search field filters, as the field describes it to assistive technology.
     *
     * @docs-private
     */
    readonly searchFieldPopup: KbqSearchFieldPopup = {
        comboboxPopupRole: 'tree',
        popup: () => this.treeElement()?.nativeElement,
        activeDescendant: () => {
            const option = this.panelOpen ? this.tree()?.keyManager?.activeItem : null;

            // The tree paints its highlight from `hasFocus`, which an option keeps while the search takes the caret back.
            return option?.hasFocus ? option.getHostElement() : null;
        }
    };

    private readonly a11yLocaleConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'a11y',
        KBQ_A11Y_LOCALE_CONFIGURATION
    );
    private readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'select',
        KBQ_SELECT_LOCALE_CONFIGURATION
    );

    /**
     * Text of the counter of the selected items that do not fit into the trigger. `{{ number }}` is
     * replaced with their number.
     *
     * Left unset, the text follows the active locale (`select.hiddenItemsText`); set, it wins over the
     * locale and survives a locale change.
     */
    readonly hiddenItemsText = input<string | undefined>(undefined);

    /** Formats the counter of the items that do not fit into the trigger. */
    readonly hiddenItemsTextFormatter = input<(hiddenItemsText: string, hiddenItems: number) => string>(
        (hiddenItemsText, hiddenItems) => hiddenItemsText.replace('{{ number }}', hiddenItems.toString())
    );

    /**
     * Event emitted when the select panel has been toggled.
     * Also serves as the `openedChange` member of the `KbqSiblingPopup` contract — a tooltip sharing
     * this element's host reacts to it, so its emission timing (gated on `panelDoneAnimatingStream`, see
     * `ngOnInit`) matters beyond this output's original consumers.
     */
    readonly openedChange: EventEmitter<boolean> = new EventEmitter<boolean>();

    /** @docs-private */
    readonly openedChangeOutput = outputFromObservable(this.openedChange, { alias: 'openedChange' });

    private readonly treeElement = contentChild(KbqTreeSelection, { read: ElementRef });

    /** Message projected for an empty tree — the only thing the panel opens onto without options. */
    private readonly noOptionsMessage = contentChild(KbqSelectNoOptions);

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

    /** Classes to be passed to the select panel. Supports the same syntax as the `[class]` binding. */
    readonly panelClass = input<
        | string
        | string[]
        | Set<string>
        | {
              [key: string]: any;
          }
    >(undefined!);
    readonly backdropClass = input<string>('cdk-overlay-transparent-backdrop');

    /**
     * Name of the control, for when no element on the page carries it. Defaults to the placeholder.
     *
     * Prefer `aria-labelledby` and point it at visible text: a name that duplicates a visible label is one
     * more string to keep in sync, and a name with no visible counterpart cannot be spoken back by voice
     * control (WCAG 2.5.3).
     */
    readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

    /**
     * Id of the element that names the control. Defaults to the `kbq-label` of a wrapping `kbq-form-field`.
     *
     * A `role="combobox"` element takes its name from the author only, so neither the placeholder nor the
     * selected values name it, and the `<label for>` of the form field names labelable elements only, which
     * a custom control is not. Without a form-field label, point this at whatever visible text names the
     * control.
     */
    readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });

    /** Object used to control when error messages are shown. */
    readonly errorStateMatcher = input<ErrorStateMatcher>();

    /**
     * Function used to sort the values in a select in multiple mode, by default their order in the panel.
     * Follows the same logic as `Array.prototype.sort`. Receives two selected data nodes and every data node of the
     * tree in panel order, collapsed branches included — a node in a collapsed branch has no option.
     */
    readonly sortComparator: InputSignal<KbqTreeSelectSortComparator> = input<KbqTreeSelectSortComparator>(undefined!);

    /** @docs-private */
    readonly closedOutput = outputFromObservable(this.closedStream, { alias: 'closed' });

    /** Event emitted when the selected value has been changed by the user. */
    readonly selectionChange = output<KbqTreeSelectChange>();

    /**
     * Event emitted whenever the tree's `selectAllOptions()` runs — a click on the `selectAll` master
     * checkbox, the Ctrl/Cmd + A shortcut, or a custom `selectAllHandler` that delegates to it.
     */
    readonly onSelectAll = output<KbqSelectAllEvent<KbqTreeOption<T>, KbqTreeSelect<T, K>>>();

    /**
     * Id of the element that names the control: its own `aria-labelledby`, or else the form-field label.
     *
     * @docs-private
     */
    protected readonly resolvedAriaLabelledby = computed(
        () => this.ariaLabelledby() ?? this.parentFormField?.labelId() ?? null
    );

    /**
     * Decides which selected nodes the projected `KbqCleaner` removes: return `true` to clear the node,
     * `false` to keep it. Receives the data node, not the option — a node in a collapsed branch has no
     * option. Disabled nodes are kept by default. Bind a stable reference — a new function on every
     * change detection re-runs the predicate over the whole selection.
     *
     * Not consulted by `writeValue` / `reset()`, which always clear everything. The parameter type becomes the select's
     * `T` in a template: type it with the tree's node, not with an option.
     */
    readonly clearPredicate = input<(node: T) => boolean, (node: T) => boolean>(
        this.defaultOptions?.clearPredicate ?? ((node) => !this.isNodeDisabled(node)),
        {
            transform: (fn) => {
                if (typeof fn !== 'function') {
                    throw Error('`clearPredicate` must be a function.');
                }

                return fn;
            }
        }
    );

    /**
     * Whether to use a multiline matcher or not. Default is false
     */
    readonly multiline = input<boolean, unknown>(false, { transform: booleanAttribute });

    /** Reference to the CDK connected overlay directive. */
    protected get overlayDir(): CdkConnectedOverlay {
        return this.overlayDirQuery()!;
    }

    protected get tags(): QueryList<KbqTag> {
        return this.tagsList();
    }

    /** Combined stream of all of the child options' change events. */
    readonly optionSelectionChanges: Observable<KbqTreeSelectChange> = defer(() => {
        const options = this.options;

        if (options) {
            return options.changes.pipe(
                startWith(options),
                switchMap(() => merge(...options.map((option) => outputToObservable(option.selectionChange))))
            );
        }

        return this.optionsInitialized.pipe(switchMap(() => this.optionSelectionChanges));
    }) as Observable<KbqTreeSelectChange>;

    /** Combined stream of all of the child options userInteraction events. */
    readonly userInteractionChanges: Observable<void> = defer(() => {
        const options = this.options;

        if (options) {
            return options.changes.pipe(
                startWith(options),
                switchMap(() => merge(...options.map((option) => option.userInteraction)))
            );
        }

        return this.optionsInitialized.pipe(switchMap(() => this.userInteractionChanges));
    });

    /** Placeholder shown in the trigger while nothing is selected. */
    readonly placeholder = input<string>();

    /** Whether the select is required. */
    readonly required = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly multipleInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'multiple',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly autoSelectInput = input<boolean, boolean | string | null | undefined>(true, {
        alias: 'autoSelect',
        transform: booleanAttribute
    });

    /** When `true`, a repeated Ctrl/Cmd+A deselects all options. Off by default (Ctrl+A only selects). */
    readonly selectAllToggle = input(false, { transform: booleanAttribute });

    /**
     * Whether to render the "select all" master checkbox above the tree. Multiple selection only.
     *
     * The row acts on the nodes the user can actually toggle — enabled and selectable. Without a search
     * query that covers the whole data set, collapsed branches included; while a query is active it
     * covers only the matches. Enabling it also makes Ctrl/Cmd + A a two-way toggle, so the shortcut and
     * the checkbox never disagree (`selectAllToggle` is implied).
     */
    readonly selectAll = input(false, { transform: booleanAttribute });

    /** Emits once `options` is assigned, for subscribers that arrive before the content is resolved. */
    private readonly optionsInitialized = new Subject<void>();

    /** The multiplicity the selection model was created with; a later binding change is refused. */
    private multipleValue: boolean | undefined;
    private readonly valueState = signal<any>(undefined);

    /** Values of the selected nodes: an array in multiple mode. */
    readonly value = this.valueState.asReadonly();

    /** @docs-private */
    readonly idInput = input<string | undefined>(undefined, { alias: 'id' });

    /** Whether the overlay panel is rendered on top of a backdrop. */
    readonly hasBackdrop = input(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly tabIndexInput = input<number | null>(0, { alias: 'tabIndex' });

    /** Unique identifier of the select, generated when not provided. */
    readonly id = computed(() => this.idInput() || this.uid);

    private readonly validTabIndex = linkedSignal<number | null, number | null>({
        source: () => this.tabIndexInput(),
        computation: (value, previous) => (Number.isInteger(value) || value === null ? value : (previous?.value ?? 0))
    });

    /** @docs-private */
    readonly disabledInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** Whether the select is disabled. Also set by the bound form control. */
    readonly disabled = linkedSignal(() => this.disabledInput());

    private readonly destroyRef = inject(DestroyRef);

    /** @docs-private */
    readonly selectAllHandlerInput = input<
        ((event: KeyboardEvent, select: KbqTreeSelect<T, K>) => void) | undefined,
        ((event: KeyboardEvent, select: KbqTreeSelect<T, K>) => void) | undefined
    >(undefined, {
        alias: 'selectAllHandler',
        transform: kbqSelectAllHandlerTransform
    });

    /**
     * Minimum width of the panel.
     * If minWidth is larger than window width, it will be ignored.
     */
    readonly panelMinWidth = input<KbqPanelMinWidth, unknown>(
        this.defaultOptions?.panelMinWidth === undefined
            ? KBQ_PANEL_DEFAULT_MIN_WIDTH
            : this.defaultOptions.panelMinWidth,
        { transform: numberAttribute }
    );

    /**
     * Width of the panel. If set to `auto`, the panel will match the trigger width, but will never be
     * narrower than `panelMinWidth`. If set to null or an empty string, the panel will grow to match the
     * longest option's text. Any other value is used as an exact width, and `panelMinWidth` is not applied.
     */
    readonly panelWidth = input<KbqPanelWidth>(this.defaultOptions?.panelWidth ?? null);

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
     * `--kbq-select-panel-size-max-height` custom property on the panel.
     *
     * The search field and the footer sit outside the scrollable area and add to the panel's total height.
     * When null, the token default (256px) applies.
     */
    readonly panelMaxHeight = input<KbqPanelMaxHeight, unknown>(
        this.defaultOptions?.panelMaxHeight === undefined ? null : this.defaultOptions.panelMaxHeight,
        { transform: numberAttribute }
    );

    /** @docs-private */
    readonly searchMinOptionsThresholdInput = input<'auto' | number | undefined>(undefined, {
        alias: 'searchMinOptionsThreshold'
    });

    // One signal per host value. The host bindings of every tree-select in a view run in that view's reactive
    // consumer, where a signal read again by another binding costs a scan of everything the view has read.
    private readonly resolvedTabIndex = computed(() => (this.disabled() ? -1 : this.validTabIndex()));
    private readonly resolvedAriaLabel = computed(() =>
        this.resolvedAriaLabelledby() ? null : this.ariaLabel() || this.placeholder() || null
    );
    private readonly focusedValue = signal(false);
    private readonly panelOpenValue = signal(false);
    private readonly panelLeaving = signal(false);

    /** @docs-private */
    protected get overlayPanelOpen(): boolean {
        return this.panelOpen || this.panelLeaving();
    }
    private closeSubscription = Subscription.EMPTY;

    /** The scroll offset the panel is restored to when it attaches — the list always opens at the top. */
    private scrollTop = 0;

    /** Unique id for this input. */
    private readonly uid = `kbq-tree-select-${nextUniqueId++}`;

    /**
     * Whether projected content has been resolved. The search field reaches its form control through
     * its own form field, and that is only guaranteed to have been wired by `ngAfterContentInit`.
     */
    private readonly contentInitialized = signal(false);

    /**
     * The last value the form wrote while the tree could not resolve all of it yet — before the content was
     * initialized, or before the data held every node it names. Applied again as the data changes, until every node
     * is found or the selection is reported to the form.
     */
    private pendingValue: { value: any } | null = null;

    /** The data nodes {@link pendingValue} was last resolved against. */
    private pendingValueDataNodes: readonly unknown[] | null = null;

    /** Whether the selection is being set to a value the form wrote, which is no change to report back. */
    private writingValue = false;

    /** Handles of the timers that outlive the call that scheduled them. */
    private readonly pendingTimers = new Set<ReturnType<typeof setTimeout>>();
    private readonly emptyValue = signal(true);

    /** @docs-private */
    protected readonly disabledAttribute = computed(() => this.disabled() || null);

    /** @docs-private */
    protected readonly disabledClass = computed(() => this.disabled());

    /** @docs-private */
    protected readonly invalidClass = computed(() => this.errorState());

    /** Whether the select is focused. */
    readonly focused = computed(() => this.focusedValue() || this.panelOpenValue());

    /** Origin for the overlay panel. */
    protected overlayOrigin?: CdkOverlayOrigin | ElementRef;

    /**
     * `panelMaxHeight` rendered as a CSS length for the `--kbq-select-panel-size-max-height` token.
     * A non-finite value (e.g. `null`) leaves the stylesheet default in place.
     *
     * @docs-private
     */
    protected readonly panelMaxHeightToken = computed(() => kbqResolvePanelMaxHeightToken(this.panelMaxHeight()));

    /**
     * Controls when the search functionality is displayed based on the number of available options.
     *
     * Automatically enables search hiding if value provided, even if `defaultOptions.searchMinOptionsThreshold` is provided.
     * Defaults to `undefined`.
     */
    readonly searchMinOptionsThreshold = computed<number | undefined>(
        () =>
            this.resolveSearchMinOptionsThreshold(this.searchMinOptionsThresholdInput()) ??
            this.resolveSearchMinOptionsThreshold(this.defaultOptions?.searchMinOptionsThreshold)
    );

    /**
     * Colour of the trigger's tags and arrow.
     *
     * @docs-private
     */
    readonly colorForState = computed<KbqComponentColors>(() =>
        this.errorState() ? KbqComponentColors.Error : KbqComponentColors.ContrastFade
    );

    /** Full set of classes for the panel: base class, form-field theme and custom `panelClass`. */
    protected readonly panelClasses = computed<string>(() => {
        const panelClass = this.panelClass();
        const formFieldColor = this.parentFormField?.color();
        const classes = [
            'kbq-tree-select__panel',
            formFieldColor ? `kbq-${formFieldColor}` : '',
            this.animationsDisabled ? 'kbq-animations-disabled' : ''
        ];

        if (typeof panelClass === 'string') {
            classes.push(panelClass);
        } else if (Array.isArray(panelClass) || panelClass instanceof Set) {
            classes.push(...panelClass);
        } else if (panelClass) {
            classes.push(...Object.keys(panelClass).filter((key) => panelClass[key]));
        }

        return classes.filter(Boolean).join(' ');
    });

    /** Text of the counter of the items that do not fit into the trigger. */
    protected readonly hiddenItemsLabel = computed<string>(() =>
        this.hiddenItemsTextFormatter()(
            this.hiddenItemsText() ?? this.localeConfiguration().hiddenItemsText,
            this.hiddenItems()
        )
    );
    isEmptySearchResult = false;
    triggerValues: KbqTreeSelectTriggerValue[] = [];

    /** Id of the overlay panel, referenced by the host's `aria-controls`. */
    protected readonly panelId = `${this.uid}-panel`;

    /** Whether multiple nodes can be selected. Cannot be changed once the selection model exists. */
    get multiple(): boolean {
        return this.multipleValue ?? this.multipleInput();
    }

    /** Whether moving the active node selects it. Always off in multiple selection. */
    get autoSelect(): boolean {
        return !this.multiSelection && this.autoSelectInput();
    }

    /** Tab index of the select, `-1` while it is disabled. A value that is not an integer keeps the last valid one. */
    get tabIndex(): number | null {
        return this.resolvedTabIndex();
    }

    /**
     * Function for handling the combination Ctrl + A (select all). By default, the internal handler is used.
     */
    get selectAllHandler(): (event: KeyboardEvent, select: KbqTreeSelect<T, K>) => void {
        return this.selectAllHandlerInput() ?? this.defaultSelectAllHandler;
    }

    /** Scrollbar mode of the panel's outer container: native when an inner virtual viewport owns scrolling. */
    protected get scrollbarMode(): KbqScrollbarMode {
        return this.virtualScrollViewport() ? 'native' : this.scrollbarOptions.mode;
    }

    /** Whether multiple choice is enabled or not. True if multiple or multiline */
    get multiSelection(): boolean {
        return this.multiple || this.multiline();
    }

    get panelOpen(): boolean {
        return this.panelOpenValue();
    }

    /** Whether the overlay panel is currently on screen. Part of the `KbqSiblingPopup` contract. */
    get isAttached(): boolean {
        return this.panelOpenValue();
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
     * Whether the cleaner still has a node to remove.
     *
     * @docs-private
     */
    get canClear(): boolean {
        return !!this.selectionModel?.selected.some((node) => runClearPredicate(this.clearPredicate(), node));
    }

    /** Selected nodes the cleaner removes, in selection order. */
    private get clearTargets(): T[] {
        return this.selectionModel?.selected.filter((node) => runClearPredicate(this.clearPredicate(), node)) ?? [];
    }

    /**
     * Accessible name of the combobox.
     *
     * A combobox takes its name from the author only, so the placeholder rendered inside the trigger does
     * not name it. Falling back to the placeholder text keeps a control that was given neither an
     * `aria-label` nor an `aria-labelledby` from being announced blank — the shape every consumer in the
     * repository is in. Left off while `aria-labelledby` is set, which outranks `aria-label` anyway.
     */
    protected get ariaLabelText(): string | null {
        return this.resolvedAriaLabel();
    }

    /**
     * The selected node, or the array of them in multiple selection. `undefined` while nothing is selected in single
     * selection, and before the content is initialized.
     */
    get selected(): T | T[] | undefined {
        const [first] = this.selectionModel?.selected ?? [];

        return this.multiSelection ? this.selectionModel?.selected : first;
    }

    get selectedValues(): any {
        const selectedValues = (this.selectionModel?.selected ?? []).map((value) =>
            this.tree()!.treeControl.getValue(value)
        );

        return this.multiSelection ? selectedValues : selectedValues[0];
    }

    get triggerValue(): string {
        if (this.empty()) {
            return '';
        }

        // Shown in single selection, where `selected` is the node.
        return this.tree()!.treeControl.getViewValue(this.selected as T);
    }

    constructor() {
        super();

        // The selection model is created with the multiplicity of the first binding and cannot follow a change.
        effect(() => {
            const multiple = this.multipleInput();

            if (this.multipleValue !== undefined && multiple !== this.multipleValue) {
                throw getKbqSelectDynamicMultipleError();
            }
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

        // The tree owns the "select all" row — it is the only place that can put it in front of the nodes
        // and into the key manager's list. Mirrored through an effect rather than assigned once in
        // `ngAfterContentInit` so a `[selectAll]` bound to a changing expression keeps working.
        effect(() => {
            const tree = this.tree();

            if (tree) {
                tree.selectAll = this.selectAll();
            }
        });

        // `search` is projected content and can come and go with an `@if`, so both the wiring that
        // follows it and the flag the tree reads on blur have to be re-applied, not read once.
        // Gated on content init because the search reaches its control through its own form field,
        // which is only guaranteed to have resolved by then.
        effect((onCleanup) => {
            const tree = this.tree();
            const search = this.search();

            if (!tree || !this.contentInitialized()) return;

            tree.optionShouldHoldFocusOnBlur = !!search;

            if (!search) return;

            const subscription = this.subscribeOnSearchChanges(tree, search);

            onCleanup(() => subscription?.unsubscribe());
        });

        this.destroyRef.onDestroy(() => {
            this.pendingTimers.forEach(clearTimeout);
            this.pendingTimers.clear();
        });

        if (this.ngControl) {
            // Note: we provide the value accessor through here, instead of
            // the `providers` to avoid running into a circular import.
            this.ngControl.valueAccessor = this;
        }

        afterNextRender(() => {
            if (this.multiple && !this.multiline()) {
                merge(fromEvent(this.window, 'resize'), this.tags.changes)
                    .pipe(delay(0), debounceTime(50), takeUntilDestroyed(this.destroyRef))
                    .subscribe(this.calculateHiddenItems);
            }
        });
    }

    ngOnInit() {
        // Only the latest report of a frame is delivered, so a close and a reopen within one frame repeat the
        // state delivered before; `distinctUntilChanged` keeps `openedChange` from emitting it twice.
        this.panelDoneAnimatingStream
            .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                if (this.panelOpen) {
                    this.scheduleTimeout(() => {
                        if (!this.panelOpen) return;

                        this.highlightCorrectOption();

                        if (this.shouldShowSearch()) {
                            this.search()?.focus();
                        }
                    });

                    if (this.virtualScrollViewport()) {
                        this.virtualScrollbarViewport()?.flashScrollIndicators();
                    } else {
                        this.scrollbarViewport()?.flashScrollIndicators();
                    }

                    this.openedChange.emit(true);
                } else {
                    this.openedChange.emit(false);
                    this.overlayDir.offsetX = 0;
                    this.changeDetectorRef.markForCheck();
                }
            });
    }

    ngDoCheck() {
        if (this.ngControl) {
            this.updateErrorState();
        }
    }

    ngAfterContentInit() {
        const tree = this.tree()!;

        if (!tree) return;

        tree.resetFocusedItemOnBlur = false;

        this.multipleValue = this.multipleInput();

        const selectionModel = new SelectionModel<T>(this.multiSelection);

        this.selectionModel = selectionModel;

        this.syncSelectionState();

        selectionModel.changed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            this.syncSelectionState();

            // Neither a written value nor the tree re-pointing the selection at reloaded data is the user's change.
            if (!this.writingValue && !tree.syncingSelection) {
                this.reportValue();
            }

            if (this.multiSelection) {
                this.refreshTriggerValues();
            }

            // The trigger renders the selection, whichever way it changed (a click, `writeValue`, select all).
            this.changeDetectorRef.markForCheck();
        });

        selectionModel.changed.pipe(delay(0), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            // A multiline trigger grows with every selected option, and this is the one signal guaranteed
            // to arrive for it. A single-row trigger keeps its height, so there is nothing to re-anchor.
            this.updatePanelAnchor();
            this.setOverlayPosition();
        });

        // Hands the tree the model this component owns. Re-running `tree.ngAfterContentInit()` was the
        // old way of doing it and left the tree with a second set of subscribers on query lists that are
        // never re-created — every options change handled twice, for the lifetime of the component.
        tree.initializeForEmbedding(selectionModel);

        tree.renderedOptions.changes.pipe(delay(0), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            // A value written ahead of its data, such as one loaded over HTTP, is applied once the nodes arrive.
            if (this.pendingValue && tree.treeControl.dataNodes !== this.pendingValueDataNodes) {
                this.applyPendingValue();
            }

            // Options render after the first value reaches the control, so the trigger is built before any
            // of them exists and its `disabled` flags can be stale.
            if (this.multiSelection && this.hasStaleTriggerValues()) {
                this.refreshTriggerValues();
            }
        });

        this.initKeyManager();

        const options = tree.renderedOptions;

        this.options = options;
        tree.autoSelect = this.autoSelect;

        // Single place the event is raised, so a click on the master checkbox and Ctrl/Cmd + A — which
        // both go through `selectAllOptions` — emit exactly once and with the same payload.
        outputToObservable(tree.selectAllChange)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(({ options }) =>
                this.onSelectAll.emit(new KbqSelectAllEvent(this, options, tree.allOptionsSelected))
            );

        // Tree lives inside the select panel: enable hover-to-focus on options even without a
        // wrapping form-field (e.g. filter-bar pipes render the tree-select bare).
        tree.inSelect = true;

        if (tree.multipleMode === null && this.multiSelection) {
            tree.multipleMode = MultipleMode.CHECKBOX;
        }

        if (this.multiSelection) {
            tree.noUnselectLast = false;
        }

        // A missing value written ahead of the content leaves the selection as empty as it starts.
        if (this.pendingValue?.value === null || this.pendingValue?.value === undefined) {
            this.pendingValue = null;
        }

        this.applyPendingValue();

        this.userInteractionChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            if (!this.multiSelection && this.panelOpen) {
                this.close();

                void Promise.resolve().then(() => this.focus());
            }
        });

        tree.selectionChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
            this.selectionChange.emit(new KbqTreeSelectChange(this, event.option, false, event.options));

            const search = this.search();

            // Guarded the same way every other refocus in the component is: with the field hidden by
            // `searchMinOptionsThreshold` there is nothing to give the caret back to.
            if (search && this.shouldShowSearch()) {
                search.focus();
            }
        });

        if (!this.multiSelection) {
            selectionModel.changed
                .pipe(
                    filter(({ added }) => !!added.length),
                    takeUntilDestroyed(this.destroyRef)
                )
                .subscribe(({ added }) => {
                    this.tree()!.keyManager.setFocusOrigin('program');
                    this.tree()!.keyManager.setActiveItem(options.find(({ data }) => data === added[0]) as any);
                });
        }

        this.contentInitialized.set(true);
        this.optionsInitialized.next();
        this.optionsInitialized.complete();
    }

    ngAfterViewInit() {
        const tree = this.tree()!;

        if (!tree) return;

        tree.treeControl.expansionModel.changed
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.setOverlayPosition());
    }

    ngAfterViewChecked(): void {
        // Syncs the list here so `changes` emits once this view is checked.
        this.tagsList();
    }

    ngOnDestroy() {
        this.panelDoneAnimatingStream.complete();
        this.openedChange.complete();
        this.closeSubscription.unsubscribe();
        this.unsubscribeFromPanelResize();
    }

    /** Function for handling the combination Ctrl + A (select all). By default, the internal handler is used. */
    private defaultSelectAllHandler(event: KeyboardEvent, select: KbqTreeSelect<T, K>): void {
        const searchInput = isInput(event) ? (event.target as HTMLInputElement) : null;

        if (shouldSelectSearchText(searchInput)) {
            searchInput!.select();
            event.preventDefault();

            return;
        }

        event.preventDefault();

        // With the master checkbox on screen the shortcut has to behave exactly like clicking it,
        // otherwise the same action would leave the checkbox showing something the selection contradicts.
        // `onSelectAll` is emitted by the tree subscription set up in `ngAfterContentInit`.
        select.tree()!.selectAllOptions(select.selectAll() || select.selectAllToggle());
    }

    /**
     * The tree answers for any node; the option is asked only for its own `[disabled]` input, and a
     * node inside a collapsed branch has no option to ask.
     */
    private isNodeDisabled(node: T, optionsByNode?: Map<T, KbqTreeOption<T>>): boolean {
        const tree = this.tree();

        if (!tree) return false;

        if (tree.disabled || tree.treeControl.isDisabled(node)) return true;

        const option = optionsByNode
            ? optionsByNode.get(node)
            : tree.renderedOptions.find((option) => option.data === node);

        return option?.disabled ?? false;
    }

    /** The rendered option of each node, for asking `isNodeDisabled` about every selected node at once. */
    private renderedOptionsByNode(): Map<T, KbqTreeOption<T>> {
        const optionsByNode = new Map<T, KbqTreeOption<T>>();

        this.tree()?.renderedOptions.forEach((option) => {
            const { data } = option;

            // The "select all" row renders no node.
            if (data !== undefined && !optionsByNode.has(data)) optionsByNode.set(data, option);
        });

        return optionsByNode;
    }

    updateErrorState() {
        this.errorStateTracker.errorStateMatcher = this.errorStateMatcher();
        this.errorStateTracker.updateErrorState();
    }

    /**
     * Clears the nodes `clearPredicate` accepts; disabled ones are kept by default.
     *
     * Deselects on the model directly: `tree.setOptionsFromValues([])` starts by clearing the whole
     * model and would take the kept nodes with it.
     *
     * @docs-private
     */
    clear(): void {
        untracked(() => {
            const targets = this.clearTargets;

            this.selectionModel?.deselect(...targets);
            this.tree()!.keyManager.setActiveItem(-1);
            this.changeDetectorRef.detectChanges();

            this.reportValue();
            this.selectionChange.emit(new KbqTreeSelectChange(this, null, false, targets));
        });
    }

    /** Reports the selection to the form, which then holds it instead of a value still waiting for its nodes. */
    private reportValue(): void {
        this.pendingValue = null;
        this.onChange(this.selectedValues);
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

    /** Whether no node is selected. */
    readonly empty = this.emptyValue.asReadonly();

    /** First selected node that is not disabled — the one the panel highlights when it opens. */
    protected get firstSelected(): T | undefined {
        return (this.selectionModel?.selected ?? []).filter((node) => !this.tree()!.treeControl.isDisabled(node))[0];
    }

    /** Host click handler. A custom matcher that opts out of the default handlers takes it over. */
    protected handleClick() {
        const customMatcher = this.customMatcher();

        if (customMatcher && !customMatcher.useDefaultHandlers()) return;

        this.toggle();
    }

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

    open(): void {
        untracked(() => this.attachPanel());
    }

    private attachPanel(): void {
        if (this.disabled() || !this.options || this.panelOpenValue()) return;

        if (!this.options.length && !this.tree()?.nodesCount && !this.noOptionsMessage()) return;

        const reopensBeforeDetach = this.overlayDirQuery()?.overlayRef?.hasAttached();

        if (reopensBeforeDetach) {
            this.overlayExit.finish();
            this.overlayDir.detachOverlay();
        }

        // add check for form-field bounding rectangles, since it adds extra padding around the trigger
        this.triggerRect = (
            this.parentFormField?.getConnectedOverlayOrigin().nativeElement || this.trigger().nativeElement
        ).getBoundingClientRect();

        // Note: The computed font-size will be a string pixel value (e.g. "16px").
        // `parseInt` ignores the trailing 'px' and converts this to a number.
        this.triggerFontSize = parseInt(this.window.getComputedStyle(this.trigger().nativeElement).fontSize);

        // It's important that we read this as late as possible, because doing so earlier will
        // return a different element since it's based on queries in the form field which may
        // not have run yet. Also this needs to be assigned before we measure the overlay width.
        if (this.parentFormField) {
            this.overlayOrigin = this.parentFormField.getConnectedOverlayOrigin();
        }

        this.updateOverlayWidth(this.panelWidth(), this.panelMinWidth(), this.overlayOrigin ?? this.elementRef);

        this.panelOpenValue.set(true);

        // The template binding was still `true` for the outgoing panel, so CDK would not attach it again.
        if (reopensBeforeDetach) this.overlayDir.attachOverlay();

        this.changeDetectorRef.markForCheck();

        // Set the font size on the panel element once it exists.
        afterNextRender(
            () => {
                if (!this.panelOpen) return;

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

    /** Closes the overlay panel and focuses the host element. */
    close(): void {
        untracked(() => {
            if (!this.panelOpenValue()) {
                return;
            }

            this.panelRender?.destroy();
            this.panelOpenValue.set(false);
            this.closeSubscription.unsubscribe();
            this.unsubscribeFromPanelResize();

            const finish = () => {
                this.panelLeaving.set(false);
                // Keep the current options and placement until the outgoing frame has finished.
                this.search()?.reset();
                this.positions = this.withOverlapPosition(this.positions, null) ?? this.positions;
                this.reportPanelRendered('void');
            };

            if (this.overlayExit.start(this.overlayDirQuery()?.overlayRef, this.panel()?.nativeElement, finish)) {
                this.panelLeaving.set(true);
            } else {
                finish();
            }

            this.changeDetectorRef.markForCheck();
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
        untracked(() => {
            this.pendingValue = { value };

            // Until then the select has no selection model shared with the tree, and `ngAfterContentInit` applies it.
            if (this.contentInitialized()) {
                this.applyPendingValue();
            }
        });
    }

    /** Applies the value the form wrote last, and lets it go once the data holds every node it names. */
    private applyPendingValue(): void {
        const pending = this.pendingValue;
        const treeControl = this.tree()?.treeControl;

        if (!pending || !treeControl) return;

        // Dropped first, so a value that throws is not applied again with every change of the data.
        this.pendingValue = null;
        this.pendingValueDataNodes = treeControl.dataNodes;
        this.setSelectionByValue(pending.value);

        const { value } = pending;
        const values: any[] =
            value === null || value === undefined ? [] : this.multiSelection && Array.isArray(value) ? value : [value];

        // Unless another value was written meanwhile.
        if (this.pendingValue === null && !values.every((item) => treeControl.hasValue(item))) {
            this.pendingValue = pending;
        }
    }

    /**
     * Saves a callback function to be invoked when the select's value
     * changes from user input. Part of the ControlValueAccessor interface
     * required to integrate with Angular's core forms API.
     *
     * @param fn Callback to be triggered when the value changes.
     */
    registerOnChange(fn: (value: any) => void) {
        this.onChange = fn;
    }

    /**
     * Saves a callback function to be invoked when the select is blurred
     * by the user. Part of the ControlValueAccessor interface required
     * to integrate with Angular's core forms API.
     *
     * @param fn Callback to be triggered when the component has been touched.
     */
    registerOnTouched(fn: () => void) {
        this.onTouched = fn;
    }

    /**
     * Disables the select. Part of the ControlValueAccessor interface required
     * to integrate with Angular's core forms API.
     *
     * @param isDisabled Sets whether the component is disabled.
     */
    setDisabledState(isDisabled: boolean) {
        this.disabled.set(isDisabled);
    }

    /**
     * Host keydown handler, routing the event to the trigger or the panel handler. A custom matcher
     * that opts out of the default handlers reaches those two directly instead.
     */
    protected handleKeydown(event: KeyboardEvent) {
        const customMatcher = this.customMatcher();

        if (customMatcher && !customMatcher.useDefaultHandlers()) return;

        if (!this.disabled()) {
            if (this.panelOpen) {
                this.panelKeydownHandler(event);
            } else {
                this.triggerKeydownHandler(event);
            }
        }
    }

    onFocus() {
        const customMatcher = this.customMatcher();

        if (customMatcher && !customMatcher.useDefaultHandlers()) return;

        if (!this.disabled()) {
            this.focusedValue.set(true);
        }
    }

    /**
     * Calls the touched callback only if the panel is closed. Otherwise, the trigger will
     * "blur" to the panel when it opens, causing a false positive.
     */
    onBlur() {
        const customMatcher = this.customMatcher();

        if (customMatcher && !customMatcher.useDefaultHandlers()) return;

        this.focusedValue.set(false);

        if (!this.disabled() && !this.panelOpen) {
            this.onTouched();
            this.changeDetectorRef.markForCheck();
        }
    }

    /** Callback that is invoked when the overlay panel has been attached. */
    onAttached() {
        // `cdkConnectedOverlay` creates and attaches the overlay in one go, so this is the first point it exists.
        this.overlayLayers.adopt(this.overlayDir.overlayRef, this.elementRef.nativeElement);

        this.overlayDir.positionChange.pipe(take(1)).subscribe(() => {
            this.changeDetectorRef.detectChanges();
            this.setOverlayPosition();

            const virtualViewport = this.virtualScrollViewport();

            if (virtualViewport) {
                virtualViewport.checkViewportSize();

                if (this.firstSelected !== undefined) {
                    this.tree()!.scrollToSelected();
                } else {
                    virtualViewport.scrollToIndex(0);
                }
            } else {
                // The panel itself is an `overflow: hidden` box; the option list is what scrolls.
                this.scrollbarViewport()?.scrollTo({ top: this.scrollTop });
            }

            this.tree()!.updateScrollSize();
            // Deliberately out of this frame — see `reanchorPanel`. A microtask still lands before paint.
            queueMicrotask(() => this.reanchorPanel());
        });

        this.subscribeToPanelResize();

        // This runs on every open, so without dropping the previous subscription every open would add
        // another one and a single outside click would call `close()` once per open so far.
        this.closeSubscription.unsubscribe();
        this.closeSubscription = this.closingActions().subscribe(() => this.close());
    }

    /** Element the overlay is positioned and sized against. */
    protected getOverlayOriginElement(): HTMLElement | undefined {
        return this.parentFormField?.getConnectedOverlayOrigin().nativeElement ?? this.trigger()?.nativeElement;
    }

    protected isPanelOpen(): boolean {
        return this.panelOpenValue();
    }

    /** The tree owns the key manager. Its page size follows the list height the pane cap left visible. */
    protected override updateScrollSize(): void {
        this.tree()?.updateScrollSize();
    }

    /** Virtualized panels stay pinned to `--kbq-select-panel-size-max-height` rather than shrinking dynamically. */
    protected override isListHeightPinnedToCap(): boolean {
        return !!this.virtualScrollViewport();
    }

    focus() {
        this.elementRef.nativeElement.focus();
    }

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    onContainerClick() {
        this.focus();
    }

    /** Accessible name of the control that removes a selected value from the trigger. */
    protected removeItemAriaLabel(option: KbqTreeSelectTriggerValue): string {
        return `${this.a11yLocaleConfiguration().remove} ${option.viewValue}`.trim();
    }

    /** Removes an option from the selection through the trailing icon of its tag in the trigger. */
    onRemoveSelectedOption(selectedOption: KbqTreeSelectTriggerValue, $event: Event): void {
        $event.stopPropagation();

        // Only removable tags render the icon, so this is also the index of the icon among them.
        const removedIndex = this.triggerValues
            .filter(({ disabled }) => !disabled)
            .findIndex(({ value }) => value === selectedOption.value);

        const selectionModel = this.selectionModel;
        const removed = selectionModel?.selected.find(
            (node) => this.tree()!.treeControl.getValue(node) === selectedOption.value
        );

        if (selectionModel && removed !== undefined) {
            selectionModel.deselect(removed);
        }

        this.selectionChange.emit(
            new KbqTreeSelectChange(
                this,
                this.options?.find((option) => option.value === selectedOption.value) || selectedOption.value
            )
        );

        this.reportValue();

        this.restoreFocusAfterRemoval(removedIndex);
    }

    /**
     * Takes the focus off the remove icon that has just been destroyed along with its tag.
     *
     * The trigger is rebuilt synchronously — `selectionModel.changed` runs `refreshTriggerValues()`,
     * which calls `detectChanges()` — so by the time the click handler returns the icon the keyboard was
     * on is gone and the focus has fallen back to the document body. Hands it to the icon that took the
     * removed tag's place, or to the control itself once no removable tag is left.
     */
    private restoreFocusAfterRemoval(removedIndex: number): void {
        const removeIcons: NodeListOf<HTMLElement> = this.trigger().nativeElement.querySelectorAll('[kbqTagRemove]');
        const next = removeIcons[Math.min(removedIndex, removeIcons.length - 1)];

        if (next) {
            next.focus();
        } else {
            this.focus();
        }
    }

    /**
     * Recounts the tags of the trigger that do not fit on its first line and refreshes the "+N"
     * counter. Runs on window resize and whenever the rendered tags change.
     *
     * @docs-private
     */
    protected calculateHiddenItems = () => {
        if (
            !this.isBrowser ||
            this.customTrigger() ||
            this.customMatcher() ||
            this.empty() ||
            !this.multiple ||
            this.multiline()
        )
            return;

        const { totalItemsWidth, visibleItems } = this.measureMatcherItems();

        this.hiddenItems.set((this.selectionModel?.selected.length ?? 0) - visibleItems);
        this.changeDetectorRef.detectChanges();

        if (this.hiddenItems()) {
            const itemsCounter = this.trigger().nativeElement.querySelector('.kbq-select__match-hidden-text');
            const matcherList = this.trigger().nativeElement.querySelector('.kbq-select__match-list');

            if (!itemsCounter || !matcherList) return;

            const itemsCounterShowed = itemsCounter.offsetTop < itemsCounter.offsetHeight;
            const itemsCounterWidth: number = Math.floor(itemsCounter.getBoundingClientRect().width);

            const matcherListWidth: number = Math.floor(matcherList.getBoundingClientRect().width);
            const matcherWidth: number = matcherListWidth + (itemsCounterShowed ? itemsCounterWidth : 0);

            if (itemsCounterShowed && totalItemsWidth < matcherWidth) {
                this.hiddenItems.set(0);
                this.changeDetectorRef.detectChanges();
            }
        }
    };

    triggerKeydownHandler(event: KeyboardEvent) {
        const keyCode = event.keyCode;
        const isArrowKey =
            keyCode === DOWN_ARROW || keyCode === UP_ARROW || keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW;
        const isOpenKey = keyCode === ENTER || keyCode === SPACE;

        // Open the select on ALT + arrow key to match the native <select>
        const tree = this.tree()!;

        if (
            isOpenKey ||
            ((this.multiSelection || event.altKey) && isArrowKey) ||
            (this.virtualScrollViewport() && (keyCode === DOWN_ARROW || keyCode === UP_ARROW))
        ) {
            // prevents the page from scrolling down when pressing space
            event.preventDefault();

            this.open();
        } else if (!this.multiSelection && tree.keyManager && tree.keyManager.onKeydown) {
            tree.keyManager.onKeydown(event);
        }
    }

    panelKeydownHandler(event: KeyboardEvent) {
        const keyCode = event.keyCode;
        const isArrowKey = keyCode === DOWN_ARROW || keyCode === UP_ARROW;

        const tree = this.tree()!;
        const showSearch = this.shouldShowSearch();

        if (tree.isVirtualScroll) {
            tree.optionShouldHoldFocusOnBlur = showSearch;
            tree.typeAhead = !showSearch;
        }

        if ((isArrowKey && event.altKey) || keyCode === ESCAPE) {
            // Close the select on ALT + arrow key to match the native <select>
            event.preventDefault();

            // Prevent ESCAPE from bubbling to ancestor (when inside overlay)
            if (keyCode === ESCAPE) {
                event.stopPropagation();
            }

            this.close();
            this.focus();
        } else if (keyCode === TAB) {
            // Deliberately not `preventDefault`-ed. Closing the panel and pulling the focus back to the
            // host is all this control has to do; the browser then moves on to the next control the way
            // Tab always does. Swallowing the key trapped the focus inside an open select.
            this.close();
            this.focus();
        } else if (keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW) {
            tree.handleKeydown(event);

            // LEFT_ARROW moves focus to the parent option when the active one is already collapsed,
            // so the search field has to be given the caret back, the same way the other keys do below.
            if (showSearch) {
                this.search()?.focus();
            }

            return;
        } else if (keyCode === HOME) {
            event.preventDefault();

            if (tree.isVirtualScroll) {
                tree.navigateVirtual('first', { moveDomFocus: !showSearch });
            } else {
                this.tree()!.keyManager.setFirstItemActive();
            }
        } else if (keyCode === END) {
            event.preventDefault();

            if (tree.isVirtualScroll) {
                tree.navigateVirtual('last', { moveDomFocus: !showSearch });
            } else {
                this.tree()!.keyManager.setLastItemActive();
            }
        } else if (keyCode === PAGE_UP) {
            event.preventDefault();

            if (tree.isVirtualScroll) {
                tree.navigateVirtual('pageUp', { moveDomFocus: !showSearch });
            } else {
                this.tree()!.keyManager.setPreviousPageItemActive();
            }
        } else if (keyCode === PAGE_DOWN) {
            event.preventDefault();

            if (tree.isVirtualScroll) {
                tree.navigateVirtual('pageDown', { moveDomFocus: !showSearch });
            } else {
                this.tree()!.keyManager.setNextPageItemActive();
            }
        } else if (
            (keyCode === ENTER || keyCode === SPACE) &&
            (tree.keyManager.activeItem || (tree.isVirtualScroll && !this.autoSelect))
        ) {
            event.preventDefault();

            if (!this.autoSelect) {
                tree.handleKeydown(event);
            } else {
                this.close();
                this.focus();
            }
        } else if (this.multiSelection && isSelectAll(event)) {
            this.selectAllHandler(event, this);
        } else if (tree.isVirtualScroll && isArrowKey) {
            event.preventDefault();

            const shiftKey = hasModifierKey(event, 'shiftKey');
            const ctrlKey = hasModifierKey(event, 'ctrlKey', 'metaKey');
            const selectOnMove =
                this.autoSelect || (this.multiSelection && shiftKey) ? { shiftKey, ctrlKey } : undefined;

            tree.navigateVirtual(keyCode === DOWN_ARROW ? 'next' : 'previous', {
                moveDomFocus: !showSearch,
                origin: 'keyboard',
                selectOnMove
            });
        } else if (tree.isVirtualScroll) {
            if (!showSearch) {
                tree.handleKeydown(event);
            }
        } else {
            const previouslyFocusedIndex = tree.keyManager.activeItemIndex;

            tree.keyManager.setFocusOrigin('keyboard');
            tree.keyManager.onKeydown(event);

            if (
                this.multiSelection &&
                isArrowKey &&
                event.shiftKey &&
                tree.keyManager.activeItem &&
                tree.keyManager.activeItemIndex !== previouslyFocusedIndex
            ) {
                tree.keyManager.activeItem.selectViaInteraction(event);
            }

            if (this.autoSelect && tree.keyManager.activeItem) {
                tree.setSelectedOptionsByKey(
                    tree.keyManager.activeItem,
                    hasModifierKey(event, 'shiftKey'),
                    // ctrlKey is for Windows, metaKey is for MacOS
                    hasModifierKey(event, 'ctrlKey', 'metaKey')
                );
            }

            // Ensure the active option's keyboard-focus indicator is shown even when the
            // index didn't change (e.g. ArrowDown on a single-option list) — without this
            // setActiveItem isn't invoked and the focus stays on the trigger.
            if (isArrowKey && tree.keyManager.activeItemIndex === previouslyFocusedIndex) {
                tree.keyManager.activeItem?.focus('keyboard');
            }

            const search = this.search();

            if (search && this.shouldShowSearch()) {
                search.focus();
            }
        }
    }

    /** @docs-private */
    protected shouldShowSearch(): boolean {
        // `options`/`renderedOptions` leads with the "select all" row when it is on, and the row is
        // added to it on a separate, later-processed reactive pass than the one behind `nodesCount` —
        // reading the tree's own authoritative node count instead of subtracting from `options.length`
        // sidesteps that race entirely, rather than risking the two going momentarily out of step.
        const count = this.tree()?.nodesCount ?? this.options?.length ?? 0;
        const search = this.search();

        return !!search && this.isSearchVisible(this.searchMinOptionsThreshold(), search, count);
    }

    /**
     * Runs `callback` after the current task, keeping the handle so that destroying the component
     * cancels it. A timer left to fire after teardown runs against a component that is already gone.
     */
    private scheduleTimeout(callback: () => void): void {
        const handle = setTimeout(() => {
            this.pendingTimers.delete(handle);
            callback();
        });

        this.pendingTimers.add(handle);
    }

    private closingActions() {
        const overlay = this.overlayDir.overlayRef;
        const backdrop = overlay.backdropClick();
        const outsidePointerEvents = overlay
            .outsidePointerEvents()
            .pipe(filter((event) => !this.elementRef.nativeElement.contains(_getEventTarget(event))));
        const escape = overlay.keydownEvents().pipe(
            filter((event) => event.keyCode === ESCAPE && !hasModifierKey(event)),
            tap((event) => event.preventDefault())
        );

        return merge(backdrop, outsidePointerEvents, escape, overlay.detachments());
    }

    /**
     * Measures the tags of the matcher on an off-screen copy of the trigger.
     *
     * Two answers are needed — how many tags fit on the first line next to the "+N" counter, and how
     * wide all of them are together — and they used to cost a clone each. One clone is enough: it is
     * built, appended and removed once, and the only thing separating the two passes is the counter,
     * which the second pass drops from the copy.
     */
    private measureMatcherItems(): { totalItemsWidth: number; visibleItems: number } {
        const triggerClone = this.buildTriggerClone();
        const hiddenText = triggerClone.querySelector('.kbq-select__match-hidden-text');

        if (hiddenText) {
            this.renderer.setStyle(hiddenText, 'display', 'block');
        }

        this.renderer.appendChild(this.trigger().nativeElement, triggerClone);

        let visibleItems: number = 0;

        triggerClone.querySelectorAll<HTMLElement>('kbq-tag').forEach((item) => {
            if (item.offsetTop < item.offsetHeight) {
                visibleItems++;
            }
        });

        hiddenText?.remove();

        let totalItemsWidth: number = 0;

        triggerClone
            .querySelectorAll<HTMLElement>('kbq-tag')
            .forEach((item) => (totalItemsWidth += this.getItemWidth(item)));

        triggerClone.remove();

        return { totalItemsWidth, visibleItems };
    }

    private buildTriggerClone(): HTMLDivElement {
        const triggerClone = this.trigger().nativeElement.cloneNode(true);

        this.renderer.setStyle(triggerClone, 'position', 'absolute');
        this.renderer.setStyle(triggerClone, 'visibility', 'hidden');
        this.renderer.setStyle(triggerClone, 'top', '-100%');
        this.renderer.setStyle(triggerClone, 'left', '0');

        return triggerClone;
    }

    /**
     * Width of a single `kbq-tag` in the matcher, including margins and the inter-tag gap.
     *
     * Tags are `border-box` and carry horizontal padding, which `getComputedStyle().width` — always
     * the used content-box width — leaves out. See the twin in `KbqSelect`.
     */
    private getItemWidth(element: HTMLElement): number {
        const computedStyle = this.window.getComputedStyle(element);

        const width: number = element.getBoundingClientRect().width;
        const marginLeft: number = parseFloat(computedStyle.marginLeft as string) || 0;
        const marginRight: number = parseFloat(computedStyle.marginRight as string) || 0;

        return width + marginLeft + marginRight + parseInt(SelectSizeMultipleContentGap);
    }

    /** Whether the trigger's tags still agree with the selection about which nodes are disabled. */
    private hasStaleTriggerValues(): boolean {
        const selected = this.selectionModel?.selected ?? [];

        if (this.triggerValues.length !== selected.length) return false;

        const optionsByNode = this.renderedOptionsByNode();

        return selected.some(
            (node, index) => this.triggerValues[index]?.disabled !== this.isNodeDisabled(node, optionsByNode)
        );
    }

    private refreshTriggerValues(): void {
        const treeControl = this.tree()!.treeControl;
        const optionsByNode = this.renderedOptionsByNode();

        this.triggerValues = (this.selectionModel?.selected ?? []).map((node) => ({
            value: treeControl.getValue(node),
            viewValue: treeControl.getViewValue(node),
            // `treeControl` alone would miss a node disabled through the option's own input and give it
            // a remove icon — one-by-one removal of exactly what the cleaner keeps.
            disabled: this.isNodeDisabled(node, optionsByNode)
        }));

        this.changeDetectorRef.detectChanges();
    }

    /**
     * Sets the selected option based on a value. If no option can be
     * found with the designated value, the select trigger is cleared.
     */
    private setSelectionByValue(value: any | any[]) {
        // Restored rather than cleared: a value written while this one is applied must not end the outer write.
        const wasWritingValue = this.writingValue;

        this.writingValue = true;

        try {
            if (this.multiSelection && value) {
                if (!Array.isArray(value)) {
                    throw getKbqSelectNonArrayValueError();
                }

                this.tree()!.setOptionsFromValues(value);

                this.sortValues();
            } else {
                this.tree()!.setOptionsFromValues([value]);
            }
        } finally {
            this.writingValue = wasWritingValue;
        }

        this.changeDetectorRef.detectChanges();
    }

    private initKeyManager() {
        const tree = this.tree()!;

        // The select routes every key itself and calls back into `tree.handleKeydown` for the parts it
        // delegates, so the tree must not also act on the same event from its own host listener.
        tree.ownsKeyboard = false;

        // `panelKeydownHandler` forwards every unhandled key to the tree's key manager, and the search
        // field sits inside the panel — so its query would otherwise drive the tree's type-ahead.
        tree.typeAhead = !this.search();

        tree.keyManager.change.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            const treeValue = this.tree()!;

            if (this.panelOpenValue() && this.panel()) {
                this.scrollActiveOptionIntoView();
            } else if (
                !this.panelOpenValue() &&
                !this.multiSelection &&
                treeValue.keyManager.activeItem &&
                // The active option follows a written value, or the selection the tree re-pointed at reloaded data;
                // selecting it again would report it as the user's.
                !this.writingValue &&
                !treeValue.syncingSelection
            ) {
                treeValue.keyManager.activeItem.selectViaInteraction();
            }
        });
    }

    /**
     * Sorts the selected nodes by their order in the panel, collapsed branches included, or with `sortComparator`.
     * A node missing from the data sorts after every node in it.
     */
    private sortValues() {
        const selectionModel = this.selectionModel;

        if (!this.multiSelection || !selectionModel) return;

        const nodes = this.tree()!.treeControl.dataNodes ?? [];
        const sortComparator = this.sortComparator();

        if (sortComparator) {
            selectionModel.sort((a, b) => sortComparator(a, b, nodes));
        } else {
            // Indexed once: `indexOf` in the comparator would scan the whole data set on every comparison.
            const order = new Map(nodes.map((node, index) => [node, index]));
            const indexOf = (node: T) => order.get(node) ?? nodes.length;

            selectionModel.sort((a, b) => indexOf(a) - indexOf(b));
        }

        this.syncSelectionState();
        // The tags were built while the model emitted, ahead of the sort.
        this.refreshTriggerValues();
    }

    /** Mirrors the selection into the `value` and `empty` signals. */
    private syncSelectionState(): void {
        this.emptyValue.set(this.selectionModel?.isEmpty() ?? true);
        this.valueState.set(this.selectedValues);
    }

    /**
     * Highlights the selected item. If no option is selected, it will highlight
     * the first item instead.
     */
    private highlightCorrectOption() {
        const tree = this.tree()!;
        const options = this.options;

        // Assigned once the content of both the tree and the select is initialized.
        if (!options) {
            return;
        }

        if (tree.isVirtualScroll) {
            tree.optionShouldHoldFocusOnBlur = this.shouldShowSearch();
            tree.highlightSelectedOption();

            return;
        }

        const selectedOption = options.find((option) => option.data === this.firstSelected);

        tree.keyManager.setFocusOrigin('keyboard');

        if (selectedOption) {
            tree.keyManager.setActiveItem(selectedOption);
        } else {
            tree.keyManager.setFirstItemActive();

            if (tree.keyManager.activeItem?.disabled) {
                tree.keyManager.setActiveItem(-1);
            }
        }
    }

    private scrollActiveOptionIntoView() {
        this.tree()!.keyManager.activeItem?.focus();
    }

    /**
     * Keeps `isEmptySearchResult` in step with the search field.
     *
     * The flag is read back once the tree has had the chance to re-render for the new query. Waiting on
     * the rendered set alone is not enough: a query that filters nothing out leaves the option list —
     * and therefore its `changes` — silent, and the flag kept answering for the query before it. The
     * timer is the floor that covers that case.
     */
    private subscribeOnSearchChanges(tree: KbqTreeSelection, search: KbqSelectSearch): Subscription | undefined {
        const ngControl = search.ngControl;
        const valueChanges = ngControl?.valueChanges;

        if (!ngControl || !valueChanges) return;

        // Seeded rather than piped through `startWith`, which would open the gate below — and with it a
        // timer — before the user has typed anything.
        this.isEmptySearchResult = !!ngControl.value && tree.isEmpty;

        return valueChanges.pipe(audit(() => merge(tree.unorderedOptions.changes, timer(0)))).subscribe((value) => {
            this.isEmptySearchResult = !!value && tree.isEmpty;
            this.changeDetectorRef.markForCheck();
        });
    }
}
