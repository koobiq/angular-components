import { _getShadowRoot } from '@angular/cdk/platform';
import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, type Signal, signal, type WritableSignal } from '@angular/core';
import { Subject, type Subscription } from 'rxjs';
import type { KbqModalComponent } from './modal.component';
import { MODAL_ANIMATE_DURATION } from './modal.type';
import type { KbqModalRef } from './modal-ref.class';

interface IRegisteredMeta {
    modalRef: KbqModalRef;
    afterOpenSubscription: Subscription;
    afterCloseSubscription: Subscription;
    beforeCloseSubscription?: Subscription;
}

/** Whether `element` is `ancestor` or inside it, continuing the walk across shadow boundaries. */
const isComposedDescendant = (ancestor: Element, element: Element): boolean => {
    let current: Element | null = element;

    while (current) {
        if (current === ancestor) return true;

        current = current.parentElement ?? _getShadowRoot(current as HTMLElement)?.host ?? null;
    }

    return false;
};

@Injectable({ providedIn: 'root' })
export class KbqModalControlService {
    private parentService = inject(KbqModalControlService, { optional: true, skipSelf: true });
    private readonly document = inject(DOCUMENT);

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    private rootOpenModals: KbqModalRef[] = this.parentService ? null : [];

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    private rootAfterAllClose: Subject<void> = this.parentService ? null : new Subject<void>();

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    private rootRegisteredMetaMap: Map<KbqModalRef, IRegisteredMeta> = this.parentService ? null : new Map();

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    private readonly rootVisibleModals: WritableSignal<KbqModalRef[]> = this.parentService
        ? null
        : signal<KbqModalRef[]>([]);

    // Lazy, so the copy a child-level service never reads costs nothing.
    private readonly rootTopVisibleModal: Signal<KbqModalRef | null> = computed(
        () => this.visibleModals().at(-1) ?? null
    );

    /** Elements this service took out of the accessibility tree while a dialog is shown. */
    private inertedElements: Element[] = [];
    private readonly maskAnimationWaits = new Map<KbqModalRef, () => void>();

    // Track singleton afterAllClose through over the injection tree
    get afterAllClose(): Subject<void> {
        return this.parentService ? this.parentService.afterAllClose : this.rootAfterAllClose;
    }

    // Track singleton openModals array through over the injection tree
    get openModals(): KbqModalRef[] {
        return this.parentService ? this.parentService.openModals : this.rootOpenModals;
    }

    /**
     * Dialogs currently shown, in the order they were shown. Unlike `openModals` this is updated
     * synchronously, before the opening animation, so the body scroll lock and the stacking rules
     * do not lag 300ms behind the dialog they describe.
     */
    get visibleModals(): Signal<readonly KbqModalRef[]> {
        return this.parentService ? this.parentService.visibleModals : this.rootVisibleModals;
    }

    /** The dialog on top of the stack, i.e. the only one assistive technology should reach. */
    get topVisibleModal(): Signal<KbqModalRef | null> {
        return this.parentService ? this.parentService.topVisibleModal : this.rootTopVisibleModal;
    }

    // Registered modal for later usage
    private get registeredMetaMap(): Map<KbqModalRef, IRegisteredMeta> {
        return this.parentService ? this.parentService.registeredMetaMap : this.rootRegisteredMetaMap;
    }

    // Register a modal to listen its open/close
    registerModal(modalRef: KbqModalRef): void {
        if (!this.hasRegistered(modalRef)) {
            const afterOpenSubscription = modalRef.afterOpen.subscribe(() => this.openModals.push(modalRef));
            const afterCloseSubscription = modalRef.afterClose.subscribe(() => this.removeOpenModal(modalRef));

            this.registeredMetaMap.set(modalRef, { modalRef, afterOpenSubscription, afterCloseSubscription });

            this.handleMultipleMasks(modalRef);
        }
    }

    /**
     * Releases everything the registry holds for a dialog, whether or not it was ever shown.
     * `removeOpenModal` only ever runs for a dialog that reached `afterOpen`, so a dialog created
     * and destroyed without being shown — the normal life of a `<kbq-modal>` in a template nobody
     * triggers — would otherwise stay in the root-level map forever.
     */
    deregisterModal(modalRef: KbqModalRef): void {
        this.cancelMaskAnimationWait(modalRef);
        this.setVisible(modalRef, false);
        this.removeOpenModal(modalRef);
    }

    /** Records whether a dialog is shown, synchronously with the visibility change itself. */
    setVisible(modalRef: KbqModalRef, visible: boolean): void {
        if (this.parentService) {
            this.parentService.setVisible(modalRef, visible);

            return;
        }

        const modals = this.rootVisibleModals();
        const index = modals.indexOf(modalRef);

        if (visible) {
            if (index > -1) return;

            this.rootVisibleModals.set([...modals, modalRef]);
        } else {
            if (index === -1) return;

            this.rootVisibleModals.set(modals.filter((modal) => modal !== modalRef));
        }

        this.syncBackgroundInert();
    }

    hasRegistered(modalRef: KbqModalRef): boolean {
        return this.registeredMetaMap.has(modalRef);
    }

    // Close all registered opened modals. Teardown bypasses the guard: dialogs whose owner is
    // going away must not stay open.
    closeAll(): void {
        let i = this.openModals.length;

        while (i--) {
            this.openModals[i]?.destroy();
        }
    }

    /**
     * Takes the page behind the dialog out of the accessibility tree and the tab order.
     *
     * `aria-modal="true"` is enough for modern screen readers, but it is advisory: `inert` is what
     * actually stops the virtual cursor and the pointer from reaching the page underneath. Only
     * body children that do not contain a shown dialog are marked, so every overlay — the dialogs
     * themselves, dropdowns opened inside them, toasts — stays reachable, and so do live regions.
     * Containment is checked across shadow boundaries: a dialog rendered into a shadow root
     * (`kbqShadowDomOverlayProvider`) must not take its own host's ancestors out of the tree.
     */
    private syncBackgroundInert(): void {
        const visible = this.rootVisibleModals();

        if (visible.length) {
            const modalElements = visible.map((modal) => modal.getElement()).filter(Boolean);

            for (const child of Array.from(this.document.body.children)) {
                if (this.inertedElements.includes(child) || child.hasAttribute('inert')) continue;
                if (child.hasAttribute('aria-live') || child.querySelector('[aria-live]')) continue;
                if (modalElements.some((element) => isComposedDescendant(child, element))) continue;

                child.setAttribute('inert', '');
                this.inertedElements.push(child);
            }
        } else {
            this.inertedElements.forEach((element) => element.removeAttribute('inert'));
            this.inertedElements = [];
        }
    }

    private removeOpenModal(modalRef: KbqModalRef): void {
        const index = this.openModals.indexOf(modalRef);

        if (index > -1) {
            this.openModals.splice(index, 1);
        }

        this.unregister(modalRef);

        if (index > -1 && !this.openModals.length) {
            this.afterAllClose.next();
        }
    }

    private unregister(modalRef: KbqModalRef): void {
        const meta = this.registeredMetaMap.get(modalRef);

        if (!meta) return;

        meta.afterOpenSubscription.unsubscribe();
        meta.afterCloseSubscription.unsubscribe();
        meta.beforeCloseSubscription?.unsubscribe();

        this.registeredMetaMap.delete(modalRef);
    }

    private handleMultipleMasks(modalRef: KbqModalRef) {
        const modals = Array.from(this.registeredMetaMap.values()).map((v) => v.modalRef) as KbqModalComponent[];

        if (modals.filter((modal) => modal.kbqVisible()).length > 1) {
            const visibleModalsWithMask = modals
                .splice(0, modals.length - 1)
                .filter((modal) => modal.kbqVisible() && modal.kbqMask());

            // Trigger leave animation on other masks, then disable them after animation completes
            visibleModalsWithMask.forEach((modal) => {
                modal.getInstance().animateMaskTo('leave');
                modal.markForCheck();

                this.afterMaskAnimation(modal, 'leave', () => {
                    modal.getInstance().animateMaskTo(null);
                    modal.getInstance().setMaskEnabled(false);
                    modal.markForCheck();
                });
            });

            // On close, restore other masks with enter animation, then reset animation state after it completes
            const beforeCloseSubscription = modalRef.beforeClose.subscribe(() => {
                // Invariant with respect to the loop below — the dialog being closed is the same
                // one every time round.
                modalRef.getInstance().animateMaskTo('leave');

                this.afterMaskAnimation(modalRef, 'leave', () => {
                    modalRef.getInstance().animateMaskTo(null);
                    modalRef.getInstance().setMaskEnabled(false);
                });

                // A covered modal may close while a newer one remains open. Only restore the mask
                // directly below the topmost dialog; lower masks stay off until they become topmost.
                if (this.topVisibleModal() !== modalRef) return;

                const underlyingModal = this.visibleModals()
                    .filter(
                        (modal) =>
                            modal !== modalRef && modal.getInstance().kbqVisible() && modal.getInstance().kbqMask()
                    )
                    .pop();

                if (!underlyingModal) return;

                underlyingModal.getInstance().setMaskEnabled(true);
                underlyingModal.getInstance().animateMaskTo('enter');

                underlyingModal.markForCheck();

                this.afterMaskAnimation(underlyingModal, 'enter', () => {
                    underlyingModal.getInstance().animateMaskTo(null);
                    underlyingModal.markForCheck();
                });
            });

            const meta = this.registeredMetaMap.get(modalRef);

            // The closure captures a set of sibling dialogs, so it has to die with the registration.
            if (meta) meta.beforeCloseSubscription = beforeCloseSubscription;
        }
    }

    /**
     * Runs `fn` on the matching mask `animationend`, or after the fallback if that event does not arrive.
     * A newer phase cancels the old wait so a stale callback cannot turn off a current mask animation.
     */
    private afterMaskAnimation(modal: KbqModalRef, phase: 'enter' | 'leave', fn: () => void): void {
        this.cancelMaskAnimationWait(modal);

        const mask = modal.getElement().querySelector<HTMLElement>('.kbq-modal-mask');

        if (modal.getInstance().animationsDisabled || !mask) {
            fn();

            return;
        }

        const expectedAnimation = phase === 'enter' ? 'mcFadeIn' : 'mcFadeOut';
        let timeout: ReturnType<typeof setTimeout> | undefined;
        let settled = false;

        const cleanup = () => {
            if (timeout) {
                clearTimeout(timeout);
                timeout = undefined;
            }

            mask.removeEventListener('animationend', onAnimationEnd);

            if (this.maskAnimationWaits.get(modal) === cancel) this.maskAnimationWaits.delete(modal);
        };

        const cancel = () => {
            if (settled) return;

            settled = true;
            cleanup();
        };

        const finish = () => {
            if (settled) return;

            settled = true;
            cleanup();
            fn();
        };

        const onAnimationEnd = (event: AnimationEvent) => {
            if (event.target === mask && event.animationName === expectedAnimation) finish();
        };

        mask.addEventListener('animationend', onAnimationEnd);
        timeout = setTimeout(finish, MODAL_ANIMATE_DURATION);
        this.maskAnimationWaits.set(modal, cancel);
    }

    private cancelMaskAnimationWait(modal: KbqModalRef): void {
        this.maskAnimationWaits.get(modal)?.();
        this.maskAnimationWaits.delete(modal);
    }
}
