import { A11yModule, FocusMonitor, type FocusOrigin, LiveAnnouncer } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { Clipboard } from '@angular/cdk/clipboard';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import { Platform } from '@angular/cdk/platform';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
    afterEveryRender,
    afterRenderEffect,
    type AfterViewInit,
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
    InjectionToken,
    Injector,
    input,
    linkedSignal,
    model,
    numberAttribute,
    output,
    type Provider,
    SecurityContext,
    signal,
    TemplateRef,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { DomSanitizer } from '@angular/platform-browser';
import { debounceTime, filter, fromEvent, map, merge, type Observable, take } from 'rxjs';
import { KbqButtonModule, KbqButtonStyles } from '@koobiq/components/button';
import {
    KBQ_CODE_BLOCK_DEFAULT_LOCALE,
    KBQ_WINDOW,
    type KbqCodeBlockLocaleConfiguration,
    KbqComponentColors,
    kbqDeepMerge,
    type KbqDeepPartial,
    kbqLocaleConfigurationOverrideProvider,
    KbqLocaleOverridesDirective,
    kbqOptionalNumberAttribute,
    KbqOverflowShadowContainer,
    KbqOverflowShadowTop,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { type KbqScrollbarScrollToOptions, KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { KbqToolTipModule, type KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { KbqCodeBlockHighlight } from './code-block-highlight';
import { countLines, isValidSelection } from './code-block-lines';
import type { KbqCodeBlockFile, KbqCodeBlockLineSelection, KbqTabLinkTemplateContext } from './types';

/** Localization configuration provider. */
export const KBQ_CODE_BLOCK_LOCALE_CONFIGURATION = new InjectionToken<KbqCodeBlockLocaleConfiguration>(
    'KbqCodeBlockLocaleConfiguration',
    { factory: () => ruRULocaleData.codeBlock }
);

/**
 * Utility provider for `KBQ_CODE_BLOCK_LOCALE_CONFIGURATION`. Only the strings you pass are overridden;
 * the rest keep following the active locale.
 */
export const kbqCodeBlockLocaleConfigurationProvider = (
    configuration: KbqDeepPartial<KbqCodeBlockLocaleConfiguration>
): Provider => kbqLocaleConfigurationOverrideProvider('codeBlock', configuration);

/** Fallback file name for code block if file name is not specified. */
export const KBQ_CODE_BLOCK_FALLBACK_FILE_NAME = new InjectionToken<string>('KBQ_CODE_BLOCK_FALLBACK_FILE_NAME', {
    factory: () => 'code'
});

/** Utility provider for `KBQ_CODE_BLOCK_FALLBACK_FILE_NAME`. */
export const kbqCodeBlockFallbackFileNameProvider = (fileName: string): Provider => ({
    provide: KBQ_CODE_BLOCK_FALLBACK_FILE_NAME,
    useValue: fileName
});

/** Default options for `kbq-code-block`. */
export type KbqCodeBlockDefaultOptions = Partial<{
    /** Whether the actionbar should remain visible when tabs are hidden. Defaults to `false`. */
    alwaysShowActionbar: boolean;

    /** Whether to display line numbers. Defaults to `false`. */
    lineNumbers: boolean;

    /** Whether the reader can select lines. Defaults to `false`. */
    canSelectLines: boolean;
}>;

/** Injection token used to configure the default options for all `kbq-code-block` components. */
export const KBQ_CODE_BLOCK_DEFAULT_OPTIONS = new InjectionToken<KbqCodeBlockDefaultOptions>(
    'KBQ_CODE_BLOCK_DEFAULT_OPTIONS'
);

/** Utility provider for `KBQ_CODE_BLOCK_DEFAULT_OPTIONS`. */
export const kbqCodeBlockDefaultOptionsProvider = (options: KbqCodeBlockDefaultOptions): Provider => ({
    provide: KBQ_CODE_BLOCK_DEFAULT_OPTIONS,
    useValue: options
});

/** Marks a template as a custom tab link. */
@Directive({
    selector: 'ng-template[kbqCodeBlockTabLinkContent]',
    exportAs: 'kbqCodeBlockTabLinkContent'
})
export class KbqCodeBlockTabLinkContent {}

/**
 * Component which highlights blocks of code.
 */
@Component({
    selector: 'kbq-code-block',
    imports: [
        KbqTabsModule,
        KbqButtonModule,
        KbqCodeBlockHighlight,
        A11yModule,
        KbqToolTipModule,
        KbqIconModule,
        KbqScrollbarViewport,
        NgTemplateOutlet,
        KbqOverflowShadowContainer,
        KbqOverflowShadowTop
    ],
    templateUrl: './code-block.html',
    styleUrls: ['./code-block.scss', './code-block-tokens.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-code-block',
        '[class.kbq-code-block_filled]': 'filled()',
        '[class.kbq-code-block_outline]': '!filled()',
        '[class.kbq-code-block_hide-line-numbers]': '!lineNumbers()',
        '[class.kbq-code-block_can-select-lines]': 'canSelectLines()',
        '[class.kbq-code-block_scrolled]': 'scrolled()',
        '[class.kbq-code-block_has-line-link]': '!!lineLink()',
        '[class.kbq-code-block_hide-tabs]': 'tabsHidden()',
        '[class.kbq-code-block_no-border]': 'noBorder() || filled()',
        '[class.kbq-code-block_show-actionbar]': 'actionbarVisible()',
        '[class.kbq-code-block_soft-wrap]': 'softWrap()',
        '[class.kbq-code-block_view-all]': 'viewAll()'
    },
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqCodeBlock'
})
export class KbqCodeBlock implements AfterViewInit {
    private readonly defaultOptions = inject(KBQ_CODE_BLOCK_DEFAULT_OPTIONS, { optional: true });

    /** Whether to display line numbers. Defaults to `lineNumbers` of `KBQ_CODE_BLOCK_DEFAULT_OPTIONS`, or `false`. */
    readonly lineNumbers = input(this.defaultOptions?.lineNumbers ?? false, { transform: booleanAttribute });

    /**
     * Enables selection in the margin beside the code and with the keyboard. Shift extends a selection.
     * Defaults to `canSelectLines` of `KBQ_CODE_BLOCK_DEFAULT_OPTIONS`, or `false`.
     */
    readonly canSelectLines = input<boolean, boolean | string | null | undefined>(
        this.defaultOptions?.canSelectLines ?? false,
        { transform: booleanAttribute }
    );

    /** Whether the code block should be filled. */
    readonly filled = input<boolean, unknown>(false, { transform: booleanAttribute });

    /** Added soft wrap toggle button.  */
    readonly canToggleSoftWrap = input<boolean, unknown>(false, { transform: booleanAttribute });

    /**
     * Backing input of `softWrap`. Bind through the `softWrap` attribute; read and write the signal.
     *
     * `model()` cannot carry the `booleanAttribute` transform a valueless attribute needs, and an input
     * is read-only while `toggleSoftWrap()` writes this as well as the binding - hence the pair.
     *
     * @docs-private
     */
    readonly softWrapInput = input(false, { alias: 'softWrap', transform: booleanAttribute });

    private readonly copyButtonTooltip = viewChild<KbqTooltipTrigger>('copyButtonTooltip');
    private readonly highlight = viewChild(KbqCodeBlockHighlight);
    private readonly scrollbarViewport = viewChild.required(KbqScrollbarViewport);
    private readonly preElementRef = viewChild<ElementRef<HTMLElement>>('codeBlockPre');
    private readonly codeElementRef = viewChild<ElementRef<HTMLElement>>('codeBlockCode');

    /** @docs-private */
    protected readonly tabLinkTemplate = contentChild<
        KbqCodeBlockTabLinkContent,
        TemplateRef<KbqTabLinkTemplateContext>
    >(KbqCodeBlockTabLinkContent, { read: TemplateRef });

    /** Memoized so every waiter shares one `toObservable` effect instead of installing one each. */
    private highlightPending?: Observable<boolean>;

    /**
     * Whether the code runs past `maxHeight`, or `undefined` until the browser has measured it. The server
     * never measures, and its markup keeps the limit so that a block hydrated later holds its height.
     *
     * @docs-private
     */
    protected readonly contentExceedsMaxHeight = signal<boolean | undefined>(undefined);

    /** Whether sequences of whitespace should be preserved. */
    readonly softWrap = linkedSignal(() => this.softWrapInput());

    /**
     * Backing input of `viewAll`, in the same shape as `softWrapInput`.
     *
     * @docs-private
     */
    readonly viewAllInput = input(false, { alias: 'viewAll', transform: booleanAttribute });

    /**
     * Output to support two-way binding on `[(softWrap)]` property.
     */
    readonly softWrapChange = output<boolean>();

    /**
     * Allows to view all the code, otherwise it will be hidden.
     * Works only with `maxHeight` property.
     */
    readonly viewAll = linkedSignal(() => this.viewAllInput());

    /**
     * Maximum height of the code block content, other parts will be hidden.
     * Can be toggled by `viewAll` property.
     */
    readonly maxHeight = input<number | undefined, unknown>(undefined, {
        transform: kbqOptionalNumberAttribute
    });

    /**
     * Backing input of `canDownload`.
     *
     * @docs-private
     */
    readonly canDownloadInput = input(false, { alias: 'canDownload', transform: booleanAttribute });

    /**
     * Output to support two-way binding on `[(viewAll)]` property.
     */
    readonly viewAllChange = output<boolean>();

    /**
     * @docs-private
     */
    protected readonly calculatedMaxHeight = computed<number | null>(() => {
        const maxHeight = this.maxHeight();

        // Code that fits is left at its natural height: clipped at the limit it would scroll by its own
        // bottom padding, with nothing hidden to reveal and no "view all" button to reveal it.
        return maxHeight && maxHeight > 0 && !this.viewAll() && this.contentExceedsMaxHeight() !== false
            ? maxHeight
            : null;
    });

    /** Added download code button. */
    readonly canDownload = linkedSignal(() => this.canDownloadInput());

    /** Added copy code button. */
    readonly canCopy = input<boolean, unknown>(true, { transform: booleanAttribute });

    /** Whether the actionbar should remain visible when tabs are hidden. */
    readonly alwaysShowActionbar = input<boolean, unknown>(this.defaultOptions?.alwaysShowActionbar ?? false, {
        transform: booleanAttribute
    });

    /**
     * Backing input of `files`.
     *
     * @docs-private
     */
    readonly filesInput = input<KbqCodeBlockFile[]>([], { alias: 'files' });

    /** Files to display. */
    // TODO: mark as `required`.
    readonly files = linkedSignal(() => this.filesInput());

    /**
     * Backing input of `activeFileIndex`. `numberAttribute` yields NaN for anything not cleanly numeric,
     * and an unbound `index?: number` reaches it as `undefined`, so the transform floors both at 0 rather
     * than letting NaN through a signal typed `number`.
     *
     * @docs-private
     */
    readonly activeFileIndexInput = input(0, {
        alias: 'activeFileIndex',
        transform: (value: unknown) => {
            const index = numberAttribute(value);

            return Number.isInteger(index) && index >= 0 ? index : 0;
        }
    });

    /**
     * Bind `[(selectedLines)]` to set or read one continuous range. `fileIndex` starts at 0.
     * The range includes both `start` and `end`. Line numbers start at 1.
     * For example, `{ fileIndex: 0, start: 2, end: 5 }` selects lines 2 through 5 in the first file.
     * Set the value to `null` (the default) to clear the selection. Changing or clearing the selection
     * preserves the file's `markedLines` and `markedText`.
     */
    readonly selectedLines = model<KbqCodeBlockLineSelection | null>(null);

    /** Builds a URL to copy for a line or range. Defaults to `undefined`, hiding the link button. */
    readonly lineLink = input<(selection: KbqCodeBlockLineSelection) => string>();

    /** Defines which file (index) is active. */
    readonly activeFileIndex = linkedSignal(() => this.activeFileIndexInput());

    /** Whether to hide border. */
    readonly noBorder = input<boolean, unknown>(false, { transform: booleanAttribute });

    /**
     * Backing input of `hideTabs`.
     *
     * @docs-private
     */
    readonly hideTabsInput = input(false, { alias: 'hideTabs', transform: booleanAttribute });

    /**
     * Output to support two-way binding on `[(activeFileIndex)]` property.
     */
    readonly activeFileIndexChange = output<number>();

    /**
     * Index of the file actually rendered. `files` and `activeFileIndex` are written one after the other,
     * so either order leaves the pair briefly inconsistent: the render falls back to the first file rather
     * than resetting the input, which would write back into a `[(activeFileIndex)]` mid-update.
     *
     * @docs-private
     */
    protected readonly renderedFileIndex = computed(() => {
        const index = this.activeFileIndex();

        return index < this.files().length ? index : 0;
    });

    /**
     * The file being rendered, or `undefined` while `files` is empty.
     *
     * @docs-private
     */
    protected readonly activeFile = computed<KbqCodeBlockFile | undefined>(
        () => this.files()[this.renderedFileIndex()]
    );

    /**
     * Whether to hide header tabs. A single file without a filename hides them regardless - read
     * `tabsHidden` for what the header actually does.
     * Makes actionbar floating if tabs are hidden.
     */
    readonly hideTabs = linkedSignal(() => this.hideTabsInput());

    /**
     * Component locale configuration.
     *
     * @docs-private
     */
    protected readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'codeBlock',
        KBQ_CODE_BLOCK_LOCALE_CONFIGURATION
    );
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly destroyRef = inject(DestroyRef);
    private readonly platform = inject(Platform);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly directionality = inject(Directionality);
    private readonly liveAnnouncer = inject(LiveAnnouncer);
    private readonly clipboard = inject(Clipboard);
    private readonly domSanitizer = inject(DomSanitizer);
    private readonly document = inject<Document>(DOCUMENT);
    private readonly sharedResizeObserver = inject(SharedResizeObserver);

    /**
     * @docs-private
     */
    protected readonly fallbackFileName = inject(KBQ_CODE_BLOCK_FALLBACK_FILE_NAME);
    private readonly window = inject(KBQ_WINDOW);

    /**
     * Output to support two-way binding on `[(hideTabs)]` property.
     */
    readonly hideTabsChange = output<boolean>();

    private readonly lineTooltip = viewChild<KbqTooltipTrigger>('lineTooltip');
    private readonly lineButton = viewChild<ElementRef<HTMLButtonElement>>('lineButton');

    private copyingLineLink = false;
    private readonly actionbarHovered = signal(false);
    private readonly interactive = computed(
        () => !!this.activeFile()?.content && (this.canSelectLines() || !!this.lineLink())
    );
    private readonly content = computed(() => this.activeFile()?.content ?? '');
    private readonly lineCount = computed(() => countLines(this.content()));

    // Snapshot the range and its fixed boundary together, before navigation moves or the content changes.
    private readonly selectionState = computed(
        () => {
            const selection = this.selectedLines();

            if (
                !selection ||
                selection.fileIndex !== this.renderedFileIndex() ||
                !isValidSelection(selection, this.lineCount())
            )
                return null;

            const { fileIndex, start, end } = selection;

            return {
                range: { fileIndex, start, end },
                anchor: untracked(this.keyboardLine) === start ? end : start
            };
        },
        {
            // An equal range from a URL round trip must preserve the Shift anchor and copy feedback.
            equal: (a, b) =>
                a?.range.fileIndex === b?.range.fileIndex &&
                a?.range.start === b?.range.start &&
                a?.range.end === b?.range.end
        }
    );

    /** @docs-private */
    protected readonly selection = computed<KbqCodeBlockLineSelection | null>(
        () => this.selectionState()?.range ?? null
    );
    private readonly anchor = linkedSignal(() => this.selectionState()?.anchor);

    // Enter can start a new keyboard range without changing the existing Shift-click anchor.
    private readonly keyboardAnchor = linkedSignal(() => this.selectionState()?.anchor);

    /**
     * A lone file with no filename has nothing to label a tab with, so the bar is hidden whatever was
     * bound. Derived rather than written into `hideTabs`: the write latched the bar off for the life of
     * the component, so naming the files later never brought it back, and it re-emitted `hideTabsChange`
     * on every `files` assignment.
     *
     * @docs-private
     */
    readonly tabsHidden = computed(() => {
        const files = this.files();

        return this.hideTabs() || (files.length === 1 && !files[0]?.filename);
    });

    private readonly actionbarAlwaysVisible = computed(
        () => this.alwaysShowActionbar() || this.platform.IOS || this.platform.ANDROID || !this.tabsHidden()
    );

    /**
     * @docs-private
     */
    protected readonly componentColor = KbqComponentColors;

    /**
     * @docs-private
     */
    protected readonly buttonStyle = KbqButtonStyles;

    /** @docs-private */
    protected readonly actionbarVisible = computed(() => this.actionbarAlwaysVisible() || this.actionbarHovered());

    /** @docs-private */
    protected readonly scrolled = signal(false);

    /** The viewport is a tab stop when it can scroll. */
    private get canCodeContentBeFocused(): boolean {
        return !this.calculatedMaxHeight() && this.hasScroll(this.scrollbarViewport().getNativeElement());
    }

    constructor() {
        this.trackHoverState();
        this.trackLineAction();

        // The template leaves the code content focusable, as the server renders it: the server cannot measure, and a
        // block that stays dehydrated under a `@defer` hydrate trigger would otherwise keep an overflow that no keyboard
        // can scroll. The browser measures in the phases of every render, so that blocks rendered together read in one
        // layout, and writes to the element directly: a binding would only catch up a round of change detection later,
        // after the hooks still to run in this render.
        if (this.platform.isBrowser) {
            afterEveryRender({
                earlyRead: () => (this.canCodeContentBeFocused ? 0 : -1),
                write: (tabIndex) => {
                    const element = this.scrollbarViewport().getNativeElement();

                    if (element.tabIndex !== tabIndex) element.tabIndex = tabIndex;
                }
            });
        }
    }

    ngAfterViewInit(): void {
        this.setupContentOverflowDetection();
        this.revealScrollbarOnHighlight();

        const viewport = this.scrollbarViewport();
        const element = viewport.getNativeElement();

        viewport.scrollChanges
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.scrolled.set(element.scrollLeft !== 0));

        this.copyButtonTooltip()
            ?.visibleChange.pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isVisible) => {
                if (isVisible) {
                    this.copyButtonTooltip()!.content = this.localeConfiguration().copyTooltip;
                }
            });
    }

    /**
     * Toggles the `viewAll` property.
     *
     * When `viewAll` is set to `true`, the content of the code block will be
     * displayed in its entirety. When set to `false`, the content will be
     * limited to the `maxHeight` property. If the content exceeds the
     * `maxHeight`, it will be scrolled to the top and the `viewAll` button
     * will be displayed.
     */
    toggleViewAll(): void {
        this.viewAll.set(!this.viewAll());

        if (!this.viewAll()) {
            this.scrollTo({ top: 0, behavior: 'instant' });
        }

        this.viewAllChange.emit(this.viewAll());
    }

    /** Scrolls the code content to the specified position. */
    scrollTo(options: KbqScrollbarScrollToOptions): void {
        const scroll = () => this.scrollbarViewport().scrollTo(options);

        if (this.highlight()?.pending()) {
            this.highlightSettled().pipe(take(1)).subscribe(scroll);
        } else {
            scroll();
        }
    }

    /**
     * Toggles `softWrap` property.
     *
     * When `softWrap` is set to `true`, the content of the code block will be
     * wrapped if it exceeds the height of the component. When set to `false`
     * the content will not be wrapped.
     */
    toggleSoftWrap(): void {
        this.softWrap.set(!this.softWrap());
        this.softWrapChange.emit(this.softWrap());
    }

    /**
     * Handles the change of the selected tab by updating the active file index
     * and scrolling to the top of the scrollable content.
     *
     * @param index - The index of the newly selected tab.
     *
     * @docs-private
     */
    protected onSelectedTabChange(index: number): void {
        // Compared against the bound index rather than the rendered one: with an out-of-range binding the
        // two differ, and clicking the tab that is already on screen has to bring the input back in range.
        if (this.activeFileIndex() !== index) {
            const previous = this.renderedFileIndex();

            if (previous !== index && this.selectedLines()?.fileIndex === previous) this.selectedLines.set(null);
            this.activeFileIndex.set(index);
            this.activeFileIndexChange.emit(index);
            this.scrollTo({ top: 0, behavior: 'instant' });
        }
    }

    private readonly keyboardLine = linkedSignal<number | null>(() => {
        this.renderedFileIndex();
        this.content();
        this.interactive();

        return null;
    });

    // A margin click gives the next arrow a starting point without showing a keyboard outline or link tooltip.
    private readonly clickedLine = linkedSignal<number | null>(() => {
        this.selection();
        this.content();
        this.canSelectLines();

        return null;
    });
    private readonly hasLineLink = computed(() => !!this.lineLink());

    // Only server-rendered rows need a number. The browser replaces them when highlight.js loads.
    private readonly hoveredLine = linkedSignal<HTMLElement | number | null>(() => {
        this.renderedFileIndex();
        this.content();
        this.hasLineLink();

        return null;
    });

    /** @docs-private */
    protected readonly actionLine = computed(() => {
        const line = this.keyboardLine() ?? this.hoveredLine();

        if (typeof line !== 'number') return line;

        this.highlight()?.pending();

        return this.rowAt(line);
    });

    /** @docs-private */
    protected readonly copied = linkedSignal(
        () => {
            this.actionLine();
            this.selection();
            this.hasLineLink();

            return false;
        },
        // Each successful copy restarts the confirmation timer, even on the same row.
        { equal: (previous, next) => !previous && !next }
    );

    private readonly lineLocale = computed(() =>
        kbqDeepMerge(KBQ_CODE_BLOCK_DEFAULT_LOCALE, this.localeConfiguration())
    );

    // Build the index only on demand. Highlighting replaces the rows, even for a change to text marks alone.
    private readonly rowNumbers = computed(() => {
        this.highlight()?.pending();

        const numbers = new WeakMap<Element, number>();
        const rows = this.codeElementRef()?.nativeElement.children;

        if (rows) {
            for (let i = 0; i < rows.length; i++) numbers.set(rows[i]!, i + 1);
        }

        return numbers;
    });

    /** @docs-private */
    protected readonly linkTooltipText = computed(() =>
        this.copied() ? this.lineLocale().copiedTooltip.replace(/^✓\s*/, '') : this.lineLocale().copyLineLinkTooltip
    );

    /** @docs-private */
    protected readonly navigationHint = computed(() => {
        if (!this.interactive()) return null;

        const locale = this.lineLocale();

        return [
            locale.lineNavigationHint,
            this.canSelectLines() && locale.lineSelectionHint,
            this.lineLink() && locale.copyLineLinkHint
        ]
            .filter(Boolean)
            .join('. ');
    });

    private announceLine(number: number): void {
        const selection = this.selection();
        const locale = this.lineLocale();
        const count = selection ? selection.end - selection.start + 1 : 0;
        const row = this.rowAt(number);
        const text = row?.textContent?.trim() ?? '';
        const mark = row?.getAttribute('role') === 'mark' ? ` ${locale.markedLineLabel}.` : '';

        const range = selection ? (count === 1 ? selection.start : `${selection.start}–${selection.end}`) : null;
        const selected = range === null ? '0' : `${count} (${range})`;

        this.announce(`${locale.lineLabel} ${number}.${mark} ${text}. ${locale.selectedLineCountLabel} ${selected}`);
    }

    private announce(message: string): void {
        void this.liveAnnouncer.announce(message, 'polite', 3000);
    }

    private rowAt(number: number): HTMLElement | null {
        return this.codeElementRef()?.nativeElement.children.item(number - 1) as HTMLElement | null;
    }

    private rowOf(event: MouseEvent): HTMLElement | null {
        const row = (event.target as Element).closest<HTMLElement>('.kbq-code-block__line');

        return row && row.parentElement === this.codeElementRef()?.nativeElement ? row : null;
    }

    /** @docs-private */
    protected onCodeMousedown(event: MouseEvent): void {
        const viewport = this.scrollbarViewport().getNativeElement();

        if (this.inMargin(event)) {
            event.preventDefault();
            if (event.detail > 1) return;
            viewport.focus({ preventScroll: true });
        } else if (event.currentTarget === this.lineButton()?.nativeElement) {
            // The button moves between rows. Keep focus on the stable keyboard target.
            event.preventDefault();

            if (this.document.activeElement !== this.codeElementRef()?.nativeElement) {
                viewport.focus({ preventScroll: true });
            }
        }

        this.clickedLine.set(null);
    }

    /** @docs-private */
    protected onCodeClick(event: MouseEvent): void {
        const row = this.inMargin(event);

        if (!row || event.detail > 1) return;

        const line = this.rowNumbers().get(row);

        if (!line) return;

        this.keyboardLine.set(null);
        this.selectLine(line, event.shiftKey);
        const selection = this.selection();

        if (selection?.start === line || selection?.end === line) this.clickedLine.set(line);
    }

    private inMargin(event: MouseEvent): HTMLElement | null {
        if (!this.canSelectLines() || event.button !== 0) return null;
        const row = this.rowOf(event);

        if (!row) return null;

        const { left, right } = row.getBoundingClientRect();
        const { direction, paddingLeft, paddingRight } = this.window.getComputedStyle(row);
        const rtl = direction === 'rtl';
        const scroll = Math.abs(this.scrollbarViewport().getNativeElement().scrollLeft);
        const offset = (rtl ? right - event.clientX : event.clientX - left) - scroll;

        return offset >= 0 && offset < parseFloat(rtl ? paddingRight : paddingLeft) ? row : null;
    }

    private selectLine(line: number, extend: boolean, from?: number): void {
        const current = this.selection();
        const anchor = extend ? (from ?? this.anchor() ?? line) : line;
        const clear = !extend && current?.start === line && current.end === line;

        const start = Math.min(anchor, line);
        const end = Math.max(anchor, line);

        if (clear) {
            this.selectedLines.set(null);

            return;
        }

        if (current?.start !== start || current.end !== end) {
            this.selectedLines.set({ fileIndex: this.renderedFileIndex(), start, end });
        }

        // A synchronous selectedLinesChange handler can replace the emitted boundaries.
        const accepted = this.selection();

        if (accepted?.start === start && accepted.end === end) {
            this.anchor.set(anchor);
            this.keyboardAnchor.set(anchor);
        }
    }

    private onLineHover(event: PointerEvent): void {
        // Focus can scroll the page before the render hook has switched the listener to pointermove.
        if (event.type === 'pointerover' && this.keyboardLine() !== null) return;
        if (this.lineButton()?.nativeElement.contains(event.target as Node)) return;
        const row = this.rowOf(event);

        if (row) this.keyboardLine.set(null);
        this.hoveredLine.set(row && this.highlight()?.pending() ? (this.rowNumbers().get(row) ?? row) : row);
    }

    /** @docs-private */
    protected leaveCode(): void {
        this.hoveredLine.set(null);
    }

    /** @docs-private */
    protected onCodeBlur(): void {
        // CDK Clipboard briefly focuses its textarea, then returns focus before copy() returns.
        const viewport = this.scrollbarViewport().getNativeElement();

        queueMicrotask(() => {
            if (this.destroyRef.destroyed) return;
            const active = this.document.activeElement;

            if (
                active !== viewport &&
                active !== this.codeElementRef()?.nativeElement &&
                active !== this.lineButton()?.nativeElement
            ) {
                this.keyboardLine.set(null);
                this.clickedLine.set(null);
            }
        });
    }

    /** @docs-private */
    protected copyLineLink(): void {
        const row = this.actionLine();
        const link = this.lineLink();

        if (!row || !link) return;

        const line = this.keyboardLine() ?? this.rowNumbers().get(row);

        if (!line) return;

        const selection = this.selection();
        const inside = selection && line >= selection.start && line <= selection.end;
        const range = inside ? selection : { fileIndex: this.renderedFileIndex(), start: line, end: line };

        if (!inside && this.canSelectLines()) this.selectLine(line, false);
        const url = link(range);

        this.copyingLineLink = true;

        try {
            this.copied.set(this.clipboard.copy(url));
        } finally {
            this.copyingLineLink = false;
        }

        if (this.copied()) {
            this.lineTooltip()?.show(0);
            this.announce(this.linkTooltipText());
        }
    }

    private trackLineAction(): void {
        // Scrolling a line under a stationary pointer fires pointerover. Only actual movement takes
        // control back from the keyboard, even when the new line is far down the file.
        const navigating = computed(() => this.keyboardLine() !== null);

        afterRenderEffect((onCleanup) => {
            if (!this.hasLineLink()) return;

            const viewport = this.scrollbarViewport().getNativeElement();
            const movement = fromEvent<PointerEvent>(viewport, 'pointermove');
            // A tap has no pointermove. After Escape the pointer can move within a row without a new pointerover.
            const events = navigating()
                ? merge(movement, fromEvent<PointerEvent>(viewport, 'pointerdown'))
                : merge(fromEvent<PointerEvent>(viewport, 'pointerover'), movement.pipe(take(1)));
            const subscription = events.subscribe((event) => this.onLineHover(event));

            onCleanup(() => subscription.unsubscribe());
        });

        effect((onCleanup) => {
            if (!this.copied()) return;
            const timer = setTimeout(() => this.copied.set(false), 2000);

            onCleanup(() => clearTimeout(timer));
        });

        afterRenderEffect((onCleanup) => {
            const row = this.actionLine();
            const keyboard = this.keyboardLine() !== null;

            if (!row) {
                this.lineTooltip()?.hideAsInactive();

                return;
            }

            if (!keyboard) {
                this.activeFile();

                if (row.parentElement !== this.codeElementRef()?.nativeElement) {
                    this.leaveCode();

                    return;
                }
            }

            const state = keyboard ? 'kbq-code-block__line_active' : 'kbq-code-block__line_hovered';

            row.classList.add(state);

            if (keyboard) {
                const viewport = this.scrollbarViewport().getNativeElement();
                const scrollLeft = viewport.scrollLeft;

                row.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
                if (viewport.scrollLeft !== scrollLeft) viewport.scrollTo({ left: scrollLeft, behavior: 'instant' });
            }

            const button = this.lineButton()?.nativeElement;

            if (button) untracked(() => this.positionLineButton(button, row));
            onCleanup(() => row.classList.remove(state));
        });

        const hasActionLine = computed(() => !!this.actionLine());

        afterRenderEffect((onCleanup) => {
            const button = this.lineButton()?.nativeElement;
            const pre = this.preElementRef()?.nativeElement;

            if (!button || !pre || !hasActionLine()) return;

            const resize = this.sharedResizeObserver.observe(pre).subscribe(() => {
                untracked(() => {
                    const row = this.actionLine();

                    if (row) this.positionLineButton(button, row);
                });
            });

            onCleanup(() => resize.unsubscribe());
        });
    }

    private positionLineButton(button: HTMLButtonElement, row: HTMLElement): void {
        // CDK positions 'left' at inline-start. A local dir attribute can override the overlay direction.
        const side = this.window.getComputedStyle(row).direction === this.directionality.value ? 'left' : 'right';

        button.style.top = `${row.offsetTop}px`;
        const tooltip = this.lineTooltip();

        if (!tooltip) return;

        if (tooltip.tooltipPlacementPriority?.[0] !== side) {
            tooltip.tooltipPlacementPriority = [
                side,
                'top',
                'bottom',
                'topLeft',
                'bottomLeft',
                'topRight',
                'bottomRight'
            ];
        }

        if (this.keyboardLine() !== null || tooltip.isOpen) tooltip.showForElement(button);
    }

    // The block may grow to its full height inside a scrolling article. A wrapped row may span a page by itself.
    private pageTarget(current: number, direction: -1 | 1, total: number): number {
        const viewport = this.scrollbarViewport().getNativeElement();
        let height = Math.min(viewport.clientHeight, this.window.innerHeight);

        for (let parent = viewport.parentElement; parent; parent = parent.parentElement) {
            if (
                parent.clientHeight < height &&
                /^(auto|scroll|overlay)$/.test(this.window.getComputedStyle(parent).overflowY)
            ) {
                height = parent.clientHeight;
            }
        }

        const target = this.rowAt(current)!.offsetTop + direction * height;
        let low = 1;
        let high = total;

        // Find the logical row containing the target pixel without measuring every row on the way.
        while (low < high) {
            const middle = Math.ceil((low + high) / 2);

            if (this.rowAt(middle)!.offsetTop <= target) low = middle;
            else high = middle - 1;
        }

        return direction > 0 ? Math.max(current + 1, low) : Math.min(current - 1, low);
    }

    /** @docs-private */
    protected onScrollFocus(event: FocusEvent): void {
        if (event.relatedTarget === this.codeElementRef()?.nativeElement) this.keyboardLine.set(null);
    }

    /** @docs-private */
    protected onLineFocus(origin: FocusOrigin): void {
        if (
            // Clipboard restores focus synchronously after copying through a temporary textarea.
            !this.copyingLineLink &&
            (origin === 'keyboard' || origin === 'program') &&
            this.keyboardLine() === null &&
            this.interactive() &&
            this.rowAt(1)
        ) {
            this.startLineNavigation();
        }
    }

    private startLineNavigation(): void {
        this.clickedLine.set(null);
        this.leaveCode();
        if (this.calculatedMaxHeight()) this.toggleViewAll();

        const selection = this.selection();

        // Shift adjusts an existing range only if the first line is already part of it.
        this.keyboardAnchor.set(selection?.start === 1 ? selection.end : undefined);
        this.keyboardLine.set(1);
        this.announceLine(1);
    }

    /** @docs-private */
    protected onLineKeydown(event: KeyboardEvent): void {
        const viewport = this.scrollbarViewport().getNativeElement();

        const code = this.codeElementRef()?.nativeElement;

        if (
            (event.target !== viewport && event.target !== code) ||
            !this.interactive() ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey
        )
            return;

        const lines = code?.children;
        let current = this.keyboardLine();

        if (!lines?.length) return;

        if (event.repeat && (event.key === 'Enter' || (current !== null && event.key === ' '))) {
            event.preventDefault();

            return;
        }

        if (current === null) {
            if (event.key === 'Escape') this.clickedLine.set(null);

            const clicked = this.clickedLine();
            const fromClick = clicked !== null && (event.key === 'ArrowUp' || event.key === 'ArrowDown');

            if (!fromClick && event.key !== 'Enter') return;

            // A margin click already focused the viewport, so the first key won't fire another focus event.
            if (this.document.activeElement === viewport) this.focusMonitor.focusVia(viewport, 'keyboard');
            this.clickedLine.set(null);
            this.leaveCode();
            if (this.calculatedMaxHeight()) this.toggleViewAll();

            if (!fromClick) {
                event.preventDefault();
                this.startLineNavigation();

                return;
            }

            current = clicked;
        }

        let next: number;

        switch (event.key) {
            case 'ArrowUp':
                next = current - 1;
                break;
            case 'ArrowDown':
                next = current + 1;
                break;
            case 'Home':
                next = 1;
                break;
            case 'End':
                next = lines.length;
                break;
            case 'PageUp':
                next = this.pageTarget(current, -1, lines.length);
                break;
            case 'PageDown':
                next = this.pageTarget(current, 1, lines.length);
                break;
            case 'Escape':
                event.preventDefault();
                this.keyboardLine.set(null);
                if (event.target === code) this.focusMonitor.focusVia(viewport, 'keyboard', { preventScroll: true });

                return;
            case ' ':
                event.preventDefault();

                if (this.canSelectLines()) {
                    this.selectLine(current, event.shiftKey);
                    this.announceLine(current);
                }

                return;
            case 'Enter':
                event.preventDefault();
                this.copyLineLink();

                return;
            default:
                return;
        }

        event.preventDefault();
        next = Math.max(1, Math.min(next, lines.length));
        if (this.canSelectLines() && event.shiftKey) this.selectLine(next, true, this.keyboardAnchor() ?? current);
        this.keyboardLine.set(next);
        this.announceLine(next);
    }

    /** Tracks hover when tabs are hidden and `alwaysShowActionbar` is disabled. */
    private trackHoverState(): void {
        effect(
            (onCleanup) => {
                this.actionbarHovered.set(false);

                if (this.actionbarAlwaysVisible()) return;

                // A block that comes to life under the pointer, as one hydrated on hover does, gets no `mouseenter`
                // until the pointer has left it.
                this.actionbarHovered.set(this.platform.isBrowser && this.elementRef.nativeElement.matches(':hover'));

                const subscription = merge(
                    fromEvent<MouseEvent>(this.elementRef.nativeElement, 'mouseenter').pipe(map(() => true)),
                    fromEvent<MouseEvent>(this.elementRef.nativeElement, 'mouseleave').pipe(map(() => false))
                )
                    .pipe(debounceTime(100))
                    .subscribe((isHovered) => {
                        this.actionbarHovered.set(isHovered);
                    });

                onCleanup(() => subscription.unsubscribe());
            },
            { injector: this.injector }
        );
    }

    /**
     * Briefly reveals the scrollbar once highlighting settles, so whether the code scrolls is answered
     * on arrival rather than only after the pointer enters the block. Switching files needs nothing of
     * its own: `onSelectedTabChange` scrolls the content back to the top, and that scroll reveals the
     * track by itself.
     *
     * A viewport with nothing to scroll paints no track, so this stays silent for code that fits.
     */
    private revealScrollbarOnHighlight(): void {
        if (!this.platform.isBrowser) return;

        this.highlightSettled()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.scrollbarViewport().flashScrollIndicators());
    }

    /**
     * Emits every time highlighting finishes. Built once and reused: `toObservable` installs an Angular
     * effect that lives as long as the injector, so creating one per call — as `scrollTo` did on every
     * tab click while a file was still highlighting — left an effect behind each time.
     */
    private highlightSettled(): Observable<boolean> {
        // Read through the query: the highlighted element lives inside `@if (activeFile())`, and a block
        // with no file has nothing to wait for.
        this.highlightPending ??= toObservable(
            computed(() => this.highlight()?.pending() ?? false),
            {
                injector: this.injector
            }
        );

        return this.highlightPending.pipe(filter((pending) => !pending));
    }

    private setupContentOverflowDetection(): void {
        if (!this.platform.isBrowser) return;

        // `maxHeight` is a signal, so the gate has to follow it: bound after init it used to leave the
        // content clipped with neither the "view all" button nor a way in from the keyboard.
        effect(
            (onCleanup) => {
                const preElement = this.preElementRef()?.nativeElement;

                this.measureContentOverflow();

                if (!this.maxHeight() || !preElement) return;

                const subscription = this.sharedResizeObserver
                    .observe(preElement)
                    .subscribe(() => this.measureContentOverflow());

                onCleanup(() => subscription.unsubscribe());
            },
            { injector: this.injector }
        );

        // Half-rendered content answers for the wrong height, so the measurement is retaken once
        // highlighting settles. Kept apart from the subscription above, which would otherwise be torn
        // down and re-created on both edges of every `pending` flip.
        effect(
            () => {
                this.highlight()?.pending();

                untracked(() => this.measureContentOverflow());
            },
            { injector: this.injector }
        );
    }

    private measureContentOverflow(): void {
        const maxHeight = this.maxHeight();
        const preElement = this.preElementRef()?.nativeElement;
        const codeElement = this.codeElementRef()?.nativeElement;

        if (!maxHeight || !preElement || !codeElement) {
            this.contentExceedsMaxHeight.set(false);

            return;
        }

        // The limit is checked against the end of the last line, not of the element: the bottom padding is
        // what gets clipped first, and clipped padding hides no code. Read from the computed style because
        // the "view all" button, once shown, deepens that padding, and measuring it would keep the button.
        const paddingBottom = parseFloat(this.window.getComputedStyle(codeElement).paddingBottom) || 0;

        this.contentExceedsMaxHeight.set(preElement.offsetHeight - paddingBottom > maxHeight);
    }

    /** Whether the element has scroll. */
    private hasScroll({ scrollHeight, scrollWidth, clientHeight, clientWidth }: HTMLElement): boolean {
        return scrollHeight > clientHeight || scrollWidth > clientWidth;
    }

    /**
     * Handles the enter keydown event on `viewAll` button.
     *
     * @docs-private
     */
    protected onViewAllEnterKeydown(event: Event): void {
        event.preventDefault();

        this.toggleViewAll();

        if (this.canCodeContentBeFocused) {
            this.focusMonitor.focusVia(this.scrollbarViewport().getNativeElement(), 'keyboard');
        }
    }

    /**
     * Copies the file code to the clipboard.
     *
     * If the copy was successful, the copy button tooltip content is updated
     * to show the "copied" message.
     *
     * @docs-private
     */
    protected copyCode(): void {
        const file = this.activeFile();

        if (!file) return;

        const copyButtonTooltip = this.copyButtonTooltip();

        if (this.clipboard.copy(file.content) && copyButtonTooltip) {
            copyButtonTooltip.content = this.localeConfiguration().copiedTooltip;
        }
    }

    /**
     * Opens the file link in a new window.
     *
     * @docs-private
     */
    protected openLink(): void {
        const file = this.activeFile();

        if (!file?.link) return;

        const safeURL = this.domSanitizer.sanitize(SecurityContext.URL, file.link);

        if (safeURL) {
            this.window.open(safeURL.toString(), '_blank');
        }
    }

    /**
     * Downloads the file as a blob.
     *
     * Creates a link with a blob as href and the file name as download attribute.
     * Then simulates a click event on the link to initiate the download.
     *
     * @docs-private
     */
    protected downloadCode(): void {
        const file = this.activeFile();

        if (!file) return;

        const blob = new Blob([file.content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = this.document.createElement('a');

        link.setAttribute('href', url);
        link.setAttribute('download', file.filename || this.fallbackFileName);
        link.click();
    }
}
