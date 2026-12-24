import { _IdGenerator } from '@angular/cdk/a11y';
import {
    type AfterContentChecked,
    type AfterContentInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChildren,
    DestroyRef,
    Directive,
    effect,
    type ElementRef,
    inject,
    InjectionToken,
    input,
    numberAttribute,
    output,
    type QueryList,
    signal,
    TemplateRef,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { outputToObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { delay, filter } from 'rxjs';
import {
    ActiveDescendantKeyManager,
    KBQ_OPTION_PARENT_COMPONENT,
    KBQ_PANEL_DEFAULT_MIN_WIDTH,
    kbqAnimationsDisabled,
    kbqInjectNativeElement,
    KbqOptgroup,
    KbqOption,
    type KbqOptionParentComponent,
    type KbqPanelMaxWidth,
    type KbqPanelWidth,
    kbqQueryListFrom,
    KbqTestId
} from '@koobiq/components/core';
import { KBQ_FORM_FIELD } from '@koobiq/components/form-field';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';

/** Footer that is rendered below the autocomplete options panel. */
@Directive({
    selector: '[kbqAutocompleteFooter], kbq-autocomplete-footer',
    host: { class: 'kbq-autocomplete-footer' }
})
export class KbqAutocompleteFooter {}

export class KbqAutocompleteSelectedEvent {
    constructor(
        public source: KbqAutocomplete,
        public option: KbqOption
    ) {}
}

/** Default `kbq-autocomplete` options that can be overridden. */
export interface KbqAutocompleteDefaultOptions {
    /** Whether the first option should be highlighted when an autocomplete panel is opened. */
    autoActiveFirstOption?: boolean;
}

/** Injection token to be used to override the default options for `kbq-autocomplete`. */
export const KBQ_AUTOCOMPLETE_DEFAULT_OPTIONS = new InjectionToken<KbqAutocompleteDefaultOptions>(
    'kbq-autocomplete-default-options',
    {
        providedIn: 'root',
        factory: KBQ_AUTOCOMPLETE_DEFAULT_OPTIONS_FACTORY
    }
);

export function KBQ_AUTOCOMPLETE_DEFAULT_OPTIONS_FACTORY(): KbqAutocompleteDefaultOptions {
    return { autoActiveFirstOption: true };
}

/** Everything Angular's `[class]` binding accepts, flattened to the space-separated string form. */
function normalizeClassInput(
    value: string | readonly string[] | ReadonlySet<string> | Record<string, boolean> | null | undefined
): string {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.join(' ');
    if (value instanceof Set) return [...value].join(' ');

    return Object.entries(value as Record<string, boolean>)
        .filter(([, present]) => present)
        .map(([className]) => className)
        .join(' ');
}

@Component({
    selector: 'kbq-autocomplete',
    imports: [KbqScrollbarViewport, KbqTestId],
    templateUrl: './autocomplete.html',
    styleUrls: ['./autocomplete.scss', './autocomplete-tokens.scss'],
    providers: [
        {
            provide: KBQ_OPTION_PARENT_COMPONENT,
            useExisting: KbqAutocomplete
        }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-autocomplete',
        // Remove the empty TemplatePortal host from layout entirely — it would otherwise contribute an
        // inline box in normal flow, or a phantom item in a flex/grid container.
        style: 'display: none'
    },
    exportAs: 'kbqAutocomplete'
})
export class KbqAutocomplete implements AfterContentChecked, AfterContentInit, KbqOptionParentComponent {
    private readonly nativeElement = kbqInjectNativeElement();
    private readonly parentFormField = inject(KBQ_FORM_FIELD, { host: true, optional: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly defaultOptions = inject<KbqAutocompleteDefaultOptions>(KBQ_AUTOCOMPLETE_DEFAULT_OPTIONS);

    /** Unique id, rendered as the panel element's `id`. */
    readonly id: string = inject(_IdGenerator).getId('kbq-autocomplete-');

    /** Function that maps an option's control value to its display value in the trigger. */
    readonly displayWith = input<((value: any) => string) | null>(null);

    /**
     * Specify the width of the autocomplete panel. If set to `auto`, the panel will match the width of
     * its host, but will never be narrower than `panelMinWidth`. Any other CSS sizing value is used as an
     * exact width, and `panelMinWidth` is not applied. When not set, the panel sizes to its content and is
     * at least as wide as its host.
     */
    readonly panelWidth = input<KbqPanelWidth | undefined>(undefined);

    /**
     * Minimum width of the panel in pixels.
     * When panelWidth is not set, the panel will be at least as wide as its host and no less than panelMinWidth.
     */
    readonly panelMinWidth = input<number, unknown>(KBQ_PANEL_DEFAULT_MIN_WIDTH, { transform: numberAttribute });

    /**
     * Maximum width of the panel in pixels. Caps how far the panel grows with its content — it never makes
     * the panel narrower than its host, and never clamps an explicit `panelWidth`.
     * When null, the `--kbq-panel-size-width-max` token applies.
     */
    readonly panelMaxWidth = input<KbqPanelMaxWidth, unknown>(null, { transform: numberAttribute });

    /**
     * Classes set on the host `kbq-autocomplete` element. They are applied to the panel inside the
     * overlay container instead, to allow for easy styling.
     *
     * Accepts every shape Angular's own `[class]` binding does. The binding value arrives here raw:
     * Angular converts it to a string before handing it to a styling-shadowing input only when the element
     * carries a static `class` attribute, which `<kbq-autocomplete>` does not.
     */
    readonly hostClass = input('', { alias: 'class', transform: normalizeClassInput });

    /**
     * Whether the first option should be highlighted when the autocomplete panel is opened.
     * Can be configured globally through the `KBQ_AUTOCOMPLETE_DEFAULT_OPTIONS` token.
     */
    readonly autoActiveFirstOption = input(!!this.defaultOptions.autoActiveFirstOption, {
        transform: booleanAttribute
    });

    /** Whether the panel opens as soon as the trigger receives focus. */
    readonly openOnFocus = input(true, { transform: booleanAttribute });

    /** Event that is emitted whenever an option from the list is selected. */
    readonly optionSelected = output<KbqAutocompleteSelectedEvent>();

    /** Event that is emitted when the autocomplete panel is opened. */
    readonly opened = output<void>();

    /** Event that is emitted when the autocomplete panel is closed. */
    readonly closed = output<void>();

    readonly template = viewChild.required(TemplateRef);
    readonly panel = viewChild.required<ElementRef>('panel');
    private readonly scrollbarViewport = viewChild(KbqScrollbarViewport);
    private readonly optionsQuery = contentChildren(KbqOption, { descendants: true });
    readonly optionGroups = contentChildren(KbqOptgroup);

    private readonly animationsDisabled = kbqAnimationsDisabled();
    private readonly optionsList = kbqQueryListFrom(this.optionsQuery);

    /** Whether the trigger's form field currently holds keyboard focus. */
    private readonly keyboardFocused = signal(false);

    /**
     * Id of the option list, which the trigger's `aria-controls` points at while the panel is open.
     *
     * @docs-private
     */
    readonly listboxId = `${this.id}-listbox`;

    /**
     * Manages active item in option list based on key events.
     *
     * @docs-private
     */
    keyManager: ActiveDescendantKeyManager<KbqOption> | undefined;

    /**
     * Whether the autocomplete panel should be visible, depending on option length.
     *
     * @docs-private
     */
    readonly showPanel = signal(false);

    /**
     * Whether the trigger has attached the panel overlay. It is not the same thing as the panel being
     * visible — see `isOpen`.
     *
     * @docs-private
     */
    readonly attached = signal(false);

    /**
     * Accessible name of the option list: the ids of the elements that name it, or the name itself. The trigger
     * copies it from its field on attaching the panel, so the list is announced under the field's name.
     *
     * @docs-private
     */
    readonly listboxName = signal<{ labelledby: string | null; label: string | null }>({
        labelledby: null,
        label: null
    });

    /** Whether the panel is visible: attached by the trigger and holding at least one option. */
    readonly isOpen = computed(() => this.attached() && this.showPanel());

    /** @docs-private */
    protected readonly classList = computed<Record<string, boolean>>(() => ({
        'kbq-animations-disabled': this.animationsDisabled,
        ...Object.fromEntries(
            this.hostClass()
                .split(' ')
                .map((className) => className.trim())
                .filter(Boolean)
                .map((className) => [className, true])
        ),
        'kbq-autocomplete_visible': this.showPanel(),
        'kbq-autocomplete_hidden': !this.showPanel(),
        'cdk-keyboard-focused': this.keyboardFocused()
    }));

    get options(): QueryList<KbqOption> {
        return this.optionsList();
    }

    constructor() {
        // The host is `display: none` and only carries the template portal, so the classes written on it
        // belong to the panel inside the overlay. Move them off the host once they have been read.
        effect(() => {
            if (this.hostClass()) {
                this.nativeElement.className = '';
            }
        });

        outputToObservable(this.opened)
            .pipe(takeUntilDestroyed())
            .subscribe(() => this.scrollbarViewport()?.flashScrollIndicators());
    }

    ngAfterContentInit() {
        this.keyManager = new ActiveDescendantKeyManager<KbqOption>(this.options);
        this.setVisibility();

        this.parentFormField
            ?.control()
            .ngControl?.valueChanges?.pipe(
                delay(0),
                filter((value) => value === null || value === undefined || value === ''),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => {
                this.options.filter(({ selected }) => selected).forEach((option) => option.deselect(false));
            });
    }

    ngAfterContentChecked(): void {
        // Syncs the list here so `changes` emits after the projected items are bound and before the host bindings.
        this.optionsList();
    }

    /** @docs-private */
    setScrollTop(scrollTop: number): void {
        this.scrollbarViewport()?.scrollTo({ top: scrollTop });
    }

    /** @docs-private */
    getScrollTop(): number {
        return this.scrollbarViewport()?.getNativeElement().scrollTop ?? 0;
    }

    /** @docs-private */
    setVisibility(): void {
        this.showPanel.set(!!this.options.length);

        this.updateFocusClass();
    }

    /** @docs-private */
    emitSelectEvent(option: KbqOption): void {
        const event = new KbqAutocompleteSelectedEvent(this, option);

        this.optionSelected.emit(event);
    }

    /** @docs-private */
    onKeydown(event: KeyboardEvent): any {
        this.keyManager?.onKeydown(event);

        this.updateFocusClass();
    }

    private updateFocusClass(): void {
        this.keyboardFocused.set(this.parentFormField?.focusOrigin === 'keyboard');
    }
}
