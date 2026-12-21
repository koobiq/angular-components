import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import { CdkDrag } from '@angular/cdk/drag-drop';
import { BACKSPACE, DELETE, ENTER, ESCAPE, F2, SPACE } from '@angular/cdk/keycodes';
import {
    afterNextRender,
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    computed,
    contentChild,
    contentChildren as contentChildren_1,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    forwardRef,
    inject,
    Injector,
    input,
    numberAttribute,
    type OnChanges,
    type OnDestroy,
    output,
    signal,
    type SimpleChanges,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import {
    hasModifierKey,
    type IFocusableOption,
    isNull,
    KBQ_TITLE_TEXT_REF,
    kbqAnimationsDisabled,
    kbqBindDragInteraction,
    KbqColorDirective,
    KbqComponentColors,
    KbqFieldSizingContent,
    kbqInjectA11yLocaleConfiguration,
    KbqLocaleOverridesDirective,
    type KbqTitleTextRef
} from '@koobiq/components/core';
import { KbqIcon } from '@koobiq/components/icon';
import { KBQ_TAG_LIST } from './tags.types';

/**
 * Event object emitted by KbqTag.
 */
export type KbqTagEvent = {
    tag: KbqTag;
};

/**
 * Event object emitted by KbqTag when the tag is edited.
 */
export class KbqTagEditChange {
    constructor(
        public readonly tag: KbqTag,
        public readonly type: 'start' | 'submit' | 'cancel',
        public readonly reason: string
    ) {}
}

/** Event object emitted by KbqTag when selected or deselected. */
export class KbqTagSelectionChange {
    constructor(
        public source: KbqTag,
        public selected: boolean,
        public isUserInput = false
    ) {}
}

/**
 * Event object emitted when the KbqTag is focused.
 */
export type KbqTagFocusEvent = KbqTagEvent & {
    origin: FocusOrigin;
};

const TAG_ATTRIBUTE_NAMES = ['kbq-basic-tag'];

const getTagEditInputMissingError = (): Error => {
    return Error('Editable kbq-tag must contain a KbqTagEditInput.');
};

/**
 * Object passed to the drag data event when a tag is being dragged.
 *
 * @docs-private
 */
export type KbqTagDragData = KbqTagEvent;

/**
 * Dummy directive to add CSS class to tag avatar.
 *
 * @docs-private
 */
@Directive({
    selector: 'kbq-tag-avatar, [kbqTagAvatar]',
    host: { class: 'kbq-tag-avatar' }
})
export class KbqTagAvatar {}

/**
 * Dummy directive to add CSS class to tag trailing icon.
 *
 * @docs-private
 */
@Directive({
    selector: 'kbq-tag-trailing-icon, [kbqTagTrailingIcon]',
    host: { class: 'kbq-tag-trailing-icon' }
})
export class KbqTagTrailingIcon {}

/** Marks content to be projected into the prefix (leading) slot of a tag. */
@Directive({
    selector: '[kbqTagPrefix]',
    host: {
        class: 'kbq-tag-prefix'
    }
})
export class KbqTagPrefix {}

/** Marks content to be projected into the suffix (trailing) slot of a tag. */
@Directive({
    selector: '[kbqTagSuffix]',
    host: {
        class: 'kbq-tag-suffix'
    }
})
export class KbqTagSuffix {}

/**
 * Directive to add submit behavior for the editable tag.
 */
@Directive({
    selector: '[kbqTagEditSubmit]',
    host: {
        class: 'kbq-tag-edit-submit',
        '[attr.tabindex]': '-1',

        '(click)': 'tag.submitEditing("click")'
    },
    hostDirectives: [KbqTagSuffix],
    exportAs: 'kbqTagEditSubmit'
})
export class KbqTagEditSubmit {
    /** @docs-private */
    protected readonly tag = inject(KbqTag);
}

/**
 * Directive to add input behavior for the editable tag.
 */
@Directive({
    selector: '[kbqTagEditInput]',
    host: {
        class: 'kbq-tag-edit-input',

        '(keydown)': 'handleKeydown($event)',
        '(click)': 'handleClick($event)'
    },
    hostDirectives: [KbqFieldSizingContent],
    exportAs: 'kbqTagEditInput'
})
export class KbqTagEditInput {
    private readonly tag = inject(KbqTag);

    /** @docs-private */
    protected handleClick(event: MouseEvent): void {
        event.stopPropagation();
    }

    /** @docs-private */
    protected handleKeydown(event: KeyboardEvent): void {
        switch (event.keyCode) {
            case ESCAPE: {
                event.stopPropagation();
                this.tag.cancelEditing('escape');
                break;
            }
            case ENTER: {
                event.stopPropagation();
                this.tag.submitEditing('enter');
                break;
            }

            // We should prevent KbqTag from receiving these keydown events
            case BACKSPACE:
            case SPACE:
            case DELETE: {
                event.stopPropagation();
                break;
            }

            default:
        }
    }
}

@Component({
    selector: 'kbq-tag, [kbq-tag], kbq-basic-tag, [kbq-basic-tag]',
    template: `
        <div class="kbq-tag__wrapper">
            <ng-content select="[kbqTagPrefix]" />
            <span #kbqTitleText class="kbq-tag__text">
                @if (editing()) {
                    <ng-content select="[kbqTagEditInput]" />
                } @else {
                    <ng-content />
                }
            </span>
            @if (editing()) {
                <ng-content select="[kbqTagEditSubmit]" />
            } @else {
                @if (canRemove) {
                    <ng-content select="[kbqTagRemove]" />
                }
            }
            <ng-content select="[kbqTagSuffix]" />
        </div>
    `,
    styleUrl: './tag.scss',
    providers: [{ provide: KBQ_TITLE_TEXT_REF, useExisting: KbqTag }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-tag',
        // No signal is read by two of these bindings, and none of the tag list's: the host bindings of every tag in a
        // view run in that view's reactive consumer, where a signal read again after others costs a scan of all it has
        // read so far, O(N²) per check across N tags. Each value that folds in `disabled` has a signal of its own.
        '[attr.tabindex]': 'tabindex',
        '[attr.disabled]': 'disabledAttribute()',
        '[class.kbq-selected]': 'selected()',
        '[class.kbq-tag-with-avatar]': 'avatar()',
        '[class.kbq-tag-with-icon]': 'contentChildren()',
        '[class.kbq-tag-with-trailing-icon]': 'trailingIcon() || removeIcon()',
        '[class.kbq-disabled]': 'disabled',
        '[class.kbq-tag_editable]': 'editable()',
        '[class.kbq-tag_editing]': 'editing()',
        '[class.kbq-tag_removable]': 'removable()',
        '[class.kbq-tag_selectable]': 'selectable()',
        '[class.kbq-tag_draggable]': 'draggable',
        '[class.kbq-animations-disabled]': 'animationsDisabled',
        '(dblclick)': 'handleDblClick($event)',
        '(click)': 'handleClick($event)',
        '(keydown)': 'handleKeydown($event)'
    },
    hostDirectives: [
        CdkDrag,
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqTag'
})
export class KbqTag
    extends KbqColorDirective
    implements IFocusableOption, OnChanges, OnDestroy, KbqTitleTextRef, AfterViewInit
{
    changeDetectorRef = inject(ChangeDetectorRef);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly tagList = inject(KBQ_TAG_LIST, { optional: true });
    private readonly drag: CdkDrag<KbqTagDragData> = inject(CdkDrag, { host: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);

    /** @docs-private */
    override readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    /**
     * Backing input of `editable`. Bind through the `editable` attribute; read `editable`, which falls
     * back to the tag list's `editable` while this is unbound.
     * `undefined` only as the default: the transform never runs on it, so a bound value is always a boolean.
     *
     * @docs-private
     */
    readonly editableInput = input<boolean | undefined, unknown>(undefined, {
        alias: 'editable',
        transform: booleanAttribute
    });

    /** Whether the tag edits can't be submitted. */
    readonly preventEditSubmit = input<boolean, unknown>(false, { transform: booleanAttribute });

    /**
     * Backing input of `selected`. Bind through the `selected` attribute; read `selected`, which also
     * reflects `select()`, `deselect()` and user interaction.
     * A change of the binding is applied in `ngOnChanges` through `setSelectedState()`, so it emits
     * `selectionChange` the way the old setter did - the tag list listens to it.
     *
     * @docs-private
     */
    readonly selectedInput = input(false, { alias: 'selected', transform: booleanAttribute });

    /**
     * Emits event when the tag is edited.
     */
    readonly editChange = output<KbqTagEditChange>();

    /** Emitted when the tag is selected or deselected. */
    readonly selectionChange = output<KbqTagSelectionChange>();

    /** Emitted when the tag is destroyed and leaving the DOM. */
    readonly destroyed = output<KbqTagEvent>();

    /**
     * Emitted when a tag is to be removed.
     * Fires on programmatic and UI removal (click or keyboard).
     */
    readonly removed = output<KbqTagEvent>();

    private readonly editInputElementRef = contentChild(KbqTagEditInput, { read: ElementRef });
    private readonly textElementQuery = viewChild<ElementRef<HTMLSpanElement>>('kbqTitleText');

    /** The tag avatar */
    readonly avatar = contentChild(KbqTagAvatar);

    /** The tag's trailing icon. */
    readonly trailingIcon = contentChild(KbqTagTrailingIcon);

    /** The tag's remove toggler. */
    readonly removeIcon = contentChild(forwardRef(() => KbqTagRemove));

    private readonly _hasFocus = signal(false);
    private readonly _selected = signal(false);

    /**
     * Emits when the tag is focused.
     *
     * @docs-private
     */
    readonly onFocus = new Subject<KbqTagFocusEvent>();

    /**
     * Emits when the tag is blurred.
     *
     * @docs-private
     */
    readonly onBlur = new Subject<KbqTagEvent>();

    /** @docs-private */
    readonly nativeElement = this.elementRef.nativeElement;

    /** Whether the tag is editable. */
    readonly editable = computed(() => this.editableInput() ?? !!this.tagList?.editable());

    /**
     * @docs-private
     */
    protected readonly editing = signal(false);
    readonly contentChildren = contentChildren_1(KbqIcon);

    /** Whether the tag is selected. */
    // Read-only rather than a `linkedSignal`: a binding change reset through a `linkedSignal` would skip
    // `setSelectedState()` and never emit the `selectionChange` the tag list listens to.
    readonly selected = this._selected.asReadonly();

    /**
     * Backing input of `selectable`. Bind through the `selectable` attribute; read `selectable`, which is
     * also true while the tag list is selectable.
     *
     * @docs-private
     */
    readonly selectableInput = input(false, { alias: 'selectable', transform: booleanAttribute });

    /**
     * Backing input of `removable`. Bind through the `removable` attribute; read `removable`, which also
     * requires the tag list to be removable.
     *
     * @docs-private
     */
    readonly removableInput = input(true, { alias: 'removable', transform: booleanAttribute });

    /** @docs-private */
    readonly valueInput = input<NonNullable<unknown> | null | undefined>(undefined, { alias: 'value' });

    /** @docs-private */
    readonly tabindexInput = input<number | null | undefined>(undefined, { alias: 'tabindex' });

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    private _value: any;
    private readonly _tabindex = signal<any>(-1);

    /** Whether the tag is selectable. */
    readonly selectable = computed(() => this.selectableInput() || !!this.tagList?.selectable());

    private readonly tabindexState = computed(() => {
        if (this.disabled) return null;
        if (this._tabindex() === -1 && this.selectable() && !this.tagList) return 0;

        return this._tabindex();
    });
    private readonly _disabled = signal(false);
    private readonly disabledState = computed(() => this._disabled() || (this.tagList?.disabled() ?? false));
    private readonly draggableState = computed(() => (this.tagList?.draggable ?? false) && !this.disabled);

    /** Determines whether the tag is removable. */
    readonly removable = computed(() => this.removableInput() && (this.tagList?.removable() ?? true));

    /**
     * Value of the `disabled` attribute.
     *
     * @docs-private
     */
    protected readonly disabledAttribute = computed(() => this.disabled || null);

    /**
     * Whether the tag moves into place without motion while the list is reordered.
     *
     * @docs-private
     */
    protected readonly animationsDisabled = kbqAnimationsDisabled();

    /**
     * Whether the tag has focus.
     *
     * @docs-private
     */
    get hasFocus(): boolean {
        return this._hasFocus();
    }

    /** @docs-private */
    set hasFocus(value: boolean) {
        this._hasFocus.set(value);
    }

    /**
     * @docs-private
     */
    get textElement(): ElementRef<HTMLSpanElement> {
        return this.textElementQuery()!;
    }

    /** The value of the tag. Defaults to the content inside `<kbq-tag>` tags. */
    // Stays an accessor: it falls back to the projected text content, which is DOM state.
    get value(): any {
        return this._value ?? this.elementRef.nativeElement.textContent?.trim();
    }

    set value(value: any) {
        this._value = value;
    }

    /**
     * Whether the user may remove this tag through the controls the tag itself offers — the remove
     * control and the `Delete` key. A disabled tag offers neither.
     *
     * This is the affordance, not the channel: `remove()` stays open so the list can still clear a
     * disabled tag when `clearPredicate` asks for it.
     */
    get canRemove(): boolean {
        return this.removable() && !this.disabled;
    }

    /** Tab order of the tag. */
    get tabindex() {
        return this.tabindexState();
    }

    set tabindex(value: any) {
        this._tabindex.set(value);
    }

    /** Whether the tag is disabled. */
    // Stays a plain boolean: the focus key manager skips items by reading `item.disabled` as a value, so a
    // signal - a function, always truthy - would skip every tag. It also folds in the tag list's form control.
    get disabled(): boolean {
        return this.disabledState();
    }

    set disabled(value: boolean) {
        this._disabled.set(value);
    }

    /**
     * Whether the tag is draggable.
     *
     * @docs-private
     */
    protected get draggable(): boolean {
        return this.draggableState();
    }

    constructor() {
        super();

        this.setDefaultColor(KbqComponentColors.ContrastFade);

        this.addHostClassName();
        this.setupDragInitialProperties();
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        if (changes['valueInput']) {
            const value = this.valueInput();

            if (value !== undefined) this.value = value;
        }

        if (changes['tabindexInput']) {
            const tabindex = this.tabindexInput();

            if (tabindex !== undefined) this.tabindex = tabindex;
        }

        if (changes['disabledInput']) {
            const disabled = this.disabledInput();

            if (disabled !== undefined) this.disabled = disabled;
        }

        // Only a change of this binding: `ngOnChanges` also fires for every other input, and re-applying the
        // bound value then would undo a selection the user made by clicking.
        if (changes['selectedInput']) {
            this.setSelectedState(this.selectedInput(), { emitEvent: true });
        }
    }

    ngAfterViewInit(): void {
        this.setupFocusMonitor();
    }

    ngOnDestroy(): void {
        this.cancelEditing('destroy');
        this.focusMonitor.stopMonitoring(this.elementRef);
        this.destroyed.emit({ tag: this });
    }

    /**
     * Adds the legacy positional classes inferred from projected icons.
     *
     * @deprecated Use `KbqTagPrefix` and `KbqTagSuffix` to declare the position explicitly.
     * Will be removed in 22.0.0.
     *
     * @docs-private
     */
    addClassModificatorForIcons(): void {
        const [firstIconElement, secondIconElement] = this.contentChildren().map(
            (item) => item.elementRef.nativeElement
        );

        if (firstIconElement && !secondIconElement) {
            if (firstIconElement.classList.contains('kbq-tag-remove')) {
                firstIconElement.classList.add('kbq-icon_right');
                this.nativeElement.classList.add('kbq-right-icon');
            } else {
                firstIconElement.classList.add('kbq-icon_left');
                this.nativeElement.classList.add('kbq-left-icon');
            }
        } else if (firstIconElement && secondIconElement) {
            firstIconElement.classList.add('kbq-icon_left');
            secondIconElement.classList.add('kbq-icon_right');
        }
    }

    /** @docs-private */
    addHostClassName() {
        // Add class for the different tags
        for (const attr of TAG_ATTRIBUTE_NAMES) {
            if (
                this.elementRef.nativeElement.hasAttribute(attr) ||
                this.elementRef.nativeElement.tagName.toLowerCase() === attr
            ) {
                (this.elementRef.nativeElement as HTMLElement).classList.add(attr);

                return;
            }
        }

        (this.elementRef.nativeElement as HTMLElement).classList.add('kbq-standard-tag');
    }

    /**
     * Selects the tag.
     */
    select(): void {
        // Untracked, like the other imperative methods: called from a consumer's `effect()`, the state read on the
        // way — `selected`, `disabled`, focus, the inputs — would make the effect run again whenever it changes.
        untracked(() => {
            if (this.disabled || !this.selectable()) return;

            this.setSelectedState(true, { emitEvent: true });
        });
    }

    /**
     * Deselects the tag.
     */
    deselect(): void {
        untracked(() => {
            if (this.disabled || !this.selectable()) return;

            this.setSelectedState(false, { emitEvent: true });
        });
    }

    /**
     * Selects the tag and emits event with isUserInput flag.
     *
     * @docs-private
     */
    selectViaInteraction(): void {
        untracked(() => {
            if (this.disabled || !this.selectable()) return;

            this.setSelectedState(true, { isUserInput: true, emitEvent: true });
        });
    }

    /**
     * Toggles the current selected state of the tag.
     */
    toggleSelected(isUserInput: boolean = false): boolean {
        return untracked(() => {
            if (this.disabled || !this.selectable()) return this.selected();

            this.setSelectedState(!this.selected(), { isUserInput, emitEvent: true });

            return this.selected();
        });
    }

    /** Focuses the tag. */
    focus(): void {
        // The focus monitor reports the focus synchronously, and its handler reads the focus state.
        untracked(() => {
            if (this.disabled) return;

            this.elementRef.nativeElement.focus();
        });
    }

    /**
     * Allows for programmatic removal of the tag. Called by the KbqTagList when the DELETE or
     * BACKSPACE keys are pressed.
     *
     * Informs any listeners of the removal request. Does not remove the tag from the DOM.
     */
    remove(): void {
        if (untracked(this.removable)) {
            this.removed.emit({ tag: this });
        }
    }

    /** @docs-private */
    handleClick(event: MouseEvent): void {
        if (this.disabled || this.editing()) {
            event.preventDefault();

            return;
        }

        if (
            // We should handle modifier-based selection only if tag is inside of a tag list.
            // Single tag can only be toggled on focus or blur.
            this.tagList &&
            this.selectable() &&
            hasModifierKey(event, 'metaKey', 'ctrlKey', 'shiftKey')
        ) {
            if (!event.shiftKey) this.toggleSelected(true);

            this.tagList.handleSelectionInteraction(this, event.shiftKey);

            // We should stop event propagation to prevent the tag list from handling the click event.
            event.stopPropagation();

            return;
        }

        if (this.tagList && this.selectable()) {
            this.tagList.handleSelectionInteraction(this, false);
        }

        if (!this.tagList && this.selectable()) {
            this.toggleSelected(true);
        }
    }

    /** @docs-private */
    handleKeydown(event: KeyboardEvent): void {
        if (this.disabled || this.editing()) return;

        switch (event.keyCode) {
            case DELETE:
            case BACKSPACE: {
                // If there is a tag list and it has selected tags, remove them, otherwise remove focused tag.
                if (this.tagList?.selected.length) {
                    this.tagList.removeSelected();
                } else {
                    this.remove();
                }

                // Always prevent so page navigation does not occur
                event.preventDefault();
                break;
            }
            case SPACE: {
                if (this.tagList) {
                    this.toggleSelected(true);
                    this.tagList.handleSelectionInteraction(this, false);
                } else {
                    this.toggleSelected(true);
                }

                this.focusMonitor.focusVia(this.elementRef, 'keyboard');

                // Always prevent space from scrolling the page since the list has focus
                event.preventDefault();
                break;
            }
            case F2:
            case ENTER:
                this.startEditing(event.key);
                break;
            default:
        }
    }

    /** @docs-private */
    blur(): void {
        untracked(() => this.elementRef.nativeElement.blur());
    }

    /** @docs-private */
    protected handleDblClick(event: MouseEvent): void {
        if (this.disabled || !this.editable()) return;

        event.stopPropagation();
        this.startEditing('dblclick');
    }

    private startEditing(reason: string): void {
        if (!this.editable() || this.editing()) return;

        this.editing.set(true);
        this.editChange.emit({ tag: this, type: 'start', reason });

        // The edit input exists once the editing state is rendered.
        afterNextRender(
            () => {
                const input = this.editInputElementRef()?.nativeElement;

                if (!input) throw getTagEditInputMissingError();

                this.focusMonitor.focusVia(this.elementRef.nativeElement, 'keyboard');
                input.select();
            },
            { injector: this.injector }
        );
    }

    /** @docs-private */
    cancelEditing(reason: string): void {
        untracked(() => {
            if (!this.editing()) return;

            this.editing.set(false);
            this.editChange.emit({ tag: this, type: 'cancel', reason });

            this.textElement.nativeElement.scrollTo?.({ left: 0, behavior: 'instant' });
        });
    }

    /** @docs-private */
    submitEditing(reason: string): void {
        untracked(() => {
            if (!this.editing() || this.preventEditSubmit()) return;

            this.editing.set(false);
            this.editChange.emit({ tag: this, type: 'submit', reason });

            this.textElement.nativeElement.scrollTo?.({ left: 0, behavior: 'instant' });
        });
    }

    /**
     * Sets the selected state of the tag.
     *
     * @docs-private
     */
    setSelectedState(selected: boolean, options: Partial<{ isUserInput: boolean; emitEvent: boolean }> = {}): void {
        const { isUserInput = false, emitEvent = false } = options;

        untracked(() => {
            if (selected !== this.selected()) {
                this._selected.set(selected);

                if (emitEvent) {
                    this.selectionChange.emit({
                        source: this,
                        isUserInput,
                        selected: this.selected()
                    });
                }
            }
        });
    }

    private setupDragInitialProperties(): void {
        kbqBindDragInteraction(this.drag);

        // Derived rather than pushed: `draggable` folds in the tag list's `draggable` and `disabled`, so a
        // push from this tag's own setter never saw the list's `draggable` flip, and `CdkDrag` keeps an
        // explicit `disabled = true` regardless of what its container says.
        effect(() => {
            this.drag.disabled = !this.draggable;
        });

        this.drag.started.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
            this.drag.data = { tag: this };
        });
    }

    private setupFocusMonitor(): void {
        this.focusMonitor.monitor(this.elementRef, true).subscribe((origin) => {
            if (this.disabled) return;

            const hasFocus = !isNull(origin);

            if (hasFocus !== this.hasFocus) {
                this.hasFocus = hasFocus;

                if (this.hasFocus) {
                    this.onFocus.next({ tag: this, origin });
                    if (!this.tagList && origin !== 'mouse') this.select();
                } else {
                    this.onBlur.next({ tag: this });
                    this.cancelEditing('blur');
                    if (!this.tagList) this.deselect();
                }
            }
        });
    }
}

/**
 *
 * Example:
 *
 * ```html
 * <kbq-tag>
 *   Tag
 *   <button type="button" kbqTagRemove>
 *     <i kbq-icon="kbq-xmark-s_16"></i>
 *   </button>
 * </kbq-tag>
 * ```
 *
 * You *may* use a custom icon, but you may need to override the `kbq-tag-remove` positioning
 * styles to properly center the icon within the tag.
 */
@Directive({
    selector: '[kbqTagRemove]',
    host: {
        class: 'kbq-tag-remove kbq-tag-trailing-icon',
        // A non-button host needs an explicit button role; a native `<button>` already has it.
        '[attr.role]': 'isNativeButton ? null : "button"',
        '[attr.aria-label]': 'accessibleName()',
        '[attr.tabindex]': 'tabIndex()',
        '(click)': 'handleClick($event)',
        '(focus)': 'focus($event)',
        '(keydown.enter)': 'handleKeydown($any($event))',
        '(keydown.space)': 'handleKeydown($any($event))'
    },
    hostDirectives: [KbqTagSuffix]
})
export class KbqTagRemove {
    protected parentTag = inject(KbqTag);
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly a11yLocaleConfiguration = kbqInjectA11yLocaleConfiguration();

    /** Accessible name of the button. Defaults to the localized "Remove". */
    readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

    /**
     * Position of the control in the tab order.
     *
     * Defaults to `-1`, because in a tag list the tag itself is the tab stop and removal is reached from
     * there. A tag rendered outside such a list — inside a select's trigger, for one — has to opt into a
     * tab stop of its own, or the control is left mouse-only.
     */
    readonly tabIndex = input<number, unknown>(-1, { transform: numberAttribute });

    /**
     * A `<button>` already activates from the keyboard; a legacy host does not.
     *
     * @docs-private
     */
    protected readonly isNativeButton = this.elementRef.nativeElement.tagName === 'BUTTON';

    /** @docs-private */
    protected readonly accessibleName = computed(() => this.ariaLabel() || this.a11yLocaleConfiguration().remove);

    /** @docs-private */
    focus(event: FocusEvent): void {
        event.stopPropagation();
    }

    /**
     * Calls the parent tag's public `remove()` method if applicable.
     *
     * @docs-private
     */
    handleClick(event: Event): void {
        if (this.parentTag.canRemove) {
            this.parentTag.hasFocus = true;

            this.parentTag.remove();
        }

        // We need to stop event propagation because otherwise the event will bubble up to the
        // form field and cause the `onContainerClick` method to be invoked. This method would then
        // reset the focused tag that has been focused after tag removal. Usually the parent
        // the parent click listener of the `KbqTag` would prevent propagation, but it can happen
        // that the tag is being removed before the event bubbles up.
        event.stopPropagation();
    }

    /**
     * Stops Enter/Space from bubbling to the parent tag (where Space selects and Enter starts editing)
     * or to a host Select/TreeSelect (which opens its panel). On a legacy non-button host, prevents
     * default scrolling and synthesizes a click so host `(click)` listeners run; on a native `<button>`,
     * lets the browser's own keyboard activation fire a single native click.
     */
    protected handleKeydown(event: KeyboardEvent): void {
        event.stopPropagation();

        if (this.isNativeButton) return;

        // Space scrolls the page on a non-button host, and the browser does not synthesize a click for it.
        event.preventDefault();
        this.elementRef.nativeElement.click();
    }
}
