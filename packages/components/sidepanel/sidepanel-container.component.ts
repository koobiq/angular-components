import { CdkTrapFocus, ConfigurableFocusTrapFactory, FocusTrapFactory } from '@angular/cdk/a11y';
import { BasePortalOutlet, CdkPortalOutlet, type ComponentPortal, type TemplatePortal } from '@angular/cdk/portal';
import {
    afterNextRender,
    type AfterRenderRef,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    type ComponentRef,
    computed,
    ElementRef,
    type EmbeddedViewRef,
    inject,
    InjectionToken,
    Injector,
    type OnDestroy,
    signal,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { type Observable, Subject } from 'rxjs';
import { KBQ_WINDOW, kbqAfterAnimations, kbqAnimationsDisabled } from '@koobiq/components/core';
import {
    type KbqSidepanelAnimationEvent,
    KbqSidepanelAnimationState,
    kbqSidepanelTransformAnimation
} from './sidepanel-animations';
import { KbqSidepanelConfig, KbqSidepanelPosition, KbqSidepanelSize } from './sidepanel-config';
import { kbqSidepanelClampWidth, kbqSidepanelPresetWidth } from './sidepanel-resize';

export const KBQ_SIDEPANEL_WITH_INDENT = new InjectionToken<boolean>('kbq-sidepanel-with-indent');

@Component({
    selector: 'kbq-sidepanel-container',
    imports: [
        CdkPortalOutlet,
        CdkTrapFocus
    ],
    templateUrl: './sidepanel-container.component.html',
    styleUrls: ['./sidepanel.scss', './sidepanel-tokens.scss'],
    // The configurable trap adds an inert strategy that pulls escaping focus back, which the anchor-only
    // default cannot do. Scoped to the container so it does not replace the factory the rest of the
    // application injects.
    providers: [{ provide: FocusTrapFactory, useClass: ConfigurableFocusTrapFactory }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-sidepanel-container kbq-sidepanel-container_shadowed',
        '[class]': 'size',
        '[class.kbq-sidepanel_nested]': 'withIndent',
        '[attr.id]': 'id',
        '[attr.tabindex]': '-1',
        '[attr.role]': '"dialog"',
        '[attr.aria-modal]': 'trapFocus ? "true" : null',
        '[attr.aria-label]': 'sidepanelConfig.ariaLabel ?? null',
        '[attr.aria-labelledby]': 'ariaLabelledBy',
        '[class.kbq-animations-disabled]': 'animationsDisabled',
        '[style.transform]': 'stateTransform()',
        '[style.opacity]': 'stateOpacity()'
    }
})
export class KbqSidepanelContainerComponent extends BasePortalOutlet implements OnDestroy {
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private changeDetectorRef = inject(ChangeDetectorRef);
    private readonly injector = inject(Injector);
    sidepanelConfig = inject(KbqSidepanelConfig);
    private readonly window = inject(KBQ_WINDOW);

    /** The portal outlet inside of this container into which the content will be loaded. */
    readonly portalOutlet = viewChild.required(CdkPortalOutlet);

    private readonly _withIndent = signal(inject(KBQ_SIDEPANEL_WITH_INDENT));

    // A signal: the header reports its title while this view is being checked, which a `markForCheck` would miss.
    private readonly _ariaLabelledBy = signal(this.sidepanelConfig.ariaLabelledBy ?? null);

    /** The transition in progress, ended early by the next one. */
    private pendingTransition?: { state: KbqSidepanelAnimationState; wait: { destroy(): void } };

    /** Transition events held until the render that applies the state, in the order they happened. */
    private readonly unreportedEvents: KbqSidepanelAnimationEvent[] = [];

    /** Reports the held events once the next render is over. */
    private reportAfterRender?: AfterRenderRef;

    /** Whether the component has been destroyed. */
    private destroyed?: boolean;

    /** Whether the sidepanel moves without motion. */
    protected readonly animationsDisabled = kbqAnimationsDisabled();

    /** ID for the container DOM element, assigned by the `KbqSidepanelRef` created along with the container. */
    id = '';

    /**
     * The state of the sidepanel: on screen, closing, or stacked under another one.
     *
     * @docs-private
     */
    readonly animationState = signal<KbqSidepanelAnimationState>(KbqSidepanelAnimationState.Void);

    /**
     * Reports each state transition starting and ending.
     *
     * @docs-private
     */
    readonly animationStateChanged = new Subject<KbqSidepanelAnimationEvent>();

    /** @docs-private */
    protected readonly indentClickEmitter = new Subject<MouseEvent>();

    /**
     * Transform of the panel in its current state.
     *
     * @docs-private
     */
    protected readonly stateTransform = computed((): string | null => {
        const transforms = kbqSidepanelTransformAnimation[this.position];

        switch (this.animationState()) {
            case KbqSidepanelAnimationState.Hidden:
                return transforms.in;
            case KbqSidepanelAnimationState.Visible:
                return transforms.out;
            case KbqSidepanelAnimationState.Lower:
                return transforms.lower;
            case KbqSidepanelAnimationState.BottomPanel:
                return transforms.bottomPanel;
            case KbqSidepanelAnimationState.BecomingNormal:
                return transforms.becomingNormal;
            default:
                return null;
        }
    });

    /**
     * Opacity of the panel in its current state.
     *
     * @docs-private
     */
    protected readonly stateOpacity = computed((): number | null => {
        switch (this.animationState()) {
            case KbqSidepanelAnimationState.Void:
            case KbqSidepanelAnimationState.BottomPanel:
                return 0;
            case KbqSidepanelAnimationState.Hidden:
                return null;
            default:
                return 1;
        }
    });
    readonly width = signal(kbqSidepanelPresetWidth(this.sidepanelConfig.size));
    readonly widthManaged = signal(false);
    readonly widthCommit = new Subject<number>();

    /** Whether the panel exposes the clickable indent strip of the sidepanel stacked underneath it. */
    get withIndent(): boolean {
        return this._withIndent();
    }

    set withIndent(value: boolean) {
        this._withIndent.set(value);
    }

    /**
     * Id of the element naming the sidepanel. Comes from the config, or from `kbq-sidepanel-header`.
     *
     * @docs-private
     */
    get ariaLabelledBy(): string | null {
        return this._ariaLabelledBy();
    }

    /** @docs-private */
    set ariaLabelledBy(value: string | null) {
        this._ariaLabelledBy.set(value);
    }

    /** @docs-private */
    get size(): string {
        return `kbq-sidepanel_${this.sidepanelConfig.size ?? KbqSidepanelSize.Medium}`;
    }

    /**
     * Defaults to `true` in both modalities: it is what moves focus into the panel on open and returns
     * it to the trigger on close, and `CdkTrapFocus` restores focus only when it captured it.
     *
     * @docs-private
     */
    get trapFocusAutoCapture(): boolean {
        return this.sidepanelConfig.trapFocusAutoCapture ?? true;
    }

    /** @docs-private */
    get trapFocus(): boolean {
        return this.sidepanelConfig.trapFocus ?? !!this.sidepanelConfig.hasBackdrop;
    }

    private get position(): KbqSidepanelPosition {
        return this.sidepanelConfig.position ?? KbqSidepanelPosition.Right;
    }

    ngOnDestroy(): void {
        this.destroyed = true;
    }

    useWidth(width: number): void {
        const next = kbqSidepanelClampWidth(
            width,
            this.sidepanelConfig.minWidth ?? 400,
            this.sidepanelConfig.maxWidth ?? 960,
            this.window.innerWidth
        );

        this.widthManaged.set(true);
        this.width.set(next);
        this.widthCommit.next(next);
    }

    /**
     * Gets an observable that emits when the indent has been clicked.
     *
     * @docs-private
     */
    indentClick(): Observable<MouseEvent> {
        return this.indentClickEmitter.asObservable();
    }

    /** Attach a component portal as content to this sidepanel container. */
    attachComponentPortal<T>(portal: ComponentPortal<T>): ComponentRef<T> {
        this.validatePortalAttached();
        this.setPanelClass();

        const componentRef = this.portalOutlet().attachComponentPortal(portal);

        // The portal outlet inserts the attached component's own host element between
        // `.kbq-sidepanel-content` and the header/body/footer, and a plain block there takes the
        // body out of the flex column that makes it scroll.
        (componentRef.location.nativeElement as HTMLElement).classList.add('kbq-sidepanel-content-host');

        return componentRef;
    }

    /** Attach a template portal as content to this sidepanel container. */
    attachTemplatePortal<C>(portal: TemplatePortal<C>): EmbeddedViewRef<C> {
        this.validatePortalAttached();
        this.setPanelClass();

        return this.portalOutlet().attachTemplatePortal(portal);
    }

    /** Begin animation of the sidepanel entrance into view. */
    enter(): void {
        if (this.destroyed) return;

        this.animationState.set(KbqSidepanelAnimationState.Visible);
        this.changeDetectorRef.detectChanges();
        this.startTransition(KbqSidepanelAnimationState.Visible);
    }

    /** Begin animation of the sidepanel exiting from view. */
    exit(): void {
        if (this.destroyed) return;

        this.setAnimationState(KbqSidepanelAnimationState.Hidden);
    }

    /** @docs-private */
    setAnimationState(state: KbqSidepanelAnimationState): void {
        if (this.destroyed) return;

        this.animationState.set(state);
        this.startTransition(state);
    }

    /**
     * Recomputes whether this panel exposes an indent strip, after the stack it belongs to changed.
     *
     * @docs-private
     */
    setWithIndent(withIndent: boolean): void {
        this.withIndent = withIndent;
    }

    /**
     * Names the sidepanel after the title of its header. A name given through the config wins.
     *
     * @docs-private
     */
    setAriaLabelledBy(id: string): void {
        if (this.ariaLabelledBy !== null) return;

        this.ariaLabelledBy = id;
    }

    /**
     * Reports the transition to `state` starting, and ending once its CSS transition has.
     *
     * Both are reported after the render that applies the state, as the animation engine did, and never inside
     * `open()` or `close()`: a subscriber that opens another sidepanel would otherwise do so before the stack the
     * call is changing is complete, and one that subscribes right after the call would miss the start.
     */
    private startTransition(state: KbqSidepanelAnimationState): void {
        const pending = this.pendingTransition;

        if (pending) {
            pending.wait.destroy();
            this.holdEvent({ phaseName: 'done', toState: pending.state });
        }

        this.holdEvent({ phaseName: 'start', toState: state });

        const wait = kbqAfterAnimations(
            () => this.elementRef.nativeElement,
            () => {
                this.pendingTransition = undefined;
                this.unreportedEvents.push({ phaseName: 'done', toState: state });
                this.reportEvents();
            },
            this.injector
        );

        this.pendingTransition = { state, wait };
    }

    private holdEvent(event: KbqSidepanelAnimationEvent): void {
        this.unreportedEvents.push(event);
        this.reportAfterRender ??= afterNextRender(() => this.reportEvents(), { injector: this.injector });
    }

    private reportEvents(): void {
        this.reportAfterRender?.destroy();

        // One at a time: a subscriber that moves the panel again holds more events, which follow in order.
        for (let event = this.unreportedEvents.shift(); event; event = this.unreportedEvents.shift()) {
            this.animationStateChanged.next(event);
        }

        this.reportAfterRender = undefined;
    }

    private setPanelClass() {
        this.elementRef.nativeElement.classList.add(`kbq-sidepanel-container_${this.position}`);
    }

    private validatePortalAttached() {
        if (this.portalOutlet().hasAttached()) {
            throw Error('Attempting to attach sidepanel content after content is already attached');
        }
    }
}
