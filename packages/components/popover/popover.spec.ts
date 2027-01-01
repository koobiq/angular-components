import { FocusMonitor, FocusTrap, InteractivityChecker } from '@angular/cdk/a11y';
import { coerceElement } from '@angular/cdk/coercion';
import { ENTER, ESCAPE, SPACE } from '@angular/cdk/keycodes';
import {
    type ConnectedOverlayPositionChange,
    type ConnectionPositionPair,
    type FlexibleConnectedPositionStrategy,
    Overlay,
    OverlayContainer,
    OverlayPositionBuilder
} from '@angular/cdk/overlay';
import { DomPortal } from '@angular/cdk/portal';
import { type CdkScrollable, ScrollDispatcher } from '@angular/cdk/scrolling';
import {
    Component,
    type DebugElement,
    effect,
    ElementRef,
    MAX_ANIMATION_TIMEOUT,
    type Provider,
    signal,
    type TemplateRef,
    type Type,
    viewChild
} from '@angular/core';
import { type ComponentFixture, inject, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { filter, Subject } from 'rxjs';
import type { Mock } from 'vitest';
import {
    createKeyboardEvent,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    dispatchTouchEvent,
    enUSLocaleData,
    KBQ_LOCALE_SERVICE,
    KbqActiveSafeArea,
    KbqLocaleService,
    KbqOverlayLayer,
    type KbqOverlayOrigin,
    type KbqPopUpPlacementValues,
    KbqSafeArea,
    type KbqStickToWindowPlacementValues,
    POSITION_TO_CSS_MAP,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqModalService } from '@koobiq/components/modal';
import { KbqToolTipModule, KbqTooltipTrigger } from '@koobiq/components/tooltip';
import {
    defaultHoverLeaveDelay,
    defaultOffsetYWithArrow,
    KbqPopoverComponent,
    KbqPopoverTrigger
} from './popover.component';
import { KbqPopoverModule } from './popover.module';
import {
    KBQ_POPOVER_CONFIRM_BUTTON_TEXT,
    KBQ_POPOVER_CONFIRM_TEXT,
    KbqPopoverConfirmTrigger
} from './popover-confirm.component';

/** `KbqTooltipTrigger` default enter delay (400 ms) plus a buffer for the deferred show. */
const tooltipEnterDelay = 410;

// The modal's own animation timeout, which is internal to its entry point.
const MODAL_ANIMATE_DURATION = 300;

/** An axe audit walks the whole overlay and needs more than the repo-wide 2s default. */
const axeTimeout = 15000;

// Values internal to the core entry point: the 12px arrow times √2, rounded, and two of its position pairs.
const ARROW_BOTTOM_MARGIN_AND_HALF_HEIGHT = 17;
const RIGHT_TOP_POSITION: ConnectionPositionPair = {
    originX: 'end',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'top'
};
const BOTTOM_POSITION: ConnectionPositionPair = {
    originX: 'center',
    originY: 'bottom',
    overlayX: 'center',
    overlayY: 'top'
};

/**
 * Fires the timers that are due, and the zero-delay ones they schedule in turn — a closing action runs
 * through `delay(0)` into the pop-up's own hide timeout. Vitest's fake clock puts a zero-delay timer
 * scheduled from inside another timer 1 ms later, so the clock has to move for the chain to complete.
 */
const runDueTimers = (): Promise<unknown> => vi.advanceTimersByTimeAsync(1);

async function openAndAssertPopover<T>(componentFixture: ComponentFixture<T>, triggerElement: ElementRef) {
    dispatchMouseEvent(coerceElement(triggerElement), 'click');
    await runDueTimers();
    componentFixture.detectChanges();

    const popover = componentFixture.debugElement.query(By.css('.kbq-popover'));

    expect(popover).toBeTruthy();

    return popover;
}

/**
 * Fakes the panel's layout box for `KbqPopUp.updateArrowPosition`: the `offset*` reads are the only layout
 * measurements unaffected by the entrance `scale(...)` transform, which is what the pop-up measures.
 */
function mockPanelLayout(element: HTMLElement, rect: { left: number; top: number; width: number; height: number }) {
    const { left, top, width, height } = rect;

    Object.defineProperties(element, {
        offsetWidth: { configurable: true, value: width },
        offsetHeight: { configurable: true, value: height },
        offsetLeft: { configurable: true, value: left },
        offsetTop: { configurable: true, value: top },
        offsetParent: {
            configurable: true,
            value: { getBoundingClientRect: () => new DOMRect() } as unknown as HTMLElement
        }
    });
}

describe('KbqPopover', () => {
    let fixture: ComponentFixture<PopoverTestComponent>;
    let componentInstance: PopoverTestComponent;
    let debugElement: DebugElement;
    let overlayContainer: OverlayContainer;
    let overlayContainerElement: HTMLElement;

    afterEach(() => vi.useRealTimers());

    const createComponent = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
        TestBed.configureTestingModule({
            imports: [component],
            providers
        });
        const fixture = TestBed.createComponent<T>(component);

        fixture.autoDetectChanges();

        return fixture;
    };

    const readOverlayContainer = () => {
        overlayContainer = TestBed.inject(OverlayContainer);
        overlayContainerElement = overlayContainer.getContainerElement();
    };

    /** Settles the whole closing pipeline: the delayed closing action, the hide timeout and the detach. */
    const settleClose = async <T>(componentFixture: ComponentFixture<T>) => {
        await runDueTimers();
        componentFixture.detectChanges();
        await runDueTimers();
        componentFixture.detectChanges();
    };

    describe('Check test cases', () => {
        beforeEach(() => {
            fixture = createComponent(PopoverTestComponent);
            componentInstance = fixture.componentInstance;
            debugElement = fixture.debugElement;

            readOverlayContainer();
        });

        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('kbqTrigger = hover', async () => {
            vi.useFakeTimers();

            const expectedValue = '_TEST1';
            const triggerElement = componentInstance.test1().nativeElement;

            expect(overlayContainerElement.textContent).not.toEqual(expectedValue);

            dispatchMouseEvent(triggerElement, 'mouseenter');
            await runDueTimers();
            fixture.detectChanges();
            expect(overlayContainerElement.textContent).toEqual(expectedValue);

            // The hover state is tracked by host listeners on the panel component itself, and the synthetic
            // events do not bubble — dispatching on the overlay container would never reach them.
            const panel = overlayContainerElement.querySelector('kbq-popover-component')!;

            dispatchMouseEvent(triggerElement, 'mouseleave');
            fixture.detectChanges();
            dispatchMouseEvent(panel, 'mouseenter');
            fixture.detectChanges();

            // Past both the pending hide and a full watchdog period: the pointer is on the panel, so neither
            // may close it.
            await vi.advanceTimersByTimeAsync(defaultHoverLeaveDelay * 2);
            fixture.detectChanges();
            expect(overlayContainerElement.textContent).toContain(expectedValue);

            // Straight off the panel: the pop-up base hides it one leave delay later, then the panel's own
            // zero-delay hide runs.
            dispatchMouseEvent(panel, 'mouseleave');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(defaultHoverLeaveDelay - 1);
            fixture.detectChanges();
            expect(overlayContainerElement.textContent).toContain(expectedValue);

            await vi.advanceTimersByTimeAsync(1);
            await runDueTimers();
            fixture.detectChanges();

            expect(overlayContainerElement.textContent).not.toEqual(expectedValue);
            expect(triggerElement.classList).not.toContain('kbq-active');
        });

        it('kbqTrigger = manual', async () => {
            vi.useFakeTimers();

            const expectedValue = '_TEST2';
            const triggerElement = componentInstance.test2().nativeElement;

            expect(overlayContainerElement.textContent).not.toEqual(expectedValue);

            componentInstance.popoverVisibility = true;
            await runDueTimers();
            fixture.detectChanges();
            expect(overlayContainerElement.textContent).toEqual(expectedValue);

            componentInstance.popoverVisibility = false;
            fixture.detectChanges();
            await settleClose(fixture);

            expect(overlayContainerElement.textContent).not.toEqual(expectedValue);
            // A manual trigger is not a dialog opener, so it must not advertise one.
            expect(triggerElement.getAttribute('aria-haspopup')).toBeNull();
            expect(triggerElement.getAttribute('aria-expanded')).toBeNull();
        });

        it('kbqTrigger = focus', async () => {
            vi.useFakeTimers();

            const featureKey = '_TEST3';
            const triggerElement = componentInstance.test3().nativeElement;

            dispatchFakeEvent(triggerElement, 'focus');
            fixture.detectChanges();
            expect(overlayContainerElement.textContent).toContain(featureKey);

            dispatchFakeEvent(triggerElement, 'blur');
            await settleClose(fixture);

            expect(overlayContainerElement.textContent).not.toContain(featureKey);
            expect(triggerElement.classList).not.toContain('kbq-active');
        });

        it('Can set kbqPopoverHeader', async () => {
            vi.useFakeTimers();

            const expectedValue = '_TEST4';
            const triggerElement = componentInstance.test4().nativeElement;

            dispatchMouseEvent(triggerElement, 'mouseenter');
            await runDueTimers();
            fixture.detectChanges();

            const header = debugElement.query(By.css('.kbq-popover__header'));

            expect(header.nativeElement.textContent).toEqual(expectedValue);

            // A hover popover keeps a watchdog interval running for as long as it is open.
            fixture.destroy();
        });

        it('Can set kbqPopoverContent', async () => {
            vi.useFakeTimers();

            const expectedValue = '_TEST5';
            const triggerElement = componentInstance.test5().nativeElement;

            dispatchMouseEvent(triggerElement, 'mouseenter');
            await runDueTimers();
            fixture.detectChanges();

            const content = debugElement.query(By.css('.kbq-popover__content'));

            expect(content.nativeElement.textContent).toEqual(expectedValue);

            fixture.destroy();
        });

        it('renders the custom scrollbar on the content', async () => {
            vi.useFakeTimers();

            const triggerElement = componentInstance.test5().nativeElement;

            dispatchMouseEvent(triggerElement, 'mouseenter');
            await runDueTimers();
            fixture.detectChanges();

            const content = debugElement.query(By.css('.kbq-popover__content'));

            expect(content.nativeElement.classList).toContain('kbq-scrollbar-viewport');
            expect(content.nativeElement.classList).toContain('kbq-scrollbar-viewport_native-scrollbar-hidden');
        });

        it('Can set kbqPopoverFooter', async () => {
            vi.useFakeTimers();

            const expectedValue = '_TEST6';
            const triggerElement = componentInstance.test6().nativeElement;

            dispatchMouseEvent(triggerElement, 'mouseenter');
            await runDueTimers();
            fixture.detectChanges();

            const footer = debugElement.query(By.css('.kbq-popover__footer'));

            expect(footer.nativeElement.textContent).toEqual(expectedValue);

            fixture.destroy();
        });

        it('Can set kbqPopoverClass', async () => {
            vi.useFakeTimers();

            const expectedValue = '_TEST7';
            const triggerElement = componentInstance.test7().nativeElement;

            dispatchMouseEvent(triggerElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            const popover = debugElement.query(By.css('.kbq-popover'));

            expect(popover.nativeElement.classList.contains(expectedValue)).toBeTruthy();
            expect(triggerElement.classList).toContain('kbq-active');
        });

        it('should keep popover open when a native button click follows keyboard activation', async () => {
            vi.useFakeTimers();

            const triggerElement = componentInstance.test7().nativeElement;

            for (const keyCode of [ENTER, SPACE]) {
                dispatchKeyboardEvent(triggerElement, 'keydown', keyCode);
                await runDueTimers();
                fixture.detectChanges();

                dispatchMouseEvent(triggerElement, 'click');
                await runDueTimers();
                fixture.detectChanges();

                let popover = debugElement.query(By.css('.kbq-popover'));

                expect(popover).toBeTruthy();
                expect(triggerElement.classList).toContain('kbq-active');

                dispatchKeyboardEvent(triggerElement, 'keydown', ESCAPE);
                await runDueTimers();
                fixture.detectChanges();
                popover = debugElement.query(By.css('.kbq-popover'));
                expect(popover).not.toBeTruthy();
                expect(triggerElement.classList).not.toContain('kbq-active');
            }
        });

        it('should open popover with keyboard when kbqTrigger = default for elements other than button', async () => {
            vi.useFakeTimers();

            const triggerElement = componentInstance.test8().nativeElement;

            expect(triggerElement.tagName).not.toEqual('BUTTON');

            for (const keyCode of [ENTER, SPACE]) {
                dispatchKeyboardEvent(triggerElement, 'keydown', keyCode);
                await runDueTimers();
                fixture.detectChanges();

                let popover = debugElement.query(By.css('.kbq-popover'));

                expect(popover).toBeTruthy();
                expect(triggerElement.classList).toContain('kbq-active');

                dispatchKeyboardEvent(triggerElement, 'keydown', ESCAPE);
                await runDueTimers();
                fixture.detectChanges();
                popover = debugElement.query(By.css('.kbq-popover'));
                expect(popover).not.toBeTruthy();
                expect(triggerElement.classList).not.toContain('kbq-active');
            }
        });
    });

    describe('closeOnScroll', () => {
        let scrolled$: Subject<CdkScrollable | void>;
        let closeOnScrollFixture: ComponentFixture<PopoverCloseOnScroll>;
        let trigger: KbqPopoverTrigger;

        const makeScrollable = (element: Element): CdkScrollable =>
            ({ getElementRef: () => new ElementRef(element) }) as CdkScrollable;

        beforeEach(() => {
            scrolled$ = new Subject<CdkScrollable | void>();
            const scrollDispatcherStub = {
                scrolled: () => scrolled$.asObservable(),
                ancestorScrolled: (element: ElementRef<Element> | Element) =>
                    scrolled$.pipe(
                        filter(
                            (scrollable) =>
                                !scrollable || scrollable.getElementRef().nativeElement.contains(coerceElement(element))
                        )
                    ),
                register: () => {},
                deregister: () => {},
                getAncestorScrollContainers: () => []
            } as unknown as ScrollDispatcher;

            closeOnScrollFixture = createComponent(PopoverCloseOnScroll, [
                { provide: ScrollDispatcher, useValue: scrollDispatcherStub }
            ]);
            trigger = closeOnScrollFixture.componentInstance.popoverTrigger();
        });

        beforeEach(inject([OverlayContainer], (oc: OverlayContainer) => {
            overlayContainer = oc;
            overlayContainerElement = oc.getContainerElement();
        }));

        afterEach(() => overlayContainer.ngOnDestroy());

        const openPopover = async () => {
            trigger.show(0);
            await runDueTimers();
            closeOnScrollFixture.detectChanges();
        };

        it('subscribes to the ancestor-filtered stream: a scroll it excludes (the popover’s own content) does not close it', async () => {
            vi.useFakeTimers();

            await openPopover();
            const content = overlayContainerElement.querySelector('.kbq-popover__content')!;

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();

            scrolled$.next(makeScrollable(content));
            await runDueTimers();
            closeOnScrollFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
        });

        it('hides when the ancestor-filtered stream emits (an ancestor/page scroll)', async () => {
            vi.useFakeTimers();

            await openPopover();
            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();

            scrolled$.next(makeScrollable(document.body));
            await runDueTimers();
            closeOnScrollFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeFalsy();
        });
    });

    describe('Check popover confirm', () => {
        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should set kbq-active on the confirm trigger while the panel is open', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverConfirmTestComponent);
            const { componentInstance, debugElement } = fixture;

            readOverlayContainer();

            const trigger = componentInstance.test11().nativeElement;

            expect(trigger.classList).not.toContain('kbq-active');

            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            fixture.detectChanges();
            expect(trigger.classList).toContain('kbq-active');

            dispatchMouseEvent(debugElement.query(By.css('.kbq-popover-confirm button')).nativeElement, 'click');
            await settleClose(fixture);
            expect(trigger.classList).not.toContain('kbq-active');
        });

        it('Default text comes from the active locale', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverConfirmTestComponent);
            const { componentInstance, debugElement } = fixture;

            readOverlayContainer();

            const triggerElement = componentInstance.test8().nativeElement;

            dispatchMouseEvent(triggerElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            const button = debugElement.query(By.css('.kbq-popover-confirm button'));

            expect(button.nativeElement.textContent.trim()).toEqual(ruRULocaleData.popoverConfirm.confirmButtonText);

            const confirmText = debugElement.query(By.css('.kbq-popover-confirm .kbq-popover__content div'));

            expect(confirmText.nativeElement.textContent).toEqual(ruRULocaleData.popoverConfirm.confirmText);
        });

        it('Default text follows a locale switch made while the panel is open', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverConfirmTestComponent, [
                { provide: KBQ_LOCALE_SERVICE, useClass: KbqLocaleService }
            ]);
            const { componentInstance, debugElement } = fixture;

            readOverlayContainer();

            const buttonText = () =>
                debugElement.query(By.css('.kbq-popover-confirm button')).nativeElement.textContent.trim();
            const confirmText = () =>
                debugElement.query(By.css('.kbq-popover-confirm .kbq-popover__content div')).nativeElement.textContent;

            dispatchMouseEvent(componentInstance.test8().nativeElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            expect(buttonText()).toEqual(ruRULocaleData.popoverConfirm.confirmButtonText);
            expect(confirmText()).toEqual(ruRULocaleData.popoverConfirm.confirmText);

            // Switched with the panel already on screen: `updateData` only runs on input writes, so nothing
            // but the trigger's locale effect can carry the new strings into the live panel.
            TestBed.inject(KBQ_LOCALE_SERVICE).setLocale('en-US');
            await runDueTimers();
            fixture.detectChanges();

            expect(buttonText()).toEqual(enUSLocaleData.popoverConfirm.confirmButtonText);
            expect(confirmText()).toEqual(enUSLocaleData.popoverConfirm.confirmText);
        });

        it('Can set confirm text through input', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverConfirmTestComponent);
            const { componentInstance, debugElement } = fixture;
            const expectedValue = 'new confirm text';

            readOverlayContainer();

            const triggerElement = componentInstance.test9().nativeElement;

            dispatchMouseEvent(triggerElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            const confirmText = debugElement.query(By.css('.kbq-popover-confirm .kbq-popover__content div'));

            expect(confirmText.nativeElement.textContent).toEqual(expectedValue);
        });

        it('Can set button text through input', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverConfirmTestComponent);
            const { componentInstance, debugElement } = fixture;
            const expectedValue = 'new button text';

            readOverlayContainer();

            const triggerElement = componentInstance.test10().nativeElement;

            dispatchMouseEvent(triggerElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            const button = debugElement.query(By.css('.kbq-popover-confirm button'));

            expect(button.nativeElement.textContent.trim()).toEqual(expectedValue);
        });

        it('Click emits confirm exactly once and closes the panel', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverConfirmTestComponent);
            const { componentInstance, debugElement } = fixture;
            const onConfirmSpyFn = vi.spyOn(componentInstance, 'onConfirm');

            readOverlayContainer();

            dispatchMouseEvent(componentInstance.test11().nativeElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            // Every input write re-runs `updateData`; the confirm handler must survive that without stacking.
            componentInstance.confirmText = 'updated confirm text';
            fixture.detectChanges();
            await runDueTimers();
            fixture.detectChanges();

            const confirmButton = debugElement.query(By.css('.kbq-popover-confirm button'));

            dispatchMouseEvent(confirmButton.nativeElement, 'click');
            await settleClose(fixture);

            expect(onConfirmSpyFn).toHaveBeenCalledTimes(1);
            expect(overlayContainerElement.querySelector('.kbq-popover-confirm')).toBeFalsy();
        });

        it.each(['cancel', 'escape'])('focuses Cancel and dismisses on %s without confirming', async (action) => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverConfirmTestComponent);
            const { componentInstance } = fixture;
            const onConfirm = vi.spyOn(componentInstance, 'onConfirm');

            vi.spyOn(TestBed.inject(InteractivityChecker), 'isFocusable').mockImplementation((element) =>
                element.matches('button[cdkFocusInitial]')
            );
            readOverlayContainer();

            const trigger = componentInstance.test11().nativeElement;

            componentInstance.cancelButtonText = 'Cancel';
            fixture.detectChanges();
            trigger.focus();
            dispatchEvent(trigger, new MouseEvent('click', { bubbles: true, detail: 1 }));
            await runDueTimers();
            fixture.detectChanges();

            const cancel = overlayContainerElement.querySelector<HTMLButtonElement>('button[cdkFocusInitial]')!;

            expect(document.activeElement).toBe(cancel);

            const panel = overlayContainerElement.querySelector<HTMLElement>('.kbq-popover')!;

            expect(panel.classList).not.toContain('kbq-popover_motion-disabled');

            if (action === 'cancel') {
                cancel.click();
            } else {
                dispatchKeyboardEvent(cancel, 'keydown', ESCAPE, undefined, 'Escape');
            }

            fixture.detectChanges();
            expect(panel.isConnected).toBe(true);
            expect(panel.classList.contains('kbq-popover_motion-disabled')).toBe(action === 'escape');

            await settleClose(fixture);

            expect(onConfirm).not.toHaveBeenCalled();
            expect(overlayContainerElement.querySelector('.kbq-popover-confirm')).toBeNull();
            expect(document.activeElement).toBe(trigger);
        });

        it('should not throw when a confirm popover is opened by hover', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverConfirmTestComponent);
            const { componentInstance } = fixture;

            readOverlayContainer();

            await expect(
                (async () => {
                    dispatchMouseEvent(componentInstance.test13().nativeElement, 'mouseenter');
                    await runDueTimers();
                    fixture.detectChanges();
                })()
            ).resolves.not.toThrow();

            expect(overlayContainerElement.querySelector('.kbq-popover-confirm')).toBeTruthy();

            fixture.destroy();
        });

        it(
            'should have no axe violations while open',
            async () => {
                const fixture = createComponent(PopoverConfirmTestComponent);

                readOverlayContainer();

                dispatchMouseEvent(fixture.componentInstance.test8().nativeElement, 'click');
                await fixture.whenStable();
                fixture.detectChanges();

                await expect(overlayContainerElement).toHaveNoViolations();
            },
            axeTimeout
        );
    });

    describe('Check popover confirm with providers', () => {
        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('Provided text is correct', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverConfirmWithProvidersTestComponent);
            const { componentInstance, debugElement } = fixture;

            readOverlayContainer();

            const triggerElement = componentInstance.test12().nativeElement;

            dispatchMouseEvent(triggerElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            const button = debugElement.query(By.css('.kbq-popover-confirm button'));

            expect(button.nativeElement.textContent.trim()).toEqual('provided button text');

            const confirmText = debugElement.query(By.css('.kbq-popover-confirm .kbq-popover__content div'));

            expect(confirmText.nativeElement.textContent).toEqual('provided confirm text');
        });
    });

    describe('Overlay offset', () => {
        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should add offset for some positions if element is less than arrow margin', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverSimple);
            const { componentInstance } = fixture;

            readOverlayContainer();

            const rect = ARROW_BOTTOM_MARGIN_AND_HALF_HEIGHT * 2 - 1;

            componentInstance.triggerElementRef().nativeElement.getBoundingClientRect = () => ({
                width: rect,
                height: rect
            });
            fixture.detectChanges();

            await openAndAssertPopover(fixture, componentInstance.triggerElementRef());

            const strategy: FlexibleConnectedPositionStrategy = componentInstance
                .popoverTrigger()
                .createOverlay()
                .getConfig().positionStrategy! as FlexibleConnectedPositionStrategy;

            expect(strategy.positions.some((pos) => 'offsetX' in pos || 'offsetY' in pos)).toBeTruthy();
        });

        it('should not add offset if element is large', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverSimple);
            const { componentInstance } = fixture;

            readOverlayContainer();

            componentInstance.triggerElementRef().nativeElement.getBoundingClientRect = () => ({
                width: 100,
                height: 100
            });
            fixture.detectChanges();

            await openAndAssertPopover(fixture, componentInstance.triggerElementRef());

            const strategy: FlexibleConnectedPositionStrategy = componentInstance
                .popoverTrigger()
                .createOverlay()
                .getConfig().positionStrategy! as FlexibleConnectedPositionStrategy;

            expect(strategy.positions.some((pos) => 'offsetX' in pos || 'offsetY' in pos)).toBeFalsy();
        });
    });

    describe('with TemplateRef', () => {
        let templateFixture: ComponentFixture<PopoverWithTemplateRef>;
        let templateInstance: PopoverWithTemplateRef;

        beforeEach(() => {
            templateFixture = createComponent(PopoverWithTemplateRef);
            templateInstance = templateFixture.componentInstance;

            readOverlayContainer();
        });

        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('context for template', async () => {
            vi.useFakeTimers();

            const triggerElement = templateInstance.trigger().nativeElement;

            dispatchMouseEvent(triggerElement, 'mouseenter');
            await runDueTimers();
            templateFixture.detectChanges();

            const header = overlayContainerElement.querySelector('.kbq-popover__header')?.textContent;
            const content = overlayContainerElement.querySelector('.kbq-popover__content')?.textContent;
            const footer = overlayContainerElement.querySelector('.kbq-popover__footer')?.textContent;

            expect(header).toEqual(templateInstance.context.header);
            expect(content).toEqual(templateInstance.context.content);
            expect(footer).toEqual(templateInstance.context.footer);

            templateFixture.destroy();
        });

        it('should pass a falsy context to the template', async () => {
            vi.useFakeTimers();

            templateInstance.context = 0 as never;
            templateFixture.detectChanges();

            dispatchMouseEvent(templateInstance.trigger().nativeElement, 'mouseenter');
            await runDueTimers();
            templateFixture.detectChanges();

            const popover = templateFixture.debugElement.query(By.directive(KbqPopoverComponent))
                .componentInstance as KbqPopoverComponent;

            expect(popover.context).toEqual({ $implicit: 0 });

            templateFixture.destroy();
        });
    });

    describe('closing behavior', () => {
        let closingFixture: ComponentFixture<PopoverClosingBehavior>;
        let closingInstance: PopoverClosingBehavior;
        let trigger: HTMLElement;

        const open = async (detail = 0) => {
            dispatchEvent(trigger, new MouseEvent('click', { bubbles: true, detail }));
            await runDueTimers();
            closingFixture.detectChanges();
        };

        const isOpen = () => !!overlayContainerElement.querySelector('.kbq-popover');

        beforeEach(() => {
            closingFixture = createComponent(PopoverClosingBehavior);
            closingInstance = closingFixture.componentInstance;
            trigger = closingInstance.trigger().nativeElement;

            readOverlayContainer();
        });

        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should emit kbqPopoverVisibleChange once per state change', async () => {
            vi.useFakeTimers();

            const spy = vi.spyOn(closingInstance, 'onVisibleChange');

            for (let i = 0; i < 3; i++) {
                await open();
                dispatchMouseEvent(document.body, 'click');
                await settleClose(closingFixture);
            }

            expect(spy).toHaveBeenCalledTimes(6);
            expect(spy.mock.calls.map(([value]) => value)).toEqual([true, false, true, false, true, false]);
        });

        it('should close on a second click on the trigger', async () => {
            vi.useFakeTimers();

            await open();

            expect(isOpen()).toBe(true);

            dispatchMouseEvent(trigger, 'mousedown');
            dispatchMouseEvent(trigger, 'click');
            await settleClose(closingFixture);

            expect(isOpen()).toBe(false);
        });

        it('should close on a backdrop click and use the configured backdrop class', async () => {
            vi.useFakeTimers();

            closingInstance.hasBackdrop = true;
            closingInstance.backdropClass = 'test-backdrop';
            closingFixture.detectChanges();

            await open();

            const backdrop = overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!;

            expect(backdrop).toBeTruthy();
            expect(backdrop.classList).toContain('test-backdrop');

            backdrop.click();
            await settleClose(closingFixture);

            expect(isOpen()).toBeFalsy();
        });

        it('should render a backdrop enabled after the first open', async () => {
            vi.useFakeTimers();

            await open();
            dispatchMouseEvent(document.body, 'click');
            await settleClose(closingFixture);

            closingInstance.hasBackdrop = true;
            closingFixture.detectChanges();

            await open();

            expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).toBeTruthy();
        });

        it.each([false, true])(
            'should rebuild a backdrop configured during exit (reopen early: %s)',
            async (reopenEarly) => {
                vi.useFakeTimers();

                await open(1);
                const panel = overlayContainerElement.querySelector<HTMLElement>('.kbq-popover')!;
                let finish!: () => void;
                const finished = new Promise<void>((resolve) => (finish = resolve));

                panel.getAnimations = () => [
                    { finished, effect: { getComputedTiming: () => ({ endTime: 300 }) } } as unknown as Animation
                ];
                vi.spyOn(closingInstance, 'onVisibleChange').mockImplementation((visible) => {
                    if (!visible) closingInstance.hasBackdrop = true;
                });

                dispatchMouseEvent(document.body, 'click');
                await settleClose(closingFixture);

                expect(panel.isConnected).toBe(true);
                expect(panel.classList).not.toContain('kbq-popover_visible');

                if (!reopenEarly) {
                    finish();
                    await settleClose(closingFixture);
                }

                await open(1);
                expect(panel.isConnected).toBe(false);
                const backdrop = overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!;

                expect(backdrop).toBeTruthy();
                finish();
                backdrop.click();
                await settleClose(closingFixture);
                expect(isOpen()).toBe(false);
            }
        );

        it('should not reopen a disabled popover while its exit animation runs', async () => {
            vi.useFakeTimers();

            await open(1);
            const panel = overlayContainerElement.querySelector<HTMLElement>('.kbq-popover')!;
            let finish!: () => void;
            const finished = new Promise<void>((resolve) => (finish = resolve));

            panel.getAnimations = () => [
                { finished, effect: { getComputedTiming: () => ({ endTime: 300 }) } } as unknown as Animation
            ];
            closingInstance.disabled = true;
            closingFixture.detectChanges();
            await settleClose(closingFixture);

            expect(panel.isConnected).toBe(true);
            expect(panel.classList).not.toContain('kbq-popover_visible');

            await open(1);
            expect(panel.classList).not.toContain('kbq-popover_visible');
            expect(closingInstance.popoverTrigger().isOpen).toBe(false);

            finish();
            await settleClose(closingFixture);
            expect(isOpen()).toBe(false);
        });

        it('should keep the popover open while kbqPopoverPreventClose is set', async () => {
            vi.useFakeTimers();

            await open();

            closingInstance.preventClose = true;
            closingFixture.detectChanges();

            dispatchMouseEvent(document.body, 'click');
            await settleClose(closingFixture);

            expect(isOpen()).toBeTruthy();

            const panel = overlayContainerElement.querySelector('.kbq-popover')!;

            dispatchEvent(panel, createKeyboardEvent('keydown', ESCAPE, undefined, 'Escape'));
            await settleClose(closingFixture);

            expect(isOpen()).toBeTruthy();

            closingInstance.preventClose = false;
            closingFixture.detectChanges();
        });

        it('should close when the trigger becomes disabled', async () => {
            vi.useFakeTimers();

            await open();

            closingInstance.disabled = true;
            closingFixture.detectChanges();
            await settleClose(closingFixture);

            expect(isOpen()).toBeFalsy();
        });

        it('should close on touchend', async () => {
            vi.useFakeTimers();

            await open();

            dispatchFakeEvent(trigger, 'touchend');
            await settleClose(closingFixture);

            expect(isOpen()).toBeFalsy();
        });

        it('should close on scroll only when closeOnScroll is enabled', async () => {
            vi.useFakeTimers();

            closingInstance.closeOnScroll = false;
            closingFixture.detectChanges();

            await open();
            dispatchFakeEvent(document, 'scroll');
            await vi.advanceTimersByTimeAsync(20);
            await settleClose(closingFixture);

            expect(isOpen()).toBeTruthy();

            dispatchMouseEvent(document.body, 'click');
            await settleClose(closingFixture);

            closingInstance.closeOnScroll = true;
            closingFixture.detectChanges();

            await open();
            dispatchFakeEvent(document, 'scroll');
            await vi.advanceTimersByTimeAsync(20);
            await settleClose(closingFixture);

            expect(isOpen()).toBeFalsy();
        });

        it('should restore focus to the trigger when the close button is used', async () => {
            vi.useFakeTimers();

            closingInstance.hasCloseButton = true;
            closingFixture.detectChanges();

            await open();

            const closeButton = overlayContainerElement.querySelector<HTMLElement>('.kbq-popover__close button')!;

            expect(closeButton).toBeTruthy();

            // The CDK focus trap resolves its first tabbable element through element geometry, which jsdom
            // never reports — stand in for it, so focus is where a browser would have put it on open.
            closeButton.focus();

            closeButton.click();
            await settleClose(closingFixture);

            expect(isOpen()).toBeFalsy();
            expect(document.activeElement).toBe(trigger);
        });

        it('should leave focus alone when it never entered the panel', async () => {
            vi.useFakeTimers();

            const outside = closingInstance.outside().nativeElement as HTMLElement;

            await open();
            outside.focus();

            dispatchMouseEvent(document.body, 'click');
            await settleClose(closingFixture);

            expect(isOpen()).toBeFalsy();
            expect(document.activeElement).toBe(outside);
        });

        it('should leave nothing in the overlay container when destroyed while open', async () => {
            vi.useFakeTimers();

            await open();

            expect(isOpen()).toBeTruthy();

            closingFixture.destroy();

            expect(overlayContainerElement.childNodes.length).toBe(0);
        });
    });

    describe('reposition while closing', () => {
        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should still close on an outside click that repositions the panel', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverRebuiltContext);

            readOverlayContainer();

            dispatchMouseEvent(fixture.componentInstance.trigger().nativeElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();

            // The outside click schedules the close through a `delay(0)`, so it is still pending here.
            dispatchMouseEvent(document.body, 'click');

            // Driven directly rather than through the context binding that queues it: what has to hold is
            // that a reposition landing inside that delay does not rebuild the closing-action subscription
            // and drop the close with it. The inherited `updatePosition` does exactly that.
            fixture.componentInstance.popoverTrigger().updatePosition(true);

            await settleClose(fixture);

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeFalsy();
        });
    });

    describe('accessibility', () => {
        let a11yFixture: ComponentFixture<PopoverClosingBehavior>;
        let a11yInstance: PopoverClosingBehavior;
        let trigger: HTMLElement;

        const open = async () => {
            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            a11yFixture.detectChanges();
        };

        beforeEach(() => {
            a11yFixture = createComponent(PopoverClosingBehavior);
            a11yInstance = a11yFixture.componentInstance;
            trigger = a11yInstance.trigger().nativeElement;

            readOverlayContainer();
        });

        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should describe the trigger as a dialog opener', async () => {
            vi.useFakeTimers();

            expect(trigger.getAttribute('aria-haspopup')).toEqual('dialog');
            expect(trigger.getAttribute('aria-expanded')).toEqual('false');
            expect(trigger.getAttribute('aria-controls')).toBeNull();

            await open();

            const panel = overlayContainerElement.querySelector('.kbq-popover')!;

            expect(trigger.getAttribute('aria-expanded')).toEqual('true');
            expect(trigger.getAttribute('aria-controls')).toEqual(panel.id);
            expect(panel.id).toBeTruthy();

            dispatchMouseEvent(document.body, 'click');
            await settleClose(a11yFixture);

            expect(trigger.getAttribute('aria-expanded')).toEqual('false');
            expect(trigger.getAttribute('aria-controls')).toBeNull();
        });

        it('should label the panel by its header', async () => {
            vi.useFakeTimers();

            await open();

            const panel = overlayContainerElement.querySelector('.kbq-popover')!;
            const header = overlayContainerElement.querySelector('.kbq-popover__header-text')!;

            expect(panel.getAttribute('role')).toEqual('dialog');
            expect(panel.getAttribute('aria-labelledby')).toEqual(header.id);
            expect(header.id).toBeTruthy();
        });

        it('should label a header-less panel with kbqPopoverAriaLabel', async () => {
            vi.useFakeTimers();

            a11yInstance.header = '';
            a11yInstance.ariaLabel = 'ARIA LABEL';
            a11yFixture.detectChanges();

            await open();

            const panel = overlayContainerElement.querySelector('.kbq-popover')!;

            expect(panel.getAttribute('aria-labelledby')).toBeNull();
            expect(panel.getAttribute('aria-label')).toEqual('ARIA LABEL');
        });

        it('should fall back to kbqPopoverAriaLabel when the header is a template', async () => {
            vi.useFakeTimers();

            // A template header renders arbitrary markup with no text node to point `aria-labelledby` at.
            a11yInstance.header = a11yInstance.templateHeader();
            a11yInstance.ariaLabel = 'ARIA LABEL';
            a11yFixture.detectChanges();

            await open();

            const panel = overlayContainerElement.querySelector('.kbq-popover')!;

            expect(panel.querySelector('.kbq-popover__header')!.textContent).toContain('TEMPLATE HEADER');
            expect(panel.getAttribute('aria-labelledby')).toBeNull();
            expect(panel.getAttribute('aria-label')).toEqual('ARIA LABEL');
        });

        it('should arm the focus trap and claim focus for a click open', async () => {
            vi.useFakeTimers();

            await open();

            const panel = a11yFixture.debugElement.query(By.directive(KbqPopoverComponent))
                .componentInstance as KbqPopoverComponent;

            expect(panel.isTrapFocus).toBe(true);
            // Whether focus actually lands inside the panel depends on the CDK trap finding a tabbable
            // element by geometry, which jsdom has none of; the decision to claim it is what popover owns,
            // and the landing is covered by the Playwright suite.
            expect(a11yInstance.popoverTrigger().capturesFocusOnOpen).toBe(true);
        });

        it(
            'should have no axe violations while open',
            async () => {
                a11yInstance.hasCloseButton = true;
                a11yFixture.detectChanges();

                dispatchMouseEvent(trigger, 'click');
                await a11yFixture.whenStable();
                a11yFixture.detectChanges();

                await expect(overlayContainerElement).toHaveNoViolations();
            },
            axeTimeout
        );

        it(
            'should have no axe violations when nothing names the panel',
            async () => {
                // The shipped examples are mostly header-less and none of them binds `kbqPopoverAriaLabel`,
                // so this is the configuration a consumer lands in by default.
                a11yInstance.header = '';
                a11yInstance.hasCloseButton = true;
                a11yFixture.detectChanges();

                dispatchMouseEvent(trigger, 'click');
                await a11yFixture.whenStable();
                a11yFixture.detectChanges();

                // Nothing can name the panel, so it must not claim to be a dialog: `aria-dialog-name` fails
                // an unnamed one, and a screen reader announces it as "dialog" and nothing more.
                expect(overlayContainerElement.querySelector('.kbq-popover')!.getAttribute('role')).toBeNull();
                await expect(overlayContainerElement).toHaveNoViolations();
            },
            axeTimeout
        );
    });

    describe('hover trigger', () => {
        let hoverFixture: ComponentFixture<PopoverHoverBehavior>;

        /** Walks the pointer off the trigger and onto the open panel, the way a user reaching its content does. */
        const movePointerOntoPanel = (trigger: HTMLElement) => {
            // The hover state is tracked by host listeners on the panel component itself, and the synthetic
            // events do not bubble — dispatching on the overlay container would never reach them.
            dispatchMouseEvent(trigger, 'mouseleave');
            hoverFixture.detectChanges();
            dispatchMouseEvent(overlayContainerElement.querySelector('kbq-popover-component')!, 'mouseenter');
            hoverFixture.detectChanges();
        };

        beforeEach(() => {
            hoverFixture = createComponent(PopoverHoverBehavior);

            readOverlayContainer();
        });

        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should not steal keyboard focus', async () => {
            vi.useFakeTimers();

            const outside = hoverFixture.componentInstance.outside().nativeElement as HTMLElement;

            outside.focus();

            dispatchMouseEvent(hoverFixture.componentInstance.trigger().nativeElement, 'mouseenter');
            await runDueTimers();
            hoverFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
            expect(hoverFixture.componentInstance.popoverTrigger().capturesFocusOnOpen).toBe(false);
            expect(document.activeElement).toBe(outside);

            hoverFixture.destroy();
        });

        it('should claim focus for a keyboard open that follows a hover', async () => {
            vi.useFakeTimers();

            const trigger = hoverFixture.componentInstance.keyboard().nativeElement as HTMLElement;

            // One hover is enough to leave the last recorded trigger event at `mouseleave`, and the shared
            // base records nothing for its own keyboard opener.
            dispatchMouseEvent(trigger, 'mouseenter');
            await runDueTimers();
            hoverFixture.detectChanges();
            dispatchMouseEvent(trigger, 'mouseleave');
            await vi.advanceTimersByTimeAsync(defaultHoverLeaveDelay);
            await vi.advanceTimersByTimeAsync(defaultHoverLeaveDelay);
            hoverFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeFalsy();

            dispatchKeyboardEvent(trigger, 'keydown', ENTER);
            await runDueTimers();
            hoverFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
            expect(hoverFixture.componentInstance.keyboardTrigger().capturesFocusOnOpen).toBe(true);

            hoverFixture.destroy();
        });

        it('should hold the panel open for the default leave delay', async () => {
            vi.useFakeTimers();

            const trigger = hoverFixture.componentInstance.trigger().nativeElement as HTMLElement;

            dispatchMouseEvent(trigger, 'mouseenter');
            await runDueTimers();
            hoverFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();

            // The pointer leaves the trigger without landing on the panel, so the delay is the only thing
            // keeping the popover on screen while the pointer travels towards it.
            dispatchMouseEvent(trigger, 'mouseleave');
            await vi.advanceTimersByTimeAsync(defaultHoverLeaveDelay - 1);
            hoverFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();

            // The scheduled hide hands the same delay on to the panel, so the second period is the panel's.
            await vi.advanceTimersByTimeAsync(1);
            await vi.advanceTimersByTimeAsync(defaultHoverLeaveDelay);
            hoverFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeFalsy();
        });

        it('should honour an explicit kbqLeaveDelay of zero', async () => {
            vi.useFakeTimers();

            const trigger = hoverFixture.componentInstance.instantTrigger().nativeElement as HTMLElement;

            dispatchMouseEvent(trigger, 'mouseenter');
            await runDueTimers();
            hoverFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();

            dispatchMouseEvent(trigger, 'mouseleave');
            await settleClose(hoverFixture);

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeFalsy();
        });

        it('should close on the close button while the pointer rests on the panel', async () => {
            vi.useFakeTimers();

            const trigger = hoverFixture.componentInstance.closable().nativeElement as HTMLElement;

            dispatchMouseEvent(trigger, 'mouseenter');
            await runDueTimers();
            hoverFixture.detectChanges();

            // Reaching the close button means the pointer has left the trigger and landed on the panel —
            // the one state the shared `hide()` refuses to close in, so that a hover popover survives the
            // trip between the two.
            movePointerOntoPanel(trigger);

            overlayContainerElement.querySelector<HTMLElement>('.kbq-popover__close button')!.click();
            await settleClose(hoverFixture);

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeFalsy();

            // Drain the hide the trigger's own `mouseleave` scheduled; it is a no-op now that the panel is gone.
            await vi.advanceTimersByTimeAsync(defaultHoverLeaveDelay);
        });

        it('should close on Escape while the pointer rests on the panel', async () => {
            vi.useFakeTimers();

            const trigger = hoverFixture.componentInstance.closable().nativeElement as HTMLElement;

            dispatchMouseEvent(trigger, 'mouseenter');
            await runDueTimers();
            hoverFixture.detectChanges();

            movePointerOntoPanel(trigger);

            dispatchEvent(
                overlayContainerElement.querySelector('.kbq-popover')!,
                createKeyboardEvent('keydown', ESCAPE, undefined, 'Escape')
            );
            await settleClose(hoverFixture);

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeFalsy();

            await vi.advanceTimersByTimeAsync(defaultHoverLeaveDelay);
        });
    });

    describe('with kbqSafeArea', () => {
        let safeAreaFixture: ComponentFixture<PopoverSafeArea>;
        let host: PopoverSafeArea;

        const hoverOpen = async (trigger: HTMLElement) => {
            dispatchMouseEvent(trigger, 'mouseenter');
            await runDueTimers();
            safeAreaFixture.detectChanges();
        };

        const panel = (): HTMLElement | null => overlayContainerElement.querySelector('.kbq-popover');

        // With no buttons and no detail, CDK takes a mousedown for one from a screen reader.
        const mouseDown = (target: HTMLElement) =>
            dispatchMouseEvent(target, 'mousedown', 0, 0, new MouseEvent('mousedown', { buttons: 1, detail: 1 }));

        beforeEach(() => {
            safeAreaFixture = createComponent(PopoverSafeArea);
            host = safeAreaFixture.componentInstance;

            readOverlayContainer();
        });

        afterEach(() => {
            safeAreaFixture.destroy();
            overlayContainer.ngOnDestroy();
            // Fake timers and `stubGlobal` must go first: `restoreAllMocks` alone drops
            // `cancelAnimationFrame` and later popovers throw on overlay teardown.
            vi.useRealTimers();
            vi.unstubAllGlobals();
            vi.restoreAllMocks();
        });

        it('should open on hover with the default click trigger', async () => {
            vi.useFakeTimers();

            await hoverOpen(host.trigger().nativeElement);

            expect(panel()).toBeTruthy();
        });

        it('should keep a hover-opened popover open on a trigger click', async () => {
            vi.useFakeTimers();

            const trigger = host.trigger().nativeElement;

            await hoverOpen(trigger);

            dispatchMouseEvent(trigger, 'mousedown');
            dispatchMouseEvent(trigger, 'click');
            await settleClose(safeAreaFixture);

            expect(panel()).toBeTruthy();
        });

        it('should still close a hover-opened popover on an outside click', async () => {
            vi.useFakeTimers();

            await hoverOpen(host.trigger().nativeElement);

            dispatchMouseEvent(document.body, 'mousedown');
            dispatchMouseEvent(document.body, 'click');
            await settleClose(safeAreaFixture);

            expect(panel()).toBeFalsy();
        });

        it('should still close a click-opened popover on a trigger click', async () => {
            vi.useFakeTimers();

            const trigger = host.trigger().nativeElement;

            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            safeAreaFixture.detectChanges();

            expect(panel()).toBeTruthy();

            dispatchMouseEvent(trigger, 'mousedown');
            dispatchMouseEvent(trigger, 'click');
            await settleClose(safeAreaFixture);

            expect(panel()).toBeFalsy();
        });

        it('should treat a programmatic open after a hover cycle as a deliberate one', async () => {
            vi.useFakeTimers();

            const trigger = host.trigger().nativeElement;
            const popoverTrigger = host.popoverTrigger();

            await hoverOpen(trigger);
            popoverTrigger.closeProtectedPopup();
            await settleClose(safeAreaFixture);

            expect(panel()).toBeFalsy();

            const focusFirstTabbableElement = vi.spyOn(FocusTrap.prototype, 'focusFirstTabbableElement');

            popoverTrigger.show();
            await runDueTimers();
            safeAreaFixture.detectChanges();

            expect(panel()).toBeTruthy();
            expect(popoverTrigger.capturesFocusOnOpen).toBe(true);
            expect(focusFirstTabbableElement).toHaveBeenCalled();

            dispatchMouseEvent(trigger, 'mousedown');
            dispatchMouseEvent(trigger, 'click');
            await settleClose(safeAreaFixture);

            expect(panel()).toBeFalsy();
        });

        it('should treat a programmatic open after a refused one as a deliberate one', async () => {
            vi.useFakeTimers();

            const popoverTrigger = host.disabledTrigger();

            popoverTrigger.openProtectedPopup();

            expect(popoverTrigger.isAttached).toBe(false);

            host.disabledState.set(false);
            safeAreaFixture.detectChanges();

            popoverTrigger.show();
            await runDueTimers();
            safeAreaFixture.detectChanges();

            expect(panel()).toBeTruthy();
            expect(popoverTrigger.capturesFocusOnOpen).toBe(true);
        });

        it('should not move focus on a hover open', async () => {
            vi.useFakeTimers();

            const focusFirstTabbableElement = vi.spyOn(FocusTrap.prototype, 'focusFirstTabbableElement');
            const outside = host.outside().nativeElement;

            outside.focus();

            await hoverOpen(host.trigger().nativeElement);

            expect(panel()).toBeTruthy();
            // jsdom lays nothing out, so the focus trap would find nothing to focus anyway: the call is what
            // tells a hover open from a deliberate one here.
            expect(host.popoverTrigger().capturesFocusOnOpen).toBe(false);
            expect(focusFirstTabbableElement).not.toHaveBeenCalled();
            expect(document.activeElement).toBe(outside);
        });

        it('should restore focus to the trigger when a hover-opened popover closes with focus inside it', async () => {
            vi.useFakeTimers();

            const focusVia = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');
            const trigger = host.trigger().nativeElement;

            await hoverOpen(trigger);

            // Where focus lands when the user clicks a control inside the panel.
            panel()!.querySelector<HTMLElement>('.kbq-popover__close button')!.focus();

            host.popoverTrigger().closeProtectedPopup();
            await settleClose(safeAreaFixture);

            expect(panel()).toBeFalsy();
            expect(focusVia).toHaveBeenCalledWith(trigger, 'program');
            expect(document.activeElement).toBe(trigger);
        });

        it('should restore focus to the trigger when it closes with focus in a pop-up opened from it', async () => {
            vi.useFakeTimers();

            const focusVia = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');
            const trigger = host.trigger().nativeElement;

            await hoverOpen(trigger);

            const button = document.createElement('button');

            // A DOM portal moves its element out of a parent and back on dispose.
            document.body.appendChild(button);

            const later = TestBed.inject(Overlay).create();

            later.attach(new DomPortal(button));
            button.focus();

            host.popoverTrigger().closeProtectedPopup();
            await settleClose(safeAreaFixture);

            expect(focusVia).toHaveBeenCalledWith(trigger, 'program');

            later.dispose();
            button.remove();
        });

        it('should leave focus outside when a hover-opened popover closes', async () => {
            vi.useFakeTimers();

            const focusVia = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');
            const outside = host.outside().nativeElement;

            outside.focus();

            await hoverOpen(host.trigger().nativeElement);

            host.popoverTrigger().closeProtectedPopup();
            await settleClose(safeAreaFixture);

            expect(panel()).toBeFalsy();
            expect(focusVia).not.toHaveBeenCalled();
            expect(document.activeElement).toBe(outside);
        });

        it('should not hide on its own mouseleave when driven', async () => {
            vi.useFakeTimers();

            const trigger = host.hover().nativeElement;

            await hoverOpen(trigger);

            const popup = overlayContainerElement.querySelector('kbq-popover-component')!;

            dispatchMouseEvent(trigger, 'mouseleave', 0, 0, new MouseEvent('mouseleave', { relatedTarget: popup }));
            await vi.advanceTimersByTimeAsync(600);
            safeAreaFixture.detectChanges();

            expect(panel()).toBeTruthy();
        });

        it('should still capture focus on a keyboard open', async () => {
            vi.useFakeTimers();

            const focusFirstTabbableElement = vi.spyOn(FocusTrap.prototype, 'focusFirstTabbableElement');
            const trigger = host.trigger().nativeElement;

            dispatchKeyboardEvent(trigger, 'keydown', ENTER);
            // A native button activates itself on Enter.
            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            safeAreaFixture.detectChanges();

            expect(panel()).toBeTruthy();
            expect(host.popoverTrigger().capturesFocusOnOpen).toBe(true);
            expect(focusFirstTabbableElement).toHaveBeenCalled();
        });

        it('should not count a disabled popover as opened', async () => {
            vi.useFakeTimers();

            await hoverOpen(host.disabled().nativeElement);

            expect(panel()).toBeFalsy();
            expect(host.disabledTrigger().isAttached).toBe(false);
        });

        it('should hand its panel to kbqSafeArea only while it is open', async () => {
            vi.useFakeTimers();

            const popoverTrigger = host.popoverTrigger();

            expect(popoverTrigger.getProtectedPopup()).toBeNull();

            await hoverOpen(host.trigger().nativeElement);

            expect(popoverTrigger.getProtectedPopup()).toBe(popoverTrigger.overlayRef!.overlayElement);
            expect(popoverTrigger.isWithinProtectedPopup(panel()!)).toBe(true);

            popoverTrigger.closeProtectedPopup();
            await settleClose(safeAreaFixture);

            expect(popoverTrigger.getProtectedPopup()).toBeNull();
        });

        it('should count a pop-up opened from the popover as inside', async () => {
            vi.useFakeTimers();

            const overlay = TestBed.inject(Overlay);
            const attachContent = () => {
                const content = document.createElement('div');

                // A DOM portal moves its element out of a parent and back on dispose.
                document.body.appendChild(content);

                const overlayRef = overlay.create();

                overlayRef.attach(new DomPortal(content));

                return { content, overlayRef };
            };

            const earlier = attachContent();

            await hoverOpen(host.trigger().nativeElement);

            const later = attachContent();
            const popoverTrigger = host.popoverTrigger();

            expect(popoverTrigger.isWithinProtectedPopup(later.content)).toBe(true);
            expect(popoverTrigger.isWithinProtectedPopup(earlier.content)).toBe(false);
            expect(popoverTrigger.isWithinProtectedPopup(host.outside().nativeElement)).toBe(false);

            for (const { content, overlayRef } of [earlier, later]) {
                overlayRef.dispose();
                content.remove();
            }
        });

        // `kbqSafeArea` hands the hover back as it is destroyed, which can come after the trigger's own destroy.
        it('should bind no listener when handed back after it was destroyed', () => {
            const popoverTrigger = host.hoverTrigger();
            const addEventListener = vi.spyOn(host.hover().nativeElement, 'addEventListener');

            popoverTrigger.ngOnDestroy();

            expect(() => popoverTrigger.setSafeAreaDriven(false)).not.toThrow();
            expect(addEventListener).not.toHaveBeenCalled();
        });

        it('should bind its hover listeners again when handed back', () => {
            const addEventListener = vi.spyOn(host.hover().nativeElement, 'addEventListener');

            host.hoverTrigger().setSafeAreaDriven(false);

            expect(addEventListener).toHaveBeenCalledWith('mouseenter', expect.any(Function));
            expect(addEventListener).toHaveBeenCalledWith('mouseleave', expect.any(Function));
        });

        it('should open a hover-only popover on a tap as a click does', async () => {
            vi.useFakeTimers();

            const trigger = host.hover().nativeElement;

            dispatchTouchEvent(trigger, 'touchstart');
            // The mouse events a browser emulates after a tap.
            dispatchMouseEvent(trigger, 'mouseenter');
            await runDueTimers();
            safeAreaFixture.detectChanges();

            expect(panel()).toBeFalsy();

            dispatchMouseEvent(trigger, 'mousedown');
            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            safeAreaFixture.detectChanges();

            expect(panel()).toBeTruthy();
            expect(TestBed.inject(KbqActiveSafeArea).entries.size).toBe(0);
        });

        it('should open a hover-only popover on a mouse hover and keep it open on a click', async () => {
            vi.useFakeTimers();

            const trigger = host.hover().nativeElement;

            await hoverOpen(trigger);

            expect(panel()).toBeTruthy();
            expect([...TestBed.inject(KbqActiveSafeArea).entries].map(({ element }) => element)).toEqual([trigger]);

            mouseDown(trigger);
            dispatchMouseEvent(trigger, 'click');
            await settleClose(safeAreaFixture);

            expect(panel()).toBeTruthy();
        });

        it('should not open a hover-only popover on a mouse click', async () => {
            vi.useFakeTimers();

            const trigger = host.hover().nativeElement;

            mouseDown(trigger);
            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            safeAreaFixture.detectChanges();

            expect(panel()).toBeFalsy();
        });

        it('should close a hover-only popover opened by tap on an outside pointer event', async () => {
            vi.useFakeTimers();

            const trigger = host.hover().nativeElement;

            dispatchTouchEvent(trigger, 'touchstart');
            dispatchMouseEvent(trigger, 'mousedown');
            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            safeAreaFixture.detectChanges();

            expect(panel()).toBeTruthy();

            dispatchMouseEvent(document.body, 'mousedown');
            dispatchMouseEvent(document.body, 'click');
            await settleClose(safeAreaFixture);
            await vi.advanceTimersByTimeAsync(defaultHoverLeaveDelay);
            safeAreaFixture.detectChanges();

            expect(host.hoverTrigger().isOpen).toBe(false);
        });

        it('should open without a backdrop on hover and with one on a click', async () => {
            vi.useFakeTimers();

            const trigger = host.backdrop().nativeElement;
            const backdrop = () => overlayContainerElement.querySelector('.cdk-overlay-backdrop');

            await hoverOpen(trigger);

            expect(panel()).toBeTruthy();
            expect(backdrop()).toBeNull();

            dispatchMouseEvent(document.body, 'mousedown');
            dispatchMouseEvent(document.body, 'click');
            await settleClose(safeAreaFixture);

            expect(panel()).toBeFalsy();

            dispatchMouseEvent(trigger, 'mouseleave');
            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            safeAreaFixture.detectChanges();

            expect(panel()).toBeTruthy();
            expect(backdrop()).not.toBeNull();
        });

        it('should close a hover-opened popover on a context menu over the trigger', async () => {
            vi.useFakeTimers();

            const trigger = host.trigger().nativeElement;

            await hoverOpen(trigger);

            dispatchMouseEvent(trigger, 'contextmenu');
            await settleClose(safeAreaFixture);

            expect(panel()).toBeFalsy();
        });

        const stubAnimationFrame = () => {
            const rafCallbacks = new Map<number, ReturnType<typeof setTimeout>>();
            let rafId = 0;

            vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
                const id = ++rafId;

                rafCallbacks.set(
                    id,
                    setTimeout(() => {
                        rafCallbacks.delete(id);
                        callback(0);
                    }, 0)
                );

                return id;
            });
            vi.stubGlobal('cancelAnimationFrame', (id: number) => {
                const handle = rafCallbacks.get(id);

                if (handle !== undefined) {
                    clearTimeout(handle);
                    rafCallbacks.delete(id);
                }
            });
        };

        const settlePopoverDetach = async (fixture: ComponentFixture<PopoverSafeArea>) => {
            await settleClose(fixture);
            await vi.advanceTimersByTimeAsync(fixture.debugElement.injector.get(MAX_ANIMATION_TIMEOUT));
            await vi.runAllTimersAsync();
            fixture.detectChanges();
        };

        it('should clear hover registration after the popover detaches and allow reopen', async () => {
            vi.useFakeTimers();
            stubAnimationFrame();

            const activeSafeArea = TestBed.inject(KbqActiveSafeArea);
            const trigger = host.neighborA().nativeElement;

            await hoverOpen(trigger);

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
            expect(activeSafeArea.entries.size).toBe(1);

            host.neighborATrigger().closeProtectedPopup();
            await settlePopoverDetach(safeAreaFixture);

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeFalsy();
            expect(activeSafeArea.entries.size).toBe(0);

            await hoverOpen(trigger);

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
        });

        it('should let a neighbor open after a hover close', async () => {
            vi.useFakeTimers();
            stubAnimationFrame();

            const activeSafeArea = TestBed.inject(KbqActiveSafeArea);

            await hoverOpen(host.neighborA().nativeElement);
            expect(activeSafeArea.entries.size).toBe(1);

            host.neighborATrigger().closeProtectedPopup();
            await settlePopoverDetach(safeAreaFixture);

            expect(activeSafeArea.entries.size).toBe(0);

            await hoverOpen(host.neighborB().nativeElement);

            expect(overlayContainerElement.querySelectorAll('.kbq-popover').length).toBe(1);
        });
    });

    describe('boolean attribute inputs', () => {
        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should treat kbqPopoverHasCloseButton="false" as false', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverBooleanInputs);

            readOverlayContainer();

            dispatchMouseEvent(fixture.componentInstance.stringFalse().nativeElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover__close')).toBeFalsy();
        });

        it('should apply bare boolean attributes and the paddings binding', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(PopoverBooleanInputs);

            readOverlayContainer();

            dispatchMouseEvent(fixture.componentInstance.prefixed().nativeElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            expect(fixture.componentInstance.prefixedPopover().arrowCentered).toBe(true);
            expect(overlayContainerElement.querySelector('.kbq-popover__close')).toBeTruthy();
            expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).toBeTruthy();
            expect(
                overlayContainerElement
                    .querySelector('.kbq-popover__content')!
                    .classList.contains('kbq-popover__content_default-paddings')
            ).toBeFalsy();
        });
    });

    describe('placement and positioning', () => {
        let placementFixture: ComponentFixture<PopoverPlacement>;
        let placementInstance: PopoverPlacement;

        const open = async () => {
            dispatchMouseEvent(placementInstance.trigger().nativeElement, 'click');
            await runDueTimers();
            placementFixture.detectChanges();
        };

        const close = async () => {
            dispatchMouseEvent(document.body, 'click');
            await settleClose(placementFixture);
        };

        const panel = () => overlayContainerElement.querySelector('.kbq-popover');

        const positions = () =>
            (
                placementInstance.popoverTrigger().createOverlay().getConfig()
                    .positionStrategy as FlexibleConnectedPositionStrategy
            ).positions;

        beforeEach(() => {
            placementFixture = createComponent(PopoverPlacement);
            placementInstance = placementFixture.componentInstance;

            readOverlayContainer();
        });

        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should resolve every placement to its own panel class', async () => {
            vi.useFakeTimers();

            const placements = Object.entries(POSITION_TO_CSS_MAP) as [KbqPopUpPlacementValues, string][];

            expect(placements).toHaveLength(12);

            for (const [placement, cssName] of placements) {
                placementInstance.placement = placement;
                placementFixture.detectChanges();

                await open();

                expect(panel()!.classList).toContain(`kbq-popover_placement-${cssName}`);

                await close();
            }
        });

        it('should emit the placement resolved by the position strategy', async () => {
            vi.useFakeTimers();

            const spy = vi.spyOn(placementInstance, 'onPlacementChange');

            await open();

            // jsdom has no layout, so the strategy never flips on its own — feed it the connection pair the
            // browser would have resolved instead.
            placementInstance.popoverTrigger().onPositionChange({
                connectionPair: RIGHT_TOP_POSITION
            } as ConnectedOverlayPositionChange);
            placementFixture.detectChanges();

            expect(spy).toHaveBeenCalledWith('rightTop');
            expect(panel()!.classList).toContain('kbq-popover_placement-right-top');
        });

        it('should try only the prioritised placements', async () => {
            vi.useFakeTimers();

            placementInstance.placementPriority = ['bottom', 'top'];
            placementFixture.detectChanges();

            await open();

            expect(positions()).toHaveLength(2);
            expect(positions()[0]).toMatchObject(BOTTOM_POSITION);
        });

        it('should not offset the positions when the arrow is hidden', async () => {
            vi.useFakeTimers();

            placementInstance.arrow = false;
            placementFixture.detectChanges();

            await open();

            expect(positions().some((pos) => 'offsetX' in pos || 'offsetY' in pos)).toBeFalsy();
        });

        it('should support arrow centering without changing the panel placement', async () => {
            vi.useFakeTimers();

            const triggerElement = placementInstance.trigger().nativeElement;

            triggerElement.getBoundingClientRect = () => {
                if (!triggerElement.isConnected) return new DOMRect();

                return {
                    left: 100,
                    top: 100,
                    right: 300,
                    bottom: 140,
                    width: 200,
                    height: 40,
                    x: 100,
                    y: 100,
                    toJSON: () => ({})
                } as DOMRect;
            };

            placementInstance.placement = 'bottomRight';
            placementInstance.arrowCentered = true;
            placementFixture.detectChanges();

            await open();

            expect(positions().some((position) => 'offsetX' in position || 'offsetY' in position)).toBe(false);

            const popover = overlayContainerElement.querySelector<HTMLElement>('.kbq-popover')!;

            popover.getBoundingClientRect = () => {
                if (!popover.isConnected) return new DOMRect();

                return {
                    left: 100,
                    top: 100,
                    right: 500,
                    bottom: 260,
                    width: 400,
                    height: 160,
                    x: 100,
                    y: 100,
                    toJSON: () => ({})
                } as DOMRect;
            };

            mockPanelLayout(popover, { left: 100, top: 100, width: 400, height: 160 });

            const bottomRight = positions()[0];

            placementInstance
                .popoverTrigger()
                .onPositionChange({ connectionPair: bottomRight } as ConnectedOverlayPositionChange);

            expect(popover.style.getPropertyValue('--kbq-popover-arrow-shift-x')).toBe('-270px');
            expect(popover.style.getPropertyValue('--kbq-popover-arrow-shift-y')).toBe('0px');

            const topLeft: ConnectionPositionPair = {
                originX: 'start',
                originY: 'top',
                overlayX: 'start',
                overlayY: 'bottom'
            };

            placementInstance
                .popoverTrigger()
                .onPositionChange({ connectionPair: topLeft } as ConnectedOverlayPositionChange);

            expect(popover.style.getPropertyValue('--kbq-popover-arrow-shift-x')).toBe('70px');

            placementInstance.origin = { x: 400, y: 160, width: 0, height: 0 };
            placementFixture.detectChanges();
            placementInstance
                .popoverTrigger()
                .onPositionChange({ connectionPair: topLeft } as ConnectedOverlayPositionChange);

            expect(placementInstance.popoverTrigger().getArrowPoint()).toEqual({ x: 400, y: 160 });
            expect(popover.style.getPropertyValue('--kbq-popover-arrow-shift-x')).toBe('270px');

            placementInstance.arrowCentered = false;
            placementFixture.detectChanges();
            placementInstance
                .popoverTrigger()
                .onPositionChange({ connectionPair: topLeft } as ConnectedOverlayPositionChange);

            expect(popover.style.getPropertyValue('--kbq-popover-arrow-shift-x')).toBe('');
            expect(popover.style.getPropertyValue('--kbq-popover-arrow-shift-y')).toBe('');
        });

        it('should keep legacy narrow-trigger positioning while centering the arrow', async () => {
            vi.useFakeTimers();

            const triggerElement = placementInstance.trigger().nativeElement;

            triggerElement.getBoundingClientRect = () => {
                if (!triggerElement.isConnected) return new DOMRect();

                return {
                    left: 100,
                    top: 100,
                    right: 124,
                    bottom: 140,
                    width: 24,
                    height: 40,
                    x: 100,
                    y: 100,
                    toJSON: () => ({})
                } as DOMRect;
            };

            placementInstance.placement = 'bottomRight';
            placementInstance.arrowCentered = true;
            placementFixture.detectChanges();

            await open();

            const positions = () =>
                (
                    placementInstance.popoverTrigger().createOverlay().getConfig()
                        .positionStrategy as FlexibleConnectedPositionStrategy
                ).positions;

            expect(positions()[0].offsetX).toBe(5);

            const popover = overlayContainerElement.querySelector<HTMLElement>('.kbq-popover')!;

            popover.getBoundingClientRect = () => {
                if (!popover.isConnected) return new DOMRect();

                return {
                    left: 105,
                    top: 100,
                    right: 505,
                    bottom: 260,
                    width: 400,
                    height: 160,
                    x: 105,
                    y: 100,
                    toJSON: () => ({})
                } as DOMRect;
            };

            mockPanelLayout(popover, { left: 105, top: 100, width: 400, height: 160 });

            placementInstance.popoverTrigger().onPositionChange({
                connectionPair: positions()[0]
            } as ConnectedOverlayPositionChange);

            expect(popover.style.getPropertyValue('--kbq-popover-arrow-shift-x')).toBe('-340px');
            expect(popover.style.getPropertyValue('--kbq-popover-arrow-shift-y')).toBe('0px');

            await close();
        });

        it('should keep the arrow dropped while stuck to the window', async () => {
            vi.useFakeTimers();

            placementInstance.stickToWindow = 'right';
            placementFixture.detectChanges();

            await open();

            expect(panel()!.classList).toContain('kbq-popover_arrowless');
            expect(overlayContainerElement.querySelector('.kbq-popover__arrow')).toBeFalsy();

            // Every input write re-runs `updateData`, which used to copy the `arrow` input back over the
            // stick-driven decision and resurrect a rotated square detached from the trigger.
            placementInstance.content = 'UPDATED';
            placementFixture.detectChanges();
            await runDueTimers();
            placementFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover__arrow')).toBeFalsy();
        });
    });

    describe('placement and size fallbacks', () => {
        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should warn and fall back to the top placement on an unknown value', async () => {
            vi.useFakeTimers();

            const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
            const fixture = createComponent(PopoverFallbacks);

            readOverlayContainer();

            dispatchMouseEvent(fixture.componentInstance.badPlacement().nativeElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            expect(warn).toHaveBeenCalled();
            expect(overlayContainerElement.querySelector('.kbq-popover_placement-top')).toBeTruthy();
        });

        it('should warn and fall back to the medium size on an unknown value', async () => {
            vi.useFakeTimers();

            const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
            const fixture = createComponent(PopoverFallbacks);

            readOverlayContainer();

            dispatchMouseEvent(fixture.componentInstance.badSize().nativeElement, 'click');
            await runDueTimers();
            fixture.detectChanges();

            expect(warn).toHaveBeenCalled();
            expect(overlayContainerElement.querySelector('.kbq-popover_medium')).toBeTruthy();
        });
    });

    describe('leaks', () => {
        it('should unsubscribe from the global scroll stream on destroy', () => {
            TestBed.configureTestingModule({ imports: [PopoverSimple] });

            const scrolled = new Subject<CdkScrollable | void>();

            vi.spyOn(TestBed.inject(ScrollDispatcher), 'scrolled').mockReturnValue(scrolled);

            const fixture = TestBed.createComponent(PopoverSimple);

            fixture.detectChanges();

            expect(scrolled.observed).toBe(true);

            fixture.destroy();

            expect(scrolled.observed).toBe(false);
        });

        it('should not measure anything on scroll while closed', () => {
            TestBed.configureTestingModule({ imports: [PopoverSimple] });

            const scrolled = new Subject<CdkScrollable | void>();

            vi.spyOn(TestBed.inject(ScrollDispatcher), 'scrolled').mockReturnValue(scrolled);

            const fixture = TestBed.createComponent(PopoverSimple);

            fixture.detectChanges();

            const measure = vi.spyOn(Element.prototype, 'getBoundingClientRect');
            const container = document.createElement('div');

            // A plain document scroll (`scrolled.next()`) never reaches the layout reads at all — the handler
            // bails on the missing container long before them. Emitting the one container the popover does
            // react to leaves the closed-state guard as the only thing between the scroll and two reflows.
            container.classList.add('kbq-hide-nested-popup');
            scrolled.next({ getElementRef: () => new ElementRef<HTMLElement>(container) } as CdkScrollable);

            expect(measure).not.toHaveBeenCalled();

            measure.mockRestore();
            fixture.destroy();
        });
    });

    describe('shown from an effect', () => {
        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should not run the effect again when the popover opens and closes', async () => {
            vi.useFakeTimers();

            const effectFixture = createComponent(PopoverShownByEffect);
            const popoverTrigger = effectFixture.componentInstance.popoverTrigger()!;

            readOverlayContainer();
            await runDueTimers();
            effectFixture.detectChanges();

            expect(popoverTrigger.isOpen).toBe(true);

            popoverTrigger.hide(0);
            await settleClose(effectFixture);

            expect(popoverTrigger.isOpen).toBe(false);
            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeNull();
            expect(effectFixture.componentInstance.runs).toBe(1);
        });

        it('should not make an effect that sets the content run again when the popover closes', async () => {
            vi.useFakeTimers();

            const effectFixture = createComponent(PopoverContentFromEffect);
            const { componentInstance } = effectFixture;
            const popoverTrigger = componentInstance.popoverTrigger()!;

            readOverlayContainer();
            popoverTrigger.show(0);
            await runDueTimers();
            effectFixture.detectChanges();
            componentInstance.content.set('Updated');
            await runDueTimers();
            effectFixture.detectChanges();

            expect(popoverTrigger.isOpen).toBe(true);
            expect(componentInstance.runs.popover).toBe(2);

            popoverTrigger.hide(0);
            await settleClose(effectFixture);

            expect(popoverTrigger.isOpen).toBe(false);
            expect(componentInstance.runs.popover).toBe(2);
        });

        it('should not make an effect that sets the content of a confirm run again when the locale changes', async () => {
            vi.useFakeTimers();

            const effectFixture = createComponent(PopoverContentFromEffect, [
                { provide: KBQ_LOCALE_SERVICE, useClass: KbqLocaleService }
            ]);
            const { componentInstance } = effectFixture;

            readOverlayContainer();
            componentInstance.confirmTrigger()!.show(0);
            await runDueTimers();
            effectFixture.detectChanges();
            componentInstance.content.set('Updated');
            await runDueTimers();
            effectFixture.detectChanges();

            expect(componentInstance.runs.confirm).toBe(2);

            TestBed.inject(KBQ_LOCALE_SERVICE).setLocale('en-US');
            await runDueTimers();
            effectFixture.detectChanges();

            expect(componentInstance.runs.confirm).toBe(2);
        });
    });

    describe('with a tooltip on the same element', () => {
        let tooltipFixture: ComponentFixture<PopoverWithTooltip>;
        let trigger: HTMLElement;

        /** Opens the tooltip by hover and settles its 400 ms enter delay and the deferred reposition. */
        const showTooltip = async () => {
            dispatchMouseEvent(trigger, 'mouseenter');
            tooltipFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(tooltipEnterDelay);
            tooltipFixture.detectChanges();
            await runDueTimers();
            tooltipFixture.detectChanges();
        };

        /** Presses `Escape` inside the open panel, which is what makes the popover restore focus. */
        const pressEscapeInPanel = async () => {
            const panel = overlayContainerElement.querySelector('.kbq-popover')!;

            // The CDK focus trap picks its first tabbable element by geometry, which jsdom never reports —
            // put focus where a browser would have put it on open, so there is something to restore from.
            panel.querySelector<HTMLElement>('button')?.focus();

            dispatchEvent(panel, createKeyboardEvent('keydown', ESCAPE, undefined, 'Escape'));
            await runDueTimers();
            tooltipFixture.detectChanges();
            await runDueTimers();
            tooltipFixture.detectChanges();
        };

        beforeEach(() => {
            tooltipFixture = createComponent(PopoverWithTooltip);
            trigger = tooltipFixture.componentInstance.trigger().nativeElement;

            readOverlayContainer();
        });

        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should hide the tooltip when the popover opens', async () => {
            vi.useFakeTimers();

            await showTooltip();

            expect(overlayContainerElement.textContent).toContain('TOOLTIP');

            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            tooltipFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
            expect(overlayContainerElement.textContent).not.toContain('TOOLTIP');
        });

        it('should not show the tooltip when the popover is closed with Escape', async () => {
            vi.useFakeTimers();

            await showTooltip();

            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            tooltipFixture.detectChanges();

            await pressEscapeInPanel();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeFalsy();
            expect(document.activeElement).toBe(trigger);
            expect(overlayContainerElement.textContent).not.toContain('TOOLTIP');
        });

        it('should release the mute after the popover is closed by an outside click', async () => {
            vi.useFakeTimers();

            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            tooltipFixture.detectChanges();

            dispatchMouseEvent(document.body, 'click');
            await runDueTimers();
            tooltipFixture.detectChanges();
            await runDueTimers();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeFalsy();
            expect(overlayContainerElement.textContent).not.toContain('TOOLTIP');

            // The mute must be released by this closing path too, not just by Escape (the other test above):
            // a genuine mouseleave + mouseenter after the outside click should show the tooltip again.
            dispatchMouseEvent(trigger, 'mouseleave');
            await runDueTimers();
            tooltipFixture.detectChanges();

            await showTooltip();

            expect(overlayContainerElement.textContent).toContain('TOOLTIP');
        });

        it('should show the tooltip again after the pointer leaves and returns to the trigger', async () => {
            vi.useFakeTimers();

            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            tooltipFixture.detectChanges();

            await pressEscapeInPanel();

            dispatchMouseEvent(trigger, 'mouseleave');
            await runDueTimers();
            tooltipFixture.detectChanges();

            await showTooltip();

            expect(overlayContainerElement.textContent).toContain('TOOLTIP');
        });

        it('should not show the tooltip on re-hover while the popover is still open', async () => {
            vi.useFakeTimers();

            await showTooltip();

            expect(overlayContainerElement.textContent).toContain('TOOLTIP');

            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            tooltipFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
            expect(overlayContainerElement.textContent).not.toContain('TOOLTIP');

            dispatchMouseEvent(trigger, 'mouseleave', 100, 100);
            await runDueTimers();
            tooltipFixture.detectChanges();

            await showTooltip();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
            expect(overlayContainerElement.textContent).not.toContain('TOOLTIP');
        });

        it('should show the tooltip on hover while the popover is open when kbqTooltipHideOnSiblingPopup is false', async () => {
            vi.useFakeTimers();

            tooltipFixture.componentInstance.hideOnSiblingPopup = false;
            tooltipFixture.detectChanges();

            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();
            tooltipFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();

            await showTooltip();

            expect(overlayContainerElement.textContent).toContain('TOOLTIP');
        });
    });

    describe('kbqRelativeToPointer', () => {
        let pointerFixture: ComponentFixture<PopoverRelativeToPointer>;
        let pointerInstance: PopoverRelativeToPointer;
        let triggerElement: HTMLElement;
        let hostLeft: number;
        let hostTop: number;

        const resolvedOrigin = () =>
            pointerInstance.popoverTrigger()['getResolvedOrigin']() as {
                x: number;
                y: number;
                width: number;
                height: number;
            };

        const click = async (clientX: number, clientY: number, detail = 1) => {
            triggerElement.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX, clientY, detail }));
            await runDueTimers();
            pointerFixture.detectChanges();
        };

        beforeEach(() => {
            vi.useFakeTimers();
            pointerFixture = createComponent(PopoverRelativeToPointer);
            pointerInstance = pointerFixture.componentInstance;
            triggerElement = pointerInstance.trigger().nativeElement;
            hostLeft = 10;
            hostTop = 20;
            triggerElement.getBoundingClientRect = () =>
                ({
                    x: hostLeft,
                    y: hostTop,
                    left: hostLeft,
                    top: hostTop,
                    right: hostLeft + 200,
                    bottom: hostTop + 40,
                    width: 200,
                    height: 40,
                    toJSON: () => ({})
                }) as DOMRect;
            readOverlayContainer();
        });

        afterEach(() => overlayContainer.ngOnDestroy());

        it('should anchor to the click and follow the host when it moves', async () => {
            await click(80, 60);

            const origin = resolvedOrigin();

            expect(origin).toMatchObject({ x: 80, y: 60, width: 0, height: 0 });

            hostLeft = 30;
            hostTop = 50;
            await Promise.resolve();

            expect(origin).toMatchObject({ x: 100, y: 90, width: 0, height: 0 });
        });

        it('should ignore a synthetic click with detail zero', async () => {
            await click(80, 60, 0);

            expect(resolvedOrigin()).toBe(triggerElement);
        });

        it.each([ENTER, SPACE])('should keep keyboard opening on the host for key code %s', async (keyCode) => {
            dispatchKeyboardEvent(triggerElement, 'keydown', keyCode);
            await runDueTimers();
            pointerFixture.detectChanges();

            expect(resolvedOrigin()).toBe(triggerElement);
        });

        it('should not reuse the previous click for a programmatic open', async () => {
            await click(80, 60);
            pointerInstance.popoverTrigger().hide(0);
            await settleClose(pointerFixture);

            pointerInstance.popoverTrigger().show();
            await runDueTimers();
            pointerFixture.detectChanges();

            expect(resolvedOrigin()).toBe(triggerElement);
        });

        it('should keep hover opening on the host', async () => {
            pointerInstance.triggers = 'hover';
            pointerFixture.detectChanges();

            dispatchMouseEvent(triggerElement, 'mouseenter', 80, 60);
            await runDueTimers();
            pointerFixture.detectChanges();

            expect(resolvedOrigin()).toBe(triggerElement);
        });

        it('should prefer an explicitly configured origin', async () => {
            pointerInstance.origin = { x: 200, y: 160, width: 0, height: 0 };
            pointerFixture.detectChanges();

            await click(80, 60);

            expect(resolvedOrigin()).toBe(pointerInstance.origin);
        });

        it('should move an open popover to a second real click without closing it', async () => {
            await click(80, 60);

            const overlayRef = pointerInstance.popoverTrigger().overlayRef!;
            const updatePosition = vi.spyOn(overlayRef, 'updatePosition');
            const strategy = overlayRef.getConfig().positionStrategy as FlexibleConnectedPositionStrategy;
            const withLockedPosition = vi.spyOn(strategy, 'withLockedPosition');
            const component = pointerInstance.popoverTrigger()['instance'] as KbqPopoverComponent;
            const updateArrowPosition = vi.spyOn(component, 'updateArrowPosition');

            await click(120, 90);

            expect(pointerInstance.popoverTrigger().getPointerPoint()).toEqual({ x: 120, y: 90 });
            expect(updatePosition).toHaveBeenCalled();
            expect(withLockedPosition.mock.calls).toEqual([[false], [true]]);
            expect(updateArrowPosition).toHaveBeenCalled();
            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
        });

        it('should cancel a pending hide when a real click moves an attached popover', async () => {
            await click(80, 60);

            pointerInstance.popoverTrigger().hide(100);

            await click(120, 90);
            await vi.advanceTimersByTimeAsync(101);
            pointerFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
            expect(pointerInstance.popoverTrigger().getPointerPoint()).toEqual({ x: 120, y: 90 });
        });

        it('should write the horizontal arrow shift after a position change', async () => {
            await click(340, 220);

            const panel = positionPanel({
                originX: 'center',
                originY: 'top',
                overlayX: 'center',
                overlayY: 'bottom'
            });

            expect(panel.style.getPropertyValue('--kbq-popover-arrow-shift-x')).toBe('90px');
            expect(panel.style.getPropertyValue('--kbq-popover-arrow-shift-y')).toBe('0px');
        });

        it('should write the vertical arrow shift after a position change', async () => {
            await click(340, 220);

            const panel = positionPanel({
                originX: 'end',
                originY: 'center',
                overlayX: 'start',
                overlayY: 'center'
            });

            expect(panel.style.getPropertyValue('--kbq-popover-arrow-shift-x')).toBe('0px');
            expect(panel.style.getPropertyValue('--kbq-popover-arrow-shift-y')).toBe('40px');
        });

        it('should not write unchanged arrow shifts again', async () => {
            await click(340, 220);

            const connectionPair: ConnectionPositionPair = {
                originX: 'center',
                originY: 'top',
                overlayX: 'center',
                overlayY: 'bottom'
            };

            positionPanel(connectionPair);

            const component = pointerInstance.popoverTrigger()['instance'] as KbqPopoverComponent;
            const setStyle = vi.spyOn(component['renderer'], 'setStyle');

            positionPanel(connectionPair);

            expect(setStyle).not.toHaveBeenCalled();
        });

        it('should recalculate the arrow after the entrance geometry is replaced by the visible panel', async () => {
            await click(340, 220);

            const panel = positionPanel({
                originX: 'end',
                originY: 'center',
                overlayX: 'start',
                overlayY: 'center'
            });

            expect(panel.style.getPropertyValue('--kbq-popover-arrow-shift-y')).toBe('40px');

            panel.getBoundingClientRect = () =>
                ({
                    left: 79,
                    top: 0,
                    right: 279,
                    bottom: 72,
                    width: 200,
                    height: 72,
                    x: 79,
                    y: 0,
                    toJSON: () => ({})
                }) as DOMRect;

            mockPanelLayout(panel, { left: 79, top: 0, width: 200, height: 72 });

            const component = pointerInstance.popoverTrigger()['instance'] as KbqPopoverComponent;

            component.visibleChange.emit(true);

            expect(panel.style.getPropertyValue('--kbq-popover-arrow-shift-x')).toBe('0px');
            expect(panel.style.getPropertyValue('--kbq-popover-arrow-shift-y')).toBe('6px');
        });

        it.each(['origin', 'arrow', 'stick-to-window'])('should clear stale arrow shifts for %s', async (mode) => {
            await click(340, 220);

            const connectionPair: ConnectionPositionPair = {
                originX: 'center',
                originY: 'top',
                overlayX: 'center',
                overlayY: 'bottom'
            };
            const panel = positionPanel(connectionPair);

            expect(panel.style.getPropertyValue('--kbq-popover-arrow-shift-x')).toBe('90px');

            if (mode === 'origin') {
                pointerInstance.origin = { x: 200, y: 160, width: 0, height: 0 };
                pointerFixture.detectChanges();
            } else if (mode === 'arrow') {
                pointerInstance.popoverTrigger().arrow = false;
                pointerInstance.popoverTrigger().updateData();
            } else {
                pointerInstance.popoverTrigger().stickToWindow = 'top';
                pointerInstance.popoverTrigger().updateData();
            }

            positionPanel(connectionPair);

            expect(panel.style.getPropertyValue('--kbq-popover-arrow-shift-x')).toBe('');
            expect(panel.style.getPropertyValue('--kbq-popover-arrow-shift-y')).toBe('');
        });

        function positionPanel(connectionPair: ConnectionPositionPair): HTMLElement {
            const panel = overlayContainerElement.querySelector<HTMLElement>('.kbq-popover')!;

            panel.getBoundingClientRect = () =>
                ({
                    left: 100,
                    top: 100,
                    right: 400,
                    bottom: 260,
                    width: 300,
                    height: 160,
                    x: 100,
                    y: 100,
                    toJSON: () => ({})
                }) as DOMRect;

            mockPanelLayout(panel, { left: 100, top: 100, width: 300, height: 160 });

            pointerInstance.popoverTrigger().onPositionChange({ connectionPair } as ConnectedOverlayPositionChange);

            return panel;
        }
    });

    describe('origin', () => {
        let originFixture: ComponentFixture<PopoverOrigin>;
        let originInstance: PopoverOrigin;
        let triggerElement: HTMLElement;

        const openPopover = async () => {
            originInstance.visible = true;
            originFixture.detectChanges();
            await runDueTimers();
            originFixture.detectChanges();
        };

        const positionStrategy = () =>
            originInstance.popoverTrigger().overlayRef!.getConfig()
                .positionStrategy as FlexibleConnectedPositionStrategy;

        beforeEach(() => {
            originFixture = createComponent(PopoverOrigin);
            originInstance = originFixture.componentInstance;
            triggerElement = originInstance.trigger().nativeElement;
            readOverlayContainer();
        });

        it('should connect the panel to the origin it was opened with', async () => {
            vi.useFakeTimers();

            const flexibleConnectedTo = vi.spyOn(TestBed.inject(OverlayPositionBuilder), 'flexibleConnectedTo');

            originInstance.origin = { x: 40, y: 80, width: 0, height: 16 };
            originFixture.detectChanges();
            await openPopover();

            expect(flexibleConnectedTo).toHaveBeenCalledWith(originInstance.origin);
        });

        it('should move an open panel to a new origin', async () => {
            vi.useFakeTimers();

            await openPopover();

            const setOrigin = vi.spyOn(positionStrategy(), 'setOrigin');
            const updatePosition = vi.spyOn(originInstance.popoverTrigger().overlayRef!, 'updatePosition');

            originInstance.origin = { x: 40, y: 80, width: 0, height: 16 };
            originFixture.detectChanges();

            expect(setOrigin).toHaveBeenLastCalledWith(originInstance.origin);
            expect(updatePosition).toHaveBeenCalled();
        });

        it('should anchor the panel back to the trigger when the origin is cleared', async () => {
            vi.useFakeTimers();

            originInstance.origin = { x: 40, y: 80, width: 0, height: 16 };
            originFixture.detectChanges();
            await openPopover();

            const setOrigin = vi.spyOn(positionStrategy(), 'setOrigin');

            originInstance.origin = null;
            originFixture.detectChanges();

            expect(setOrigin).toHaveBeenLastCalledWith(triggerElement);
        });

        it('should carry an origin bound between two opens into the strategy', async () => {
            vi.useFakeTimers();

            await openPopover();

            const setOrigin = vi.spyOn(positionStrategy(), 'setOrigin');

            originInstance.visible = false;
            originFixture.detectChanges();
            await settleClose(originFixture);

            // The overlay and its strategy are created once and reused, so a closed pop-up has to take the
            // new origin too — nothing re-connects the strategy on the next open.
            originInstance.origin = { x: 40, y: 80, width: 0, height: 16 };
            originFixture.detectChanges();

            expect(setOrigin).toHaveBeenLastCalledWith(originInstance.origin);
        });

        // jsdom lays nothing out, so the focus trap finds nothing tabbable and `activeElement` never
        // moves either way; the call it makes is the only thing that separates the two modes here.
        it('should move the focus into the panel by default', async () => {
            vi.useFakeTimers();

            const focusFirstTabbableElement = vi.spyOn(FocusTrap.prototype, 'focusFirstTabbableElement');

            await openPopover();

            expect(focusFirstTabbableElement).toHaveBeenCalled();
        });

        it('should leave the focus alone when autoFocus is off', async () => {
            vi.useFakeTimers();

            const focusFirstTabbableElement = vi.spyOn(FocusTrap.prototype, 'focusFirstTabbableElement');

            originInstance.autoFocus = false;
            originFixture.detectChanges();
            await openPopover();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();
            expect(focusFirstTabbableElement).not.toHaveBeenCalled();
        });
    });

    describe('panel rendered without a trigger', () => {
        // `KbqPopoverComponent` is exported, so a consumer can render the panel on its own. The trigger is
        // what normally closes it, and reaching for one that was never assigned used to throw on the first
        // Escape.
        it('should hide itself on escape rather than throw', async () => {
            vi.useFakeTimers();

            const panelFixture = createComponent(KbqPopoverComponent);

            expect(panelFixture.componentInstance.trigger).toBeUndefined();
            expect(() => panelFixture.componentInstance.onEscape()).not.toThrow();

            await runDueTimers();
        });
    });

    describe('overlay layer', () => {
        let layerFixture: ComponentFixture<PopoverInOverlayLayer>;
        let layerInstance: PopoverInOverlayLayer;

        const getLayer = (): HTMLElement =>
            layerFixture.nativeElement.querySelector('[kbqOverlayLayer] > .kbq-overlay-layer');

        beforeEach(() => {
            vi.useFakeTimers();
            layerFixture = createComponent(PopoverInOverlayLayer);
            layerInstance = layerFixture.componentInstance;
            readOverlayContainer();
        });

        afterEach(() => {
            overlayContainer.ngOnDestroy();
        });

        it('should render the panel of a trigger inside the element into its overlay layer', async () => {
            await openAndAssertPopover(layerFixture, layerInstance.popover());

            expect(layerInstance.popoverTrigger().overlayRef!.hostElement.parentElement).toBe(getLayer());
        });

        it('should keep a panel stuck to a window edge in the application-wide container', async () => {
            layerInstance.stickToWindow = 'top';
            layerFixture.detectChanges();
            await openAndAssertPopover(layerFixture, layerInstance.popover());

            expect(layerInstance.popoverTrigger().overlayRef!.hostElement.parentElement).toBe(overlayContainerElement);
        });

        it('should keep a tooltip inside the element in the application-wide container', async () => {
            dispatchMouseEvent(layerInstance.tooltip().nativeElement, 'mouseenter');
            layerFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(tooltipEnterDelay);
            layerFixture.detectChanges();

            expect(layerInstance.tooltipTrigger().overlayRef!.hostElement.parentElement).toBe(overlayContainerElement);
        });
    });

    describe('binding changed to undefined', () => {
        let undefinedFixture: ComponentFixture<PopoverUndefinedInputs>;
        let undefinedInstance: PopoverUndefinedInputs;

        beforeEach(() => {
            vi.useFakeTimers();

            undefinedFixture = createComponent(PopoverUndefinedInputs);
            undefinedInstance = undefinedFixture.componentInstance;

            readOverlayContainer();
        });

        afterEach(() => overlayContainer.ngOnDestroy());

        const element = document.createElement('div');
        const cases: {
            binding: string;
            field: keyof PopoverUndefinedInputs;
            value: unknown;
            read: (trigger: KbqPopoverTrigger) => unknown;
            reset: unknown;
        }[] = [
            {
                binding: 'kbqTrigger',
                field: 'triggers',
                value: 'hover',
                read: (t) => t.trigger,
                reset: 'click, keydown'
            },
            {
                binding: 'kbqPopoverStickToWindow',
                field: 'stickToWindow',
                value: 'right',
                read: (t) => t.stickToWindow,
                reset: undefined
            },
            {
                binding: 'kbqPopoverContainer',
                field: 'container',
                value: element,
                read: (t) => t.container,
                reset: undefined
            },
            {
                binding: 'kbqPopoverBackdropClass',
                field: 'backdropClass',
                value: 'custom-backdrop',
                read: (t) => t.backdropClass,
                reset: 'cdk-overlay-transparent-backdrop'
            },
            { binding: 'kbqPopoverSize', field: 'size', value: 'large', read: (t) => t.size, reset: 'medium' },
            {
                binding: 'kbqPopoverClass',
                field: 'customClass',
                value: 'custom',
                read: (t) => t.customClass,
                reset: ''
            },
            { binding: 'kbqPopoverContent', field: 'content', value: 'Content', read: (t) => t.content, reset: '' },
            { binding: 'kbqPopoverFooter', field: 'footer', value: 'Footer', read: (t) => t.footer, reset: '' },
            {
                binding: 'kbqPopoverContext',
                field: 'context',
                value: { a: 1 },
                read: (t) => t.context,
                reset: undefined
            },
            { binding: 'kbqPopoverOrigin', field: 'origin', value: element, read: (t) => t.popoverOrigin, reset: null },
            {
                binding: 'kbqPopoverArrowCentered',
                field: 'arrowCentered',
                value: true,
                read: (t) => t.arrowCentered,
                reset: false
            },
            {
                binding: 'kbqPopoverPlacementPriority',
                field: 'placementPriority',
                value: ['bottom'],
                read: (t) => t.popoverPlacementPriority,
                reset: null
            },
            {
                binding: 'kbqPopoverPlacement',
                field: 'placement',
                value: 'right',
                read: (t) => t.popoverPlacement,
                reset: 'top'
            },
            {
                binding: 'kbqPopoverHideIfNotInViewPort',
                field: 'hideIfNotInViewPort',
                value: false,
                read: (t) => t.popoverHideIfNotInViewPort(),
                reset: true
            },
            { binding: 'kbqEnterDelay', field: 'enterDelay', value: 100, read: (t) => t.enterDelay, reset: 0 },
            { binding: 'kbqLeaveDelay', field: 'leaveDelay', value: 300, read: (t) => t.leaveDelay, reset: 0 },
            {
                binding: 'kbqPopoverOffset',
                field: 'offset',
                value: 20,
                read: (t) => t.offset,
                reset: defaultOffsetYWithArrow
            }
        ];

        for (const { binding, field, value, read, reset } of cases) {
            it(`should reset ${binding} to its default once the binding changes to undefined`, () => {
                Object.assign(undefinedInstance, { [field]: value });
                undefinedFixture.detectChanges();

                expect(read(undefinedInstance.popoverTrigger())).toEqual(value);

                Object.assign(undefinedInstance, { [field]: undefined });
                undefinedFixture.detectChanges();

                expect(read(undefinedInstance.popoverTrigger())).toEqual(reset);
            });
        }

        it('should reset kbqPopoverHideIfNotInViewPort to its default once the binding changes to null', () => {
            undefinedInstance.hideIfNotInViewPort = false;
            undefinedFixture.detectChanges();
            undefinedInstance.hideIfNotInViewPort = null;
            undefinedFixture.detectChanges();

            expect(undefinedInstance.popoverTrigger().popoverHideIfNotInViewPort()).toBe(true);
        });

        it('should restore the hover leave delay once kbqLeaveDelay changes to undefined', () => {
            undefinedInstance.triggers = 'hover';
            undefinedInstance.leaveDelay = 0;
            undefinedFixture.detectChanges();
            undefinedInstance.leaveDelay = undefined;
            undefinedFixture.detectChanges();

            expect(undefinedInstance.popoverTrigger().leaveDelay).toBe(defaultHoverLeaveDelay);
        });

        it('should reset kbqPopoverOffset to its default once the binding changes to null', () => {
            undefinedInstance.offset = 20;
            undefinedFixture.detectChanges();
            undefinedInstance.offset = null;
            undefinedFixture.detectChanges();

            expect(undefinedInstance.popoverTrigger().offset).toBe(defaultOffsetYWithArrow);
        });

        it('should drop the header once its binding changes to undefined', async () => {
            undefinedInstance.content = 'Content';
            undefinedInstance.header = 'Header';
            undefinedFixture.detectChanges();

            await openAndAssertPopover(undefinedFixture, undefinedInstance.trigger());

            expect(overlayContainerElement.querySelector('.kbq-popover__header')?.textContent).toContain('Header');

            undefinedInstance.header = undefined;
            undefinedFixture.detectChanges();
            await runDueTimers();

            expect(overlayContainerElement.querySelector('.kbq-popover__header')).toBeNull();
            expect(overlayContainerElement.querySelector('.kbq-popover')!.getAttribute('aria-labelledby')).toBeNull();
        });

        it('should drop the accessible name once kbqPopoverAriaLabel changes to undefined', async () => {
            undefinedInstance.content = 'Content';
            undefinedInstance.ariaLabel = 'Name';
            undefinedFixture.detectChanges();

            await openAndAssertPopover(undefinedFixture, undefinedInstance.trigger());

            const panel = overlayContainerElement.querySelector('.kbq-popover')!;

            expect(panel.getAttribute('aria-label')).toBe('Name');

            undefinedInstance.ariaLabel = undefined;
            undefinedFixture.detectChanges();
            await runDueTimers();

            expect(panel.getAttribute('aria-label')).toBeNull();
        });

        it('should close the popover once kbqPopoverVisible changes to undefined', async () => {
            undefinedInstance.content = 'Content';
            undefinedInstance.visible = true;
            undefinedFixture.detectChanges();
            await runDueTimers();
            undefinedFixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeTruthy();

            undefinedInstance.visible = undefined;
            undefinedFixture.detectChanges();
            await settleClose(undefinedFixture);

            expect(overlayContainerElement.querySelector('.kbq-popover')).toBeNull();
        });
    });

    describe('confirm texts bound to undefined', () => {
        afterEach(() => overlayContainer.ngOnDestroy());

        it('should fall back to the locale texts once the bindings change to undefined', async () => {
            vi.useFakeTimers();

            const confirmFixture = createComponent(PopoverConfirmUndefinedTexts);
            const confirmInstance = confirmFixture.componentInstance;

            readOverlayContainer();

            confirmInstance.confirmText = 'Custom question';
            confirmInstance.confirmButtonText = 'Custom button';
            confirmFixture.detectChanges();
            confirmInstance.confirmText = undefined;
            confirmInstance.confirmButtonText = undefined;
            confirmFixture.detectChanges();

            await openAndAssertPopover(confirmFixture, confirmInstance.trigger());

            expect(overlayContainerElement.querySelector('.kbq-popover-confirm button')!.textContent!.trim()).toBe(
                ruRULocaleData.popoverConfirm.confirmButtonText
            );
            expect(
                overlayContainerElement.querySelector('.kbq-popover-confirm .kbq-popover__content div')!.textContent
            ).toBe(ruRULocaleData.popoverConfirm.confirmText);
        });
    });

    describe('kbqLeaveDelay', () => {
        it('should coerce a static attribute to a number', () => {
            const leaveDelayFixture = createComponent(PopoverStaticLeaveDelay);

            expect(leaveDelayFixture.componentInstance.popoverTrigger().leaveDelay).toBe(0);
        });
    });

    // The modal yields Escape only to a control that consumed it to close a popup of its own.
    describe('inside a modal', () => {
        let content: PopoverInModal;
        let modalClosing: Mock;

        const isOpen = () => !!overlayContainerElement.querySelector('.kbq-popover');

        const pressEscape = async (element: Element) => {
            dispatchKeyboardEvent(element, 'keydown', ESCAPE, undefined, 'Escape');
            await vi.advanceTimersByTimeAsync(defaultHoverLeaveDelay);
        };

        const focusTrigger = async () => {
            const trigger = content.focusTrigger().nativeElement;

            trigger.focus();
            dispatchFakeEvent(trigger, 'focus');
            await runDueTimers();

            return trigger;
        };

        beforeEach(async () => {
            vi.useFakeTimers();
            TestBed.configureTestingModule({ imports: [PopoverInModal] });

            const modalRef = TestBed.inject(KbqModalService).open({ kbqComponent: PopoverInModal });

            modalClosing = vi.fn();
            modalRef.beforeClose.subscribe(modalClosing);
            await vi.advanceTimersByTimeAsync(MODAL_ANIMATE_DURATION);
            content = modalRef.getContentComponent();
            readOverlayContainer();
        });

        afterEach(() => overlayContainer.ngOnDestroy());

        it('should close a popover that keeps focus on its trigger, and the modal on the next Escape', async () => {
            const trigger = await focusTrigger();

            expect(isOpen()).toBe(true);

            await pressEscape(trigger);

            expect(isOpen()).toBe(false);
            expect(modalClosing).not.toHaveBeenCalled();

            await pressEscape(trigger);

            expect(modalClosing).toHaveBeenCalledTimes(1);
        });

        it('should leave Escape to the modal while kbqPopoverPreventClose keeps the popover open', async () => {
            content.preventClose.set(true);
            await runDueTimers();

            const trigger = await focusTrigger();

            expect(isOpen()).toBe(true);

            await pressEscape(trigger);

            expect(modalClosing).toHaveBeenCalledTimes(1);
        });

        it('should close a panel in an overlay layer of the modal, and the modal on the next Escape', async () => {
            const trigger = content.layerTrigger().nativeElement;

            dispatchMouseEvent(trigger, 'click');
            await runDueTimers();

            await pressEscape(overlayContainerElement.querySelector('.kbq-popover')!);

            expect(isOpen()).toBe(false);
            expect(modalClosing).not.toHaveBeenCalled();

            await pressEscape(trigger);

            expect(modalClosing).toHaveBeenCalledTimes(1);
        });
    });
});

@Component({
    selector: 'popover-undefined-inputs',
    imports: [KbqPopoverModule],
    template: `
        <button
            #trigger
            kbqPopover
            [kbqTrigger]="triggers"
            [kbqPopoverStickToWindow]="stickToWindow"
            [kbqPopoverContainer]="container"
            [kbqPopoverBackdropClass]="backdropClass"
            [kbqPopoverSize]="size"
            [kbqPopoverClass]="customClass"
            [kbqPopoverHeader]="header"
            [kbqPopoverContent]="content"
            [kbqPopoverFooter]="footer"
            [kbqPopoverContext]="context"
            [kbqPopoverAriaLabel]="ariaLabel"
            [kbqPopoverOrigin]="origin"
            [kbqPopoverArrowCentered]="arrowCentered"
            [kbqPopoverPlacementPriority]="placementPriority"
            [kbqPopoverPlacement]="placement"
            [kbqPopoverVisible]="visible"
            [kbqPopoverHideIfNotInViewPort]="hideIfNotInViewPort"
            [kbqEnterDelay]="enterDelay"
            [kbqLeaveDelay]="leaveDelay"
            [kbqPopoverOffset]="offset"
        >
            Trigger
        </button>
    `
})
class PopoverUndefinedInputs {
    readonly trigger = viewChild.required<ElementRef>('trigger');
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);

    triggers: string | undefined;
    stickToWindow: KbqStickToWindowPlacementValues | undefined;
    container: HTMLElement | undefined;
    backdropClass: string | undefined;
    size: 'small' | 'medium' | 'large' | undefined;
    customClass: string | undefined;
    header: string | undefined;
    content: string | undefined;
    footer: string | undefined;
    context: object | undefined;
    ariaLabel: string | undefined;
    origin: KbqOverlayOrigin | undefined;
    arrowCentered: boolean | undefined;
    placementPriority: KbqPopUpPlacementValues[] | undefined;
    placement: KbqPopUpPlacementValues | undefined;
    visible: boolean | undefined;
    hideIfNotInViewPort: boolean | null | undefined;
    enterDelay: number | undefined;
    leaveDelay: number | undefined;
    offset: number | null | undefined;
}

@Component({
    selector: 'popover-confirm-undefined-texts',
    imports: [KbqPopoverModule],
    template: `
        <button
            #trigger
            kbqPopoverConfirm
            [kbqPopoverConfirmText]="confirmText"
            [kbqPopoverConfirmButtonText]="confirmButtonText"
        >
            Delete
        </button>
    `
})
class PopoverConfirmUndefinedTexts {
    readonly trigger = viewChild.required<ElementRef>('trigger');

    confirmText: string | undefined;
    confirmButtonText: string | undefined;
}

@Component({
    selector: 'popover-static-leave-delay',
    imports: [KbqPopoverModule],
    template: `
        <button kbqPopover kbqTrigger="hover" kbqLeaveDelay="0" kbqPopoverContent="Content">Trigger</button>
    `
})
class PopoverStaticLeaveDelay {
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);
}

@Component({
    selector: 'popover-simple',
    imports: [KbqPopoverModule],
    template: `
        <button kbqPopover kbqPopoverContent="test">Popover Trigger</button>
    `
})
class PopoverSimple {
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);
    readonly triggerElementRef = viewChild.required(KbqPopoverTrigger, { read: ElementRef });
}

@Component({
    selector: 'popover-shown-by-effect',
    imports: [KbqPopoverModule],
    template: `
        <button kbqPopover kbqTrigger="manual" kbqPopoverContent="EFFECT">Trigger</button>
    `
})
class PopoverShownByEffect {
    readonly popoverTrigger = viewChild(KbqPopoverTrigger);

    /** How many times the effect below opened the popover. */
    runs = 0;

    constructor() {
        effect(() => {
            const trigger = this.popoverTrigger();

            if (!trigger) return;

            this.runs++;
            trigger.show(0);
        });
    }
}

@Component({
    selector: 'popover-content-from-effect',
    imports: [KbqPopoverModule],
    template: `
        <button kbqPopover kbqTrigger="manual">Trigger</button>
        <button kbqPopoverConfirm kbqTrigger="manual">Confirm</button>
    `
})
class PopoverContentFromEffect {
    readonly popoverTrigger = viewChild(KbqPopoverTrigger);
    readonly confirmTrigger = viewChild(KbqPopoverConfirmTrigger);

    readonly content = signal('Content');

    /** How many times each effect below wrote the content. */
    readonly runs = { popover: 0, confirm: 0 };

    constructor() {
        effect(() => {
            const content = this.content();
            const trigger = this.popoverTrigger();

            if (!trigger) return;

            this.runs.popover++;
            trigger.content = content;
        });

        effect(() => {
            const content = this.content();
            const trigger = this.confirmTrigger();

            if (!trigger) return;

            this.runs.confirm++;
            trigger.content = content;
        });
    }
}

@Component({
    selector: 'popover-close-on-scroll',
    imports: [KbqPopoverModule],
    template: `
        <button kbqPopover kbqTrigger="manual" kbqPopoverContent="CONTENT" [kbqPopoverCloseOnScroll]="true">
            trigger
        </button>
    `
})
class PopoverCloseOnScroll {
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);
}

@Component({
    selector: 'popover-test-component',
    imports: [KbqPopoverModule],
    template: `
        <button #test1 kbqPopover kbqTrigger="hover" kbqPopoverContent="_TEST1">_TEST1asdasd</button>
        <button
            #test2
            kbqPopover
            kbqPopoverContent="_TEST2"
            kbqTrigger="manual"
            [kbqPopoverVisible]="popoverVisibility"
        >
            _TEST2
        </button>
        <button #test3 kbqPopover kbqTrigger="focus" kbqPopoverContent="_TEST3">_TEST3</button>

        <button #test4 kbqPopover kbqTrigger="hover" kbqPopoverHeader="_TEST4">_TEST4</button>
        <button #test5 kbqPopover kbqTrigger="hover" kbqPopoverContent="_TEST5">_TEST5</button>
        <button #test6 kbqPopover kbqTrigger="hover" kbqPopoverFooter="_TEST6">_TEST6</button>

        <button #test7 kbqPopover kbqPopoverClass="_TEST7" kbqPopoverContent="_TEST7">_TEST7</button>
        <!-- Not a button on purpose: the keyboard trigger has to work on any focusable host. -->
        <div #test8 tabindex="0" kbqPopover kbqPopoverClass="_TEST8" kbqPopoverContent="_TEST8">_TEST8</div>
    `
})
class PopoverTestComponent {
    readonly test1 = viewChild.required<ElementRef>('test1');
    readonly test2 = viewChild.required<ElementRef>('test2');
    readonly test3 = viewChild.required<ElementRef>('test3');
    readonly test4 = viewChild.required<ElementRef>('test4');
    readonly test5 = viewChild.required<ElementRef>('test5');
    readonly test6 = viewChild.required<ElementRef>('test6');
    readonly test7 = viewChild.required<ElementRef>('test7');
    readonly test8 = viewChild.required<ElementRef>('test8');

    popoverVisibility: boolean = false;
}

@Component({
    selector: 'popover-confirm-test-component',
    imports: [KbqPopoverModule],
    template: `
        <button #test8 kbqPopoverConfirm>_TEST8</button>
        <button #test9 kbqPopoverConfirm kbqPopoverConfirmText="new confirm text">_TEST9</button>
        <button #test10 kbqPopoverConfirm kbqPopoverConfirmButtonText="new button text">_TEST10</button>
        <button
            #test11
            kbqPopoverConfirm
            [kbqPopoverConfirmText]="confirmText"
            [kbqPopoverConfirmCancelButtonText]="cancelButtonText"
            (confirm)="onConfirm()"
        >
            _TEST11
        </button>
        <button #test13 kbqPopoverConfirm kbqTrigger="hover">_TEST13</button>
    `
})
class PopoverConfirmTestComponent {
    readonly test8 = viewChild.required<ElementRef>('test8');
    readonly test9 = viewChild.required<ElementRef>('test9');
    readonly test10 = viewChild.required<ElementRef>('test10');
    readonly test11 = viewChild.required<ElementRef>('test11');
    readonly test13 = viewChild.required<ElementRef>('test13');

    confirmText = 'initial confirm text';
    cancelButtonText: string | undefined;

    onConfirm() {
        return;
    }
}

@Component({
    selector: 'popover-confirm-with-providers-test-component',
    imports: [KbqPopoverModule],
    template: `
        <button #test12 kbqPopoverConfirm>_TEST12</button>
    `,
    providers: [
        { provide: KBQ_POPOVER_CONFIRM_TEXT, useValue: 'provided confirm text' },
        { provide: KBQ_POPOVER_CONFIRM_BUTTON_TEXT, useValue: 'provided button text' }
    ]
})
class PopoverConfirmWithProvidersTestComponent {
    readonly test12 = viewChild.required<ElementRef>('test12');
}

@Component({
    selector: 'popover-with-template-ref',
    imports: [KbqPopoverModule],
    template: `
        <ng-template #popoverHeaderTemplate let-ctx>{{ ctx.header }}</ng-template>
        <ng-template #popoverContentTemplate let-ctx>{{ ctx.content }}</ng-template>
        <ng-template #popoverFooterTemplate let-ctx>{{ ctx.footer }}</ng-template>
        <button
            #trigger
            kbqPopover
            kbqTrigger="hover"
            [kbqPopoverHeader]="popoverHeaderTemplate"
            [kbqPopoverContent]="popoverContentTemplate"
            [kbqPopoverFooter]="popoverFooterTemplate"
            [kbqPopoverContext]="context"
        >
            Button
        </button>
    `
})
class PopoverWithTemplateRef {
    readonly trigger = viewChild.required<ElementRef>('trigger');

    context = { header: 'header', content: 'content', footer: 'footer' };
}

@Component({
    selector: 'popover-closing-behavior',
    imports: [KbqPopoverModule],
    template: `
        <ng-template #templateHeader>TEMPLATE HEADER</ng-template>
        <button #outside>Outside</button>
        <button
            #trigger
            kbqPopover
            kbqPopoverContent="CONTENT"
            [kbqPopoverHeader]="header"
            [kbqPopoverAriaLabel]="ariaLabel"
            [kbqPopoverDisabled]="disabled"
            [kbqPopoverPreventClose]="preventClose"
            [kbqPopoverHasBackdrop]="hasBackdrop"
            [kbqPopoverBackdropClass]="backdropClass"
            [kbqPopoverHasCloseButton]="hasCloseButton"
            [kbqPopoverCloseOnScroll]="closeOnScroll"
            (kbqPopoverVisibleChange)="onVisibleChange($event)"
        >
            Trigger
        </button>
    `
})
class PopoverClosingBehavior {
    readonly outside = viewChild.required<ElementRef>('outside');
    readonly trigger = viewChild.required<ElementRef>('trigger');
    readonly templateHeader = viewChild.required<TemplateRef<unknown>>('templateHeader');
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);

    header: string | TemplateRef<unknown> = 'HEADER';
    ariaLabel: string | undefined;
    disabled = false;
    preventClose = false;
    hasBackdrop = false;
    backdropClass = 'cdk-overlay-transparent-backdrop';
    hasCloseButton = false;
    closeOnScroll: boolean | null = null;

    onVisibleChange(_value: boolean) {
        return;
    }
}

@Component({
    selector: 'popover-hover-behavior',
    imports: [KbqPopoverModule],
    template: `
        <button #outside>Outside</button>
        <button #trigger kbqPopover kbqTrigger="hover" kbqPopoverContent="HOVER">Hover</button>
        <button #instantTrigger kbqPopover kbqTrigger="hover" kbqLeaveDelay="0" kbqPopoverContent="INSTANT">
            Instant
        </button>
        <button
            #closable
            kbqPopover
            kbqTrigger="hover"
            kbqPopoverHasCloseButton
            kbqPopoverHeader="HEADER"
            kbqPopoverContent="CLOSABLE"
        >
            Closable
        </button>
        <button #keyboard kbqPopover kbqTrigger="hover, keydown" kbqPopoverContent="KEYBOARD">Keyboard</button>
    `
})
class PopoverHoverBehavior {
    readonly outside = viewChild.required<ElementRef>('outside');
    readonly trigger = viewChild.required<ElementRef>('trigger');
    readonly instantTrigger = viewChild.required<ElementRef>('instantTrigger');
    readonly closable = viewChild.required<ElementRef>('closable');
    readonly keyboard = viewChild.required<ElementRef>('keyboard');
    readonly keyboardTrigger = viewChild.required('keyboard', { read: KbqPopoverTrigger });
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);
}

@Component({
    selector: 'popover-safe-area',
    imports: [KbqPopoverModule, KbqSafeArea],
    template: `
        <input #outside aria-label="Outside focus target" />
        <button
            #trigger
            kbqPopover
            kbqPopoverHasCloseButton
            kbqPopoverHeader="HEADER"
            kbqPopoverContent="SAFE AREA"
            kbqSafeArea
        >
            Click
        </button>
        <button #hover kbqPopover kbqTrigger="hover" kbqPopoverContent="HOVER" kbqSafeArea>Hover</button>
        <button #disabled kbqPopover kbqPopoverContent="DISABLED" kbqSafeArea [kbqPopoverDisabled]="disabledState()">
            Disabled
        </button>
        <button #backdrop kbqPopover kbqPopoverHasBackdrop kbqPopoverContent="BACKDROP" kbqSafeArea>Backdrop</button>
        <button #neighborA kbqPopover kbqPopoverContent="NEIGHBOR A" kbqSafeArea>Neighbor A</button>
        <button #neighborB kbqPopover kbqPopoverContent="NEIGHBOR B" kbqSafeArea>Neighbor B</button>
    `
})
class PopoverSafeArea {
    readonly outside = viewChild.required<ElementRef<HTMLInputElement>>('outside');
    readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
    readonly popoverTrigger = viewChild.required('trigger', { read: KbqPopoverTrigger });
    readonly hover = viewChild.required<ElementRef<HTMLElement>>('hover');
    readonly hoverTrigger = viewChild.required('hover', { read: KbqPopoverTrigger });
    readonly disabled = viewChild.required<ElementRef<HTMLElement>>('disabled');
    readonly disabledTrigger = viewChild.required('disabled', { read: KbqPopoverTrigger });
    readonly backdrop = viewChild.required<ElementRef<HTMLElement>>('backdrop');
    readonly neighborA = viewChild.required<ElementRef<HTMLElement>>('neighborA');
    readonly neighborATrigger = viewChild.required('neighborA', { read: KbqPopoverTrigger });
    readonly neighborB = viewChild.required<ElementRef<HTMLElement>>('neighborB');

    readonly disabledState = signal(true);
}

@Component({
    selector: 'popover-rebuilt-context',
    imports: [KbqPopoverModule],
    template: `
        <ng-template #content let-ctx>{{ ctx.text }}</ng-template>
        <button #trigger kbqPopover [kbqPopoverContent]="content" [kbqPopoverContext]="context">Trigger</button>
    `,
    host: {
        '(document:click)': 'rewriteContext()'
    }
})
class PopoverRebuiltContext {
    readonly trigger = viewChild.required<ElementRef>('trigger');
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);

    // Rewritten from the document click handler rather than rebuilt on every pass: a binding that returns a
    // fresh object each time queues a reposition per pass, and the reposition's own tick then feeds the next
    // one — a live-lock that says nothing about the close. What matters here is only that the input is
    // written during the very change-detection pass the outside click runs.
    context = { text: 'CONTENT' };

    rewriteContext() {
        this.context = { text: 'CONTENT' };
    }
}

@Component({
    selector: 'popover-boolean-inputs',
    imports: [KbqPopoverModule],
    template: `
        <button #stringFalse kbqPopover kbqPopoverHasCloseButton="false" kbqPopoverContent="FALSE">False</button>
        <button
            #prefixed
            kbqPopover
            kbqPopoverContent="PREFIXED"
            kbqPopoverHeader="HEADER"
            kbqPopoverHasCloseButton
            kbqPopoverHasBackdrop
            kbqPopoverArrowCentered
            [kbqPopoverDefaultPaddings]="false"
        >
            Prefixed
        </button>
    `
})
class PopoverBooleanInputs {
    readonly stringFalse = viewChild.required<ElementRef>('stringFalse');
    readonly prefixed = viewChild.required<ElementRef>('prefixed');
    readonly prefixedPopover = viewChild.required('prefixed', { read: KbqPopoverTrigger });
}

@Component({
    selector: 'popover-placement',
    imports: [KbqPopoverModule],
    template: `
        <button
            #trigger
            kbqPopover
            [kbqPopoverContent]="content"
            [kbqPopoverPlacement]="placement"
            [kbqPopoverPlacementPriority]="placementPriority"
            [kbqPopoverArrow]="arrow"
            [kbqPopoverArrowCentered]="arrowCentered"
            [kbqPopoverOrigin]="origin"
            [kbqPopoverStickToWindow]="stickToWindow"
            (kbqPopoverPlacementChange)="onPlacementChange($event)"
        >
            Trigger
        </button>
    `
})
class PopoverPlacement {
    readonly trigger = viewChild.required<ElementRef>('trigger');
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);

    content = 'CONTENT';
    placement: KbqPopUpPlacementValues = 'top';
    placementPriority: KbqPopUpPlacementValues[] | null = null;
    arrow = true;
    arrowCentered = false;
    origin: KbqOverlayOrigin | null = null;
    stickToWindow: KbqStickToWindowPlacementValues | undefined;

    onPlacementChange(_value: KbqPopUpPlacementValues) {
        return;
    }
}

@Component({
    selector: 'popover-fallbacks',
    imports: [KbqPopoverModule],
    template: `
        <button #badPlacement kbqPopover kbqPopoverPlacement="nowhere" kbqPopoverContent="CONTENT">Placement</button>
        <button #badSize kbqPopover kbqPopoverSize="huge" kbqPopoverContent="CONTENT">Size</button>
    `
})
class PopoverFallbacks {
    readonly badPlacement = viewChild.required<ElementRef>('badPlacement');
    readonly badSize = viewChild.required<ElementRef>('badSize');
}

// No `kbqTrigger` binding on purpose: the input alias is shared by both directives, so setting it would
// reconfigure the tooltip and the popover at once. Left at the defaults — `hover, focus` and `click, keydown`.
@Component({
    selector: 'popover-with-tooltip',
    imports: [KbqPopoverModule, KbqToolTipModule],
    template: `
        <button
            #trigger
            kbqPopover
            kbqPopoverHasCloseButton
            kbqPopoverContent="POPOVER"
            kbqTooltip="TOOLTIP"
            [kbqTooltipHideOnSiblingPopup]="hideOnSiblingPopup"
        >
            Button
        </button>
    `
})
class PopoverWithTooltip {
    readonly trigger = viewChild.required<ElementRef>('trigger');

    hideOnSiblingPopup = true;
}

@Component({
    selector: 'popover-relative-to-pointer',
    imports: [KbqPopoverModule],
    template: `
        <button
            #trigger
            kbqPopover
            kbqRelativeToPointer
            kbqPopoverContent="Pointer content"
            [kbqTrigger]="triggers"
            [kbqPopoverOrigin]="origin"
        >
            Trigger
        </button>
    `
})
class PopoverRelativeToPointer {
    readonly trigger = viewChild.required<ElementRef>('trigger');
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);

    origin: KbqOverlayOrigin | null = null;
    triggers = 'click, keydown';
}

@Component({
    selector: 'popover-origin',
    imports: [KbqPopoverModule],
    template: `
        <ng-template #content>
            <button>Inner</button>
        </ng-template>

        <button
            #trigger
            kbqPopover
            kbqTrigger="manual"
            [kbqPopoverAutoFocus]="autoFocus"
            [kbqPopoverContent]="content"
            [kbqPopoverOrigin]="origin"
            [kbqPopoverVisible]="visible"
        >
            Trigger
        </button>
    `
})
class PopoverOrigin {
    readonly trigger = viewChild.required<ElementRef>('trigger');
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);

    autoFocus = true;
    origin: KbqOverlayOrigin | null = null;
    visible = false;
}

@Component({
    selector: 'popover-in-modal',
    imports: [KbqPopoverModule, KbqOverlayLayer],
    template: `
        <button
            #focusTrigger
            kbqPopover
            kbqTrigger="focus"
            kbqPopoverContent="Focus"
            [kbqPopoverPreventClose]="preventClose()"
        >
            Focus
        </button>
        <div kbqOverlayLayer>
            <button #layerTrigger kbqPopover kbqPopoverContent="Layer">Layer</button>
        </div>
    `
})
class PopoverInModal {
    readonly focusTrigger = viewChild.required<ElementRef<HTMLElement>>('focusTrigger');
    readonly layerTrigger = viewChild.required<ElementRef<HTMLElement>>('layerTrigger');

    readonly preventClose = signal(false);
}

@Component({
    selector: 'popover-in-overlay-layer',
    imports: [KbqPopoverModule, KbqToolTipModule, KbqOverlayLayer],
    template: `
        <div kbqOverlayLayer>
            <button #popover kbqPopover kbqPopoverContent="POPOVER" [kbqPopoverStickToWindow]="stickToWindow">
                Popover
            </button>
            <button #tooltip kbqTooltip="TOOLTIP">Tooltip</button>
        </div>
    `
})
class PopoverInOverlayLayer {
    readonly popover = viewChild.required<ElementRef>('popover');
    readonly popoverTrigger = viewChild.required(KbqPopoverTrigger);
    readonly tooltip = viewChild.required<ElementRef>('tooltip');
    readonly tooltipTrigger = viewChild.required(KbqTooltipTrigger);

    stickToWindow?: KbqStickToWindowPlacementValues;
}
