import { FocusMonitor, type FocusOrigin, InputModalityDetector } from '@angular/cdk/a11y';
import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    type AfterViewInit,
    ChangeDetectorRef,
    computed,
    DestroyRef,
    Directive,
    ElementRef,
    inject,
    InjectionToken,
    TemplateRef
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, skip, Subject } from 'rxjs';
import { isMac, type KbqFilterBarLocaleConfiguration, type KbqPanelMaxHeight } from '@koobiq/components/core';
import {
    KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION,
    KBQ_FILTER_BAR_HOST,
    type KbqPipeData,
    type KbqPipeSelectionCount,
    type KbqPipeTemplate,
    type KbqPipeType,
    type KbqSelectValue
} from '../filter-bar.types';
import {
    KBQ_FILTER_BAR_NAME_RESOLVER,
    type KbqFilterBarNameContext,
    type KbqFilterBarNameKind
} from '../filter-bar-name';

/** Injection Token for providing configuration of filter-bar */
export const KBQ_PIPE_DATA = new InjectionToken('KBQ_PIPE_DATA');

/** function to get unique identifier of an element */
export function getId(item: KbqPipeTemplate): KbqPipeType | string | number {
    return item?.id ?? item?.name;
}

@Directive({
    host: {
        class: 'kbq-pipe',
        '[class]': '"kbq-pipe__" + data.type',
        '[class.kbq-pipe_empty]': 'isEmpty',
        '[class.kbq-pipe_cleanable]': 'data.cleanable',
        '[class.kbq-pipe_removable]': 'data.removable',
        '[class.kbq-pipe_disabled]': 'data.disabled'
    }
})
export abstract class KbqBasePipe<V> implements AfterViewInit {
    /** pipe data. Provided from subclass */
    readonly data = inject<KbqPipeData<V>>(KBQ_PIPE_DATA);

    /**
     * KbqFilterBar instance
     *
     * @docs-private
     */
    protected readonly filterBar = inject(KBQ_FILTER_BAR_HOST, { optional: true });
    private readonly nameResolverFromDi = inject(KBQ_FILTER_BAR_NAME_RESOLVER);

    /** @docs-private */
    protected readonly changeDetectorRef = inject(ChangeDetectorRef);

    /** @docs-private */
    protected readonly destroyRef = inject(DestroyRef);

    /** @docs-private */
    protected readonly focusMonitor = inject(FocusMonitor);

    /** @docs-private */
    protected readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly inputModalityDetector = inject(InputModalityDetector);
    private readonly document = inject(DOCUMENT);

    /** changes of state */
    readonly stateChanges = new Subject<void>();

    /**
     * Whether this pipe has been destroyed. Guards deferred (`setTimeout`) work that could otherwise
     * read view queries or mutate `data` after the pipe was removed or the filter switched.
     *
     * @docs-private
     */
    protected destroyed = false;

    /** values to select from the pipe template */
    protected values: any;

    /** TemplateRef for selecting an option */
    protected valueTemplate?: TemplateRef<any> | string;

    /**
     * Optional equality comparator forwarded from the pipe template to the underlying `kbq-select`.
     * Only consumed by the select / multi-select pipe components; when unset they fall back to their
     * own id-based `compareByValue`.
     */
    protected optionCompareWith?: (
        o1: KbqSelectValue | null | undefined,
        o2: KbqSelectValue | null | undefined
    ) => boolean;

    /**
     * Values forwarded from the pipe template whose selection the user cannot remove. Only consumed by
     * the multi-select pipe components; other pipe types ignore it.
     */
    protected lockedValues?: unknown[];

    /**
     * Maximum height of the dropdown panel's scrollable list, forwarded from the pipe template to the
     * underlying `kbq-select` / `kbq-tree-select`. Only consumed by the select-family pipe components;
     * `undefined` leaves the list at the select-family default of 256px.
     */
    protected panelMaxHeight?: KbqPanelMaxHeight;

    /**
     * Whether the dropdown's option names and captions wrap instead of being truncated, forwarded from
     * the pipe template. Only consumed by the select-family pipe components.
     */
    protected multilineOptions?: boolean;

    /**
     * Message shown in place of the options when the pipe template has none, forwarded from the pipe
     * template. Only consumed by the select-family pipe components; `undefined` falls back to the localized
     * `pipe.noOptions` string.
     */
    protected noOptionsText?: string;

    /**
     * Counting mode forwarded from the pipe template. Only consumed by `multi-tree-select`; other pipe
     * types ignore it. The pipe's own `selectionCount` wins when it is set. `undefined` counts every
     * selected node.
     */
    protected templateSelectionCount?: KbqPipeSelectionCount;

    /**
     * Whether the current platform is a Mac.
     *
     * @docs-private
     */
    isMac = false;

    /**
     * Data for the pipe.
     *
     * @docs-private
     */
    $implicit: unknown;

    /**
     * Localized strings of the filter-bar, falling back to the defaults outside a bar.
     *
     * @docs-private
     */
    readonly localeConfiguration = computed<KbqFilterBarLocaleConfiguration>(
        () => this.filterBar?.localeConfiguration() ?? KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION
    );

    /** Whether the current pipe is empty. Used for apply style modifier */
    get isEmpty(): boolean {
        return this.data.value === null || this.data.value === undefined;
    }

    /** Whether the current pipe is removable or cleanable. Used for apply style modifier */
    get showRemoveButton(): boolean {
        return this.data.removable || (this.data.cleanable && !this.isEmpty);
    }

    /**
     * Whether the pipe template provides no values to choose from. The select-family pipe components then
     * show `noOptionsMessage` instead of the list; the date pipes open straight on the custom period.
     */
    protected get noOptions(): boolean {
        return !this.values?.length;
    }

    /** Message the select-family pipe components show when there are no options. */
    protected get noOptionsMessage(): string {
        return this.noOptionsText ?? this.localeConfiguration().pipe.noOptions;
    }

    /**
     * Focus origin to hand to {@link FocusMonitor} whenever this pipe moves focus programmatically, so the
     * `.cdk-keyboard-focused` ring is painted for keyboard navigation only and never for a mouse-driven one.
     *
     * `InputModalityDetector.mostRecentModality` reflects what the user is doing *right now*, and is the
     * only source that stays correct while a panel is open: panel content lives in the CDK overlay
     * container, which is not a DOM descendant of the pipe host, so a focus origin captured on the host
     * itself would freeze at "how the trigger was focused" and couldn't tell a click inside the panel apart
     * from the keypress that opened it. The detector reacts only to `keydown`/`mousedown`/`touchstart`
     * (never to hover or scroll), so merely moving the mouse cannot strip a keyboard user's ring, and it
     * maps a screen reader's synthetic mousedown to `keyboard`. It falls back to `'program'` only before any
     * such interaction has ever occurred on the page — at which point no ring should be shown anyway.
     *
     * @docs-private
     */
    protected get currentFocusOrigin(): NonNullable<FocusOrigin> {
        return this.inputModalityDetector.mostRecentModality ?? 'program';
    }

    /**
     * Resolved display name of the pipe, delegating to `resolveName` with kind `'pipe'` and the key
     * returned by `pipeNameKey`.
     */
    protected get pipeName(): string {
        return this.resolveName(this.data, 'pipe', this.pipeNameKey());
    }

    constructor() {
        this.$implicit = this;

        this.stateChanges.pipe(takeUntilDestroyed()).subscribe(() => {
            this.changeDetectorRef.markForCheck();
        });

        this.filterBar?.internalTemplatesChanges.pipe(takeUntilDestroyed()).subscribe(this.updateTemplates);

        this.destroyRef.onDestroy(() => {
            this.destroyed = true;
        });

        afterNextRender(() => {
            this.isMac = isMac();
        });
    }

    ngAfterViewInit(): void {
        if (this.data.openOnAdd) {
            delete this.data.openOnAdd;

            this.open();
        }

        // `skip(1)` drops the replayed value: a request is addressed to the pipes alive when it is dispatched
        // (a pipe added later opens through `openOnAdd` above). It has to precede the null check, or that
        // check swallows the replayed value and `skip` eats the first real request instead.
        this.filterBar?.openPipe
            .pipe(
                skip(1),
                filter((id): id is string | number => id !== null),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe((id) => {
                if (getId(this.data) === id) {
                    this.open();
                }
            });

        // Registered after every `updateTemplates` subscription — the base one, the tree overrides and
        // `KbqPipeDateBase`, which subscribes before its `super` call — so the new `values` and
        // `lockedValues` are in place. A template change can flip the emptiness of a pipe without touching
        // `data.value`: the multi-select pipes derive it from those and from the selection model.
        // Restricted to emissions that carry this pipe's own template, so an unrelated one does not
        // announce a state change that did not happen.
        this.filterBar?.internalTemplatesChanges
            .pipe(
                skip(1),
                filter((templates) => !!templates?.some((template) => getId(template) === getId(this.data))),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => this.stateChanges.next());

        if (this.data.openOnReset) {
            this.filterBar?.onResetFilter.pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
                this.open();
            });
        }
    }

    /** templateRef checker utility */
    isTemplateRef<C>(value: unknown): value is TemplateRef<C> {
        return value instanceof TemplateRef;
    }

    /** updates values for selection and value template */
    updateTemplates = (templates: KbqPipeTemplate[] | null) => {
        const template = templates?.find((template) => getId(template) === getId(this.data));

        if (template?.values) {
            this.values = template.values;
        }

        // Sync the comparator whenever a matching template is present, independently of `values`, so a
        // template that sets/updates/removes `compareWith` (or omits `values`) is never left with a stale
        // comparator. Absent `compareWith` resets to the pipe's default id-based `compareByValue`.
        // `valueTemplate`, `lockedValues`, `panelMaxHeight`, `multilineOptions`, `noOptionsText` and
        // `templateSelectionCount` are synced on the same terms, and for the same reason. The pipe data is
        // left untouched, so a later template update can still change the mode.
        if (template) {
            this.valueTemplate = template.valueTemplate;
            this.optionCompareWith = template.compareWith;
            this.lockedValues = template.lockedValues;
            this.panelMaxHeight = template.panelMaxHeight;
            this.multilineOptions = template.multilineOptions;
            this.noOptionsText = template.noOptionsText;
            this.templateSelectionCount = template.selectionCount;
        }
    };

    /** removes pipe from filter-bar and triggers changes */
    onRemove() {
        this.filterBar?.removePipe(this.data);

        this.stateChanges.next();
    }

    /** clears the pipe and triggers changes */
    onClear() {
        this.data.value = this.clearedValue();

        this.stateChanges.next();

        this.filterBar?.onClearPipe.emit(this.data);
        this.filterBar?.onChangePipe.emit(this.data);
    }

    /**
     * Value a cleared pipe is left with. Overridden by pipes that keep part of their value across a clear
     * — the multi-select pipes hold on to their locked options.
     *
     * @docs-private
     */
    protected clearedValue(): V | null {
        return null;
    }

    /**
     * Restores focus to the pipe's trigger button after a value is chosen or the panel closes.
     * Focuses via {@link FocusMonitor} with `currentFocusOrigin` so a keyboard-driven interaction keeps
     * its focus ring, while a mouse-driven one does not.
     *
     * @docs-private
     */
    protected restoreTriggerFocus(): void {
        const active = this.document.activeElement;

        // The panel may have been closed by moving focus to another interactive element
        // (e.g. an outside click) — stealing focus back would break the user's intent.
        // Focus inside the pipe or inside a not-yet-detached overlay is fine to take over.
        if (
            active &&
            active !== this.document.body &&
            !this.elementRef.nativeElement.contains(active) &&
            !active.closest('.cdk-overlay-container')
        ) {
            return;
        }

        this.focusTrigger();
    }

    /**
     * Focuses the pipe's trigger button with `currentFocusOrigin`, unconditionally.
     *
     * @docs-private
     */
    protected focusTrigger(): void {
        const trigger = this.elementRef.nativeElement.querySelector<HTMLElement>(
            'button:not(.kbq-pipe__remove-button)'
        );

        if (trigger) {
            this.focusMonitor.focusVia(trigger, this.currentFocusOrigin);
        }
    }

    /**
     * Resolves a display name for a source object.
     *
     * If `nameKey` is absent or empty, returns `source.name ?? ''` without calling any resolver. Otherwise
     * builds a {@link KbqFilterBarNameContext} for the active pipe and asks the host filter bar first, then
     * the DI resolver, falling back to `source.name` when both return nullish.
     *
     * @docs-private
     */
    protected resolveName(
        source: Exclude<KbqFilterBarNameContext['source'], KbqPipeTemplate>,
        kind: Exclude<KbqFilterBarNameKind, 'pipe-template'>,
        nameKey: string | undefined = source.nameKey
    ): string {
        const fallback = source.name ?? '';

        if (!nameKey) {
            return fallback;
        }

        const context: KbqFilterBarNameContext = {
            key: nameKey,
            fallback,
            kind,
            pipe: this.data,
            source
        };

        return this.filterBar?.resolveName?.(context) ?? this.nameResolverFromDi(context) ?? fallback;
    }

    /**
     * Returns the pipe's own nonempty `nameKey`. Otherwise examines only the filter bar's pipe templates
     * with the same `getId()` and `type`; exactly one match supplies its key, while zero or duplicate
     * matches return `undefined`.
     */
    protected pipeNameKey(): string | undefined {
        const ownKey = this.data.nameKey;

        if (ownKey) return ownKey;

        const templates = this.filterBar?.pipeTemplates() ?? [];
        const matches = templates.filter((t) => getId(t) === getId(this.data) && t.type === this.data.type);

        return matches.length === 1 ? matches[0]!.nameKey : undefined;
    }

    /**
     * Every pipe opens untracked: called from a consumer's `effect()`, the state read on the way would make the
     * effect run again on every open and close.
     *
     * @docs-private
     */
    abstract open(): void;
}
