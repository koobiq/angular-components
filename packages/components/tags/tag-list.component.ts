import { _IdGenerator, FocusMonitor } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { type CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { BACKSPACE, END, HOME, LEFT_ARROW, RIGHT_ARROW, TAB } from '@angular/cdk/keycodes';
import {
    type AfterContentChecked,
    type AfterContentInit,
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    computed,
    contentChild,
    contentChildren,
    DestroyRef,
    type DoCheck,
    DOCUMENT,
    effect,
    ElementRef,
    forwardRef,
    inject,
    input,
    type InputSignal,
    linkedSignal,
    type OnChanges,
    type OnDestroy,
    output,
    type QueryList,
    signal,
    type SimpleChanges,
    untracked,
    ViewEncapsulation
} from '@angular/core';
import { outputToObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type ControlValueAccessor, FormGroupDirective, NgControl, NgForm } from '@angular/forms';
import { EMPTY, filter, fromEvent, merge, type Observable, startWith, Subject, switchMap, takeUntil } from 'rxjs';
import {
    type CanUpdateErrorState,
    ErrorStateMatcher,
    FocusKeyManager,
    isNull,
    isSelectAll,
    KbqErrorStateTracker,
    kbqLeaveTabOrderOnTabOut,
    kbqQueryListFrom,
    KbqTestId,
    runClearPredicate
} from '@koobiq/components/core';
import { KbqCleaner, kbqCleanerFactoryProvider, KbqFormFieldControl } from '@koobiq/components/form-field';
import {
    KbqTag,
    type KbqTagDragData,
    type KbqTagEditChange,
    type KbqTagEvent,
    type KbqTagFocusEvent
} from './tag.component';
import type { KbqTagTextControl } from './tag-text-control';
import { KBQ_TAG_LIST } from './tags.types';

/** Change event object that is emitted when the tag list value has changed. */
export class KbqTagListChange {
    constructor(
        public source: KbqTagList,
        public value: any
    ) {}
}

export type KbqTagListDroppedEvent = Pick<CdkDragDrop<unknown>, 'event' | 'previousIndex' | 'currentIndex'> & {
    tag: KbqTag;
};

/** Formats the tags in display order as plain text. Return `null` or an empty string to keep native copying. */
export type KbqTagCopyFormatter<T = KbqTag['value']> = (
    tags: readonly { readonly label: string; readonly value: T }[],
    separator: string
) => string | null;

@Component({
    selector: 'kbq-tag-list',
    imports: [KbqTestId],
    template: `
        <div class="kbq-tags-list__list-container" kbqTestId="tags-list-container">
            <ng-content />
        </div>

        @if (canShowCleaner) {
            <div class="kbq-tags-list__cleaner">
                <ng-content select="kbq-cleaner" />
            </div>
        }
    `,
    styleUrls: ['./tag-list.scss', './tag-tokens.scss'],
    providers: [
        { provide: KbqFormFieldControl, useExisting: KbqTagList },
        { provide: KBQ_TAG_LIST, useExisting: KbqTagList },
        kbqCleanerFactoryProvider(() => {
            const tagList = inject(KbqTagList);

            return {
                get control() {
                    return tagList;
                },
                clearByEscape: false,
                clear: () => tagList.clear(),
                canClear: () => tagList.canClear
            };
        })
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-tag-list',
        '[class.kbq-disabled]': 'disabled()',
        '[class.kbq-invalid]': 'errorState()',
        '[class.kbq-tag-list_selectable]': 'selectable()',
        '[class.kbq-tag-list_editable]': 'editable()',
        '[class.kbq-tag-list_removable]': 'removable()',
        '[class.kbq-tag-list_draggable]': 'draggable',
        '[attr.tabindex]': 'tabIndex',
        '[id]': 'uid',
        '(focus)': 'focus()',
        '(blur)': 'blur()',
        '(keydown)': 'keydown($event)'
    },
    hostDirectives: [CdkDropList],
    exportAs: 'kbqTagList'
})
export class KbqTagList
    implements
        AfterContentChecked,
        OnChanges,
        KbqFormFieldControl<any>,
        ControlValueAccessor,
        AfterContentInit,
        DoCheck,
        OnDestroy,
        CanUpdateErrorState,
        AfterViewInit
{
    protected elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private changeDetectorRef = inject(ChangeDetectorRef);
    defaultErrorStateMatcher = inject(ErrorStateMatcher);
    private dir = inject(Directionality, { optional: true });
    parentForm = inject(NgForm, { optional: true });
    parentFormGroup = inject(FormGroupDirective, { optional: true });
    ngControl = inject(NgControl, { optional: true, self: true })!;
    private readonly dropList = inject(CdkDropList, { host: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly document = inject(DOCUMENT);

    /** @docs-private */
    readonly valueInput = input<any>(undefined, { alias: 'value' });

    private readonly errorStateTracker = new KbqErrorStateTracker(
        this.defaultErrorStateMatcher,
        this.ngControl,
        this.parentFormGroup,
        this.parentForm
    );

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    readonly controlType: string = 'tag-list';

    /**
     * Implemented as part of KbqFormFieldControl. Set with `[value]`, by the form control and by the rendered
     * tags.
     *
     * @docs-private
     */
    readonly value = linkedSignal(() => this.valueInput());

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    readonly required = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly placeholderInput = input<string | undefined>(undefined, { alias: 'placeholder' });

    /** @docs-private */
    readonly disabledInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    readonly id = computed(() => this.registeredInput()?.id() ?? this.uid);

    /**
     * Implemented as part of KbqFormFieldControl. Taken from the `kbqTagInput` when there is one.
     *
     * @docs-private
     */
    readonly placeholder = computed(() => {
        const tagInput = this.registeredInput();

        return tagInput ? tagInput.placeholder() : this.placeholderInput();
    });

    /** Whether any tags or the kbqTagInput inside of this tag-list has focus. */
    // Derived from the current tags: one removed while focused fires no blur. Read from the query, as syncing
    // `tags` emits `changes`, whose subscribers must not run inside a computed.
    readonly focused = computed(
        () => !!this.registeredInput()?.focused() || this.tagsQuery().some((tag) => tag.hasFocus)
    );

    /**
     * Implemented as part of KbqFormFieldControl. Forwarded from the registered `kbqTagInput`, which
     * is the element the browser actually autofills — the tag list itself is not an input.
     *
     * @docs-private
     */
    readonly autofilled = computed(() => this.registeredInput()?.autofilled?.() ?? false);

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    readonly empty = computed(() => {
        const tagInput = this.registeredInput();

        return (!tagInput || tagInput.empty()) && this.tagsQuery().length === 0;
    });

    /**
     * Implemented as part of KbqFormFieldControl. Also set by the bound form control.
     *
     * @docs-private
     */
    readonly disabled = linkedSignal(() => this.disabledInput());

    /** @docs-private */
    readonly uid: string = inject(_IdGenerator).getId('kbq-tag-list-');

    /**
     * Whether or not this tag list is selectable. When a tag list is not selectable,
     * the selected states for all the tags inside the tag list are always ignored.
     */
    readonly selectable = input(true, { transform: booleanAttribute });

    /** Separator between copied tag labels in a tag field. Defaults to a newline. */
    readonly copySeparator = input('\n');

    /**
     * Formats selected tags or the focused tag in a list with `kbqTagInputFor`.
     * Defaults to joining labels with `copySeparator`.
     */
    readonly copyFormatter: InputSignal<KbqTagCopyFormatter | undefined> = input<KbqTagCopyFormatter>();

    /** Whether the tags in the list are editable. */
    readonly editable = input(false, { transform: booleanAttribute });

    /**
     * Decides which tags the projected `KbqCleaner` removes: return `true` to clear the tag, `false` to
     * keep it. Disabled tags are kept by default. Bind a stable reference — a new function on every change
     * detection re-runs the predicate over every tag.
     *
     * A tag the list does not allow to be removed is never offered, whatever the predicate answers.
     */
    readonly clearPredicate = input<(tag: KbqTag) => boolean, (tag: KbqTag) => boolean>((tag) => !tag.disabled, {
        transform: (fn) => {
            if (typeof fn !== 'function') {
                throw Error('`clearPredicate` must be a function.');
            }

            return fn;
        }
    });

    /** Whether the tags in the list are removable. */
    // Nothing is pushed onto the tags: each folds this into its own `removable` computed, and a push would
    // overwrite a tag's own `[removable]="false"`, which Angular never re-writes.
    readonly removable = input(true, { transform: booleanAttribute });

    /** An object used to control when error messages are shown. */
    readonly errorStateMatcher = input<ErrorStateMatcher>();

    /** @docs-private */
    readonly draggableInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'draggable',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly tabIndexInput = input<number | undefined>(undefined, { alias: 'tabIndex' });

    /**
     * Emits when the user drops tag inside tag list container.
     */
    readonly dropped = output<KbqTagListDroppedEvent>();

    /**
     * Event that emits whenever the raw value of the tag-list changes. This is here primarily
     * to facilitate the two-way binding for the `value` input.
     *
     * @docs-private
     */
    readonly valueChange = output<any>();

    /** Event emitted when the selected tag list value has been changed by the user. */
    readonly change = output<KbqTagListChange>();

    /** @docs-private */
    readonly cleaner = contentChild(KbqCleaner, { descendants: false });
    private readonly tagsQuery = contentChildren<KbqTag>(
        forwardRef(() => KbqTag),
        { descendants: true }
    );

    private readonly _draggable = signal(false);

    // One signal per host value. The host bindings of every tag list in a view run in that view's reactive consumer,
    // where a signal read again by another binding costs a scan of everything the view has read.
    private readonly draggableState = computed(() => this._draggable() && !this.disabled());
    private readonly _tabIndex = signal(0);

    /**
     * The same control as `tagInput`, kept in a signal so `autofilled` can track it reactively —
     * `registerInput()` runs after the first read.
     */
    private readonly registeredInput = signal<KbqTagTextControl | undefined>(undefined);
    private readonly resolvedTabIndex = computed(() =>
        this.disabled() || this.registeredInput() ? null : this._tabIndex()
    );
    private readonly tagsList = kbqQueryListFrom(this.tagsQuery);

    /** The tag input to add more tags */
    private tagInput?: KbqTagTextControl;

    /** True when the next `tags.changes` emission is triggered by a UI action, not programmatic update. */
    private pendingUIChange = false;

    /** Shared range selection state used by pointer and keyboard interactions. */
    private rangeSelection: { anchor: KbqTag; activeEnd: KbqTag } | null = null;

    /**
     * When a tag is destroyed, we store the index of the destroyed tag until the tags
     * query list notifies about the update. This is necessary because we cannot determine an
     * appropriate tag that should receive focus until the array of tags updated completely.
     */
    private lastDestroyedTagIndex: number | null = null;

    /**
     * Tags the list has asked the consumer to drop. They stay rendered, and stay in `tags`, until the
     * consumer's own view is re-checked, so until then they cannot be given focus.
     */
    private readonly pendingRemoval = new Set<KbqTag>();

    /** Triggers unsubscription from all per-tags streams when tags are reset. */
    private readonly tagsSubscriptions$ = new Subject<void>();

    /**
     * User defined tab index.
     * When it is not null, use user defined tab index. Otherwise use tabIndex
     *
     * @docs-private
     */
    userTabIndex: number | null = null;

    /** @docs-private */
    keyManager: FocusKeyManager<KbqTag>;

    /**
     * Whether the component is in an error state.
     *
     * @docs-private
     */
    readonly errorState = this.errorStateTracker.errorState;

    /**
     * Combined stream of all of the child tags' focus change events.
     *
     * @docs-private
     */
    get tagFocusChanges(): Observable<KbqTagFocusEvent> {
        return merge(...this.tags.map((tag) => tag.onFocus));
    }

    /**
     * Combined stream of all of the child tags' blur change events.
     *
     * @docs-private
     */
    get tagBlurChanges(): Observable<KbqTagEvent> {
        return merge(...this.tags.map((tag) => tag.onBlur));
    }

    /**
     * Combined stream of all of the child tags' destroyed events.
     *
     * @docs-private
     */
    get tagRemoveChanges(): Observable<KbqTagEvent> {
        return merge(...this.tags.map((tag) => outputToObservable(tag.destroyed)));
    }

    /**
     * Combined stream of all of the child tags' removal request events.
     *
     * @docs-private
     */
    protected get tagBeforeRemoveChanges(): Observable<KbqTagEvent> {
        return merge(...this.tags.map((tag) => outputToObservable(tag.removed)));
    }

    /**
     * Combined stream of all of the child tags' edit change events.
     *
     * @docs-private
     */
    get tagEditChanges(): Observable<KbqTagEditChange> {
        return merge(...this.tags.map((tag) => outputToObservable(tag.editChange)));
    }

    /**
     * The array of selected tags inside tag list.
     *
     * @docs-private
     */
    get selected(): KbqTag[] {
        return this.tags.filter((tag) => tag.selected());
    }

    /** @docs-private */
    get canShowCleaner(): boolean {
        return !!this.cleaner()?.canShow;
    }

    /**
     * Whether the cleaner still has a tag to remove, and so is worth showing at all.
     *
     * @docs-private
     */
    get canClear(): boolean {
        const predicate = this.clearPredicate();

        // Read on every check, so it stops at the first accepted tag rather than building the whole list.
        return !!this.tags?.some((tag) => this.isClearTarget(tag, predicate));
    }

    /** Tags the cleaner removes, in render order. */
    private get clearTargets(): KbqTag[] {
        const predicate = this.clearPredicate();

        return this.tags?.filter((tag) => this.isClearTarget(tag, predicate)) ?? [];
    }

    /** Whether the tags in the list can be reordered by dragging. */
    get draggable(): boolean {
        return this.draggableState();
    }

    set draggable(value: boolean) {
        this._draggable.set(value);
        this.syncDropListDisabledState();
    }

    /**
     * Tab index of the tag list. This property is ignored when the tag list contains a tag input or is disabled.
     *
     * @docs-private
     */
    get tabIndex(): number | null {
        return this.resolvedTabIndex();
    }

    set tabIndex(value: number) {
        this.userTabIndex = value;
        this._tabIndex.set(value);
    }

    /**
     * The tag components contained within this tag list.
     *
     * @docs-private
     */
    get tags(): QueryList<KbqTag> {
        return this.tagsList();
    }

    constructor() {
        if (this.ngControl) {
            this.ngControl.valueAccessor = this;
        }

        // The horizontal orientation follows the direction, which is read once the content is initialized.
        this.keyManager = new FocusKeyManager<KbqTag>(this.tags)
            .withVerticalOrientation()
            .skipPredicate(({ disabled }) => disabled);

        this.setupDropListInitialProperties();

        // A disabled list cannot be reordered.
        effect(() => {
            this.disabled();

            untracked(() => this.syncDropListDisabledState());
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        if (changes['draggableInput']) {
            const draggable = this.draggableInput();

            if (draggable !== undefined) this.draggable = draggable;
        }

        if (changes['tabIndexInput']) {
            const tabIndex = this.tabIndexInput();

            if (tabIndex !== undefined) this.tabIndex = tabIndex;
        }
    }

    ngDoCheck() {
        if (this.ngControl) {
            // We need to re-evaluate this on every change detection cycle, because there are some
            // error triggers that we can't subscribe to (e.g. parent form submissions). This means
            // that whatever logic is in here has to be super lean or we risk destroying the performance.
            this.updateErrorState();
        }
    }

    ngAfterContentInit() {
        this.keyManager.withHorizontalOrientation(this.dir ? this.dir.value : 'ltr');

        if (this.dir) {
            this.dir.change
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe((dir) => this.keyManager.withHorizontalOrientation(dir));
        }

        kbqLeaveTabOrderOnTabOut(
            this.keyManager.tabOut,
            this.elementRef.nativeElement,
            () => this.tabIndex,
            this.destroyRef
        );

        // When the list changes, re-subscribe
        this.tags.changes
            .pipe(startWith(null), takeUntilDestroyed(this.destroyRef))
            .subscribe((currentTags: QueryList<KbqTag> | null) => {
                this.resetTags();
                this.pendingRemoval.clear();

                if (this.rangeSelection) {
                    const tags = this.tags.toArray();

                    if (!tags.includes(this.rangeSelection.anchor) || !tags.includes(this.rangeSelection.activeEnd)) {
                        this.rangeSelection = null;
                    }
                }

                // Check to see if we need to update our tab index
                this.updateTabIndex();

                // Check to see if we have a destroyed tag and need to refocus
                this.updateFocusForDestroyedTags();

                // Defer setting the value in order to avoid the "Expression
                // has changed after it was checked" errors from Angular.
                void Promise.resolve().then(() => {
                    if (currentTags && this.pendingUIChange) {
                        this.pendingUIChange = false;

                        // The latch can survive a UI action the consumer rejected (nothing was
                        // added, so `tags.changes` never fired to clear it). Propagating then
                        // would mark the control dirty for an edit the user never made, so
                        // require the rendered tags to actually differ from the current value.
                        if (this.hasTagsValueChanged()) {
                            this.propagateTagsChanges();
                        }
                    }
                });
            });
    }

    ngAfterContentChecked(): void {
        // Syncs the list here so `changes` emits after the projected items are bound and before the host bindings.
        this.tagsList();
    }

    ngAfterViewInit(): void {
        this.setupFocusMonitor();
    }

    ngOnDestroy() {
        this.focusMonitor.stopMonitoring(this.elementRef);
        this.tagsSubscriptions$.next();
    }

    /**
     * Marks the list for a change-detection check.
     *
     * Kept for back-compatibility. The cleaner's visibility is derived from signals of the list and its
     * tags, so the list re-renders on its own and nothing in the library calls this any more.
     * Kept at the DS-2196 review, like `KbqButtonToggle.markForCheck()`, which the migration guide promises stays.
     *
     * @docs-private
     */
    markForCheck(): void {
        this.changeDetectorRef.markForCheck();
    }

    /** Whether the cleaner removes this tag: the list must allow removal and the predicate must accept it. */
    private isClearTarget(tag: KbqTag, predicate: (tag: KbqTag) => boolean): boolean {
        return tag.removable() && runClearPredicate(predicate, tag);
    }

    /** @docs-private */
    updateErrorState() {
        this.errorStateTracker.errorStateMatcher = this.errorStateMatcher();
        this.errorStateTracker.updateErrorState();
    }

    /** @docs-private */
    onTouched = () => {};

    /** @docs-private */
    onChange: (value: any) => void = () => {};

    /** Notifies that the next `tags.changes` emission is UI-initiated. */
    notifyPendingTagChange(): void {
        this.pendingUIChange = true;
    }

    /**
     * Associates an HTML input element with this tag list.
     *
     * @docs-private
     */
    registerInput(inputElement: KbqTagTextControl): () => void {
        this.tagInput = inputElement;
        this.registeredInput.set(inputElement);

        return () => {
            if (this.tagInput !== inputElement) return;

            this.tagInput = undefined;
            this.registeredInput.set(undefined);
        };
    }

    /**
     * Implemented as part of ControlValueAccessor.
     */
    writeValue(value: any): void {
        this.value.set(value);
    }

    /**
     * Implemented as part of ControlValueAccessor.
     */
    registerOnChange(fn: (value: any) => void): void {
        this.onChange = fn;
    }

    /**
     * Implemented as part of ControlValueAccessor.
     */
    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    /**
     * Implemented as part of ControlValueAccessor.
     */
    setDisabledState(isDisabled: boolean): void {
        this.disabled.set(isDisabled);
    }

    /**
     * Implemented as part of KbqFormFieldControl.
     *
     * @docs-private
     */
    onContainerClick(): void {
        this.focus();
    }

    /**
     * Focuses the tag list. If there is a tag input, focuses that instead.
     */
    focus(): void {
        // Untracked, like the other imperative methods: called from a consumer's `effect()`, the state read on the
        // way — `disabled`, the tags and their state — would make the effect run again whenever it changes.
        untracked(() => this.focusFirstTag());
    }

    private focusFirstTag(): void {
        if (this.disabled()) return;

        if (this.tagInput) {
            this.focusInput();

            return;
        }

        // `tags` still lists the tags a pending removal has not rendered away yet, so handing focus to one
        // of those gives it to a view about to be destroyed and it ends up on the body.
        const index = this.tags?.toArray().findIndex((tag) => !this.pendingRemoval.has(tag) && !tag.disabled) ?? -1;

        if (index > -1) {
            this.keyManager.setActiveItem(index);

            return;
        }

        // Nothing is left to take it, so keep focus on the list rather than lose it to the body.
        this.elementRef.nativeElement.focus();
    }

    /**
     * Focuses the tag input inside the tag list.
     *
     * @docs-private
     */
    focusInput() {
        if (this.tagInput) {
            this.tagInput.focus();
        }
    }

    /**
     * Establishes a range origin or extends the current range to the specified tag.
     *
     * @docs-private
     */
    handleSelectionInteraction(tag: KbqTag, extendRange: boolean): void {
        const tags = this.tags.toArray();
        const tagIndex = tags.indexOf(tag);

        if (this.disabled() || !tag.selectable() || tag.disabled || !this.isValidIndex(tagIndex)) return;

        if (extendRange) {
            this.extendSelectionTo(tag);

            return;
        }

        this.setRangeOrigin(tag);
    }

    /** @docs-private */
    copyTags(event: ClipboardEvent, focusedTag?: KbqTag): void {
        if (!this.tagInput || this.disabled() || event.defaultPrevented || !event.clipboardData) return;

        const tags = this.selected.filter((tag) => tag.selectable() && !tag.disabled);

        if (!tags.length && focusedTag && !focusedTag.disabled) tags.push(focusedTag);
        if (!tags.length) return;

        const formatter = this.copyFormatter();
        const separator = this.copySeparator();
        const labels = tags.map((tag) => {
            const element = tag.textElement.nativeElement;

            return (element.innerText ?? element.textContent).trim();
        });
        const text = formatter
            ? formatter(
                  tags.map((tag, index) => ({ label: labels[index]!, value: tag.value })),
                  separator
              )
            : labels.some(Boolean) && labels.join(separator);

        if (!text) return;

        event.clipboardData.setData('text/plain', text);
        event.preventDefault();
    }

    /**
     * Pass events to the keyboard manager. Available here for tests.
     *
     * @docs-private
     */
    keydown(event: KeyboardEvent): void {
        const target = event.target as HTMLElement | null;

        if (this.disabled() || isNull(target)) return;

        const shouldSelectAll = this.selectable() && isSelectAll(event);
        const shouldUpdateKeyboardRange =
            this.selectable() &&
            this.isTagElement(target) &&
            event.shiftKey &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey &&
            [LEFT_ARROW, RIGHT_ARROW].includes(event.keyCode);

        if (this.isInputEmpty(target)) {
            if (
                event.keyCode === BACKSPACE ||
                event.keyCode === LEFT_ARROW ||
                (event.keyCode === TAB && event.shiftKey)
            ) {
                this.keyManager.setLastItemActive();
                event.preventDefault();

                return;
            }

            if (shouldSelectAll) {
                this.selectAll();
                this.keyManager.setLastItemActive();
                event.preventDefault();

                return;
            }
        } else if (this.isTagElement(target)) {
            if (event.keyCode === HOME) {
                this.keyManager.setFirstItemActive();
                this.setRangeOrigin(this.keyManager.activeItem);
                event.preventDefault();
            } else if (event.keyCode === END) {
                this.keyManager.setLastItemActive();
                this.setRangeOrigin(this.keyManager.activeItem);
                event.preventDefault();
            } else if (shouldSelectAll) {
                this.selectAll();
                this.keyManager.setLastItemActive();
                event.preventDefault();
            } else {
                const previousActiveIndex = this.keyManager.activeItemIndex;

                this.keyManager.onKeydown(event);

                if (previousActiveIndex !== this.keyManager.activeItemIndex) {
                    if (shouldUpdateKeyboardRange) {
                        if (!this.rangeSelection) this.setRangeOrigin(this.tags.get(previousActiveIndex));

                        this.extendSelectionTo(this.keyManager.activeItem);
                    } else {
                        this.setRangeOrigin(this.keyManager.activeItem);
                    }
                }
            }
        }
    }

    /** When blurred, mark the field as touched when focus moved outside the tag list. */
    blur() {
        untracked(() => {
            if (!this.hasFocusedTag()) {
                this.keyManager.setActiveItem(-1);
            }

            if (!this.disabled()) {
                if (this.tagInput) {
                    // If there's a tag input, we should check whether the focus moved to tag input.
                    // If the focus is not moved to tag input, mark the field as touched. If the focus moved
                    // to tag input, do nothing.
                    // Timeout is needed to wait for the focus() event trigger on tag input.
                    setTimeout(() => {
                        if (!this.focused()) {
                            this.markAsTouched();
                        }
                    });
                } else {
                    // If there's no tag input, then mark the field as touched.
                    this.markAsTouched();
                }
            }
        });
    }

    /** Mark the field as touched */
    markAsTouched() {
        this.onTouched();
        this.changeDetectorRef.markForCheck();
    }

    /**
     * Check the tab index as you should not be allowed to focus an empty list.
     *
     * @docs-private
     */
    protected updateTabIndex(): void {
        // If we have 0 tags, we should not allow keyboard focus
        this._tabIndex.set(this.userTabIndex || (this.tags.length === 0 ? -1 : 0));
    }

    /**
     * If the amount of tags changed, we need to update the
     * key manager state and focus the next closest tag.
     *
     * @docs-private
     */
    protected updateFocusForDestroyedTags() {
        if (this.lastDestroyedTagIndex != null) {
            if (this.tags.length) {
                const newTagIndex = Math.min(this.lastDestroyedTagIndex, this.tags.length - 1);

                this.keyManager.setActiveItem(newTagIndex);
            } else {
                this.focusInput();
            }
        }

        this.lastDestroyedTagIndex = null;
    }

    /**
     * Utility to ensure all indexes are valid.
     *
     * @param index The index to be checked.
     * @returns True if the index is valid for our list of tags.
     */
    private isValidIndex(index: number): boolean {
        return index >= 0 && index < this.tags.length;
    }

    private isInputElement(element: HTMLElement): element is HTMLInputElement {
        return element.nodeName.toLowerCase() === 'input';
    }

    private isInputEmpty(element: HTMLElement): boolean {
        if (!this.isInputElement(element)) return false;

        return !element.value;
    }

    private isTagElement(element: HTMLElement): boolean {
        return element.classList.contains('kbq-tag');
    }

    private selectAll(): void {
        this.tags.forEach((tag) => tag.selectViaInteraction());

        this.setRangeOrigin(
            this.keyManager.activeItem ??
                this.tags
                    .toArray()
                    .reverse()
                    .find((tag) => tag.selectable() && !tag.disabled)
        );
    }

    /**
     * Unselects all tags in the list.
     *
     * @docs-private
     */
    unselectAll(): void {
        untracked(() => this.tags.forEach((tag) => tag.setSelectedState(false)));
        this.rangeSelection = null;
    }

    /**
     * Removes all selected tags from the list.
     *
     * @docs-private
     */
    removeSelected(): void {
        untracked(() => this.selected.filter((tag) => tag.canRemove).forEach((tag) => tag.remove()));
    }

    /**
     * Removes the tags `clearPredicate` accepts, which by default leaves the disabled ones in place.
     *
     * The tags belong to the consumer, so each one is asked to go through its `removed` output, the same
     * output the remove control reports to. Unlike that control it will ask for a disabled tag too, when
     * the predicate accepts one.
     *
     * @docs-private
     */
    clear(): void {
        const targets = untracked(() => this.clearTargets);

        targets.forEach((tag) => this.pendingRemoval.add(tag));

        // `KbqCleaner` restores focus to the control right after this, and the autocomplete must not read
        // that as the user asking for the option list.
        this.tagInput?.suppressAutocompleteOnNextFocus?.();

        // Last to first: every handler runs before anything re-renders, so removing by position would see
        // the indices ahead of it shift if we went the other way.
        targets.reverse().forEach((tag) => tag.remove());
    }

    /** Whether the rendered tags no longer match the value this control last reported. */
    private hasTagsValueChanged(): boolean {
        const currentValue = this.tags.map(({ value }) => value);

        const value = this.value();

        if (!Array.isArray(value)) {
            return currentValue.length > 0;
        }

        return value.length !== currentValue.length || currentValue.some((item, index) => item !== value[index]);
    }

    private propagateTagsChanges(): void {
        const valueToEmit: any = this.tags.map((tag) => tag.value);

        this.value.set(valueToEmit);
        this.change.emit(new KbqTagListChange(this, valueToEmit));
        this.valueChange.emit(valueToEmit);
        this.onChange(valueToEmit);
        this.changeDetectorRef.markForCheck();
    }

    private resetTags(): void {
        this.tagsSubscriptions$.next();
        this.listenToTagsFocus();
        this.listenToTagsRemoved();
        this.listenToTagsEdit();
    }

    /** Listens to user-generated selection events on each tag. */
    private listenToTagsFocus(): void {
        this.tagFocusChanges.pipe(takeUntil(this.tagsSubscriptions$)).subscribe(({ tag, origin }) => {
            const tagIndex = this.tags.toArray().indexOf(tag);

            if (this.isValidIndex(tagIndex)) {
                this.keyManager.setFocusOrigin(origin);
                this.keyManager.updateActiveItem(tagIndex);
            }
        });

        this.tagBlurChanges.pipe(takeUntil(this.tagsSubscriptions$)).subscribe(() => this.blur());
    }

    private listenToTagsRemoved(): void {
        this.tagRemoveChanges.pipe(takeUntil(this.tagsSubscriptions$)).subscribe(({ tag }) => {
            // In case the tag that will be removed is currently focused, we temporarily store
            // the index in order to be able to determine an appropriate sibling tag that will
            // receive focus. Taken from the key manager: `tags` no longer holds a destroyed tag.
            if (tag.hasFocus && this.keyManager.activeItem === tag) {
                this.lastDestroyedTagIndex = this.keyManager.activeItemIndex;
            }
        });

        // Set the pending flag so the subsequent `tags.changes` is treated as UI action.
        this.tagBeforeRemoveChanges
            .pipe(takeUntil(this.tagsSubscriptions$))
            .subscribe(() => (this.pendingUIChange = true));
    }

    private listenToTagsEdit(): void {
        this.tagEditChanges
            .pipe(
                filter(({ type }) => type === 'submit'),
                takeUntil(this.tagsSubscriptions$)
            )
            .subscribe(() => this.propagateTagsChanges());
    }

    /** Checks whether any of the tags is focused. */
    private hasFocusedTag() {
        return this.tags.some((tag) => tag.hasFocus);
    }

    private setupDropListInitialProperties(): void {
        this.syncDropListDisabledState();
        this.dropList.elementContainerSelector = '.kbq-tags-list__list-container';
        this.dropList.orientation = 'mixed';
        this.dropList.dropped
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(({ currentIndex, previousIndex, event, item }) => {
                this.pendingUIChange = true;

                const { tag }: KbqTagDragData = item.data;

                this.dropped.emit({ currentIndex, previousIndex, event, tag });
            });
    }

    private syncDropListDisabledState(): void {
        this.dropList.disabled = !this.draggable;
    }

    private setupFocusMonitor(): void {
        const list = this.elementRef.nativeElement;

        fromEvent<ClipboardEvent>(list, 'copy')
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => this.copyFocusedTag(event));

        this.focusMonitor
            .monitor(this.elementRef, true)
            .pipe(
                startWith(list.contains(this.getActiveElement()) || undefined),
                switchMap((origin) => {
                    if (!origin) {
                        if (origin === null) this.unselectAll();

                        return EMPTY;
                    }

                    // Firefox can target an ancestor outside the list.
                    return fromEvent<ClipboardEvent>(this.document, 'copy').pipe(
                        filter((event) => !event.composedPath().includes(list))
                    );
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe((event) => this.copyFocusedTag(event));
    }

    private getActiveElement(): Element | null {
        let active = this.document.activeElement;

        while (active?.shadowRoot?.activeElement) {
            active = active.shadowRoot.activeElement;
        }

        return active;
    }

    private copyFocusedTag(event: ClipboardEvent): void {
        const active = this.getActiveElement();

        if (!active || active.classList.contains('kbq-tag_editing')) return;

        const focusedTag = this.tags.find((tag) => tag.nativeElement === active);

        if (focusedTag && !this.document.getSelection()?.toString()) this.copyTags(event, focusedTag);
    }

    private extendSelectionTo(activeEnd: KbqTag | null): void {
        const tags = this.tags.toArray();
        const activeEndIndex = activeEnd ? tags.indexOf(activeEnd) : -1;

        if (!activeEnd || !this.isValidIndex(activeEndIndex)) return;

        if (!this.rangeSelection) {
            activeEnd.setSelectedState(true, { isUserInput: true, emitEvent: true });
            this.setRangeOrigin(activeEnd);

            return;
        }

        const anchorIndex = tags.indexOf(this.rangeSelection.anchor);
        const previousActiveEndIndex = tags.indexOf(this.rangeSelection.activeEnd);

        if (!this.isValidIndex(anchorIndex) || !this.isValidIndex(previousActiveEndIndex)) {
            this.rangeSelection = null;
            this.extendSelectionTo(activeEnd);

            return;
        }

        const previousFromIndex = Math.min(anchorIndex, previousActiveEndIndex);
        const previousToIndex = Math.max(anchorIndex, previousActiveEndIndex);
        const fromIndex = Math.min(anchorIndex, activeEndIndex);
        const toIndex = Math.max(anchorIndex, activeEndIndex);

        tags.forEach((tag, index) => {
            if (tag.disabled || !tag.selectable()) return;

            const belongsToRange = index >= fromIndex && index <= toIndex;
            const belongedToPreviousRange = index >= previousFromIndex && index <= previousToIndex;

            if (belongsToRange || belongedToPreviousRange) {
                tag.setSelectedState(belongsToRange, { isUserInput: true, emitEvent: true });
            }
        });

        this.rangeSelection = { ...this.rangeSelection, activeEnd };
    }

    private setRangeOrigin(anchor: KbqTag | null | undefined): void {
        this.rangeSelection = anchor ? { anchor, activeEnd: anchor } : null;
    }
}
