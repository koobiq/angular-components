import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { Location } from '@angular/common';
import { type ComponentRef, DestroyRef, inject, Injectable, InjectionToken, Injector, isDevMode } from '@angular/core';
import type { Observable, SubscriptionLike } from 'rxjs';
import { KbqModalComponent } from './modal.component';
import { type ConfirmType, type IModalOptionsForService, KBQ_MODAL_OPTIONS, type ModalOptions } from './modal.type';
import { KbqModalControlService } from './modal-control.service';
import type { KbqModalRef } from './modal-ref.class';

/** Injection token that can be used to access the data that was passed in to a modal. */
export const KBQ_MODAL_DATA = new InjectionToken<unknown>('KbqModalData');

/**
 * A builder used for managing service creating modals
 *
 * @docs-private
 */
export class ModalBuilderForService {
    // Modal ComponentRef, "null" means it has been destroyed
    private modalRef: ComponentRef<KbqModalComponent> | null;
    private overlayRef: OverlayRef;
    private detachFromOpener?: () => void;
    private locationChanges?: SubscriptionLike;

    constructor(
        private readonly overlay: Overlay,
        readonly options: IModalOptionsForService = {},
        private readonly injector: Injector,
        /** Lifetime of the caller. The dialog is destroyed with it. */
        openerDestroyRef: DestroyRef | null = null,
        location: Location | null = null
    ) {
        this.overlayRef = this.overlay.create();
        this.modalRef = this.createModal();
        this.mirrorEmitters(options);

        // Nobody owns the builder, so without this the dialog outlives whatever opened it: it stays
        // painted over the next view, `afterClose` never emits, and the body scroll lock is kept.
        this.detachFromOpener = openerDestroyRef?.onDestroy(() => this.destroyModal());

        // The same backstop for a dialog opened from a longer-lived injector, but through the
        // dialog's own close flow: an overlay disposed on navigation (`disposeOnNavigation`) would
        // destroy the dialog before `afterClose` could emit. `Location` notifies on history
        // navigation only, which is exactly what `disposeOnNavigation` listened to.
        this.locationChanges = location?.subscribe(() => this.modalRef?.instance.destroy());

        this.modalRef.instance.open();
        this.modalRef.instance.kbqAfterClose.subscribe(() => this.destroyModal());
    }

    getInstance(): KbqModalComponent | null {
        return this.modalRef && this.modalRef.instance;
    }

    destroyModal(): void {
        if (this.modalRef) {
            this.detachFromOpener?.();
            this.detachFromOpener = undefined;
            this.locationChanges?.unsubscribe();
            this.locationChanges = undefined;
            this.overlayRef.dispose();
            this.modalRef = null;
        }
    }

    /**
     * Mirrors the caller's emitters onto the dialog's own outputs. The option values themselves
     * reach the dialog through `KBQ_MODAL_OPTIONS`, as the initial values of its inputs — a dialog
     * created by the service has no template bindings to carry them.
     */
    private mirrorEmitters(options: ModalOptions): void {
        if (!this.modalRef) return;

        const { kbqAfterOpen, kbqAfterClose, kbqOnOk, kbqOnCancel } = options;

        // Mirrored, never substituted, so `afterOpen`/`afterClose` on the returned ref keep working
        // and the overlay teardown does not hang off an emitter the caller owns and can complete.
        if (kbqAfterOpen) {
            this.modalRef.instance.kbqAfterOpen.subscribe(() => kbqAfterOpen.emit());
        }

        if (kbqAfterClose) {
            this.modalRef.instance.kbqAfterClose.subscribe((result) => kbqAfterClose.emit(result));
        }

        if (kbqOnOk) {
            this.modalRef.instance.kbqOnOk.subscribe((instance) => kbqOnOk.emit(instance));
        }

        if (kbqOnCancel) {
            this.modalRef.instance.kbqOnCancel.subscribe((instance) => kbqOnCancel.emit(instance));
        }
    }

    // Create component to ApplicationRef
    private createModal(): ComponentRef<KbqModalComponent> {
        this.overlayRef.hostElement.classList.add('kbq-modal-overlay');

        return this.overlayRef.attach(new ComponentPortal(KbqModalComponent, undefined, this.injector));
    }
}

@Injectable({ providedIn: 'root' })
export class KbqModalService {
    private readonly overlay = inject(Overlay);
    private readonly modalControl = inject(KbqModalControlService);
    private readonly location = inject(Location);
    private injector = inject(Injector);

    // Track of the current close modals (we assume invisible is close this time)
    get openModals(): KbqModalRef[] {
        return this.modalControl.openModals;
    }

    get afterAllClose(): Observable<void> {
        return this.modalControl.afterAllClose.asObservable();
    }

    // Closes all of the currently-open dialogs
    closeAll(): void {
        this.modalControl.closeAll();
    }

    /**
     * Opens a dialog. Its lifetime is bound to `options.injector` — the caller's injector when one
     * is passed, the root environment injector otherwise — so destroying the opener closes it.
     */
    create<C, R = unknown>(options: IModalOptionsForService<C> = {}): KbqModalRef<C, R> {
        const parentInjector = options.injector || this.injector;
        const injector = Injector.create({
            parent: parentInjector,
            providers: [
                { provide: KBQ_MODAL_DATA, useValue: options.data },
                // The dialog reads these as the initial values of its inputs. A service-created
                // dialog has no template bindings, so that is the only way in.
                { provide: KBQ_MODAL_OPTIONS, useValue: options }
            ]
        });

        // Read from the caller's injector, not the derived one: `Injector.create` provides a
        // `DestroyRef` of its own, and nothing ever destroys that.
        const openerDestroyRef = parentInjector.get(DestroyRef, null);

        return new ModalBuilderForService(
            this.overlay,
            options,
            injector,
            openerDestroyRef,
            this.location
        ).getInstance()!;
    }

    confirm<C, R = unknown>(
        options: IModalOptionsForService<C> = {},
        confirmType: ConfirmType = 'confirm'
    ): KbqModalRef<C, R> {
        if ('kbqFooter' in options && isDevMode()) {
            // eslint-disable-next-line no-console
            console.warn(`The Confirm-Modal doesn't support "kbqFooter", this property will be ignored.`);
        }

        options.kbqModalType = 'confirm';
        options.kbqClassName = `kbq-confirm kbq-confirm-${confirmType} ${options.kbqClassName || ''}`;

        return this.create<C, R>(options);
    }

    open<C, R = unknown>(options: IModalOptionsForService<C> = {}): KbqModalRef<C, R> {
        options.kbqModalType = 'custom';

        return this.create<C, R>(options);
    }

    success<C, R = unknown>(options: IModalOptionsForService<C> = {}): KbqModalRef<C, R> {
        return this.confirm<C, R>(options, 'success');
    }

    /** Opens a confirm dialog styled for a destructive action — the `warn` confirm type. */
    delete<C, R = unknown>(options: IModalOptionsForService<C> = {}): KbqModalRef<C, R> {
        return this.confirm<C, R>(options, 'warn');
    }
}
