import { CdkDialogContainer } from '@angular/cdk/dialog';
import { CdkPortalOutlet } from '@angular/cdk/portal';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    InjectionToken,
    Injector,
    type OnDestroy,
    type Provider,
    Renderer2,
    signal,
    ViewEncapsulation
} from '@angular/core';
import { Subject } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    KBQ_TEST_ID_PREFIX,
    type KbqActionsPanelLocaleConfiguration,
    kbqAfterAnimations,
    kbqAnimationsDisabled,
    type KbqDeepPartial,
    kbqLocaleConfigurationOverrideProvider,
    KbqLocaleOverridesDirective,
    kbqResolveTestId,
    KbqTestId,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqDividerModule } from '@koobiq/components/divider';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { KBQ_ACTIONS_PANEL } from './actions-panel.types';
import { KbqActionsPanelConfig } from './actions-panel-config';

/** Localization configuration provider. */
export const KBQ_ACTIONS_PANEL_LOCALE_CONFIGURATION = new InjectionToken<KbqActionsPanelLocaleConfiguration>(
    'KbqActionsPanelLocaleConfiguration',
    { factory: () => ruRULocaleData.actionsPanel }
);

/**
 * Utility provider for `KBQ_ACTIONS_PANEL_LOCALE_CONFIGURATION`. Only the strings you pass are
 * overridden; the rest keep following the active locale.
 */
export const kbqActionsPanelLocaleConfigurationProvider = (
    configuration: KbqDeepPartial<KbqActionsPanelLocaleConfiguration>
): Provider => kbqLocaleConfigurationOverrideProvider('actionsPanel', configuration);

/**
 * Internal container for actions panel content. Open panels through `KbqActionsPanel.open()`, which provides
 * the injector this container needs to close its panel.
 *
 * @docs-private
 */
@Component({
    selector: 'kbq-actions-panel-container',
    imports: [
        CdkPortalOutlet,
        KbqDividerModule,
        KbqButtonModule,
        KbqIconModule,
        KbqToolTipModule,
        KbqTestId
    ],
    template: `
        <div class="kbq-actions-panel-container__content">
            <ng-template cdkPortalOutlet />
        </div>
        @if (!config.disableClose) {
            <kbq-divider class="kbq-actions-panel-container__vertical-divider" [vertical]="true" />
            <button
                type="button"
                class="kbq-actions-panel-container__close-button"
                kbqTestId="actions-panel-close-button"
                color="contrast"
                kbq-button
                [attr.aria-label]="localeConfiguration().closeTooltip"
                [kbqTooltip]="localeConfiguration().closeTooltip"
                [kbqTooltipOffset]="16"
                (click)="close()"
            >
                <i kbq-icon="kbq-circle-xmark_16"></i>
            </button>
        }
    `,
    styleUrls: [
        './actions-panel-tokens.scss',
        './actions-panel-container.scss'
    ],
    // As the parent `CdkDialogContainer`: component content is attached into this view, so on zone.js, where a tick
    // checks the whole application, content on the eager strategy is refreshed only if this view is checked as well.
    // eslint-disable-next-line @angular-eslint/prefer-on-push-component-change-detection
    changeDetection: ChangeDetectionStrategy.Eager,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-actions-panel-container',
        '[attr.data-testid]': 'testId()',
        '[class.kbq-actions-panel-container_rtl]': 'config.direction === "rtl"',
        '[class.kbq-actions-panel-container_visible]': "animationState() === 'visible'",
        '[class.kbq-animations-disabled]': 'animationsDisabled',
        '(keydown.escape)': 'handleEscape($any($event))'
    },
    // Carrier only: the container is created through the overlay, so there is no element for a consumer to
    // bind on, and it lets the container read its strings through `read()`. Unlike the pop-up panels it
    // reaches no ancestor carrier: `KbqActionsPanel` is provided in root, so the container's injector is
    // parented on the root injector unless the caller passes `config.injector` — pass one to scope an
    // override to the panel.
    hostDirectives: [KbqLocaleOverridesDirective]
})
export class KbqActionsPanelContainer extends CdkDialogContainer implements OnDestroy {
    private readonly injector = inject(Injector);
    private readonly testIdPrefix = inject(KBQ_TEST_ID_PREFIX);

    /**
     * Actions panel configuration.
     *
     * @docs-private
     */
    protected readonly config = inject(KbqActionsPanelConfig);
    private readonly actionsPanel = inject(KBQ_ACTIONS_PANEL);
    private readonly renderer = inject(Renderer2);

    /**
     * Actions panel locale configuration.
     *
     * @docs-private
     */
    protected readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'actionsPanel',
        KBQ_ACTIONS_PANEL_LOCALE_CONFIGURATION
    );

    /** The transition in progress, ended early by the next one. */
    private pendingTransition?: { state: 'visible' | 'hidden'; wait: { destroy(): void } };

    /** Whether the actions panel container has been destroyed. */
    private destroyed?: boolean;

    /**
     * Test id of the panel container.
     *
     * @docs-private
     */
    protected readonly testId = computed(() => kbqResolveTestId(this.testIdPrefix(), 'actions-panel-container'));

    /**
     * Whether the actions panel moves without motion.
     *
     * @docs-private
     */
    protected readonly animationsDisabled = kbqAnimationsDisabled({ includeReducedMotion: false });

    /**
     * The state of the actions panel animations.
     *
     * @docs-private
     */
    protected readonly animationState = signal<'void' | 'visible' | 'hidden'>('void');

    /**
     * Emits the state the actions panel has finished moving to.
     *
     * @docs-private
     */
    readonly animationDone = new Subject<'visible' | 'hidden'>();

    override ngOnDestroy() {
        super.ngOnDestroy();
        this.destroyed = true;
    }

    /**
     * Close the actions panel.
     *
     * @docs-private
     */
    protected close(): void {
        this.actionsPanel.close();
    }

    /**
     * Start animation of the actions panel entrance into view.
     *
     * @docs-private
     */
    startOpenAnimation(): void {
        if (!this.destroyed) {
            this.animationState.set('visible');
            this._changeDetectorRef.detectChanges();
            this.waitForAnimation('visible');
        }
    }

    /**
     * Start animation of the actions panel exiting from view.
     *
     * @docs-private
     */
    startCloseAnimation(): void {
        if (!this.destroyed) {
            this.animationState.set('hidden');
            this.waitForAnimation('hidden');
        }
    }

    /**
     * Handles escape key events.
     *
     * @docs-private
     */
    protected handleEscape(event: KeyboardEvent): void {
        // A control inside the panel spent the key closing a popup of its own, such as a tooltip.
        if (event.defaultPrevented || this.config.disableClose) return;

        event.preventDefault();
        this.close();
    }

    /**
     * @docs-private
     */
    protected override _contentAttached(): void {
        this.applyContainerClass();
    }

    private waitForAnimation(state: 'visible' | 'hidden'): void {
        const pending = this.pendingTransition;

        // An entrance cut short by closing still ends, or the panel would never report having opened.
        if (pending) {
            pending.wait.destroy();
            this.pendingTransition = undefined;
            this.animationDone.next(pending.state);
        }

        // A subscriber may have disposed of the panel by now.
        if (this.destroyed) return;

        const wait = kbqAfterAnimations(
            () => this._elementRef.nativeElement,
            () => {
                this.pendingTransition = undefined;

                if (state === 'visible') {
                    this._trapFocus();
                }

                this.animationDone.next(state);
            },
            this.injector
        );

        this.pendingTransition = { state, wait };
    }

    private applyContainerClass(): void {
        const { containerClass } = this.config;

        if (containerClass) {
            if (Array.isArray(containerClass)) {
                containerClass.forEach((cssClass) => this.renderer.addClass(this._elementRef.nativeElement, cssClass));
            } else {
                this.renderer.addClass(this._elementRef.nativeElement, containerClass);
            }
        }
    }
}
