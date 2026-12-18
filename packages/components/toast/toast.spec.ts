import { FocusMonitor } from '@angular/cdk/a11y';
import { ESCAPE } from '@angular/cdk/keycodes';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import {
    type CdkScrollable,
    Overlay,
    OverlayContainer,
    OverlayRef,
    ScrollDispatcher,
    type ScrollStrategy
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
    ApplicationRef,
    ChangeDetectionStrategy,
    Component,
    type ComponentRef,
    DestroyRef,
    ElementRef,
    inject,
    Injectable,
    InjectionToken,
    Injector,
    NgZone,
    PLATFORM_ID,
    type TemplateRef,
    type ValueProvider,
    viewChild
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NEVER, Subject, type Subscription } from 'rxjs';
import type { Mock, MockInstance } from 'vitest';
import { dispatchKeyboardEvent, dispatchMouseEvent, kbqShadowDomOverlayProvider } from '@koobiq/components/core';
import { KbqToolTipModule, KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { KbqToastCloseButton, KbqToastComponent } from './toast.component';
import { KbqToastModule } from './toast.module';
import { KBQ_TOAST_FACTORY, KbqToastContainerComponent, KbqToastService } from './toast.service';
import {
    defaultToastConfig,
    KBQ_TOAST_STACK,
    type KbqToastConfig,
    kbqToastConfigurationProvider,
    KbqToastData,
    type KbqToastOptions,
    KbqToastPosition,
    type KbqToastStack,
    KbqToastStyle
} from './toast.type';

/** Mirrors `CHECK_INTERVAL` in the service: the countdown is driven by a heartbeat of that period. */
const CHECK_INTERVAL = 500;

/** A fresh object per call — the service and the component must never write into the caller's data. */
const createToastData = (overrides: KbqToastData = {}): KbqToastData => ({
    style: KbqToastStyle.Warning,
    title: 'Warning',
    content: 'Message Content',
    closeButton: true,
    ...overrides
});

/**
 * Gives `element` an exit animation that runs until the returned function ends it. jsdom has no Web Animations
 * API, so without one every exit ends right after the render it starts in.
 */
const holdExitAnimation = (element: HTMLElement): (() => void) => {
    let finish!: () => void;
    const finished = new Promise<void>((resolve) => (finish = resolve));

    element.getAnimations = () => [
        { finished, effect: { getComputedTiming: () => ({ endTime: 300 }) } } as unknown as Animation
    ];

    return finish;
};

@Component({
    selector: 'toast-test-button',
    imports: [KbqToastModule],
    template: `
        <button (click)="show()">Show</button>
    `
})
class ToastButtonWrapper {
    readonly toastService = inject(KbqToastService);

    show(): void {
        this.toastService.show(createToastData(), 0);
    }
}

@Component({
    selector: 'toast-template-wrapper',
    imports: [KbqToastModule],
    template: `
        <ng-template #tpl let-data>
            <div>{{ data.title }}</div>
        </ng-template>
    `
})
class ToastTemplateWrapper {
    readonly template = viewChild.required<TemplateRef<unknown>>('tpl');
}

/** Substituted through `KBQ_TOAST_FACTORY`: the service must create this instead of `KbqToastComponent`. */
@Component({
    selector: 'custom-toast',
    template: 'custom',
    changeDetection: ChangeDetectionStrategy.OnPush
})
class CustomToast extends KbqToastComponent {}

/** Not a `KbqToastComponent`, so it carries no numeric `id` for the service to key its stack by. */
@Component({
    selector: 'idless-toast',
    template: 'idless',
    changeDetection: ChangeDetectionStrategy.OnPush
})
class IdlessToast {}

/** Always reports the same numeric `id` to test duplicate-id rejection. */
@Component({
    selector: 'duplicate-id-toast',
    template: '{{ data.title }}',
    changeDetection: ChangeDetectionStrategy.OnPush
})
class DuplicateIdToast extends KbqToastComponent {
    override id = 1;
}

const DETACH_PROBE_TAG = 'toast-detach-probe';

let detachProbeCount = 0;

/** Counts detaches of the subtree it is planted in — jsdom runs the reaction synchronously. */
class DetachProbe extends HTMLElement {
    disconnectedCallback(): void {
        detachProbeCount++;
    }
}

customElements.define(DETACH_PROBE_TAG, DetachProbe);

describe('KbqToastService', () => {
    let service: KbqToastService;
    let appRef: ApplicationRef;
    let focusMonitor: FocusMonitor;
    let overlayContainer: OverlayContainer;
    let overlayContainerElement: HTMLElement;

    /** Renders everything the service has created — the container lives in an overlay, not in a fixture. */
    const render = () => appRef.tick();

    const showRendered = (data: KbqToastData = createToastData(), duration = 0) => {
        const toast = service.show(data, duration);

        render();

        return toast;
    };

    const hostOf = (toast: { ref: { location: ElementRef } }): HTMLElement => toast.ref.location.nativeElement;

    const closeButtonOf = (toast: { ref: { location: ElementRef } }): HTMLButtonElement =>
        hostOf(toast).querySelector<HTMLButtonElement>('[kbq-toast-close-button]')!;

    const containers = () => overlayContainerElement.querySelectorAll('kbq-toast-container');

    /** Releases everything the service scheduled, so that no fake timer survives the spec. */
    const settle = async () => {
        service.ngOnDestroy();
        await vi.runOnlyPendingTimersAsync();
    };

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqToastModule, ToastButtonWrapper, ToastTemplateWrapper]
        });

        service = TestBed.inject(KbqToastService);
        appRef = TestBed.inject(ApplicationRef);
        focusMonitor = TestBed.inject(FocusMonitor);
        overlayContainer = TestBed.inject(OverlayContainer);
        overlayContainerElement = overlayContainer.getContainerElement();
    });

    afterEach(() => {
        service.ngOnDestroy();
        overlayContainer.ngOnDestroy();
        vi.useRealTimers();
    });

    describe('rendering', () => {
        it('renders a toast inside the overlay', () => {
            showRendered();

            expect(service.toasts.length).toBe(1);
            expect(overlayContainerElement.querySelectorAll('kbq-toast').length).toBe(1);
            expect(overlayContainerElement.querySelectorAll('.kbq-toast-overlay').length).toBe(1);
        });

        it('carries the style as a host class', () => {
            const toast = showRendered(createToastData({ style: KbqToastStyle.Warning }));

            expect(hostOf(toast).classList).toContain('kbq-toast_warning');
        });

        it('falls back to the contrast style when none is given', () => {
            const toast = showRendered(createToastData({ style: undefined }));

            expect(hostOf(toast).classList).toContain('kbq-toast_contrast');
        });

        it('renders the default icon of the style', () => {
            const toast = showRendered(createToastData({ style: KbqToastStyle.Warning, icon: true }));

            expect(hostOf(toast).querySelector('.kbq-toast__icon')!.classList).toContain('kbq-triangle-exclamation_16');
        });

        it('renders a custom icon class next to the default glyph', () => {
            const toast = showRendered(
                createToastData({ style: KbqToastStyle.Error, icon: true, iconClass: 'kbq-custom' })
            );

            expect(hostOf(toast).querySelector('.kbq-toast__icon')!.classList).toContain('kbq-custom');
        });

        it('renders only the title when nothing else is given', () => {
            const toast = showRendered(createToastData({ content: undefined, caption: undefined, title: 'Success' }));

            expect(hostOf(toast).querySelector('.kbq-toast__title')!.textContent).toContain('Success');
            expect(hostOf(toast).querySelector('.kbq-toast__content')).toBeNull();
        });

        it('leaves the caller-owned data untouched', () => {
            const data = Object.freeze(createToastData({ style: undefined, icon: undefined, closeButton: undefined }));

            expect(() => showRendered(data)).not.toThrow();
            expect(data.style).toBeUndefined();
            expect(Object.prototype.hasOwnProperty.call(data, 'iconClass')).toBe(false);
        });

        it('shows a toast from a click', () => {
            const fixture = TestBed.createComponent(ToastButtonWrapper);

            fixture.detectChanges();
            fixture.nativeElement.querySelector('button').click();
            fixture.detectChanges();

            expect(overlayContainerElement.querySelectorAll('kbq-toast').length).toBe(1);
        });

        it('renders a toast shown outside change detection on the next scheduled render', async () => {
            showRendered();

            const toast = service.show(createToastData({ title: 'Later' }));

            await appRef.whenStable();

            expect(hostOf(toast).querySelector('.kbq-toast__title')!.textContent).toContain('Later');
        });
    });

    describe('stack order', () => {
        const hosts = () => Array.from(overlayContainerElement.querySelectorAll('kbq-toast'));

        it('appends a new toast below the ones already on screen', () => {
            const first = showRendered();
            const second = showRendered();

            expect(hosts()[0]).toBe(hostOf(first));
            expect(hosts()[1]).toBe(hostOf(second));
        });

        it('puts a new toast above the ones already on screen when `onTop` is set', () => {
            const first = showRendered();
            const second = service.show(createToastData(), 0, true);

            render();

            expect(hosts()[0]).toBe(hostOf(second));
            expect(hosts()[1]).toBe(hostOf(first));
        });
    });

    describe('dismissal', () => {
        it('removes a toast by id', () => {
            const toast = showRendered();

            service.hide(toast.id);

            expect(service.toasts.length).toBe(0);
        });

        it('removes a toast through the close button', async () => {
            vi.useFakeTimers();

            const toast = showRendered();

            closeButtonOf(toast).click();
            // The toast leaves the service synchronously; its element goes once the exit animation, played
            // after the next render, has ended.
            await vi.runOnlyPendingTimersAsync();
            render();

            expect(overlayContainerElement.querySelectorAll('kbq-toast').length).toBe(0);

            await settle();
        });

        it('removes a toast on Escape', () => {
            const toast = showRendered();

            dispatchKeyboardEvent(hostOf(toast), 'keydown', ESCAPE, undefined, 'Escape');

            expect(service.toasts.length).toBe(0);
        });

        it('keeps a sticky toast well past the default duration', async () => {
            vi.useFakeTimers();

            showRendered(createToastData(), 0);

            await vi.advanceTimersByTimeAsync(10000);

            expect(service.toasts.length).toBe(1);
            await settle();
        });

        it('removes a toast once its duration has run out', async () => {
            vi.useFakeTimers();

            showRendered(createToastData(), 3000);

            await vi.advanceTimersByTimeAsync(3000 + CHECK_INTERVAL);

            expect(service.toasts.length).toBe(0);
            await settle();
        });

        it('keeps a long-lived survivor for its own duration after a short toast expires', async () => {
            vi.useFakeTimers();

            showRendered(createToastData(), 1000);
            showRendered(createToastData(), 30000);

            await vi.advanceTimersByTimeAsync(1000 + CHECK_INTERVAL);
            expect(service.toasts.length).toBe(1);

            // Far past the 2000 ms delay the survivor used to be pinned to.
            await vi.advanceTimersByTimeAsync(5000);
            expect(service.toasts.length).toBe(1);

            await settle();
        });

        it('gives a survivor of a manual close at least the configured delay', async () => {
            vi.useFakeTimers();

            const first = showRendered(createToastData(), 5000);

            showRendered(createToastData(), 500);

            service.hide(first.id);

            await vi.advanceTimersByTimeAsync(500 + CHECK_INTERVAL);
            expect(service.toasts.length).toBe(1);

            await vi.advanceTimersByTimeAsync(defaultToastConfig.delay);
            expect(service.toasts.length).toBe(0);

            await settle();
        });
    });

    describe('pause', () => {
        it('pauses the whole stack while one toast is hovered', async () => {
            vi.useFakeTimers();

            const hovered = showRendered(createToastData(), 3000);

            showRendered(createToastData(), 3000);

            dispatchMouseEvent(hostOf(hovered), 'mouseenter');
            await vi.advanceTimersByTimeAsync(10000);

            expect(service.toasts.length).toBe(2);
            await settle();
        });

        it('resumes the countdown once the pointer leaves', async () => {
            vi.useFakeTimers();

            const toast = showRendered(createToastData(), 3000);

            dispatchMouseEvent(hostOf(toast), 'mouseenter');
            await vi.advanceTimersByTimeAsync(5000);
            dispatchMouseEvent(hostOf(toast), 'mouseleave');
            await vi.advanceTimersByTimeAsync(3000 + CHECK_INTERVAL);

            expect(service.toasts.length).toBe(0);
            await settle();
        });

        it('keeps the pause when a sibling is dismissed', async () => {
            vi.useFakeTimers();

            const hovered = showRendered(createToastData(), 3000);
            const sibling = showRendered(createToastData(), 3000);

            dispatchMouseEvent(hostOf(hovered), 'mouseenter');
            service.hide(sibling.id);
            await vi.advanceTimersByTimeAsync(10000);

            expect(service.toasts.length).toBe(1);
            await settle();
        });

        it('pauses the stack while a toast holds the focus', async () => {
            vi.useFakeTimers();

            const toast = showRendered(createToastData(), 3000);

            focusMonitor.focusVia(closeButtonOf(toast), 'keyboard');
            await vi.advanceTimersByTimeAsync(10000);

            expect(service.toasts.length).toBe(1);
            await settle();
        });

        it('reports the hovered toast, and the stack as hovered', () => {
            const toast = showRendered();

            dispatchMouseEvent(hostOf(toast), 'mouseenter');

            expect(toast.ref.instance.hovered()).toBe(true);
            expect(service.hovered()).toBe(true);

            dispatchMouseEvent(hostOf(toast), 'mouseleave');

            expect(toast.ref.instance.hovered()).toBe(false);
            expect(service.hovered()).toBe(false);
        });

        it('reports the focused toast, and the stack as focused', () => {
            const toast = showRendered();

            focusMonitor.focusVia(closeButtonOf(toast), 'keyboard');

            expect(toast.ref.instance.focused()).toBe(true);
            expect(service.focused()).toBe(true);
        });
    });

    describe('read state', () => {
        let read: KbqToastData[];
        let subscription: Subscription;

        beforeEach(() => {
            read = [];
            subscription = service.read.subscribe((data) => {
                if (data) {
                    read.push(data);
                }
            });
        });

        afterEach(() => subscription.unsubscribe());

        it('reports a toast as read when it is closed', () => {
            const data = createToastData();
            const toast = showRendered(data);

            closeButtonOf(toast).click();

            expect(read).toEqual([data]);
        });

        it('reports a toast as read exactly once across repeated hover cycles and a close', async () => {
            vi.useFakeTimers();

            const toast = showRendered();
            const host = hostOf(toast);

            for (let cycle = 0; cycle < 3; cycle++) {
                dispatchMouseEvent(host, 'mouseenter');
                await vi.advanceTimersByTimeAsync(600);
                dispatchMouseEvent(host, 'mouseleave');
            }

            closeButtonOf(toast).click();

            expect(read.length).toBe(1);
            await settle();
        });
    });

    describe('focus', () => {
        it('hands the focus to a surviving toast instead of dropping it on the body', async () => {
            vi.useFakeTimers();

            const survivor = showRendered();
            const closing = showRendered();

            focusMonitor.focusVia(closeButtonOf(closing), 'keyboard');
            await vi.advanceTimersByTimeAsync(0);

            service.hide(closing.id);
            await vi.advanceTimersByTimeAsync(0);

            expect(hostOf(survivor).contains(document.activeElement)).toBe(true);
            await settle();
        });

        it('hands the focus to the adjacent toast rather than the oldest one when `onTop` is set', async () => {
            vi.useFakeTimers();

            // Three toasts, because with two the adjacent one and the oldest one are the same toast.
            const oldest = service.show(createToastData(), 0, true);
            const adjacent = service.show(createToastData(), 0, true);
            const closing = service.show(createToastData(), 0, true);

            render();

            focusMonitor.focusVia(closeButtonOf(closing), 'keyboard');
            await vi.advanceTimersByTimeAsync(0);

            service.hide(closing.id);
            await vi.advanceTimersByTimeAsync(0);

            expect(hostOf(adjacent).contains(document.activeElement)).toBe(true);
            expect(hostOf(oldest).contains(document.activeElement)).toBe(false);
            await settle();
        });
        it('hands the focus back to the trigger when the last toast closes', async () => {
            vi.useFakeTimers();

            const trigger = document.createElement('button');

            document.body.appendChild(trigger);
            trigger.focus();

            const toast = showRendered();

            focusMonitor.focusVia(closeButtonOf(toast), 'keyboard');
            await vi.advanceTimersByTimeAsync(0);

            service.hide(toast.id);
            await vi.advanceTimersByTimeAsync(0);

            expect(document.activeElement).toBe(trigger);

            trigger.remove();
            await settle();
        });

        it('leaves the focus where the browser put it when a toast is dismissed with the mouse', async () => {
            vi.useFakeTimers();

            const survivor = showRendered(createToastData(), 3000);
            const closing = showRendered(createToastData(), 3000);

            // Pressing a button with the mouse focuses it, so a plain click reports a focused toast.
            focusMonitor.focusVia(closeButtonOf(closing), 'mouse');
            await vi.advanceTimersByTimeAsync(0);

            service.hide(closing.id);
            await vi.advanceTimersByTimeAsync(0);

            expect(hostOf(survivor).contains(document.activeElement)).toBe(false);

            // Handing the focus to the survivor would report it as focused and pause the stack for good.
            await vi.advanceTimersByTimeAsync(3000 + CHECK_INTERVAL);
            expect(service.toasts.length).toBe(0);

            await settle();
        });
    });

    describe('templates', () => {
        let template: TemplateRef<unknown>;

        beforeEach(() => {
            const fixture = TestBed.createComponent(ToastTemplateWrapper);

            fixture.detectChanges();
            template = fixture.componentInstance.template();
        });

        it('renders a template shown outside change detection on the next scheduled render', async () => {
            const { ref } = service.showTemplate(createToastData({ title: 'Later' }), template, 0);

            await appRef.whenStable();

            expect(ref.rootNodes[0].textContent).toBe('Later');
        });

        it('passes the toast data as the template context', () => {
            const data = createToastData();
            const { ref } = service.showTemplate(data, template, 0);

            expect(ref.context.$implicit).toBe(data);
        });

        it('removes a template by the returned id', () => {
            const { id } = service.showTemplate(createToastData(), template, 0);

            expect(service.templates.length).toBe(1);

            service.hideTemplate(id);

            expect(service.templates.length).toBe(0);
        });

        it('keeps a template with a zero duration on screen', async () => {
            vi.useFakeTimers();

            service.showTemplate(createToastData(), template, 0);

            await vi.advanceTimersByTimeAsync(10000);

            expect(service.templates.length).toBe(1);
            await settle();
        });

        it('removes a template once its duration has run out', async () => {
            vi.useFakeTimers();

            service.showTemplate(createToastData(), template, 1000);

            await vi.advanceTimersByTimeAsync(1000 + CHECK_INTERVAL);

            expect(service.templates.length).toBe(0);
            await settle();
        });

        it('omits destroyed views from `templates`', () => {
            const { ref } = service.showTemplate(createToastData(), template, 0);

            ref.destroy();

            expect(service.templates.length).toBe(0);
        });

        it('stops the heartbeat and releases the overlay when a view is destroyed from outside', async () => {
            vi.useFakeTimers();

            let ticks = 0;
            const subscription = service.timer.subscribe(() => ticks++);
            const { ref } = service.showTemplate(createToastData(), template, 0);

            // A sticky record is never touched by the countdown, so only a purge can drop it.
            ref.destroy();
            await vi.advanceTimersByTimeAsync(CHECK_INTERVAL);

            const afterPurge = ticks;

            await vi.advanceTimersByTimeAsync(CHECK_INTERVAL * 4);

            expect(ticks).toBe(afterPurge);
            expect(containers().length).toBe(0);

            subscription.unsubscribe();
            await settle();
        });

        it('keeps the container alive while templates are visible', () => {
            const toast = showRendered();

            service.showTemplate(createToastData(), template, 0);
            service.hide(toast.id);

            expect(containers().length).toBe(1);
        });
    });

    describe('overlay lifecycle', () => {
        it('does not take the overlay out of the DOM to put it back on top of itself', async () => {
            vi.useFakeTimers();

            // A foreign overlay, so that the stacking step engages at all: with the toast overlay alone in
            // the container there is nothing for it to be moved past.
            const foreign = document.createElement('div');

            overlayContainerElement.appendChild(foreign);
            showRendered();

            // Planted inside the overlay because a custom element reports its own detach synchronously,
            // which is exactly what re-inserting the wrapper above it does to every live toast: the live
            // region is announced again and the entrance animations restart.
            detachProbeCount = 0;
            overlayContainerElement
                .querySelector('.kbq-toast-overlay')!
                .appendChild(document.createElement(DETACH_PROBE_TAG));

            showRendered();

            expect(detachProbeCount).toBe(0);

            foreign.remove();
            await settle();
        });

        it('keeps the overlay attached until the exit animation has ended', async () => {
            vi.useFakeTimers();

            const toast = showRendered();
            const finishExit = holdExitAnimation(hostOf(toast));

            service.hide(toast.id);
            render();
            expect(containers().length).toBe(1);
            expect(hostOf(toast).classList).toContain('kbq-toast_leaving');

            finishExit();
            await vi.runOnlyPendingTimersAsync();

            expect(containers().length).toBe(0);
        });

        it('detaches the overlay when the ref of a leaving toast is destroyed before its exit ends', async () => {
            vi.useFakeTimers();

            const toast = showRendered();

            holdExitAnimation(hostOf(toast));

            service.hide(toast.id);
            render();
            expect(containers().length).toBe(1);

            // A destroyed view never finishes its exit.
            toast.ref.destroy();
            await vi.runOnlyPendingTimersAsync();

            expect(containers().length).toBe(0);
        });

        it('waits for every exit to end, not only for the one of the toast that emptied the stack', async () => {
            vi.useFakeTimers();

            const first = showRendered();
            const second = showRendered();
            const finishFirstExit = holdExitAnimation(hostOf(first));
            const detach = vi.spyOn(OverlayRef.prototype, 'detach');

            // `first` is still sliding out when `second`, which emptied the stack, is gone.
            service.hide(first.id);
            service.hide(second.id);
            render();
            await vi.advanceTimersByTimeAsync(0);
            expect(hostOf(second).isConnected).toBe(false);
            expect(detach).not.toHaveBeenCalled();

            finishFirstExit();
            await vi.runOnlyPendingTimersAsync();
            expect(detach).toHaveBeenCalled();

            detach.mockRestore();
            await settle();
        });

        it('detaches the overlay at once when a template toast empties the stack', () => {
            const fixture = TestBed.createComponent(ToastTemplateWrapper);

            fixture.detectChanges();

            const { id } = service.showTemplate(createToastData(), fixture.componentInstance.template(), 0);

            service.hideTemplate(id);
            expect(containers().length).toBe(0);
        });

        it('does not accumulate containers across show and hide cycles', async () => {
            vi.useFakeTimers();

            for (let cycle = 0; cycle < 3; cycle++) {
                const toast = showRendered();

                service.hide(toast.id);
                render();
            }

            showRendered();

            expect(containers().length).toBe(1);
            await settle();
        });

        it('disposes the overlay on destroy, so a re-bootstrap does not leak a second container', () => {
            showRendered();
            expect(overlayContainerElement.querySelectorAll('.kbq-toast-overlay').length).toBe(1);

            service.ngOnDestroy();

            expect(overlayContainerElement.querySelectorAll('.kbq-toast-overlay').length).toBe(0);
        });
    });

    describe('stacking above other overlays', () => {
        const toastHost = () => overlayContainerElement.querySelector<HTMLElement>('.kbq-toast-overlay')!;

        const openOverlay = (): OverlayRef => {
            const overlayRef = TestBed.inject(Overlay).create();

            overlayRef.attach(new ComponentPortal(ToastOverlayContent));

            return overlayRef;
        };

        it('moves the stack after an overlay opened after it', () => {
            showRendered();

            const overlayRef = openOverlay();

            showRendered();

            expect(overlayContainerElement.lastElementChild).toBe(toastHost());

            overlayRef.dispose();
        });

        it('moves the stack with moveBefore where the platform has it', () => {
            showRendered();

            const overlayRef = openOverlay();
            const moveBefore = vi.fn((node: Node, child: Node | null) =>
                overlayContainerElement.insertBefore(node, child)
            );

            Object.defineProperty(overlayContainerElement, 'moveBefore', { configurable: true, value: moveBefore });

            showRendered();

            expect(moveBefore).toHaveBeenCalledExactlyOnceWith(toastHost(), null);
            expect(overlayContainerElement.lastElementChild).toBe(toastHost());

            delete (overlayContainerElement as { moveBefore?: unknown }).moveBefore;
            overlayRef.dispose();
        });

        it('carries the progress of the toast animations over a move without moveBefore', () => {
            const settled = showRendered();
            const entering = showRendered();
            const overlayRef = openOverlay();
            const host = toastHost();

            const enterAnimation = (target: HTMLElement, currentTime: number): CSSAnimation =>
                ({
                    animationName: 'kbq-toast-enter',
                    currentTime,
                    effect: { target, getComputedTiming: () => ({ endTime: 150 }) },
                    finish: vi.fn()
                }) as unknown as CSSAnimation;

            const before = [enterAnimation(hostOf(entering), 100)];
            const after = [enterAnimation(hostOf(settled), 0), enterAnimation(hostOf(entering), 0)];

            // Like a browser, the stack put back into the DOM starts the CSS animations of every toast over.
            host.getAnimations = () => (host.nextSibling ? before : after);

            showRendered();

            expect(overlayContainerElement.lastElementChild).toBe(host);
            expect(after[0].finish).toHaveBeenCalled();
            expect(after[1].currentTime).toBe(100);
            expect(after[1].finish).not.toHaveBeenCalled();

            overlayRef.dispose();
        });

        it('resumes an exit transition that the move cancelled without restarting', () => {
            const toast = showRendered();
            const overlayRef = openOverlay();
            const host = toastHost();
            const transition = {
                transitionProperty: 'opacity',
                effect: { target: hostOf(toast) },
                currentTime: 70,
                playState: 'running',
                play: vi.fn()
            };

            host.getAnimations = () => {
                if (host.nextSibling) return [transition as unknown as CSSTransition];

                transition.currentTime = 0;
                transition.playState = 'idle';

                return [];
            };

            showRendered();

            expect(transition.play).toHaveBeenCalledTimes(1);
            expect(transition.currentTime).toBe(70);
            overlayRef.dispose();
        });

        it('removes a leaving toast once the exit animation a move of the stack started over has ended', async () => {
            const toast = showRendered();
            const element = hostOf(toast);
            const timing = { getComputedTiming: () => ({ endTime: 300 }) };
            let cancel!: (reason: unknown) => void;
            let finish!: () => void;
            const cancelled = {
                playState: 'running',
                effect: timing,
                finished: new Promise((_resolve, reject) => (cancel = reject))
            };
            const restarted = {
                playState: 'running',
                effect: timing,
                finished: new Promise<void>((resolve) => (finish = resolve))
            };
            let animations = [cancelled];
            const flush = () => new Promise((resolve) => setTimeout(resolve));

            element.getAnimations = () => animations as unknown as Animation[];

            service.hide(toast.id);
            render();

            // The stack taken out of the DOM and put back cancels the exit animation, and starts it over.
            cancelled.playState = 'idle';
            animations = [restarted];
            cancel(new DOMException('The animation was cancelled.', 'AbortError'));
            await flush();

            expect(element.isConnected).toBe(true);

            restarted.playState = 'finished';
            finish();
            await flush();

            expect(element.isConnected).toBe(false);
        });

        describe('shown as popovers', () => {
            // jsdom has no Popover API, and CDK shows an overlay host as a popover only where `showPopover` exists.
            // Like a browser, the stub keeps the top layer in the order the popovers were shown in, and hides a
            // popover taken out of the DOM. It also displays a shown popover: jsdom never matches `:popover-open`,
            // so its default stylesheet hides every `[popover]`, and nothing inside one could take the focus.
            let topLayer: HTMLElement[];
            let removals: MutationObserver;
            let matches: MockInstance<Element['matches']>;

            const hideRemoved = (records: MutationRecord[]) => {
                for (const { removedNodes } of records) {
                    removedNodes.forEach((node) => (topLayer = topLayer.filter((element) => !node.contains(element))));
                }
            };

            const shown = (): HTMLElement[] => {
                hideRemoved(removals.takeRecords());

                return topLayer;
            };

            beforeEach(() => {
                topLayer = [];
                removals = new MutationObserver(hideRemoved);
                removals.observe(document, { childList: true, subtree: true });

                Object.defineProperty(HTMLElement.prototype, 'showPopover', {
                    configurable: true,
                    value(this: HTMLElement) {
                        if (!shown().includes(this)) topLayer.push(this);

                        this.style.display = 'block';
                    }
                });
                Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
                    configurable: true,
                    value(this: HTMLElement) {
                        topLayer = shown().filter((element) => element !== this);
                        this.style.removeProperty('display');
                    }
                });

                const nativeMatches = Element.prototype.matches;
                const matchesPopoverOpen = function (this: Element, selectors: string): boolean {
                    return selectors === ':popover-open'
                        ? shown().includes(this as HTMLElement)
                        : nativeMatches.call(this, selectors);
                };

                matches = vi.spyOn(Element.prototype, 'matches').mockImplementation(matchesPopoverOpen);
            });

            afterEach(() => {
                matches.mockRestore();
                removals.disconnect();
                delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
                delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
            });

            it('keeps the stack in the top layer and raises it above an overlay opened after it', () => {
                showRendered();

                const overlayRef = openOverlay();

                expect(shown()).toEqual([toastHost(), overlayRef.hostElement]);

                showRendered();

                expect(shown()).toEqual([overlayRef.hostElement, toastHost()]);

                overlayRef.dispose();
            });

            it('keeps the focus inside the stack while raising it', () => {
                const toast = showRendered();
                const overlayRef = openOverlay();

                closeButtonOf(toast).focus();
                showRendered();

                expect(document.activeElement).toBe(closeButtonOf(toast));

                overlayRef.dispose();
            });
        });
    });

    describe('heartbeat', () => {
        it('ticks outside the Angular zone', async () => {
            vi.useFakeTimers();

            let ticks = 0;
            let ticksInsideAngular = 0;
            const subscription = service.timer.subscribe(() => {
                ticks++;

                if (NgZone.isInAngularZone()) {
                    ticksInsideAngular++;
                }
            });

            showRendered();
            await vi.advanceTimersByTimeAsync(CHECK_INTERVAL * 3);

            expect(ticks).toBeGreaterThan(0);
            expect(ticksInsideAngular).toBe(0);

            subscription.unsubscribe();
            await settle();
        });

        it('does not tick while the stack is empty', async () => {
            vi.useFakeTimers();

            let ticks = 0;
            const subscription = service.timer.subscribe(() => ticks++);

            await vi.advanceTimersByTimeAsync(CHECK_INTERVAL * 4);
            expect(ticks).toBe(0);

            showRendered();
            await vi.advanceTimersByTimeAsync(CHECK_INTERVAL);
            expect(ticks).toBe(1);

            subscription.unsubscribe();
            await settle();
        });

        it('leaves no periodic task behind after destroy', async () => {
            vi.useFakeTimers();

            let ticks = 0;
            const subscription = service.timer.subscribe(() => ticks++);

            showRendered();
            await vi.advanceTimersByTimeAsync(CHECK_INTERVAL);

            const before = ticks;

            service.ngOnDestroy();
            await vi.advanceTimersByTimeAsync(CHECK_INTERVAL * 4);

            expect(ticks).toBe(before);
            subscription.unsubscribe();
        });
    });

    describe('accessibility', () => {
        it('announces an error as an alert', () => {
            const toast = showRendered(createToastData({ style: KbqToastStyle.Error }));

            expect(hostOf(toast).getAttribute('role')).toBe('alert');
            expect(hostOf(toast).getAttribute('aria-atomic')).toBe('true');
        });

        it('announces a warning as an alert', () => {
            const toast = showRendered(createToastData({ style: KbqToastStyle.Warning }));

            expect(hostOf(toast).getAttribute('role')).toBe('alert');
        });

        it('announces a neutral message as a status', () => {
            const toast = showRendered(createToastData({ style: KbqToastStyle.Contrast }));

            expect(hostOf(toast).getAttribute('role')).toBe('status');
        });

        it('marks a template toast as a status', () => {
            const fixture = TestBed.createComponent(ToastTemplateWrapper);

            fixture.detectChanges();
            service.showTemplate(createToastData(), fixture.componentInstance.template(), 0);
            render();

            expect(overlayContainerElement.querySelector('[role="status"]')).toBeTruthy();
        });

        it('renders the close button as a named native button', () => {
            const toast = showRendered();
            const closeButton = closeButtonOf(toast);

            expect(closeButton.tagName).toBe('BUTTON');
            expect(closeButton.getAttribute('type')).toBe('button');
            expect(closeButton.getAttribute('aria-label')).toBeTruthy();
        });

        it('hides the decorative status icon from assistive tech', () => {
            const toast = showRendered(createToastData({ icon: true }));

            expect(hostOf(toast).querySelector('.kbq-toast__icon')!.getAttribute('aria-hidden')).toBe('true');
        });

        it('exposes the stack as a labelled region', () => {
            showRendered();

            const container = containers()[0];

            expect(container.getAttribute('role')).toBe('region');
            expect(container.getAttribute('aria-label')).toBeTruthy();
        });

        it('has no axe violations', async () => {
            showRendered(createToastData({ caption: 'Caption' }));

            await expect(overlayContainerElement).toHaveNoViolations();
        });
    });
});

describe('KbqToastService configuration', () => {
    const configure = (config: Partial<KbqToastConfig> = {}): KbqToastService => {
        TestBed.configureTestingModule({
            imports: [KbqToastModule],
            providers: [kbqToastConfigurationProvider(config)]
        });

        return TestBed.inject(KbqToastService);
    };

    const containers = () =>
        TestBed.inject(OverlayContainer).getContainerElement().querySelectorAll('kbq-toast-container');

    afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

    Object.values(KbqToastPosition).forEach((position) => {
        it(`anchors the stack at ${position}`, () => {
            const service = configure({ position });

            service.show(createToastData(), 0);

            expect(containers()[0].classList).toContain(`kbq-toast-container-${position}`);
            service.ngOnDestroy();
        });
    });

    it('drains the stack instead of stranding it when the position moves underneath', () => {
        const provider = kbqToastConfigurationProvider({ position: KbqToastPosition.TOP_RIGHT }) as ValueProvider;

        TestBed.configureTestingModule({
            imports: [KbqToastModule],
            providers: [provider]
        });

        const service = TestBed.inject(KbqToastService);
        const stale = service.show(createToastData(), 0);
        const hide = vi.spyOn(service, 'hide');

        // A provided configuration is a plain object, so a consumer can move the stack while it is live.
        (provider.useValue as KbqToastConfig).position = KbqToastPosition.BOTTOM_LEFT;

        service.show(createToastData(), 0);

        // Disposing the overlay destroys the stale view either way; only the drain reports it as hidden,
        // which is what releases its focus and pause state along with it.
        expect(hide).toHaveBeenCalledWith(stale.id);
        expect(stale.ref.hostView.destroyed).toBe(true);
        expect(service.toasts.length).toBe(1);
        expect(containers().length).toBe(1);
        expect(containers()[0].classList).toContain('kbq-toast-container-bottom-left');

        service.ngOnDestroy();
    });

    it('freezes the shared default configuration', () => {
        expect(Object.isFrozen(defaultToastConfig)).toBe(true);
        expect(Object.isFrozen(defaultToastConfig.indent)).toBe(true);
    });

    it('gives every provider its own indent object', () => {
        const first = kbqToastConfigurationProvider({}) as ValueProvider;
        const second = kbqToastConfigurationProvider({}) as ValueProvider;

        expect(first.useValue.indent).not.toBe(second.useValue.indent);
        expect(first.useValue.indent).not.toBe(defaultToastConfig.indent);
        expect(first.useValue.indent).toEqual(defaultToastConfig.indent);
    });
});

describe('KbqToastComponent on the server', () => {
    it('finishes leaving without reading geometry or writing styles', () => {
        TestBed.configureTestingModule({
            imports: [KbqToastComponent],
            providers: [
                { provide: PLATFORM_ID, useValue: 'server' },
                { provide: KbqToastData, useValue: createToastData() },
                {
                    provide: KBQ_TOAST_STACK,
                    useValue: { read: new Subject(), setHovered: vi.fn(), setFocused: vi.fn() }
                }
            ]
        });

        const fixture = TestBed.createComponent(KbqToastComponent);

        fixture.detectChanges();

        const element = fixture.nativeElement as HTMLElement;
        const height = vi.spyOn(element, 'offsetHeight', 'get');
        const rect = vi.spyOn(element, 'getBoundingClientRect');
        const writeStyle = vi.spyOn(element.style, 'setProperty');
        const done = vi.fn();

        fixture.componentInstance.leave(done);
        fixture.detectChanges();

        expect(height).not.toHaveBeenCalled();
        expect(rect).not.toHaveBeenCalled();
        expect(writeStyle).not.toHaveBeenCalled();
        expect(element.style.getPropertyValue('--kbq-toast-leaving-height')).toBe('');
        expect(done).toHaveBeenCalledTimes(1);
    });
});

describe('KbqToastService factory', () => {
    const configureWithFactory = (componentType: unknown): KbqToastService => {
        TestBed.configureTestingModule({
            imports: [KbqToastModule],
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: componentType }]
        });

        return TestBed.inject(KbqToastService);
    };

    afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

    it('creates the component provided through KBQ_TOAST_FACTORY', () => {
        const service = configureWithFactory(CustomToast);

        service.show(createToastData(), 0);

        expect(service.toasts[0].instance).toBeInstanceOf(CustomToast);
        service.ngOnDestroy();
    });

    it('rejects a factory component that carries no numeric id', () => {
        const service = configureWithFactory(IdlessToast);

        expect(() => service.show(createToastData(), 0)).toThrow(/KBQ_TOAST_FACTORY/);
        service.ngOnDestroy();
    });

    it('leaves nothing rendered behind a rejected factory component', () => {
        const service = configureWithFactory(IdlessToast);
        const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();

        // The component is created before the guard can read its id, so a retry must not stack another one.
        expect(() => service.show(createToastData(), 0)).toThrow();
        expect(() => service.show(createToastData(), 0)).toThrow();

        expect(overlayContainerElement.querySelectorAll('idless-toast').length).toBe(0);
        service.ngOnDestroy();
    });

    it('rejects a duplicate numeric id and removes only the newly created view', () => {
        const service = configureWithFactory(DuplicateIdToast);
        const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();

        const first = service.show(createToastData({ title: 'First' }), 0);

        service.setHovered(first.id, true);

        expect(() => service.show(createToastData({ title: 'Second' }), 0)).toThrow(/duplicate id/);
        expect(service.toasts).toEqual([first.ref]);
        expect(service.hovered()).toBe(true);
        expect(overlayContainerElement.querySelectorAll('duplicate-id-toast').length).toBe(1);

        service.hide(first.id);
        TestBed.inject(ApplicationRef).tick();

        expect(service.toasts).toHaveLength(0);
        expect(overlayContainerElement.querySelectorAll('duplicate-id-toast').length).toBe(0);

        service.ngOnDestroy();
    });
});

@Component({
    selector: 'toast-container-host',
    imports: [KbqToastModule],
    template: `
        <kbq-toast-container />
    `
})
class ToastContainerHost {
    readonly container = viewChild.required(KbqToastContainerComponent);
}

describe('KbqToastContainerComponent hosted by a consumer', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqToastModule, ToastContainerHost]
        });
    });

    it('creates a toast without a stack wired up by hand', () => {
        const fixture = TestBed.createComponent(ToastContainerHost);

        fixture.detectChanges();

        expect(() =>
            fixture.componentInstance.container().createToast(createToastData(), KbqToastComponent, false)
        ).not.toThrow();

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelectorAll('kbq-toast').length).toBe(1);
    });
});

describe('KbqToastService in a Shadow DOM overlay container', () => {
    // Integration smoke test: drives the real `KbqShadowDomOverlayContainer` via `kbqShadowDomOverlayProvider`
    // against a host that owns an open shadow root (emulating a Module Federation micro-frontend). The container's
    // own resolution branches are covered in core/overlay/shadow-dom-overlay-container.spec.ts.
    let service: KbqToastService;
    let overlayContainer: OverlayContainer;
    let shadowHost: HTMLElement;
    let shadowRoot: ShadowRoot;
    let currentHost: HTMLElement | null;

    beforeEach(() => {
        shadowHost = document.createElement('div');
        document.body.appendChild(shadowHost);
        shadowRoot = shadowHost.attachShadow({ mode: 'open' });
        currentHost = shadowHost;

        TestBed.configureTestingModule({
            imports: [KbqToastModule],
            providers: kbqShadowDomOverlayProvider(() => currentHost)
        });

        service = TestBed.inject(KbqToastService);
        overlayContainer = TestBed.inject(OverlayContainer);
    });

    afterEach(() => {
        service.ngOnDestroy();
        overlayContainer.ngOnDestroy();
        shadowHost.remove();
    });

    it('renders the toast inside the shadow root, not in the light DOM', () => {
        service.show(createToastData(), 0);

        // The overlay container itself now lives in the shadow tree...
        expect(overlayContainer.getContainerElement().getRootNode()).toBe(shadowRoot);
        // ...and so does the toast (querying the shadow root finds it, the light-DOM body does not).
        expect(shadowRoot.querySelectorAll('kbq-toast').length).toBe(1);
        expect(document.body.querySelectorAll('kbq-toast').length).toBe(0);
    });

    it('renders the toast in the shadow root of a recreated host', () => {
        service.show(createToastData(), 0);

        expect(shadowRoot.querySelectorAll('kbq-toast').length).toBe(1);

        // The shell removes the root element and mounts a new one; the application (and its injector) lives on.
        shadowHost.remove();
        currentHost = null;

        const secondHost = document.createElement('div');

        document.body.appendChild(secondHost);
        const secondShadowRoot = secondHost.attachShadow({ mode: 'open' });

        currentHost = secondHost;

        service.show(createToastData(), 0);

        // The container moved into the new shadow root, taking the first toast along; the new toast lands there too.
        expect(secondShadowRoot.querySelectorAll('kbq-toast').length).toBe(2);
        expect(document.body.querySelectorAll('kbq-toast').length).toBe(0);

        secondHost.remove();
    });
});

@Component({
    selector: 'toast-tooltip-wrapper',
    imports: [KbqToolTipModule],
    template: `
        <button kbqTooltip="TOOLTIP_CONTENT">Trigger</button>
    `
})
class ToastTooltipWrapper {
    readonly triggerElementRef = viewChild.required(KbqTooltipTrigger, { read: ElementRef });
}

@Component({
    selector: 'toast-overlay-content',
    template: 'OVERLAY_CONTENT'
})
class ToastOverlayContent {}

describe('KbqToastService: stack reflow', () => {
    // `KbqPopUpTrigger` default enter delay (400ms) plus a buffer for the deferred show.
    const tooltipEnterDelay = 410;

    let resized: Subject<ResizeObserverEntry[]>;
    let service: KbqToastService;
    let overlay: Overlay;
    let overlayContainer: OverlayContainer;
    let overlayContainerElement: HTMLElement;
    let scrolled: Mock;
    let scrollSubscription: Subscription;

    beforeEach(() => {
        resized = new Subject<ResizeObserverEntry[]>();

        TestBed.configureTestingModule({
            imports: [KbqToastModule, ToastTooltipWrapper, ToastTemplateWrapper],
            // jsdom performs no layout, so the real observer would never fire, and a check that nothing reaches
            // the scroll dispatcher would pass without a reflow ever happening. Keyed on the container, so that
            // the `kbq-title` directives inside a toast neither share the subject nor count as its observers.
            providers: [
                {
                    provide: SharedResizeObserver,
                    useValue: {
                        observe: (target: Element) =>
                            target.classList.contains('kbq-toast-container') ? resized : NEVER
                    }
                }
            ]
        });

        service = TestBed.inject(KbqToastService);
        overlay = TestBed.inject(Overlay);
        overlayContainer = TestBed.inject(OverlayContainer);
        overlayContainerElement = overlayContainer.getContainerElement();
        // `scrolled(0)` and `CloseScrollStrategy` deliver synchronously, so no flushing is needed.
        scrolled = vi.fn();
        scrollSubscription = TestBed.inject(ScrollDispatcher).scrolled(0).subscribe(scrolled);
    });

    afterEach(() => {
        scrollSubscription.unsubscribe();
        service.ngOnDestroy();
        overlayContainer.ngOnDestroy();
        vi.useRealTimers();
    });

    /** The container registers itself as a scrollable in `ngOnInit`, which needs a change-detection pass to run. */
    const showToast = () => {
        const { id } = service.show(createToastData(), 0);

        TestBed.inject(ApplicationRef).tick();

        return id;
    };

    /** Shows a toast the way a browser reports it: the stack's box changes size. */
    const showToastAndReflow = () => {
        const id = showToast();

        resized.next([]);

        return id;
    };

    /** The strategies only subscribe once the overlay is actually attached. */
    const attachConnectedOverlay = (scrollStrategy: ScrollStrategy): OverlayRef => {
        const overlayRef = overlay.create({
            positionStrategy: overlay
                .position()
                .flexibleConnectedTo(document.body)
                .withPositions([{ originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }]),
            scrollStrategy
        });

        overlayRef.attach(new ComponentPortal(ToastOverlayContent));

        return overlayRef;
    };

    it('does not notify the global ScrollDispatcher when the stack reflows', () => {
        const id = showToastAndReflow();

        // A second toast keeps the stack alive across the removal, so the reflow it causes reaches a container.
        showToastAndReflow();
        service.hide(id);
        TestBed.inject(ApplicationRef).tick();
        resized.next([]);

        expect(overlayContainerElement.querySelectorAll('kbq-toast').length).toBe(1);
        expect(scrolled).not.toHaveBeenCalled();
    });

    it('keeps an overlay with the close-on-scroll strategy attached when a toast appears', () => {
        // Models a third-party overlay (the reported case is a Mosaic popover in a micro-frontend):
        // `CloseScrollStrategy` detaches on any emission that did not originate inside its own overlay.
        const overlayRef = overlay.create({ scrollStrategy: overlay.scrollStrategies.close() });

        overlayRef.attach(new ComponentPortal(ToastOverlayContent));

        showToastAndReflow();

        expect(overlayRef.hasAttached()).toBe(true);

        overlayRef.dispose();
    });

    it('keeps an open tooltip open when a toast appears', async () => {
        vi.useFakeTimers();

        const fixture = TestBed.createComponent(ToastTooltipWrapper);

        fixture.detectChanges();

        dispatchMouseEvent(fixture.componentInstance.triggerElementRef().nativeElement, 'mouseenter');
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(tooltipEnterDelay);
        fixture.detectChanges();
        expect(overlayContainerElement.querySelector('.kbq-tooltip')).toBeTruthy();

        showToastAndReflow();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(overlayContainerElement.querySelector('.kbq-tooltip')).toBeTruthy();

        service.ngOnDestroy();
        await vi.runOnlyPendingTimersAsync();
    });

    it('repositions an overlay anchored to an element when the stack reflows', () => {
        showToast();

        const overlayRef = attachConnectedOverlay(overlay.scrollStrategies.reposition());
        const updatePosition = vi.spyOn(overlayRef, 'updatePosition');

        resized.next([]);

        expect(updatePosition).toHaveBeenCalled();

        overlayRef.dispose();
    });

    it('repositions an anchored overlay that closes on scroll without closing it', () => {
        showToast();

        const overlayRef = attachConnectedOverlay(overlay.scrollStrategies.close());
        const updatePosition = vi.spyOn(overlayRef, 'updatePosition');

        resized.next([]);

        expect(updatePosition).toHaveBeenCalled();
        expect(overlayRef.hasAttached()).toBe(true);

        overlayRef.dispose();
    });

    it('repositions on a reflow caused by a template toast, which is removed without an animation', () => {
        const fixture = TestBed.createComponent(ToastTemplateWrapper);

        fixture.detectChanges();

        // A second toast has to outlive the removal, otherwise the whole overlay — container included —
        // is torn down and there is nothing left to watch the stack.
        showToast();

        const { id } = service.showTemplate({}, fixture.componentInstance.template(), 0);

        TestBed.inject(ApplicationRef).tick();

        const overlayRef = attachConnectedOverlay(overlay.scrollStrategies.reposition());
        const updatePosition = vi.spyOn(overlayRef, 'updatePosition');

        // A template toast has no exit animation to wait for — watching the container's box is what makes
        // this case reposition at all.
        service.hideTemplate(id);
        resized.next([]);

        expect(updatePosition).toHaveBeenCalled();

        overlayRef.dispose();
    });

    it('stops watching the stack once the container is destroyed', () => {
        showToast();

        expect(resized.observed).toBe(true);

        service.ngOnDestroy();

        expect(resized.observed).toBe(false);
    });

    it('keeps the container registered as a scrollable, so a real scroll still reaches the dispatcher', () => {
        showToast();

        const container = overlayContainerElement.querySelector('kbq-toast-container')!;

        container.dispatchEvent(new Event('scroll'));

        expect(scrolled).toHaveBeenCalledTimes(1);
        expect((scrolled.mock.calls[0][0] as CdkScrollable).getElementRef().nativeElement).toBe(container);
    });
});

const CONSUMER_VALUE = new InjectionToken<string>('CONSUMER_VALUE');
const CONTAINER_ONLY_VALUE = new InjectionToken<string>('CONTAINER_ONLY_VALUE');
const NULLABLE_VALUE = new InjectionToken<string | null>('NULLABLE_VALUE');
const BOOLEAN_VALUE = new InjectionToken<boolean>('BOOLEAN_VALUE');
const FAILING_VALUE = new InjectionToken<string>('FAILING_VALUE');
const REQUIRED_MISSING_VALUE = new InjectionToken<string>('REQUIRED_MISSING_VALUE');

@Component({
    selector: 'injector-aware-toast',
    imports: [KbqToastCloseButton],
    template: `
        {{ consumerValue }}|{{ containerValue }}
        <button kbq-toast-close-button type="button" (click)="close()">Close</button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class InjectorAwareToast extends KbqToastComponent {
    readonly consumerValue = inject(CONSUMER_VALUE, { optional: true });
    readonly containerValue = inject(CONTAINER_ONLY_VALUE, { optional: true });
    readonly nullableValue = inject(NULLABLE_VALUE, { optional: true });
    readonly booleanValue = inject(BOOLEAN_VALUE, { optional: true });
    readonly toastDestroyRef = inject(DestroyRef);
    readonly toastElementRef = inject<ElementRef<HTMLElement>>(ElementRef);
}

@Component({
    selector: 'failing-di-toast',
    template: 'failing',
    changeDetection: ChangeDetectionStrategy.OnPush
})
class FailingDiToast extends KbqToastComponent {
    readonly required = inject(REQUIRED_MISSING_VALUE);
}

@Component({
    selector: 'throwing-factory-toast',
    template: 'throwing-factory',
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ThrowingFactoryToast extends KbqToastComponent {
    readonly value = inject(FAILING_VALUE);
}

@Component({
    selector: 'toast-consumer-host',
    template: '',
    providers: [{ provide: CONSUMER_VALUE, useValue: 'from-consumer-element' }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ToastConsumerHost {
    readonly injector = inject(Injector);
    readonly destroyRef = inject(DestroyRef);
    readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    readonly toastService = inject(KbqToastService<InjectorAwareToast>);
}

/** Compile-time compatibility check: subclasses overriding the legacy `show` signature must keep type-checking. */
@Injectable()
class LegacyShowSubclass extends KbqToastService {
    override show(
        data: KbqToastData,
        duration?: number,
        onTop?: boolean
    ): { ref: ComponentRef<KbqToastComponent>; id: number } {
        return super.show(data, duration, onTop);
    }
}

describe('KbqToastService showWithOptions and consumer injector', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('resolves providers from a real consumer element injector and falls back to the container injector', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: InjectorAwareToast }]
        });
        TestBed.overrideComponent(KbqToastContainerComponent, {
            add: { providers: [{ provide: CONTAINER_ONLY_VALUE, useValue: 'from-container' }] }
        });

        const hostFixture = TestBed.createComponent(ToastConsumerHost);

        hostFixture.detectChanges();

        const host = hostFixture.componentInstance;

        // Prove the token is absent from the consumer's injector chain, so only container fallback can supply it.
        expect(host.injector.get(CONTAINER_ONLY_VALUE, null)).toBeNull();

        const { ref } = host.toastService.showWithOptions(createToastData({ title: 'Injected' }), {
            duration: 0,
            injector: host.injector
        });

        TestBed.inject(ApplicationRef).tick();

        expect(ref.instance.consumerValue).toBe('from-consumer-element');
        expect(ref.instance.containerValue).toBe('from-container');
        expect(ref.instance.toastDestroyRef).not.toBe(host.destroyRef);
        expect(ref.instance.toastElementRef.nativeElement).not.toBe(host.elementRef.nativeElement);

        host.toastService.ngOnDestroy();
    });

    it('does not fall back to the container when the consumer injector provides null or false', () => {
        TestBed.configureTestingModule({
            providers: [
                { provide: KBQ_TOAST_FACTORY, useValue: InjectorAwareToast },
                { provide: NULLABLE_VALUE, useValue: 'container-fallback' },
                { provide: BOOLEAN_VALUE, useValue: true }
            ]
        });

        const service = TestBed.inject(KbqToastService<InjectorAwareToast>);
        const consumerInjector = Injector.create({
            providers: [
                { provide: NULLABLE_VALUE, useValue: null },
                { provide: BOOLEAN_VALUE, useValue: false }
            ]
        });

        const { ref } = service.showWithOptions(createToastData(), { duration: 0, injector: consumerInjector });

        expect(ref.instance.nullableValue).toBeNull();
        expect(ref.instance.booleanValue).toBe(false);

        service.ngOnDestroy();
    });

    it('propagates factory exceptions from the consumer injector instead of falling back to the container', () => {
        const factoryError = new Error('consumer-factory-boom');

        TestBed.configureTestingModule({
            providers: [
                { provide: KBQ_TOAST_FACTORY, useValue: ThrowingFactoryToast },
                { provide: FAILING_VALUE, useValue: 'container-fallback' }
            ]
        });

        const service = TestBed.inject(KbqToastService<ThrowingFactoryToast>);
        const consumerInjector = Injector.create({
            providers: [
                {
                    provide: FAILING_VALUE,
                    useFactory: () => {
                        throw factoryError;
                    }
                }
            ]
        });

        expect(() => service.showWithOptions(createToastData(), { duration: 0, injector: consumerInjector })).toThrow(
            factoryError
        );
        expect(service.toasts).toHaveLength(0);

        service.ngOnDestroy();
    });

    it('cannot shadow KbqToastData or KBQ_TOAST_STACK from a consumer injector and closes via the owning stack', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: InjectorAwareToast }]
        });

        const service = TestBed.inject(KbqToastService<InjectorAwareToast>);
        const fakeStack: KbqToastStack = {
            read: new Subject<KbqToastData | null>(),
            hide: vi.fn(),
            setHovered: vi.fn(),
            setFocused: vi.fn()
        };
        const fakeData = createToastData({ title: 'Fake data' });
        const realData = createToastData({ title: 'Real data' });
        const consumerInjector = Injector.create({
            providers: [
                { provide: KbqToastData, useValue: fakeData },
                { provide: KBQ_TOAST_STACK, useValue: fakeStack }
            ]
        });

        const { ref } = service.showWithOptions(realData, { duration: 0, injector: consumerInjector });

        expect(ref.instance.data).toBe(realData);
        expect(service.toasts).toHaveLength(1);

        ref.instance.close();
        TestBed.inject(ApplicationRef).tick();

        expect(fakeStack.hide).not.toHaveBeenCalled();
        expect(service.toasts).toHaveLength(0);

        service.ngOnDestroy();
    });

    it('closes from the correct stack when another toast injector is passed', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: InjectorAwareToast }]
        });

        const rootInjector = TestBed.inject(Injector);
        const serviceA = TestBed.inject(KbqToastService<InjectorAwareToast>);
        const childInjector = Injector.create({
            providers: [KbqToastService],
            parent: rootInjector
        });
        const serviceB = childInjector.get(KbqToastService<InjectorAwareToast>);

        const dataA = createToastData({ title: 'Toast A' });
        const dataB = createToastData({ title: 'Toast B' });

        const toastA = serviceA.show(dataA, 0);
        const toastB = serviceB.showWithOptions(dataB, { duration: 0, injector: toastA.ref.injector });

        expect(toastB.ref.instance.data).toBe(dataB);
        expect(serviceA.toasts).toHaveLength(1);
        expect(serviceB.toasts).toHaveLength(1);

        toastB.ref.instance.close();
        TestBed.inject(ApplicationRef).tick();

        expect(serviceB.toasts).toHaveLength(0);
        expect(serviceA.toasts).toHaveLength(1);

        serviceA.ngOnDestroy();
        serviceB.ngOnDestroy();
        childInjector.destroy();
    });

    it('detaches an empty overlay and records no toast or timer when creation throws a DI error', async () => {
        vi.useFakeTimers();

        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: FailingDiToast }]
        });

        const service = TestBed.inject(KbqToastService<FailingDiToast>);
        const focusMonitor = TestBed.inject(FocusMonitor);
        const monitorSpy = vi.spyOn(focusMonitor, 'monitor');
        const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
        const timerTick = vi.fn();
        const subscription = service.timer.subscribe(timerTick);

        expect(() => service.showWithOptions(createToastData(), { duration: 5000 })).toThrow(/REQUIRED_MISSING_VALUE/);
        expect(service.toasts).toHaveLength(0);
        expect(overlayContainerElement.querySelector('kbq-toast-container')).toBeNull();
        expect(monitorSpy).not.toHaveBeenCalled();

        await vi.advanceTimersByTimeAsync(CHECK_INTERVAL * 3);
        expect(timerTick).not.toHaveBeenCalled();

        subscription.unsubscribe();
        service.ngOnDestroy();
    });

    it('keeps the container attached when a provider catches a failed nested showWithOptions() during creation', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: FailingDiToast }]
        });

        const service = TestBed.inject(KbqToastService<FailingDiToast>);
        const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
        const nestedInjector = Injector.create({
            providers: [
                {
                    provide: REQUIRED_MISSING_VALUE,
                    useFactory: () => {
                        expect(() =>
                            service.showWithOptions(createToastData({ title: 'Inner failed' }), { duration: 0 })
                        ).toThrow(/REQUIRED_MISSING_VALUE/);

                        return 'outer-value';
                    }
                }
            ]
        });

        const { ref } = service.showWithOptions(createToastData({ title: 'Outer' }), {
            duration: 0,
            injector: nestedInjector
        });

        TestBed.inject(ApplicationRef).tick();

        expect(ref.instance.required).toBe('outer-value');
        expect(service.toasts).toHaveLength(1);
        expect(overlayContainerElement.querySelector('kbq-toast-container')).not.toBeNull();
        expect(overlayContainerElement.querySelector('failing-di-toast')).not.toBeNull();

        nestedInjector.destroy();
        service.ngOnDestroy();
    });

    it('rejects a consumer injector belonging to a different Angular application', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: InjectorAwareToast }]
        });

        const service = TestBed.inject(KbqToastService<InjectorAwareToast>);
        const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
        const foreignAppRef = {} as ApplicationRef;
        const foreignInjector = Injector.create({
            providers: [{ provide: ApplicationRef, useValue: foreignAppRef }]
        });

        expect(() => service.showWithOptions(createToastData(), { duration: 0, injector: foreignInjector })).toThrow(
            /same Angular application/
        );
        expect(service.toasts).toHaveLength(0);
        expect(overlayContainerElement.querySelector('kbq-toast-container')).toBeNull();

        foreignInjector.destroy();
        service.ngOnDestroy();
    });

    it('hands keyboard focus to the surviving custom toast when one is closed', async () => {
        vi.useFakeTimers();

        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: InjectorAwareToast }]
        });

        const hostFixture = TestBed.createComponent(ToastConsumerHost);

        hostFixture.detectChanges();

        const host = hostFixture.componentInstance;
        const focusMonitor = TestBed.inject(FocusMonitor);
        const appRef = TestBed.inject(ApplicationRef);

        const first = host.toastService.showWithOptions(createToastData({ title: 'First' }), {
            duration: 0,
            injector: host.injector
        });
        const second = host.toastService.showWithOptions(createToastData({ title: 'Second' }), {
            duration: 0,
            injector: host.injector
        });

        appRef.tick();

        const firstClose = (first.ref.location.nativeElement as HTMLElement).querySelector<HTMLElement>(
            '[kbq-toast-close-button]'
        )!;
        const secondClose = (second.ref.location.nativeElement as HTMLElement).querySelector<HTMLElement>(
            '[kbq-toast-close-button]'
        )!;

        focusMonitor.focusVia(firstClose, 'keyboard');
        await vi.advanceTimersByTimeAsync(0);

        first.ref.instance.close();
        appRef.tick();

        expect(document.activeElement).toBe(secondClose);

        host.toastService.ngOnDestroy();
    });

    it('keeps an existing component stack attached when a subsequent toast fails DI creation', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: FailingDiToast }]
        });

        const service = TestBed.inject(KbqToastService<FailingDiToast>);
        const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
        const validInjector = Injector.create({
            providers: [{ provide: REQUIRED_MISSING_VALUE, useValue: 'present' }]
        });

        service.showWithOptions(createToastData({ title: 'Existing' }), { duration: 0, injector: validInjector });

        expect(() => service.showWithOptions(createToastData({ title: 'Broken' }), { duration: 5000 })).toThrow(
            /REQUIRED_MISSING_VALUE/
        );

        expect(service.toasts).toHaveLength(1);
        expect(overlayContainerElement.querySelector('kbq-toast-container')).not.toBeNull();

        service.ngOnDestroy();
    });

    it('keeps an existing template stack attached when a subsequent toast fails DI creation', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: FailingDiToast }]
        });

        const service = TestBed.inject(KbqToastService<FailingDiToast>);
        const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
        const fixture = TestBed.createComponent(ToastTemplateWrapper);

        fixture.detectChanges();

        service.showTemplate(createToastData({ title: 'Template' }), fixture.componentInstance.template(), 0);

        expect(() => service.showWithOptions(createToastData({ title: 'Broken' }), { duration: 5000 })).toThrow(
            /REQUIRED_MISSING_VALUE/
        );

        expect(service.templates).toHaveLength(1);
        expect(service.toasts).toHaveLength(0);
        expect(overlayContainerElement.querySelector('kbq-toast-container')).not.toBeNull();

        service.ngOnDestroy();
    });

    it('does not destroy the consumer injector when the toast is closed and destroyed', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: KBQ_TOAST_FACTORY, useValue: InjectorAwareToast }]
        });

        const service = TestBed.inject(KbqToastService<InjectorAwareToast>);
        const consumerInjector = Injector.create({
            providers: [{ provide: CONSUMER_VALUE, useValue: 'alive' }]
        });
        const destroySpy = vi.spyOn(consumerInjector, 'destroy');

        const { ref } = service.showWithOptions(createToastData(), { duration: 0, injector: consumerInjector });

        ref.instance.close();
        TestBed.inject(ApplicationRef).tick();

        expect(ref.hostView.destroyed).toBe(true);
        expect(destroySpy).not.toHaveBeenCalled();
        expect(consumerInjector.get(CONSUMER_VALUE)).toBe('alive');

        consumerInjector.destroy();
        service.ngOnDestroy();
    });

    it('preserves positional show(data, undefined, true) and subclass override compatibility', () => {
        TestBed.configureTestingModule({
            providers: [LegacyShowSubclass]
        });

        const service = TestBed.inject(LegacyShowSubclass);
        const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();

        // Compile-time check: Parameters<KbqToastService['show']> remains the 3-tuple positional signature.
        const positionalArgs: Parameters<KbqToastService['show']> = [
            createToastData({ title: 'Top' }),
            undefined,
            true
        ];

        service.show(createToastData({ title: 'First' }), 0);
        service.show(...positionalArgs);
        TestBed.inject(ApplicationRef).tick();

        const titles = [...overlayContainerElement.querySelectorAll('.kbq-toast__title')].map((el) =>
            el.textContent?.trim()
        );

        expect(titles).toEqual(['Top', 'First']);

        service.ngOnDestroy();
    });

    it('respects explicit duration: 0 and onTop: false in showWithOptions when config sets onTop: true', async () => {
        vi.useFakeTimers();

        TestBed.configureTestingModule({
            providers: [kbqToastConfigurationProvider({ duration: 1000, onTop: true })]
        });

        const service = TestBed.inject(KbqToastService);
        const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();

        const options: KbqToastOptions = { duration: 0, onTop: false };

        service.showWithOptions(createToastData({ title: 'First' }), options);
        service.showWithOptions(createToastData({ title: 'Second' }), options);
        TestBed.inject(ApplicationRef).tick();

        const titles = [...overlayContainerElement.querySelectorAll('.kbq-toast__title')].map((el) =>
            el.textContent?.trim()
        );

        // With onTop: false, the second toast appends at the bottom despite config.onTop === true.
        expect(titles).toEqual(['First', 'Second']);

        // With duration: 0, neither toast auto-dismisses even well past config.duration.
        await vi.advanceTimersByTimeAsync(5000);
        TestBed.inject(ApplicationRef).tick();

        expect(service.toasts).toHaveLength(2);

        service.ngOnDestroy();
    });
});
