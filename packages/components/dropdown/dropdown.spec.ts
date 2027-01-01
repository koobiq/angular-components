import { FocusMonitor, LiveAnnouncer } from '@angular/cdk/a11y';
import { type Direction, Directionality } from '@angular/cdk/bidi';
import { coerceElement } from '@angular/cdk/coercion';
import {
    A,
    B,
    DOWN_ARROW,
    END,
    ENTER,
    ESCAPE,
    HOME,
    LEFT_ARROW,
    RIGHT_ARROW,
    SPACE,
    TAB,
    UP_ARROW
} from '@angular/cdk/keycodes';
import {
    FlexibleConnectedPositionStrategy,
    Overlay,
    OverlayContainer,
    OverlayPositionBuilder
} from '@angular/cdk/overlay';
import { DomPortal } from '@angular/cdk/portal';
import { ScrollDispatcher } from '@angular/cdk/scrolling';
import {
    ChangeDetectionStrategy,
    Component,
    effect,
    ElementRef,
    input,
    output,
    type Provider,
    type Signal,
    signal,
    TemplateRef,
    type Type,
    viewChild,
    viewChildren,
    ViewContainerRef,
    ViewEncapsulation
} from '@angular/core';
import { type ComponentFixture, inject, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import type { MockInstance } from 'vitest';
import {
    createKeyboardEvent,
    createMouseEvent,
    defaultOffsetY,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    KbqActiveSafeArea,
    KbqOverlayLayer,
    type KbqOverlayOrigin,
    type KbqPanelWidth,
    KbqSafeArea,
    patchElementFocus,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqFormField, kbqFormFieldDefaultOptionsProvider, KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqTitleDirective } from '@koobiq/components/title';
import {
    KBQ_TOOLTIP_SCROLL_STRATEGY_FACTORY_PROVIDER,
    KbqToolTipModule,
    KbqTooltipTrigger
} from '@koobiq/components/tooltip';
import {
    type DropdownCloseReason,
    KBQ_DROPDOWN_DEFAULT_OPTIONS,
    KBQ_DROPDOWN_SCROLL_STRATEGY,
    KbqDropdown,
    type KbqDropdownContent,
    KbqDropdownItem,
    KbqDropdownModule,
    type KbqDropdownPanel,
    type KbqDropdownPositionX,
    type KbqDropdownPositionY,
    KbqDropdownSearch,
    KbqDropdownTrigger,
    NESTED_HOVER_SWITCH_DELAY
} from './index';

const PANEL_SELECTOR = '.kbq-dropdown__panel';
const ITEM_SELECTOR = '[kbq-dropdown-item]';
const ENABLED_ITEM_SELECTOR = '[kbq-dropdown-item]:not(.kbq-disabled)';
const DISABLED_ITEM_SELECTOR = '[kbq-dropdown-item][disabled=true]';
/** An axe pass over an overlay is far slower than the 2s default this repo runs specs with. */
const axeTimeout = 15000;

describe('KbqDropdown', () => {
    let overlayContainer: OverlayContainer;
    let overlayContainerElement: HTMLElement;
    let focusMonitor: FocusMonitor;

    function createComponent<T>(
        component: Type<T>,
        providers: Provider[] = [],
        declarations: any[] = []
    ): ComponentFixture<T> {
        TestBed.configureTestingModule({
            imports: [KbqDropdownModule, component, ...declarations],
            providers
        }).compileComponents();

        inject([OverlayContainer, FocusMonitor], (oc: OverlayContainer, fm: FocusMonitor) => {
            overlayContainer = oc;
            overlayContainerElement = oc.getContainerElement();
            focusMonitor = fm;
        })();

        return TestBed.createComponent<T>(component);
    }

    afterEach(inject([OverlayContainer], (currentOverlayContainer: OverlayContainer) => {
        // Since we're resetting the testing module in some of the tests,
        // we can potentially have multiple overlay containers.
        currentOverlayContainer.ngOnDestroy();
        overlayContainer.ngOnDestroy();
    }));

    afterEach(() => vi.useRealTimers());

    it('should remove the host box via display: contents', () => {
        // jsdom doesn't do layout, so this only guards the `display` value itself; the actual
        // no-layout-box behavior is covered by the navbar Playwright baseline (packages/components/navbar/e2e.ts).
        const fixture = createComponent(SimpleDropdown);

        fixture.detectChanges();

        const dropdown = fixture.debugElement.query(By.css('kbq-dropdown')).nativeElement;

        expect(getComputedStyle(dropdown).display).toBe('contents');
    });

    it('should open the dropdown as an idempotent operation', () => {
        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        expect(overlayContainerElement.textContent).toBe('');
        expect(() => {
            fixture.componentInstance.trigger().open();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(overlayContainerElement.textContent).toContain('Item');
            expect(overlayContainerElement.textContent).toContain('Disabled');
        }).not.toThrow();
    });

    it('should close the dropdown when a click occurs outside the dropdown', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        fixture.componentInstance.trigger().open();

        const backdrop = <HTMLElement>overlayContainerElement.querySelector('.cdk-overlay-backdrop');

        backdrop.click();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        expect(overlayContainerElement.textContent).toBe('');
    });

    it('should be able to remove the backdrop', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();

        fixture.componentInstance.hasBackdrop = false;
        // `hasBackdrop` is an input now, so the binding has to propagate before the panel reads it.
        fixture.detectChanges();

        fixture.componentInstance.trigger().open();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).toBeFalsy();
    });

    it('should be able to remove the backdrop on repeat openings', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();

        fixture.componentInstance.trigger().open();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        // Start off with a backdrop.
        expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).toBeTruthy();

        fixture.componentInstance.trigger().close();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        // Change `hasBackdrop` after the first open.
        fixture.componentInstance.hasBackdrop = false;
        fixture.detectChanges();

        // Reopen the dropdown.
        fixture.componentInstance.trigger().open();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).toBeFalsy();
    });

    it('should restore focus to the trigger when the dropdown was opened by keyboard', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        // A click without a mousedown before it is considered a keyboard open.
        triggerEl.click();
        fixture.detectChanges();

        expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();

        fixture.componentInstance.trigger().close();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);
        fixture.detectChanges();

        expect(document.activeElement).toBe(triggerEl);
    });

    it('should be able to set a custom class on the backdrop', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.componentInstance.backdropClass = 'custom-backdrop';
        fixture.detectChanges();
        fixture.componentInstance.trigger().open();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        const backdrop = <HTMLElement>overlayContainerElement.querySelector('.cdk-overlay-backdrop');

        expect(backdrop.classList).toContain('custom-backdrop');
    });

    it('should restore focus to the root trigger when the dropdown was opened by mouse', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();

        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        dispatchFakeEvent(triggerEl, 'mousedown');
        triggerEl.click();
        fixture.detectChanges();

        expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();

        fixture.componentInstance.trigger().close();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        expect(document.activeElement).toBe(triggerEl);
    });

    it('should restore focus to the root trigger when the dropdown was opened by touch', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();

        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        dispatchFakeEvent(triggerEl, 'touchstart');
        triggerEl.click();
        fixture.detectChanges();

        expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();

        fixture.componentInstance.trigger().close();
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        expect(document.activeElement).toBe(triggerEl);
    });

    it('should scroll the panel to the top on open, when it is scrollable', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();

        // Add 50 items to make the dropdown scrollable
        fixture.componentInstance.extraItems = new Array(50).fill('Hello there');
        fixture.detectChanges();

        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        dispatchFakeEvent(triggerEl, 'mousedown');
        triggerEl.click();
        fixture.detectChanges();

        // Flush due to the additional tick that is necessary for the FocusMonitor.
        await vi.runOnlyPendingTimersAsync();

        expect(overlayContainerElement.querySelector(PANEL_SELECTOR)!.scrollTop).toBe(0);
    });

    it('should set the proper focus origin when restoring focus after opening by keyboard', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        patchElementFocus(triggerEl);

        void focusMonitor.monitor(triggerEl, false);
        triggerEl.click(); // A click without a mousedown before it is considered a keyboard open.
        fixture.detectChanges();
        fixture.componentInstance.trigger().close();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);
        fixture.detectChanges();

        expect(triggerEl.classList).toContain('cdk-program-focused');
        focusMonitor.stopMonitoring(triggerEl);
    });

    it('should set the proper focus origin when restoring focus after opening by mouse', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        dispatchMouseEvent(triggerEl, 'mousedown');
        triggerEl.click();
        fixture.detectChanges();
        patchElementFocus(triggerEl);

        void focusMonitor.monitor(triggerEl, false);
        fixture.componentInstance.trigger().close();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);
        fixture.detectChanges();

        expect(triggerEl.classList).toContain('cdk-mouse-focused');
        focusMonitor.stopMonitoring(triggerEl);
    });

    it('should set proper focus origin when right clicking on trigger, before opening by keyboard', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        patchElementFocus(triggerEl);

        void focusMonitor.monitor(triggerEl, false);

        // Trigger a fake right click.
        dispatchEvent(triggerEl, createMouseEvent('mousedown', 50, 100, 2));

        // A click without a left button mousedown before it is considered a keyboard open.
        triggerEl.click();
        fixture.detectChanges();

        fixture.componentInstance.trigger().close();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);
        fixture.detectChanges();

        expect(triggerEl.classList).toContain('cdk-program-focused');
        focusMonitor.stopMonitoring(triggerEl);
    });

    it('should set the proper focus origin when restoring focus after opening by touch', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        dispatchMouseEvent(triggerEl, 'touchstart');
        triggerEl.click();
        fixture.detectChanges();
        patchElementFocus(triggerEl);

        void focusMonitor.monitor(triggerEl, false);
        fixture.componentInstance.trigger().close();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        expect(triggerEl.classList).toContain('cdk-touch-focused');
        focusMonitor.stopMonitoring(triggerEl);
    });

    it('should close the dropdown when pressing ESCAPE', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        fixture.componentInstance.trigger().open();

        const panel = overlayContainerElement.querySelector(PANEL_SELECTOR)!;
        const event = createKeyboardEvent('keydown', ESCAPE);

        dispatchEvent(panel, event);
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        expect(overlayContainerElement.textContent).toBe('');
    });

    it('should leave the dropdown open on an ESCAPE that a tooltip inside it has spent', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(DropdownWithItemTooltip, [KBQ_TOOLTIP_SCROLL_STRATEGY_FACTORY_PROVIDER]);
        const instance = fixture.componentInstance;

        fixture.detectChanges();
        instance.trigger().open();
        fixture.detectChanges();
        dispatchMouseEvent(overlayContainerElement.querySelector(ITEM_SELECTOR)!, 'mouseenter');
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(410);
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(overlayContainerElement.querySelector('.kbq-tooltip')).toBeTruthy();

        dispatchKeyboardEvent(overlayContainerElement.querySelector(ITEM_SELECTOR)!, 'keydown', ESCAPE);
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        expect(instance.tooltip().isOpen).toBe(false);
        expect(instance.trigger().opened).toBe(true);

        dispatchKeyboardEvent(overlayContainerElement.querySelector(ITEM_SELECTOR)!, 'keydown', ESCAPE);
        fixture.detectChanges();

        expect(instance.trigger().opened).toBe(false);
    });

    for (const type of ['contextmenu', 'auxclick']) {
        it(`should close the dropdown when the trigger receives ${type}`, async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SimpleDropdown);

            fixture.componentInstance.hasBackdrop = false;
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

            dispatchMouseEvent(triggerEl, 'pointerdown');
            dispatchMouseEvent(triggerEl, type);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.trigger().opened).toBe(false);
        });
    }

    it('should open a custom dropdown', () => {
        const fixture = createComponent(CustomDropdown, [], [CustomDropdownPanel]);

        fixture.detectChanges();
        expect(overlayContainerElement.textContent).toBe('');
        expect(() => {
            fixture.componentInstance.trigger().open();
            fixture.componentInstance.trigger().open();

            expect(overlayContainerElement.textContent).toContain('Custom Dropdown header');
            expect(overlayContainerElement.textContent).toContain('Custom Content');
        }).not.toThrow();
    });

    it('should set the initial panel direction from Directionality', () => {
        const dirProvider = { value: 'rtl' };
        const fixture = createComponent(
            SimpleDropdown,
            [{ provide: Directionality, useFactory: () => dirProvider }],
            []
        );

        fixture.detectChanges();
        fixture.componentInstance.trigger().open();
        fixture.detectChanges();

        const boundingBox = overlayContainerElement.querySelector('.cdk-overlay-connected-position-bounding-box')!;

        expect(boundingBox.getAttribute('dir')).toEqual('rtl');
    });

    it('should transfer any custom classes from the host to the overlay', () => {
        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        fixture.componentInstance.trigger().open();
        fixture.detectChanges();

        const dropdownEl = fixture.debugElement.query(By.css('kbq-dropdown')).nativeElement;
        const panel = overlayContainerElement.querySelector(PANEL_SELECTOR)!;

        expect(dropdownEl.classList).not.toContain('custom-one');
        expect(dropdownEl.classList).not.toContain('custom-two');

        expect(panel.classList).toContain('custom-one');
        expect(panel.classList).toContain('custom-two');
    });

    it('should leave classes it did not transfer on the host element', () => {
        const fixture = createComponent(HostClassDropdown);

        fixture.detectChanges();
        fixture.componentInstance.trigger().open();
        fixture.detectChanges();

        const dropdownEl = fixture.debugElement.query(By.css('kbq-dropdown')).nativeElement;
        const panel = overlayContainerElement.querySelector(PANEL_SELECTOR)!;

        // Transferred onto the panel and stripped from the host...
        expect(panel.classList).toContain('transferred');
        expect(dropdownEl.classList).not.toContain('transferred');

        // ...while a separate class binding on the same host is left alone.
        expect(dropdownEl.classList).toContain('kept-by-binding');
    });

    it('should set kbq-active on an icon-button trigger while the dropdown is open', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(IconButtonDropdown);

        fixture.detectChanges();

        const trigger = fixture.componentInstance.trigger();
        const triggerEl = fixture.debugElement.query(By.css('button')).nativeElement;

        expect(triggerEl.classList).not.toContain('kbq-active');

        trigger.open();
        fixture.detectChanges();
        expect(triggerEl.classList).toContain('kbq-active');
        expect(triggerEl.classList).toContain('kbq-pressed');

        trigger.close();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);
        fixture.detectChanges();
        expect(triggerEl.classList).not.toContain('kbq-active');
        expect(triggerEl.classList).not.toContain('kbq-pressed');
    });

    it('should not throw an error when destroyed before initial change detection', () => {
        const fixture = createComponent(SimpleDropdown, [], []);

        expect(fixture.destroy.bind(fixture)).not.toThrow();
    });

    it('should be able to extract the dropdown item text', () => {
        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        expect(fixture.componentInstance.items().at(0)!.getLabel()).toBe('Item');
    });

    it('should filter out non-text nodes when figuring out the label', () => {
        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        expect(fixture.componentInstance.items().at(-1)!.getLabel()).toBe('Item with an icon');
    });

    it('should focus the panel instead of the first item when opening by mouse', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        const focusSpyFn = vi.spyOn(fixture.componentInstance.items().at(0)!, 'focus');

        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        dispatchMouseEvent(triggerEl, 'mousedown');
        triggerEl.click();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        const items: HTMLElement[] = Array.from(overlayContainerElement.querySelectorAll(ITEM_SELECTOR));

        expect(focusSpyFn).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(overlayContainerElement.querySelector(PANEL_SELECTOR));
        expect(items.some((item) => item.classList.contains('cdk-focused'))).toBe(false);
    });

    it('should focus the panel instead of the first item when opening by touch', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        const focusSpyFn = vi.spyOn(fixture.componentInstance.items().at(0)!, 'focus');

        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        dispatchMouseEvent(triggerEl, 'touchstart');
        triggerEl.click();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        const items: HTMLElement[] = Array.from(overlayContainerElement.querySelectorAll(ITEM_SELECTOR));

        expect(focusSpyFn).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(overlayContainerElement.querySelector(PANEL_SELECTOR));
        expect(items.some((item) => item.classList.contains('cdk-focused'))).toBe(false);
    });

    it('should focus the first item when opening by keyboard', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();
        const focusSpyFn = vi.spyOn(fixture.componentInstance.items().at(0)!, 'focus');

        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        dispatchKeyboardEvent(triggerEl, 'keydown', ENTER);
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        expect(focusSpyFn).toHaveBeenCalledWith('keyboard');
    });

    it('should close the dropdown when using the CloseScrollStrategy', async () => {
        vi.useFakeTimers();

        const scrolledSubject = new Subject();

        // KbqDropdownModule (imported by SimpleDropdown as a standalone-component import)
        // declares its own provider for KBQ_DROPDOWN_SCROLL_STRATEGY, which shadows
        // TestBed-level providers. TestBed.overrideProvider bypasses that scoping.
        TestBed.configureTestingModule({
            imports: [KbqDropdownModule, SimpleDropdown]
        });
        TestBed.overrideProvider(ScrollDispatcher, {
            useFactory: () => ({ scrolled: () => scrolledSubject, register: () => {}, deregister: () => {} })
        });
        TestBed.overrideProvider(KBQ_DROPDOWN_SCROLL_STRATEGY, {
            deps: [Overlay],
            useFactory: (overlay: Overlay) => () => overlay.scrollStrategies.close()
        });
        TestBed.compileComponents();

        // Capture the OverlayContainer + FocusMonitor so the suite's afterEach can
        // dispose them — `createComponent()` would have done this for us, but we
        // need to use overrideProvider above which bypasses that helper.
        inject([OverlayContainer, FocusMonitor], (oc: OverlayContainer, fm: FocusMonitor) => {
            overlayContainer = oc;
            overlayContainerElement = oc.getContainerElement();
            focusMonitor = fm;
        })();

        const fixture = TestBed.createComponent(SimpleDropdown);

        fixture.detectChanges();

        const trigger = fixture.componentInstance.trigger();

        trigger.open();
        fixture.detectChanges();

        expect(trigger.opened).toBe(true);

        scrolledSubject.next(null);
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        expect(trigger.opened).toBe(false);
    });

    it('should switch to keyboard focus when using the keyboard after opening using the mouse', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();

        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        dispatchMouseEvent(triggerEl, 'mousedown');
        triggerEl.click();
        fixture.detectChanges();

        const panel = document.querySelector(PANEL_SELECTOR)! as HTMLElement;
        const items: HTMLElement[] = Array.from(panel.querySelectorAll(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`));

        items.forEach(patchElementFocus);

        await vi.advanceTimersByTimeAsync(500);
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();
        expect(items.some((item) => item.classList.contains('cdk-keyboard-focused'))).toBe(false);

        dispatchKeyboardEvent(panel, 'keydown', DOWN_ARROW);
        fixture.detectChanges();

        // Flush due to the additional tick that is necessary for the FocusMonitor.
        await vi.runOnlyPendingTimersAsync();

        // Since no item was active after opening by mouse, the first arrow press
        // should highlight the first item.
        expect(items[0].classList).toContain('cdk-focused');
        expect(items[0].classList).toContain('cdk-keyboard-focused');

        dispatchKeyboardEvent(panel, 'keydown', DOWN_ARROW);
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        // We skip to the third item, because the second one is disabled.
        expect(items[2].classList).toContain('cdk-focused');
        expect(items[2].classList).toContain('cdk-keyboard-focused');
    });

    it('should highlight an item on hover after opening by mouse', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleDropdown, [], []);

        fixture.detectChanges();

        const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

        dispatchMouseEvent(triggerEl, 'mousedown');
        triggerEl.click();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        const items: HTMLElement[] = Array.from(overlayContainerElement.querySelectorAll(ITEM_SELECTOR));

        dispatchMouseEvent(items[2], 'mouseenter');
        fixture.detectChanges();

        // Flush due to the additional tick that is necessary for the FocusMonitor.
        await vi.runOnlyPendingTimersAsync();

        expect(document.activeElement).toBe(items[2]);
        expect(items[2].classList).toContain('cdk-focused');
        expect(items[2].classList).toContain('cdk-mouse-focused');
    });

    it('should throw the correct error if the dropdown is not defined after init', () => {
        const fixture = createComponent(DynamicPanelDropdown, [], []);

        fixture.detectChanges();

        fixture.componentInstance.panel = null;
        fixture.componentInstance.clearPanel = true;
        fixture.detectChanges();

        expect(() => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
        }).toThrow(/must pass in an kbq-dropdown instance/);
    });

    it('should attach the newly bound panel when reopened during exit', () => {
        const fixture = createComponent(DynamicPanelDropdown);

        fixture.detectChanges();
        const trigger = fixture.componentInstance.trigger();

        trigger.open();
        fixture.detectChanges();

        const panel = overlayContainerElement.querySelector(PANEL_SELECTOR)!;

        Object.defineProperty(panel, 'getAnimations', { value: () => [{ finished: Promise.resolve() }] });
        trigger.close();
        expect(panel.isConnected).toBe(true);

        fixture.componentInstance.panel = fixture.componentInstance.second();
        fixture.detectChanges();
        trigger.open();
        fixture.detectChanges();

        expect(overlayContainerElement.querySelector(ITEM_SELECTOR)?.textContent?.trim()).toBe('Two');
    });

    it('should be able to swap out a dropdown after the first time it is opened', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(DynamicPanelDropdown);

        fixture.detectChanges();
        expect(overlayContainerElement.textContent).toBe('');

        fixture.componentInstance.trigger().open();
        fixture.detectChanges();

        expect(overlayContainerElement.textContent).toContain('One');
        expect(overlayContainerElement.textContent).not.toContain('Two');

        fixture.componentInstance.trigger().close();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);
        fixture.detectChanges();

        expect(overlayContainerElement.textContent).toBe('');

        const trigger = fixture.componentInstance.trigger();

        fixture.componentInstance.panel = fixture.componentInstance.second();
        fixture.detectChanges();

        trigger.open();
        fixture.detectChanges();

        expect(overlayContainerElement.textContent).not.toContain('One');
        expect(overlayContainerElement.textContent).toContain('Two');

        trigger.close();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);
        fixture.detectChanges();

        expect(overlayContainerElement.textContent).toBe('');
    });

    it('should apply open state changes when parent uses onPush strategy', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(OnPushContainer, [], []);

        fixture.detectChanges();

        fixture.componentInstance.trigger().open();
        fixture.detectChanges();
        fixture.componentInstance.itemRef().nativeElement.click();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);
        fixture.detectChanges();

        expect(fixture.componentInstance.triggerEl().nativeElement.classList.contains('kbq-pressed')).toBeFalsy();
    });

    it('should refresh an OnPush view that reads the open state of a trigger outside of it', async () => {
        const fixture = createComponent(OpenStateReader);

        fixture.detectChanges();

        const state = fixture.debugElement.query(By.css('.open-state')).nativeElement;

        expect(state.textContent.trim()).toBe('closed');

        fixture.componentInstance.trigger().open();
        await fixture.whenStable();

        expect(state.textContent.trim()).toBe('opened');

        fixture.componentInstance.trigger().close();
        await fixture.whenStable();

        expect(state.textContent.trim()).toBe('closed');
    });

    describe('lazy rendering', () => {
        it('should be able to render the dropdown content lazily', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SimpleLazyDropdown);

            fixture.detectChanges();
            fixture.componentInstance.triggerEl().nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR)!;

            expect(panel).toBeTruthy();

            expect(panel.textContent).toContain('Another item');

            expect(fixture.componentInstance.trigger().opened).toBe(true);
        });

        it('should detach the lazy content when the dropdown is closed', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SimpleLazyDropdown);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlayContainerElement.querySelectorAll('.kbq-dropdown__panel').length).toBeGreaterThan(0);

            fixture.componentInstance.trigger().close();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            fixture.detectChanges();

            expect(overlayContainerElement.querySelectorAll('.kbq-dropdown__panel').length).toBe(0);
        });

        it('should consider the panel closed at once, with no exit animation to wait for', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SimpleLazyDropdown);

            fixture.detectChanges();
            const trigger = fixture.componentInstance.trigger();

            expect(trigger.opened).toBe(false);

            trigger.open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(trigger.opened).toBe(true);

            trigger.close();

            expect(trigger.opened).toBe(false);
        });

        it('should refresh the lazy context when the same trigger reopens during exit', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(LazyDropdownWithContext);
            const instance = fixture.componentInstance;

            fixture.detectChanges();
            instance.triggerOne().open();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector<HTMLElement>(PANEL_SELECTOR)!;
            let finish!: () => void;
            const finished = new Promise<void>((resolve) => (finish = resolve));

            panel.getAnimations = () => [
                { finished, effect: { getComputedTiming: () => ({ endTime: 100 }) } } as unknown as Animation
            ];

            instance.triggerOne().close();
            expect(panel.isConnected).toBe(true);

            instance.firstLabel.set('updated');
            fixture.detectChanges();
            instance.triggerOne().open();
            fixture.detectChanges();

            finish();
            await vi.advanceTimersByTimeAsync(500);

            fixture.detectChanges();
            const item = panel.querySelector<HTMLElement>(ITEM_SELECTOR)!;

            expect(panel.isConnected).toBe(true);
            expect(panel.closest<HTMLElement>('.cdk-overlay-pane')!.inert).not.toBe(true);
            expect(item.textContent?.trim()).toBe('updated');
            item.focus();
            expect(document.activeElement).toBe(item);
            dispatchKeyboardEvent(item, 'keydown', ESCAPE);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            expect(instance.triggerOne().opened).toBe(false);
            expect(panel.isConnected).toBe(false);
        });

        it('should preserve shared lazy content after an exiting trigger changes panels', async () => {
            vi.useFakeTimers();
            const fixture = createComponent(LazyDropdownWithContext);
            const instance = fixture.componentInstance;

            fixture.detectChanges();
            instance.triggerOne().open();
            fixture.detectChanges();
            const panel = overlayContainerElement.querySelector<HTMLElement>(PANEL_SELECTOR)!;
            let finish!: () => void;
            const finished = new Promise<void>((resolve) => (finish = resolve));

            panel.getAnimations = () => [{ finished } as unknown as Animation];
            instance.triggerOne().close();
            expect(panel.isConnected).toBe(true);
            instance.useAlternate.set(true);
            fixture.detectChanges();
            instance.triggerTwo().open();
            fixture.detectChanges();

            finish();
            await vi.advanceTimersByTimeAsync(500);
            fixture.detectChanges();

            const reopened = overlayContainerElement.querySelector<HTMLElement>(PANEL_SELECTOR)!;
            const item = reopened.querySelector<HTMLElement>(ITEM_SELECTOR)!;

            expect(reopened.isConnected).toBe(true);
            expect(reopened.closest<HTMLElement>('.cdk-overlay-pane')!.inert).not.toBe(true);
            expect(item.textContent?.trim()).toBe('two');
            item.focus();
            expect(document.activeElement).toBe(item);
            dispatchKeyboardEvent(item, 'keydown', ESCAPE);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            expect(instance.triggerTwo().opened).toBe(false);
            expect(reopened.isConnected).toBe(false);
        });

        it('should focus the first dropdown item when opening a lazy dropdown via keyboard', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SimpleLazyDropdown);

            fixture.detectChanges();

            // A click without a mousedown before it is considered a keyboard open.
            fixture.componentInstance.triggerEl().nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            // Flush due to the additional tick that is necessary for the FocusMonitor.
            await vi.runOnlyPendingTimersAsync();

            const item = document.querySelector(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`)!;

            expect(document.activeElement).toBe(item);
        });

        it('should be able to open the same dropdown with a different context', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(LazyDropdownWithContext);

            fixture.detectChanges();
            fixture.componentInstance.triggerOne().open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            let item = overlayContainerElement.querySelector(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`)!;

            expect(item.textContent!.trim()).toBe('one');

            fixture.componentInstance.triggerOne().close();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            fixture.componentInstance.triggerTwo().open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            item = overlayContainerElement.querySelector(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`)!;

            expect(item.textContent!.trim()).toBe('two');
        });

        // `first` subscribes to the panel before `second`, so both orders of the two subscribers are covered.
        for (const [closing, opening] of [
            ['first', 'first'],
            ['first', 'second'],
            ['second', 'first']
        ] as const) {
            it(`should render the panel that the dropdownClosed of the ${closing} trigger opens with the ${opening} one`, async () => {
                vi.useFakeTimers();

                const fixture = createComponent(LazyDropdownReopenedOnClose);
                const instance = fixture.componentInstance;

                fixture.detectChanges();
                instance[closing]().open();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                instance.openOnClose = opening;
                instance[closing]().close();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                expect(instance[opening]().opened).toBe(true);
                expect(overlayContainerElement.querySelector(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`)?.textContent).toBe(
                    opening
                );
            });
        }
    });

    describe('positions', () => {
        let fixture: ComponentFixture<PositionedDropdown>;
        let trigger: HTMLElement;

        beforeEach(() => {
            fixture = createComponent(PositionedDropdown);
            fixture.detectChanges();

            trigger = fixture.componentInstance.triggerEl().nativeElement;

            // Push trigger to the bottom edge of viewport,so it has space to open "above"
            trigger.style.position = 'fixed';
            trigger.style.top = '600px';

            // Push trigger to the right, so it has space to open "before"
            trigger.style.left = '100px';
        });

        it('should append kbq-dropdown-before if the x position is changed', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;

            expect(panel.classList).toContain('kbq-dropdown-before');
            expect(panel.classList).not.toContain('kbq-dropdown-after');

            fixture.componentInstance.xPosition = 'after';
            fixture.detectChanges();

            expect(panel.classList).toContain('kbq-dropdown-after');
            expect(panel.classList).not.toContain('kbq-dropdown-before');
        });

        it('should append kbq-dropdown-above if the y position is changed', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;

            expect(panel.classList).toContain('kbq-dropdown-above');
            expect(panel.classList).not.toContain('kbq-dropdown-below');

            fixture.componentInstance.yPosition = 'below';
            fixture.detectChanges();

            expect(panel.classList).toContain('kbq-dropdown-below');
            expect(panel.classList).not.toContain('kbq-dropdown-above');
        });

        it('should default to the "below" and "after" positions', () => {
            overlayContainer.ngOnDestroy();
            fixture.destroy();
            TestBed.resetTestingModule();

            const newFixture = createComponent(SimpleDropdown, [], []);

            newFixture.detectChanges();
            newFixture.componentInstance.trigger().open();
            newFixture.detectChanges();
            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;

            expect(panel.classList).toContain('kbq-dropdown-below');
            expect(panel.classList).toContain('kbq-dropdown-after');
        });

        it('should append kbq-dropdown-center if the x position is set to center', () => {
            fixture.componentInstance.xPosition = 'center';
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;

            expect(panel.classList).toContain('kbq-dropdown-center');
            expect(panel.classList).not.toContain('kbq-dropdown-before');
            expect(panel.classList).not.toContain('kbq-dropdown-after');
        });

        it('should throw when xPosition is set to an invalid value', () => {
            expect(() => {
                fixture.componentInstance.xPosition = 'invalid' as KbqDropdownPositionX;
                fixture.detectChanges();
            }).toThrow();
        });
    });

    describe('fallback positions', () => {
        it('should fall back to "before" mode if "after" mode would not fit on screen', () => {
            const fixture = createComponent(SimpleDropdown, [], []);

            fixture.detectChanges();
            const trigger = fixture.componentInstance.triggerEl().nativeElement;

            // Push trigger to the right side of viewport, so it doesn't have space to open
            // in its default "after" position on the right side.
            trigger.style.position = 'fixed';
            trigger.style.right = '0';
            trigger.style.top = '200px';

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            const overlayPane = getOverlayPane();
            const triggerRect = trigger.getBoundingClientRect();
            const overlayRect = overlayPane.getBoundingClientRect();

            // In "before" position, the right sides of the overlay and the origin are aligned.
            // To find the overlay left, subtract the dropdown width from the origin's right side.
            const expectedLeft = triggerRect.right - overlayRect.width;

            expect(Math.floor(overlayRect.left)).toBe(Math.floor(expectedLeft));

            // The y-position of the overlay should be unaffected, as it can already fit vertically
            expect(Math.floor(overlayRect.top)).toBe(Math.floor(triggerRect.bottom));
        });

        it('should fall back to "above" mode if "below" mode would not fit on screen', () => {
            const fixture = createComponent(SimpleDropdown, [], []);

            fixture.detectChanges();
            const trigger = fixture.componentInstance.triggerEl().nativeElement;

            // Push trigger to the bottom part of viewport, so it doesn't have space to open
            // in its default "below" position below the trigger.
            trigger.style.position = 'fixed';
            trigger.style.bottom = '65px';

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            const overlayPane = getOverlayPane();
            const triggerRect = trigger.getBoundingClientRect();
            const overlayRect = overlayPane.getBoundingClientRect();

            expect(Math.floor(overlayRect.bottom)).toBe(Math.floor(triggerRect.top));

            // The x-position of the overlay should be unaffected, as it can already fit horizontally
            expect(Math.floor(overlayRect.left)).toBe(Math.floor(triggerRect.left));
        });

        it('should re-position dropdown on both axes if both defaults would not fit', () => {
            const fixture = createComponent(SimpleDropdown, [], []);

            fixture.detectChanges();
            const trigger = fixture.componentInstance.triggerEl().nativeElement;

            // push trigger to the bottom, right part of viewport, so it doesn't have space to open
            // in its default "after below" position.
            trigger.style.position = 'fixed';
            trigger.style.right = '0';
            trigger.style.bottom = '0';

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            const overlayPane = getOverlayPane();
            const triggerRect = trigger.getBoundingClientRect();
            const overlayRect = overlayPane.getBoundingClientRect();

            const expectedLeft = triggerRect.right - overlayRect.width;

            expect(Math.floor(overlayRect.left)).toBe(Math.floor(expectedLeft));

            expect(Math.floor(overlayRect.bottom)).toBe(Math.floor(triggerRect.top));
        });

        it('should re-position a dropdown with custom position set', () => {
            const fixture = createComponent(PositionedDropdown);

            fixture.detectChanges();
            const trigger = fixture.componentInstance.triggerEl().nativeElement;

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            const overlayPane = getOverlayPane();
            const triggerRect = trigger.getBoundingClientRect();
            const overlayRect = overlayPane.getBoundingClientRect();

            // As designated "before" position won't fit on screen, the dropdown should fall back
            // to "after" mode, where the left sides of the overlay and trigger are aligned.
            expect(Math.floor(overlayRect.left)).toBe(Math.floor(triggerRect.left));

            // As designated "above" position won't fit on screen, the dropdown should fall back
            // to "below" mode, where the top edges of the overlay and trigger are aligned.
            expect(Math.floor(overlayRect.top)).toBe(Math.floor(triggerRect.bottom));
        });

        it('should open above trigger when yPosition is above and there is space above', () => {
            const fixture = createComponent(PositionedDropdown);

            fixture.detectChanges();
            const trigger = fixture.componentInstance.triggerEl().nativeElement;

            // Push trigger down so it has space to open above
            trigger.style.position = 'fixed';
            trigger.style.top = '600px';
            trigger.style.left = '100px';

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const overlayPane = getOverlayPane();
            const triggerRect = trigger.getBoundingClientRect();
            const overlayRect = overlayPane.getBoundingClientRect();

            // Panel is above: overlay bottom should not exceed trigger top
            expect(Math.floor(overlayRect.bottom)).toBeLessThanOrEqual(Math.floor(triggerRect.top));
        });

        function getOverlayPane(): HTMLElement {
            return overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;
        }
    });

    describe('y-position offsetY', () => {
        afterEach(() => vi.restoreAllMocks());

        it('should pass negative offsetY for primary positions when yPosition is above', () => {
            const withPositionsSpy = vi.spyOn(FlexibleConnectedPositionStrategy.prototype, 'withPositions');
            const fixture = createComponent(PositionedDropdown); // yPosition='above' by default

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const positions = withPositionsSpy.mock.calls[0][0];

            // Primary positions: overlayY='bottom' means panel is above trigger.
            // offsetY must be negative to push the panel UP and create a gap (not overlap).
            expect(positions[0].overlayY).toBe('bottom');
            expect(positions[0].offsetY).toBe(-defaultOffsetY);
            expect(positions[1].overlayY).toBe('bottom');
            expect(positions[1].offsetY).toBe(-defaultOffsetY);

            // Fallback positions: overlayY='top' means panel is below trigger.
            // offsetY must be positive to push the panel DOWN and create a gap.
            expect(positions[2].overlayY).toBe('top');
            expect(positions[2].offsetY).toBe(defaultOffsetY);
            expect(positions[3].overlayY).toBe('top');
            expect(positions[3].offsetY).toBe(defaultOffsetY);
        });

        it('should pass positive offsetY for primary positions when yPosition is below', () => {
            const withPositionsSpy = vi.spyOn(FlexibleConnectedPositionStrategy.prototype, 'withPositions');
            const fixture = createComponent(SimpleDropdown); // yPosition='below' by default

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const positions = withPositionsSpy.mock.calls[0][0];

            // Primary positions: overlayY='top' means panel is below trigger.
            // offsetY must be positive to push the panel DOWN and create a gap.
            expect(positions[0].overlayY).toBe('top');
            expect(positions[0].offsetY).toBe(defaultOffsetY);

            // Fallback positions: overlayY='bottom' means panel is above trigger.
            // offsetY must be negative to push the panel UP and create a gap.
            expect(positions[2].overlayY).toBe('bottom');
            expect(positions[2].offsetY).toBe(-defaultOffsetY);
        });
    });

    describe('overlapping trigger', () => {
        /**
         * This test class is used to create components containing a dropdown.
         * It provides helpers to reposition the trigger, open the dropdown,
         * and access the trigger and overlay positions.
         * Additionally it can take any inputs for the dropdown wrapper component.
         *
         * Basic usage:
         * const subject = new OverlapSubject(MyComponent);
         * subject.open();
         */
        class OverlapSubject<T extends TestableDropdown> {
            readonly fixture: ComponentFixture<T>;
            readonly trigger: HTMLElement;

            get overlayRect() {
                return this.getOverlayPane().getBoundingClientRect();
            }

            get triggerRect() {
                return this.trigger.getBoundingClientRect();
            }

            get dropdownPanel() {
                return overlayContainerElement.querySelector(PANEL_SELECTOR);
            }

            constructor(ctor: new () => T, inputs: { [key: string]: any } = {}) {
                this.fixture = createComponent(ctor);
                Object.keys(inputs).forEach((key) => this.fixture.componentRef.setInput(key, inputs[key]));
                this.fixture.detectChanges();
                this.trigger = this.fixture.componentInstance.triggerEl().nativeElement;
            }

            open() {
                this.fixture.componentInstance.trigger().open();
                this.fixture.detectChanges();
            }

            private getOverlayPane() {
                return overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;
            }
        }

        let subject: OverlapSubject<OverlapDropdown>;

        describe('explicitly overlapping', () => {
            beforeEach(() => {
                subject = new OverlapSubject(OverlapDropdown, { overlapTriggerY: true });
            });

            it('aligns the overlay top with the trigger top', () => {
                subject.open();

                // Since the dropdown is overlaying the trigger, the overlay top should be the trigger top.
                expect(Math.floor(subject.overlayRect.top)).toBe(Math.floor(subject.triggerRect.top));
            });
        });

        describe('not overlapping', () => {
            beforeEach(() => {
                subject = new OverlapSubject(OverlapDropdown, { overlapTriggerY: false });
            });

            it('positions the overlay below the trigger', () => {
                subject.open();

                // Since the dropdown is below the trigger, the overlay top should be the trigger bottom.
                expect(Math.floor(subject.overlayRect.top)).toBe(Math.floor(subject.triggerRect.bottom));
            });

            it('supports above position fall back', () => {
                // Push trigger to the bottom part of viewport, so it doesn't have space to open
                // in its default "below" position below the trigger.
                subject.trigger.style.position = 'fixed';
                subject.trigger.style.bottom = '0';
                subject.open();

                // Since the dropdown is above the trigger, the overlay bottom should be the trigger top.
                expect(Math.floor(subject.overlayRect.bottom)).toBe(Math.floor(subject.triggerRect.top));
            });

            it('repositions the origin to be below, so the dropdown opens from the trigger', () => {
                subject.open();
                subject.fixture.detectChanges();

                expect(subject.dropdownPanel!.classList).toContain('kbq-dropdown-below');
                expect(subject.dropdownPanel!.classList).not.toContain('kbq-dropdown-above');
            });
        });
    });

    describe('close event', () => {
        let fixture: ComponentFixture<SimpleDropdown>;

        beforeEach(() => {
            fixture = createComponent(SimpleDropdown, [], []);
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
        });

        it('should emit an event when an enabled dropdown item is clicked', () => {
            const dropdownItem = overlayContainerElement.querySelector(ENABLED_ITEM_SELECTOR) as HTMLElement;

            dropdownItem.click();
            fixture.detectChanges();

            expect(fixture.componentInstance.closeCallback).toHaveBeenCalledWith('click');
            expect(fixture.componentInstance.closeCallback).toHaveBeenCalledTimes(1);
        });

        it('should emit a close event when the backdrop is clicked', () => {
            const backdrop = overlayContainerElement.querySelector('.cdk-overlay-backdrop') as HTMLElement;

            backdrop.click();
            fixture.detectChanges();

            expect(fixture.componentInstance.closeCallback).toHaveBeenCalledWith(undefined);
            expect(fixture.componentInstance.closeCallback).toHaveBeenCalledTimes(1);
        });

        it('should emit an event when pressing ESCAPE', () => {
            const dropdown = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;

            dispatchKeyboardEvent(dropdown, 'keydown', ESCAPE);
            fixture.detectChanges();

            expect(fixture.componentInstance.closeCallback).toHaveBeenCalledWith('keydown');
            expect(fixture.componentInstance.closeCallback).toHaveBeenCalledTimes(1);
        });

        it('should emit once when the dropdown is destroyed', () => {
            const emitCallback = vi.fn();

            // `closed` is an `output()`, which has no completion notification of its own: Angular tears
            // the subscription down with the panel's injector instead.
            fixture.componentInstance.dropdown().closed.subscribe(emitCallback);
            fixture.destroy();

            expect(emitCallback).toHaveBeenCalledTimes(1);
        });

        it('should not emit an event when a disabled dropdown item is clicked', () => {
            const disabledItem = overlayContainerElement.querySelector(DISABLED_ITEM_SELECTOR) as HTMLElement;

            disabledItem.click();
            fixture.detectChanges();

            expect(fixture.componentInstance.closeCallback).toHaveBeenCalledTimes(0);
        });
    });

    describe('scrollbar gesture', () => {
        const setMetrics = (el: HTMLElement, metrics: Record<string, number>): void => {
            for (const [key, value] of Object.entries(metrics)) {
                Object.defineProperty(el, key, { configurable: true, value });
            }
        };

        it('does not close when a scrollbar gesture produces a panel click', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SimpleDropdown, [], []);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;

            // The scroll container `dropdown.scss` makes of the panel: specs run without the component stylesheets.
            panel.style.overflowX = 'hidden';
            panel.style.overflowY = 'auto';
            setMetrics(panel, { clientHeight: 100, scrollHeight: 500, clientWidth: 100, scrollWidth: 100 });
            await vi.advanceTimersByTimeAsync(300);
            fixture.detectChanges();

            const bar = panel.querySelector('.kbq-scrollbar-track__bar_vertical') as HTMLElement;

            expect(bar).toBeTruthy();

            dispatchMouseEvent(bar, 'mousedown');
            dispatchFakeEvent(window, 'mouseup');
            dispatchFakeEvent(panel, 'click', true);
            fixture.detectChanges();

            expect(fixture.componentInstance.closeCallback).not.toHaveBeenCalled();
        });
    });

    describe('footer', () => {
        it('should project footer content into the panel, separate from the options content', () => {
            const fixture = createComponent(FooterDropdown, [], []);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const content = overlayContainerElement.querySelector('.kbq-dropdown__content') as HTMLElement;
            const footer = overlayContainerElement.querySelector('.kbq-dropdown-footer') as HTMLElement;

            expect(content.textContent).toContain('Item');
            expect(footer).toBeTruthy();
            expect(footer.textContent!.trim()).toBe('Footer content');

            // The footer must render outside the scrollable options content, not inside it.
            expect(content.contains(footer)).toBe(false);
            expect(content.textContent).not.toContain('Footer content');
        });
        it(`should keep the panel open when the footer is clicked`, () => {
            const fixture = createComponent(FooterDropdown, [], []);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const footer = overlayContainerElement.querySelector(`.kbq-dropdown-footer`) as HTMLElement;

            footer.click();
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();
        });

        it(`should still close the panel when an item is clicked`, async () => {
            vi.useFakeTimers();

            const fixture = createComponent(FooterDropdown, [], []);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const item = overlayContainerElement.querySelector(ITEM_SELECTOR) as HTMLElement;

            item.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeNull();
        });
    });

    it('should lend a nested panel the parent items when it has none of its own', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(BorrowingNestedDropdown);

        fixture.detectChanges();
        fixture.componentInstance.rootTrigger().open();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        const root = fixture.componentInstance.root();
        const borrower = fixture.componentInstance.borrower();

        expect(borrower.items().length).toBe(0);

        fixture.componentInstance.nestedTrigger().open();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(500);

        // The panel is declared outside the root's content, so its own content query matches nothing.
        // `adoptItems` replaces the `QueryList.reset()` the trigger used to perform in place.
        expect(borrower.items()).toEqual(root.items());
        expect(borrower.items().length).toBeGreaterThan(0);

        await vi.runOnlyPendingTimersAsync();
    });

    describe('typeahead label', () => {
        const openSimple = () => {
            const fixture = createComponent(SimpleDropdown);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            return fixture;
        };

        it('should type ahead past a disabled item to the next match', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(TypeaheadDropdown);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const items = fixture.componentInstance.items().map((item) => item.getHostElement());

            items.forEach(patchElementFocus);

            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;

            // `withTypeAhead` reads `disabled` off the item directly and `skipPredicate` does not cover
            // that path: read as a plain property a signal is always truthy, so every item would look
            // disabled and "b" would match nothing at all rather than skipping to `Bravado`.
            dispatchKeyboardEvent(panel, 'keydown', B, undefined, 'b');
            await vi.advanceTimersByTimeAsync(300);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(items[1].classList).not.toContain('cdk-focused');
            expect(items[2].classList).toContain('cdk-focused');
        });

        it('should read the label without icons or the projected action', () => {
            const fixture = openSimple();
            const items = fixture.componentInstance.items();

            expect(items[2].getLabel()).toBe('Item with an icon');
        });

        it('should not clone the item subtree to read its label', () => {
            const fixture = openSimple();
            const item = fixture.componentInstance.items()[0];
            const cloneSpy = vi.spyOn(item.getHostElement(), 'cloneNode');

            item.getLabel();
            item.getLabel();

            expect(cloneSpy).not.toHaveBeenCalled();
        });

        it('should pick up a label that changed after the first read', () => {
            const fixture = openSimple();
            const item = fixture.componentInstance.items()[0];

            expect(item.getLabel()).toBe('Item');

            item.getHostElement().querySelector('.kbq-dropdown-item__text')!.textContent = 'Renamed';

            expect(item.getLabel()).toBe('Renamed');
        });
    });

    describe('item action', () => {
        let fixture: ComponentFixture<ActionDropdown>;

        function getItems(): HTMLElement[] {
            return Array.from(overlayContainerElement.querySelectorAll(ITEM_SELECTOR));
        }

        beforeEach(() => {
            fixture = createComponent(ActionDropdown);
            fixture.detectChanges();

            // Opens by (simulated) mouse so the panel itself is focused and `activeItemIndex` stays
            // at -1 (see `applyInitialFocus`), instead of opening by 'program' origin, which would
            // pre-focus item 0 via `setFirstItemActive()` and make the Down Arrow tests below depend
            // on that already having fully settled.
            const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

            dispatchMouseEvent(triggerEl, 'mousedown');
            triggerEl.click();
            fixture.detectChanges();
        });

        it('should add the has-action modifier when an action is projected', () => {
            const item = getItems()[0];

            expect(item.classList).toContain('kbq-dropdown-item_has-action');
            expect(item.classList).not.toContain('kbq-progress');
        });

        it('should stop Tab keydown from bubbling when moving from the primary content to the action', () => {
            const item = getItems()[0];

            dispatchKeyboardEvent(item, 'keydown', TAB);
            fixture.detectChanges();

            expect(fixture.componentInstance.closeCallback).not.toHaveBeenCalled();
        });

        it('should stop Shift+Tab keydown from bubbling when moving from the action back to the primary content', () => {
            const item = getItems()[0];
            const actionEl = item.querySelector('[kbqDropdownItemAction]') as HTMLElement;
            const event = createKeyboardEvent('keydown', TAB);

            Object.defineProperty(event, 'shiftKey', { get: () => true });
            dispatchEvent(actionEl, event);
            fixture.detectChanges();

            expect(fixture.componentInstance.closeCallback).not.toHaveBeenCalled();
        });

        it('should close the dropdown when Tab leaves the item from the action', () => {
            const item = getItems()[0];
            const actionEl = item.querySelector('[kbqDropdownItemAction]') as HTMLElement;

            dispatchKeyboardEvent(actionEl, 'keydown', TAB);
            fixture.detectChanges();

            expect(fixture.componentInstance.closeCallback).toHaveBeenCalledWith('tab');
        });

        it('should close the dropdown when Shift+Tab leaves the item from the primary content', () => {
            const item = getItems()[0];
            const event = createKeyboardEvent('keydown', TAB);

            Object.defineProperty(event, 'shiftKey', { get: () => true });
            dispatchEvent(item, event);
            fixture.detectChanges();

            expect(fixture.componentInstance.closeCallback).toHaveBeenCalledWith('tab');
        });

        it('should stop a click on the action from also firing the primary click handler', () => {
            const item = getItems()[0];
            const actionEl = item.querySelector('[kbqDropdownItemAction]') as HTMLElement;

            actionEl.click();
            fixture.detectChanges();

            expect(fixture.componentInstance.actionClick).toHaveBeenCalledTimes(1);
            expect(fixture.componentInstance.primaryClick).not.toHaveBeenCalled();
        });

        it('should block the action when the item is disabled', () => {
            const item = getItems()[1];
            const actionEl = item.querySelector('[kbqDropdownItemAction]') as HTMLElement;

            expect(actionEl.getAttribute('tabindex')).toBe('-1');
            expect(actionEl.classList).toContain('kbq-disabled');

            const event = new MouseEvent('click', { bubbles: true, cancelable: true });

            actionEl.dispatchEvent(event);

            expect(event.defaultPrevented).toBe(true);
        });

        it('should block the action while the item is in progress', () => {
            const item = getItems()[2];
            const actionEl = item.querySelector('[kbqDropdownItemAction]') as HTMLElement;

            expect(item.classList).toContain('kbq-progress');
            expect(actionEl.getAttribute('tabindex')).toBe('-1');
            expect(actionEl.classList).toContain('kbq-disabled');

            const event = new MouseEvent('click', { bubbles: true, cancelable: true });

            actionEl.dispatchEvent(event);

            expect(event.defaultPrevented).toBe(true);
        });

        it('should allow a nested trigger item to also carry an action', () => {
            const item = getItems()[3];

            expect(item.querySelector('[kbqDropdownItemAction]')).toBeTruthy();
            expect(() => fixture.componentInstance.nestedTrigger().open()).not.toThrow();
        });

        it('should still focus the host when the item has an action', () => {
            const item = fixture.componentInstance.dropdown().items()[0];
            const hostFocusSpy = vi.spyOn(item.getHostElement(), 'focus');

            item.focus();

            expect(hostFocusSpy).toHaveBeenCalled();
        });

        it('should not open a disabled nested trigger when a guarded click reaches the overlay', () => {
            const item = getItems()[4];
            const overlay = item.querySelector('.kbq-dropdown-item-overlay') as HTMLElement;
            const openSpy = vi.spyOn(fixture.componentInstance.disabledNestedTrigger(), 'open');

            overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            fixture.detectChanges();

            expect(openSpy).not.toHaveBeenCalled();
        });

        it('should keep the tabindex of an active icon-button action instead of removing it', () => {
            const item = getItems()[5];
            const actionEl = item.querySelector('[kbqDropdownItemAction]') as HTMLElement;

            expect(actionEl.getAttribute('tabindex')).toBe('0');
        });
    });

    describe('content directives', () => {
        beforeEach(() => {
            const fixture = createComponent(ContentDirectivesDropdown);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
        });

        it('should mark the item caption with the caption class', () => {
            const caption = overlayContainerElement.querySelector('[kbqDropdownItemCaption]')!;

            expect(caption.classList).toContain('kbq-dropdown-item__caption');
        });

        it('should mark the group header with the group header class', () => {
            const header = overlayContainerElement.querySelector('[kbqDropdownGroupHeader]')!;

            expect(header.classList).toContain('kbq-dropdown__group-header');
        });
    });

    describe('nested dropdown', () => {
        let fixture: ComponentFixture<NestedDropdown>;
        let instance: NestedDropdown;
        let overlay: HTMLElement;
        const compileTestComponent = (direction: Direction = 'ltr') => {
            fixture = createComponent(NestedDropdown, [
                {
                    provide: Directionality,
                    useFactory: () => ({ value: direction })
                }
            ]);

            fixture.detectChanges();
            instance = fixture.componentInstance;
            overlay = overlayContainerElement;
        };

        it('should set the `isNested` flags on the triggers', () => {
            compileTestComponent();
            expect(instance.rootTrigger().isNested()).toBe(false);
            expect(instance.levelOneTrigger().isNested()).toBe(true);
            expect(instance.levelTwoTrigger().isNested()).toBe(true);
        });

        it('should set the `parentDropdown` on the nested dropdown instances', () => {
            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();

            instance.levelOneTrigger().open();
            fixture.detectChanges();

            instance.levelTwoTrigger().open();
            fixture.detectChanges();

            expect(instance.rootDropdown().parent).toBeFalsy();
            expect(instance.levelOneDropdown().parent).toBe(instance.rootDropdown());
            expect(instance.levelTwoDropdown().parent).toBe(instance.levelOneDropdown());
        });

        it('should pass the layout direction the nested dropdowns', () => {
            compileTestComponent('rtl');
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();

            instance.levelOneTrigger().open();
            fixture.detectChanges();

            instance.levelTwoTrigger().open();
            fixture.detectChanges();

            expect(instance.rootDropdown().direction).toBe('rtl');
            expect(instance.levelOneDropdown().direction).toBe('rtl');
            expect(instance.levelTwoDropdown().direction).toBe('rtl');
        });

        it('should keep the trigger item highlighted when its dropdownClosed opens the panel again', () => {
            compileTestComponent();
            instance.rootTrigger().open();
            fixture.detectChanges();
            instance.levelOneTrigger().open();
            fixture.detectChanges();

            let reopen = true;

            instance.levelOneTrigger().dropdownClosed.subscribe(() => {
                if (!reopen) return;

                reopen = false;
                instance.levelOneTrigger().open();
            });

            instance.levelOneTrigger().close();
            fixture.detectChanges();

            expect(instance.levelOneTrigger().opened).toBe(true);
            expect(overlay.querySelector('#level-one-trigger')!.classList).toContain('kbq-dropdown-item_highlighted');
        });

        it('should emit an event when the hover state of the dropdown items changes', () => {
            compileTestComponent();
            instance.rootTrigger().open();
            fixture.detectChanges();

            const spy = vi.fn();
            const subscription = instance.rootDropdown().hovered().subscribe(spy);
            const dropdownItems = overlay.querySelectorAll('[kbq-dropdown-item]');

            dispatchMouseEvent(dropdownItems[0], 'mouseenter');
            fixture.detectChanges();

            expect(spy).toHaveBeenCalledTimes(1);

            dispatchMouseEvent(dropdownItems[1], 'mouseenter');
            fixture.detectChanges();

            expect(spy).toHaveBeenCalledTimes(2);

            subscription.unsubscribe();
        });

        it('should toggle a nested dropdown when its trigger is hovered', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            const items = Array.from(overlay.querySelectorAll(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`));
            const levelOneTrigger = overlay.querySelector('#level-one-trigger')!;

            dispatchMouseEvent(levelOneTrigger, 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(levelOneTrigger.classList).toContain('kbq-dropdown-item_highlighted');
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);

            dispatchMouseEvent(items[items.indexOf(levelOneTrigger) + 1], 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);
            expect(levelOneTrigger.classList).not.toContain('kbq-dropdown-item_highlighted');
        });

        it('should close all the open nested dropdowns when the hover state is changed at the root', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();

            const items = Array.from(overlay.querySelectorAll(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`));
            const levelOneTrigger = overlay.querySelector('#level-one-trigger')!;

            dispatchMouseEvent(levelOneTrigger, 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            const levelTwoTrigger = overlay.querySelector('#level-two-trigger')! as HTMLElement;

            dispatchMouseEvent(levelTwoTrigger, 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(3);

            dispatchMouseEvent(items[items.indexOf(levelOneTrigger) + 1], 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);
        });

        it('should close nested dropdown when hovering over disabled sibling item', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            const items = fixture.debugElement.queryAll(By.directive(KbqDropdownItem));

            dispatchFakeEvent(items[0].nativeElement, 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);

            instance.secondItemDisabled = true;
            fixture.detectChanges();

            // Invoke the handler directly since the fake events are flaky on disabled elements.
            items[1].componentInstance.handleMouseEnter();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);
        });

        it('should not open nested dropdown when hovering over disabled trigger', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            const item = fixture.debugElement.query(By.directive(KbqDropdownItem));

            instance.levelOneTriggerDisabled = true;
            fixture.detectChanges();

            // Invoke the handler directly since the fake events are flaky on disabled elements.
            item.componentInstance.handleMouseEnter();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);
        });

        describe('safe area', () => {
            /**
             * Opens the level-one nested dropdown with `safeArea` enabled and mocks its overlay
             * pane's rect to a fixed, predictable box (jsdom otherwise reports an all-zero rect).
             */
            const openLevelOneWithSafeArea = async (): Promise<HTMLElement> => {
                compileTestComponent();
                instance.safeAreaEnabled = true;
                fixture.detectChanges();

                instance.rootTriggerEl().nativeElement.click();
                fixture.detectChanges();

                const levelOneTrigger = overlay.querySelector('#level-one-trigger')! as HTMLElement;

                dispatchMouseEvent(levelOneTrigger, 'mouseenter');
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                const overlayPanes = overlay.querySelectorAll('.cdk-overlay-pane');
                const nestedPane = overlayPanes[overlayPanes.length - 1] as HTMLElement;

                vi.spyOn(nestedPane, 'getBoundingClientRect').mockReturnValue({
                    left: 300,
                    right: 500,
                    top: 50,
                    bottom: 250,
                    width: 200,
                    height: 200,
                    x: 300,
                    y: 50,
                    toJSON: () => ({})
                } as DOMRect);

                return levelOneTrigger;
            };

            it('should close immediately on a sibling hover when disabled (default)', async () => {
                vi.useFakeTimers();

                compileTestComponent();
                instance.rootTriggerEl().nativeElement.click();
                fixture.detectChanges();

                const items = Array.from(overlay.querySelectorAll(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`));
                const levelOneTrigger = overlay.querySelector('#level-one-trigger')! as HTMLElement;

                dispatchMouseEvent(levelOneTrigger, 'mouseenter');
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);

                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                dispatchMouseEvent(items[items.indexOf(levelOneTrigger) + 1], 'mouseenter');
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(500);

                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);
            });

            it('should keep the submenu open while a sibling crossed en route is hovered', async () => {
                vi.useFakeTimers();

                const levelOneTrigger = await openLevelOneWithSafeArea();
                const items = Array.from(overlay.querySelectorAll(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`));

                // Leaves roughly level with the panel's top, heading toward it.
                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                fixture.detectChanges();

                // Crossing the next sibling row on the way to the submenu no longer closes it.
                dispatchMouseEvent(items[items.indexOf(levelOneTrigger) + 1], 'mouseenter');
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);

                // Still heading toward the submenu (inside the triangle formed by the leave point and
                // the panel's near-top/near-bottom corners at x=300).
                dispatchMouseEvent(document, 'mousemove', 200, 125);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
            });

            it('should track the submenu after it has been repositioned mid-transit', async () => {
                vi.useFakeTimers();

                const levelOneTrigger = await openLevelOneWithSafeArea();
                const panes = overlay.querySelectorAll('.cdk-overlay-pane');
                const nestedPane = panes[panes.length - 1] as HTMLElement;

                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                fixture.detectChanges();

                // An ancestor scroll moves the submenu while the pointer is still on its way to it.
                vi.spyOn(nestedPane, 'getBoundingClientRect').mockReturnValue({
                    left: 300,
                    right: 500,
                    top: 400,
                    bottom: 600,
                    width: 200,
                    height: 200,
                    x: 300,
                    y: 400,
                    toJSON: () => ({})
                } as DOMRect);

                // Lands inside the panel where it actually is now, which has to end the tracking.
                dispatchMouseEvent(document, 'mousemove', 400, 500);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                // With tracking stopped, wandering off no longer closes the submenu.
                dispatchMouseEvent(document, 'mousemove', 150, 900);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(500);

                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
            });

            it('should close once the pointer leaves the safe area', async () => {
                vi.useFakeTimers();

                const levelOneTrigger = await openLevelOneWithSafeArea();

                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                fixture.detectChanges();

                // Well outside the triangle — the user gave up on the submenu.
                dispatchMouseEvent(document, 'mousemove', 150, 400);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(500);

                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);
            });

            it('should keep the submenu open and stop tracking once the pointer reaches the panel', async () => {
                vi.useFakeTimers();

                const levelOneTrigger = await openLevelOneWithSafeArea();
                const items = Array.from(overlay.querySelectorAll(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`));

                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                fixture.detectChanges();

                dispatchMouseEvent(document, 'mousemove', 400, 150);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);

                // Tracking stopped once the pointer reached the panel, so a sibling hover now closes
                // the submenu immediately again, same as when the triangle was never activated.
                dispatchMouseEvent(items[items.indexOf(levelOneTrigger) + 1], 'mouseenter');
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(500);

                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);
            });

            it('should not switch to another nested trigger before the grace period elapses', async () => {
                vi.useFakeTimers();

                const levelOneTrigger = await openLevelOneWithSafeArea();

                instance.showLazy = true;
                fixture.detectChanges();

                const lazyTrigger = overlay.querySelector('#lazy-trigger')! as HTMLElement;

                // Leaves heading toward level-one's submenu, arming its triangle, but lands directly
                // on another nested trigger while still well short of the grace period.
                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                dispatchMouseEvent(lazyTrigger, 'mouseenter');
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(NESTED_HOVER_SWITCH_DELAY - 10);
                fixture.detectChanges();

                expect(instance.levelOneTrigger().opened).toBe(true);
                expect(instance.lazyTrigger().opened).toBe(false);
            });

            it('should switch to another nested trigger once the grace period elapses without the pointer reaching the panel', async () => {
                vi.useFakeTimers();

                const levelOneTrigger = await openLevelOneWithSafeArea();

                instance.showLazy = true;
                fixture.detectChanges();

                const lazyTrigger = overlay.querySelector('#lazy-trigger')! as HTMLElement;

                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                dispatchMouseEvent(lazyTrigger, 'mouseenter');
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(NESTED_HOVER_SWITCH_DELAY);
                fixture.detectChanges();

                expect(instance.levelOneTrigger().opened).toBe(false);
                expect(instance.lazyTrigger().opened).toBe(true);
                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
            });

            it('should not switch to another nested trigger if the pointer reaches the panel within the grace period', async () => {
                vi.useFakeTimers();

                const levelOneTrigger = await openLevelOneWithSafeArea();

                instance.showLazy = true;
                fixture.detectChanges();

                const lazyTrigger = overlay.querySelector('#lazy-trigger')! as HTMLElement;

                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                dispatchMouseEvent(lazyTrigger, 'mouseenter');
                fixture.detectChanges();

                // The pointer actually reaches the protected panel before the grace period elapses —
                // the hover on the other trigger was just a graze, so the switch must not happen.
                dispatchMouseEvent(document, 'mousemove', 400, 150);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(500);
                fixture.detectChanges();

                expect(instance.levelOneTrigger().opened).toBe(true);
                expect(instance.lazyTrigger().opened).toBe(false);
                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
            });

            it('should switch to another nested trigger immediately when it lies outside the safe area', async () => {
                vi.useFakeTimers();

                const levelOneTrigger = await openLevelOneWithSafeArea();

                instance.showLazy = true;
                fixture.detectChanges();

                const lazyTrigger = overlay.querySelector('#lazy-trigger')! as HTMLElement;

                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                dispatchMouseEvent(lazyTrigger, 'mouseenter');
                fixture.detectChanges();

                // The pointer lands on the other trigger well outside the triangle — a real intent
                // change, not a graze — so the switch must not wait for the grace period.
                dispatchMouseEvent(document, 'mousemove', 150, 400);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                expect(instance.levelOneTrigger().opened).toBe(false);
                expect(instance.lazyTrigger().opened).toBe(true);
                expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
            });

            it('should not switch to a disabled nested trigger hovered outside the safe area', async () => {
                vi.useFakeTimers();

                const levelOneTrigger = await openLevelOneWithSafeArea();

                instance.showLazy = true;
                fixture.detectChanges();

                const lazyTriggerItem = fixture.debugElement
                    .queryAll(By.directive(KbqDropdownItem))
                    .find((item) => item.nativeElement.id === 'lazy-trigger')!;

                instance.lazyTriggerDisabled = true;
                fixture.detectChanges();

                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                // Invoke the handler directly since the fake events are flaky on disabled elements.
                lazyTriggerItem.componentInstance.handleMouseEnter();
                fixture.detectChanges();

                dispatchMouseEvent(document, 'mousemove', 150, 400);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(500);
                fixture.detectChanges();

                expect(instance.levelOneTrigger().opened).toBe(false);
                expect(instance.lazyTrigger().opened).toBe(false);
            });

            it('should not switch to a disabled nested trigger grazed inside the safe area', async () => {
                vi.useFakeTimers();

                const levelOneTrigger = await openLevelOneWithSafeArea();

                instance.showLazy = true;
                fixture.detectChanges();

                const lazyTriggerItem = fixture.debugElement
                    .queryAll(By.directive(KbqDropdownItem))
                    .find((item) => item.nativeElement.id === 'lazy-trigger')!;

                instance.lazyTriggerDisabled = true;
                fixture.detectChanges();

                dispatchMouseEvent(levelOneTrigger, 'mouseleave', 100, 100);
                // Invoke the handler directly since the fake events are flaky on disabled elements.
                lazyTriggerItem.componentInstance.handleMouseEnter();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(NESTED_HOVER_SWITCH_DELAY);
                fixture.detectChanges();

                expect(instance.levelOneTrigger().opened).toBe(true);
                expect(instance.lazyTrigger().opened).toBe(false);
            });
        });

        it('should open and close a nested dropdown with arrow keys in ltr', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            const levelOneTrigger = overlay.querySelector('#level-one-trigger')! as HTMLElement;

            dispatchKeyboardEvent(levelOneTrigger, 'keydown', RIGHT_ARROW);
            fixture.detectChanges();

            const panels = overlay.querySelectorAll(PANEL_SELECTOR);

            expect(panels.length).toBe(2);

            dispatchKeyboardEvent(panels[1], 'keydown', LEFT_ARROW);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);
        });

        it('should open and close a nested dropdown with the arrow keys in rtl', async () => {
            vi.useFakeTimers();

            compileTestComponent('rtl');
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            const levelOneTrigger = overlay.querySelector('#level-one-trigger')! as HTMLElement;

            dispatchKeyboardEvent(levelOneTrigger, 'keydown', LEFT_ARROW);
            fixture.detectChanges();

            const panels = overlay.querySelectorAll(PANEL_SELECTOR);

            expect(panels.length).toBe(2);

            dispatchKeyboardEvent(panels[1], 'keydown', RIGHT_ARROW);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);
        });

        it('should not do anything with the arrow keys for a top-level dropdown', () => {
            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();

            const dropdown = overlay.querySelector(PANEL_SELECTOR)!;

            dispatchKeyboardEvent(dropdown, 'keydown', RIGHT_ARROW);
            fixture.detectChanges();

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            dispatchKeyboardEvent(dropdown, 'keydown', LEFT_ARROW);
            fixture.detectChanges();

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);
        });

        it('should close all of the dropdowns when the backdrop is clicked', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();

            instance.levelOneTrigger().open();
            fixture.detectChanges();

            instance.levelTwoTrigger().open();
            fixture.detectChanges();

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(3);

            expect(overlay.querySelectorAll('.cdk-overlay-backdrop').length).toBe(1);

            expect(overlay.querySelectorAll(`${PANEL_SELECTOR}, .cdk-overlay-backdrop`)[0].classList).toContain(
                'cdk-overlay-backdrop'
            );

            (overlay.querySelector('.cdk-overlay-backdrop')! as HTMLElement).click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(0);
        });

        it('should shift focus between the nested dropdowns', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTrigger().open();
            fixture.detectChanges();

            expect(overlay.querySelector(PANEL_SELECTOR)!.contains(document.activeElement)).toBe(true);

            instance.levelOneTrigger().open();
            fixture.detectChanges();

            expect(overlay.querySelectorAll(PANEL_SELECTOR)[1].contains(document.activeElement)).toBe(true);

            instance.levelTwoTrigger().open();
            fixture.detectChanges();

            expect(overlay.querySelectorAll(PANEL_SELECTOR)[2].contains(document.activeElement)).toBe(true);

            instance.levelTwoTrigger().close();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlay.querySelectorAll(PANEL_SELECTOR)[1].contains(document.activeElement)).toBe(true);

            instance.levelOneTrigger().close();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlay.querySelector(PANEL_SELECTOR)!.contains(document.activeElement)).toBe(true);
        });

        it('should close all of the dropdowns when an item is clicked', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();

            instance.levelOneTrigger().open();
            fixture.detectChanges();

            instance.levelTwoTrigger().open();
            fixture.detectChanges();

            const dropdowns = overlay.querySelectorAll(PANEL_SELECTOR);

            expect(dropdowns.length).toBe(3);

            (dropdowns[2].querySelector('[kbq-dropdown-item]')! as HTMLElement).click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(0);
        });

        it('should close all of the dropdowns when the user tabs away', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();

            instance.levelOneTrigger().open();
            fixture.detectChanges();

            instance.levelTwoTrigger().open();
            fixture.detectChanges();

            const dropdowns = overlay.querySelectorAll(PANEL_SELECTOR);

            expect(dropdowns.length).toBe(3);

            dispatchKeyboardEvent(dropdowns[dropdowns.length - 1], 'keydown', TAB);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(0);
        });

        it('should close all of the dropdowns and refocus the root trigger when a nested item is activated by keyboard', () => {
            compileTestComponent();

            const rootTriggerEl = instance.rootTriggerEl().nativeElement;

            rootTriggerEl.focus();
            dispatchKeyboardEvent(rootTriggerEl, 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            for (const keyCode of [RIGHT_ARROW, DOWN_ARROW, RIGHT_ARROW]) {
                dispatchKeyboardEvent(document.activeElement!, 'keydown', keyCode);
                fixture.detectChanges();
            }

            const item = document.activeElement as HTMLElement;
            const focusViaSpy = vi.spyOn(focusMonitor, 'focusVia');

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(3);
            expect(item.textContent!.trim()).toBe('Seven');

            // ENTER on a `<button>`, which the browser turns into a click.
            dispatchKeyboardEvent(item, 'keydown', ENTER);
            item.click();
            fixture.detectChanges();

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(0);
            expect(document.activeElement).toBe(rootTriggerEl);
            expect(focusViaSpy).toHaveBeenCalledExactlyOnceWith(rootTriggerEl, 'keyboard', undefined);
            expect(instance.rootCloseCallback).toHaveBeenCalledWith('keydown');
        });

        it('should refocus the root trigger when a clicked nested item outlives its closed panel', () => {
            compileTestComponent();

            const rootTriggerEl = instance.rootTriggerEl().nativeElement;

            dispatchMouseEvent(rootTriggerEl, 'mousedown');
            rootTriggerEl.click();
            fixture.detectChanges();

            const levelOneTriggerEl = overlay.querySelector<HTMLElement>('#level-one-trigger')!;

            dispatchMouseEvent(levelOneTriggerEl, 'mousedown');
            levelOneTriggerEl.click();
            fixture.detectChanges();

            const nestedPanel = overlay.querySelectorAll<HTMLElement>(PANEL_SELECTOR)[1];
            const item = nestedPanel.querySelector<HTMLElement>(ITEM_SELECTOR)!;
            // A renderer that removes a destroyed view later (`provideAnimations()` does, once its engine flushes)
            // leaves the clicked item, and the focus on it, in the document while the panels close.
            const remove = vi.spyOn(nestedPanel, 'remove').mockImplementation(() => undefined);

            item.focus();
            item.click();
            fixture.detectChanges();

            expect(remove).toHaveBeenCalled();
            expect(instance.rootTrigger().opened).toBe(false);
            expect(document.activeElement).toBe(rootTriggerEl);

            remove.mockRestore();
            nestedPanel.remove();
        });

        it('should close all of the dropdowns when the root is closed programmatically', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTrigger().open();
            fixture.detectChanges();

            instance.levelOneTrigger().open();
            fixture.detectChanges();

            instance.levelTwoTrigger().open();
            fixture.detectChanges();

            const dropdowns = overlay.querySelectorAll(PANEL_SELECTOR);

            expect(dropdowns.length).toBe(3);

            instance.rootTrigger().close();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(0);
        });

        it('should not close the open root dropdown when a nested dropdown that is not open is closed', () => {
            compileTestComponent();
            instance.rootTrigger().open();
            fixture.detectChanges();

            instance.levelOneDropdown().close();
            fixture.detectChanges();

            expect(instance.rootTrigger().opened).toBe(true);
            expect(instance.rootCloseCallback).not.toHaveBeenCalled();
        });

        it('should not emit the root closed again when a closed nested dropdown is closed again', () => {
            compileTestComponent();
            instance.rootTrigger().open();
            fixture.detectChanges();

            instance.levelOneTrigger().open();
            fixture.detectChanges();

            instance.levelOneDropdown().close();
            fixture.detectChanges();

            instance.levelOneDropdown().close();
            fixture.detectChanges();

            expect(instance.rootCloseCallback).toHaveBeenCalledExactlyOnceWith('click');
        });

        it('should toggle a nested dropdown when its trigger is added after init', async () => {
            vi.useFakeTimers();

            compileTestComponent();
            instance.rootTriggerEl().nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            instance.showLazy = true;
            fixture.detectChanges();

            const lazyTrigger = overlay.querySelector('#lazy-trigger')!;

            dispatchMouseEvent(lazyTrigger, 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            fixture.detectChanges();

            expect(lazyTrigger.classList).toContain('kbq-dropdown-item_highlighted');

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
        });

        it('should prevent the default mousedown action if the dropdown item opens a nested dropdown', () => {
            compileTestComponent();
            instance.rootTrigger().open();
            fixture.detectChanges();

            const event = createMouseEvent('mousedown');

            Object.defineProperty(event, 'buttons', { get: () => 1 });
            event.preventDefault = vi.fn();

            dispatchMouseEvent(overlay.querySelector('[kbq-dropdown-item]')!, 'mousedown', 0, 0, event);
            expect(event.preventDefault).toHaveBeenCalled();
        });

        it('should handle the items being rendered in a repeater', async () => {
            vi.useFakeTimers();

            const repeaterFixture = createComponent(NestedDropdownRepeater);

            overlay = overlayContainerElement;

            expect(() => repeaterFixture.detectChanges()).not.toThrow();

            repeaterFixture.componentInstance.rootTriggerEl().nativeElement.click();
            repeaterFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            dispatchMouseEvent(overlay.querySelector('.level-one-trigger')!, 'mouseenter');
            repeaterFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
        });

        it('should be able to trigger the same nested dropdown from different triggers', async () => {
            vi.useFakeTimers();

            const repeaterFixture = createComponent(NestedDropdownRepeater);

            overlay = overlayContainerElement;

            repeaterFixture.detectChanges();
            repeaterFixture.componentInstance.rootTriggerEl().nativeElement.click();
            repeaterFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            const triggers = overlay.querySelectorAll('.level-one-trigger');

            dispatchMouseEvent(triggers[0], 'mouseenter');
            repeaterFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);

            dispatchMouseEvent(triggers[1], 'mouseenter');
            repeaterFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
        });

        it('should emit the root closed once when an item of a nested dropdown shared by several triggers is clicked', async () => {
            vi.useFakeTimers();

            const repeaterFixture = createComponent(NestedDropdownRepeater);

            overlay = overlayContainerElement;

            repeaterFixture.detectChanges();
            repeaterFixture.componentInstance.rootTriggerEl().nativeElement.click();
            repeaterFixture.detectChanges();

            dispatchMouseEvent(overlay.querySelector('.level-one-trigger')!, 'mouseenter');
            repeaterFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            overlay.querySelectorAll<HTMLElement>(PANEL_SELECTOR)[1].querySelector<HTMLElement>(ITEM_SELECTOR)!.click();
            repeaterFixture.detectChanges();

            expect(repeaterFixture.componentInstance.rootCloseCallback).toHaveBeenCalledExactlyOnceWith('click');
        });

        it('should close the initial dropdown if the user moves away while animating', async () => {
            vi.useFakeTimers();

            const repeaterFixture = createComponent(NestedDropdownRepeater);

            overlay = overlayContainerElement;

            repeaterFixture.detectChanges();
            repeaterFixture.componentInstance.rootTriggerEl().nativeElement.click();
            repeaterFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            const triggers = overlay.querySelectorAll('.level-one-trigger');

            dispatchMouseEvent(triggers[0], 'mouseenter');
            repeaterFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(100);
            dispatchMouseEvent(triggers[1], 'mouseenter');
            repeaterFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
        });

        it('should be able to open a nested dropdown through an item that is not a direct descendant of the panel', async () => {
            vi.useFakeTimers();

            const nestedFixture = createComponent(NestedDropdownDeclaredInsideParentDropdown);

            overlay = overlayContainerElement;

            nestedFixture.detectChanges();
            nestedFixture.componentInstance.rootTriggerEl().nativeElement.click();
            nestedFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            dispatchMouseEvent(overlay.querySelector('.level-one-trigger')!, 'mouseenter');
            nestedFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
        });

        it('should not close when hovering over a dropdown item inside a nested dropdown panel that is declared inside the root dropdown', async () => {
            vi.useFakeTimers();

            const nestedFixture = createComponent(NestedDropdownDeclaredInsideParentDropdown);

            overlay = overlayContainerElement;

            nestedFixture.detectChanges();
            nestedFixture.componentInstance.rootTriggerEl().nativeElement.click();
            nestedFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(1);

            dispatchMouseEvent(overlay.querySelector('.level-one-trigger')!, 'mouseenter');
            nestedFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);

            dispatchMouseEvent(overlay.querySelector('.level-two-item')!, 'mouseenter');
            nestedFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
        });

        it('should not re-focus a child dropdown trigger when hovering another trigger', async () => {
            vi.useFakeTimers();

            compileTestComponent();

            const rootTriggerEl = instance.rootTriggerEl();

            dispatchFakeEvent(rootTriggerEl.nativeElement, 'mousedown');
            rootTriggerEl.nativeElement.click();
            fixture.detectChanges();

            const items = Array.from(overlay.querySelectorAll(`${PANEL_SELECTOR} ${ITEM_SELECTOR}`));
            const levelOneTrigger = overlay.querySelector('#level-one-trigger')!;

            dispatchMouseEvent(levelOneTrigger, 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            expect(overlay.querySelectorAll(PANEL_SELECTOR).length).toBe(2);

            dispatchMouseEvent(items[items.indexOf(levelOneTrigger) + 1], 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(document.activeElement).not.toBe(levelOneTrigger);
        });
    });

    describe('with KbqTitle directive', () => {
        let fixture: ComponentFixture<DropdownWithTooltip>;

        beforeEach(() => {
            fixture = createComponent(
                DropdownWithTooltip,
                [KBQ_TOOLTIP_SCROLL_STRATEGY_FACTORY_PROVIDER],
                [KbqTitleDirective]
            );
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
        });

        it('should NOT display tooltip if text is NOT overflown', async () => {
            vi.useFakeTimers();

            const dropdownItems: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('[kbq-title]');

            dispatchMouseEvent(dropdownItems[1], 'mouseenter');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const tooltipInstance = overlayContainerElement.querySelector('.kbq-tooltip');

            expect(tooltipInstance).toBeNull();
        });

        it('should NOT display tooltip if text is complex and is NOT overflown', async () => {
            vi.useFakeTimers();

            const dropdownItems: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('[kbq-title]');

            dispatchMouseEvent(dropdownItems[3], 'mouseenter');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const tooltipInstance = overlayContainerElement.querySelector('.kbq-tooltip');

            expect(tooltipInstance).toBeNull();
        });
    });

    describe('with a tooltip on the trigger element', () => {
        let fixture: ComponentFixture<DropdownWithTooltipOnTrigger>;
        let trigger: HTMLElement;

        /** `KbqTooltipTrigger` default enter delay (400 ms) plus a buffer for the deferred show. */
        const tooltipEnterDelay = 410;

        /** Opens the tooltip by hover and settles its enter delay and the deferred reposition. */
        const showTooltip = async () => {
            dispatchMouseEvent(trigger, 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(tooltipEnterDelay);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();
        };

        beforeEach(() => {
            fixture = createComponent(DropdownWithTooltipOnTrigger, [KBQ_TOOLTIP_SCROLL_STRATEGY_FACTORY_PROVIDER]);
            fixture.detectChanges();

            trigger = fixture.componentInstance.triggerEl().nativeElement;
        });

        it('should hide the tooltip when the dropdown opens', async () => {
            vi.useFakeTimers();

            await showTooltip();

            expect(overlayContainerElement.textContent).toContain('TOOLTIP');

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(overlayContainerElement.textContent).not.toContain('TOOLTIP');
        });

        it('should not show the tooltip when the closing dropdown restores focus to the trigger', async () => {
            vi.useFakeTimers();

            await showTooltip();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            // Closing by `keydown` is what makes `KbqDropdownTrigger.destroy` restore focus to the trigger.
            dispatchKeyboardEvent(overlayContainerElement.querySelector(PANEL_SELECTOR)!, 'keydown', ESCAPE);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeFalsy();
            expect(overlayContainerElement.textContent).not.toContain('TOOLTIP');
        });

        it('should show the tooltip again after the pointer leaves and returns to the trigger', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            dispatchKeyboardEvent(overlayContainerElement.querySelector(PANEL_SELECTOR)!, 'keydown', ESCAPE);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            dispatchMouseEvent(trigger, 'mouseleave');
            fixture.detectChanges();

            await showTooltip();

            expect(overlayContainerElement.textContent).toContain('TOOLTIP');
        });

        it('should not show the tooltip on re-hover while the dropdown is still open', async () => {
            vi.useFakeTimers();

            await showTooltip();

            expect(overlayContainerElement.textContent).toContain('TOOLTIP');

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();
            expect(overlayContainerElement.textContent).not.toContain('TOOLTIP');

            dispatchMouseEvent(trigger, 'mouseleave', 100, 100);
            fixture.detectChanges();

            await showTooltip();

            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();
            expect(overlayContainerElement.textContent).not.toContain('TOOLTIP');
        });

        it('should show the tooltip on hover while the dropdown is open when kbqTooltipHideOnSiblingPopup is false', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.hideOnSiblingPopup = false;
            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();

            await showTooltip();

            expect(overlayContainerElement.textContent).toContain('TOOLTIP');
        });
    });

    describe('origin', () => {
        const getPane = () => overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;
        const caret = { x: 40, y: 80, width: 0, height: 16 };

        const createOriginFixture = () => {
            const fixture = createComponent(DropdownOrigin);

            fixture.detectChanges();

            // JSDOM does not lay out, so the anchor the trigger sits on has to report a width of its own.
            vi.spyOn(fixture.componentInstance.triggerEl().nativeElement, 'getBoundingClientRect').mockReturnValue({
                width: 300
            } as DOMRect);

            return fixture;
        };

        it('should connect the panel to the origin it was opened with', () => {
            const fixture = createOriginFixture();
            const flexibleConnectedTo = vi.spyOn(TestBed.inject(OverlayPositionBuilder), 'flexibleConnectedTo');

            fixture.componentInstance.origin = caret;
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(flexibleConnectedTo).toHaveBeenCalledWith(caret);
        });

        it('should move an open panel to the current origin', () => {
            const setOrigin = vi.spyOn(FlexibleConnectedPositionStrategy.prototype, 'setOrigin');
            const fixture = createOriginFixture();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            fixture.componentInstance.origin = caret;
            fixture.detectChanges();
            fixture.componentInstance.trigger().updatePosition();

            expect(setOrigin).toHaveBeenLastCalledWith(caret);
        });

        it('should leave a closed panel alone', () => {
            const setOrigin = vi.spyOn(FlexibleConnectedPositionStrategy.prototype, 'setOrigin');
            const fixture = createOriginFixture();

            fixture.componentInstance.trigger().updatePosition();

            expect(setOrigin).not.toHaveBeenCalled();
        });

        it('should anchor the panel to the trigger element when there is no origin', () => {
            const setOrigin = vi.spyOn(FlexibleConnectedPositionStrategy.prototype, 'setOrigin');
            const fixture = createOriginFixture();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(setOrigin).toHaveBeenLastCalledWith(
                expect.objectContaining({ nativeElement: fixture.componentInstance.triggerEl().nativeElement })
            );
        });

        it('should not match the panel width to a trigger that stands in for a caret', () => {
            const fixture = createOriginFixture();

            fixture.componentInstance.origin = caret;
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            // The panel's own floor, not the 300px the anchor reports.
            expect(getPane().style.minWidth).toBe('200px');
        });

        it('should keep an explicit panel width for a caret origin', () => {
            const fixture = createOriginFixture();

            fixture.componentInstance.origin = caret;
            fixture.componentInstance.panelWidth = 280;
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(getPane().style.width).toBe('280px');
        });

        it('should move the focus into the panel by default', () => {
            const fixture = createOriginFixture();
            const focusFirstItem = vi.spyOn(fixture.componentInstance.dropdown(), 'focusFirstItem');

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(focusFirstItem).toHaveBeenCalled();
        });

        it('should leave the focus alone when autoFocus is off', () => {
            const fixture = createOriginFixture();
            const focusFirstItem = vi.spyOn(fixture.componentInstance.dropdown(), 'focusFirstItem');

            fixture.componentInstance.autoFocus = false;
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(overlayContainerElement.textContent).toContain('Item');
            expect(focusFirstItem).not.toHaveBeenCalled();
        });

        it('should navigate by active descendant without a search field', () => {
            const fixture = createOriginFixture();

            expect(fixture.componentInstance.dropdown().inSearchMode()).toBe(false);

            fixture.componentInstance.activeDescendantNavigation = true;
            fixture.detectChanges();

            expect(fixture.componentInstance.dropdown().inSearchMode()).toBe(true);
        });
    });

    describe('panel min-width', () => {
        /** JSDOM does not lay out, so the trigger's border-box width has to be mocked. */
        const mockTriggerWidth = (fixture: ComponentFixture<SimpleDropdown>, width: number) =>
            vi
                .spyOn(fixture.componentInstance.triggerEl().nativeElement, 'getBoundingClientRect')
                .mockReturnValue({ width } as DOMRect);

        const getPane = () => overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        it('should set minWidth on the overlay pane for a top-level panel', () => {
            const fixture = createComponent(SimpleDropdown);

            fixture.detectChanges();
            mockTriggerWidth(fixture, 300);

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

            expect(overlayPane.style.minWidth).toBe('300px');
        });

        it('should re-measure the trigger on every open', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SimpleDropdown);

            fixture.detectChanges();

            const spy = mockTriggerWidth(fixture, 300);
            const { trigger } = fixture.componentInstance;

            trigger().open();
            fixture.detectChanges();
            trigger().close();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            spy.mockReturnValue({ width: 500 } as DOMRect);

            trigger().open();
            fixture.detectChanges();

            const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

            expect(overlayPane.style.minWidth).toBe('500px');
        });

        it('should match the panel width to widthOrigin when it is set', () => {
            const fixture = createComponent(SimpleDropdown);

            fixture.detectChanges();
            mockTriggerWidth(fixture, 300);

            const widthOrigin = document.createElement('div');

            vi.spyOn(widthOrigin, 'getBoundingClientRect').mockReturnValue({ width: 500 } as DOMRect);
            fixture.componentInstance.trigger().widthOrigin = widthOrigin;

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

            expect(overlayPane.style.minWidth).toBe('500px');
        });

        it('should not set minWidth on the overlay pane for nested panels', () => {
            const fixture = createComponent(NestedDropdown);

            fixture.detectChanges();

            const instance = fixture.componentInstance;

            instance.rootTrigger().open();
            fixture.detectChanges();

            instance.levelOneTrigger().open();
            fixture.detectChanges();

            const overlayPanes = overlayContainerElement.querySelectorAll('.cdk-overlay-pane');
            const nestedPane = overlayPanes[overlayPanes.length - 1] as HTMLElement;

            expect(nestedPane.style.minWidth).toBe('');
        });

        it('should not set minWidth on the overlay pane for vertical triggers', () => {
            const fixture = createComponent(VerticalTriggerDropdown);

            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

            expect(overlayPane.style.minWidth).toBe('');
        });

        it('should drive the panel CSS min-width token from panelMinWidth', () => {
            const fixture = createComponent(PanelMinWidthDropdown);

            fixture.componentInstance.panelMinWidth = 0;
            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector('.kbq-dropdown__panel') as HTMLElement;

            // `0px` collapses the CSS floor `max(var(--…-width-min), 100%)` down to the trigger width.
            expect(panel.style.getPropertyValue('--kbq-dropdown-size-container-width-min')).toBe('0px');
        });

        it('should keep the default min-width token so unconfigured panels stay floored', () => {
            const fixture = createComponent(PanelMinWidthDropdown);

            fixture.detectChanges(); // panelMinWidth defaults to 200

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector('.kbq-dropdown__panel') as HTMLElement;

            expect(panel.style.getPropertyValue('--kbq-dropdown-size-container-width-min')).toBe('200px');
        });

        it(`should drop the CSS min-width floor for an explicit panelWidth`, () => {
            const fixture = createComponent(PanelMinWidthDropdown);

            // Narrower than the 200 default: the resolver hands the pane a 150px width, so re-applying
            // the minimum in CSS would render the panel 50px wider than the box CDK positioned.
            fixture.componentInstance.panelWidth = 150;
            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const pane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;
            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;

            // `0px`, not an unset token: the token's static default is the very 200px floor that would
            // push the panel past the edge of its own pane.
            expect(pane.style.width).toBe('150px');
            expect(panel.style.getPropertyValue('--kbq-dropdown-size-container-width-min')).toBe('0px');
        });

        it(`should collapse the CSS min-width floor for panelMinWidth="null"`, () => {
            const fixture = createComponent(PanelMinWidthDropdown);

            // `numberAttribute(null)` is NaN, which the resolver reads as "no additional minimum".
            fixture.componentInstance.panelMinWidth = null;
            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;

            expect(panel.style.getPropertyValue('--kbq-dropdown-size-container-width-min')).toBe('0px');
        });

        it(`should keep the CSS min-width floor for panelWidth='auto'`, () => {
            const fixture = createComponent(PanelMinWidthDropdown);

            fixture.componentInstance.panelWidth = 'auto';
            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;

            expect(panel.style.getPropertyValue('--kbq-dropdown-size-container-width-min')).toBe('200px');
        });

        // The width lock measures the pane after the panel renders, so the measurement is stubbed before that render.
        const openWithPaneWidth = (
            fixture: ComponentFixture<SearchDropdown | SimpleDropdown | ChildItemsDropdown>
        ): HTMLElement => {
            fixture.componentInstance.trigger().open();

            const pane = getPane();

            vi.spyOn(pane, 'getBoundingClientRect').mockReturnValue({ width: 412 } as DOMRect);
            fixture.detectChanges();

            return pane;
        };

        it('should pin a search panel to its opened width so the cleaner cannot reflow it', () => {
            const fixture = createComponent(SearchDropdown);

            fixture.detectChanges();
            const pane = openWithPaneWidth(fixture);

            expect(pane.style.width).toBe('412px');
        });

        it.each(['child', 'plain'] as const)('should pin the width for a lazy %s field inside a child', (search) => {
            const fixture = createComponent(ChildItemsDropdown);

            fixture.componentInstance.search = search;
            fixture.detectChanges();

            expect(openWithPaneWidth(fixture).style.width).toBe('412px');
        });

        it('should not pin a dropdown without a search field', () => {
            const fixture = createComponent(SimpleDropdown);

            fixture.detectChanges();
            const pane = openWithPaneWidth(fixture);

            expect(pane.style.width).toBe('');
        });

        it('should not override an explicit panelWidth on a search panel', () => {
            const fixture = createComponent(SearchDropdown);

            fixture.componentInstance.panelWidth = 344;
            fixture.detectChanges();
            const pane = openWithPaneWidth(fixture);

            expect(pane.style.width).toBe('344px');
        });

        it("should not override panelWidth='auto' on a search panel", () => {
            const fixture = createComponent(SearchDropdown);

            fixture.componentInstance.panelWidth = 'auto';
            fixture.detectChanges();
            const pane = openWithPaneWidth(fixture);

            // 'auto' resolves to the trigger floor (200 min against a 0-width jsdom trigger), never the 412 pane.
            expect(pane.style.width).toBe('200px');
        });
    });

    describe('items declared in a child component', () => {
        const open = async (search: ChildItemsDropdown['search'], mixed = false) => {
            const fixture = createComponent(ChildItemsDropdown);
            const host = fixture.componentInstance;

            host.search = search;
            host.mixed = mixed;
            fixture.detectChanges();
            host.trigger().open();
            await fixture.whenStable();

            return fixture;
        };

        const press = (fixture: ComponentFixture<ChildItemsDropdown>, key: number) => {
            dispatchKeyboardEvent(document.activeElement!, 'keydown', key);
            fixture.detectChanges();

            return overlayContainerElement.querySelector('.kbq-dropdown-item_active')?.textContent?.trim();
        };

        it.each(['panel', 'child'] as const)('should navigate child items with search in the %s', async (search) => {
            const fixture = await open(search);
            const panel = fixture.componentInstance.panel();
            const field = overlayContainerElement.querySelector('input');

            expect(panel.items().map((item) => item.getLabel())).toEqual(['B', 'C']);
            expect(panel.inSearchMode()).toBe(true);
            expect(panel.hasSearch()).toBe(true);
            expect(document.activeElement).toBe(field);
            expect(press(fixture, DOWN_ARROW)).toBe('B');
            expect(press(fixture, DOWN_ARROW)).toBe('C');
            expect(press(fixture, UP_ARROW)).toBe('B');
            expect(document.activeElement).toBe(field);
        });

        it('should interleave child and projected items in DOM order and wrap', async () => {
            const fixture = await open('child', true);
            const panel = fixture.componentInstance.panel();
            const buttons = Array.from(overlayContainerElement.querySelectorAll(ITEM_SELECTOR));

            expect(panel.items().map((item) => item.getHostElement())).toEqual(buttons);

            for (const label of ['A', 'B', 'C', 'D', 'A']) {
                expect(press(fixture, DOWN_ARROW)).toBe(label);
            }
        });

        it('should navigate a child item added while the panel is open', async () => {
            const fixture = await open('child');
            const host = fixture.componentInstance;

            expect(press(fixture, DOWN_ARROW)).toBe('B');
            host.labels.set(['B', 'New', 'C']);
            await fixture.whenStable();
            expect(
                host
                    .panel()
                    .items()
                    .map((item) => item.getLabel())
            ).toEqual(['B', 'New', 'C']);
            expect(press(fixture, DOWN_ARROW)).toBe('New');
        });

        it.each([false, true])('should honor autofocus %s once per opening of an eager search', async (autoFocus) => {
            const fixture = createComponent(EagerChildItemsDropdown);
            const host = fixture.componentInstance;

            host.search = 'child';
            host.autoFocus = autoFocus;
            fixture.detectChanges();
            const trigger = fixture.nativeElement.querySelector('button');
            const focus = vi.spyOn(KbqDropdownSearch.prototype, 'focus');

            trigger.focus();

            try {
                for (let count = 1; count <= 2; count++) {
                    host.trigger().open();
                    await fixture.whenStable();
                    expect(document.activeElement).toBe(
                        autoFocus ? overlayContainerElement.querySelector('input') : trigger
                    );
                    expect(focus).toHaveBeenCalledTimes(autoFocus ? count : 0);
                    host.trigger().close();
                    await fixture.whenStable();
                }
            } finally {
                focus.mockRestore();
            }
        });

        it('should keep eager items in projected order before, during and after opening', async () => {
            const fixture = createComponent(EagerChildItemsDropdown);
            const host = fixture.componentInstance;

            host.footer = true;
            fixture.detectChanges();
            const labels = () =>
                host
                    .trigger()
                    .dropdown()
                    .items()
                    .map((item) => item.getLabel());

            expect(labels()).toEqual(['B', 'C', 'D', 'Footer']);
            host.trigger().open();
            await fixture.whenStable();
            expect(labels()).toEqual(['B', 'C', 'D', 'Footer']);
            host.trigger().close();
            await fixture.whenStable();
            expect(labels()).toEqual(['B', 'C', 'D', 'Footer']);
        });

        it('should preserve the order of projected entries from nested menus in the public list', async () => {
            const fixture = createComponent(EagerChildItemsDropdown);
            const host = fixture.componentInstance;

            host.nested = true;
            fixture.detectChanges();
            host.trigger().open();
            await fixture.whenStable();

            const panel = host.trigger().dropdown();

            expect(panel.items().map((item) => item.getLabel())).toEqual(['A', 'Nested', 'B', 'C', 'D']);
            const first = overlayContainerElement.querySelector<HTMLElement>(ITEM_SELECTOR)!;

            dispatchKeyboardEvent(first, 'keydown', DOWN_ARROW);
            expect(document.activeElement?.textContent?.trim()).toBe('B');
        });

        it('should skip label mutations and keep observing the same roots across item moves', async () => {
            const fixture = await open('child', true);
            const host = fixture.componentInstance;
            const panel = host.panel();
            const items = panel.items();
            const item = items[1];
            const visitPanel = vi.spyOn(overlayContainerElement.querySelector(PANEL_SELECTOR)!, 'shadowRoot', 'get');
            const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
            const label = document.createElement('mark');

            label.textContent = 'match';
            item.getHostElement().appendChild(label);
            await fixture.whenStable();
            expect(visitPanel).not.toHaveBeenCalled();
            expect(panel.items()).toBe(items);

            host.labels.set(['C', 'B']);
            await fixture.whenStable();
            expect(panel.items()[2]).toBe(item);
            expect(disconnect).not.toHaveBeenCalled();
            disconnect.mockRestore();
        });

        it.each(['panel', 'child', 'plain'] as const)(
            'should track a detached and reinserted %s field',
            async (mode) => {
                const fixture = createComponent(DetachableFieldDropdown);
                const host = fixture.componentInstance;

                host.mode = mode;
                fixture.detectChanges();
                const view = host.container().createEmbeddedView(host.template(), {});

                host.trigger().open();
                await fixture.whenStable();
                const panel = host.panel();
                const input = overlayContainerElement.querySelector('input')!;

                expect(panel.hasSearch()).toBe(true);
                expect(panel.inSearchMode()).toBe(mode !== 'plain');
                host.container().detach();
                fixture.detectChanges();
                await fixture.whenStable();
                expect(panel.hasSearch()).toBe(false);
                expect(panel.inSearchMode()).toBe(false);
                expect(panel.restoreFocus()).toBe(false);
                dispatchKeyboardEvent(document.activeElement!, 'keydown', DOWN_ARROW);
                expect(document.activeElement?.textContent?.trim()).toBe('D');

                host.container().insert(view);
                fixture.detectChanges();
                await fixture.whenStable();
                expect(panel.hasSearch()).toBe(true);
                expect(panel.inSearchMode()).toBe(mode !== 'plain');
                expect(document.activeElement === input).toBe(mode !== 'plain');
            }
        );

        it('should follow moved views and unregister destroyed items and search on close', async () => {
            const fixture = await open('child', true);
            const host = fixture.componentInstance;
            const panel = host.panel();
            const original = panel.items().find((item) => item.getLabel() === 'B');

            expect(press(fixture, DOWN_ARROW)).toBe('A');
            expect(press(fixture, DOWN_ARROW)).toBe('B');
            host.labels.set(['C', 'B']);
            await fixture.whenStable();
            expect(panel.items()[2]).toBe(original);
            expect(press(fixture, DOWN_ARROW)).toBe('D');
            host.labels.set(['B']);
            await fixture.whenStable();
            expect(panel.items().map((item) => item.getLabel())).toEqual(['A', 'B', 'D']);

            host.trigger().close();
            await fixture.whenStable();
            expect(panel.items()).toEqual([]);
            expect(panel.inSearchMode()).toBe(false);
        });

        it('should skip a detached view and restore its item on reinsertion', async () => {
            const fixture = createComponent(DetachableItemsDropdown);
            const host = fixture.componentInstance;

            fixture.detectChanges();
            const view = host.container().createEmbeddedView(host.template(), {});

            host.trigger().open();
            await fixture.whenStable();

            const panel = host.panel();
            const labels = () => panel.items().map((item) => item.getLabel());
            const field = overlayContainerElement.querySelector('input')!;
            const cached = panel.items()[1];

            expect(labels()).toEqual(['A', 'B', 'D']);
            dispatchKeyboardEvent(field, 'keydown', DOWN_ARROW);
            dispatchKeyboardEvent(field, 'keydown', DOWN_ARROW);
            fixture.detectChanges();
            expect(cached.getHostElement().classList).toContain('kbq-dropdown-item_active');

            host.container().detach();
            const documentKeydown = vi.fn();

            document.addEventListener('keydown', documentKeydown);

            try {
                dispatchKeyboardEvent(field, 'keydown', ENTER);
                expect(documentKeydown).not.toHaveBeenCalled();
                expect(host.chosen).toBe('');
            } finally {
                document.removeEventListener('keydown', documentKeydown);
            }

            fixture.detectChanges();
            await fixture.whenStable();
            expect(labels()).toEqual(['A', 'D']);
            panel.resetActiveItem();
            dispatchKeyboardEvent(field, 'keydown', DOWN_ARROW);
            dispatchKeyboardEvent(field, 'keydown', DOWN_ARROW);
            fixture.detectChanges();
            expect(overlayContainerElement.querySelector('.kbq-dropdown-item_active')?.textContent?.trim()).toBe('D');

            host.container().insert(view);
            fixture.detectChanges();
            await fixture.whenStable();
            expect(labels()).toEqual(['A', 'B', 'D']);
            expect(panel.items()[1]).toBe(cached);
            dispatchKeyboardEvent(field, 'keydown', UP_ARROW);
            dispatchKeyboardEvent(field, 'keydown', ENTER);
            expect(host.chosen).toBe('B');
            host.container().detach();
            await fixture.whenStable();
            host.trigger().close();
            await fixture.whenStable();
            expect(labels()).toEqual(['A', 'D']);
            view.destroy();
        });

        it(
            'should follow items across shadow roots and reorder tracked views inside them',
            async () => {
                const fixture = createComponent(ShadowItemsDropdown);
                const host = fixture.componentInstance;

                fixture.detectChanges();
                host.trigger().open();
                await fixture.whenStable();

                const panel = host.panel();
                const labels = () => panel.items().map((item) => item.getLabel());
                const field = overlayContainerElement.querySelector('input')!;
                const shadow = overlayContainerElement.querySelector('shadow-dropdown-items')!.shadowRoot!;
                const announcer = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');
                const active = () => shadow.querySelector('.kbq-dropdown-item_active')?.textContent?.trim();

                expect(labels()).toEqual(['A', 'B', 'C', 'Slotted', 'D']);
                dispatchKeyboardEvent(field, 'keydown', DOWN_ARROW);
                dispatchKeyboardEvent(field, 'keydown', DOWN_ARROW);
                fixture.detectChanges();
                expect(active()).toBe('B');
                expect(field.hasAttribute('aria-activedescendant')).toBe(false);
                expect(announcer).toHaveBeenCalledExactlyOnceWith('B');
                await expect(overlayContainerElement).toHaveNoViolations();
                host.labels.set(['C', 'B']);
                await fixture.whenStable();
                expect(labels()).toEqual(['A', 'C', 'B', 'Slotted', 'D']);
                dispatchKeyboardEvent(field, 'keydown', UP_ARROW);
                fixture.detectChanges();
                expect(active()).toBe('C');
                expect(announcer).toHaveBeenLastCalledWith('C');
                dispatchKeyboardEvent(field, 'keydown', UP_ARROW);
                fixture.detectChanges();
                expect(document.getElementById(field.getAttribute('aria-activedescendant')!)?.textContent?.trim()).toBe(
                    'A'
                );
                expect(document.activeElement).toBe(field);
            },
            axeTimeout
        );

        it('should focus the first child item as soon as an eager panel opens', async () => {
            const fixture = createComponent(EagerChildItemsDropdown);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();

            const buttons = overlayContainerElement.querySelectorAll<HTMLElement>(ITEM_SELECTOR);

            expect(document.activeElement).toBe(buttons[0]);
            dispatchKeyboardEvent(buttons[0], 'keydown', DOWN_ARROW);
            expect(document.activeElement).toBe(buttons[1]);
            await fixture.whenStable();
        });

        it('should recognize an unmarked child form field and focus child items with the arrows', async () => {
            const fixture = await open('plain');
            const panel = fixture.componentInstance.panel();

            expect(panel.hasSearch()).toBe(true);
            expect(panel.inSearchMode()).toBe(false);
            expect(overlayContainerElement.querySelector('.kbq-form-field_in-overlay')).toBeTruthy();
            expect(document.activeElement?.textContent?.trim()).toBe('B');
            press(fixture, DOWN_ARROW);
            expect(document.activeElement?.textContent?.trim()).toBe('C');
        });
    });

    describe('with kbqDropdownSearch', () => {
        let fixture: ComponentFixture<SearchNavigationDropdown>;

        const getPanel = () => overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;
        const getInput = () => overlayContainerElement.querySelector('input') as HTMLInputElement;
        const getItems = () => Array.from(overlayContainerElement.querySelectorAll<HTMLElement>(ITEM_SELECTOR));
        const getActiveItem = () =>
            overlayContainerElement.querySelector<HTMLElement>('.kbq-dropdown-item_active')?.textContent?.trim();

        /** Opens the panel and settles the deferred initial focus. */
        const open = async () => {
            fixture = createComponent(SearchNavigationDropdown);
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        // `tools/vitest/setup-angular.ts` installs the jsdom polyfill; this only records the calls.
        let scrollIntoView: MockInstance;

        beforeEach(() => {
            scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
        });

        it('should focus the search field instead of the first item when opened', async () => {
            vi.useFakeTimers();

            await open();

            expect(document.activeElement).toBe(getInput());
            expect(getActiveItem()).toBeUndefined();
        });

        it('should move the active item with the arrow keys while the search field keeps focus', async () => {
            vi.useFakeTimers();

            await open();

            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(getActiveItem()).toBe('One');
            expect(document.activeElement).toBe(getInput());

            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(getActiveItem()).toBe('Two');
            expect(document.activeElement).toBe(getInput());

            dispatchKeyboardEvent(getInput(), 'keydown', UP_ARROW);
            fixture.detectChanges();

            expect(getActiveItem()).toBe('One');
            expect(document.activeElement).toBe(getInput());
        });

        it('should not steal focus from the search field when an item is hovered', async () => {
            vi.useFakeTimers();

            await open();

            dispatchMouseEvent(getItems()[1], 'mouseenter');
            fixture.detectChanges();

            expect(getActiveItem()).toBe('Two');
            expect(document.activeElement).toBe(getInput());
        });

        it('should activate the item with ENTER and close the dropdown', async () => {
            vi.useFakeTimers();

            await open();

            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            dispatchKeyboardEvent(getInput(), 'keydown', ENTER);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selected).toBe('One');
            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeFalsy();
        });

        it('should move the highlight to the first result when filtering drops the active item', async () => {
            vi.useFakeTimers();

            await open();

            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(getActiveItem()).toBe('One');

            fixture.componentInstance.filter('t');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getItems().map((item) => item.textContent!.trim())).toEqual(['Two', 'Three']);
            expect(getActiveItem()).toBe('Two');
        });

        it('should keep the highlight when filtering leaves the active item in place', async () => {
            vi.useFakeTimers();

            await open();

            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(getActiveItem()).toBe('Two');

            fixture.componentInstance.filter('t');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getActiveItem()).toBe('Two');
        });

        it('should reveal the item the arrows move onto, and only then', async () => {
            vi.useFakeTimers();

            await open();

            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });

            scrollIntoView.mockClear();

            // A typed character reaches the panel too, but moves nothing: revealing here would undo the
            // reader's own scrolling on every keystroke.
            dispatchKeyboardEvent(getInput(), 'keydown', A);
            fixture.detectChanges();

            expect(scrollIntoView).not.toHaveBeenCalled();
        });

        it('should keep the horizontal arrows in the field while the caret can still move', async () => {
            vi.useFakeTimers();

            await open();

            const panelSpy = vi.fn();
            const input = getInput();

            getPanel().addEventListener('keydown', panelSpy);

            input.value = 'query';
            input.setSelectionRange(2, 2);
            dispatchKeyboardEvent(input, 'keydown', LEFT_ARROW);
            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            fixture.detectChanges();

            expect(panelSpy).not.toHaveBeenCalled();

            // At the edges the key is the panel's: a nested panel closes on the arrow pointing back at
            // its trigger.
            input.setSelectionRange(0, 0);
            dispatchKeyboardEvent(input, 'keydown', LEFT_ARROW);
            fixture.detectChanges();

            expect(panelSpy).toHaveBeenCalledTimes(1);
        });

        it('should clear the query on the first ESCAPE and close on the second', async () => {
            vi.useFakeTimers();

            await open();

            fixture.componentInstance.filter('t');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            dispatchKeyboardEvent(getInput(), 'keydown', ESCAPE);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.control.value).toBeNull();
            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();

            dispatchKeyboardEvent(getInput(), 'keydown', ESCAPE);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeFalsy();
        });

        it('should not close the dropdown when the search field is clicked', async () => {
            vi.useFakeTimers();

            await open();

            dispatchMouseEvent(getInput(), 'click');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();
        });

        it('should render the search field borderless and in overlay mode', async () => {
            vi.useFakeTimers();

            await open();

            const formField = overlayContainerElement.querySelector('.kbq-form-field')!;

            expect(formField.classList).toContain('kbq-form-field_no-borders');
            expect(formField.classList).toContain('kbq-form-field_in-overlay');
        });

        it('should keep the caret in a search field rendered by kbqDropdownContent', async () => {
            vi.useFakeTimers();

            const lazy = createComponent(LazySearchDropdown);

            lazy.detectChanges();
            lazy.componentInstance.trigger().open();
            lazy.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            lazy.detectChanges();

            const input = getInput();

            dispatchKeyboardEvent(input, 'keydown', DOWN_ARROW);
            lazy.detectChanges();

            expect(document.activeElement).toBe(input);
            expect(getActiveItem()).toBe('One');
        });

        it('should keep the caret in a search field revealed after content init', async () => {
            vi.useFakeTimers();

            const conditional = createComponent(ConditionalSearchDropdown);

            conditional.detectChanges();
            conditional.componentInstance.showSearch = true;
            conditional.detectChanges();
            conditional.componentInstance.trigger().open();
            conditional.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            conditional.detectChanges();

            const input = getInput();

            dispatchKeyboardEvent(input, 'keydown', DOWN_ARROW);
            conditional.detectChanges();

            expect(document.activeElement).toBe(input);
            expect(getActiveItem()).toBe('One');
        });

        it('should not make a disabled item active on hover', async () => {
            vi.useFakeTimers();

            const withDisabled = createComponent(SearchWithDisabledItemDropdown);

            withDisabled.detectChanges();
            withDisabled.componentInstance.trigger().open();
            withDisabled.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const items = getItems();

            dispatchMouseEvent(items[0], 'mouseenter');
            withDisabled.detectChanges();
            dispatchMouseEvent(items[1], 'mouseenter');
            withDisabled.detectChanges();

            expect(items[1].classList).not.toContain('kbq-dropdown-item_active');
            expect(getActiveItem()).toBe('Enabled');

            dispatchKeyboardEvent(getInput(), 'keydown', ENTER);
            withDisabled.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(withDisabled.componentInstance.clicked).toBe(false);
            // The enabled item was the one activated, and its click closes the panel.
            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeFalsy();
        });

        it('should hand the caret over when the search field is revealed while the panel is open', async () => {
            vi.useFakeTimers();

            const conditional = createComponent(ConditionalSearchDropdown);

            conditional.detectChanges();
            conditional.componentInstance.trigger().open();
            conditional.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const firstItem = getItems()[0];

            expect(document.activeElement).toBe(firstItem);

            conditional.componentInstance.showSearch = true;
            conditional.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            conditional.detectChanges();

            expect(document.activeElement).toBe(getInput());
            // The item the outgoing manager focused must not stay highlighted alongside the new one.
            expect(firstItem.classList).not.toContain('cdk-keyboard-focused');

            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            conditional.detectChanges();

            expect(getActiveItem()).toBe('One');
            expect(document.activeElement).toBe(getInput());
        });

        it('should keep the activating ENTER from reaching overlays opened earlier', async () => {
            vi.useFakeTimers();

            await open();

            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            const containerSpy = vi.fn();

            overlayContainerElement.addEventListener('keydown', containerSpy);

            dispatchKeyboardEvent(getInput(), 'keydown', ENTER);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(containerSpy).not.toHaveBeenCalled();
        });

        it('should throw when the search input is not bound to a form control', () => {
            const fixture = createComponent(SearchWithoutControlDropdown);

            expect(() => fixture.detectChanges()).toThrow(/must be bound to a form control/);
        });

        it('should throw when the search field does not host a plain kbqInput', () => {
            const fixture = createComponent(SearchWithNumberInputDropdown);

            expect(() => fixture.detectChanges()).toThrow(/containing an input\[kbqInput\]/);
        });

        it('should ignore a search field that belongs to a nested panel', async () => {
            vi.useFakeTimers();

            const nested = createComponent(NestedSearchDropdown);

            nested.detectChanges();
            nested.componentInstance.trigger().open();
            nested.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            nested.detectChanges();

            // Rendering a nested search must leave the root's keyboard and hover behavior intact.
            dispatchMouseEvent(getItems()[0], 'mouseenter');
            nested.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            nested.detectChanges();

            expect(overlayContainerElement.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
            expect(nested.componentInstance.dropdown().inSearchMode()).toBe(false);

            // Without the ownership filter the root would flip into search mode: its items would stop
            // taking focus on hover and its own keyboard would be left dead.
            const rootItem = getItems()[1];

            dispatchMouseEvent(rootItem, 'mouseenter');
            nested.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(document.activeElement).toBe(rootItem);
        });

        it('should drop a highlighted item that filtering destroyed', async () => {
            vi.useFakeTimers();

            await open();

            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(getActiveItem()).toBe('One');

            // A query with no matches, then a cleared query: every item is a new instance.
            fixture.componentInstance.filter('zzz');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.componentInstance.filter('');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getActiveItem()).toBeUndefined();

            // ENTER must not replay a click on the destroyed instance, and the arrows must start over.
            dispatchKeyboardEvent(getInput(), 'keydown', ENTER);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selected).toBeNull();
            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();

            dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(getActiveItem()).toBe('One');
        });

        it('should hand the caret back to the field when a nested panel closes', async () => {
            vi.useFakeTimers();

            const withNested = createComponent(SearchWithNestedDropdown);

            withNested.detectChanges();
            withNested.componentInstance.trigger().open();
            withNested.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            withNested.detectChanges();

            const input = getInput();

            dispatchKeyboardEvent(input, 'keydown', DOWN_ARROW);
            withNested.detectChanges();

            dispatchKeyboardEvent(input, 'keydown', ENTER);
            withNested.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            withNested.detectChanges();

            const panels = overlayContainerElement.querySelectorAll(PANEL_SELECTOR);

            expect(panels.length).toBe(2);

            dispatchKeyboardEvent(panels[1], 'keydown', ESCAPE);
            withNested.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            withNested.detectChanges();

            expect(document.activeElement).toBe(input);
        });

        it('should inherit the app-wide form field defaults it does not override', async () => {
            vi.useFakeTimers();

            const inherited = createComponent(SearchNavigationDropdown, [
                kbqFormFieldDefaultOptionsProvider({ labelClass: 'app-label' })
            ]);

            inherited.detectChanges();
            inherited.componentInstance.trigger().open();
            inherited.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const formField = inherited.debugElement.query(By.directive(KbqDropdownSearch));

            expect(formField.injector.get(KbqFormField).labelClass()).toBe('app-label');
            expect(formField.injector.get(KbqFormField).noBorders()).toBe(true);
        });

        it('should put a projected form field in overlay mode without the directive', async () => {
            vi.useFakeTimers();

            const plain = createComponent(SearchDropdown);

            plain.detectChanges();
            plain.componentInstance.trigger().open();
            plain.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const formField = overlayContainerElement.querySelector('.kbq-form-field')!;

            expect(formField.classList).toContain('kbq-form-field_in-overlay');
        });

        // The panel owns the two-stage ESCAPE, so it cannot depend on a cleaner being projected.
        it('should clear the query on ESCAPE without a projected cleaner', async () => {
            vi.useFakeTimers();

            const noCleaner = createComponent(SearchWithoutCleanerDropdown);

            noCleaner.detectChanges();
            noCleaner.componentInstance.trigger().open();
            noCleaner.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            dispatchKeyboardEvent(getInput(), 'keydown', ESCAPE);
            noCleaner.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(noCleaner.componentInstance.control.value).toBeNull();
            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeTruthy();
        });

        it('should report the query as a string', async () => {
            vi.useFakeTimers();

            await open();

            const search = fixture.debugElement.query(By.directive(KbqDropdownSearch)).injector.get(KbqDropdownSearch);

            expect(search.value()).toBe('');

            fixture.componentInstance.filter('t');
            fixture.detectChanges();

            expect(search.value()).toBe('t');

            search.reset();
            fixture.detectChanges();

            expect(search.value()).toBe('');
        });

        describe('described to assistive technology', () => {
            const arrowDown = () => {
                dispatchKeyboardEvent(getInput(), 'keydown', DOWN_ARROW);
                fixture.detectChanges();
            };

            it('should keep the search field a text field that controls the panel', async () => {
                vi.useFakeTimers();

                await open();

                const input = getInput();

                expect(input.hasAttribute('role')).toBe(false);
                expect(input.hasAttribute('aria-expanded')).toBe(false);
                expect(input.getAttribute('aria-autocomplete')).toBe('list');
                expect(input.getAttribute('aria-controls')).toBe(getPanel().id);
                expect(getPanel().id).toBeTruthy();
            });

            it('should point aria-activedescendant at the item the arrow keys highlight', async () => {
                vi.useFakeTimers();

                await open();

                expect(getInput().hasAttribute('aria-activedescendant')).toBe(false);

                arrowDown();
                arrowDown();

                const highlighted = overlayContainerElement.querySelector<HTMLElement>('.kbq-dropdown-item_active')!;

                expect(highlighted.textContent!.trim()).toBe('Two');
                expect(highlighted.id).toBeTruthy();
                expect(getInput().getAttribute('aria-activedescendant')).toBe(highlighted.id);
            });

            it('should keep an id the highlighted item already has', async () => {
                vi.useFakeTimers();

                await open();

                getItems()[0].id = 'own-item-id';
                arrowDown();

                expect(getInput().getAttribute('aria-activedescendant')).toBe('own-item-id');
            });

            it('should drop aria-activedescendant once the search leaves nothing to highlight', async () => {
                vi.useFakeTimers();

                await open();
                arrowDown();

                expect(getInput().hasAttribute('aria-activedescendant')).toBe(true);

                fixture.componentInstance.filter('No such item');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getItems()).toHaveLength(0);
                expect(getInput().hasAttribute('aria-activedescendant')).toBe(false);
            });

            it('should leave the name of the search field to its placeholder', async () => {
                vi.useFakeTimers();

                await open();

                expect(getInput().hasAttribute('aria-label')).toBe(false);
            });

            it('should name a search field that has no name of its own', async () => {
                vi.useFakeTimers();

                const unnamed = createComponent(UnnamedSearchDropdown);

                unnamed.detectChanges();
                unnamed.componentInstance.trigger().open();
                unnamed.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                unnamed.detectChanges();

                expect(getInput().getAttribute('aria-label')).toBe(ruRULocaleData.a11y.search);
            });
        });
    });

    describe('keyboard activation', () => {
        const getItems = (): HTMLElement[] => Array.from(overlayContainerElement.querySelectorAll(ITEM_SELECTOR));

        const openActionDropdown = (): ComponentFixture<ActionDropdown> => {
            const fixture = createComponent(ActionDropdown);

            fixture.detectChanges();
            fixture.componentInstance.triggerEl().nativeElement.click();
            fixture.detectChanges();

            return fixture;
        };

        it('should activate a non-interactive item host on ENTER', () => {
            const fixture = openActionDropdown();

            dispatchKeyboardEvent(getItems()[0], 'keydown', ENTER);
            fixture.detectChanges();

            expect(fixture.componentInstance.primaryClick).toHaveBeenCalledTimes(1);
            expect(fixture.componentInstance.closeCallback).toHaveBeenCalledWith('click');
        });

        it('should activate a non-interactive item host on SPACE', () => {
            const fixture = openActionDropdown();
            const event = createKeyboardEvent('keydown', SPACE);

            dispatchEvent(getItems()[0], event);
            fixture.detectChanges();

            expect(fixture.componentInstance.primaryClick).toHaveBeenCalledTimes(1);
            // The page must not scroll under the open panel.
            expect(event.defaultPrevented).toBe(true);
        });

        it('should not activate the item when ENTER is pressed on its projected action', () => {
            const fixture = openActionDropdown();
            const actionEl = getItems()[0].querySelector('[kbqDropdownItemAction]') as HTMLElement;

            dispatchKeyboardEvent(actionEl, 'keydown', ENTER);
            fixture.detectChanges();

            expect(fixture.componentInstance.primaryClick).not.toHaveBeenCalled();
        });

        it('should not activate a disabled item host on ENTER', () => {
            const fixture = openActionDropdown();

            dispatchKeyboardEvent(getItems()[1], 'keydown', ENTER);
            fixture.detectChanges();

            expect(fixture.componentInstance.primaryClick).not.toHaveBeenCalled();
            expect(fixture.componentInstance.closeCallback).not.toHaveBeenCalled();
        });

        it('should open the submenu instead of activating the row for a nested trigger item', async () => {
            vi.useFakeTimers();

            const fixture = openActionDropdown();

            dispatchKeyboardEvent(getItems()[3], 'keydown', ENTER);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(overlayContainerElement.querySelectorAll(PANEL_SELECTOR).length).toBe(2);
            expect(fixture.componentInstance.primaryClick).not.toHaveBeenCalled();
        });

        it('should not synthesise a second click on a natively actionable item host', () => {
            const fixture = createComponent(SimpleDropdown);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const item = overlayContainerElement.querySelector(ITEM_SELECTOR) as HTMLElement;
            const clickSpy = vi.spyOn(item, 'click');

            dispatchKeyboardEvent(item, 'keydown', ENTER);
            fixture.detectChanges();

            expect(clickSpy).not.toHaveBeenCalled();
        });

        it('should leave activation to a host that declares its own role', () => {
            const fixture = createComponent(RoleOwningItemDropdown);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const item = overlayContainerElement.querySelector(ITEM_SELECTOR) as HTMLElement;

            dispatchKeyboardEvent(item, 'keydown', ENTER);
            fixture.detectChanges();

            expect(fixture.componentInstance.primaryClick).not.toHaveBeenCalled();
        });

        it('should still activate a host whose role adds no behaviour of its own', () => {
            const fixture = createComponent(RoleButtonItemDropdown);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const item = overlayContainerElement.querySelector(ITEM_SELECTOR) as HTMLElement;

            dispatchKeyboardEvent(item, 'keydown', ENTER);
            fixture.detectChanges();

            expect(fixture.componentInstance.primaryClick).toHaveBeenCalledTimes(1);
        });

        it('should move the highlight to the last and first item on END and HOME', () => {
            const fixture = createComponent(SimpleDropdown);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;
            const items = Array.from(overlayContainerElement.querySelectorAll<HTMLElement>(ENABLED_ITEM_SELECTOR));

            dispatchKeyboardEvent(panel, 'keydown', END);
            fixture.detectChanges();

            expect(document.activeElement).toBe(items[items.length - 1]);

            dispatchKeyboardEvent(panel, 'keydown', HOME);
            fixture.detectChanges();

            expect(document.activeElement).toBe(items[0]);
        });

        it('should reveal the item END moved to in a panel that was opened by mouse', () => {
            const fixture = createComponent(SimpleDropdown);

            fixture.detectChanges();

            const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

            // A mouse-opened panel records a `mouse` focus origin, which `KbqDropdownItem.focus()`
            // reads as "the pointer is already on the item" and skips the reveal for.
            dispatchMouseEvent(triggerEl, 'mousedown');
            triggerEl.click();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector(PANEL_SELECTOR) as HTMLElement;
            const items = Array.from(overlayContainerElement.querySelectorAll<HTMLElement>(ENABLED_ITEM_SELECTOR));
            const lastItem = items[items.length - 1];
            const scrollSpy = vi.spyOn(lastItem, 'scrollIntoView');

            dispatchKeyboardEvent(panel, 'keydown', END);
            fixture.detectChanges();

            expect(document.activeElement).toBe(lastItem);
            expect(scrollSpy).toHaveBeenCalled();
        });
    });

    describe('focus restoration', () => {
        it('should not pull focus back to the trigger when it has already moved outside the overlay', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(FocusRestoreDropdown);

            fixture.detectChanges();

            const triggerEl = fixture.componentInstance.triggerEl().nativeElement;
            const outside = fixture.componentInstance.outside().nativeElement;

            dispatchMouseEvent(triggerEl, 'mousedown');
            triggerEl.click();
            fixture.detectChanges();

            outside.focus();

            expect(document.activeElement).toBe(outside);

            fixture.componentInstance.trigger().close();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeNull();
            expect(document.activeElement).toBe(outside);
        });

        it('should restore focus to the trigger while focus is still inside the overlay', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(FocusRestoreDropdown);

            fixture.detectChanges();

            const triggerEl = fixture.componentInstance.triggerEl().nativeElement;

            dispatchMouseEvent(triggerEl, 'mousedown');
            triggerEl.click();
            fixture.detectChanges();

            const item = overlayContainerElement.querySelector(ITEM_SELECTOR) as HTMLElement;

            item.focus();

            expect(document.activeElement).toBe(item);

            fixture.componentInstance.trigger().close();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(document.activeElement).toBe(triggerEl);
        });

        it('should record a program origin when the dropdown was opened programmatically', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(FocusRestoreDropdown);

            fixture.detectChanges();

            const triggerEl = fixture.componentInstance.triggerEl().nativeElement;
            const focusViaSpy = vi.spyOn(focusMonitor, 'focusVia');

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.componentInstance.trigger().close();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(focusViaSpy).toHaveBeenCalledWith(triggerEl, 'program', undefined);
        });
    });

    describe('shared panel subscriptions', () => {
        it('should not leave a subscriber behind when a trigger that has been opened is destroyed', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SharedPanelDropdown);

            fixture.detectChanges();

            const dropdown = fixture.componentInstance.dropdown();

            for (const trigger of fixture.componentInstance.triggerList()) {
                trigger.open();
                fixture.detectChanges();
                trigger.close();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(500);
            }

            fixture.componentInstance.triggers = [];
            fixture.detectChanges();

            // `output()` exposes no subscriber count, so the leak is asserted through its consequence: a
            // stale subscriber would run `destroy()` against the overlay of a trigger that is already gone.
            await expect(
                (async () => {
                    dropdown.closed.emit('click');
                    fixture.detectChanges();
                    await vi.advanceTimersByTimeAsync(500);
                })()
            ).resolves.not.toThrow();

            expect(overlayContainerElement.textContent).toBe('');
        });

        it('should ignore a closed emission from a panel it is no longer assigned to', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(DynamicPanelDropdown);

            fixture.detectChanges();

            const instance = fixture.componentInstance;
            const trigger = instance.trigger();

            trigger.open();
            fixture.detectChanges();
            trigger.close();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            instance.panel = instance.second();
            fixture.detectChanges();

            trigger.open();
            fixture.detectChanges();

            expect(overlayContainerElement.textContent).toContain('Two');

            instance.first().closed.emit();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);

            expect(overlayContainerElement.textContent).toContain('Two');
        });
    });

    describe('accessibility', () => {
        it('should only publish aria-expanded on a host whose role allows it', () => {
            const fixture = createComponent(TriggerHostShapes);

            fixture.detectChanges();

            const instance = fixture.componentInstance;

            expect(instance.buttonTrigger().nativeElement.getAttribute('aria-expanded')).toBe('false');
            expect(instance.roleTrigger().nativeElement.getAttribute('aria-expanded')).toBe('false');
            expect(instance.linkTrigger().nativeElement.getAttribute('aria-expanded')).toBe('false');
            // A bare `<span>` computes to `generic`, where `aria-expanded` is a critical
            // `aria-allowed-attr` failure.
            expect(instance.plainTrigger().nativeElement.hasAttribute('aria-expanded')).toBe(false);
        });

        it('should reflect the open state in aria-expanded where it is published', () => {
            const fixture = createComponent(TriggerHostShapes);

            fixture.detectChanges();
            fixture.componentInstance.buttonTrigger().nativeElement.click();
            fixture.detectChanges();

            expect(fixture.componentInstance.buttonTrigger().nativeElement.getAttribute('aria-expanded')).toBe('true');
        });

        it('should expose the disabled state of an item to assistive technology', () => {
            const fixture = createComponent(SimpleDropdown);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const items = Array.from(overlayContainerElement.querySelectorAll(ITEM_SELECTOR));

            expect(items[0].getAttribute('aria-disabled')).toBeNull();
            expect(items[1].getAttribute('aria-disabled')).toBe('true');
        });

        it(
            'should have no axe violations for the trigger shapes the library documents',
            async () => {
                const fixture = createComponent(TriggerHostShapes);

                fixture.detectChanges();

                await expect(fixture.nativeElement).toHaveNoViolations();
            },
            axeTimeout
        );

        it(
            'should have no axe violations while open',
            async () => {
                const fixture = createComponent(SimpleDropdown);

                fixture.detectChanges();
                fixture.componentInstance.trigger().open();
                fixture.detectChanges();

                await expect(overlayContainerElement).toHaveNoViolations();
            },
            axeTimeout
        );

        it(
            'should have no axe violations with a nested submenu open',
            async () => {
                const fixture = createComponent(NestedDropdown);

                fixture.detectChanges();
                fixture.componentInstance.rootTrigger().open();
                fixture.detectChanges();
                fixture.componentInstance.levelOneTrigger().open();
                fixture.detectChanges();

                await expect(overlayContainerElement).toHaveNoViolations();
            },
            axeTimeout
        );

        it(
            'should have no axe violations for items carrying a secondary action',
            async () => {
                const fixture = createComponent(ActionDropdown);

                fixture.detectChanges();
                fixture.componentInstance.triggerEl().nativeElement.click();
                fixture.detectChanges();

                await expect(overlayContainerElement).toHaveNoViolations();
            },
            axeTimeout
        );

        it(
            'should have no axe violations with a projected search field',
            async () => {
                const fixture = createComponent(AccessibleSearchDropdown);

                fixture.detectChanges();
                fixture.componentInstance.trigger().open();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                await expect(overlayContainerElement).toHaveNoViolations();
            },
            axeTimeout
        );

        it(
            'should have no axe violations while the search field points at a highlighted item',
            async () => {
                const fixture = createComponent(UnnamedSearchDropdown);

                fixture.detectChanges();
                fixture.componentInstance.trigger().open();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                const input = overlayContainerElement.querySelector('input')!;

                dispatchKeyboardEvent(input, 'keydown', DOWN_ARROW);
                fixture.detectChanges();

                expect(input.getAttribute('aria-activedescendant')).toBeTruthy();
                await expect(overlayContainerElement).toHaveNoViolations();
            },
            axeTimeout
        );
    });

    describe('overlay layer', () => {
        let fixture: ComponentFixture<DropdownInOverlayLayer>;
        let instance: DropdownInOverlayLayer;

        const getLayer = (): HTMLElement =>
            fixture.nativeElement.querySelector('[kbqOverlayLayer] > .kbq-overlay-layer');

        const getOverlayHost = (itemSelector: string): HTMLElement =>
            document.querySelector(itemSelector)!.closest('.cdk-overlay-pane')!.parentElement!;

        beforeEach(() => {
            fixture = createComponent(DropdownInOverlayLayer);
            fixture.detectChanges();
            instance = fixture.componentInstance;
        });

        it('should render the panel of a trigger inside the element into its overlay layer', () => {
            instance.insideTrigger().open();
            fixture.detectChanges();

            expect(getOverlayHost('#inside-item').parentElement).toBe(getLayer());
        });

        it('should render a nested panel into the layer of its parent panel, on top of it', () => {
            instance.insideTrigger().open();
            fixture.detectChanges();
            instance.nestedTrigger().open();
            fixture.detectChanges();

            const nestedHost = getOverlayHost('#nested-item');

            expect(nestedHost.parentElement).toBe(getLayer());
            expect(nestedHost.previousElementSibling).toBe(getOverlayHost('#inside-item'));
        });

        it('should keep the panel of a trigger outside the element in the application-wide container', () => {
            instance.outsideTrigger().open();
            fixture.detectChanges();

            expect(getOverlayHost('#outside-item').parentElement).toBe(overlayContainerElement);
        });
    });

    describe('called from an effect', () => {
        @Component({
            imports: [KbqDropdownModule],
            template: `
                <button [kbqDropdownTriggerFor]="otherPanel() ? other : dropdown">Open</button>
                <kbq-dropdown #dropdown="kbqDropdown">
                    <button kbq-dropdown-item [disabled]="itemDisabled()">Item</button>
                </kbq-dropdown>
                <kbq-dropdown #other="kbqDropdown">
                    <button kbq-dropdown-item>Other item</button>
                </kbq-dropdown>
            `
        })
        class DropdownDrivenByEffects {
            readonly trigger = viewChild.required(KbqDropdownTrigger);
            readonly dropdown = viewChild.required('dropdown', { read: KbqDropdown });
            readonly item = viewChild.required(KbqDropdownItem);

            readonly otherPanel = signal(false);
            readonly itemDisabled = signal(false);
            readonly wantOpen = signal(false);
            readonly toggles = signal(0);
            readonly wantClosed = signal(false);
            readonly reposition = signal(false);
            readonly focusFirst = signal(false);
            readonly focusItem = signal(false);
            readonly runs = { open: 0, toggle: 0, close: 0, reposition: 0, focusFirst: 0, focusItem: 0 };

            constructor() {
                effect(() => {
                    if (!this.wantOpen()) return;

                    this.runs.open++;
                    this.trigger().open();
                });

                effect(() => {
                    if (!this.toggles() || this.runs.toggle >= 10) return;

                    this.runs.toggle++;
                    this.trigger().toggle();
                });

                effect(() => {
                    if (!this.wantClosed()) return;

                    this.runs.close++;
                    this.trigger().close();
                });

                effect(() => {
                    if (!this.reposition()) return;

                    this.runs.reposition++;
                    this.trigger().updatePosition();
                });

                effect(() => {
                    if (!this.focusFirst()) return;

                    this.runs.focusFirst++;
                    this.dropdown().focusFirstItem('keyboard');
                });

                effect(() => {
                    if (!this.focusItem()) return;

                    this.runs.focusItem++;
                    this.item().focus('keyboard');
                });
            }
        }

        let fixture: ComponentFixture<DropdownDrivenByEffects>;
        let trigger: KbqDropdownTrigger;

        const settle = async (): Promise<void> => {
            fixture.detectChanges();
            await fixture.whenStable();
        };

        beforeEach(async () => {
            fixture = createComponent(DropdownDrivenByEffects);
            await settle();
            trigger = fixture.componentInstance.trigger();
        });

        it('should not make an effect that opens it run again when the user closes it', async () => {
            fixture.componentInstance.wantOpen.set(true);
            await settle();

            expect(trigger.opened).toBe(true);

            dispatchKeyboardEvent(overlayContainerElement.querySelector(PANEL_SELECTOR)!, 'keydown', ESCAPE);
            await settle();

            expect(trigger.opened).toBe(false);
            expect(fixture.componentInstance.runs.open).toBe(1);
        });

        it('should not loop when an effect toggles it', async () => {
            fixture.componentInstance.toggles.set(1);
            await settle();

            expect(trigger.opened).toBe(true);
            expect(fixture.componentInstance.runs.toggle).toBe(1);
        });

        it('should not make an effect that closes it run again when the trigger is bound to another panel', async () => {
            fixture.componentInstance.wantClosed.set(true);
            await settle();
            fixture.componentInstance.otherPanel.set(true);
            await settle();

            expect(fixture.componentInstance.runs.close).toBe(1);
        });

        it('should not make an effect that repositions it run again when it opens', async () => {
            fixture.componentInstance.reposition.set(true);
            await settle();
            trigger.open();
            await settle();

            expect(fixture.componentInstance.runs.reposition).toBe(1);
        });

        it('should not make an effect that focuses the first item run again when the item is disabled', async () => {
            trigger.open();
            await settle();
            fixture.componentInstance.focusFirst.set(true);
            await settle();
            fixture.componentInstance.itemDisabled.set(true);
            await settle();

            expect(fixture.componentInstance.runs.focusFirst).toBe(1);
        });

        it('should not make an effect that focuses an item run again when the item is disabled', async () => {
            trigger.open();
            await settle();
            fixture.componentInstance.focusItem.set(true);
            await settle();
            fixture.componentInstance.itemDisabled.set(true);
            await settle();

            expect(fixture.componentInstance.runs.focusItem).toBe(1);
        });
    });

    describe('with kbqSafeArea', () => {
        let fixture: ComponentFixture<SafeAreaDropdown>;
        let host: SafeAreaDropdown;

        const panels = (): HTMLElement[] => Array.from(overlayContainerElement.querySelectorAll(PANEL_SELECTOR));
        const items = (): HTMLElement[] => Array.from(overlayContainerElement.querySelectorAll(ITEM_SELECTOR));

        const setUp = (hasBackdrop = false) => {
            fixture = createComponent(SafeAreaDropdown);
            host = fixture.componentInstance;
            host.hasBackdrop.set(hasBackdrop);
            fixture.detectChanges();
        };

        const hoverOpen = () => {
            dispatchMouseEvent(host.triggerEl().nativeElement, 'mouseenter');
            fixture.detectChanges();
        };

        const hoverNestedTrigger = async () => {
            dispatchMouseEvent(overlayContainerElement.querySelector('#nested-trigger')!, 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();
        };

        afterEach(() => fixture.destroy());

        it('should open on hover without focusing an item', () => {
            setUp();

            const outside = host.outside().nativeElement;
            const focusFirstItem = vi.spyOn(host.dropdown(), 'focusFirstItem');

            outside.focus();

            hoverOpen();

            expect(panels().length).toBe(1);
            expect(focusFirstItem).not.toHaveBeenCalled();
            expect(items().some((item) => item.contains(document.activeElement))).toBe(false);
            expect(document.activeElement).toBe(outside);
        });

        it('should keep a hover-opened panel open on click', () => {
            setUp();

            const triggerEl = host.triggerEl().nativeElement;

            hoverOpen();

            expect(panels().length).toBe(1);

            dispatchMouseEvent(triggerEl, 'mousedown');
            triggerEl.click();
            fixture.detectChanges();

            expect(host.trigger().opened).toBe(true);
            expect(panels().length).toBe(1);
        });

        it('should still toggle a click-opened panel on a trigger click', () => {
            setUp();

            const triggerEl = host.triggerEl().nativeElement;

            dispatchMouseEvent(triggerEl, 'mousedown');
            triggerEl.click();
            fixture.detectChanges();

            expect(panels().length).toBe(1);

            dispatchMouseEvent(triggerEl, 'mousedown');
            triggerEl.click();
            fixture.detectChanges();

            expect(host.trigger().opened).toBe(false);
            expect(panels().length).toBe(0);
        });

        it('should not restore focus to the trigger after a hover open', () => {
            setUp();

            const outside = host.outside().nativeElement;
            const focusVia = vi.spyOn(focusMonitor, 'focusVia');

            outside.focus();
            hoverOpen();

            expect(panels().length).toBe(1);

            host.trigger().close();
            fixture.detectChanges();

            expect(panels().length).toBe(0);
            expect(document.activeElement).toBe(outside);
            expect(focusVia).not.toHaveBeenCalled();
        });

        it('should not restore focus to the trigger when nothing has focus as a hover-opened panel closes', () => {
            setUp();

            const triggerEl = host.triggerEl().nativeElement;

            (document.activeElement as HTMLElement | null)?.blur();
            hoverOpen();

            expect(panels().length).toBe(1);
            expect(document.activeElement).toBe(document.body);

            const focusVia = vi.spyOn(focusMonitor, 'focusVia');

            host.trigger().close();
            fixture.detectChanges();

            expect(panels().length).toBe(0);
            expect(focusVia.mock.calls.map(([element]) => coerceElement(element))).not.toContain(triggerEl);
            expect(document.activeElement).toBe(document.body);
        });

        it('should restore focus to the trigger when a hover-opened panel closes with focus inside it', () => {
            setUp();

            const triggerEl = host.triggerEl().nativeElement;

            hoverOpen();

            // The pointer moving over an item focuses it.
            dispatchMouseEvent(items()[1]!, 'mouseenter');
            fixture.detectChanges();

            expect(document.activeElement).toBe(items()[1]);

            const focusVia = vi.spyOn(focusMonitor, 'focusVia');

            host.trigger().close();
            fixture.detectChanges();

            expect(panels().length).toBe(0);
            expect(focusVia).toHaveBeenCalledWith(triggerEl, 'program', undefined);
            expect(document.activeElement).toBe(triggerEl);
        });

        it('should restore focus to the trigger when a hover-opened panel closes with focus in a submenu', async () => {
            vi.useFakeTimers();

            setUp();

            const triggerEl = host.triggerEl().nativeElement;

            hoverOpen();
            await hoverNestedTrigger();

            const nestedItem = overlayContainerElement.querySelector<HTMLElement>('#nested-item')!;

            nestedItem.focus();

            expect(document.activeElement).toBe(nestedItem);

            host.trigger().close();
            fixture.detectChanges();

            expect(panels().length).toBe(0);
            expect(document.activeElement).toBe(triggerEl);
        });

        it('should restore focus to the trigger when an item of a nested panel is activated', async () => {
            vi.useFakeTimers();

            setUp();

            const triggerEl = host.triggerEl().nativeElement;

            hoverOpen();
            await hoverNestedTrigger();

            const nestedItem = overlayContainerElement.querySelector<HTMLElement>('#nested-item')!;

            nestedItem.focus();
            dispatchMouseEvent(nestedItem, 'mousedown');
            nestedItem.click();
            fixture.detectChanges();

            expect(panels().length).toBe(0);
            expect(document.activeElement).toBe(triggerEl);
        });

        it('should restore focus to the trigger on a Tab out of a nested panel', async () => {
            vi.useFakeTimers();

            setUp();

            const triggerEl = host.triggerEl().nativeElement;

            hoverOpen();
            await hoverNestedTrigger();

            overlayContainerElement.querySelector<HTMLElement>('#nested-item')!.focus();
            dispatchKeyboardEvent(panels()[1]!, 'keydown', TAB);
            fixture.detectChanges();

            expect(panels().length).toBe(0);
            expect(document.activeElement).toBe(triggerEl);
        });

        it('should focus the first item on ArrowDown when the panel is hover-open', () => {
            setUp();

            const triggerEl = host.triggerEl().nativeElement;

            hoverOpen();

            expect(document.activeElement).not.toBe(items()[0]);

            dispatchKeyboardEvent(triggerEl, 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(panels().length).toBe(1);
            expect(document.activeElement).toBe(items()[0]);

            const focusVia = vi.spyOn(focusMonitor, 'focusVia');

            dispatchKeyboardEvent(panels()[0]!, 'keydown', ESCAPE);
            fixture.detectChanges();

            expect(panels().length).toBe(0);
            expect(focusVia).toHaveBeenCalledWith(triggerEl, 'keyboard', undefined);
            expect(document.activeElement).toBe(triggerEl);
        });

        it('should focus the first item on Enter when the panel is hover-open', () => {
            setUp();

            hoverOpen();

            dispatchKeyboardEvent(host.triggerEl().nativeElement, 'keydown', ENTER);
            fixture.detectChanges();

            expect(panels().length).toBe(1);
            expect(document.activeElement).toBe(items()[0]);
        });

        it('should leave a panel the keyboard took over to its trigger', () => {
            setUp();

            const triggerEl = host.triggerEl().nativeElement;

            hoverOpen();

            dispatchKeyboardEvent(triggerEl, 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            // What the directive does once the pointer has left the panel for the leave delay.
            host.safeArea().close();
            fixture.detectChanges();

            expect(panels().length).toBe(1);
            expect(TestBed.inject(KbqActiveSafeArea).entries.size).toBe(0);

            dispatchMouseEvent(triggerEl, 'mousedown');
            triggerEl.click();
            fixture.detectChanges();

            expect(panels().length).toBe(0);
        });

        it('should focus the first item when the keyboard takes over a hover-opened panel', () => {
            setUp();

            hoverOpen();

            const trigger = host.trigger();

            trigger.openByArrowDown.set(false);
            trigger.openedBy = 'keyboard';
            trigger.open();
            fixture.detectChanges();

            expect(panels().length).toBe(1);
            expect(document.activeElement).toBe(items()[0]);
        });

        it('should not restore focus to a closing panel when focus is in a peer dropdown', () => {
            const peerFixture = createComponent(SafeAreaPeerDropdowns);
            const peerHost = peerFixture.componentInstance;

            peerFixture.detectChanges();

            dispatchMouseEvent(peerHost.triggerAEl().nativeElement, 'mouseenter');
            peerFixture.detectChanges();

            peerHost.triggerBEl().nativeElement.focus();
            dispatchKeyboardEvent(peerHost.triggerBEl().nativeElement, 'keydown', DOWN_ARROW);
            peerFixture.detectChanges();

            expect(panels().length).toBe(2);

            peerHost.safeAreaA().close();
            peerFixture.detectChanges();

            expect(panels().length).toBe(1);
            expect(document.activeElement).toBe(peerHost.itemB());
            peerFixture.destroy();
        });

        it('should not open on hover when the anchor is disabled', () => {
            const disabledFixture = createComponent(SafeAreaDisabledAnchor);

            disabledFixture.detectChanges();

            dispatchMouseEvent(disabledFixture.componentInstance.triggerEl().nativeElement, 'mouseenter');

            expect(overlayContainerElement.querySelector(PANEL_SELECTOR)).toBeFalsy();
            disabledFixture.destroy();
        });

        it('should open without a backdrop on hover', () => {
            setUp(true);

            hoverOpen();

            expect(panels().length).toBe(1);
            expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).toBeNull();

            host.trigger().close();
            fixture.detectChanges();

            dispatchKeyboardEvent(host.triggerEl().nativeElement, 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(panels().length).toBe(1);
            expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).not.toBeNull();
        });

        it('should count an open nested panel as inside', async () => {
            vi.useFakeTimers();

            setUp();

            const trigger = host.trigger();

            hoverOpen();
            await hoverNestedTrigger();

            expect(panels().length).toBe(2);

            const nestedItem = overlayContainerElement.querySelector<HTMLElement>('#nested-item')!;
            const nestedPane = nestedItem.closest<HTMLElement>('.cdk-overlay-pane')!;

            expect(trigger.isWithinProtectedPopup(nestedItem)).toBe(true);
            expect(trigger.isWithinProtectedPopup(nestedPane)).toBe(true);

            host.nestedTrigger().close();
            fixture.detectChanges();

            expect(panels().length).toBe(1);
            expect(nestedItem.isConnected).toBe(false);
            expect(trigger.isWithinProtectedPopup(nestedItem)).toBe(false);
            expect(trigger.isWithinProtectedPopup(nestedPane)).toBe(false);
        });

        it('should stay open while the pointer is in a pop-up opened from the panel', async () => {
            vi.useFakeTimers();

            setUp();

            const trigger = host.trigger();
            const mouseOver = (target: Node) => target.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));

            hoverOpen();

            // A select, a click-opened popover or another dropdown opened from an item of the panel.
            const content = document.createElement('button');

            // A DOM portal moves its element out of a parent and back on dispose.
            document.body.appendChild(content);

            const later = TestBed.inject(Overlay).create();

            later.attach(new DomPortal(content));

            expect(trigger.isWithinProtectedPopup(content)).toBe(true);
            expect(trigger.isWithinProtectedPopup(host.outside().nativeElement)).toBe(false);

            mouseOver(content);
            await vi.advanceTimersByTimeAsync(600);
            fixture.detectChanges();

            expect(panels().length).toBe(1);

            mouseOver(document.body);
            await vi.advanceTimersByTimeAsync(600);
            fixture.detectChanges();

            expect(panels().length).toBe(0);

            later.dispose();
            content.remove();
        });

        it('should ignore kbqSafeArea on a nested trigger', async () => {
            vi.useFakeTimers();

            const setSafeAreaDriven = vi.spyOn(KbqDropdownTrigger.prototype, 'setSafeAreaDriven');

            setUp();

            const nestedTrigger = host.nestedTrigger();
            const nestedCall = setSafeAreaDriven.mock.contexts.indexOf(nestedTrigger);

            expect(nestedCall).toBeGreaterThan(-1);
            expect(setSafeAreaDriven.mock.results[nestedCall]!.value).toBe(false);

            hoverOpen();
            await hoverNestedTrigger();

            const nestedTriggerEl = overlayContainerElement.querySelector('#nested-trigger')!;

            expect(panels().length).toBe(2);
            expect(nestedTriggerEl.classList).toContain('kbq-dropdown-item_highlighted');
            expect([...TestBed.inject(KbqActiveSafeArea).entries].map(({ element }) => element)).toEqual([
                host.triggerEl().nativeElement
            ]);

            dispatchMouseEvent(items()[1]!, 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(panels().length).toBe(1);
            expect(nestedTriggerEl.classList).not.toContain('kbq-dropdown-item_highlighted');
        });

        it('should still focus the first item on a keyboard open', () => {
            setUp();

            dispatchKeyboardEvent(host.triggerEl().nativeElement, 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(panels().length).toBe(1);
            expect(document.activeElement).toBe(items()[0]);
        });

        it('should treat a keyboard open after a hover cycle as a normal one', () => {
            setUp();

            const triggerEl = host.triggerEl().nativeElement;

            hoverOpen();

            expect(panels().length).toBe(1);

            host.trigger().close();
            fixture.detectChanges();

            expect(panels().length).toBe(0);

            const focusVia = vi.spyOn(focusMonitor, 'focusVia');

            dispatchKeyboardEvent(triggerEl, 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(document.activeElement).toBe(items()[0]);

            host.trigger().close();
            fixture.detectChanges();

            expect(focusVia).toHaveBeenCalledWith(triggerEl, 'keyboard', undefined);
            expect(document.activeElement).toBe(triggerEl);
        });
    });
});

describe('KbqDropdown default overrides', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqDropdownModule, SimpleDropdown],
            providers: [
                {
                    provide: KBQ_DROPDOWN_DEFAULT_OPTIONS,
                    useValue: { overlapTriggerY: true, xPosition: 'before', yPosition: 'above' }
                }
            ]
        }).compileComponents();
    });

    it('should allow for the default dropdown options to be overridden', () => {
        const fixture = TestBed.createComponent(SimpleDropdown);

        fixture.detectChanges();
        const dropdown = fixture.componentInstance.dropdown();

        expect(dropdown.overlapTriggerY()).toBe(true);
        expect(dropdown.xPosition()).toBe('before');
        expect(dropdown.yPosition()).toBe('above');
    });
});

describe('KbqDropdown safe area default override', () => {
    it('should honor a `safeArea: true` default without setting the input explicitly', () => {
        TestBed.configureTestingModule({
            imports: [KbqDropdownModule, SimpleDropdown],
            providers: [{ provide: KBQ_DROPDOWN_DEFAULT_OPTIONS, useValue: { safeArea: true } }]
        }).compileComponents();

        const fixture = TestBed.createComponent(SimpleDropdown);

        fixture.detectChanges();

        expect(fixture.componentInstance.dropdown().safeArea()).toBe(true);
    });
});

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown
            #dropdown="kbqDropdown"
            class="custom-one custom-two"
            [backdropClass]="backdropClass"
            [hasBackdrop]="hasBackdrop"
            (closed)="closeCallback($event)"
        >
            <button kbq-dropdown-item>Item</button>
            <button kbq-dropdown-item disabled>Disabled</button>
            <button kbq-dropdown-item>
                <i class="kbq-icon">unicorn</i>
                Item with an icon
            </button>
            @for (item of extraItems; track $index) {
                <button kbq-dropdown-item>
                    {{ item }}
                </button>
            }
        </kbq-dropdown>
    `
})
class SimpleDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
    readonly dropdown = viewChild.required(KbqDropdown);
    readonly items = viewChildren(KbqDropdownItem);

    extraItems: string[] = [];
    closeCallback = vi.fn((name: string | undefined) => name);
    backdropClass: string;
    hasBackdrop = true;
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
            <kbq-dropdown-footer>Footer content</kbq-dropdown-footer>
        </kbq-dropdown>
    `
})
class FooterDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqIconModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown" (closed)="closeCallback($event)">
            <div kbq-dropdown-item (click)="primaryClick()">
                Action item
                <a kbqDropdownItemAction href="#" (click)="actionClick($event)">Settings</a>
            </div>
            <div kbq-dropdown-item disabled>
                Disabled action item
                <a kbqDropdownItemAction href="#" (click)="actionClick($event)">Settings</a>
            </div>
            <div kbq-dropdown-item [progress]="true">
                Progress action item
                <a kbqDropdownItemAction href="#" (click)="actionClick($event)">Settings</a>
            </div>
            <div #nestedTrigger="kbqDropdownTrigger" kbq-dropdown-item [kbqDropdownTriggerFor]="submenu">
                Nested with action
                <a kbqDropdownItemAction href="#" (click)="actionClick($event)">Settings</a>
            </div>
            <div
                #disabledNestedTrigger="kbqDropdownTrigger"
                kbq-dropdown-item
                disabled
                [kbqDropdownTriggerFor]="submenu"
            >
                Disabled nested with action
                <a kbqDropdownItemAction href="#" (click)="actionClick($event)">Settings</a>
            </div>
            <div kbq-dropdown-item>
                Icon button action
                <a kbq-icon-button kbqDropdownItemAction aria-label="Settings" href="#">
                    <i kbq-icon="kbq-gear_16"></i>
                </a>
            </div>
        </kbq-dropdown>

        <kbq-dropdown #submenu="kbqDropdown">
            <button kbq-dropdown-item>Sub item</button>
        </kbq-dropdown>
    `
})
class ActionDropdown {
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
    readonly dropdown = viewChild.required(KbqDropdown);
    readonly nestedTrigger = viewChild.required<KbqDropdownTrigger>('nestedTrigger');
    readonly disabledNestedTrigger = viewChild.required<KbqDropdownTrigger>('disabledNestedTrigger');

    closeCallback = vi.fn();
    primaryClick = vi.fn();
    actionClick = vi.fn((event: MouseEvent) => event.preventDefault());
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <div kbqDropdownGroupHeader>Header</div>
            <button kbq-dropdown-item>
                Item
                <div kbqDropdownItemCaption>Caption</div>
            </button>
        </kbq-dropdown>
    `
})
class ContentDirectivesDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown" [panelMinWidth]="panelMinWidth" [panelWidth]="panelWidth">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class PanelMinWidthDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    panelMinWidth: number | null = 200;
    panelWidth: 'auto' | number | null = null;
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown" [panelWidth]="panelWidth">
            <kbq-form-field>
                <input kbqInput placeholder="Search" [formControl]="control" />
                <kbq-cleaner />
            </kbq-form-field>
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class SearchDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
    panelWidth: 'auto' | number | null = null;
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch>
                <input kbqInput placeholder="Search" [formControl]="control" />
                <kbq-cleaner />
            </kbq-form-field>
            @for (item of filtered; track item) {
                <button kbq-dropdown-item (click)="selected = item">{{ item }}</button>
            }
        </kbq-dropdown>
    `
})
class SearchNavigationDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
    readonly items = ['One', 'Two', 'Three'];
    filtered = [...this.items];
    selected: string | null = null;

    filter(query: string): void {
        this.control.setValue(query);
        this.filtered = this.items.filter((item) => item.toLowerCase().includes(query.toLowerCase()));
    }
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch>
                <input kbqInput placeholder="Search" [formControl]="control" />
            </kbq-form-field>
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class SearchWithoutCleanerDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('query');
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <ng-template kbqDropdownContent>
                <kbq-form-field kbqDropdownSearch>
                    <input kbqInput [formControl]="control" />
                </kbq-form-field>
                <button kbq-dropdown-item>One</button>
                <button kbq-dropdown-item>Two</button>
            </ng-template>
        </kbq-dropdown>
    `
})
class LazySearchDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
}

@Component({
    selector: 'child-dropdown-items',
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        @if (search() === 'child') {
            <kbq-form-field kbqDropdownSearch><input kbqInput [formControl]="control" /></kbq-form-field>
        } @else if (search() === 'plain') {
            <kbq-form-field><input kbqInput /></kbq-form-field>
        }
        @for (label of labels(); track label) {
            <button kbq-dropdown-item>{{ label }}</button>
        }
    `
})
class ChildDropdownItems {
    readonly search = input.required<'child' | 'panel' | 'plain'>();
    readonly labels = input.required<string[]>();

    readonly control = new FormControl('');
}

@Component({
    imports: [ChildDropdownItems, KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button [kbqDropdownTriggerFor]="dropdown">Open</button>
        <kbq-dropdown #dropdown="kbqDropdown" [navigationWithWrap]="true">
            <ng-template kbqDropdownContent>
                @if (search === 'panel') {
                    <kbq-form-field kbqDropdownSearch><input kbqInput [formControl]="control" /></kbq-form-field>
                }
                @if (mixed) {
                    <button kbq-dropdown-item>A</button>
                }
                <child-dropdown-items [search]="search" [labels]="labels()" />
                @if (mixed) {
                    <button kbq-dropdown-item>D</button>
                }
            </ng-template>
        </kbq-dropdown>
    `
})
class ChildItemsDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly panel = viewChild.required(KbqDropdown);

    readonly control = new FormControl('');
    readonly labels = signal(['B', 'C']);
    search: 'child' | 'panel' | 'plain' = 'child';
    mixed = false;
}

@Component({
    imports: [ChildDropdownItems, KbqDropdownModule],
    template: `
        <button [kbqDropdownTriggerFor]="dropdown" [kbqDropdownTriggerAutoFocus]="autoFocus">Open</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            @if (nested) {
                <button kbq-dropdown-item>A</button>
                <kbq-dropdown><button kbq-dropdown-item>Nested</button></kbq-dropdown>
            }
            <child-dropdown-items [search]="search" [labels]="['B', 'C']" />
            <button kbq-dropdown-item>D</button>
            @if (footer) {
                <div kbqDropdownFooter><child-dropdown-items search="panel" [labels]="['Footer']" /></div>
            }
        </kbq-dropdown>
    `
})
class EagerChildItemsDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    nested = false;
    footer = false;
    autoFocus = true;
    search: 'child' | 'panel' = 'panel';
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button [kbqDropdownTriggerFor]="dropdown">Open</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch><input kbqInput [formControl]="control" /></kbq-form-field>
            <button kbq-dropdown-item>A</button>
            <ng-template #cached><button kbq-dropdown-item (click)="chosen = 'B'">B</button></ng-template>
            <button kbq-dropdown-item>D</button>
        </kbq-dropdown>
    `
})
class DetachableItemsDropdown {
    readonly template = viewChild.required<TemplateRef<object>>('cached');
    readonly container = viewChild.required('cached', { read: ViewContainerRef });
    readonly panel = viewChild.required(KbqDropdown);
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
    chosen = '';
}

@Component({
    imports: [ChildDropdownItems, KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button [kbqDropdownTriggerFor]="dropdown">Open</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <ng-template #cached>
                @if (mode === 'panel') {
                    <kbq-form-field kbqDropdownSearch><input kbqInput [formControl]="control" /></kbq-form-field>
                } @else {
                    <child-dropdown-items [search]="mode" [labels]="[]" />
                }
            </ng-template>
            <button kbq-dropdown-item>A</button>
            <button kbq-dropdown-item>D</button>
        </kbq-dropdown>
    `
})
class DetachableFieldDropdown {
    readonly template = viewChild.required<TemplateRef<object>>('cached');
    readonly container = viewChild.required('cached', { read: ViewContainerRef });
    readonly panel = viewChild.required(KbqDropdown);
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
    mode: 'panel' | 'child' | 'plain' = 'panel';
}

@Component({
    selector: 'shadow-dropdown-items',
    imports: [KbqDropdownModule],
    template: `
        @for (label of labels(); track label) {
            <button kbq-dropdown-item>{{ label }}</button>
        }
        <slot></slot>
    `,
    encapsulation: ViewEncapsulation.ShadowDom
})
class ShadowDropdownItems {
    readonly labels = input.required<string[]>();
}

@Component({
    imports: [ShadowDropdownItems, KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button [kbqDropdownTriggerFor]="dropdown">Open</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch><input kbqInput [formControl]="control" /></kbq-form-field>
            <button kbq-dropdown-item>A</button>
            <shadow-dropdown-items [labels]="labels()">
                <button kbq-dropdown-item>Slotted</button>
            </shadow-dropdown-items>
            <button kbq-dropdown-item>D</button>
        </kbq-dropdown>
    `
})
class ShadowItemsDropdown {
    readonly panel = viewChild.required(KbqDropdown);
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
    readonly labels = signal(['B', 'C']);
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            @if (showSearch) {
                <kbq-form-field kbqDropdownSearch>
                    <input kbqInput [formControl]="control" />
                </kbq-form-field>
            }
            <button kbq-dropdown-item>One</button>
            <button kbq-dropdown-item>Two</button>
        </kbq-dropdown>
    `
})
class ConditionalSearchDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
    showSearch = false;
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
            <button kbq-dropdown-item>Enabled</button>
            <a kbq-dropdown-item disabled (click)="clicked = true">Nothing found</a>
        </kbq-dropdown>
    `
})
class SearchWithDisabledItemDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
    clicked = false;
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch>
                <input kbqInput />
            </kbq-form-field>
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class SearchWithoutControlDropdown {}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch>
                <input kbqInput kbqNumberInput [formControl]="control" />
            </kbq-form-field>
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class SearchWithNumberInputDropdown {
    readonly control = new FormControl(0);
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item [kbqDropdownTriggerFor]="nested">Level one</button>
            <button kbq-dropdown-item>Root item</button>

            <kbq-dropdown #nested="kbqDropdown">
                <kbq-form-field kbqDropdownSearch>
                    <input kbqInput [formControl]="control" />
                </kbq-form-field>
                <button kbq-dropdown-item>Nested item</button>
            </kbq-dropdown>
        </kbq-dropdown>
    `
})
class NestedSearchDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly dropdown = viewChild.required(KbqDropdown);

    readonly control = new FormControl('');
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
            <button kbq-dropdown-item [kbqDropdownTriggerFor]="nested">Level one</button>

            <kbq-dropdown #nested="kbqDropdown">
                <button kbq-dropdown-item>Nested item</button>
            </kbq-dropdown>
        </kbq-dropdown>
    `
})
class SearchWithNestedDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button #rootTriggerEl [kbqDropdownTriggerFor]="root">Root</button>
        <kbq-dropdown #root="kbqDropdown">
            <button kbq-dropdown-item>One</button>
            <button #nestedTrigger="kbqDropdownTrigger" kbq-dropdown-item [kbqDropdownTriggerFor]="borrower">
                Two
            </button>
        </kbq-dropdown>

        <kbq-dropdown #borrower="kbqDropdown" />
    `
})
class BorrowingNestedDropdown {
    readonly rootTrigger = viewChild.required(KbqDropdownTrigger);
    readonly nestedTrigger = viewChild.required<KbqDropdownTrigger>('nestedTrigger');
    readonly root = viewChild.required<KbqDropdown>('root');
    readonly borrower = viewChild.required<KbqDropdown>('borrower');
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Alpha</button>
            <button kbq-dropdown-item disabled>Bravo</button>
            <button kbq-dropdown-item>Bravado</button>
        </kbq-dropdown>
    `
})
class TypeaheadDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly items = viewChildren(KbqDropdownItem);
}

@Component({
    imports: [
        KbqDropdownModule
    ],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown" [xPosition]="xPosition" [yPosition]="yPosition">
            <button kbq-dropdown-item>Positioned Content</button>
        </kbq-dropdown>
    `
})
class PositionedDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');

    xPosition: KbqDropdownPositionX = 'before';
    yPosition: KbqDropdownPositionY = 'above';
}

interface TestableDropdown {
    trigger: Signal<KbqDropdownTrigger>;
    triggerEl: Signal<ElementRef<HTMLElement>>;
}

@Component({
    imports: [
        KbqDropdownModule
    ],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown" [overlapTriggerY]="overlapTriggerY()">
            <button kbq-dropdown-item>Not overlapped Content</button>
        </kbq-dropdown>
    `
})
class OverlapDropdown implements TestableDropdown {
    readonly overlapTriggerY = input<boolean>(undefined!);

    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
}

@Component({
    selector: 'custom-dropdown',
    template: `
        <ng-template>
            Custom Dropdown header
            <ng-content />
        </ng-template>
    `,
    exportAs: 'appCustomDropdown'
})
class CustomDropdownPanel implements KbqDropdownPanel {
    readonly closed = output<DropdownCloseReason>();

    readonly templateRef = viewChild.required(TemplateRef);

    direction: Direction;
    readonly xPosition = signal<KbqDropdownPositionX>('after');
    readonly yPosition = signal<KbqDropdownPositionY>('below');
    readonly overlapTriggerX = signal(true);
    readonly overlapTriggerY = signal(true);
    parent: KbqDropdownPanel;
    readonly items = signal<readonly KbqDropdownItem[]>([]);
    readonly backdropClass = signal('');
    readonly hasBackdrop = signal(false);
    readonly lazyContent = signal<KbqDropdownContent | undefined>(undefined);

    focusFirstItem = () => {};

    resetActiveItem = () => {};

    setPositionClasses = () => {};

    addItem(): void {}

    removeItem(): void {}
}

@Component({
    imports: [
        KbqDropdownModule,
        CustomDropdownPanel
    ],
    template: `
        <button [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <custom-dropdown #dropdown="appCustomDropdown">
            <button kbq-dropdown-item>Custom Content</button>
        </custom-dropdown>
    `
})
class CustomDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
}

@Component({
    imports: [
        KbqDropdownModule
    ],
    template: `
        <button #rootTrigger="kbqDropdownTrigger" #rootTriggerEl [kbqDropdownTriggerFor]="root">Toggle dropdown</button>

        <button #alternateTrigger="kbqDropdownTrigger" [kbqDropdownTriggerFor]="levelTwo">
            Toggle alternate dropdown
        </button>

        <kbq-dropdown
            #root="kbqDropdown"
            [hasBackdrop]="true"
            [safeArea]="safeAreaEnabled"
            (closed)="rootCloseCallback($event)"
        >
            <button
                #levelOneTrigger="kbqDropdownTrigger"
                id="level-one-trigger"
                kbq-dropdown-item
                [disabled]="levelOneTriggerDisabled"
                [kbqDropdownTriggerFor]="levelOne"
            >
                One
            </button>
            <button kbq-dropdown-item [disabled]="secondItemDisabled">Two</button>
            @if (showLazy) {
                <button
                    #lazyTrigger="kbqDropdownTrigger"
                    id="lazy-trigger"
                    kbq-dropdown-item
                    [disabled]="lazyTriggerDisabled"
                    [kbqDropdownTriggerFor]="lazy"
                >
                    Three
                </button>
            }
        </kbq-dropdown>

        <kbq-dropdown #levelOne="kbqDropdown" [hasBackdrop]="true" (closed)="levelOneCloseCallback($event)">
            <button kbq-dropdown-item>Four</button>
            <button
                #levelTwoTrigger="kbqDropdownTrigger"
                id="level-two-trigger"
                kbq-dropdown-item
                [kbqDropdownTriggerFor]="levelTwo"
            >
                Five
            </button>
            <button kbq-dropdown-item>Six</button>
        </kbq-dropdown>

        <kbq-dropdown #levelTwo="kbqDropdown" [hasBackdrop]="true" (closed)="levelTwoCloseCallback($event)">
            <button kbq-dropdown-item>Seven</button>
            <button kbq-dropdown-item>Eight</button>
            <button kbq-dropdown-item>Nine</button>
        </kbq-dropdown>

        <kbq-dropdown #lazy="kbqDropdown" [hasBackdrop]="true">
            <button kbq-dropdown-item>Ten</button>
            <button kbq-dropdown-item>Eleven</button>
            <button kbq-dropdown-item>Twelve</button>
        </kbq-dropdown>
    `
})
class NestedDropdown {
    readonly rootDropdown = viewChild.required<KbqDropdown>('root');
    readonly rootTrigger = viewChild.required<KbqDropdownTrigger>('rootTrigger');
    readonly rootTriggerEl = viewChild.required<ElementRef<HTMLElement>>('rootTriggerEl');
    readonly alternateTrigger = viewChild.required<KbqDropdownTrigger>('alternateTrigger');
    readonly levelOneDropdown = viewChild.required<KbqDropdown>('levelOne');
    readonly levelOneTrigger = viewChild.required<KbqDropdownTrigger>('levelOneTrigger');
    readonly levelTwoDropdown = viewChild.required<KbqDropdown>('levelTwo');
    readonly levelTwoTrigger = viewChild.required<KbqDropdownTrigger>('levelTwoTrigger');
    readonly lazyDropdown = viewChild.required<KbqDropdown>('lazy');
    readonly lazyTrigger = viewChild.required<KbqDropdownTrigger>('lazyTrigger');

    levelOneTriggerDisabled = false;
    secondItemDisabled = false;
    lazyTriggerDisabled = false;
    readonly rootCloseCallback = vi.fn();
    readonly levelOneCloseCallback = vi.fn();
    readonly levelTwoCloseCallback = vi.fn();
    showLazy = false;
    safeAreaEnabled = false;
}

@Component({
    imports: [
        KbqDropdownModule
    ],
    template: `
        <button #rootTriggerEl [kbqDropdownTriggerFor]="root">Toggle dropdown</button>
        <kbq-dropdown #root="kbqDropdown" (closed)="rootCloseCallback($event)">
            @for (item of items; track item) {
                <button class="level-one-trigger" kbq-dropdown-item [kbqDropdownTriggerFor]="levelOne">
                    {{ item }}
                </button>
            }
        </kbq-dropdown>

        <kbq-dropdown #levelOne="kbqDropdown">
            <button kbq-dropdown-item>Four</button>
            <button kbq-dropdown-item>Five</button>
        </kbq-dropdown>
    `
})
class NestedDropdownRepeater {
    readonly rootTriggerEl = viewChild.required<ElementRef<HTMLElement>>('rootTriggerEl');
    readonly levelOneDropdown = viewChild.required<KbqDropdown>('levelOne');

    readonly rootCloseCallback = vi.fn();
    items = ['one', 'two', 'three'];
}

@Component({
    imports: [
        KbqDropdownModule
    ],
    template: `
        <button #rootTriggerEl [kbqDropdownTriggerFor]="root">Toggle dropdown</button>

        <kbq-dropdown #root="kbqDropdown">
            <button class="level-one-trigger" kbq-dropdown-item [kbqDropdownTriggerFor]="levelOne">One</button>

            <kbq-dropdown #levelOne="kbqDropdown">
                <button class="level-two-item" kbq-dropdown-item>Two</button>
            </kbq-dropdown>
        </kbq-dropdown>
    `
})
class NestedDropdownDeclaredInsideParentDropdown {
    readonly rootTriggerEl = viewChild.required<ElementRef>('rootTriggerEl');
}

@Component({
    imports: [
        KbqDropdownModule
    ],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <ng-template kbqDropdownContent>
                <button kbq-dropdown-item>Item</button>
                <button kbq-dropdown-item>Another item</button>
            </ng-template>
        </kbq-dropdown>
    `
})
class SimpleLazyDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
    readonly items = viewChildren(KbqDropdownItem);
}

@Component({
    imports: [
        KbqDropdownModule
    ],
    template: `
        <button
            #triggerOne="kbqDropdownTrigger"
            [kbqDropdownTriggerFor]="useAlternate() ? alternate : dropdown"
            [kbqDropdownTriggerData]="{ label: firstLabel() }"
        >
            One
        </button>
        <button
            #triggerTwo="kbqDropdownTrigger"
            [kbqDropdownTriggerFor]="dropdown"
            [kbqDropdownTriggerData]="{ label: 'two' }"
        >
            Two
        </button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <ng-template let-label="label" kbqDropdownContent>
                <button kbq-dropdown-item>{{ label }}</button>
            </ng-template>
        </kbq-dropdown>
        <kbq-dropdown #alternate="kbqDropdown">
            <button kbq-dropdown-item>Alternate</button>
        </kbq-dropdown>
    `
})
class LazyDropdownWithContext {
    readonly triggerOne = viewChild.required<KbqDropdownTrigger>('triggerOne');
    readonly triggerTwo = viewChild.required<KbqDropdownTrigger>('triggerTwo');

    readonly firstLabel = signal('one');
    readonly useAlternate = signal(false);
}

@Component({
    imports: [KbqDropdownModule, KbqToolTipModule],
    template: `
        <button [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item kbqTooltip="Full text of the item">Item</button>
        </kbq-dropdown>
    `
})
class DropdownWithItemTooltip {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly tooltip = viewChild.required(KbqTooltipTrigger);
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button
            #first="kbqDropdownTrigger"
            [kbqDropdownTriggerFor]="dropdown"
            [kbqDropdownTriggerData]="{ label: 'first' }"
            (dropdownClosed)="reopen()"
        >
            First
        </button>
        <button
            #second="kbqDropdownTrigger"
            [kbqDropdownTriggerFor]="dropdown"
            [kbqDropdownTriggerData]="{ label: 'second' }"
            (dropdownClosed)="reopen()"
        >
            Second
        </button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <ng-template let-label="label" kbqDropdownContent>
                <button kbq-dropdown-item>{{ label }}</button>
            </ng-template>
        </kbq-dropdown>
    `
})
class LazyDropdownReopenedOnClose {
    readonly first = viewChild.required('first', { read: KbqDropdownTrigger });
    readonly second = viewChild.required('second', { read: KbqDropdownTrigger });

    /** Trigger the next `dropdownClosed` opens the panel with. */
    openOnClose: 'first' | 'second' | null = null;

    reopen(): void {
        const trigger = this.openOnClose;

        this.openOnClose = null;

        if (trigger) this[trigger]().open();
    }
}

@Component({
    imports: [
        KbqDropdownModule
    ],
    template: `
        <button [kbqDropdownTriggerFor]="clearPanel ? null : (panel ?? one)">Toggle dropdown</button>
        <kbq-dropdown #one="kbqDropdown">
            <button kbq-dropdown-item>One</button>
        </kbq-dropdown>

        <kbq-dropdown #two="kbqDropdown">
            <button kbq-dropdown-item>Two</button>
        </kbq-dropdown>
    `
})
class DynamicPanelDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly first = viewChild.required<KbqDropdown>('one');
    readonly second = viewChild.required<KbqDropdown>('two');

    /** The panel bound to the trigger; `null` leaves the first one in place. */
    panel: KbqDropdownPanel | null = null;

    /** Binds the trigger to no panel at all, which `throwKbqDropdownMissingError` reports on open. */
    clearPanel = false;
}

@Component({
    imports: [
        KbqDropdownModule
    ],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button #item kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class OnPushContainer {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly itemRef = viewChild.required(KbqDropdownItem, { read: ElementRef });
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
}

@Component({
    selector: 'open-state',
    template: `
        <span class="open-state">{{ trigger().opened ? 'opened' : 'closed' }}</span>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class OpenState {
    readonly trigger = input.required<KbqDropdownTrigger>();
}

@Component({
    imports: [
        KbqDropdownModule,
        OpenState
    ],
    template: `
        <button #trigger="kbqDropdownTrigger" [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
        <open-state [trigger]="trigger" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class OpenStateReader {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
}

@Component({
    imports: [
        KbqDropdownModule,
        KbqTitleDirective
    ],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button style="max-width: 150px; width: 150px" kbq-dropdown-item kbq-title>
                {{ longValue }}
            </button>
            <button style="max-width: 150px; width: 150px" kbq-dropdown-item kbq-title>
                {{ defaultValue }}
            </button>
            <button style="max-width: 150px; width: 150px" kbq-dropdown-item kbq-title>
                <div #kbqTitleContainer>
                    <div>Complex header</div>
                    <div #kbqTitleText>{{ longValue }}</div>
                </div>
            </button>
            <button style="max-width: 150px; width: 150px" kbq-dropdown-item kbq-title>
                <div #kbqTitleContainer>
                    <div>Complex header</div>
                    <div #kbqTitleText>{{ defaultValue }}</div>
                </div>
            </button>
        </kbq-dropdown>
    `
})
class DropdownWithTooltip implements TestableDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');

    defaultValue = 'Just a text';
    longValue = `${this.defaultValue} and a long text and a long text and a long text and a long text and a long text and a long text`;
}

@Component({
    imports: [
        KbqDropdownModule,
        KbqToolTipModule
    ],
    template: `
        <button
            #triggerEl
            kbqTooltip="TOOLTIP"
            [kbqTooltipHideOnSiblingPopup]="hideOnSiblingPopup"
            [kbqDropdownTriggerFor]="dropdown"
        >
            Toggle dropdown
        </button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class DropdownWithTooltipOnTrigger {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');

    hideOnSiblingPopup = true;
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown" [overlapTriggerY]="true" [overlapTriggerX]="false">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class VerticalTriggerDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button #buttonTrigger [kbqDropdownTriggerFor]="dropdown">Button trigger</button>
        <span #plainTrigger tabindex="0" [kbqDropdownTriggerFor]="dropdown">Span trigger</span>
        <span #roleTrigger role="button" tabindex="0" [kbqDropdownTriggerFor]="dropdown">Span with a role</span>
        <a #linkTrigger href="#link" [kbqDropdownTriggerFor]="dropdown">Link trigger</a>

        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class TriggerHostShapes {
    readonly buttonTrigger = viewChild.required<ElementRef<HTMLElement>>('buttonTrigger');
    readonly plainTrigger = viewChild.required<ElementRef<HTMLElement>>('plainTrigger');
    readonly roleTrigger = viewChild.required<ElementRef<HTMLElement>>('roleTrigger');
    readonly linkTrigger = viewChild.required<ElementRef<HTMLElement>>('linkTrigger');
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <input #outside aria-label="Unrelated field" />

        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class FocusRestoreDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
    readonly outside = viewChild.required<ElementRef<HTMLInputElement>>('outside');
}

@Component({
    imports: [KbqDropdownModule, KbqSafeArea],
    template: `
        <button #triggerEl kbqSafeArea [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <input #outside aria-label="Unrelated field" />

        <kbq-dropdown #dropdown="kbqDropdown" [hasBackdrop]="hasBackdrop()">
            <button
                #nestedTrigger="kbqDropdownTrigger"
                id="nested-trigger"
                kbq-dropdown-item
                kbqSafeArea
                [kbqDropdownTriggerFor]="nested"
            >
                Nested
            </button>
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>

        <kbq-dropdown #nested="kbqDropdown">
            <button id="nested-item" kbq-dropdown-item>Nested item</button>
        </kbq-dropdown>
    `
})
class SafeAreaDropdown {
    readonly trigger = viewChild.required('triggerEl', { read: KbqDropdownTrigger });
    readonly safeArea = viewChild.required('triggerEl', { read: KbqSafeArea });
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
    readonly outside = viewChild.required<ElementRef<HTMLInputElement>>('outside');
    readonly dropdown = viewChild.required<KbqDropdown>('dropdown');
    readonly nestedTrigger = viewChild.required<KbqDropdownTrigger>('nestedTrigger');

    readonly hasBackdrop = signal(false);
}

@Component({
    imports: [KbqDropdownModule, KbqSafeArea],
    template: `
        <button #triggerAEl kbqSafeArea [kbqDropdownTriggerFor]="dropdownA">A</button>
        <button #triggerBEl kbqSafeArea [kbqDropdownTriggerFor]="dropdownB">B</button>

        <kbq-dropdown #dropdownA="kbqDropdown">
            <button kbq-dropdown-item>A item</button>
        </kbq-dropdown>
        <kbq-dropdown #dropdownB="kbqDropdown">
            <button id="peer-b-item" kbq-dropdown-item>B item</button>
        </kbq-dropdown>
    `
})
class SafeAreaPeerDropdowns {
    readonly triggerAEl = viewChild.required<ElementRef<HTMLElement>>('triggerAEl');
    readonly triggerBEl = viewChild.required<ElementRef<HTMLElement>>('triggerBEl');
    readonly safeAreaA = viewChild.required('triggerAEl', { read: KbqSafeArea });

    readonly itemB = () => document.getElementById('peer-b-item');
}

@Component({
    imports: [KbqDropdownModule, KbqSafeArea],
    template: `
        <button #triggerEl disabled kbqSafeArea [kbqDropdownTriggerFor]="dropdown">Disabled</button>

        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class SafeAreaDisabledAnchor {
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        @for (label of triggers; track label) {
            <button [kbqDropdownTriggerFor]="dropdown">{{ label }}</button>
        }

        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class SharedPanelDropdown {
    readonly dropdown = viewChild.required(KbqDropdown);
    readonly triggerList = viewChildren(KbqDropdownTrigger);

    triggers: string[] = ['One', 'Two', 'Three'];
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch>
                <input kbqInput aria-label="Search" [formControl]="control" />
            </kbq-form-field>
            <button kbq-dropdown-item>Item</button>
            <button kbq-dropdown-item disabled>Disabled</button>
        </kbq-dropdown>
    `
})
class AccessibleSearchDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
}

@Component({
    imports: [KbqDropdownModule, KbqFormFieldModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <kbq-form-field kbqDropdownSearch>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class UnnamedSearchDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    readonly control = new FormControl('');
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <div kbq-dropdown-item role="menuitem" (click)="primaryClick()">Owns its own semantics</div>
        </kbq-dropdown>
    `
})
class RoleOwningItemDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    primaryClick = vi.fn();
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <div kbq-dropdown-item role="button" (click)="primaryClick()">Accessible non-interactive host</div>
        </kbq-dropdown>
    `
})
class RoleButtonItemDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);

    primaryClick = vi.fn();
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <button #triggerEl [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown #dropdown="kbqDropdown" class="transferred" [class.kept-by-binding]="true">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class HostClassDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
}

@Component({
    imports: [KbqDropdownModule, KbqIconModule],
    template: `
        <button
            type="button"
            kbq-icon-button="kbq-gear_16"
            color="theme"
            aria-label="Open menu"
            [kbqDropdownTriggerFor]="dropdown"
        ></button>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class IconButtonDropdown {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
}

@Component({
    imports: [KbqDropdownModule],
    template: `
        <span
            #triggerEl
            [kbqDropdownTriggerAutoFocus]="autoFocus"
            [kbqDropdownTriggerFor]="dropdown"
            [kbqDropdownTriggerOrigin]="origin"
        ></span>

        <kbq-dropdown
            #dropdown="kbqDropdown"
            [activeDescendantNavigation]="activeDescendantNavigation"
            [panelWidth]="panelWidth"
        >
            <button kbq-dropdown-item>Item</button>
            <button kbq-dropdown-item>Other item</button>
        </kbq-dropdown>
    `
})
class DropdownOrigin {
    readonly trigger = viewChild.required(KbqDropdownTrigger);
    readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('triggerEl');
    readonly dropdown = viewChild.required(KbqDropdown);

    activeDescendantNavigation = false;
    autoFocus = true;
    origin: KbqOverlayOrigin | null = null;
    panelWidth: KbqPanelWidth = null;
}

@Component({
    imports: [KbqDropdownModule, KbqOverlayLayer],
    template: `
        <div kbqOverlayLayer>
            <button #insideTrigger="kbqDropdownTrigger" [kbqDropdownTriggerFor]="inside">Inside</button>
        </div>
        <button #outsideTrigger="kbqDropdownTrigger" [kbqDropdownTriggerFor]="outside">Outside</button>

        <kbq-dropdown #inside="kbqDropdown">
            <button
                #nestedTrigger="kbqDropdownTrigger"
                id="inside-item"
                kbq-dropdown-item
                [kbqDropdownTriggerFor]="nested"
            >
                Nested
            </button>
        </kbq-dropdown>

        <kbq-dropdown #nested="kbqDropdown">
            <button id="nested-item" kbq-dropdown-item>Nested item</button>
        </kbq-dropdown>

        <kbq-dropdown #outside="kbqDropdown">
            <button id="outside-item" kbq-dropdown-item>Outside item</button>
        </kbq-dropdown>
    `
})
class DropdownInOverlayLayer {
    readonly insideTrigger = viewChild.required<KbqDropdownTrigger>('insideTrigger');
    readonly nestedTrigger = viewChild.required<KbqDropdownTrigger>('nestedTrigger');
    readonly outsideTrigger = viewChild.required<KbqDropdownTrigger>('outsideTrigger');
}
