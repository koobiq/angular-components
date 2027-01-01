import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { ENTER, SPACE } from '@angular/cdk/keycodes';
import {
    type AfterViewChecked,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    EventEmitter,
    inject,
    InjectionToken,
    input,
    linkedSignal,
    type OnDestroy,
    type Signal,
    signal,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import type { ActiveDescendantKeyManager } from '../a11y';
import { hasModifierKey } from '../keycodes';
import { runCompareWith } from '../select/compare-with';
import { KbqPseudoCheckboxModule } from '../selection';
import { KBQ_OPTION_TITLE, KBQ_TITLE_TEXT_REF, type KbqTitleTextRef } from '../title';
import { kbqFocusAndReveal, kbqGetElementHeight } from '../utils';
import { KBQ_GROUP_OPTION } from './group-option';
import { KbqOptgroup } from './optgroup';

/**
 * Option IDs need to be unique across components, so this counter exists outside of
 * the component definition.
 */
let uniqueIdCounter = 0;

/** Event object emitted by KbqOption when selected or deselected. */
export class KbqOptionSelectionChange<T = KbqOption> {
    constructor(
        public source: T,
        public isUserInput = false
    ) {}
}

/**
 * Describes a parent component that manages a list of options.
 * Contains properties that the options can inherit.
 *
 * @docs-private
 */
export interface KbqOptionParentComponent {
    multiple?: boolean;
    multiSelection?: boolean;
    withVirtualScroll?: boolean;
    keyManager?: ActiveDescendantKeyManager<KbqOption>;
    compareWith?: Signal<<T>(o1: T, o2: T) => boolean>;

    /**
     * Handles a Shift+click on `option`, e.g. by selecting the range up to it. Without it, the click selects the
     * option alone.
     */
    setSelectedOptionsByClick?(option: KbqOption): void;
}

/**
 * Handler that will update scroll position of elements inside overlay
 */
export interface KeyboardNavigationHandler {
    /** Scrolls the active option into view. */
    scrollActiveOptionIntoView(): void;
}

/**
 * Injection token used to provide the parent component to options.
 */
export const KBQ_OPTION_PARENT_COMPONENT = new InjectionToken<KbqOptionParentComponent>('KBQ_OPTION_PARENT_COMPONENT');

export abstract class KbqOptionBase {
    abstract readonly onSelectionChange: EventEmitter<KbqOptionSelectionChange<any>>;

    abstract get value(): any;

    abstract get viewValue(): string;

    abstract get disabled(): boolean;

    abstract select(): void;

    abstract deselect(): void;

    /** Emits the selection change event. */
    protected emitSelectionChangeEvent(isUserInput = false): void {
        this.onSelectionChange.emit(new KbqOptionSelectionChange(this, isUserInput));
    }
}

export class KbqVirtualOption extends KbqOptionBase {
    private _selected = false;

    readonly onSelectionChange = new EventEmitter<KbqOptionSelectionChange<KbqVirtualOption>>();

    get disabled() {
        return this._disabled;
    }

    set disabled(value: any) {
        this._disabled = coerceBooleanProperty(value);
    }

    get selected(): boolean {
        return this._selected;
    }

    get viewValue(): string {
        return this._viewValue ?? this.value;
    }

    constructor(
        public value: any,
        private _disabled: boolean = false,
        private readonly _viewValue?: string
    ) {
        super();
    }

    select(): void {
        if (!this._selected) {
            this._selected = true;

            this.emitSelectionChangeEvent();
        }
    }

    deselect(): void {
        if (this._selected) {
            this._selected = false;

            this.emitSelectionChangeEvent();
        }
    }
}

/**
 * Single option inside of a `<kbq-select>` element.
 */
@Component({
    selector: 'kbq-option',
    imports: [
        KbqPseudoCheckboxModule
    ],
    templateUrl: './option.html',
    /* Component inherits styles from `list`, so `list` variables are imported as the single source of truth. */
    styleUrls: ['./option.scss', './option-tokens.scss'],
    providers: [
        { provide: KBQ_OPTION_TITLE, useValue: true },
        {
            provide: KBQ_TITLE_TEXT_REF,
            useExisting: KbqOption
        },
        {
            provide: KBQ_GROUP_OPTION,
            useExisting: KbqOption
        }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        // No signal is read by two of these bindings. Host bindings run in the reactive consumer of the declaring
        // view, shared by every option in it, and a signal that consumer reads again after others is found by a
        // scan of all it has read so far: a repeated read costs O(N²) per check across N options.
        '[attr.tabindex]': 'getTabIndex()',
        // Static rather than a host binding: a host binding is applied after the declaring view's own
        // attribute bindings, so it would silently overwrite an `[attr.role]` the consumer set on the
        // element. As an attribute it is only the default, and the consumer's binding still wins.
        role: 'option',
        '[attr.aria-selected]': 'getAriaSelected()',
        '[attr.aria-disabled]': 'ariaDisabled()',
        class: 'kbq-option',
        '[class.kbq-selected]': 'selected',
        '[class.kbq-option-multiple]': 'multiple',
        '[class.kbq-active]': 'active',
        '[class.kbq-disabled]': 'disabled',
        '[id]': 'id',

        '(click)': 'handleClick($event)',
        '(mouseenter)': 'onMouseenter()',
        '(mouseleave)': 'onMouseleave()',
        '(keydown)': 'handleKeydown($event)'
    },
    exportAs: 'kbqOption'
})
export class KbqOption extends KbqOptionBase implements AfterViewChecked, OnDestroy, KbqTitleTextRef {
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    protected readonly parent = inject<KbqOptionParentComponent>(KBQ_OPTION_PARENT_COMPONENT, { optional: true });
    readonly group = inject(KbqOptgroup, { optional: true });

    /** @docs-private */
    readonly valueInput = input<any>(undefined, { alias: 'value' });
    readonly selectable = input<boolean, unknown>(true, { transform: booleanAttribute });

    // todo this flag will need to be rethought in the future (added for filter panel)
    readonly userSelect = input<boolean, unknown>(false, { transform: booleanAttribute });

    /** @docs-private */
    readonly showCheckboxInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'showCheckbox',
        transform: booleanAttribute
    });

    /** @docs-private */
    readonly viewValueInput = input<string | undefined>(undefined, { alias: 'viewValue' });

    /** @docs-private */
    readonly disabledInput = input<boolean, boolean | string | null | undefined>(false, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /**
     * Event emitted when the option is selected or deselected. A stream rather than an `output()`: it keeps
     * emitting after the option is destroyed, because a select holds on to a selected option that its search or
     * virtual scroll removed.
     */
    readonly onSelectionChange = new EventEmitter<KbqOptionSelectionChange>();

    /** @docs-private */
    readonly selectionChangeOutput = outputFromObservable(this.onSelectionChange, { alias: 'onSelectionChange' });

    private readonly titleText = viewChild<ElementRef<HTMLElement>>('kbqTitleText');

    private _id = `kbq-option-${uniqueIdCounter++}`;
    private readonly selectedState = signal(false);

    // A signal per option for the host bindings, since the group's is the same for all its options.
    private readonly disabledState = computed(() => !!this.group?.disabled() || this.disabledInput());
    private readonly tabIndex = computed(() => (this.disabled ? '-1' : '0'));

    // The selected state for `aria-selected`, apart from the one `kbq-selected` reads.
    private readonly ariaSelected = computed(() => this.selected);

    // Reset when `value` changes to a logically different item so a view recycled by
    // `cdk-virtual-scroll` (or rebound in place) does not carry `.kbq-active` onto another item,
    // while preserving active state across equal-value immutable object refreshes.
    private readonly activeState = linkedSignal<unknown, boolean>({
        source: () => this.valueInput(),
        computation: (nextValue, previous) => {
            if (!previous?.value) return false;

            const compareWith = untracked(() => this.parent?.compareWith?.());
            const isSameValue = compareWith
                ? runCompareWith(compareWith, previous.source, nextValue)
                : Object.is(previous.source, nextValue);

            if (isSameValue) return previous.value;

            if (this.parent?.keyManager?.activeItem === this) {
                this.parent.keyManager.updateActiveItem(-1);
            }

            return false;
        }
    });
    private mostRecentViewValue = '';

    /**
     * Whether the pointer is currently over this option. Cleared on `mouseleave` rather than when the
     * option is focused: hovering the option that is already active does not move the key manager's
     * index, so no focus follows and a flag cleared only there would stay armed indefinitely.
     */
    private hoveredByPointer = false;

    /** Emits when the state of the option changes and any parents have to be notified. */
    readonly stateChanges = new Subject<void>();

    /**
     * Value of `aria-disabled`: the same as `disabled`, but a signal of its own, since `kbq-disabled` reads that one.
     *
     * @docs-private
     */
    protected readonly ariaDisabled = computed(() => this.disabled);

    /** Element holding the text of the option, measured by `kbq-title`. */
    get textElement(): ElementRef<HTMLElement> | undefined {
        return this.titleText();
    }

    /** The form value of the option. */
    get value(): any {
        return this.valueInput();
    }

    /** Whether the option renders a checkbox. Follows the multiple selection mode of the parent until bound. */
    get showCheckbox(): boolean {
        return this.showCheckboxInput() ?? this.multiple;
    }

    /**
     * The displayed value of the option. It is necessary to show the selected option in the
     * select's trigger. Falls back to the text of the option.
     */
    get viewValue(): string {
        return this.viewValueInput() || (this.getHostElement().textContent || '').trim();
    }

    /** Whether the wrapping component is in multiple selection mode. */
    get multiple(): boolean {
        return !!this.parent?.multiSelection;
    }

    get id(): string {
        return this._id;
    }

    get selected(): boolean {
        return this.selectedState();
    }

    /** Whether the option is disabled, through its own input or its group. */
    get disabled(): boolean {
        return this.disabledState();
    }

    /**
     * Whether or not the option is currently active and ready to be selected.
     * An active option displays styles as if it is focused, but the
     * focus is actually retained somewhere else. This comes in handy
     * for components like autocomplete where focus must remain on the input.
     */
    get active(): boolean {
        return this.activeState();
    }

    ngAfterViewChecked() {
        // Since parent components could be using the option's label to display the selected values
        // (e.g. `kbq-select`) and they don't have a way of knowing if the option's label has changed
        // we have to check for changes in the DOM ourselves and dispatch an event. These checks are
        // relatively cheap, however we still limit them only to selected options in order to avoid
        // hitting the DOM too often.
        if (this.selected) {
            const viewValue = this.viewValue;

            if (viewValue !== this.mostRecentViewValue) {
                this.mostRecentViewValue = viewValue;
                this.stateChanges.next();
            }
        }
    }

    ngOnDestroy() {
        this.stateChanges.complete();
    }

    /** @docs-private */
    getHeight(): number {
        return kbqGetElementHeight(this.elementRef.nativeElement);
    }

    select(emitEvent: boolean = true): void {
        // Untracked, as in `deselect()` and `selectViaInteraction()`: called from a consumer's `effect()`, the
        // selected state read on the way would make the effect run again whenever the user changes it.
        untracked(() => {
            if (!this.selected) {
                this.selectedState.set(true);

                if (emitEvent) this.emitSelectionChangeEvent();
            }
        });
    }

    deselect(emitEvent: boolean = true): void {
        untracked(() => {
            if (this.selected) {
                this.selectedState.set(false);

                if (emitEvent) this.emitSelectionChangeEvent();
            }
        });
    }

    /** Moves keyboard focus to this option and reveals it — see {@link kbqFocusAndReveal}. */
    focus(): void {
        kbqFocusAndReveal(this.getHostElement(), this.hoveredByPointer);
    }

    /**
     * This method sets display styles on the option to make it appear
     * active. This is used by the ActiveDescendantKeyManager so key
     * events will display the proper options as active on arrow key events.
     */
    setActiveStyles(): void {
        this.activeState.set(true);
    }

    /**
     * This method removes display styles on the option that made it appear
     * active. This is used by the ActiveDescendantKeyManager so key
     * events will display the proper options as active on arrow key events.
     */
    setInactiveStyles(): void {
        this.activeState.set(false);
    }

    /** Gets the label to be used when determining whether the option should be focused. */
    getLabel(): string {
        return this.viewValue;
    }

    /** @docs-private */
    handleClick(event: MouseEvent): void {
        if (hasModifierKey(event, 'shiftKey') && this.parent?.setSelectedOptionsByClick) {
            this.parent.setSelectedOptionsByClick(this);
        } else {
            this.selectViaInteraction();
        }
    }

    /** Ensures the option is selected when activated from the keyboard. */
    handleKeydown(event: KeyboardEvent): void {
        // Only claim the event when the option is actually going to react to it: a non-selectable
        // or disabled option has nothing to do with ENTER/SPACE, and swallowing the event anyway
        // would stop it from reaching an ancestor that might (e.g. a custom row built on top of a
        // non-selectable option, like a "select all" master checkbox).
        if ((event.keyCode === ENTER || event.keyCode === SPACE) && !this.disabled && this.selectable()) {
            this.selectViaInteraction();

            // Prevent the page from scrolling down and form submits.
            event.preventDefault();
            event.stopPropagation();
        }
    }

    /**
     * Selects the option while indicating the selection came from the user. Used to
     * determine if the select's view -> model callback should be invoked.
     */
    selectViaInteraction(): void {
        untracked(() => {
            if (this.userSelect()) return;

            if (!this.disabled && this.selectable()) {
                this.selectedState.set(this.multiple ? !this.selected : true);

                this.emitSelectionChangeEvent(true);
            }
        });
    }

    getTabIndex(): string {
        return this.tabIndex();
    }

    /**
     * The selected state, but only while the element still carries the default `option` role.
     *
     * That role is a plain attribute so a consumer can replace it (see the host metadata above), and
     * `aria-selected` is not allowed on most of what they would replace it with — `role="checkbox"`
     * takes `aria-checked` instead. Emitting it regardless is an `aria-allowed-attr` violation, so the
     * default selection semantics step aside together with the default role.
     */
    protected getAriaSelected(): boolean | null {
        return this.getHostElement().getAttribute('role') === 'option' ? this.ariaSelected() : null;
    }

    getHostElement(): HTMLElement {
        return this.elementRef.nativeElement;
    }

    /** @docs-private */
    protected onMouseenter() {
        if (this.disabled) return;

        this.hoveredByPointer = true;

        this.parent?.keyManager?.setActiveItem(this);
    }

    /** @docs-private */
    protected onMouseleave() {
        this.hoveredByPointer = false;
    }
}
