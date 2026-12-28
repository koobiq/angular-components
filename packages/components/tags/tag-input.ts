import { _IdGenerator } from '@angular/cdk/a11y';
import { COMMA, ENTER, ESCAPE, hasModifierKey, SEMICOLON, SPACE, TAB } from '@angular/cdk/keycodes';
import {
    booleanAttribute,
    computed,
    DestroyRef,
    Directive,
    type DoCheck,
    ElementRef,
    inject,
    InjectionToken,
    input,
    type OnChanges,
    output,
    type Provider,
    signal,
    type SimpleChanges,
    untracked
} from '@angular/core';
import { KbqAutocompleteTrigger } from '@koobiq/components/autocomplete';
import { KbqFieldSizingContent, kbqInjectAutofilled } from '@koobiq/components/core';
import { KbqTrim } from '@koobiq/components/form-field';
import type { KbqTagList } from './tag-list.component';
import type { KbqTagTextControl } from './tag-text-control';

const KBQ_TAG_INPUT_DEFAULT_SEPARATORS: KbqTagSeparator[] = [
    { symbol: /\r?\n/, key: 'Enter', keyCode: ENTER },
    { symbol: /\t/, key: 'Tab', keyCode: TAB },
    { symbol: / /, key: ' ', keyCode: SPACE },
    { symbol: /,/, key: ',', keyCode: COMMA },
    { symbol: /;/, key: ';', keyCode: SEMICOLON }
];

/** Represents an input event on a `kbqTagInput`. */
export interface KbqTagInputEvent {
    /** The native `<input>` element that the event is being fired for. */
    input: HTMLInputElement;

    /** The value of the input. */
    value: string;
}

/** Contexts a `KbqTagSeparator` can be active in. */
export type KbqTagSeparatorContext = 'input' | 'paste';

/** Defines a character or pattern that ends a tag, and the contexts in which it applies. */
export interface KbqTagSeparator {
    /** Regular expression used to match/split this separator in text. */
    symbol: RegExp;

    /**
     * `KeyboardEvent.key` that triggers this separator while typing.
     * Omit for separators with no single-keystroke equivalent (e.g. a run of whitespace) —
     * those are implicitly paste-only, since they can never match a `keydown`.
     */
    key?: string;

    /**
     * Numeric key code gating whether this separator is enabled, set via `kbqTagInputSeparatorKeyCodes`.
     * Omit together with `key` for separators that should always be active regardless of that input.
     */
    keyCode?: number;

    /**
     * Contexts this separator applies to. Defaults to `['input', 'paste']`.
     */
    appliesTo?: KbqTagSeparatorContext[];
}

/** Default options for the tags module that can be overridden. */
export interface KbqTagsDefaultOptions {
    /** The list of key codes that will trigger a tagEnd event. */
    separatorKeyCodes: number[];

    /** Custom separator definitions to use instead of the built-in defaults. */
    separators?: KbqTagSeparator[];

    /** Whether the tagEnd event will be emitted when text is pasted. */
    addOnPaste?: boolean;
}

const KBQ_TAGS_DEFAULT_OPTIONS_CONFIG: KbqTagsDefaultOptions = { separatorKeyCodes: [ENTER] };

/** Injection token to be used to override the default options. */
export const KBQ_TAGS_DEFAULT_OPTIONS = new InjectionToken<KbqTagsDefaultOptions>('kbq-tags-default-options', {
    providedIn: 'root',
    factory: () => KBQ_TAGS_DEFAULT_OPTIONS_CONFIG
});

/** Utility provider for `KBQ_TAGS_DEFAULT_OPTIONS`. */
export const kbqTagsDefaultOptionsProvider = (options: Partial<KbqTagsDefaultOptions>): Provider => ({
    provide: KBQ_TAGS_DEFAULT_OPTIONS,
    useValue: { ...KBQ_TAGS_DEFAULT_OPTIONS_CONFIG, ...options }
});

/**
 * Directive that adds tag-specific behaviors to an input element inside `<kbq-form-field>`.
 * May be placed inside or outside of an `<kbq-tag-list>`.
 */
@Directive({
    selector: 'input[kbqTagInputFor]',
    host: {
        class: 'kbq-tag-input',
        '[id]': 'id()',
        '[attr.disabled]': 'disabled || null',
        '[attr.placeholder]': 'placeholder() || null',
        '(keydown)': 'onKeydown($event)',
        '(blur)': 'blur($event)',
        '(focus)': 'onFocus()',
        '(input)': 'onInput()',
        '(copy)': 'onCopy($event)',
        '(paste)': 'onPaste($event)'
    },
    hostDirectives: [KbqFieldSizingContent],
    exportAs: 'kbqTagInput, kbqTagInputFor'
})
export class KbqTagInput implements KbqTagTextControl, OnChanges, DoCheck {
    private elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);
    private defaultOptions = inject<KbqTagsDefaultOptions>(KBQ_TAGS_DEFAULT_OPTIONS);
    private trimDirective = inject(KbqTrim, { optional: true, self: true });

    /**
     * The autocomplete trigger attached to the input, if any.
     *
     * @docs-private
     */
    autocompleteTrigger? = inject(KbqAutocompleteTrigger, { optional: true, self: true });

    private readonly focusedValue = signal(false);

    /**
     * Whether the control is focused.
     *
     * @docs-private
     */
    readonly focused = this.focusedValue.asReadonly();

    /** Whether the control's value was filled in by the browser. */
    readonly autofilled = kbqInjectAutofilled();

    /**
     * The list of key codes that will trigger a tagEnd event.
     *
     * Defaults to `[ENTER]`.
     */
    readonly separatorKeyCodes = input<number[], number[] | null | undefined>(this.defaultOptions.separatorKeyCodes, {
        alias: 'kbqTagInputSeparatorKeyCodes',
        transform: (value) => value ?? []
    });

    /** A value indicating whether allow/prevent tags duplication  */
    readonly distinct = input(false, { transform: booleanAttribute });

    /** The input's placeholder text. */
    readonly placeholder = input('');

    /** Unique id for the input. */
    readonly id = input(inject(_IdGenerator).getId('kbq-tag-list-input-'));

    /** Register input for tag list. */
    readonly tagList = input<KbqTagList | undefined>(undefined, { alias: 'kbqTagInputFor' });

    /**
     * Whether or not the tagEnd event will be emitted when the input is blurred.
     */
    readonly addOnBlur = input(true, { alias: 'kbqTagInputAddOnBlur', transform: booleanAttribute });

    /**
     * Whether the tagEnd event will be emitted when the text pasted. Defaults to `addOnPaste` of
     * `KBQ_TAGS_DEFAULT_OPTIONS`, or `true`.
     */
    readonly addOnPaste = input(this.defaultOptions.addOnPaste ?? true, {
        alias: 'kbqTagInputAddOnPaste',
        transform: booleanAttribute
    });

    /** Emitted when a tag is to be added. */
    readonly tagEnd = output<KbqTagInputEvent>({ alias: 'kbqTagInputTokenEnd' });

    private readonly allSeparators: KbqTagSeparator[] =
        this.defaultOptions.separators || KBQ_TAG_INPUT_DEFAULT_SEPARATORS;

    // The last tag list registered with, which an unbound or falsy `tagList` leaves in place.
    private _tagList?: KbqTagList;
    private readonly _disabled = signal(false);
    private readonly emptyValue = signal(true);

    /**
     * The effective set of separators: entries gated by `keyCode` are included only when that
     * code is present in `separatorKeyCodes`; entries without a `keyCode` (no single-keystroke
     * equivalent, e.g. a run of whitespace) are always included.
     *
     * @docs-private
     */
    readonly separators = computed(() =>
        this.allSeparators.filter(
            (separator) => separator.keyCode === undefined || this.separatorKeyCodes().includes(separator.keyCode)
        )
    );

    /** Whether the input is empty. */
    readonly empty = this.emptyValue.asReadonly();

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** The native input element to which this directive is attached. */
    private inputElement: HTMLInputElement;
    private unregisterInput?: () => void;

    /** Whether the input is disabled. */
    get disabled(): boolean {
        return this._disabled() || !!this._tagList?.disabled();
    }

    set disabled(value: boolean) {
        this._disabled.set(value);
    }

    /**
     * Whether the current input value duplicates an existing tag.
     *
     * @docs-private
     */
    get hasDuplicates(): boolean {
        return this.tagValues().has(this.trimValue(this.inputElement.value));
    }

    constructor() {
        this.inputElement = this.elementRef.nativeElement as HTMLInputElement;
        inject(DestroyRef).onDestroy(() => this.unregisterInput?.());
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        if (changes['disabledInput']) {
            const disabled = this.disabledInput();

            if (disabled !== undefined) this.disabled = disabled;
        }

        const tagList = this.tagList();

        // Registered here rather than in an effect or a computed. The tag list has no content query for its
        // input and learns of it only through `registerInput()`, which has to land before the list's host
        // bindings read the input on the first pass, and an effect runs after this hook. And
        // `registerInput()` writes a signal, which a computed rejects with NG0600.
        if (tagList !== this._tagList) {
            this.unregisterInput?.();
            this._tagList = tagList;
            this.unregisterInput = tagList?.registerInput(this);
        }
    }

    ngDoCheck(): void {
        // The value changes without notice: the consumer clears the input once a tag is added.
        this.emptyValue.set(!this.inputElement.value);
    }

    /** @docs-private */
    onKeydown(event: KeyboardEvent): void {
        const isSeparatorKey = this.matchesInputSeparator(event);

        if (!this.inputElement.value) {
            if (isSeparatorKey && event.keyCode !== TAB) {
                event.preventDefault();
            }

            this._tagList?.keydown(event);

            // The tag list ignores Escape, and an autocomplete panel, which hears the key on `body`, or a dialog
            // around the field still has to get it.
            if (event.keyCode !== ESCAPE) {
                event.stopPropagation();
            }

            return;
        }

        if (isSeparatorKey) {
            if (
                event.keyCode === ENTER &&
                this.autocompleteTrigger?.panelOpen &&
                this.autocompleteTrigger?.activeOption
            ) {
                return;
            }

            this.emitTagEnd();

            event.preventDefault();
        }
    }

    /**
     * Checks to see if the blur should emit the (tagEnd) event.
     *
     * @docs-private
     */
    blur(event: FocusEvent): void {
        this.focusedValue.set(false);

        // Blur the tag list if it is not focused
        if (this._tagList && !this._tagList.focused()) {
            this._tagList.blur();
        }

        // Chromium fires `blur` synchronously when the input becomes disabled, so without this
        // guard disabling a focused tag input would append whatever was typed.
        if (!this.disabled && this.addOnBlur() && (this.autocompleteTrigger?.onInputBlur()(event) ?? true)) {
            this.emitTagEnd();
        }
    }

    /**
     * Checks to see if the (tagEnd) event needs to be emitted.
     *
     * @docs-private
     */
    emitTagEnd(): void {
        // Untracked: called from a consumer's `effect()`, the tags read here would make it run again on every change.
        untracked(() => this.addTag(this.trimValue(this.inputElement.value), this.existingTagValues()));
    }

    /** @docs-private */
    onInput(): void {
        this.emptyValue.set(!this.inputElement.value);
    }

    /** @docs-private */
    protected onCopy(event: ClipboardEvent): void {
        if (!this.focused()) return;

        // Inputs such as type="email" return null for both offsets even when text is selected.
        const { value, selectionStart, selectionEnd } = this.inputElement;

        if (value && (selectionStart === null || selectionStart !== selectionEnd)) return;

        this._tagList?.copyTags(event);
    }

    /** @docs-private */
    onPaste($event: ClipboardEvent): void {
        if (!$event.clipboardData) {
            return;
        }

        const data = $event.clipboardData.getData('text');

        if (!data || !this.addOnPaste()) {
            return;
        }

        const separatorsInString = this.getPasteSeparatorPatterns(data);

        // prettier-ignore
        const dividedString: string[] = separatorsInString.length > 0 ?
            [...data.split(new RegExp(`${separatorsInString.join('|')}`))] :
            [data];

        // Built once per paste, then updated as items are accepted, so a batch also dedupes
        // against itself — `tags` is a QueryList that cannot refresh between iterations.
        const existingValues = this.existingTagValues();

        dividedString.forEach((item) => this.addTag(this.trimValue(item), existingValues));

        $event.preventDefault();
        $event.stopPropagation();
    }

    /** @docs-private */
    onFocus(): void {
        this.focusedValue.set(true);
        this._tagList?.unselectAll();
    }

    /** Focuses the input. */
    focus(): void {
        this.inputElement.focus();
    }

    /**
     * Implemented as part of KbqTagTextControl.
     *
     * @docs-private
     */
    suppressAutocompleteOnNextFocus(): void {
        this.autocompleteTrigger?.suppressOpenOnNextFocus();
    }

    private getPasteSeparatorPatterns(value: string): string[] {
        return this.separators()
            .filter(
                (separator) =>
                    (!separator.appliesTo || separator.appliesTo.includes('paste')) &&
                    value.search(separator.symbol) > -1
            )
            .map((separator) => separator.symbol.source);
    }

    /**
     * Single path for adding a tag, shared by typed input, blur and paste.
     * `existingValues` is `null` unless `distinct` is on, and is mutated as values are accepted.
     */
    private addTag(value: string, existingValues: Set<string> | null): void {
        if (existingValues) {
            if (existingValues.has(value)) return;

            existingValues.add(value);
        }

        // An empty value adds nothing, so latching the flag here would make the next
        // programmatic tags update look UI-initiated.
        if (value) {
            this._tagList?.notifyPendingTagChange();
        }

        this.tagEnd.emit({ input: this.inputElement, value });
    }

    /** Values to dedupe against, or `null` when duplicates are allowed. */
    private existingTagValues(): Set<string> | null {
        return this.distinct() ? this.tagValues() : null;
    }

    private tagValues(): Set<string> {
        return new Set(this._tagList?.tags.map(({ value }) => value));
    }

    private trimValue(value: string): string {
        return (this.trimDirective ? this.trimDirective.trim(value) : value) as string;
    }

    /** Checks whether a keydown event matches a separator that applies to typed input. */
    private matchesInputSeparator(event: KeyboardEvent): boolean {
        return this.separators().some(
            (separator) =>
                separator.key === event.key &&
                !hasModifierKey(event) &&
                (!separator.appliesTo || separator.appliesTo.includes('input'))
        );
    }
}
