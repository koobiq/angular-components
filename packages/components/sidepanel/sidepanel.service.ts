import { Overlay, OverlayConfig, OverlayContainer, type OverlayRef, type ScrollStrategy } from '@angular/cdk/overlay';
import { ComponentPortal, type ComponentType, TemplatePortal } from '@angular/cdk/portal';
import {
    type ComponentRef,
    inject,
    Injectable,
    InjectionToken,
    Injector,
    isDevMode,
    type OnDestroy,
    type Signal,
    TemplateRef,
    untracked
} from '@angular/core';
import {
    KBQ_HOTKEY_SCOPE,
    KBQ_STATE_STORE,
    KBQ_TEST_ID_PREFIX,
    type KbqStateSavingRef,
    KbqStateSavingService,
    type KbqStateStore
} from '@koobiq/components/core';
import { KbqSidepanelAnimationState } from './sidepanel-animations';
import { KBQ_SIDEPANEL_DATA, KbqSidepanelConfig } from './sidepanel-config';
import { KBQ_SIDEPANEL_WITH_INDENT, KbqSidepanelContainerComponent } from './sidepanel-container.component';
import { KbqSidepanelRef } from './sidepanel-ref';

/** Injection token that can be used to specify default sidepanel options. */
export const KBQ_SIDEPANEL_DEFAULT_OPTIONS = new InjectionToken<KbqSidepanelConfig>('kbq-sidepanel-default-options');

/** The persisted state of a sidepanel — whether it was open, and the width after a resize. */
export interface KbqSidepanelState {
    opened: boolean;
    width?: number;
}

/**
 * Coerces a raw persisted payload into a `KbqSidepanelState`, returning `null` for anything
 * unrecognizable.
 *
 * Web storage is origin-wide and user-writable, so a payload is never trusted — without this, a
 * hand-edited entry would decide whether a sidepanel opens.
 */
const normalizeSidepanelState = (parsed: unknown): KbqSidepanelState | null => {
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

    const { opened, width } = parsed as Partial<KbqSidepanelState>;

    if (typeof opened !== 'boolean') return null;
    if (typeof width !== 'number' || !Number.isFinite(width)) return { opened };

    return { opened, width };
};

/**
 * What `KbqStateSavingService` reports for one persisted sidepanel key.
 *
 * The five components that persist register themselves, and a sidepanel has nothing to register: it is
 * closed exactly when its entry matters, and while open it lives in an overlay with no stable position
 * to be identified by. So the service stands in for it, and `host` stays `null`.
 */
class KbqSidepanelStateSavingRef implements KbqStateSavingRef {
    readonly name = 'kbq-sidepanel';
    readonly host = null;

    /** Persistence is opted into by supplying a `stateSavingKey`, so a tracked key is always enabled. */
    readonly enabled = true;
    state: unknown = null;

    constructor(
        readonly key: string,
        private readonly store: KbqStateStore
    ) {}

    clear(): void {
        this.store.removeState(this.key);
        this.state = null;
    }
}

/** Context of a sidepanel opened from a `TemplateRef`. */
type KbqSidepanelTemplateContext<T, D> = {
    $implicit: D | null | undefined;
    sidepanelRef: KbqSidepanelRef<T>;
};

/** Copies the entries that carry a value, so an unset optional does not overwrite a default with `undefined`. */
const assignDefined = <T extends object>(target: T, source: T | null | undefined): void => {
    if (!source) return;

    for (const key of Object.keys(source) as (keyof T)[]) {
        if (source[key] !== undefined) {
            target[key] = source[key];
        }
    }
};

@Injectable({ providedIn: 'root' })
export class KbqSidepanelService implements OnDestroy {
    private overlay = inject(Overlay);
    private overlayContainer = inject(OverlayContainer);
    private injector = inject(Injector);
    private defaultOptions = inject<KbqSidepanelConfig>(KBQ_SIDEPANEL_DEFAULT_OPTIONS, { optional: true });
    private parentSidepanelService = inject(KbqSidepanelService, { optional: true, skipSelf: true });
    private readonly stateStore = inject(KBQ_STATE_STORE);
    private readonly stateSavingService = inject(KbqStateSavingService);

    /** Sidepanels opened through this very instance, closed when this injector level is destroyed. */
    private readonly openedSidepanelsAtThisLevel: KbqSidepanelRef[] = [];

    /** The shared stack. Only the root-most instance ever holds it; the rest reach it through the getter. */
    private readonly rootOpenedSidepanels: KbqSidepanelRef[] = [];

    /** Sidepanels that hid the rest of the page from assistive technology when they opened. */
    private readonly modalSidepanels = new Set<KbqSidepanelRef>();

    /** Elements outside the overlay container that were hidden from assistive technology, and their previous state. */
    private readonly ariaHiddenElements = new Map<Element, string | null>();

    /**
     * One entry per `stateSavingKey` this service has seen, so `KbqStateSavingService` reports what is
     * stored as claimed. Without it a closed sidepanel's entry has nothing live behind it, and
     * `clearOrphans()` would sweep away exactly what the next visit is meant to restore.
     */
    private readonly stateSavingRefs = new Map<string, KbqSidepanelStateSavingRef>();

    /** Width last committed for a state-saving key, written together with the opened flag. */
    private readonly widthsAtThisLevel = new Map<string, number>();
    private readonly bulkClosedAtThisLevel = new WeakSet<KbqSidepanelRef>();

    /** Keeps track of the currently-open sidepanels. */
    get openedSidepanels(): KbqSidepanelRef[] {
        return this.parentSidepanelService ? this.parentSidepanelService.openedSidepanels : this.rootOpenedSidepanels;
    }

    /** The instance holding the shared stack and the assistive-technology bookkeeping. */
    private get rootService(): KbqSidepanelService {
        return this.parentSidepanelService?.rootService ?? this;
    }

    /**
     * The sidepanels being closed as a group rather than one at a time, whose close is not recorded.
     *
     * Shared up the chain like `openedSidepanels`: `closeAll()` reaches panels another instance opened,
     * and it is that instance's subscription that would record the close.
     */
    private get bulkClosed(): WeakSet<KbqSidepanelRef> {
        return this.parentSidepanelService ? this.parentSidepanelService.bulkClosed : this.bulkClosedAtThisLevel;
    }

    // The opener's close writes from the opener's instance, and `clearSavedState` is often the root's.
    private get widths(): Map<string, number> {
        return this.parentSidepanelService ? this.parentSidepanelService.widths : this.widthsAtThisLevel;
    }

    ngOnDestroy() {
        // Only close the sidepanels opened at this level on destroy,
        // since the parent service may still be active.
        this.closeSidepanels(this.openedSidepanelsAtThisLevel);

        // The bookkeeping is shared, so only the instance that owns it may drop it: a child level going
        // away must not reveal the page under a modal sidepanel opened somewhere else.
        if (this.rootService === this) {
            this.restoreContentForAssistiveTechnology();
        }

        this.stateSavingRefs.forEach((ref) => this.stateSavingService.unregister(ref));
        this.stateSavingRefs.clear();
    }

    open<T, D = any>(
        componentOrTemplateRef: ComponentType<T> | TemplateRef<T>,
        config?: KbqSidepanelConfig<D>
    ): KbqSidepanelRef<T> {
        // Untracked, as `KbqSidepanelRef.close()`: called from a consumer's `effect()`, the state of the sidepanels
        // already open, read and written on the way, would make the effect run again — and open another sidepanel —
        // as soon as it changes.
        return untracked(() => this.openSidepanel(componentOrTemplateRef, config));
    }

    /** Body of `open()`. */
    private openSidepanel<T, D>(
        componentOrTemplateRef: ComponentType<T> | TemplateRef<T>,
        config: KbqSidepanelConfig<D> | undefined
    ): KbqSidepanelRef<T> {
        const fullConfig = new KbqSidepanelConfig<D>();

        assignDefined(fullConfig, this.defaultOptions);
        assignDefined(fullConfig, config);

        if (fullConfig.id && this.getSidepanelById(fullConfig.id)) {
            throw Error(`Sidepanel with id "${fullConfig.id}" exists already. The sidepanel id must be unique.`);
        }

        if (isDevMode() && fullConfig.stateSavingKey && this.isStateSavingKeyInUse(fullConfig.stateSavingKey)) {
            // eslint-disable-next-line no-console
            console.warn(
                `kbq-sidepanel: another open sidepanel already persists under the state saving key ` +
                    `"${fullConfig.stateSavingKey}". They share one entry, so closing either records the ` +
                    'panel as closed. Give each one its own key.'
            );
        }

        const overlayRef = this.createOverlay(fullConfig);
        const container = this.attachContainer(overlayRef, fullConfig);
        const ref = new KbqSidepanelRef<T>(container, overlayRef, fullConfig);

        if (componentOrTemplateRef instanceof TemplateRef) {
            container.attachTemplatePortal(
                new TemplatePortal<KbqSidepanelTemplateContext<T, D>>(
                    componentOrTemplateRef as TemplateRef<KbqSidepanelTemplateContext<T, D>>,
                    null!,
                    { $implicit: fullConfig.data, sidepanelRef: ref },
                    this.createInjector(fullConfig, ref, container)
                )
            );
        } else {
            const portal = new ComponentPortal(
                componentOrTemplateRef,
                undefined,
                this.createInjector(fullConfig, ref, container)
            );
            const contentRef = container.attachComponentPortal(portal);

            ref.instance = contentRef.instance;
        }

        this.openedSidepanels.push(ref);
        this.openedSidepanelsAtThisLevel.push(ref);
        // The panel that was on top until now has to give the strip up, or the stack shows one per level.
        this.updateIndents(fullConfig);

        if (container.trapFocus) {
            this.rootService.hideContentFromAssistiveTechnology(ref);
        }

        ref.beforeClosed().subscribe(() => this.updateAnimationState(ref));
        ref.afterClosed().subscribe(() => {
            this.removeOpenSidepanel(ref);

            // A group close is the owner going away rather than a decision to close this panel, and
            // keeping the flag is what lets the next visit bring the panel back.
            if (!this.bulkClosed.has(ref)) {
                this.writeState(fullConfig.stateSavingKey, false);
            }
        });

        if (fullConfig.resizable && fullConfig.stateSavingKey && this.stateSavingService.isEnabled()) {
            const saved = normalizeSidepanelState(this.stateStore.getState(fullConfig.stateSavingKey));

            if (typeof saved?.width === 'number') {
                container.useWidth(saved.width);
                this.rememberWidth(fullConfig.stateSavingKey, container.width());
            } else {
                this.widths.delete(fullConfig.stateSavingKey);
            }
        } else if (fullConfig.stateSavingKey) {
            this.widths.delete(fullConfig.stateSavingKey);
        }

        container.widthCommit.subscribe((width) => {
            if (!fullConfig.resizable) return;

            this.rememberWidth(fullConfig.stateSavingKey, width);
            this.writeState(fullConfig.stateSavingKey, true);
        });

        this.writeState(fullConfig.stateSavingKey, true);

        container.enter();

        return ref;
    }

    /**
     * Closes all of the currently-open sidepanels.
     *
     * Closing as a group is not recorded — see `wasOpen()`.
     */
    closeAll(): void {
        this.closeSidepanels(this.openedSidepanels);
    }

    /**
     * Whether the sidepanel persisted under `key` was open when it was last recorded, so the
     * application can open it again:
     *
     * ```ts
     * if (sidepanel.wasOpen('filters')) this.openFilters();
     * ```
     *
     * A sidepanel cannot restore itself the way the components that persist do. It exists only while it
     * is open, so at the point the state would be read there is nothing left to read it — and what to
     * reopen is a component class or a `TemplateRef` and its `data`, none of which survives being
     * written to storage. This service keeps the flag; the application keeps the rest.
     *
     * What is recorded is a sidepanel opened and closed on its own. Closing a group — `closeAll()`, or
     * this service being destroyed — leaves the flag alone, so a panel that was open when the page went
     * away comes back whether the page was reloaded or navigated away from.
     *
     * Reading claims the key: from here on `KbqStateSavingService` reports the entry as this service's
     * rather than orphaned. It has to happen on read, because for a sidepanel that is not open this is
     * the only call there is.
     */
    wasOpen(key: string): boolean {
        if (!key || !this.stateSavingService.isEnabled()) return false;

        const state = normalizeSidepanelState(this.stateStore.getState(key));

        this.trackState(key, state);

        return state?.opened ?? false;
    }

    /**
     * Removes what is persisted under `key`.
     *
     * Persistence itself stays on: a sidepanel opened under that key again is recorded again.
     */
    clearSavedState(key: string): void {
        if (!key) return;

        this.stateStore.removeState(key);
        this.widths.delete(key);
        this.stateSavingRefs.get(key)?.clear();
        this.stateSavingService.notify();
    }

    /**
     * Finds an open sidepanel by its id.
     *
     * @param id ID to use when looking up the sidepanel.
     */
    getSidepanelById(id: string): KbqSidepanelRef | undefined {
        return this.openedSidepanels.find((sidepanel) => sidepanel.id === id);
    }

    /**
     * Attaches the sidepanel container component to the overlay.
     */
    private attachContainer(overlayRef: OverlayRef, config: KbqSidepanelConfig): KbqSidepanelContainerComponent {
        const openedSidepanelsWithSamePosition = this.getOpenedSidepanelsWithSamePosition(config);

        const lower = openedSidepanelsWithSamePosition[openedSidepanelsWithSamePosition.length - 1];
        const bottom = openedSidepanelsWithSamePosition[openedSidepanelsWithSamePosition.length - 2];

        this.setAnimationState(lower, KbqSidepanelAnimationState.Lower);
        this.setAnimationState(bottom, KbqSidepanelAnimationState.BottomPanel);

        const customPrefix = config.injector?.get<Signal<string> | undefined>(KBQ_TEST_ID_PREFIX, undefined);
        const testIdPrefix: Signal<string> =
            customPrefix !== undefined ? customPrefix : this.injector.get(KBQ_TEST_ID_PREFIX);

        const injector = Injector.create({
            parent: this.injector,
            providers: [
                { provide: KbqSidepanelConfig, useValue: config },
                { provide: KBQ_SIDEPANEL_WITH_INDENT, useValue: openedSidepanelsWithSamePosition.length >= 1 },
                // The container carries library chrome around the content, so it follows the prefix
                // the content gets from `config.injector`, not only the service's root one.
                { provide: KBQ_TEST_ID_PREFIX, useValue: testIdPrefix }
            ]
        });

        const containerPortal = new ComponentPortal(KbqSidepanelContainerComponent, undefined, injector);
        const containerRef: ComponentRef<KbqSidepanelContainerComponent> = overlayRef.attach(containerPortal);

        return containerRef.instance;
    }

    /**
     * Creates a custom injector to be used inside the sidepanel. This allows a component loaded inside
     * of a sidepanel to close itself and, optionally, to return a value.
     *
     * @param config Config object that is used to construct the sidepanel.
     * @param sidepanelRef Reference to the sidepanel.
     * @param sidepanelContainer Sidepanel container element that wraps all of the contents.
     * @returns The custom injector that can be used inside the sidepanel.
     */
    private createInjector<T>(
        config: KbqSidepanelConfig,
        sidepanelRef: KbqSidepanelRef<T>,
        sidepanelContainer: KbqSidepanelContainerComponent
    ): Injector {
        // The KbqSidepanelContainerComponent is injected in the portal as the KbqSidepanelContainerComponent and
        // the sidepanel's content are created out of the same ViewContainerRef and as such, are siblings for injector
        // purposes. To allow the hierarchy that is expected, the KbqSidepanelContainerComponent is explicitly
        // added to the injection tokens.

        return Injector.create({
            parent: config.injector ?? this.injector,
            providers: [
                { provide: KbqSidepanelContainerComponent, useValue: sidepanelContainer },
                { provide: KBQ_SIDEPANEL_DATA, useValue: config.data },
                { provide: KbqSidepanelRef, useValue: sidepanelRef },
                ...(config.hasBackdrop !== false
                    ? [{ provide: KBQ_HOTKEY_SCOPE, useValue: sidepanelContainer.hotkeyScope }]
                    : [])
            ]
        });
    }

    /**
     * Creates a new overlay and places it in the correct location.
     *
     * @param config The user-specified sidepanel config.
     */
    private createOverlay(config: KbqSidepanelConfig): OverlayRef {
        const overlayConfig = new OverlayConfig({
            hasBackdrop: config.hasBackdrop,
            backdropClass: '',
            maxWidth: '100%',
            panelClass: config.overlayPanelClass,
            scrollStrategy: this.resolveScrollStrategy(config),
            positionStrategy: this.overlay.position().global()
        });

        return this.overlay.create(overlayConfig);
    }

    /**
     * `block()` pins the document with `position: fixed`, which is exactly what the non-modal mode
     * promises not to do, so only a backdropped sidepanel gets it.
     */
    private resolveScrollStrategy(config: KbqSidepanelConfig): ScrollStrategy {
        if (config.scrollStrategy) return config.scrollStrategy();

        return config.hasBackdrop ? this.overlay.scrollStrategies.block() : this.overlay.scrollStrategies.reposition();
    }

    /**
     * `BlockScrollStrategy` refuses to engage while the page is already blocked, so in a stack the block
     * belongs to the bottom-most backdropped sidepanel and has to be handed over when that one closes.
     *
     * @param closedIndex Index the closed sidepanel held in the stack, before it was removed.
     */
    private restoreScrollBlock(closedConfig: KbqSidepanelConfig, closedIndex: number) {
        if (!closedConfig.hasBackdrop) return;

        const owner = this.openedSidepanels.find(({ config }) => config.hasBackdrop);

        // A backdropped sidepanel that was already below the closed one still holds the block. Re-applying
        // the strategy there would release and re-take the page, scrolling it twice for nothing.
        if (!owner || this.openedSidepanels.indexOf(owner) < closedIndex) return;

        owner.overlayRef.updateScrollStrategy(this.resolveScrollStrategy(owner.config));
    }

    private closeSidepanels(sidepanels: KbqSidepanelRef[]) {
        // `reverse()` mutates, and this is called with the live stack.
        [...sidepanels].reverse().forEach((sidepanelRef: KbqSidepanelRef) => {
            // Teardown bypasses the guard: a panel whose owner is being destroyed must not stay
            // open, and a vetoed `beforeClosed` would otherwise never fire, losing the mark.
            this.bulkClosed.add(sidepanelRef);
            sidepanelRef.requestClose('programmatic', undefined, true);
        });
    }

    /** Whether an already-open sidepanel persists under this key. */
    private isStateSavingKeyInUse(key: string): boolean {
        return this.openedSidepanels.some((ref) => ref.config.stateSavingKey === key);
    }

    private rememberWidth(key: string | undefined, width: number): void {
        if (!key) return;

        this.widths.set(key, width);
    }

    /** Records whether the sidepanel persisting under `key` is open. A sidepanel without a key is not. */
    private writeState(key: string | undefined, opened: boolean): void {
        if (!key || !this.stateSavingService.isEnabled()) return;

        const width = this.widths.get(key);
        const state: KbqSidepanelState = width === undefined ? { opened } : { opened, width };

        this.stateStore.setState(key, state);
        this.trackState(key, state);

        // The write does not go through `KbqStateSavingService`, so it would otherwise go unreported.
        this.stateSavingService.notify();
    }

    /** Reports the key to `KbqStateSavingService`, registering it the first time it is seen. */
    private trackState(key: string, state: KbqSidepanelState | null): void {
        let ref = this.stateSavingRefs.get(key);

        if (!ref) {
            ref = new KbqSidepanelStateSavingRef(key, this.stateStore);

            this.stateSavingRefs.set(key, ref);
            this.stateSavingService.register(ref);
        }

        ref.state = state;
    }

    private getOpenedSidepanelsWithSamePosition(config: KbqSidepanelConfig): KbqSidepanelRef[] {
        return this.openedSidepanels.filter((sidepanelRef) => sidepanelRef.config.position === config.position);
    }

    private updateAnimationState(sidepanelRef: KbqSidepanelRef) {
        const index = this.openedSidepanels.indexOf(sidepanelRef);

        // only allow animations if ref is last element in sidepanels list
        if (index === -1 || index !== this.openedSidepanels.length - 1) return;

        const [lower, bottom] = this.getLowerSidepanelsWithSamePosition(sidepanelRef.config);

        this.setAnimationState(lower, KbqSidepanelAnimationState.BecomingNormal);
        this.setAnimationState(bottom, KbqSidepanelAnimationState.Lower);
    }

    /**
     * Moves a sidepanel into `state`, unless it is closing already.
     *
     * The exit animation is what disposes the overlay, so interrupting it with another state leaves the
     * sidepanel in the DOM and in `openedSidepanels` for good — which is what closing a stack of them as
     * a group used to do to the panels underneath.
     */
    private setAnimationState(sidepanelRef: KbqSidepanelRef | undefined, state: KbqSidepanelAnimationState): void {
        const containerInstance = sidepanelRef?.containerInstance;

        if (!containerInstance || containerInstance.animationState() === KbqSidepanelAnimationState.Hidden) return;

        containerInstance.setAnimationState(state);
    }

    /**
     * Removes a sidepanel from the array of open sidepanels.
     *
     * @param sidepanelRef Sidepanel to be removed.
     */
    private removeOpenSidepanel(sidepanelRef: KbqSidepanelRef) {
        const levelIndex = this.openedSidepanelsAtThisLevel.indexOf(sidepanelRef);

        if (levelIndex > -1) {
            this.openedSidepanelsAtThisLevel.splice(levelIndex, 1);
        }

        const index = this.openedSidepanels.indexOf(sidepanelRef);

        if (index > -1) {
            const [lower] = this.getLowerSidepanelsWithSamePosition(sidepanelRef.config);

            this.setAnimationState(lower, KbqSidepanelAnimationState.Visible);

            this.openedSidepanels.splice(index, 1);
            this.updateIndents(sidepanelRef.config);
            this.restoreScrollBlock(sidepanelRef.config, index);
        }

        this.rootService.revealContentForAssistiveTechnology(sidepanelRef);
    }

    /**
     * Only the top sidepanel of a position stack carries the indent, however deep the stack is — the strip
     * is what reveals the panel underneath, and one per level is the visual noise the docs rule out.
     *
     * The flag belongs to the stack rather than to the panel that had one when it opened, so it is
     * recomputed on both ends: opening demotes the panel that was on top, and closing a *lower* sidepanel
     * would otherwise leave the top one exposing a strip of a panel that is no longer there.
     */
    private updateIndents(config: KbqSidepanelConfig) {
        const stack = this.getOpenedSidepanelsWithSamePosition(config);

        stack.forEach((sidepanelRef, index) =>
            sidepanelRef.containerInstance.setWithIndent(stack.length > 1 && index === stack.length - 1)
        );
    }

    /**
     * A focus trap constrains Tab, not the virtual cursor, so everything outside the overlay stays
     * reachable to a screen reader while a modal sidepanel is open unless it is hidden explicitly.
     */
    private hideContentFromAssistiveTechnology(sidepanelRef: KbqSidepanelRef) {
        const firstModal = this.modalSidepanels.size === 0;

        this.modalSidepanels.add(sidepanelRef);

        if (!firstModal) return;

        const overlayContainerElement = this.overlayContainer.getContainerElement();
        const siblings = overlayContainerElement.parentElement?.children;

        if (!siblings) return;

        for (const sibling of Array.from(siblings)) {
            if (
                sibling === overlayContainerElement ||
                sibling.nodeName === 'SCRIPT' ||
                sibling.nodeName === 'STYLE' ||
                sibling.hasAttribute('aria-live')
            ) {
                continue;
            }

            this.ariaHiddenElements.set(sibling, sibling.getAttribute('aria-hidden'));
            sibling.setAttribute('aria-hidden', 'true');
        }
    }

    private revealContentForAssistiveTechnology(sidepanelRef: KbqSidepanelRef) {
        this.modalSidepanels.delete(sidepanelRef);

        if (this.modalSidepanels.size === 0) {
            this.restoreContentForAssistiveTechnology();
        }
    }

    private restoreContentForAssistiveTechnology() {
        this.ariaHiddenElements.forEach((previousValue, element) => {
            if (previousValue === null) {
                element.removeAttribute('aria-hidden');
            } else {
                element.setAttribute('aria-hidden', previousValue);
            }
        });

        this.ariaHiddenElements.clear();
        this.modalSidepanels.clear();
    }

    private getLowerSidepanelsWithSamePosition(config: KbqSidepanelConfig): (KbqSidepanelRef | undefined)[] {
        const openedSidepanelsWithSamePosition = this.getOpenedSidepanelsWithSamePosition(config);

        return [openedSidepanelsWithSamePosition.at(-2), openedSidepanelsWithSamePosition.at(-3)];
    }
}
