import { CdkTrapFocus, FocusMonitor } from '@angular/cdk/a11y';
import {
    ChangeDetectionStrategy,
    Component,
    Directive,
    effect,
    inject,
    InjectionToken,
    input,
    output,
    signal,
    type SimpleChanges,
    untracked,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    kbqInjectPopoverConfirmLocaleConfiguration,
    kbqSiblingPopupProvider,
    KbqTestId
} from '@koobiq/components/core';
import { KBQ_POPOVER_FOCUS_TRAP_PROVIDERS, KbqPopoverComponent, KbqPopoverTrigger } from './popover.component';

/**
 * Overrides the question of every confirmation popover in the injector scope. Takes precedence over the
 * locale, but not over the `kbqPopoverConfirmText` input.
 */
export const KBQ_POPOVER_CONFIRM_TEXT = new InjectionToken<string>('KbqPopoverConfirmText');

/**
 * Overrides the confirm-button caption of every confirmation popover in the injector scope. Takes precedence
 * over the locale, but not over the `kbqPopoverConfirmButtonText` input.
 */
export const KBQ_POPOVER_CONFIRM_BUTTON_TEXT = new InjectionToken<string>('KbqPopoverConfirmButtonText');

@Component({
    selector: 'kbq-popover-confirm-component',
    imports: [
        CdkTrapFocus,
        KbqButtonModule,
        KbqTestId
    ],
    templateUrl: './popover-confirm.component.html',
    styleUrls: ['./popover.scss', './popover-tokens.scss'],
    // Repeated rather than inherited: Angular copies `providers` to a subclass only when that subclass has
    // no decorator of its own.
    providers: KBQ_POPOVER_FOCUS_TRAP_PROVIDERS,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    preserveWhitespaces: false
})
export class KbqPopoverConfirmComponent extends KbqPopoverComponent {
    private readonly focusMonitor = inject(FocusMonitor);

    private readonly confirmButtonTextState = signal<string>(undefined!);
    private readonly confirmTextState = signal<string>(undefined!);

    /**
     * Emits when the confirm button is pressed. Internal channel between the panel and its trigger — consume
     * the trigger's `confirm` output instead.
     *
     * @docs-private
     */
    readonly onConfirm = new Subject<void>();

    protected get cancelButtonText(): string | undefined {
        return this.trigger instanceof KbqPopoverConfirmTrigger ? this.trigger.cancelButtonText() : undefined;
    }

    /** Caption of the confirm button. Written by the trigger. */
    get confirmButtonText(): string {
        return this.confirmButtonTextState();
    }

    set confirmButtonText(value: string) {
        this.confirmButtonTextState.set(value);
    }

    /** Question rendered in the panel. Written by the trigger. */
    get confirmText(): string {
        return this.confirmTextState();
    }

    set confirmText(value: string) {
        this.confirmTextState.set(value);
    }

    protected onCancel(event: MouseEvent): void {
        const trigger = this.trigger;

        if (trigger?.preventClose) return;

        this.onClose();
        if (trigger)
            this.focusMonitor.focusVia(trigger.getNativeElement(), event.detail === 0 ? 'keyboard' : 'program');
    }
}

@Directive({
    selector: '[kbqPopoverConfirm]',
    // Declared again rather than inherited from `KbqPopoverTrigger`: Angular copies `providers` to a subclass
    // only when that subclass has no decorator of its own.
    providers: [kbqSiblingPopupProvider(KbqPopoverConfirmTrigger)],
    host: {
        '[class.kbq-popover_open]': 'isOpen',
        '[attr.aria-expanded]': 'hasClickTrigger ? isOpen : null',
        '[attr.aria-haspopup]': 'hasClickTrigger ? "dialog" : null',
        '[attr.aria-controls]': 'hasClickTrigger && isOpen ? panelId : null',
        '(keydown)': 'keydownHandler($event)',
        '(touchend)': 'touchendHandler()'
    },
    exportAs: 'kbqPopoverConfirm'
})
export class KbqPopoverConfirmTrigger extends KbqPopoverTrigger {
    private readonly localeConfiguration = kbqInjectPopoverConfirmLocaleConfiguration();
    private readonly externalConfirmText = inject(KBQ_POPOVER_CONFIRM_TEXT, { optional: true });
    private readonly externalConfirmButtonText = inject(KBQ_POPOVER_CONFIRM_BUTTON_TEXT, { optional: true });

    /** @docs-private */
    readonly confirmTextInput = input<string | undefined>(undefined, { alias: 'kbqPopoverConfirmText' });

    /** @docs-private */
    readonly confirmButtonTextInput = input<string | undefined>(undefined, { alias: 'kbqPopoverConfirmButtonText' });

    /** Caption of the optional cancel button. When present, it receives the initial focus. */
    readonly cancelButtonText = input<string | undefined>(undefined, { alias: 'kbqPopoverConfirmCancelButtonText' });

    /** Emits when the user confirms the action. */
    readonly confirm = output<void>();

    private readonly _confirmText = signal<string | undefined>(undefined);
    private readonly _confirmButtonText = signal<string | undefined>(undefined);

    /** Panel the confirm handler is currently wired to, so it is wired once per attach. */
    private wiredInstance: KbqPopoverConfirmComponent | null = null;

    /**
     * Input (`kbqPopoverConfirmText`) — question rendered in the panel. Falls back to
     * {@link KBQ_POPOVER_CONFIRM_TEXT} and then to the `popoverConfirm` section of the active locale while
     * unset or `undefined`.
     */
    get confirmText(): string {
        return this._confirmText() ?? this.externalConfirmText ?? this.localeConfiguration().confirmText;
    }

    set confirmText(value: string | undefined) {
        this._confirmText.set(value);

        this.updateData();
    }

    /**
     * Input (`kbqPopoverConfirmButtonText`) — caption of the confirm button. Falls back to
     * {@link KBQ_POPOVER_CONFIRM_BUTTON_TEXT} and then to the `popoverConfirm` section of the active locale
     * while unset or `undefined`.
     */
    get confirmButtonText(): string {
        return (
            this._confirmButtonText() ?? this.externalConfirmButtonText ?? this.localeConfiguration().confirmButtonText
        );
    }

    set confirmButtonText(value: string | undefined) {
        this._confirmButtonText.set(value);

        this.updateData();
    }

    constructor() {
        super();

        // The strings are resolved from signals (input, token, locale), so switching the locale while the
        // popover is open has to reach the live panel — `updateData` alone only runs on input writes.
        effect(() => {
            const confirmText = this.confirmText;
            const confirmButtonText = this.confirmButtonText;

            if (!this.instance) return;

            this.instance.confirmText = confirmText;
            this.instance.confirmButtonText = confirmButtonText;
        });
    }

    override ngOnChanges(changes: SimpleChanges): void {
        super.ngOnChanges(changes);

        // A bound input is handed to its member, a bound `undefined` restoring the
        // fallback; unbound, it leaves what code wrote.
        if (changes['confirmTextInput']) {
            this.confirmText = this.confirmTextInput();
        }

        if (changes['confirmButtonTextInput']) {
            this.confirmButtonText = this.confirmButtonTextInput();
        }
    }

    /** @docs-private */
    override updateData() {
        if (!this.instance) {
            return;
        }

        // Before `super.updateData()`, which renders the panel. Untracked as there: the texts follow the inputs and the
        // locale.
        untracked(() => {
            this.instance.confirmButtonText = this.confirmButtonText;
            this.instance.confirmText = this.confirmText;
        });

        super.updateData();

        if (this.wiredInstance !== this.instance) {
            this.wiredInstance = this.instance;

            this.setupButtonEvents();
        }
    }

    /**
     * Subscribes to the panel's confirm button. Called once per attach: the subscription is scoped to the
     * panel, so it dies with it.
     *
     * @docs-private
     */
    setupButtonEvents() {
        this.instance.onConfirm.pipe(takeUntilDestroyed(this.instanceDestroyRef)).subscribe(() => {
            this.confirm.emit();
            this.hide();
        });
    }

    /** @docs-private */
    override getOverlayHandleComponentType() {
        return KbqPopoverConfirmComponent;
    }
}
