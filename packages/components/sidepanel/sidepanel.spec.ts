import { ESCAPE } from '@angular/cdk/keycodes';
import { Overlay, OverlayContainer } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    effect,
    inject as injectCore,
    InjectionToken,
    Injector,
    NgModule,
    signal,
    TemplateRef,
    viewChild
} from '@angular/core';
import { type ComponentFixture, inject, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { EMPTY, of } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    dispatchKeyboardEvent,
    KBQ_STATE_STORE,
    type KbqCanClose,
    KbqStateSavingService,
    type KbqStateStore,
    kbqTestIdPrefixProvider
} from '@koobiq/components/core';
import { KbqDropdownItem, KbqDropdownModule, type KbqDropdownTrigger } from '@koobiq/components/dropdown';
import { KbqToolTipModule, KbqTooltipTrigger } from '@koobiq/components/tooltip';
import {
    KBQ_SIDEPANEL_DATA,
    type KbqSidepanelConfig,
    KbqSidepanelModule,
    KbqSidepanelPosition,
    KbqSidepanelRef,
    KbqSidepanelService,
    KbqSidepanelSize
} from './index';
import { KbqSidepanelAnimationState } from './sidepanel-animations';

/** An axe audit walks the whole overlay and needs more than the repo-wide 2s default. */
const axeTimeout = 15000;

/**
 * Gives `element` an animation that runs until the returned function ends it. jsdom has no Web Animations API,
 * so without one every transition of the sidepanel ends right after the render it starts in.
 */
const holdAnimation = (element: Element): (() => void) => {
    let finish!: () => void;
    const finished = new Promise<void>((resolve) => (finish = resolve));

    element.getAnimations = () => [
        { finished, effect: { getComputedTiming: () => ({ endTime: 300 }) } } as unknown as Animation
    ];

    return finish;
};

describe('KbqSidepanelService', () => {
    let sidepanelService: KbqSidepanelService;
    let overlayContainer: OverlayContainer;
    let overlayContainerElement: HTMLElement;

    let rootComponentFixture: ComponentFixture<RootComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqSidepanelModule, SidepanelTestModule]
        }).compileComponents();

        rootComponentFixture = TestBed.createComponent(RootComponent);

        rootComponentFixture.detectChanges();
    });

    beforeEach(inject([KbqSidepanelService, OverlayContainer], (ss: KbqSidepanelService, oc: OverlayContainer) => {
        sidepanelService = ss;
        overlayContainer = oc;
        overlayContainerElement = oc.getContainerElement();
    }));

    afterEach(() => {
        overlayContainer.ngOnDestroy();
        vi.useRealTimers();
    });

    it('should open a sidepanel with a component', () => {
        const sidepanelRef = sidepanelService.open(SimpleSidepanelExample);

        expect(overlayContainerElement.textContent).toContain('Simple Sidepanel');
        expect(sidepanelRef.instance instanceof SimpleSidepanelExample).toBe(true);
    });

    it('should open a sidepanel with a template', () => {
        const templateRefFixture = TestBed.createComponent(ComponentWithTemplateForSidepanel);

        templateRefFixture.componentInstance.localValue = 'Hello';

        const data = { value: 'World!' };

        const sidepanelRef = sidepanelService.open(templateRefFixture.componentInstance.templateRef(), { data });

        expect(overlayContainerElement.textContent).toContain('Hello World!');
        expect(templateRefFixture.componentInstance.sidepanelRef).toBe(sidepanelRef);
    });

    it('should emit when sidepanel opening animation is complete', async () => {
        vi.useFakeTimers();

        const sidepanelRef = sidepanelService.open(SimpleSidepanelExample);
        const finishOpening = holdAnimation(overlayContainerElement.querySelector('kbq-sidepanel-container')!);
        const afterOpenedCallback = vi.fn();

        sidepanelRef.afterOpened().subscribe(afterOpenedCallback);

        rootComponentFixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);

        expect(afterOpenedCallback).not.toHaveBeenCalled();

        finishOpening();
        await vi.runOnlyPendingTimersAsync();

        expect(afterOpenedCallback).toHaveBeenCalled();
    });

    it('should close a sidepanel and return result', async () => {
        vi.useFakeTimers();

        const sidepanelRef = sidepanelService.open(SimpleSidepanelExample);
        const afterCloseCallback = vi.fn();

        sidepanelRef.afterClosed().subscribe(afterCloseCallback);
        sidepanelRef.close('Result');

        rootComponentFixture.detectChanges();

        await vi.runOnlyPendingTimersAsync();

        expect(afterCloseCallback).toHaveBeenCalledWith('Result');
        expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
    });

    it('should close a sidepanel via the escape key', async () => {
        vi.useFakeTimers();

        sidepanelService.open(SimpleSidepanelExample);

        dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);
        rootComponentFixture.detectChanges();

        await vi.runOnlyPendingTimersAsync();

        expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
    });

    it('should close a sidepanel via the backdrop click', async () => {
        vi.useFakeTimers();

        sidepanelService.open(SimpleSidepanelExample);

        rootComponentFixture.detectChanges();

        const backdrop = overlayContainerElement.querySelector('.cdk-overlay-backdrop') as HTMLElement;

        backdrop.click();
        await vi.runOnlyPendingTimersAsync();

        expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
    });

    it('should change disableClose dynamically', async () => {
        vi.useFakeTimers();

        const sidepanelRef = sidepanelService.open(SimpleSidepanelExample);
        const closeSpy = vi.spyOn(sidepanelRef, 'close');

        sidepanelRef.config.disableClose = true;

        overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
        dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);

        await vi.advanceTimersByTimeAsync(0);

        expect(closeSpy).toHaveBeenCalledTimes(0);
    });

    it('should close all opened sidepanels', async () => {
        vi.useFakeTimers();

        sidepanelService.open(SimpleSidepanelExample);
        sidepanelService.open(SimpleSidepanelExample);
        sidepanelService.open(SimpleSidepanelExample);

        expect(overlayContainerElement.querySelectorAll('kbq-sidepanel-container').length).toBe(3);

        sidepanelService.closeAll();
        rootComponentFixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        expect(overlayContainerElement.querySelectorAll('kbq-sidepanel-container').length).toBe(0);
    });

    it('should set the proper animation states', () => {
        const sidepanelRef = sidepanelService.open(SimpleSidepanelExample);

        expect(sidepanelRef.containerInstance.animationState()).toBe('visible');

        sidepanelRef.close();

        expect(sidepanelRef.containerInstance.animationState()).toBe('hidden');
    });

    it('should assign a unique id to each sidepanel', () => {
        const one = sidepanelService.open(SimpleSidepanelExample);
        const two = sidepanelService.open(SimpleSidepanelExample);

        expect(one.id).toBeDefined();
        expect(two.id).toBeDefined();

        expect(one.id).not.toBe(two.id);
    });

    it('should be able to find a sidepanel by id', () => {
        const sidepanelRef = sidepanelService.open(SimpleSidepanelExample, { id: 'example' });

        expect(sidepanelService.getSidepanelById('example')).toBe(sidepanelRef);
    });

    it('should throw when trying to open a sidepanel with the same id as another', () => {
        sidepanelService.open(SimpleSidepanelExample, { id: 'example' });
        expect(() => sidepanelService.open(SimpleSidepanelExample, { id: 'example' })).toThrow();
    });

    it('should set default config options', () => {
        const sidepanelRef = sidepanelService.open(SimpleSidepanelExample);

        rootComponentFixture.detectChanges();

        expect(sidepanelRef.config.position).toBe(KbqSidepanelPosition.Right);
        expect(sidepanelRef.config.hasBackdrop).toBe(true);
        expect(sidepanelRef.config.disableClose).toBe(false);
    });

    it('should be able to pass in data', () => {
        const config = { data: { value: 'test' } };

        const sidepanelRef = sidepanelService.open(SimpleSidepanelExample, config);

        expect(sidepanelRef.instance!.data.value).toBe(config.data.value);
    });

    it('should allow for the id to be overwritten', () => {
        const sidepanelRef = sidepanelService.open(SimpleSidepanelExample, { id: 'example' });

        expect(sidepanelRef.id).toBe('example');
    });

    it('should be able to prevent closing via the escape key', async () => {
        vi.useFakeTimers();

        sidepanelService.open(SimpleSidepanelExample, { disableClose: true });

        rootComponentFixture.detectChanges();
        dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);
        rootComponentFixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).not.toBeNull();
    });

    it('should be able to prevent closing via backdrop click', async () => {
        vi.useFakeTimers();

        sidepanelService.open(SimpleSidepanelExample, { disableClose: true });

        const backdrop = overlayContainerElement.querySelector('.cdk-overlay-backdrop') as HTMLElement;

        backdrop.click();
        await vi.runOnlyPendingTimersAsync();

        expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).not.toBeNull();
    });

    it('should have a backdrop by default', () => {
        sidepanelService.open(SimpleSidepanelExample);

        expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).not.toBeNull();
    });

    it('should not have a backdrop with hasBackdrop false', () => {
        sidepanelService.open(SimpleSidepanelExample, { hasBackdrop: false });

        expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).toBeNull();
    });

    it('should show only the topmost backdrop when multiple sidepanels are open', async () => {
        vi.useFakeTimers();

        const spy = vi.spyOn(sidepanelService, 'open');

        sidepanelService.open(SimpleSidepanelExample);
        sidepanelService.open(SimpleSidepanelExample);
        sidepanelService.open(SimpleSidepanelExample);

        await vi.advanceTimersByTimeAsync(1000);

        rootComponentFixture.detectChanges();

        const backdropElements = overlayContainerElement.querySelectorAll<HTMLElement>('.kbq-overlay-dark-backdrop');

        expect(backdropElements.length).toBe(spy.mock.calls.length);

        expect(Array.from(backdropElements).filter((element) => element.style.opacity === '0').length).toBe(
            backdropElements.length - 1
        );
    });

    it('should be able to set custom overlay class', () => {
        sidepanelService.open(SimpleSidepanelExample, { overlayPanelClass: 'custom-overlay' });

        expect(overlayContainerElement.querySelector('.custom-overlay')).not.toBeNull();
    });

    it('should be able to set custom backdrop class', () => {
        sidepanelService.open(SimpleSidepanelExample, { backdropClass: 'custom-backdrop' });

        expect(overlayContainerElement.querySelector('.custom-backdrop')).not.toBeNull();
    });

    it('should add indent when open more than one sidepanel with same position', () => {
        sidepanelService.open(SimpleSidepanelExample);

        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(0);

        sidepanelService.open(SimpleSidepanelExample);

        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(1);
    });

    it('should keep a single indent however deep the stack is', () => {
        sidepanelService.open(SimpleSidepanelExample);
        sidepanelService.open(SimpleSidepanelExample);
        sidepanelService.open(SimpleSidepanelExample);
        // Demoting the panel that was on top only marks it for check.
        rootComponentFixture.detectChanges();

        // One strip, on the top panel: it is what reveals the panel underneath, and the docs promise a
        // single offset no matter how many sidepanels are stacked.
        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(1);

        const containers = overlayContainerElement.querySelectorAll('.kbq-sidepanel-container');

        expect(containers[containers.length - 1].querySelector('.kbq-sidepanel-indent')).not.toBeNull();
    });

    it('should close sidepanel on indent click', async () => {
        vi.useFakeTimers();

        sidepanelService.open(SimpleSidepanelExample);

        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(0);

        sidepanelService.open(SimpleSidepanelExample);

        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(1);

        overlayContainerElement.querySelectorAll<HTMLDivElement>('.kbq-sidepanel-indent')[0]!.click();

        rootComponentFixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);

        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(0);
    });

    it('should NOT close sidepanel on indent click', async () => {
        vi.useFakeTimers();

        sidepanelService.open(SimpleSidepanelExample);

        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(0);

        sidepanelService.open(SimpleSidepanelExample, { disableClose: true });

        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(1);

        overlayContainerElement.querySelectorAll<HTMLDivElement>('.kbq-sidepanel-indent')[0]!.click();

        rootComponentFixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);

        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(1);
    });

    it('should not add indent when open more than one sidepanel with different position', () => {
        sidepanelService.open(SimpleSidepanelExample);

        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(0);

        sidepanelService.open(SimpleSidepanelExample, { position: KbqSidepanelPosition.Left });

        expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(0);
    });

    it('should be able to inject a token provided via custom injector', () => {
        const customInjector = Injector.create({
            parent: TestBed.inject(Injector),
            providers: [{ provide: CUSTOM_TOKEN, useValue: 'custom-value' }]
        });

        const sidepanelRef = sidepanelService.open(SidepanelWithCustomToken, { injector: customInjector });

        expect(sidepanelRef.instance!.tokenValue).toBe('custom-value');
    });

    it('should apply the test id prefix from a custom injector to the container and its content', async () => {
        const customInjector = Injector.create({
            parent: TestBed.inject(Injector),
            providers: [kbqTestIdPrefixProvider('orders')]
        });

        sidepanelService.open(ComponentForSidepanel, { injector: customInjector, resizable: true });

        await rootComponentFixture.whenStable();

        expect(overlayContainerElement.querySelector('[data-testid="orders-sidepanel-content"]')).not.toBeNull();
        expect(overlayContainerElement.querySelector('[data-testid="orders-sidepanel-resizer"]')).not.toBeNull();
        expect(overlayContainerElement.querySelector('[data-testid="orders-sidepanel-header-close"]')).not.toBeNull();
    });

    it('should fall back to the root injector when no custom injector is provided', () => {
        const sidepanelRef = sidepanelService.open(SimpleSidepanelExample);

        expect(sidepanelRef.instance).toBeTruthy();
    });

    it('should not trigger form submission when close button is clicked inside a form', async () => {
        vi.useFakeTimers();

        const sidepanelRef = sidepanelService.open(SidepanelWithFormComponent);
        const submitSpy = vi.spyOn(sidepanelRef.instance!, 'onSubmit');

        rootComponentFixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        const closeButton = overlayContainerElement.querySelector<HTMLButtonElement>('button[kbq-sidepanel-close]')!;

        closeButton.click();
        rootComponentFixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        expect(submitSpy).not.toHaveBeenCalled();
    });

    describe('close result', () => {
        const closeWith = async (buttonId: string) => {
            const sidepanelRef = sidepanelService.open(SidepanelWithCloseResults);
            const result = vi.fn();

            sidepanelRef.afterClosed().subscribe(result);
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            overlayContainerElement.querySelector<HTMLButtonElement>(`#${buttonId}`)!.click();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            return result;
        };

        it('should hand the value bound to kbq-sidepanel-close to close()', async () => {
            vi.useFakeTimers();

            expect(await closeWith('hyphenated')).toHaveBeenCalledWith('hyphenated');
        });

        it('should hand the value bound to kbqSidepanelClose to close()', async () => {
            vi.useFakeTimers();

            expect(await closeWith('camel')).toHaveBeenCalledWith('camel-case');
        });

        it('should prefer the camel-case spelling when a template binds both', async () => {
            vi.useFakeTimers();

            expect(await closeWith('both')).toHaveBeenCalledWith('winner');
        });
    });

    describe('close button rendered apart from where it is declared', () => {
        const render = async () => {
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        };

        const closedSpy = (sidepanelRef: KbqSidepanelRef) => {
            const closed = vi.fn();

            sidepanelRef.afterClosed().subscribe(closed);

            return closed;
        };

        it('should close the sidepanel it is rendered in when declared outside any sidepanel', async () => {
            vi.useFakeTimers();

            const declaringFixture = TestBed.createComponent(CloseButtonDeclaredOutsideSidepanel);

            declaringFixture.detectChanges();

            const sidepanelRef = sidepanelService.open(SidepanelWithTemplateOutlet, {
                data: { template: declaringFixture.componentInstance.template() }
            });
            const closed = closedSpy(sidepanelRef);

            await render();
            overlayContainerElement.querySelector<HTMLButtonElement>('#declared-outside')!.click();
            await render();

            expect(closed).toHaveBeenCalledWith('rendered-in');
        });

        it('should close the sidepanel it is rendered in, not the one it is declared in', async () => {
            vi.useFakeTimers();

            const outerRef = sidepanelService.open(SidepanelDeclaringCloseButton);
            const outerClosed = closedSpy(outerRef);

            await render();

            const innerRef = sidepanelService.open(SidepanelWithTemplateOutlet, {
                data: { template: outerRef.instance!.template() }
            });
            const innerClosed = closedSpy(innerRef);

            await render();
            overlayContainerElement.querySelector<HTMLButtonElement>('#declared-in-outer')!.click();
            await render();

            expect(innerClosed).toHaveBeenCalled();
            expect(outerClosed).not.toHaveBeenCalled();
        });

        it('should close the sidepanel it is declared in when rendered outside any sidepanel', async () => {
            vi.useFakeTimers();

            const sidepanelRef = sidepanelService.open(SidepanelDeclaringCloseButton);
            const closed = closedSpy(sidepanelRef);

            await render();

            const view = sidepanelRef.instance!.template().createEmbeddedView({});

            document.body.append(...view.rootNodes);
            view.detectChanges();
            document.body.querySelector<HTMLButtonElement>('#declared-in-outer')!.click();
            await render();

            expect(closed).toHaveBeenCalled();

            view.destroy();
        });
    });

    it('renders the custom scrollbar on the body', async () => {
        vi.useFakeTimers();

        sidepanelService.open(SidepanelWithFormComponent);

        rootComponentFixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        const body = overlayContainerElement.querySelector('.kbq-sidepanel-body')!;

        expect(body.classList).toContain('kbq-scrollbar-viewport');
        expect(body.classList).toContain('kbq-scrollbar-viewport_native-scrollbar-hidden');
    });

    describe('focus', () => {
        const nativeGetClientRects = Element.prototype.getClientRects;
        let triggerFixture: ComponentFixture<SidepanelTrigger>;
        let trigger: HTMLButtonElement;

        beforeEach(() => {
            // `InteractivityChecker` treats an element without geometry as invisible, and nothing in jsdom
            // has any, so the focus trap would refuse to focus anything at all.
            Element.prototype.getClientRects = () => [{}] as unknown as DOMRectList;

            triggerFixture = TestBed.createComponent(SidepanelTrigger);
            triggerFixture.detectChanges();
            trigger = triggerFixture.nativeElement.querySelector('button');
            trigger.focus();
        });

        afterEach(() => {
            Element.prototype.getClientRects = nativeGetClientRects;
        });

        it('should set focus inside the sidepanel when opened by dropdown', async () => {
            vi.useFakeTimers();

            const fixtureComponent = TestBed.createComponent(SidepanelFromDropdownComponent);
            const buttonElement = fixtureComponent.debugElement.nativeElement.querySelector('button');

            fixtureComponent.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            fixtureComponent.componentInstance.trigger().open();
            fixtureComponent.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const dropdownItems = fixtureComponent.debugElement
                .queryAll(By.directive(KbqDropdownItem))
                .map((debugElement) => debugElement.nativeElement as HTMLButtonElement);

            dropdownItems[0].click();
            fixtureComponent.detectChanges();
            await vi.advanceTimersByTimeAsync(1000);

            const content = overlayContainerElement.querySelector('.kbq-sidepanel-content')!;

            expect(content.contains(document.activeElement)).toBe(true);
            expect(document.activeElement).not.toBe(buttonElement);
            expect(document.activeElement).not.toBe(dropdownItems[0]);

            await vi.runOnlyPendingTimersAsync();
        });

        it('should move focus to the element marked cdkFocusInitial', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SidepanelWithFocusInitial);
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(overlayContainerElement.querySelector('[cdkFocusInitial]'));
        });

        it('should return focus to the trigger when the sidepanel closes', async () => {
            vi.useFakeTimers();

            const sidepanelRef = sidepanelService.open(SidepanelWithFocusInitial);

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).not.toBe(trigger);

            sidepanelRef.close();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(trigger);
        });

        it('should return focus to the trigger of a non-modal sidepanel too', async () => {
            vi.useFakeTimers();

            const sidepanelRef = sidepanelService.open(SidepanelWithFocusInitial, { hasBackdrop: false });

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).not.toBe(trigger);

            sidepanelRef.close();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(trigger);
        });

        it('should leave focus on the trigger with trapFocusAutoCapture disabled', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SidepanelWithFocusInitial, { trapFocusAutoCapture: false });

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(trigger);
        });
    });

    describe('accessibility', () => {
        const pageElements = () =>
            Array.from(document.body.children).filter(
                (element) => element !== overlayContainerElement && element.nodeName !== 'STYLE'
            );

        it('should expose the container as a dialog named by the header', async () => {
            vi.useFakeTimers();

            sidepanelService.open(ComponentForSidepanel);
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const container = overlayContainerElement.querySelector('kbq-sidepanel-container')!;

            expect(container.getAttribute('role')).toBe('dialog');
            expect(container.getAttribute('aria-modal')).toBe('true');

            const labelledBy = container.getAttribute('aria-labelledby')!;

            expect(labelledBy).toBeTruthy();
            expect(document.getElementById(labelledBy)!.textContent).toContain('Sidepanel Component Content');
        });

        it('should not claim modality for a non-modal sidepanel', async () => {
            vi.useFakeTimers();

            sidepanelService.open(ComponentForSidepanel, { hasBackdrop: false });
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const container = overlayContainerElement.querySelector('kbq-sidepanel-container')!;

            expect(container.getAttribute('role')).toBe('dialog');
            expect(container.hasAttribute('aria-modal')).toBe(false);
        });

        it('should name the sidepanel from the config when nothing else does', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample, { ariaLabel: 'Details' });
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const container = overlayContainerElement.querySelector('kbq-sidepanel-container')!;

            expect(container.getAttribute('aria-label')).toBe('Details');
            expect(container.hasAttribute('aria-labelledby')).toBe(false);
        });

        it('should prefer an explicit ariaLabelledBy over the header title', async () => {
            vi.useFakeTimers();

            sidepanelService.open(ComponentForSidepanel, { ariaLabelledBy: 'outer-heading' });
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(
                overlayContainerElement.querySelector('kbq-sidepanel-container')!.getAttribute('aria-labelledby')
            ).toBe('outer-heading');
        });

        it('should name the sidepanel from a header rendered after it opened', async () => {
            vi.useFakeTimers();

            const sidepanelRef = sidepanelService.open(SidepanelWithLateHeader);

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const container = overlayContainerElement.querySelector('kbq-sidepanel-container')!;

            expect(container.hasAttribute('aria-labelledby')).toBe(false);

            sidepanelRef.instance!.showHeader.set(true);
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const labelledBy = container.getAttribute('aria-labelledby')!;

            expect(labelledBy).toBeTruthy();
            expect(document.getElementById(labelledBy)!.textContent).toContain('Late title');
        });

        it('should hide the rest of the page from assistive technology while a modal sidepanel is open', async () => {
            vi.useFakeTimers();

            expect(pageElements().length).toBeGreaterThan(0);

            const sidepanelRef = sidepanelService.open(SimpleSidepanelExample);

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(pageElements().every((element) => element.getAttribute('aria-hidden') === 'true')).toBe(true);

            sidepanelRef.close();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(pageElements().some((element) => element.hasAttribute('aria-hidden'))).toBe(false);
        });

        it('should keep the page reachable while only non-modal sidepanels are open', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample, { hasBackdrop: false });
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(pageElements().some((element) => element.hasAttribute('aria-hidden'))).toBe(false);
        });

        it('should keep the page hidden when a component-level service is destroyed', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample);
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const hidden = pageElements();

            expect(hidden.every((element) => element.getAttribute('aria-hidden') === 'true')).toBe(true);

            // `SidepanelFromDropdownComponent` provides its own service; destroying it must not touch the
            // bookkeeping of a sidepanel opened through the root one.
            const componentWithOwnService = TestBed.createComponent(SidepanelFromDropdownComponent);

            componentWithOwnService.detectChanges();
            componentWithOwnService.destroy();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(hidden.every((element) => element.getAttribute('aria-hidden') === 'true')).toBe(true);
        });

        it(
            'should have no axe violations while open',
            async () => {
                sidepanelService.open(ComponentForSidepanel);
                rootComponentFixture.detectChanges();
                await rootComponentFixture.whenStable();

                await expect(overlayContainerElement).toHaveNoViolations();
            },
            axeTimeout
        );
    });

    describe('scroll blocking', () => {
        const isBlocked = () => document.documentElement.classList.contains('cdk-global-scrollblock');
        const nativeScroll = window.scroll;

        // Releasing the block restores the scroll position through `window.scroll`, which jsdom does not
        // implement: it reports the call as a console error, and the suite fails on those. The release runs
        // when the test bed tears the overlay down, which is after this block's `afterEach`, so the stub has
        // to outlive the individual test.
        beforeAll(() => {
            window.scroll = (() => {}) as typeof window.scroll;
        });

        afterAll(() => {
            window.scroll = nativeScroll;
        });

        beforeEach(() => {
            // `BlockScrollStrategy` only engages when the document actually overflows, and nothing does in jsdom.
            Object.defineProperty(document.documentElement, 'scrollHeight', { value: 10000, configurable: true });
        });

        afterEach(() => {
            delete (document.documentElement as unknown as Record<string, unknown>)['scrollHeight'];
            document.documentElement.classList.remove('cdk-global-scrollblock');
            // These tests leave their overlays attached, so `BlockScrollStrategy.disable()` never runs and
            // the offsets it wrote on `<html>` would follow the suite into the next test.
            document.documentElement.style.removeProperty('left');
            document.documentElement.style.removeProperty('top');
        });

        it('should block the page scroll under a modal sidepanel', () => {
            sidepanelService.open(SimpleSidepanelExample);

            expect(isBlocked()).toBe(true);
        });

        it('should leave the page scrollable under a non-modal sidepanel', () => {
            sidepanelService.open(SimpleSidepanelExample, { hasBackdrop: false });

            expect(isBlocked()).toBe(false);
        });

        it('should honour a scroll strategy given through the config', () => {
            sidepanelService.open(SimpleSidepanelExample, {
                scrollStrategy: () => TestBed.inject(Overlay).scrollStrategies.noop()
            });

            expect(isBlocked()).toBe(false);
        });

        it('should keep the page blocked while a sidepanel above the closed one stays open', async () => {
            vi.useFakeTimers();

            const lower = sidepanelService.open(SimpleSidepanelExample);

            sidepanelService.open(SimpleSidepanelExample);

            expect(isBlocked()).toBe(true);

            lower.close();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(isBlocked()).toBe(true);
        });
    });

    describe('stacking', () => {
        it('should not reverse the live stack when closing all sidepanels', async () => {
            vi.useFakeTimers();

            const first = sidepanelService.open(SimpleSidepanelExample);
            const second = sidepanelService.open(SimpleSidepanelExample);

            sidepanelService.closeAll();

            expect(sidepanelService.openedSidepanels).toEqual([first, second]);

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(sidepanelService.openedSidepanels.length).toBe(0);
        });

        it('should not animate a closing sidepanel back into view when closing all sidepanels', async () => {
            vi.useFakeTimers();

            const refs = [1, 2, 3].map(() => sidepanelService.open(SimpleSidepanelExample));
            const spies = refs.map((ref) => vi.spyOn(ref.containerInstance, 'setAnimationState'));

            sidepanelService.closeAll();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            // Nothing may follow `hidden`: the exit animation is what disposes the overlay, so a panel
            // put back on screen mid-close never goes away.
            spies.forEach((spy) => {
                const states = spy.mock.calls.map(([state]) => state);
                const hiddenAt = states.indexOf(KbqSidepanelAnimationState.Hidden);

                expect(hiddenAt).toBeGreaterThan(-1);
                expect(states.slice(hiddenAt + 1)).toEqual([]);
            });
        });

        it('should drop the indent of the panel above when the one underneath closes', async () => {
            vi.useFakeTimers();

            const lower = sidepanelService.open(SimpleSidepanelExample);

            sidepanelService.open(SimpleSidepanelExample);
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(1);

            lower.close();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelectorAll('.kbq-sidepanel-indent').length).toBe(0);
        });

        it('should close the sidepanels opened by a component-level service when it is destroyed', async () => {
            vi.useFakeTimers();

            const fixtureComponent = TestBed.createComponent(SidepanelFromDropdownComponent);

            fixtureComponent.detectChanges();
            fixtureComponent.componentInstance.showSidepanel();
            fixtureComponent.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).not.toBeNull();

            fixtureComponent.destroy();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
        });

        it('should put a sidepanel opened from afterOpened of a lower one on top of the stack', async () => {
            vi.useFakeTimers();

            const bottom = sidepanelService.open(SimpleSidepanelExample, { hasBackdrop: false, id: 'bottom' });

            bottom
                .afterOpened()
                .subscribe(() => sidepanelService.open(SimpleSidepanelExample, { hasBackdrop: false, id: 'top' }));
            // Cuts the entrance of the first one short, which reports it as opened.
            sidepanelService.open(SimpleSidepanelExample, { hasBackdrop: false, id: 'middle' });
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(
                sidepanelService.openedSidepanels.map(({ id, containerInstance }) => [
                    id,
                    containerInstance.animationState()
                ])
            ).toEqual([
                ['bottom', KbqSidepanelAnimationState.BottomPanel],
                ['middle', KbqSidepanelAnimationState.Lower],
                ['top', KbqSidepanelAnimationState.Visible]
            ]);
        });
    });

    describe('closing', () => {
        it('should deliver the result of the first close call', async () => {
            vi.useFakeTimers();

            const sidepanelRef = sidepanelService.open(SimpleSidepanelExample);
            const afterCloseCallback = vi.fn();

            sidepanelRef.afterClosed().subscribe(afterCloseCallback);

            sidepanelRef.close('A');
            sidepanelRef.close('B');

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(afterCloseCallback).toHaveBeenCalledTimes(1);
            expect(afterCloseCallback).toHaveBeenCalledWith('A');
        });

        it('should notify a beforeClosed subscriber that subscribed right after close()', async () => {
            vi.useFakeTimers();

            const sidepanelRef = sidepanelService.open(SimpleSidepanelExample);
            const beforeClosed = vi.fn();

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            sidepanelRef.close();
            sidepanelRef.beforeClosed().subscribe(beforeClosed);
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(beforeClosed).toHaveBeenCalledTimes(1);
        });

        it('should prevent the default action of the escape key it consumes', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample);

            const event = dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(event.defaultPrevented).toBe(true);
        });

        it('should leave the escape key alone when closing is disabled', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample, { disableClose: true });

            const event = dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(event.defaultPrevented).toBe(false);
        });

        it('should stay open on an escape key already spent by a control inside it', async () => {
            vi.useFakeTimers();

            const sidepanelRef = sidepanelService.open(SidepanelWithTooltip);

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const control = overlayContainerElement.querySelector<HTMLElement>('#with-tooltip')!;

            control.addEventListener('keydown', (event) => event.preventDefault());
            dispatchKeyboardEvent(control, 'keydown', ESCAPE);
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(sidepanelRef.containerInstance.animationState()).toBe(KbqSidepanelAnimationState.Visible);
        });

        it('should close only the tooltip open inside it on the first escape key, and itself on the next', async () => {
            vi.useFakeTimers();

            const sidepanelRef = sidepanelService.open(SidepanelWithTooltip);

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const tooltip = sidepanelRef.instance!.tooltip();

            tooltip.show(0);
            await vi.runOnlyPendingTimersAsync();
            rootComponentFixture.detectChanges();

            expect(tooltip.isOpen).toBe(true);

            dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(tooltip.isOpen).toBe(false);
            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).not.toBeNull();

            dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
        });

        it('should close the sidepanel underneath when a same-position stack is clicked through', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample, { hasBackdrop: false });
            sidepanelService.open(SimpleSidepanelExample, { hasBackdrop: false });
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            overlayContainerElement.querySelector<HTMLElement>('.kbq-sidepanel-container_right')!.click();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelectorAll('kbq-sidepanel-container').length).toBe(1);
        });

        it('should not close a sidepanel when another one at a different position is clicked', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample, {
                position: KbqSidepanelPosition.Right,
                hasBackdrop: false
            });
            sidepanelService.open(SimpleSidepanelExample, {
                position: KbqSidepanelPosition.Left,
                hasBackdrop: false
            });
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            overlayContainerElement.querySelector<HTMLElement>('.kbq-sidepanel-container_right')!.click();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelectorAll('kbq-sidepanel-container').length).toBe(2);
        });

        it('should close a template sidepanel from its close button', async () => {
            vi.useFakeTimers();

            const templateRefFixture = TestBed.createComponent(ComponentWithCloseButtonTemplate);

            templateRefFixture.detectChanges();
            sidepanelService.open(templateRefFixture.componentInstance.templateRef());
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            overlayContainerElement.querySelector<HTMLButtonElement>('button[kbq-sidepanel-close]')!.click();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
        });

        it('should render the header close button once the header becomes closeable', async () => {
            const sidepanelRef = sidepanelService.open(SidepanelWithToggleableHeader);
            const closeButton = () =>
                overlayContainerElement.querySelector('kbq-sidepanel-header button[kbq-sidepanel-close]');

            await rootComponentFixture.whenStable();
            expect(closeButton()).toBeNull();

            sidepanelRef.instance!.closeable.set(true);
            await rootComponentFixture.whenStable();
            expect(closeButton()).not.toBeNull();
        });
    });

    describe('config defaults', () => {
        it('should ignore config values that are explicitly undefined', () => {
            const sidepanelRef = sidepanelService.open(SimpleSidepanelExample, {
                position: undefined,
                size: undefined
            });

            expect(sidepanelRef.config.position).toBe(KbqSidepanelPosition.Right);
            expect(sidepanelRef.config.size).toBe(KbqSidepanelSize.Medium);
            expect(sidepanelRef.containerInstance.size).toBe('kbq-sidepanel_medium');
            expect(overlayContainerElement.querySelector('.kbq-sidepanel-container_right')).not.toBeNull();
        });

        it('should lay out the host of a component sidepanel as a flex column', () => {
            sidepanelService.open(SimpleSidepanelExample);

            expect(
                overlayContainerElement.querySelector('.kbq-sidepanel-content > .kbq-sidepanel-content-host')
            ).not.toBeNull();
        });
    });

    describe('called from an effect', () => {
        let fixture: ComponentFixture<SidepanelDrivenByEffects>;

        const settle = async () => {
            fixture.detectChanges();
            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            rootComponentFixture.detectChanges();
        };

        beforeEach(() => {
            vi.useFakeTimers();
            fixture = TestBed.createComponent(SidepanelDrivenByEffects);
        });

        it('should not make an effect that opens a sidepanel over another one open more of them', async () => {
            sidepanelService.open(SimpleSidepanelExample);
            fixture.componentInstance.wantOpen.set(true);
            await settle();

            expect(fixture.componentInstance.runs.open).toBe(1);
            expect(sidepanelService.openedSidepanels.length).toBe(2);
        });

        it('should not make an effect that closes a sidepanel run again as the one underneath moves', async () => {
            sidepanelService.open(SimpleSidepanelExample);
            const upper = sidepanelService.open(SimpleSidepanelExample);

            await settle();
            fixture.componentInstance.toClose.set(upper);
            await settle();
            await settle();

            expect(sidepanelService.openedSidepanels.length).toBe(1);
            expect(fixture.componentInstance.runs.close).toBe(1);
        });
    });

    describe('canClose', () => {
        it('should keep the sidepanel open when canClose returns false', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample, { canClose: () => false });
            rootComponentFixture.detectChanges();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).not.toBeNull();
        });

        it('should close the sidepanel when canClose returns true', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample, { canClose: () => true });
            rootComponentFixture.detectChanges();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
        });

        it('should pass the close reason to canClose', async () => {
            vi.useFakeTimers();

            const canClose = vi.fn<KbqCanClose>(() => false);
            const ref = sidepanelService.open(ComponentForSidepanel, { canClose });

            rootComponentFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);
            overlayContainerElement
                .querySelector<HTMLButtonElement>('kbq-sidepanel-header button[kbq-sidepanel-close]')!
                .click();
            ref.close();

            await vi.advanceTimersByTimeAsync(0);

            expect(canClose.mock.calls.map(([reason]) => reason)).toEqual([
                'backdrop',
                'escape',
                'close',
                'programmatic'
            ]);
        });

        it('should await an async canClose decision', async () => {
            vi.useFakeTimers();

            let resolve!: (allow: boolean) => void;
            const canClose = () => new Promise<boolean>((_resolve) => (resolve = _resolve));

            sidepanelService.open(SimpleSidepanelExample, { canClose });
            rootComponentFixture.detectChanges();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            await vi.advanceTimersByTimeAsync(0);

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).not.toBeNull();

            resolve(true);
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
        });

        it('should ignore repeated triggers while an async canClose decision is pending', async () => {
            vi.useFakeTimers();

            const canClose = vi.fn(() => new Promise<boolean>(() => {}));

            sidepanelService.open(SimpleSidepanelExample, { canClose });
            rootComponentFixture.detectChanges();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);

            await vi.advanceTimersByTimeAsync(0);

            expect(canClose).toHaveBeenCalledTimes(1);
        });

        it('should prefer ref.canClose over config.canClose', async () => {
            vi.useFakeTimers();

            const configGuard = vi.fn(() => false);
            const refGuard = vi.fn(() => true);

            const ref = sidepanelService.open(SimpleSidepanelExample, { canClose: configGuard });

            ref.canClose = refGuard;
            rootComponentFixture.detectChanges();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            await vi.runOnlyPendingTimersAsync();

            expect(configGuard).not.toHaveBeenCalled();
            expect(refGuard).toHaveBeenCalledTimes(1);
        });

        it('should not call canClose for user triggers when disableClose is set', async () => {
            vi.useFakeTimers();

            const canClose = vi.fn(() => true);

            sidepanelService.open(SimpleSidepanelExample, { canClose, disableClose: true });
            rootComponentFixture.detectChanges();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);

            await vi.advanceTimersByTimeAsync(0);

            expect(canClose).not.toHaveBeenCalled();
            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).not.toBeNull();
        });

        it('should support an observable canClose decision', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample, { canClose: () => of(false) });
            rootComponentFixture.detectChanges();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).not.toBeNull();
        });

        it('should fall back to config.canClose when ref.canClose is reset', async () => {
            vi.useFakeTimers();

            const configGuard = vi.fn(() => false);
            const ref = sidepanelService.open(SimpleSidepanelExample, { canClose: configGuard });

            ref.canClose = () => true;
            ref.canClose = undefined;
            rootComponentFixture.detectChanges();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            await vi.advanceTimersByTimeAsync(0);

            expect(configGuard).toHaveBeenCalledTimes(1);
            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).not.toBeNull();
        });

        it('should veto but not lock when an observable canClose completes empty', async () => {
            vi.useFakeTimers();

            const ref = sidepanelService.open(SimpleSidepanelExample, { canClose: () => EMPTY });

            rootComponentFixture.detectChanges();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            await vi.advanceTimersByTimeAsync(0);

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).not.toBeNull();

            // The pending lock must be released: a new attempt consults the guard again.
            ref.canClose = () => true;
            ref.close();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
        });

        it('should let a programmatic close replace a pending guard decision', async () => {
            vi.useFakeTimers();

            const ref = sidepanelService.open(SimpleSidepanelExample, {
                canClose: () => new Promise<boolean>(() => {})
            });

            rootComponentFixture.detectChanges();

            overlayContainerElement.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
            await vi.advanceTimersByTimeAsync(0);

            ref.canClose = () => true;
            ref.close();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
        });

        it('should not call canClose when closing an already closed sidepanel', async () => {
            vi.useFakeTimers();

            const canClose = vi.fn<KbqCanClose>(() => true);
            const ref = sidepanelService.open(SimpleSidepanelExample, { canClose });

            rootComponentFixture.detectChanges();

            ref.close();
            await vi.runOnlyPendingTimersAsync();

            ref.close();
            await vi.advanceTimersByTimeAsync(0);

            expect(canClose).toHaveBeenCalledTimes(1);
        });

        it('should close on the header and footer close buttons when disableClose is set', async () => {
            vi.useFakeTimers();

            sidepanelService.open(ComponentForSidepanel, { disableClose: true });
            rootComponentFixture.detectChanges();

            overlayContainerElement
                .querySelector<HTMLButtonElement>('kbq-sidepanel-header button[kbq-sidepanel-close]')!
                .click();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();

            sidepanelService.open(ComponentForSidepanel, { disableClose: true });
            rootComponentFixture.detectChanges();

            overlayContainerElement
                .querySelector<HTMLButtonElement>('kbq-sidepanel-footer button[kbq-sidepanel-close]')!
                .click();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
        });

        it('should bypass the guard on closeAll', async () => {
            vi.useFakeTimers();

            sidepanelService.open(SimpleSidepanelExample, { canClose: () => false });
            rootComponentFixture.detectChanges();

            sidepanelService.closeAll();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('kbq-sidepanel-container')).toBeNull();
        });
    });
});

/** In-memory `KbqStateStore` used to make state-saving tests deterministic. */
class InMemoryStateStore implements KbqStateStore {
    readonly store = new Map<string, unknown>();

    keys(): string[] {
        return [...this.store.keys()];
    }

    getState(key: string): unknown {
        return this.store.has(key) ? JSON.parse(JSON.stringify(this.store.get(key))) : null;
    }

    setState(key: string, state: unknown): void {
        this.store.set(key, JSON.parse(JSON.stringify(state)));
    }

    removeState(key: string): void {
        this.store.delete(key);
    }
}

describe('KbqSidepanelService state saving', () => {
    const key = 'sidepanel-key';

    let sidepanelService: KbqSidepanelService;
    let stateSavingService: KbqStateSavingService;
    let overlayContainer: OverlayContainer;
    let store: InMemoryStateStore;
    let fixture: ComponentFixture<RootComponent>;

    beforeEach(() => {
        store = new InMemoryStateStore();

        TestBed.configureTestingModule({
            imports: [KbqSidepanelModule, SidepanelTestModule],
            providers: [{ provide: KBQ_STATE_STORE, useValue: store }]
        }).compileComponents();

        fixture = TestBed.createComponent(RootComponent);
        fixture.detectChanges();

        sidepanelService = TestBed.inject(KbqSidepanelService);
        stateSavingService = TestBed.inject(KbqStateSavingService);
        overlayContainer = TestBed.inject(OverlayContainer);
    });

    afterEach(() => {
        overlayContainer.ngOnDestroy();
        vi.useRealTimers();
    });

    /** Opens a sidepanel and closes it the way a user does — through the ref rather than in a group. */
    const openAndClose = async (config?: KbqSidepanelConfig) => {
        const ref = sidepanelService.open(SimpleSidepanelExample, config);

        fixture.detectChanges();
        ref.close();
        await vi.runOnlyPendingTimersAsync();
    };

    it('records the sidepanel as open', () => {
        sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key });

        expect(store.getState(key)).toEqual({ opened: true });
    });

    it('keeps a saved width off the record until a resize commits one', () => {
        sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key, resizable: true });

        expect(store.getState(key)).toEqual({ opened: true });
    });

    it('restores a saved width onto the ref when the panel is resizable', () => {
        store.setState(key, { opened: true, width: 700 });

        const ref = sidepanelService.open(SimpleSidepanelExample, {
            stateSavingKey: key,
            resizable: true,
            size: KbqSidepanelSize.Medium
        });

        expect(ref.width()).toBe(700);
        expect(store.getState(key)).toEqual({ opened: true, width: 700 });
    });

    it('ignores a saved width when the panel is not resizable', () => {
        store.setState(key, { opened: true, width: 700 });

        const ref = sidepanelService.open(SimpleSidepanelExample, {
            stateSavingKey: key,
            size: KbqSidepanelSize.Small
        });

        expect(ref.width()).toBe(400);
        expect(store.getState(key)).toEqual({ opened: true });
    });

    it('drops a non-numeric width and still reports the panel as open', () => {
        store.setState(key, { opened: true, width: 'wide' });

        expect(sidepanelService.wasOpen(key)).toBe(true);

        const ref = sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key, resizable: true });

        expect(ref.width()).toBe(640);
        expect(store.getState(key)).toEqual({ opened: true });
    });

    it('clamps a restored width to the bounds of this open', () => {
        store.setState(key, { opened: false, width: 1200 });

        const ref = sidepanelService.open(SimpleSidepanelExample, {
            stateSavingKey: key,
            resizable: true,
            minWidth: 500,
            maxWidth: 800
        });

        expect(ref.width()).toBe(800);
        expect(store.getState(key)).toEqual({ opened: true, width: 800 });
    });

    it('writes a dragged width once the drag settles', async () => {
        vi.useFakeTimers();

        const ref = sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key, resizable: true });

        ref.containerInstance.resizeFromPointer({ width: 700, height: 0 });
        expect(store.getState(key)).toEqual({ opened: true });

        await vi.advanceTimersByTimeAsync(300);
        expect(store.getState(key)).toEqual({ opened: true, width: 700 });
    });

    it('stores the last width when the panel closes during the debounce', async () => {
        vi.useFakeTimers();

        const ref = sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key, resizable: true });

        ref.containerInstance.resizeFromPointer({ width: 710, height: 0 });
        ref.close();
        await vi.runOnlyPendingTimersAsync();

        expect(store.getState(key)).toEqual({ opened: false, width: 710 });
    });

    it('completes width commits when the container is destroyed', async () => {
        vi.useFakeTimers();

        const ref = sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key, resizable: true });
        const container = ref.containerInstance;
        let completed = false;

        container.widthCommit.subscribe({
            complete: () => {
                completed = true;
            }
        });

        ref.close();
        await vi.runOnlyPendingTimersAsync();

        expect(completed).toBe(true);
        expect(store.getState(key)).toEqual({ opened: false });

        store.setState(key, { opened: false, width: 500 });
        container.widthCommit.next(999);

        expect(store.getState(key)).toEqual({ opened: false, width: 500 });
    });

    it('stores a double-click reset without waiting', () => {
        vi.useFakeTimers();
        store.setState(key, { opened: true, width: 700 });

        const ref = sidepanelService.open(SimpleSidepanelExample, {
            stateSavingKey: key,
            resizable: true,
            size: KbqSidepanelSize.Medium
        });

        ref.containerInstance.resetWidth(new MouseEvent('dblclick'));

        expect(store.getState(key)).toEqual({ opened: true, width: 640 });
    });

    it('keeps the preset width when reset follows a drag still in debounce', async () => {
        vi.useFakeTimers();

        const ref = sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key, resizable: true });

        ref.containerInstance.resizeFromPointer({ width: 700, height: 0 });
        ref.containerInstance.resetWidth(new MouseEvent('dblclick'));

        await vi.advanceTimersByTimeAsync(300);
        expect(store.getState(key)).toEqual({ opened: true, width: 640 });
    });

    it('records the sidepanel as closed once it is closed on its own', async () => {
        vi.useFakeTimers();

        await openAndClose({ stateSavingKey: key });

        expect(store.getState(key)).toEqual({ opened: false });
    });

    it('keeps the flag when the sidepanels are closed as a group', async () => {
        vi.useFakeTimers();

        sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key });

        fixture.detectChanges();
        sidepanelService.closeAll();
        await vi.runOnlyPendingTimersAsync();

        expect(store.getState(key)).toEqual({ opened: true });
    });

    it('keeps the flag when the service is destroyed', async () => {
        vi.useFakeTimers();

        sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key });

        fixture.detectChanges();
        sidepanelService.ngOnDestroy();
        await vi.runOnlyPendingTimersAsync();

        expect(store.getState(key)).toEqual({ opened: true });
    });

    it('persists nothing without a state saving key', async () => {
        vi.useFakeTimers();

        await openAndClose();

        expect(store.keys()).toEqual([]);
    });

    it('reports what is stored', () => {
        store.setState(key, { opened: true });

        expect(sidepanelService.wasOpen(key)).toBe(true);

        store.setState(key, { opened: false });

        expect(sidepanelService.wasOpen(key)).toBe(false);
    });

    it('reports a key nothing was ever stored under as not open', () => {
        expect(sidepanelService.wasOpen(key)).toBe(false);
    });

    it.each([['nonsense'], [42], [[]], [{ opened: 'yes' }], [{ open: true }]])(
        'ignores an unusable payload: %p',
        (payload) => {
            store.setState(key, payload);

            expect(sidepanelService.wasOpen(key)).toBe(false);
        }
    );

    it('stops reading and writing while state saving is turned off', () => {
        stateSavingService.setEnabled(false);

        sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key });

        expect(store.keys()).toEqual([]);

        store.setState(key, { opened: true });

        expect(sidepanelService.wasOpen(key)).toBe(false);
    });

    it('clears the persisted state on request and keeps persisting afterwards', async () => {
        vi.useFakeTimers();

        const ref = sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key });

        fixture.detectChanges();
        sidepanelService.clearSavedState(key);

        expect(store.getState(key)).toBeNull();

        ref.close();
        await vi.runOnlyPendingTimersAsync();

        expect(store.getState(key)).toEqual({ opened: false });
    });

    it('forgets a resized width when the saved state is cleared', async () => {
        vi.useFakeTimers();

        const ref = sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key, resizable: true });

        fixture.detectChanges();
        ref.containerInstance.useWidth(700);
        sidepanelService.clearSavedState(key);
        ref.close();
        await vi.runOnlyPendingTimersAsync();

        expect(store.getState(key)).toEqual({ opened: false });
    });

    it('drops a remembered width when the same key opens without resize', async () => {
        vi.useFakeTimers();

        const resized = sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key, resizable: true });

        fixture.detectChanges();
        resized.containerInstance.useWidth(700);
        resized.close();
        await vi.runOnlyPendingTimersAsync();

        sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key });

        expect(store.getState(key)).toEqual({ opened: true });
    });

    it('forgets a width the root cleared when the child service closes', async () => {
        vi.useFakeTimers();

        const childFixture = TestBed.createComponent(SidepanelFromDropdownComponent);
        const child = childFixture.componentInstance.ss;

        childFixture.detectChanges();

        const ref = child.open(SimpleSidepanelExample, { stateSavingKey: key, resizable: true });

        childFixture.detectChanges();
        ref.containerInstance.useWidth(700);
        sidepanelService.clearSavedState(key);
        ref.close();
        await vi.runOnlyPendingTimersAsync();

        expect(store.getState(key)).toEqual({ opened: false });
    });

    it('claims the key it writes, so it is not reported as orphaned', () => {
        sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key });

        expect(stateSavingService.components().map((ref) => ref.key)).toContain(key);
        expect(stateSavingService.orphans()).not.toContain(key);
    });

    it('claims the key it reads, which is all a closed sidepanel can do', () => {
        store.setState(key, { opened: true });

        expect(stateSavingService.orphans()).toContain(key);

        sidepanelService.wasOpen(key);

        expect(stateSavingService.orphans()).not.toContain(key);
    });

    it('releases its keys when the service is destroyed', () => {
        sidepanelService.wasOpen(key);
        sidepanelService.ngOnDestroy();

        expect(stateSavingService.components()).toEqual([]);
    });

    it('warns when two open sidepanels share a key', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key });
        sidepanelService.open(SimpleSidepanelExample, { stateSavingKey: key });

        expect(warn).toHaveBeenCalledWith(expect.stringContaining('already persists under the state saving key'));
    });
});

describe('resize', () => {
    let sidepanelService: KbqSidepanelService;
    let overlayContainer: OverlayContainer;
    let fixture: ComponentFixture<RootComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqSidepanelModule, SidepanelTestModule]
        }).compileComponents();

        fixture = TestBed.createComponent(RootComponent);
        fixture.detectChanges();

        sidepanelService = TestBed.inject(KbqSidepanelService);
        overlayContainer = TestBed.inject(OverlayContainer);
    });

    afterEach(() => {
        overlayContainer.ngOnDestroy();
    });

    const handle = () => overlayContainer.getContainerElement().querySelector<HTMLElement>('.kbq-sidepanel-resizer');

    it('renders no handle unless the panel is resizable and horizontal', () => {
        sidepanelService.open(SimpleSidepanelExample, { position: KbqSidepanelPosition.Right });
        expect(handle()).toBeNull();

        sidepanelService.open(SimpleSidepanelExample, { resizable: true, position: KbqSidepanelPosition.Top });
        expect(handle()).toBeNull();
    });

    it('places the handle on the inner edge of a right panel', () => {
        sidepanelService.open(SimpleSidepanelExample, { resizable: true, position: KbqSidepanelPosition.Right });
        expect(handle()?.getAttribute('data-direction')).toBe('-1,0');
    });

    it('places the handle on the inner edge of a left panel', () => {
        sidepanelService.open(SimpleSidepanelExample, { resizable: true, position: KbqSidepanelPosition.Left });
        expect(handle()?.getAttribute('data-direction')).toBe('1,0');
    });

    it('changes the handle cursor at the width bounds', () => {
        const ref = sidepanelService.open(SimpleSidepanelExample, {
            resizable: true,
            position: KbqSidepanelPosition.Right
        });

        expect(handle()?.style.cursor).toBe('col-resize');

        ref.containerInstance.useWidth(400);
        fixture.detectChanges();
        expect(handle()?.style.cursor).toBe('w-resize');

        ref.containerInstance.useWidth(960);
        fixture.detectChanges();
        expect(handle()?.style.cursor).toBe('e-resize');
    });

    it('exposes the handle as a vertical separator', () => {
        sidepanelService.open(SimpleSidepanelExample, { resizable: true, position: KbqSidepanelPosition.Right });

        expect(handle()?.getAttribute('role')).toBe('separator');
        expect(handle()?.getAttribute('aria-orientation')).toBe('vertical');
        expect(handle()?.hasAttribute('tabindex')).toBe(false);
        expect(handle()?.getAttribute('aria-valuemin')).toBe('400');
        expect(handle()?.getAttribute('aria-valuemax')).toBe('960');
        expect(handle()?.getAttribute('aria-valuetext')).toMatch(/px$/);
    });

    it('does not resize from the keyboard', () => {
        const ref = sidepanelService.open(SimpleSidepanelExample, {
            resizable: true,
            position: KbqSidepanelPosition.Right
        });
        const separator = handle()!;

        separator.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
        separator.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }));

        expect(ref.containerInstance.widthManaged()).toBe(false);
        expect(ref.width()).toBe(640);
    });

    it('returns to the size preset on double-click', () => {
        const ref = sidepanelService.open(SimpleSidepanelExample, {
            resizable: true,
            size: KbqSidepanelSize.Large
        });

        ref.containerInstance.useWidth(700);
        handle()?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

        expect(ref.width()).toBe(960);
    });
});

@Component({
    imports: [KbqSidepanelModule, KbqButtonModule],
    template: `
        <kbq-sidepanel-header [closeable]="true">Sidepanel Component Content</kbq-sidepanel-header>

        <kbq-sidepanel-body><div class="kbq-subheading">Sidepanel Component Body</div></kbq-sidepanel-body>

        <kbq-sidepanel-footer>
            <kbq-sidepanel-actions align="right">
                <button kbq-button kbq-sidepanel-close>
                    <span>Close</span>
                </button>
            </kbq-sidepanel-actions>
        </kbq-sidepanel-footer>
    `
})
class ComponentForSidepanel {}

@Component({
    imports: [KbqButtonModule],
    template: `
        <button kbq-button type="button">Open sidepanel</button>
    `
})
class SidepanelTrigger {}

@Component({
    imports: [KbqButtonModule, KbqToolTipModule],
    template: `
        <button id="with-tooltip" kbq-button kbqTooltip="Hint" type="button">With a tooltip</button>
    `
})
class SidepanelWithTooltip {
    readonly tooltip = viewChild.required(KbqTooltipTrigger);
}

@Component({
    imports: [KbqSidepanelModule, KbqButtonModule],
    template: `
        <kbq-sidepanel-body>
            <button cdkFocusInitial kbq-button type="button">Focused first</button>
        </kbq-sidepanel-body>
    `
})
class SidepanelWithFocusInitial {}

@Component({
    imports: [KbqSidepanelModule],
    template: `
        @if (showHeader()) {
            <kbq-sidepanel-header>Late title</kbq-sidepanel-header>
        }
        <kbq-sidepanel-body>Body</kbq-sidepanel-body>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class SidepanelWithLateHeader {
    readonly showHeader = signal(false);
}

@Component({
    imports: [KbqSidepanelModule],
    template: `
        <kbq-sidepanel-header [closeable]="closeable()">Title</kbq-sidepanel-header>
        <kbq-sidepanel-body>Body</kbq-sidepanel-body>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class SidepanelWithToggleableHeader {
    readonly closeable = signal(false);
}

@Component({
    imports: [KbqSidepanelModule, KbqButtonModule],
    template: `
        <ng-template>
            <kbq-sidepanel-header>Template sidepanel</kbq-sidepanel-header>
            <kbq-sidepanel-body>Body</kbq-sidepanel-body>
            <kbq-sidepanel-footer>
                <button kbq-button kbq-sidepanel-close>Close</button>
            </kbq-sidepanel-footer>
        </ng-template>
    `
})
class ComponentWithCloseButtonTemplate {
    readonly templateRef = viewChild.required(TemplateRef);
}

@Component({
    imports: [KbqSidepanelModule, KbqButtonModule],
    template: `
        <form (submit)="onSubmit()">
            <kbq-sidepanel-body>Form content</kbq-sidepanel-body>
            <kbq-sidepanel-footer>
                <button kbq-button kbq-sidepanel-close>Close</button>
            </kbq-sidepanel-footer>
        </form>
    `
})
class SidepanelWithFormComponent {
    onSubmit() {}
}

@Component({
    imports: [KbqSidepanelModule, KbqButtonModule],
    template: `
        <kbq-sidepanel-body>Body</kbq-sidepanel-body>
        <kbq-sidepanel-footer>
            <button id="hyphenated" kbq-button kbq-sidepanel-close="hyphenated">Hyphenated</button>
            <button id="camel" kbq-button kbqSidepanelClose="camel-case">Camel case</button>
            <button id="both" kbq-button kbq-sidepanel-close="loser" kbqSidepanelClose="winner">Both</button>
        </kbq-sidepanel-footer>
    `
})
class SidepanelWithCloseResults {}

@Component({
    imports: [KbqSidepanelModule, NgTemplateOutlet],
    template: `
        <kbq-sidepanel-body>
            <ng-container [ngTemplateOutlet]="data.template" />
        </kbq-sidepanel-body>
    `
})
class SidepanelWithTemplateOutlet {
    readonly data = injectCore<{ template: TemplateRef<unknown> }>(KBQ_SIDEPANEL_DATA);
}

@Component({
    imports: [KbqSidepanelModule, KbqButtonModule],
    template: `
        <ng-template #closeButton>
            <button id="declared-outside" kbq-button kbq-sidepanel-close="rendered-in">Close</button>
        </ng-template>
    `
})
class CloseButtonDeclaredOutsideSidepanel {
    readonly template = viewChild.required<TemplateRef<unknown>>('closeButton');
}

@Component({
    imports: [KbqSidepanelModule, KbqButtonModule],
    template: `
        <kbq-sidepanel-body>Outer sidepanel</kbq-sidepanel-body>

        <ng-template #closeButton>
            <button id="declared-in-outer" kbq-button kbq-sidepanel-close>Close</button>
        </ng-template>
    `
})
class SidepanelDeclaringCloseButton {
    readonly template = viewChild.required<TemplateRef<unknown>>('closeButton');
}

@Component({
    selector: 'kbq-sidepanel-from-dropdown',
    imports: [
        KbqDropdownModule
    ],
    template: `
        <button #trigger="kbqDropdownTrigger" class="template-button" kbq-button [kbqDropdownTriggerFor]="dropdown">
            Open sidepanel from dropdown
        </button>
        <kbq-dropdown #dropdown>
            <ng-template kbqDropdownContent>
                <button kbq-dropdown-item (click)="showSidepanel()">open Component Sidepanel</button>
            </ng-template>
        </kbq-dropdown>
    `,
    // Testing for service with parent service
    providers: [KbqSidepanelService]
})
class SidepanelFromDropdownComponent {
    readonly trigger = viewChild.required<KbqDropdownTrigger>('trigger');

    ss = injectCore(KbqSidepanelService);

    showSidepanel() {
        this.ss.open(ComponentForSidepanel);
    }
}

const CUSTOM_TOKEN = new InjectionToken<string>('CustomToken');

@Component({
    selector: 'sidepanel-with-custom-token',
    template: '<div>Sidepanel with custom token</div>'
})
class SidepanelWithCustomToken {
    readonly tokenValue = injectCore(CUSTOM_TOKEN);
}

@Component({
    template: '<div>Simple Sidepanel</div>'
})
class SimpleSidepanelExample {
    sidepanelRef = injectCore<KbqSidepanelRef<SimpleSidepanelExample>>(KbqSidepanelRef);
    data = injectCore(KBQ_SIDEPANEL_DATA);
}

@Component({
    template: `
        <ng-template let-data let-sidepanelRef="sidepanelRef">
            {{ localValue }} {{ data?.value }}{{ setSidepanelRef(sidepanelRef) }}
        </ng-template>
    `
})
class ComponentWithTemplateForSidepanel {
    readonly templateRef = viewChild.required(TemplateRef);

    localValue: string;
    sidepanelRef: KbqSidepanelRef;

    setSidepanelRef(sidepanelRef: KbqSidepanelRef): string {
        this.sidepanelRef = sidepanelRef;

        return '';
    }
}

@Component({
    selector: 'root-component',
    template: `
        <div></div>
    `
})
class RootComponent {}

@Component({
    selector: 'sidepanel-driven-by-effects',
    template: ''
})
class SidepanelDrivenByEffects {
    private readonly sidepanelService = injectCore(KbqSidepanelService);

    readonly wantOpen = signal(false);
    readonly toClose = signal<KbqSidepanelRef | null>(null);
    readonly runs = { open: 0, close: 0 };

    constructor() {
        effect(() => {
            if (!this.wantOpen() || this.runs.open >= 5) return;

            this.runs.open++;
            this.sidepanelService.open(SimpleSidepanelExample);
        });

        effect(() => {
            const sidepanelRef = this.toClose();

            if (!sidepanelRef) return;

            this.runs.close++;
            sidepanelRef.close();
        });
    }
}

// Create a real (non-test) NgModule as a workaround for
// https://github.com/angular/angular/issues/10760
const TEST_COMPONENTS = [
    SimpleSidepanelExample,
    SidepanelWithCustomToken,
    SidepanelWithFormComponent,
    SidepanelWithFocusInitial,
    SidepanelWithCloseResults,
    SidepanelWithLateHeader,
    SidepanelWithToggleableHeader,
    SidepanelWithTooltip,
    SidepanelTrigger,
    ComponentWithTemplateForSidepanel,
    ComponentWithCloseButtonTemplate,
    RootComponent,
    SidepanelFromDropdownComponent,
    SidepanelDrivenByEffects
];

@NgModule({
    imports: [
        KbqSidepanelModule,
        KbqDropdownModule,
        KbqButtonModule,
        ...TEST_COMPONENTS
    ],
    exports: TEST_COMPONENTS
})
class SidepanelTestModule {}
