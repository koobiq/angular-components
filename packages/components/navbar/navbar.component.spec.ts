import { FocusMonitor } from '@angular/cdk/a11y';
import {
    DOWN_ARROW,
    ENTER,
    ESCAPE,
    LEFT_ARROW,
    NUMPAD_DIVIDE,
    RIGHT_ARROW,
    SLASH,
    SPACE,
    TAB
} from '@angular/cdk/keycodes';
import { ContentObserver } from '@angular/cdk/observers';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, type DebugElement, effect, ElementRef, forwardRef, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { type Observable, Subject } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    enUSLocaleData,
    KBQ_ANIMATIONS_CONFIG,
    KBQ_LOCALE_SERVICE,
    KbqLocaleService,
    KbqOverlayLayer,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqDropdownModule, KbqDropdownTrigger } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqToolTipModule, KbqTooltipTrigger } from '@koobiq/components/tooltip';
import {
    KBQ_NAVBAR_DEFAULT_LOCALE_CONFIGURATION,
    KBQ_NAVBAR_ITEM_TRIGGER,
    KBQ_NAVBAR_LOCALE_CONFIGURATION,
    KbqNavbar,
    KbqNavbarBrand,
    KbqNavbarContainer,
    KbqNavbarDivider,
    KbqNavbarFocusableItem,
    KbqNavbarItem,
    type KbqNavbarItemTrigger,
    kbqNavbarLocaleConfigurationProvider,
    KbqNavbarModule,
    KbqNavbarRectangleElement,
    KbqNavbarTitle,
    KbqNavbarToggle,
    KbqVerticalNavbar
} from './index';

const LONG_TITLE_CLASS = 'kbq-navbar-brand_long-title';

/** Matches `KbqNavbarBrand`'s own debounce window. */
const LONG_TITLE_DEBOUNCE_MS = 100;

/** Matches `KbqNavbar`'s own resize debounce window. */
const RESIZE_DEBOUNCE_MS = 100;

/** `dispatchKeyboardEvent` cannot carry modifiers, and the shortcut is defined by `Ctrl` plus the key code. */
const dispatchGlobalShortcut = (keyCode: number): void => {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ctrlKey: true });

    Object.defineProperty(event, 'keyCode', { get: () => keyCode });

    window.dispatchEvent(event);
};

/** A primary-button click. CDK reads a `mousedown` with `buttons` or `detail` of 0 as a screen reader's. */
const clickWithMouse = (element: HTMLElement): void => {
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, buttons: 1, detail: 1 }));
    element.focus();
    element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, detail: 1 }));
    element.click();
};

const focusableItemElements = (fixture: ComponentFixture<unknown>): HTMLElement[] =>
    fixture.debugElement.queryAll(By.directive(KbqNavbarFocusableItem)).map(({ nativeElement }) => nativeElement);

/**
 * jsdom performs no layout, so every geometry property reads as 0. These stubs stand in for the browser's
 * answer to "does the text fit?". Defined as getters so a test can observe *when* they are read.
 */
const setTextMetrics = (
    el: HTMLElement,
    metrics: Partial<Record<'scrollWidth' | 'clientWidth' | 'scrollHeight' | 'clientHeight', number>>
): void => {
    Object.entries(metrics).forEach(([key, value]) => {
        Object.defineProperty(el, key, { configurable: true, get: () => value });
    });
};

/** Minimal `SharedResizeObserver` stand-in: the real one never emits in jsdom (ResizeObserver is a no-op stub). */
class MockNavbarBrandResizeObserver {
    private readonly subjects = new Map<Element, Subject<ResizeObserverEntry[]>>();

    observe(target: Element): Observable<ResizeObserverEntry[]> {
        let subject = this.subjects.get(target);

        if (!subject) {
            subject = new Subject<ResizeObserverEntry[]>();
            this.subjects.set(target, subject);
        }

        return subject.asObservable();
    }

    emit(target: Element): void {
        this.subjects.get(target)?.next([]);
    }
}

describe('KbqNavbar', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        TestBed.configureTestingModule({
            imports: [
                KbqNavbarModule,
                KbqIconModule,
                TestApp,
                TestItemApp,
                TestNestedButtonApp,
                TestBoundTabIndexApp,
                TestItemSuffixApp,
                TestTitleApp,
                TestVerticalApp,
                TestVerticalItemTitleApp,
                TestVerticalBentoApp,
                TestBrandApp,
                TestBrandLongTitleApp,
                TestBrandHorizontalApp,
                TestNonAnchorBrandApp,
                TestDisabledBrandApp,
                TestTwoVerticalNavbarsApp,
                TestVerticalDropdownApp,
                TestExternalConfigApp,
                TestCollapseApp,
                TestTwoContainersApp,
                TestMoreApp,
                TestTooltipApp,
                TestTooltipSelectorApp,
                TestNestedTooltipDefaultsApp,
                TestDropdownTooltipApp,
                TestVerticalDrivenByEffectApp
            ]
        }).compileComponents();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('collapsed elements should have title', async () => {
        const fixture = TestBed.createComponent(TestApp);

        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        const collapsableItems = fixture.debugElement
            .queryAll(By.directive(KbqNavbarItem))
            .map((item) => item.componentInstance as KbqNavbarItem)
            .filter((item) => item.title() && item.collapsable());

        collapsableItems.forEach((item) => (item.collapsed = true));

        fixture.detectChanges();

        const collapsedItems = collapsableItems.filter((item) => item.isCollapsed());

        expect(collapsedItems.length).toBeGreaterThan(0);
        expect(collapsedItems.every((item) => !!item.titleText && item.tooltip.content === item.titleText)).toBe(true);
    });

    it('items should allow click if not disable', () => {
        const fixture = TestBed.createComponent(TestApp);
        const testComponent = fixture.debugElement.componentInstance;

        testComponent.counter = 0;

        fixture.detectChanges();

        const notDisabledItem = fixture.debugElement.query(By.css('.kbq-navbar-item:not(.kbq-disabled)'));

        notDisabledItem.nativeElement.click();

        fixture.detectChanges();

        expect(testComponent.counter).toBe(1);
    });

    it('items should not allow click if disable', () => {
        const fixture = TestBed.createComponent(TestApp);
        const testComponent = fixture.debugElement.componentInstance;

        fixture.detectChanges();

        const disabledItem = fixture.debugElement.query(By.css('.kbq-navbar-item.kbq-disabled'));

        expect(testComponent.counter).toBe(0);

        disabledItem.nativeElement.click();
        fixture.detectChanges();

        expect(testComponent.counter).toBe(0);
    });

    describe('KbqNavbarContainer', () => {
        it('should have kbq-navbar-container class on host element', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            const container = fixture.debugElement.query(By.directive(KbqNavbarContainer));

            expect(container.nativeElement.classList).toContain('kbq-navbar-container');
        });
    });

    describe('KbqNavbar host', () => {
        it('should have kbq-navbar class', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar));

            expect(navbar.nativeElement.classList).toContain('kbq-navbar');
        });

        it('tabIndex should be 0 by default', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar));

            expect(navbar.nativeElement.getAttribute('tabindex')).toBe('0');
        });

        it('TAB key should take the host out of the tab order until the next macrotask', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarEl: HTMLElement = fixture.debugElement.query(By.directive(KbqNavbar)).nativeElement;

            dispatchKeyboardEvent(navbarEl, 'keydown', TAB, navbarEl);

            expect(navbarEl.getAttribute('tabindex')).toBe('-1');

            fixture.detectChanges();

            expect(navbarEl.getAttribute('tabindex')).toBe('-1');

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(navbarEl.getAttribute('tabindex')).toBe('0');
        });

        it('TAB key should restore a bound tabIndex without writing it', async () => {
            const fixture = TestBed.createComponent(TestBoundTabIndexApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            fixture.componentInstance.tabIndex = 3;
            fixture.detectChanges();

            const navbarEl: HTMLElement = fixture.debugElement.query(By.directive(KbqNavbar)).nativeElement;

            dispatchKeyboardEvent(navbarEl, 'keydown', TAB, navbarEl);
            fixture.detectChanges();

            expect(navbarEl.getAttribute('tabindex')).toBe('-1');

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(navbarEl.getAttribute('tabindex')).toBe('3');
            expect(fixture.componentInstance.tabIndex).toBe(3);
            expect(fixture.componentInstance.tabIndexChanges).toEqual([]);
        });

        it('repeated TAB key presses should not register a destroy callback each', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarDebugEl = fixture.debugElement.query(By.directive(KbqNavbar));
            const onDestroy = vi.spyOn((navbarDebugEl.componentInstance as KbqNavbar)['destroyRef'], 'onDestroy');

            for (let i = 0; i < 3; i++) {
                dispatchKeyboardEvent(navbarDebugEl.nativeElement, 'keydown', TAB, navbarDebugEl.nativeElement);
                await vi.advanceTimersByTimeAsync(0);
            }

            expect(onDestroy).not.toHaveBeenCalled();
        });

        it('repeated TAB key presses should keep one pending restore', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;
            const timers = vi.getTimerCount();

            navbar.keyManager.tabOut.next();
            navbar.keyManager.tabOut.next();
            navbar.keyManager.tabOut.next();

            expect(vi.getTimerCount()).toBe(timers + 1);
        });

        it('a navbar without items should stay out of the tab order and leave a bound tabIndex alone', async () => {
            const fixture = TestBed.createComponent(TestBoundTabIndexApp);

            fixture.componentInstance.showItem = false;
            fixture.componentInstance.tabIndex = 3;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarEl: HTMLElement = fixture.debugElement.query(By.directive(KbqNavbar)).nativeElement;

            expect(navbarEl.getAttribute('tabindex')).toBe('-1');

            fixture.componentInstance.showItem = true;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(navbarEl.getAttribute('tabindex')).toBe('3');
            expect(fixture.componentInstance.tabIndex).toBe(3);
            expect(fixture.componentInstance.tabIndexChanges).toEqual([]);
        });

        it('a pending tab order restore should not touch a destroyed navbar', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarEl: HTMLElement = fixture.debugElement.query(By.directive(KbqNavbar)).nativeElement;

            dispatchKeyboardEvent(navbarEl, 'keydown', TAB, navbarEl);
            fixture.destroy();
            await vi.advanceTimersByTimeAsync(0);

            expect(navbarEl.getAttribute('tabindex')).toBe('-1');
        });

        it('RIGHT_ARROW key should pass event to keyManager', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarDebugEl = fixture.debugElement.query(By.directive(KbqNavbar));
            const navbarInstance = navbarDebugEl.componentInstance as KbqNavbar;
            const spy = vi.spyOn(navbarInstance.keyManager, 'onKeydown');

            dispatchKeyboardEvent(navbarDebugEl.nativeElement, 'keydown', RIGHT_ARROW, navbarDebugEl.nativeElement);

            expect(spy).toHaveBeenCalled();
        });

        it('LEFT_ARROW key should pass event to keyManager', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarDebugEl = fixture.debugElement.query(By.directive(KbqNavbar));
            const navbarInstance = navbarDebugEl.componentInstance as KbqNavbar;
            const spy = vi.spyOn(navbarInstance.keyManager, 'onKeydown');

            dispatchKeyboardEvent(navbarDebugEl.nativeElement, 'keydown', LEFT_ARROW, navbarDebugEl.nativeElement);

            expect(spy).toHaveBeenCalled();
        });
    });

    describe('KbqNavbarItem', () => {
        it('should have kbq-navbar-item_with-title class when title is present', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const itemWithTitle = fixture.debugElement.query(By.css('kbq-navbar-item.kbq-navbar-item_with-title'));

            expect(itemWithTitle).toBeTruthy();
        });

        it('should not have kbq-navbar-item_with-title class for icon-only item', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const iconOnlyItem = fixture.debugElement.query(By.css('kbq-navbar-item:not(.kbq-navbar-item_with-title)'));

            expect(iconOnlyItem).toBeTruthy();
        });

        it('collapsedText input should override titleText', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            fixture.componentInstance.collapsedText = 'Custom Tooltip';
            fixture.detectChanges();

            const item = fixture.debugElement.query(By.directive(KbqNavbarItem)).componentInstance as KbqNavbarItem;

            expect(item.titleText).toBe('Custom Tooltip');
        });

        it('collapsable should be true by default', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const item = fixture.debugElement.query(By.directive(KbqNavbarItem)).componentInstance as KbqNavbarItem;

            expect(item.collapsable()).toBe(true);
        });

        it('a non-collapsable item keeps its title when the navbar runs out of room', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.componentInstance.collapsable = false;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;
            const item = fixture.debugElement.query(By.directive(KbqNavbarItem)).componentInstance as KbqNavbarItem;

            // Far more content than room: every collapsable item would be collapsed.
            stubNavbarWidths(fixture.debugElement, { navbar: 100, item: 400 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            expect(item.isCollapsed()).toBe(false);
        });

        it('should not have kbq-navbar-item_collapsed class by default', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const itemDebugEl = fixture.debugElement.query(By.directive(KbqNavbarItem));

            expect(itemDebugEl.nativeElement.classList).not.toContain('kbq-navbar-item_collapsed');
        });

        it('should toggle kbq-navbar-item_collapsed class when collapsed changes', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const itemDebugEl = fixture.debugElement.query(By.directive(KbqNavbarItem));
            const item = itemDebugEl.componentInstance as KbqNavbarItem;

            item.collapsed = true;
            fixture.detectChanges();

            expect(itemDebugEl.nativeElement.classList).toContain('kbq-navbar-item_collapsed');

            item.collapsed = false;
            fixture.detectChanges();

            expect(itemDebugEl.nativeElement.classList).not.toContain('kbq-navbar-item_collapsed');
        });

        it('kbqTooltipDisabled should win over the automatic suppression', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.componentInstance.tooltipDisabled = false;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const item = fixture.debugElement.query(By.directive(KbqNavbarItem)).componentInstance as KbqNavbarItem;

            // Expanded and not clipped: the item would suppress its own tooltip without the explicit input.
            expect(item.isCollapsed()).toBe(false);
            expect(item.tooltip.disabled).toBe(false);
        });

        it('should enable the tooltip only while the title cannot be read from the item', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const item = fixture.debugElement.query(By.directive(KbqNavbarItem)).componentInstance as KbqNavbarItem;

            expect(item.tooltip.disabled).toBe(true);

            item.collapsed = true;
            fixture.detectChanges();

            expect(item.tooltip.disabled).toBe(false);
        });

        describe('collapsible width', () => {
            let expandedWidth: number;

            const createItem = async () => {
                const fixture = TestBed.createComponent(TestItemApp);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                const itemDebugEl = fixture.debugElement.query(By.directive(KbqNavbarItem));
                const host = itemDebugEl.nativeElement as HTMLElement;

                expandedWidth = 172;

                // jsdom performs no layout: the item gets a box, and its width follows whichever presentation the
                // class selects when read.
                host.getClientRects = () => ({ length: 1 }) as DOMRectList;
                itemDebugEl.injector.get(KbqNavbarRectangleElement).getOuterElementWidth = () =>
                    host.classList.contains('kbq-navbar-item_collapsed') ? 48 : expandedWidth;

                return { fixture, host, item: itemDebugEl.componentInstance as KbqNavbarItem };
            };

            it('should measure the width an item frees by collapsing from both presentations', async () => {
                const { host, item } = await createItem();

                item.measureWidths();

                expect(item.getCollapsibleWidth()).toBe(124);
                expect(host.classList).not.toContain('kbq-navbar-item_collapsed');
            });

            // Toggled back from collapsed, an item would not render its dropdown chevron and report less.
            it('should keep the expanded width seen before the item collapsed', async () => {
                const { fixture, host, item } = await createItem();

                item.measureWidths();
                item.collapsed = true;
                fixture.detectChanges();
                expandedWidth = 150;
                item.measureWidths();

                expect(item.getCollapsibleWidth()).toBe(124);
                expect(host.classList).toContain('kbq-navbar-item_collapsed');
            });

            it('should not record widths while the item is hidden', async () => {
                const { host, item } = await createItem();
                const getClientRects = host.getClientRects;

                host.getClientRects = () => ({ length: 0 }) as DOMRectList;
                item.measureWidths();

                expect(item.getCollapsibleWidth()).toBe(0);

                host.getClientRects = getClientRects;
                item.measureWidths();

                expect(item.getCollapsibleWidth()).toBe(124);
            });
        });
    });

    describe('KbqNavbarItemSuffix', () => {
        const createFixture = async (): Promise<ComponentFixture<TestItemSuffixApp>> => {
            const fixture = TestBed.createComponent(TestItemSuffixApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            return fixture;
        };

        const getItem = (fixture: ComponentFixture<TestItemSuffixApp>, id: string): DebugElement =>
            fixture.debugElement.query(By.css(`#${id}`));

        it('should project the suffix after the title', async () => {
            const item = getItem(await createFixture(), 'suffix-only').nativeElement as HTMLElement;
            const [title, suffix] = Array.from(item.querySelector('.kbq-navbar-item__container')!.children);

            expect(title.classList).toContain('kbq-navbar-item__title');
            expect(suffix.classList).toContain('kbq-navbar-item-suffix');
            expect(Array.from(item.children).some((child) => child.classList.contains('kbq-icon'))).toBe(false);
        });

        it('should keep an icon without kbqNavbarItemSuffix before the title', async () => {
            const item = getItem(await createFixture(), 'unmarked').nativeElement as HTMLElement;
            const [icon, container] = Array.from(item.children);

            expect(icon.classList).toContain('kbq-icon');
            expect(container.classList).toContain('kbq-navbar-item__container');
        });

        it('an item whose only icon is a suffix should not collapse', async () => {
            const fixture = await createFixture();
            const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;

            // Far more content than room: every collapsable item would be collapsed.
            stubNavbarWidths(fixture.debugElement, { navbar: 100, item: 400 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            const isCollapsed = (id: string) => (getItem(fixture, id).componentInstance as KbqNavbarItem).isCollapsed();

            expect(isCollapsed('suffix-only')).toBe(false);
            expect(isCollapsed('wrapped-suffix')).toBe(false);
            expect(isCollapsed('leading-and-suffix')).toBe(true);
        });
    });

    describe('KbqNavbarItemContent', () => {
        const createFixture = async (): Promise<ComponentFixture<TestItemCustomContentApp>> => {
            const fixture = TestBed.createComponent(TestItemCustomContentApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            return fixture;
        };

        const getItem = (fixture: ComponentFixture<TestItemCustomContentApp>, id: string): DebugElement =>
            fixture.debugElement.query(By.css(`#${id}`));

        it('should project marked content into the leading slot, before the title', async () => {
            const item = getItem(await createFixture(), 'marked').nativeElement as HTMLElement;
            const [content, container] = Array.from(item.children);

            expect(content.classList).toContain('kbq-navbar-item-content');
            expect(container.classList).toContain('kbq-navbar-item__container');
        });

        it('should project content without the marker after the title', async () => {
            const item = getItem(await createFixture(), 'unmarked').nativeElement as HTMLElement;
            const last = item.children[item.children.length - 1];

            expect(last.classList).toContain('custom-content-logo');
            expect(Array.from(item.children).some((child) => child.classList.contains('kbq-navbar-item-content'))).toBe(
                false
            );
        });

        it('should keep the content visible when the item collapses', async () => {
            const fixture = await createFixture();

            (getItem(fixture, 'marked').componentInstance as KbqNavbarItem).collapsed = true;
            fixture.detectChanges();

            const item = getItem(fixture, 'marked').nativeElement as HTMLElement;
            const content = item.querySelector('.kbq-navbar-item-content')!;

            // The collapsed presentation hides the title container; the content is not a part of it and stays.
            expect(item.classList).toContain('kbq-navbar-item_collapsed');
            expect(content).not.toBeNull();
            expect(content.closest('.kbq-navbar-item__container')).toBeNull();
        });
    });

    describe('KBQ_NAVBAR_ITEM_TRIGGER', () => {
        const createFixture = async (): Promise<ComponentFixture<TestItemCustomTriggerApp>> => {
            const fixture = TestBed.createComponent(TestItemCustomTriggerApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            return fixture;
        };

        const getItem = (fixture: ComponentFixture<TestItemCustomTriggerApp>) =>
            fixture.debugElement.query(By.css('#custom-trigger'));

        const getTrigger = (fixture: ComponentFixture<TestItemCustomTriggerApp>) =>
            fixture.debugElement.query(By.directive(TestNavbarCustomTriggerComponent)).componentInstance;

        it('should recognize a custom component as the nested element of the item', async () => {
            const fixture = await createFixture();

            expect((getItem(fixture).componentInstance as KbqNavbarItem).navbarFocusableItem.nestedElement).toBe(
                getTrigger(fixture)
            );
            expect(getItem(fixture).nativeElement.classList).toContain('kbq-navbar-item_has-nested');
        });

        it('should not treat the item as a button, so Enter and Space do not synthesize a click', async () => {
            const element: HTMLElement = getItem(await createFixture()).nativeElement;

            expect(element.getAttribute('role')).toBeNull();

            const clicked = vi.fn();

            element.addEventListener('click', clicked);

            dispatchKeyboardEvent(element, 'keydown', ENTER);
            dispatchKeyboardEvent(element, 'keydown', SPACE);

            expect(clicked).not.toHaveBeenCalled();
        });

        it('should forward keyboard focus into the custom component', async () => {
            const fixture = await createFixture();

            (getItem(fixture).componentInstance as KbqNavbarItem).navbarFocusableItem.focus('keyboard');

            expect(getTrigger(fixture).focusViaKeyboard).toHaveBeenCalled();
        });

        it('should paint the keyboard focus ring while the custom component holds keyboard focus', async () => {
            const fixture = await createFixture();
            const item: HTMLElement = getItem(fixture).nativeElement;
            const focusableItem = (getItem(fixture).componentInstance as KbqNavbarItem).navbarFocusableItem;

            focusableItem.focus('keyboard');

            expect(item.classList).toContain('kbq-navbar-item_keyboard-focused');

            // The item hands the focus to the component: the focusout that follows stays inside the item.
            item.dispatchEvent(
                new FocusEvent('focusout', { bubbles: true, relatedTarget: item.querySelector('button') })
            );

            expect(item.classList).toContain('kbq-navbar-item_keyboard-focused');

            item.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));

            expect(item.classList).not.toContain('kbq-navbar-item_keyboard-focused');
        });

        it('should not paint the keyboard focus ring for pointer focus', async () => {
            const fixture = await createFixture();
            const item: HTMLElement = getItem(fixture).nativeElement;

            (getItem(fixture).componentInstance as KbqNavbarItem).navbarFocusableItem.focus('mouse');

            expect(item.classList).not.toContain('kbq-navbar-item_keyboard-focused');
        });

        it('should not emit blur while the custom component holds focus', async () => {
            const fixture = await createFixture();
            const focusableItem = (getItem(fixture).componentInstance as KbqNavbarItem).navbarFocusableItem;
            const onBlur = vi.fn();

            focusableItem.onBlur.subscribe(onBlur);
            getTrigger(fixture).hasFocus = true;

            focusableItem.blur();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(onBlur).not.toHaveBeenCalled();
        });

        it('should not move pointer focus into the custom component', async () => {
            const fixture = await createFixture();

            (getItem(fixture).componentInstance as KbqNavbarItem).navbarFocusableItem.focus('mouse');

            expect(getTrigger(fixture).focus).not.toHaveBeenCalled();
            expect(getTrigger(fixture).focusViaKeyboard).not.toHaveBeenCalled();
        });
    });

    describe('owned tooltip', () => {
        const getOwnedTooltips = (fixture: ComponentFixture<TestTooltipApp>): KbqTooltipTrigger[] => {
            const owners = [
                ...fixture.debugElement.queryAll(By.directive(KbqNavbarBrand)),
                ...queryNavbarItems(fixture.debugElement)
            ];

            return owners.map(({ componentInstance }) => (componentInstance as KbqNavbarBrand | KbqNavbarItem).tooltip);
        };

        it('should bind [tooltipText] to the owned tooltip when the tooltip directive is imported too', async () => {
            const fixture = TestBed.createComponent(TestTooltipApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getOwnedTooltips(fixture).map(({ content }) => content)).toEqual([
                'Brand',
                'Notifications',
                'Settings'
            ]);
            expect(fixture.debugElement.query(By.css('#plain')).injector.get(KbqTooltipTrigger).content).toBe('Plain');
        });

        it('should not suppress the tooltip of an item or brand without a title', async () => {
            const fixture = TestBed.createComponent(TestTooltipApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getOwnedTooltips(fixture).map(({ disabled }) => disabled)).toEqual([false, false, false]);
        });

        it('should keep [tooltipText] of an item or brand without a title while it is collapsed', async () => {
            const fixture = TestBed.createComponent(TestTooltipApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            for (const { injector } of fixture.debugElement.queryAll(By.directive(KbqNavbarRectangleElement))) {
                injector.get(KbqNavbarRectangleElement).collapsed = true;
            }

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getOwnedTooltips(fixture).map(({ content }) => content)).toEqual([
                'Brand',
                'Notifications',
                'Settings'
            ]);
        });

        // This is why the input is re-exposed as `tooltipText`: `kbqTooltip` is the tooltip directive's selector,
        // so on a host that already owns a tooltip it matches the same directive twice.
        it('should reject the tooltip selector written on a navbar host', () => {
            expect(() => TestBed.createComponent(TestTooltipSelectorApp)).toThrow(/NG0309/);
        });
    });

    describe('navbar tooltip defaults', () => {
        const nestedTrigger = (fixture: ComponentFixture<TestNestedTooltipDefaultsApp>, selector: string) =>
            fixture.debugElement.query(By.css(selector)).injector.get(KbqTooltipTrigger);

        const panelClasses = (trigger: KbqTooltipTrigger) => trigger.createOverlay().getConfig().panelClass;

        it('should inherit the navbar tooltip defaults in both orientations', () => {
            const fixture = TestBed.createComponent(TestNestedTooltipDefaultsApp);

            fixture.detectChanges();

            const horizontal = nestedTrigger(fixture, '#nested-horizontal');
            const vertical = nestedTrigger(fixture, '#nested-vertical');
            const toggle = fixture.debugElement.query(By.directive(KbqNavbarToggle)).injector.get(KbqTooltipTrigger);

            for (const trigger of [horizontal, vertical, toggle]) {
                expect(trigger.offset).toBe(0);
                expect(panelClasses(trigger)).toContain('kbq-tooltip-panel_horizontal-navbar');
            }
        });

        it('should prefer an explicit nested tooltip offset and restore the inherited default', () => {
            const fixture = TestBed.createComponent(TestNestedTooltipDefaultsApp);

            fixture.componentInstance.horizontalOffset = 24;
            fixture.componentInstance.verticalOffset = 24;
            fixture.detectChanges();

            expect(nestedTrigger(fixture, '#nested-horizontal').offset).toBe(24);
            expect(nestedTrigger(fixture, '#nested-vertical').offset).toBe(24);

            fixture.componentInstance.horizontalOffset = undefined;
            fixture.componentInstance.verticalOffset = undefined;
            fixture.detectChanges();

            expect(nestedTrigger(fixture, '#nested-horizontal').offset).toBe(0);
            expect(nestedTrigger(fixture, '#nested-vertical').offset).toBe(0);
        });

        it('should keep the owned tooltip defaults on an item without a navbar root', () => {
            const fixture = TestBed.createComponent(TestNestedTooltipDefaultsApp);

            fixture.detectChanges();

            const item = fixture.debugElement.query(By.css('#standalone-item')).componentInstance as KbqNavbarItem;

            expect(item.tooltip.offset).toBe(0);
            expect(panelClasses(item.tooltip)).toContain('kbq-tooltip-panel_horizontal-navbar');
        });
    });

    describe('tooltip of a navbar item with a dropdown', () => {
        const overlayContainer = () => TestBed.inject(OverlayContainer).getContainerElement();

        /** `KbqTooltipTrigger` default enter delay (400 ms) plus a buffer for the deferred show. */
        const tooltipEnterDelay = 410;

        /**
         * Hovers the trigger, then waits for the enter delay and the deferred reposition the show schedules.
         * With all timers faked `whenStable()` hangs on the zoneless scheduler, so the wait is virtual.
         */
        const hoverTooltip = async (fixture: ComponentFixture<TestDropdownTooltipApp>, element: HTMLElement) => {
            dispatchMouseEvent(element, 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(tooltipEnterDelay);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();
        };

        it('should hide the tooltip while the item dropdown is open', async () => {
            const fixture = TestBed.createComponent(TestDropdownTooltipApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const element = fixture.debugElement.query(By.directive(KbqDropdownTrigger)).nativeElement as HTMLElement;
            const trigger = fixture.componentInstance.verticalTrigger();

            expect(element.classList.contains('kbq-navbar-item_collapsed')).toBe(true);
            await hoverTooltip(fixture, element);
            expect(overlayContainer().querySelector('.kbq-tooltip_visible')?.textContent).toContain('All apps');

            trigger.open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(trigger.opened).toBe(true);
            expect(overlayContainer().querySelector('.kbq-tooltip_visible')).toBeNull();

            dispatchMouseEvent(element, 'mouseleave', 100, 100);
            fixture.detectChanges();
            await hoverTooltip(fixture, element);

            expect(trigger.opened).toBe(true);
            expect(overlayContainer().querySelector('.kbq-tooltip')).toBeNull();
        });

        it('should show the tooltip again once the item dropdown has closed', async () => {
            const fixture = TestBed.createComponent(TestDropdownTooltipApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const horizontal = fixture.componentInstance.horizontalTrigger();
            const element = fixture.debugElement.queryAll(By.directive(KbqDropdownTrigger))[1]!
                .nativeElement as HTMLElement;

            horizontal.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            await hoverTooltip(fixture, element);

            expect(overlayContainer().textContent).not.toContain('All apps');

            dispatchKeyboardEvent(overlayContainer().querySelector('.kbq-dropdown__panel')!, 'keydown', ESCAPE);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // The mute survives the pointer staying on the host across the close; it lifts with a leave-return.
            await hoverTooltip(fixture, element);

            expect(overlayContainer().textContent).not.toContain('All apps');

            dispatchMouseEvent(element, 'mouseleave');
            fixture.detectChanges();

            await hoverTooltip(fixture, element);

            expect(overlayContainer().querySelector('.kbq-tooltip_visible')?.textContent).toContain('All apps');
        });
    });

    describe('KbqNavbarItem dropdown overrides', () => {
        /**
         * `kbq-navbar-item` positions the panel it was handed rather than binding to it, which is why
         * these four members are `model()`s. A read-only input would make the writes compile errors; a
         * write in the wrong lifecycle slot would silently no-op, which nothing else here would catch.
         */
        it('a vertical navbar item should re-position the dropdown it triggers', async () => {
            const fixture = TestBed.createComponent(TestVerticalDropdownApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const trigger = fixture.debugElement
                .query(By.directive(KbqDropdownTrigger))
                .injector.get(KbqDropdownTrigger);
            const panel = trigger.dropdown();

            expect(panel.overlapTriggerX()).toBe(false);
            expect(panel.overlapTriggerY()).toBe(true);
            expect(trigger.offsetX()).toBe(-8);
        });

        it('a navbar item should stop the dropdown opening on Down Arrow', async () => {
            const fixture = TestBed.createComponent(TestVerticalDropdownApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const trigger = fixture.debugElement
                .query(By.directive(KbqDropdownTrigger))
                .injector.get(KbqDropdownTrigger);

            // Written in the item's constructor, so this also pins that the binding does not clobber it.
            expect(trigger.openByArrowDown()).toBe(false);
        });
    });

    describe('KbqNavbarItem clipped title', () => {
        let contentObserverSubject: Subject<MutationRecord[]>;

        beforeEach(() => {
            contentObserverSubject = new Subject<MutationRecord[]>();

            // Driven manually, so a test decides when a change is observed.
            TestBed.overrideProvider(ContentObserver, {
                useValue: { observe: () => contentObserverSubject.asObservable() }
            });
        });

        /**
         * Stubs the geometry of the title. It has none until the item renders it into the document, nor while the
         * collapsed item hides it.
         */
        const setTitleMetrics = (
            fixture: ComponentFixture<TestVerticalItemTitleApp>,
            metrics: Record<'scrollWidth' | 'clientWidth', number>
        ): void => {
            const itemEl = fixture.debugElement.query(By.directive(KbqNavbarItem)).nativeElement as HTMLElement;
            const titleEl = fixture.componentInstance.title().nativeElement;
            const laidOut = () => titleEl.isConnected && !itemEl.classList.contains('kbq-collapsed');

            Object.entries(metrics).forEach(([key, value]) => {
                Object.defineProperty(titleEl, key, { configurable: true, get: () => (laidOut() ? value : 0) });
            });
        };

        const getItem = (fixture: ComponentFixture<TestVerticalItemTitleApp>): KbqNavbarItem =>
            fixture.debugElement.query(By.directive(KbqNavbarItem)).componentInstance;

        it('should enable the tooltip of a clipped title in a navbar that starts expanded', async () => {
            const fixture = TestBed.createComponent(TestVerticalItemTitleApp);

            setTitleMetrics(fixture, { scrollWidth: 300, clientWidth: 176 });
            fixture.componentInstance.expanded = true;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(getItem(fixture).tooltip.disabled).toBe(false);
            expect(getItem(fixture).tooltip.content).toBe('User Management and Access Control');
        });

        it('should enable the tooltip of a clipped title once the navbar is expanded', async () => {
            const fixture = TestBed.createComponent(TestVerticalItemTitleApp);

            setTitleMetrics(fixture, { scrollWidth: 300, clientWidth: 176 });
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            fixture.debugElement.query(By.directive(KbqNavbarToggle)).nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(getItem(fixture).isCollapsed()).toBe(false);
            expect(getItem(fixture).tooltip.disabled).toBe(false);
        });

        it('should re-measure the title when its text changes', async () => {
            const fixture = TestBed.createComponent(TestVerticalItemTitleApp);

            setTitleMetrics(fixture, { scrollWidth: 120, clientWidth: 176 });
            fixture.componentInstance.titleText = 'Users';
            fixture.componentInstance.expanded = true;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(getItem(fixture).tooltip.disabled).toBe(true);

            setTitleMetrics(fixture, { scrollWidth: 300, clientWidth: 176 });
            fixture.componentInstance.titleText = 'User Management and Access Control';
            fixture.detectChanges();
            contentObserverSubject.next([]);

            expect(getItem(fixture).tooltip.disabled).toBe(false);
            expect(getItem(fixture).tooltip.content).toBe('User Management and Access Control');
        });
    });

    describe('KbqNavbarBrand', () => {
        it('collapsedText input should override inner kbq-navbar-title in titleText', async () => {
            const fixture = TestBed.createComponent(TestBrandApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            fixture.componentInstance.collapsedText = 'Custom Tooltip';
            fixture.detectChanges();

            const brand = fixture.debugElement.query(By.directive(KbqNavbarBrand)).componentInstance as KbqNavbarBrand;

            expect(brand.titleText).toBe('Custom Tooltip');
        });

        it('titleText should fall back to inner kbq-navbar-title text when collapsedText is empty', async () => {
            const fixture = TestBed.createComponent(TestBrandApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const brand = fixture.debugElement.query(By.directive(KbqNavbarBrand)).componentInstance as KbqNavbarBrand;

            expect(brand.titleText).toBe('App Name');
        });

        it('tooltip content should update reactively when collapsedText changes while collapsed', async () => {
            const fixture = TestBed.createComponent(TestBrandApp);

            fixture.componentInstance.collapsedText = 'First';
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const brand = fixture.debugElement.query(By.directive(KbqNavbarBrand)).componentInstance as KbqNavbarBrand;

            expect(brand.collapsed()).toBe(true);
            expect(brand.tooltip.content).toBe('First');

            fixture.componentInstance.collapsedText = 'Updated';
            fixture.detectChanges();

            expect(brand.tooltip.content).toBe('Updated');
        });

        it('isLink should be true for an anchor brand and false otherwise', async () => {
            const anchorFixture = TestBed.createComponent(TestBrandApp);

            anchorFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const anchorBrand = anchorFixture.debugElement.query(By.directive(KbqNavbarBrand))
                .componentInstance as KbqNavbarBrand;

            expect(anchorBrand.isLink).toBe(true);

            const divFixture = TestBed.createComponent(TestNonAnchorBrandApp);

            divFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const divBrand = divFixture.debugElement.query(By.directive(KbqNavbarBrand))
                .componentInstance as KbqNavbarBrand;

            expect(divBrand.isLink).toBe(false);
        });

        it('should apply kbq-navbar-brand_link only to an anchor brand', async () => {
            const anchorFixture = TestBed.createComponent(TestBrandApp);

            anchorFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(anchorFixture.nativeElement.querySelector('.kbq-navbar-brand').classList).toContain(
                'kbq-navbar-brand_link'
            );

            const divFixture = TestBed.createComponent(TestNonAnchorBrandApp);

            divFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(divFixture.nativeElement.querySelector('.kbq-navbar-brand').classList).not.toContain(
                'kbq-navbar-brand_link'
            );
        });

        it('an anchor brand stays in the roving focus order', async () => {
            const fixture = TestBed.createComponent(TestBrandApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const focusableItem = fixture.debugElement
                .query(By.directive(KbqNavbarBrand))
                .injector.get(KbqNavbarFocusableItem);

            expect(focusableItem.disabled).toBe(false);
        });

        /**
         * The brand used to be disabled purely on `tagName !== 'A'`, which took a `<div kbq-navbar-brand>`
         * hosting a real button out of the roving focus order and announced it as disabled.
         */
        it('a non-anchor brand wrapping interactive content stays in the roving focus order', async () => {
            const fixture = TestBed.createComponent(TestNonAnchorBrandApp);

            fixture.componentInstance.withButton = true;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const focusableItem = fixture.debugElement
                .query(By.directive(KbqNavbarBrand))
                .injector.get(KbqNavbarFocusableItem);

            expect(focusableItem.disabled).toBe(false);
        });

        it('a purely decorative non-anchor brand is kept out of the roving focus order', async () => {
            const fixture = TestBed.createComponent(TestNonAnchorBrandApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const focusableItem = fixture.debugElement
                .query(By.directive(KbqNavbarBrand))
                .injector.get(KbqNavbarFocusableItem);

            expect(focusableItem.disabled).toBe(true);
        });

        it('a purely decorative brand is neither announced nor styled as disabled', async () => {
            const fixture = TestBed.createComponent(TestNonAnchorBrandApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const brandEl = fixture.nativeElement.querySelector('.kbq-navbar-brand') as HTMLElement;

            expect(brandEl.classList).not.toContain('kbq-disabled');
            expect(brandEl.hasAttribute('aria-disabled')).toBe(false);
        });

        it('a disabled brand swallows clicks, so its link is not followed', async () => {
            const fixture = TestBed.createComponent(TestDisabledBrandApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const click = new MouseEvent('click', { bubbles: true, cancelable: true });

            fixture.nativeElement.querySelector('.kbq-navbar-title').dispatchEvent(click);

            expect(click.defaultPrevented).toBe(true);
            expect(fixture.componentInstance.clicked).toBe(false);
        });
    });

    describe('KbqNavbarBrand automatic long title', () => {
        let resizeObserver: MockNavbarBrandResizeObserver;
        let contentObserverSubject: Subject<MutationRecord[]>;

        beforeEach(() => {
            resizeObserver = new MockNavbarBrandResizeObserver();
            contentObserverSubject = new Subject<MutationRecord[]>();

            TestBed.overrideProvider(SharedResizeObserver, { useValue: resizeObserver });
            // Driven manually, so a test decides when a change is observed.
            TestBed.overrideProvider(ContentObserver, {
                useValue: { observe: () => contentObserverSubject.asObservable() }
            });
        });

        /** Stubs the title's geometry before the first render, so the initial measurement already sees it. */
        const render = async (metrics: Parameters<typeof setTextMetrics>[1]) => {
            const fixture = TestBed.createComponent(TestBrandLongTitleApp);
            const titleEl = fixture.nativeElement.querySelector('.kbq-navbar-title') as HTMLElement;

            setTextMetrics(titleEl, metrics);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const brandEl = fixture.nativeElement.querySelector('.kbq-navbar-brand') as HTMLElement;

            return { fixture, brandEl, titleEl };
        };

        it('should apply the long title class when the title does not fit into one line', async () => {
            const { brandEl } = await render({ scrollWidth: 300, clientWidth: 176 });

            expect(brandEl.classList).toContain(LONG_TITLE_CLASS);
        });

        it('should not apply the long title class when the title fits into one line', async () => {
            const { brandEl } = await render({ scrollWidth: 120, clientWidth: 176 });

            expect(brandEl.classList).not.toContain(LONG_TITLE_CLASS);
        });

        /**
         * The load-bearing invariant: the mode changes the font, so measuring in the applied state would feed
         * the result back into its own input and the mode would toggle forever. Every measurement must
         * therefore read the reference state, with the class removed - and must put it back.
         */
        it('should always measure with the long title class removed, and restore it afterwards', async () => {
            const classWhenMeasured: boolean[] = [];
            const fixture = TestBed.createComponent(TestBrandLongTitleApp);
            const titleEl = fixture.nativeElement.querySelector('.kbq-navbar-title') as HTMLElement;
            const brandEl = fixture.nativeElement.querySelector('.kbq-navbar-brand') as HTMLElement;
            let brandWidth = 240;

            setTextMetrics(titleEl, { clientWidth: 176 });
            Object.defineProperty(brandEl, 'clientWidth', { configurable: true, get: () => brandWidth });
            Object.defineProperty(titleEl, 'scrollWidth', {
                configurable: true,
                get: () => {
                    classWhenMeasured.push(brandEl.classList.contains(LONG_TITLE_CLASS));

                    return 300;
                }
            });

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(brandEl.classList).toContain(LONG_TITLE_CLASS);

            // Re-measure while the class is applied. A changed width is required to get past distinctUntilChanged.
            // Only the dedicated measurement in `measureNeedsLongTitle()` needs to read the unbiased
            // (class-removed) state, and it always runs first inside `updateAutoLongTitle()` - before the
            // tooltip-content refresh, which correctly reads the settled (class-applied) state afterwards.
            classWhenMeasured.length = 0;
            brandWidth = 300;
            resizeObserver.emit(brandEl);
            await vi.advanceTimersByTimeAsync(LONG_TITLE_DEBOUNCE_MS);
            fixture.detectChanges();

            expect(classWhenMeasured[0]).toBe(false);
            expect(brandEl.classList).toContain(LONG_TITLE_CLASS);
        });

        it('should re-measure when the title text changes', async () => {
            const { fixture, brandEl, titleEl } = await render({ scrollWidth: 120, clientWidth: 176 });

            expect(brandEl.classList).not.toContain(LONG_TITLE_CLASS);

            // The navbar has a fixed width, so a longer title resizes nothing - only the content observer
            // can notice it.
            setTextMetrics(titleEl, { scrollWidth: 300, clientWidth: 176 });
            fixture.componentInstance.titleText = 'A considerably longer application name';
            fixture.detectChanges();
            contentObserverSubject.next([]);
            await vi.advanceTimersByTimeAsync(LONG_TITLE_DEBOUNCE_MS);
            fixture.detectChanges();

            expect(brandEl.classList).toContain(LONG_TITLE_CLASS);
        });

        /** The brand wraps its title in a horizontal navbar too, where the title is capped at 154px. */
        it('should apply the long title class in a horizontal navbar', async () => {
            const fixture = TestBed.createComponent(TestBrandHorizontalApp);
            const titleEl = fixture.nativeElement.querySelector('.kbq-navbar-title') as HTMLElement;

            setTextMetrics(titleEl, { scrollWidth: 300, clientWidth: 154 });

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const brandEl = fixture.nativeElement.querySelector('.kbq-navbar-brand') as HTMLElement;

            expect(brandEl.classList).toContain(LONG_TITLE_CLASS);
        });

        it('should not apply the long title class in a horizontal navbar when the title fits', async () => {
            const fixture = TestBed.createComponent(TestBrandHorizontalApp);
            const titleEl = fixture.nativeElement.querySelector('.kbq-navbar-title') as HTMLElement;

            setTextMetrics(titleEl, { scrollWidth: 120, clientWidth: 154 });

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const brandEl = fixture.nativeElement.querySelector('.kbq-navbar-brand') as HTMLElement;

            expect(brandEl.classList).not.toContain(LONG_TITLE_CLASS);
        });

        it('hasCroppedText should be true for a title clamped vertically to two lines', async () => {
            // Wrapped text never exceeds its width, so only the height reveals the clamp.
            const { fixture } = await render({
                scrollWidth: 176,
                clientWidth: 176,
                scrollHeight: 60,
                clientHeight: 40
            });
            const brand = fixture.debugElement.query(By.directive(KbqNavbarBrand)).componentInstance as KbqNavbarBrand;

            expect(brand.hasCroppedText).toBe(true);
        });

        /**
         * A collapsed title is `display: none`, so it cannot be measured until the navbar expands - which makes
         * the first expand the only chance to get the presentation right before the user sees it. Routing that
         * event through the debounce paints the default 18px single line for the whole window and only then
         * snaps to the compact two-line one, which reads as a flicker (#DS-4477).
         *
         * Hence the timers are not advanced by `LONG_TITLE_DEBOUNCE_MS` before the assertion.
         */
        it('should apply the long title class on the first expand without waiting out the debounce', async () => {
            const fixture = TestBed.createComponent(TestBrandLongTitleApp);

            fixture.componentInstance.expanded = false;

            const titleEl = fixture.nativeElement.querySelector('.kbq-navbar-title') as HTMLElement;

            setTextMetrics(titleEl, { scrollWidth: 300, clientWidth: 176 });

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const brandEl = fixture.nativeElement.querySelector('.kbq-navbar-brand') as HTMLElement;

            expect(brandEl.classList).not.toContain(LONG_TITLE_CLASS);

            fixture.componentInstance.expanded = true;
            fixture.detectChanges();
            // Drains microtasks only, which is what the render hooks run on - the browser paints no earlier
            // than that. Virtual time does not advance, so the debounce window is still wide open here.
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(brandEl.classList).toContain(LONG_TITLE_CLASS);

            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('KbqNavbarRectangleElement', () => {
        /**
         * Orientation is owned by the ambient navbar, which re-asserts it on every change detection pass, so
         * it is checked through the navbar the element actually sits in rather than by writing it by hand.
         */
        it('a horizontal navbar should mark its elements horizontal', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const rectDebugEl = fixture.debugElement.query(By.directive(KbqNavbarRectangleElement));

            expect(rectDebugEl.injector.get(KbqNavbarRectangleElement).orientation).toBe('horizontal');
            expect(rectDebugEl.nativeElement.classList).toContain('kbq-horizontal');
            expect(rectDebugEl.nativeElement.classList).not.toContain('kbq-vertical');
        });

        it('a vertical navbar should mark its elements vertical', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const rectDebugEl = fixture.debugElement.query(By.directive(KbqNavbarRectangleElement));

            expect(rectDebugEl.injector.get(KbqNavbarRectangleElement).orientation).toBe('vertical');
            expect(rectDebugEl.nativeElement.classList).toContain('kbq-vertical');
            expect(rectDebugEl.nativeElement.classList).not.toContain('kbq-horizontal');
        });

        it('vertical collapsed item should have kbq-collapsed class and expand back', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const rectDebugEl = fixture.debugElement.query(By.directive(KbqNavbarRectangleElement));
            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;

            expect(rectDebugEl.nativeElement.classList).toContain('kbq-collapsed');
            expect(rectDebugEl.nativeElement.classList).not.toContain('kbq-expanded');

            navbar.expanded.set(true);
            fixture.detectChanges();

            expect(rectDebugEl.nativeElement.classList).toContain('kbq-expanded');
            expect(rectDebugEl.nativeElement.classList).not.toContain('kbq-collapsed');

            await vi.runOnlyPendingTimersAsync();
        });

        it('state Subject should emit when the orientation changes', () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();

            const rectDebugEl = fixture.debugElement.query(By.directive(KbqNavbarRectangleElement));
            const rect = rectDebugEl.injector.get(KbqNavbarRectangleElement);

            rect.orientation = 'vertical';

            let emitCount = 0;

            rect.state.subscribe(() => emitCount++);

            rect.orientation = 'horizontal';

            expect(emitCount).toBe(1);
        });

        it('state Subject should not emit when the orientation is unchanged', () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();

            const rectDebugEl = fixture.debugElement.query(By.directive(KbqNavbarRectangleElement));
            const rect = rectDebugEl.injector.get(KbqNavbarRectangleElement);

            rect.orientation = 'horizontal';

            let emitCount = 0;

            rect.state.subscribe(() => emitCount++);

            rect.orientation = 'horizontal';

            expect(emitCount).toBe(0);
        });

        /**
         * `_collapsed` starts `undefined` so that this first assignment gets through the setter's guard: a
         * vertical navbar that starts expanded assigns `collapsed = false` exactly once and never again, and
         * `KbqNavbarItem.updateDropdown()` rides on that emission. Initializing the field to `false` would
         * swallow it - and the test below would not notice, since it primes the first assignment before
         * subscribing.
         */
        it('state Subject should emit on the first collapsed assignment, even for false', () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();

            const rectDebugEl = fixture.debugElement.query(By.directive(KbqNavbarRectangleElement));
            const rect = rectDebugEl.injector.get(KbqNavbarRectangleElement);

            let emitCount = 0;

            rect.state.subscribe(() => emitCount++);

            rect.collapsed = false;

            expect(emitCount).toBe(1);
        });

        it('state Subject should not emit when collapsed value is unchanged', () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();

            const rectDebugEl = fixture.debugElement.query(By.directive(KbqNavbarRectangleElement));
            const rect = rectDebugEl.injector.get(KbqNavbarRectangleElement);

            rect.collapsed = true;

            let emitCount = 0;

            rect.state.subscribe(() => emitCount++);

            rect.collapsed = true;

            expect(emitCount).toBe(0);
        });

        /**
         * `getComputedStyle` answers `'auto'` for a width that has not been resolved and `''` for a margin
         * jsdom never computes. Guarding the sum instead of each value turns a single one of them into a `NaN`
         * total, which silently disables the whole collapse decision.
         */
        it('getOuterElementWidth should stay finite for non-numeric computed styles', () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();

            const rect = fixture.debugElement
                .query(By.directive(KbqNavbarRectangleElement))
                .injector.get(KbqNavbarRectangleElement);
            const title = fixture.debugElement.query(By.directive(KbqNavbarTitle)).injector.get(KbqNavbarTitle);

            vi.spyOn(window, 'getComputedStyle').mockReturnValue({
                width: 'auto',
                marginLeft: '',
                marginRight: '10px'
            } as CSSStyleDeclaration);

            expect(rect.getOuterElementWidth()).toBe(10);
            expect(title.getOuterElementWidth()).toBe(10);

            vi.restoreAllMocks();
        });
    });

    describe('KbqNavbarTitle', () => {
        it('text getter should return element textContent', () => {
            const fixture = TestBed.createComponent(TestTitleApp);

            fixture.componentInstance.titleText = 'titleText';
            fixture.detectChanges();

            const titleInstance = fixture.debugElement.query(By.directive(KbqNavbarTitle)).injector.get(KbqNavbarTitle);

            expect(titleInstance.text).toContain('titleText');
        });
    });

    describe('KbqNavbarFocusableItem', () => {
        it('tabIndex should always be -1', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const focusableItems = fixture.debugElement.queryAll(By.directive(KbqNavbarFocusableItem));

            focusableItems.forEach((el) => {
                expect(el.nativeElement.getAttribute('tabindex')).toBe('-1');
            });
        });

        it('should apply kbq-disabled class and aria-disabled when disabled=true', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            const disabledItem = fixture.debugElement.query(By.css('.kbq-navbar-item.kbq-disabled'));

            expect(disabledItem.nativeElement.getAttribute('aria-disabled')).toBe('true');
            // The `disabled` content attribute means nothing on a custom element and is ignored by AT.
            expect(disabledItem.nativeElement.hasAttribute('disabled')).toBe(false);
        });

        it('should reflect a disabled state assigned in code', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const itemDebugEl = fixture.debugElement.query(By.directive(KbqNavbarFocusableItem));

            itemDebugEl.injector.get(KbqNavbarFocusableItem).disabled = true;
            await vi.runOnlyPendingTimersAsync();

            expect(itemDebugEl.nativeElement.classList).toContain('kbq-disabled');
            expect(itemDebugEl.nativeElement.getAttribute('aria-disabled')).toBe('true');
        });

        it('onFocusHandler should not emit onFocus when item is disabled', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const focusableItem = fixture.debugElement
                .query(By.directive(KbqNavbarFocusableItem))
                .injector.get(KbqNavbarFocusableItem);

            focusableItem.disabled = true;

            let emitCount = 0;

            focusableItem.onFocus.subscribe(() => emitCount++);

            focusableItem.onFocusHandler();

            expect(emitCount).toBe(0);
        });

        it('onFocusHandler should not emit onFocus when item already has focus', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const focusableItem = fixture.debugElement
                .query(By.directive(KbqNavbarFocusableItem))
                .injector.get(KbqNavbarFocusableItem);

            focusableItem.hasFocus = true;

            let emitCount = 0;

            focusableItem.onFocus.subscribe(() => emitCount++);

            focusableItem.onFocusHandler();

            expect(emitCount).toBe(0);
        });

        it('focus(mouse) should not call nestedElement.focusViaKeyboard()', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const focusableItem = fixture.debugElement
                .query(By.directive(KbqNavbarFocusableItem))
                .injector.get(KbqNavbarFocusableItem);

            const fakeButton = { focusViaKeyboard: vi.fn(), hasFocus: false } as any;

            vi.spyOn(focusableItem, 'nestedElement', 'get').mockReturnValue(fakeButton);

            focusableItem.focus('mouse');

            expect(fakeButton.focusViaKeyboard).not.toHaveBeenCalled();
        });

        it('focus(keyboard) should call nestedElement.focusViaKeyboard()', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const focusableItem = fixture.debugElement
                .query(By.directive(KbqNavbarFocusableItem))
                .injector.get(KbqNavbarFocusableItem);

            const fakeButton = { focusViaKeyboard: vi.fn(), hasFocus: false } as any;

            vi.spyOn(focusableItem, 'nestedElement', 'get').mockReturnValue(fakeButton);

            focusableItem.focus('keyboard');

            expect(fakeButton.focusViaKeyboard).toHaveBeenCalled();
        });

        it('focus(program) should focus the nested element without a keyboard ring', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const focusableItem = fixture.debugElement
                .query(By.directive(KbqNavbarFocusableItem))
                .injector.get(KbqNavbarFocusableItem);

            const fakeButton = { focus: vi.fn(), focusViaKeyboard: vi.fn(), hasFocus: false } as any;

            vi.spyOn(focusableItem, 'nestedElement', 'get').mockReturnValue(fakeButton);

            focusableItem.focus('program');

            expect(fakeButton.focus).toHaveBeenCalled();
            expect(fakeButton.focusViaKeyboard).not.toHaveBeenCalled();
        });
    });

    describe('KbqFocusableComponent focus origin gating', () => {
        it('mouse-origin focus on KbqNavbar host should not activate first item', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarDebugEl = fixture.debugElement.query(By.directive(KbqNavbar));
            const navbarInstance = navbarDebugEl.componentInstance as KbqNavbar;
            const focusMonitor = TestBed.inject(FocusMonitor);
            const spy = vi.spyOn(navbarInstance.keyManager, 'setFirstItemActive');

            focusMonitor.focusVia(navbarDebugEl.nativeElement, 'mouse');
            await vi.advanceTimersByTimeAsync(0);

            expect(spy).not.toHaveBeenCalled();
        });

        it('keyboard-origin focus on KbqNavbar host should activate first item', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarDebugEl = fixture.debugElement.query(By.directive(KbqNavbar));
            const navbarInstance = navbarDebugEl.componentInstance as KbqNavbar;
            const focusMonitor = TestBed.inject(FocusMonitor);
            const spy = vi.spyOn(navbarInstance.keyManager, 'setFirstItemActive');

            focusMonitor.focusVia(navbarDebugEl.nativeElement, 'keyboard');
            await vi.advanceTimersByTimeAsync(0);

            expect(spy).toHaveBeenCalled();
        });

        it('touch-origin focus on KbqNavbar host should not activate first item', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarDebugEl = fixture.debugElement.query(By.directive(KbqNavbar));
            const navbarInstance = navbarDebugEl.componentInstance as KbqNavbar;
            const focusMonitor = TestBed.inject(FocusMonitor);
            const spy = vi.spyOn(navbarInstance.keyManager, 'setFirstItemActive');

            focusMonitor.focusVia(navbarDebugEl.nativeElement, 'touch');
            await vi.advanceTimersByTimeAsync(0);

            expect(spy).not.toHaveBeenCalled();
        });

        it('mouse-origin focus on KbqVerticalNavbar host should not activate first item', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarDebugEl = fixture.debugElement.query(By.directive(KbqVerticalNavbar));
            const navbarInstance = navbarDebugEl.componentInstance as KbqVerticalNavbar;
            const focusMonitor = TestBed.inject(FocusMonitor);
            const spy = vi.spyOn(navbarInstance.keyManager, 'setFirstItemActive');

            focusMonitor.focusVia(navbarDebugEl.nativeElement, 'mouse');
            await vi.advanceTimersByTimeAsync(0);

            expect(spy).not.toHaveBeenCalled();
        });

        it('keyboard-origin focus on KbqVerticalNavbar host should activate first item', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarDebugEl = fixture.debugElement.query(By.directive(KbqVerticalNavbar));
            const navbarInstance = navbarDebugEl.componentInstance as KbqVerticalNavbar;
            const focusMonitor = TestBed.inject(FocusMonitor);
            const spy = vi.spyOn(navbarInstance.keyManager, 'setFirstItemActive');

            focusMonitor.focusVia(navbarDebugEl.nativeElement, 'keyboard');
            await vi.advanceTimersByTimeAsync(0);

            expect(spy).toHaveBeenCalled();
        });

        it('the roving key manager should skip disabled items', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;
            const items = navbar.focusableItems.toArray();

            // The first item of `TestApp` is the disabled one.
            expect(items[0].disabled).toBe(true);

            navbar.keyManager.setFirstItemActive();

            expect(navbar.keyManager.activeItem).toBe(items[1]);
        });

        /**
         * The host owns the tab stop and hands focus straight to an item, which reads as the host being
         * blurred unless the focus monitor watches its children too.
         */
        it('arrow keys should keep moving real focus after the hand-off to the first item', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbarDebugEl = fixture.debugElement.query(By.directive(KbqNavbar));
            const navbar = navbarDebugEl.componentInstance as KbqNavbar;
            const focusMonitor = TestBed.inject(FocusMonitor);

            focusMonitor.focusVia(navbarDebugEl.nativeElement, 'keyboard');
            await vi.advanceTimersByTimeAsync(0);

            const first = navbar.keyManager.activeItem;

            expect(first?.hasFocus).toBe(true);

            dispatchKeyboardEvent(navbarDebugEl.nativeElement, 'keydown', RIGHT_ARROW, navbarDebugEl.nativeElement);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            const next = navbar.keyManager.activeItem;

            expect(next).not.toBe(first);
            expect(next?.hasFocus).toBe(true);
        });

        it('arrow keys should move real focus, with its keyboard ring, from an item focused by a click', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const [first, second] = focusableItemElements(fixture);

            clickWithMouse(first);
            fixture.detectChanges();

            expect(document.activeElement).toBe(first);
            expect(first.classList).toContain('cdk-mouse-focused');

            dispatchKeyboardEvent(first, 'keydown', RIGHT_ARROW);
            fixture.detectChanges();

            expect(document.activeElement).toBe(second);
            expect(second.classList).toContain('cdk-keyboard-focused');
        });

        it('arrow keys should move real focus from an item of the vertical navbar focused by a click', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const [first, second] = focusableItemElements(fixture);

            clickWithMouse(first);
            fixture.detectChanges();

            expect(document.activeElement).toBe(first);
            expect(first.classList).toContain('cdk-mouse-focused');

            dispatchKeyboardEvent(first, 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(document.activeElement).toBe(second);
            expect(second.classList).toContain('cdk-keyboard-focused');
        });

        it('focusing the host by code should hand real focus to the first item, without a keyboard ring', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const [first, second] = focusableItemElements(fixture);

            fixture.debugElement.query(By.directive(KbqNavbar)).nativeElement.focus();
            fixture.detectChanges();

            expect(document.activeElement).toBe(first);
            expect(first.classList).toContain('cdk-program-focused');

            dispatchKeyboardEvent(first, 'keydown', RIGHT_ARROW);
            fixture.detectChanges();

            expect(document.activeElement).toBe(second);
        });

        it('focusing the vertical navbar host by code should hand real focus to the first item', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const [first, second] = focusableItemElements(fixture);

            fixture.debugElement.query(By.directive(KbqVerticalNavbar)).nativeElement.focus();
            fixture.detectChanges();

            expect(document.activeElement).toBe(first);
            expect(first.classList).toContain('cdk-program-focused');

            dispatchKeyboardEvent(first, 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(document.activeElement).toBe(second);
        });

        it('an item handing focus to its nested button should stay active for the arrow keys', async () => {
            const fixture = TestBed.createComponent(TestNestedButtonApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;
            const [first, withButton, last] = focusableItemElements(fixture);
            const button = withButton.querySelector('button')!;

            clickWithMouse(first);
            fixture.detectChanges();

            dispatchKeyboardEvent(first, 'keydown', RIGHT_ARROW);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(document.activeElement).toBe(button);
            expect(navbar.keyManager.activeItemIndex).toBe(1);

            dispatchKeyboardEvent(button, 'keydown', RIGHT_ARROW);
            fixture.detectChanges();

            expect(document.activeElement).toBe(last);
        });
    });

    describe('KbqVerticalNavbar', () => {
        it('repeated toggles should keep one pending refresh of the button icons', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;
            const onDestroy = vi.spyOn(navbar['destroyRef'], 'onDestroy');
            const timers = vi.getTimerCount();

            for (let i = 0; i < 3; i++) {
                navbar.toggle();
                fixture.detectChanges();
            }

            expect(onDestroy).not.toHaveBeenCalled();
            expect(vi.getTimerCount()).toBe(timers + 1);
        });

        it('should start collapsed and expand its container on toggle()', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;
            const container = fixture.nativeElement.querySelector('.kbq-vertical-navbar__container') as HTMLElement;

            expect(navbar.expanded()).toBe(false);
            expect(container.classList).toContain('kbq-collapsed');

            navbar.toggle();
            fixture.detectChanges();

            expect(navbar.expanded()).toBe(true);
            expect(container.classList).toContain('kbq-expanded');
        });

        it('expanding should un-collapse every projected rectangle element', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;

            expect(navbar.rectangleElements().every((element) => element.collapsed)).toBe(true);

            navbar.expanded.set(true);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(navbar.rectangleElements().every((element) => !element.collapsed)).toBe(true);
        });

        it('openOver should toggle the host class', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const host = fixture.nativeElement.querySelector('.kbq-vertical-navbar') as HTMLElement;

            expect(host.classList).not.toContain('kbq-vertical-navbar_open-over');

            fixture.componentInstance.openOver = true;
            fixture.detectChanges();

            expect(host.classList).toContain('kbq-vertical-navbar_open-over');
        });

        it('configuration should fall back to the default when no locale service is provided', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;

            expect(navbar.localeConfiguration()).toEqual(KBQ_NAVBAR_DEFAULT_LOCALE_CONFIGURATION);
        });

        /** The locale service is optional, so a configuration provided through the token applies without it. */
        it('configuration should use the value provided through the token', async () => {
            const fixture = TestBed.createComponent(TestExternalConfigApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;

            expect(navbar.localeConfiguration()).toBe(EXTERNAL_NAVBAR_CONFIGURATION);
        });

        it('configuration should follow the locale service', async () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({
                imports: [KbqNavbarModule, KbqIconModule, TestVerticalApp],
                providers: [{ provide: KBQ_LOCALE_SERVICE, useClass: KbqLocaleService }]
            });

            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;
            const localeService = TestBed.inject(KBQ_LOCALE_SERVICE);

            localeService.setLocale('en-US');
            fixture.detectChanges();

            expect(navbar.localeConfiguration()).toEqual(localeService.getParams('navbar'));
        });

        describe('bento title', () => {
            const getBentoTitle = async (): Promise<HTMLElement> => {
                const fixture = TestBed.createComponent(TestVerticalBentoApp);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                return fixture.nativeElement.querySelector('.kbq-navbar-bento .kbq-navbar-item__title');
            };

            it('should slide in by default', async () => {
                expect((await getBentoTitle()).classList).not.toContain('kbq-animations-disabled');
            });

            it('should appear without motion when animations are disabled', async () => {
                TestBed.overrideProvider(KBQ_ANIMATIONS_CONFIG, { useValue: { animationsDisabled: true } });

                expect((await getBentoTitle()).classList).toContain('kbq-animations-disabled');
            });
        });
    });

    describe('KbqNavbarToggle', () => {
        const getToggle = (fixture: { debugElement: DebugElement }) =>
            fixture.debugElement.query(By.directive(KbqNavbarToggle));

        it('click should toggle the navbar', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;

            getToggle(fixture).nativeElement.click();
            fixture.detectChanges();

            expect(navbar.expanded()).toBe(true);
        });

        it('SPACE and ENTER should toggle the navbar and swallow the event', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;
            const toggleEl = getToggle(fixture).nativeElement as HTMLElement;

            const spaceEvent = dispatchKeyboardEvent(toggleEl, 'keydown', SPACE);

            fixture.detectChanges();

            expect(navbar.expanded()).toBe(true);
            expect(spaceEvent.defaultPrevented).toBe(true);

            dispatchKeyboardEvent(toggleEl, 'keydown', ENTER);
            fixture.detectChanges();

            expect(navbar.expanded()).toBe(false);
        });

        it('should publish role, name and expanded state', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const toggleEl = getToggle(fixture).nativeElement as HTMLElement;
            const configuration = KBQ_NAVBAR_DEFAULT_LOCALE_CONFIGURATION;

            expect(toggleEl.getAttribute('role')).toBe('button');
            expect(toggleEl.getAttribute('aria-expanded')).toBe('false');
            expect(toggleEl.getAttribute('aria-keyshortcuts')).toBe('Control+/');
            expect(toggleEl.getAttribute('aria-label')).toBe(configuration.toggle.expand);

            toggleEl.click();
            fixture.detectChanges();

            expect(toggleEl.getAttribute('aria-expanded')).toBe('true');
            expect(toggleEl.getAttribute('aria-label')).toBe(configuration.toggle.collapse);
        });

        it('the tooltip should name the action the toggle performs', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const toggle = getToggle(fixture).componentInstance as KbqNavbarToggle;
            const configuration = KBQ_NAVBAR_DEFAULT_LOCALE_CONFIGURATION;
            const tooltip = getToggle(fixture).injector.get(KbqTooltipTrigger);

            expect(tooltip.content).toBe(configuration.toggle.expand);

            toggle.toggle();
            fixture.detectChanges();
            tooltip.visibleChange.emit(false);

            expect(tooltip.content).toBe(configuration.toggle.collapse);
        });

        /**
         * Every toggle listens on the window. Toggling unconditionally collapsed *every* vertical navbar on
         * the page at once - and the shipped e2e fixture renders four of them.
         */
        it('Ctrl+/ should only toggle the navbar that holds focus', async () => {
            const fixture = TestBed.createComponent(TestTwoVerticalNavbarsApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const [first, second] = fixture.debugElement
                .queryAll(By.directive(KbqVerticalNavbar))
                .map((el) => el.componentInstance as KbqVerticalNavbar);

            const secondHost = fixture.debugElement.queryAll(By.directive(KbqVerticalNavbar))[1]
                .nativeElement as HTMLElement;

            document.body.appendChild(fixture.nativeElement);
            secondHost.focus();

            dispatchGlobalShortcut(SLASH);
            fixture.detectChanges();

            expect(second.expanded()).toBe(true);
            expect(first.expanded()).toBe(false);

            fixture.nativeElement.remove();
        });

        it('Ctrl+/ should fall back to the first navbar when focus is elsewhere', async () => {
            const fixture = TestBed.createComponent(TestTwoVerticalNavbarsApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const [first, second] = fixture.debugElement
                .queryAll(By.directive(KbqVerticalNavbar))
                .map((el) => el.componentInstance as KbqVerticalNavbar);

            dispatchGlobalShortcut(NUMPAD_DIVIDE);
            fixture.detectChanges();

            expect(first.expanded()).toBe(true);
            expect(second.expanded()).toBe(false);
        });

        it('should stop reacting to the shortcut once destroyed', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;
            const spy = vi.spyOn(navbar, 'toggle');

            fixture.destroy();

            dispatchGlobalShortcut(SLASH);

            expect(spy).not.toHaveBeenCalled();
        });

        it('tooltip content should follow a runtime locale change', async () => {
            TestBed.configureTestingModule({
                providers: [{ provide: KBQ_LOCALE_SERVICE, useClass: KbqLocaleService }]
            });

            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const tooltip = getToggle(fixture).injector.get(KbqTooltipTrigger);

            expect(tooltip.content).toBe(ruRULocaleData.navbar.toggle.expand);

            // The tooltip is deliberately never shown nor hidden here: `visibleChange` would refresh the
            // content on its own and hide a toggle that never reacts to the locale itself.
            TestBed.inject(KBQ_LOCALE_SERVICE).setLocale('en-US');
            fixture.detectChanges();

            expect(tooltip.content).toBe(enUSLocaleData.navbar.toggle.expand);
        });

        it('tooltip content should follow an override registered through the provider', async () => {
            const expand = '*unit_test* Open the menu';

            TestBed.configureTestingModule({
                providers: [
                    { provide: KBQ_LOCALE_SERVICE, useClass: KbqLocaleService },
                    kbqNavbarLocaleConfigurationProvider({ toggle: { expand } })
                ]
            });

            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const tooltip = getToggle(fixture).injector.get(KbqTooltipTrigger);
            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;

            expect(tooltip.content).toBe(expand);

            TestBed.inject(KBQ_LOCALE_SERVICE).setLocale('en-US');
            fixture.detectChanges();

            // An override outranks the locale — that is what distinguishes it from a default.
            expect(tooltip.content).toBe(expand);

            // The strings the override does not mention keep following the locale. Expanding first swaps the
            // tooltip onto one of them: asserting only the pinned string above would pass just as well
            // against a tooltip frozen at construction.
            navbar.expanded.set(true);
            TestBed.inject(KBQ_LOCALE_SERVICE).setLocale('ru-RU');
            fixture.detectChanges();

            expect(tooltip.content).toBe(ruRULocaleData.navbar.toggle.collapse);
        });
    });

    describe('called from an effect', () => {
        const setup = async (): Promise<ComponentFixture<TestVerticalDrivenByEffectApp>> => {
            const fixture = TestBed.createComponent(TestVerticalDrivenByEffectApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            return fixture;
        };

        it('should not loop when an effect toggles the vertical navbar', async () => {
            const fixture = await setup();
            const host = fixture.componentInstance;

            host.action.set('navbar');
            fixture.detectChanges();

            expect(host.navbar().expanded()).toBe(true);
            expect(host.runs).toBe(1);
        });

        it('should not loop when an effect toggles the navbar through its toggle', async () => {
            const fixture = await setup();
            const host = fixture.componentInstance;

            host.action.set('toggle');
            fixture.detectChanges();

            expect(host.navbar().expanded()).toBe(true);
            expect(host.runs).toBe(1);
        });
    });

    describe('responsive collapse', () => {
        it('should collapse just enough items to fit the navbar width', async () => {
            const fixture = TestBed.createComponent(TestCollapseApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;
            const items = fixture.debugElement
                .queryAll(By.directive(KbqNavbarItem))
                .filter((el) => !el.nativeElement.classList.contains('kbq-navbar__more-trigger'))
                .map((el) => el.componentInstance as KbqNavbarItem);

            // Four elements of 100px each (three items plus the divider) in a 350px navbar: collapsing the last
            // item, which frees 100px, is exactly enough.
            stubNavbarWidths(fixture.debugElement, { navbar: 350, item: 100 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            expect(items.map((item) => item.isCollapsed())).toEqual([false, false, true]);
        });

        it('should expand items again once the navbar has room', async () => {
            const fixture = TestBed.createComponent(TestCollapseApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;
            const items = fixture.debugElement
                .queryAll(By.directive(KbqNavbarItem))
                .filter((el) => !el.nativeElement.classList.contains('kbq-navbar__more-trigger'))
                .map((el) => el.componentInstance as KbqNavbarItem);

            stubNavbarWidths(fixture.debugElement, { navbar: 350, item: 100 });
            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            expect(items.some((item) => item.isCollapsed())).toBe(true);

            stubNavbarWidths(fixture.debugElement, { navbar: 1000, item: 100 });
            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            expect(items.every((item) => !item.isCollapsed())).toBe(true);
        });

        it('should include the dropdown angle when measuring a collapsed item for expansion', async () => {
            const fixture = TestBed.createComponent(TestCollapseDropdownApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar));
            const item = queryNavbarItems(fixture.debugElement)[0];
            const element = item.nativeElement as HTMLElement;
            let width = 60;

            navbar.nativeElement.getBoundingClientRect = () => ({ width }) as DOMRect;

            element.getBoundingClientRect = () => {
                const itemWidth = element.classList.contains('kbq-navbar-item_collapsed')
                    ? 48
                    : element.querySelector('.kbq-navbar-item__arrow-icon')
                      ? 100
                      : 84;

                return { width: itemWidth } as DOMRect;
            };

            navbar.componentInstance.updateExpandedStateForItems();
            fixture.detectChanges();
            expect(item.componentInstance.isCollapsed()).toBe(true);

            width = 94;
            navbar.componentInstance.updateExpandedStateForItems();
            fixture.detectChanges();
            expect(item.componentInstance.isCollapsed()).toBe(true);

            width = 100;
            navbar.componentInstance.updateExpandedStateForItems();
            fixture.detectChanges();
            expect(item.componentInstance.isCollapsed()).toBe(false);
        });

        it('should count the gap between containers as content', async () => {
            const fixture = TestBed.createComponent(TestTwoContainersApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;
            const items = fixture.debugElement
                .queryAll(By.directive(KbqNavbarItem))
                .filter((el) => !el.nativeElement.classList.contains('kbq-navbar__more-trigger'))
                .map((el) => el.componentInstance as KbqNavbarItem);

            // Three 100px items fit a 320px navbar only if the 24px margin of the second container is ignored.
            stubNavbarWidths(fixture.debugElement, { navbar: 320, item: 100 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            expect(items.map((item) => item.isCollapsed())).toEqual([false, true, false]);
        });

        it('should leave the items alone while the navbar is not rendered', async () => {
            const fixture = TestBed.createComponent(TestTwoContainersApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;
            const items = fixture.debugElement
                .queryAll(By.directive(KbqNavbarItem))
                .filter((el) => !el.nativeElement.classList.contains('kbq-navbar__more-trigger'))
                .map((el) => el.componentInstance as KbqNavbarItem);

            // A hidden navbar has no width, while the margins of its containers still resolve.
            stubNavbarWidths(fixture.debugElement, { navbar: 0, item: 100 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            expect(items.some((item) => item.isCollapsed())).toBe(false);
        });

        it('a burst of resize events should trigger a single debounced recompute', async () => {
            const fixture = TestBed.createComponent(TestCollapseApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;
            const spy = vi.spyOn(navbar, 'updateExpandedStateForItems');

            for (let i = 0; i < 20; i++) {
                window.dispatchEvent(new Event('resize'));
            }

            expect(spy).not.toHaveBeenCalled();

            await vi.advanceTimersByTimeAsync(RESIZE_DEBOUNCE_MS);

            expect(spy).toHaveBeenCalledTimes(1);

            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('overflow hiding', () => {
        const getItems = (fixture: ComponentFixture<TestMoreApp>): KbqNavbarItem[] =>
            queryNavbarItems(fixture.debugElement).map((el) => el.componentInstance as KbqNavbarItem);

        const getNavbar = (fixture: ComponentFixture<TestMoreApp>): KbqNavbar =>
            fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;

        const getTrigger = (fixture: ComponentFixture<TestMoreApp>): HTMLElement =>
            fixture.nativeElement.querySelector('.kbq-navbar__more-trigger');

        const getDivider = (fixture: ComponentFixture<TestMoreApp>): HTMLElement =>
            fixture.nativeElement.querySelector('kbq-navbar-divider');

        const getTriggerDropdown = (fixture: ComponentFixture<TestMoreApp>): KbqDropdownTrigger =>
            fixture.debugElement.query(By.css('.kbq-navbar__more-trigger')).injector.get(KbqDropdownTrigger);

        const setup = async (): Promise<ComponentFixture<TestMoreApp>> => {
            const fixture = TestBed.createComponent(TestMoreApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            return fixture;
        };

        it('should hide items under «Ещё» from the end once collapsing is not enough', async () => {
            const fixture = await setup();
            const navbar = getNavbar(fixture);

            // Five 100px elements in a 350px navbar with a collapse that frees 10px each: collapsing cannot
            // absorb the 200px overflow. The engine gives the items up from the end, a divider leaving the
            // budget with the neighbour it hides with, so what remains — the pinned item, the clock and the
            // first item, the 50px trigger included — fits exactly.
            stubNavbarWidths(fixture.debugElement, { navbar: 350, item: 100, collapsible: 10 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            const [first, clock, third, pinned] = getItems(fixture);

            expect(third.rectangleElement.hidden()).toBe(true);
            expect(clock.rectangleElement.hidden()).toBe(false);
            expect(first.rectangleElement.hidden()).toBe(false);
            expect(pinned.rectangleElement.hidden()).toBe(false);
        });

        it('should show the trigger only while something is hidden', async () => {
            const fixture = await setup();
            const navbar = getNavbar(fixture);

            stubNavbarWidths(fixture.debugElement, { navbar: 350, item: 100, collapsible: 10 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            const trigger = getTrigger(fixture);

            expect(trigger.hasAttribute('inert')).toBe(false);

            stubNavbarWidths(fixture.debugElement, { navbar: 1000, item: 100, collapsible: 10 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            expect(trigger.hasAttribute('inert')).toBe(true);
            expect(getItems(fixture).every((item) => !item.rectangleElement.hidden())).toBe(true);
        });

        it('should name the trigger from the navbar locale', async () => {
            const fixture = await setup();
            const navbar = getNavbar(fixture);

            stubNavbarWidths(fixture.debugElement, { navbar: 350, item: 100, collapsible: 10 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            expect(getTrigger(fixture).getAttribute('aria-label')).toBe('Ещё');
        });

        it('should hide a divider whose one neighbour is hidden, without taking it into the panel', async () => {
            const fixture = await setup();
            const navbar = getNavbar(fixture);

            // A 460px navbar hides the last item alone — the 50px trigger that showing it adds still fits;
            // the divider's right neighbour is then hidden while its
            // left one is not.
            stubNavbarWidths(fixture.debugElement, { navbar: 460, item: 100, collapsible: 10 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            const [first, , third] = getItems(fixture);
            const itemElements = queryNavbarItems(fixture.debugElement).map((el) => el.nativeElement);
            const divider = getDivider(fixture);

            expect(third.rectangleElement.hidden()).toBe(true);
            expect(first.rectangleElement.hidden()).toBe(false);

            getTriggerDropdown(fixture).open();
            await vi.runOnlyPendingTimersAsync();

            const panelContent = document.querySelector('.kbq-navbar__more-content');

            expect(panelContent).toBeTruthy();
            expect(panelContent!.contains(itemElements[2])).toBe(true);
            expect(panelContent!.contains(divider)).toBe(false);

            getTriggerDropdown(fixture).close();
        });

        it('should move the hidden items into the panel and return them on close', async () => {
            const fixture = await setup();
            const navbar = getNavbar(fixture);

            stubNavbarWidths(fixture.debugElement, { navbar: 350, item: 100, collapsible: 10 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            const [, clock, third] = getItems(fixture);
            const itemElements = queryNavbarItems(fixture.debugElement).map((el) => el.nativeElement);
            const container = itemElements[0].parentElement;
            const divider = getDivider(fixture);

            getTriggerDropdown(fixture).open();
            await vi.runOnlyPendingTimersAsync();

            const panelContent = document.querySelector('.kbq-navbar__more-content');

            // The original host elements, not copies: their own routers, listeners and submenus keep working.
            // Only the last item is hidden, so the divider that dangles from it hides without riding along:
            // it moves into the panel once the items on both of its sides are under «Ещё».
            expect(panelContent!.contains(itemElements[2])).toBe(true);
            expect(panelContent!.contains(divider)).toBe(false);
            expect(panelContent!.contains(itemElements[1])).toBe(false);
            expect(panelContent!.contains(itemElements[0])).toBe(false);
            expect(panelContent!.contains(itemElements[3])).toBe(false);

            // An icon-only item renders the text of its `collapsedText` in the panel.
            expect(itemElements[2].textContent).toContain('Third');
            expect(clock.isCollapsed()).toBe(false);

            getTriggerDropdown(fixture).close();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Back in the container, hidden again, the collapsed state the fit left restored.
            expect(container.contains(itemElements[2])).toBe(true);
            expect(container.contains(itemElements[1])).toBe(true);
            expect(container.contains(divider)).toBe(true);
            expect(third.rectangleElement.hidden()).toBe(true);
            expect(clock.rectangleElement.hidden()).toBe(false);
            expect(clock.inMorePanel()).toBe(false);
            expect(third.isCollapsed()).toBe(true);
        });

        it('should keep the hidden items out of the roving focus and the trigger last in it', async () => {
            const fixture = await setup();
            const navbar = getNavbar(fixture);

            stubNavbarWidths(fixture.debugElement, { navbar: 350, item: 100, collapsible: 10 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            const [, clock, third] = getItems(fixture);
            const triggerFocusable = fixture.debugElement
                .query(By.css('.kbq-navbar__more-trigger'))
                .injector.get(KbqNavbarFocusableItem);

            const focusables = navbar.focusableItems.toArray();

            expect(focusables[focusables.length - 1]).toBe(triggerFocusable);
            expect(clock.navbarFocusableItem.disabled).toBe(false);
            expect(third.navbarFocusableItem.disabled).toBe(true);
        });

        describe('panel row label', () => {
            const setup = async (): Promise<ComponentFixture<TestMorePanelTextApp>> => {
                const fixture = TestBed.createComponent(TestMorePanelTextApp);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                return fixture;
            };

            // A 150px navbar: once the icon-only item hides under «Ещё», the anchor is all that is left.
            const hideIconOnlyItem = (fixture: ComponentFixture<TestMorePanelTextApp>): KbqNavbarItem => {
                stubNavbarWidths(fixture.debugElement, { navbar: 150, item: 100, collapsible: 10 });

                const navbar = fixture.debugElement.query(By.directive(KbqNavbar)).componentInstance as KbqNavbar;

                navbar.updateExpandedStateForItems();
                fixture.detectChanges();

                return queryNavbarItems(fixture.debugElement)[1].componentInstance as KbqNavbarItem;
            };

            const getMoreTriggerDropdown = (fixture: ComponentFixture<TestMorePanelTextApp>): KbqDropdownTrigger =>
                fixture.debugElement.query(By.css('.kbq-navbar__more-trigger')).injector.get(KbqDropdownTrigger);

            const openMorePanel = async (fixture: ComponentFixture<TestMorePanelTextApp>): Promise<HTMLElement> => {
                getMoreTriggerDropdown(fixture).open();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                return document.querySelector<HTMLElement>('.kbq-navbar__more-content')!;
            };

            it('should label an icon-only panel row with its tooltip text', async () => {
                const fixture = await setup();

                fixture.componentInstance.tooltipText = 'Notifications';

                const item = hideIconOnlyItem(fixture);

                expect(item.rectangleElement.hidden()).toBe(true);

                const panelRow = (await openMorePanel(fixture)).querySelector('kbq-navbar-item')!;

                expect(panelRow.textContent).toContain('Notifications');
                // The row shows its label, so it needs no tooltip of its own over it.
                expect(item.tooltip.disabled).toBe(true);
            });

            it('should prefer aria-label over the tooltip text as the row label', async () => {
                const fixture = await setup();

                fixture.componentInstance.ariaLabel = 'Alerts';
                fixture.componentInstance.tooltipText = 'Notifications';

                hideIconOnlyItem(fixture);

                const panelRow = (await openMorePanel(fixture)).querySelector('kbq-navbar-item')!;

                expect(panelRow.textContent).toContain('Alerts');
                expect(panelRow.textContent).not.toContain('Notifications');
            });

            it('should keep collapsedText first in the label chain', async () => {
                const fixture = await setup();

                fixture.componentInstance.collapsedText = 'Bell';
                fixture.componentInstance.ariaLabel = 'Alerts';
                fixture.componentInstance.tooltipText = 'Notifications';

                hideIconOnlyItem(fixture);

                const panelRow = (await openMorePanel(fixture)).querySelector('kbq-navbar-item')!;

                expect(panelRow.textContent).toContain('Bell');
                expect(panelRow.textContent).not.toContain('Alerts');
            });

            it('should leave the row of an item with no text anywhere empty, with its tooltip kept', async () => {
                const fixture = await setup();

                const item = hideIconOnlyItem(fixture);

                const panelRow = await openMorePanel(fixture);

                expect((panelRow.querySelector('.kbq-navbar-item__title')?.textContent ?? '').trim()).toBe('');
                // Without a label the hover tooltip stays the only one the row has.
                expect(item.tooltip.disabled).toBe(false);
            });

            it('should keep the tooltip text intact through a panel round trip', async () => {
                const fixture = await setup();

                fixture.componentInstance.tooltipText = 'Notifications';

                const item = hideIconOnlyItem(fixture);

                await openMorePanel(fixture);

                expect(item.tooltip.content).toBe('Notifications');

                getMoreTriggerDropdown(fixture).close();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(item.inMorePanel()).toBe(false);
                // Back in the navbar, collapsed: the tooltip falls back to the consumer's own binding.
                expect(item.tooltip.content).toBe('Notifications');
                expect(item.tooltip.disabled).toBe(false);
            });
        });

        it('should move focus to «Ещё» when a recalculation hides the focused item', async () => {
            const fixture = await setup();
            const navbar = getNavbar(fixture);
            const third = getItems(fixture)[2];
            const thirdElement = queryNavbarItems(fixture.debugElement)[2].nativeElement as HTMLElement;

            thirdElement.focus();
            expect(document.activeElement).toBe(thirdElement);

            stubNavbarWidths(fixture.debugElement, { navbar: 350, item: 100, collapsible: 10 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            expect(third.rectangleElement.hidden()).toBe(true);
            expect(document.activeElement).toBe(getTrigger(fixture));
            expect(navbar.keyManager.activeItem).toBe(
                fixture.debugElement.query(By.css('.kbq-navbar__more-trigger')).injector.get(KbqNavbarFocusableItem)
            );
        });

        it('should close the panel once a recalculation has nothing left to hide', async () => {
            const fixture = await setup();
            const navbar = getNavbar(fixture);

            stubNavbarWidths(fixture.debugElement, { navbar: 350, item: 100, collapsible: 10 });

            navbar.updateExpandedStateForItems();
            fixture.detectChanges();

            const dropdown = getTriggerDropdown(fixture);

            dropdown.open();
            await vi.runOnlyPendingTimersAsync();

            expect(dropdown.opened).toBe(true);

            // The navbar widens past what every item needs: the trigger and its panel are both gone, not an
            // open panel with an invisible trigger left behind.
            stubNavbarWidths(fixture.debugElement, { navbar: 1000, item: 100, collapsible: 10 });

            navbar.updateExpandedStateForItems();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(dropdown.opened).toBe(false);
            expect(getItems(fixture).every((item) => !item.rectangleElement.hidden())).toBe(true);
            expect(getTrigger(fixture).classList.contains('kbq-navbar__more-trigger_hidden')).toBe(true);
        });
    });

    describe('accessibility', () => {
        it('KbqNavbar should expose a navigation landmark with a name', async () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.nativeElement.querySelector('.kbq-navbar') as HTMLElement;

            expect(navbar.getAttribute('role')).toBe('navigation');
            expect(navbar.getAttribute('aria-label')).toBe('Main');
        });

        it('KbqVerticalNavbar should expose a navigation landmark', async () => {
            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const navbar = fixture.nativeElement.querySelector('.kbq-vertical-navbar') as HTMLElement;

            expect(navbar.getAttribute('role')).toBe('navigation');
        });

        it('a bare item should be announced as a button', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const item = fixture.nativeElement.querySelector('kbq-navbar-item') as HTMLElement;

            expect(item.getAttribute('role')).toBe('button');
        });

        /**
         * An icon-only item (no projected `kbq-navbar-title`) has no visible label of its own in either
         * state, collapsed or not — unlike a titled item, whose title text names it while expanded and is
         * published as `aria-label` only once collapsed. The `aria-label` input is the only way to name it.
         */
        it('an icon-only item needs its own aria-label to be an accessible button', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const items = fixture.nativeElement.querySelectorAll('kbq-navbar-item');
            const iconOnlyItem = items[1] as HTMLElement;

            expect(iconOnlyItem.getAttribute('role')).toBe('button');
            expect(iconOnlyItem.getAttribute('aria-label')).toBe('Play');
        });

        it('an item wrapping a native control should keep its own semantics', async () => {
            const fixture = TestBed.createComponent(TestCollapseApp);

            fixture.componentInstance.asLinks = true;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const item = fixture.nativeElement.querySelector('a[kbq-navbar-item]') as HTMLElement;

            expect(item.hasAttribute('role')).toBe(false);
        });

        /** A tooltip is a transient overlay; on its own it never names the control it is attached to. */
        it('a collapsed item should carry its title as an accessible name', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const itemDebugEl = fixture.debugElement.query(By.directive(KbqNavbarItem));
            const item = itemDebugEl.componentInstance as KbqNavbarItem;

            expect(itemDebugEl.nativeElement.hasAttribute('aria-label')).toBe(false);

            item.collapsed = true;
            fixture.detectChanges();

            expect(itemDebugEl.nativeElement.getAttribute('aria-label')).toBe('Item with title');
        });

        it('a collapsed brand should carry its title as an accessible name', async () => {
            const fixture = TestBed.createComponent(TestBrandApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const brandEl = fixture.nativeElement.querySelector('.kbq-navbar-brand') as HTMLElement;

            expect(brandEl.getAttribute('aria-label')).toBe('App Name');
        });

        it('the divider should be a separator oriented across the navbar', async () => {
            const fixture = TestBed.createComponent(TestCollapseApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const divider = fixture.debugElement.query(By.directive(KbqNavbarDivider)).nativeElement as HTMLElement;

            expect(divider.getAttribute('role')).toBe('separator');
            expect(divider.getAttribute('aria-orientation')).toBe('vertical');
        });

        it('ENTER should activate a bare item', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const itemEl = fixture.nativeElement.querySelector('kbq-navbar-item') as HTMLElement;

            dispatchKeyboardEvent(itemEl, 'keydown', 13);
            fixture.detectChanges();

            expect(fixture.componentInstance.clicks).toBe(1);
        });

        it('SPACE should activate a bare item', async () => {
            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const itemEl = fixture.nativeElement.querySelector('kbq-navbar-item') as HTMLElement;

            dispatchKeyboardEvent(itemEl, 'keydown', 32);
            fixture.detectChanges();

            expect(fixture.componentInstance.clicks).toBe(1);
        });

        // The axe checks run on real timers: axe-core schedules its work on them.
        it('has no axe violations for a horizontal navbar', async () => {
            vi.useRealTimers();

            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();
            document.body.appendChild(fixture.nativeElement);

            await expect(fixture.nativeElement).toHaveNoViolations();

            fixture.nativeElement.remove();
        });

        it('has no axe violations for a titled and an icon-only item', async () => {
            vi.useRealTimers();

            const fixture = TestBed.createComponent(TestItemApp);

            fixture.detectChanges();
            document.body.appendChild(fixture.nativeElement);

            await expect(fixture.nativeElement).toHaveNoViolations();

            fixture.nativeElement.remove();
        });

        it('has no axe violations for a collapsed vertical navbar', async () => {
            vi.useRealTimers();

            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();
            document.body.appendChild(fixture.nativeElement);

            await expect(fixture.nativeElement).toHaveNoViolations();

            fixture.nativeElement.remove();
        });

        it('has no axe violations for an expanded vertical navbar', async () => {
            vi.useRealTimers();

            const fixture = TestBed.createComponent(TestVerticalApp);

            fixture.detectChanges();

            const navbar = fixture.debugElement.query(By.directive(KbqVerticalNavbar))
                .componentInstance as KbqVerticalNavbar;

            navbar.expanded.set(true);
            fixture.detectChanges();
            document.body.appendChild(fixture.nativeElement);

            await expect(fixture.nativeElement).toHaveNoViolations();

            fixture.nativeElement.remove();
        });
    });
});

describe('overlay layer', () => {
    let fixture: ComponentFixture<TestInOverlayLayerApp>;

    const getOpenedPanelContainer = (trigger: KbqDropdownTrigger): Element | null => {
        trigger.open();
        fixture.detectChanges();

        return document.querySelector('.cdk-overlay-pane')!.closest('.cdk-overlay-container');
    };

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestInOverlayLayerApp] });
        fixture = TestBed.createComponent(TestInOverlayLayerApp);
        fixture.detectChanges();
    });

    it('should keep the panels opened from a horizontal navbar in the application-wide container', () => {
        expect(getOpenedPanelContainer(fixture.componentInstance.horizontalTrigger())).toBe(
            TestBed.inject(OverlayContainer).getContainerElement()
        );
    });

    it('should keep the panels opened from a vertical navbar in the application-wide container', () => {
        expect(getOpenedPanelContainer(fixture.componentInstance.verticalTrigger())).toBe(
            TestBed.inject(OverlayContainer).getContainerElement()
        );
    });
});

/**
 * jsdom performs no layout, so the collapse algorithm has nothing to measure. These stubs stand in for the
 * browser's answer to "how much room is there, how much does every element in a container take, and how much does
 * an item free by collapsing?".
 */
/**
 * The consumer's items of a navbar: every `kbq-navbar-item` but the internal «Ещё» trigger, which is one as well.
 */
const queryNavbarItems = (root: DebugElement): DebugElement[] =>
    root
        .queryAll(By.directive(KbqNavbarItem))
        .filter((item) => !item.nativeElement.classList.contains('kbq-navbar__more-trigger'));

const stubNavbarWidths = (
    root: DebugElement,
    { navbar, item, collapsible, more = 50 }: { navbar: number; item: number; collapsible?: number; more?: number }
): void => {
    const navbarEl = root.query(By.directive(KbqNavbar)).nativeElement as HTMLElement;

    navbarEl.getBoundingClientRect = () => ({ width: navbar }) as DOMRect;

    for (const container of Array.from(navbarEl.children)) {
        for (const child of Array.from(container.children)) {
            child.getBoundingClientRect = () =>
                ({
                    width: child.classList.contains('kbq-navbar-item_collapsed')
                        ? Math.max(item - (collapsible ?? item), 0)
                        : item
                }) as DOMRect;
        }
    }

    // The «Ещё» trigger joins the content only once the engine shows it, so it is stubbed apart.
    const moreTrigger = root.query(By.css('.kbq-navbar__more-trigger'));

    if (moreTrigger) {
        moreTrigger.nativeElement.getBoundingClientRect = () => ({ width: more }) as DOMRect;
    }

    queryNavbarItems(root).forEach((el) => {
        const navbarItem = el.componentInstance as KbqNavbarItem;

        navbarItem.measureWidths = () => {};

        navbarItem.getCollapsibleWidth = () => collapsible ?? item;
    });
};

@Component({
    selector: 'test-app',
    imports: [KbqNavbarModule, KbqIconModule],
    templateUrl: './navbar.component.html'
})
class TestApp {
    counter: number = 0;
    navbarContainerWidth: number = 915;

    onItemClick(disabledItem?: KbqNavbarItem) {
        if (disabledItem?.navbarFocusableItem.disabled) {
            return;
        }

        this.counter++;
    }
}

@Component({
    selector: 'test-item-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item
                    [collapsable]="collapsable"
                    [collapsedText]="collapsedText"
                    [kbqTooltipDisabled]="tooltipDisabled"
                    (click)="clicks = clicks + 1"
                >
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>Item with title</kbq-navbar-title>
                </kbq-navbar-item>
                <kbq-navbar-item aria-label="Play">
                    <i kbq-icon="kbq-play_16"></i>
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestItemApp {
    collapsedText: string = '';
    collapsable: boolean = true;
    tooltipDisabled: boolean | undefined = undefined;
    clicks = 0;
}

@Component({
    selector: 'test-nested-button-app',
    imports: [KbqNavbarModule, KbqButtonModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item>
                    <kbq-navbar-title>First</kbq-navbar-title>
                </kbq-navbar-item>
                <kbq-navbar-item>
                    <button kbq-button>Action</button>
                </kbq-navbar-item>
                <kbq-navbar-item>
                    <kbq-navbar-title>Last</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestNestedButtonApp {}

@Component({
    selector: 'test-bound-tab-index-app',
    imports: [KbqNavbarModule],
    template: `
        <kbq-navbar [(tabIndex)]="tabIndex" (tabIndexChange)="tabIndexChanges.push($event)">
            <kbq-navbar-container>
                @if (showItem) {
                    <kbq-navbar-item>
                        <kbq-navbar-title>Item</kbq-navbar-title>
                    </kbq-navbar-item>
                }
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestBoundTabIndexApp {
    tabIndex = 0;
    showItem = true;
    readonly tabIndexChanges: number[] = [];
}

@Component({
    selector: 'test-item-suffix-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <a href="#" id="suffix-only" kbq-navbar-item>
                    <kbq-navbar-title>External resource</kbq-navbar-title>
                    <i kbq-icon="kbq-arrow-up-right-from-square_16" kbqNavbarItemSuffix></i>
                </a>
                <a href="#" id="wrapped-suffix" kbq-navbar-item>
                    <kbq-navbar-title>Wrapped suffix</kbq-navbar-title>
                    <span kbqNavbarItemSuffix><i kbq-icon="kbq-arrow-up-right-from-square_16"></i></span>
                </a>
                <a href="#" id="leading-and-suffix" kbq-navbar-item>
                    <i kbq-icon="kbq-book-open_16"></i>
                    <kbq-navbar-title>Documentation</kbq-navbar-title>
                    <i kbq-icon="kbq-arrow-up-right-from-square_16" kbqNavbarItemSuffix></i>
                </a>
                <a href="#" id="unmarked" kbq-navbar-item>
                    <kbq-navbar-title>Unmarked</kbq-navbar-title>
                    <i kbq-icon="kbq-arrow-up-right-from-square_16"></i>
                </a>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestItemSuffixApp {}

@Component({
    selector: 'test-item-custom-content-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <a href="#" id="marked" kbq-navbar-item>
                    <div kbqNavbarItemContent><div class="custom-content-logo"></div></div>
                    <kbq-navbar-title>Orbit</kbq-navbar-title>
                </a>
                <a href="#" id="unmarked" kbq-navbar-item>
                    <kbq-navbar-title>Plain item</kbq-navbar-title>
                    <div class="custom-content-logo"></div>
                </a>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestItemCustomContentApp {}

@Component({
    selector: 'test-navbar-custom-trigger',
    template: `
        <button type="button">Open</button>
    `,
    providers: [{ provide: KBQ_NAVBAR_ITEM_TRIGGER, useExisting: forwardRef(() => TestNavbarCustomTriggerComponent) }]
})
class TestNavbarCustomTriggerComponent implements KbqNavbarItemTrigger {
    hasFocus = false;
    readonly focus = vi.fn();
    readonly focusViaKeyboard = vi.fn();
}

@Component({
    selector: 'test-item-custom-trigger-app',
    imports: [KbqNavbarModule, TestNavbarCustomTriggerComponent],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item id="custom-trigger">
                    <test-navbar-custom-trigger />
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestItemCustomTriggerApp {}

@Component({
    selector: 'test-collapse-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                @if (asLinks) {
                    <a href="#" kbq-navbar-item>
                        <i kbq-icon="kbq-circle-info_16"></i>
                        <kbq-navbar-title>Link item</kbq-navbar-title>
                    </a>
                }
                <kbq-navbar-item>
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>First</kbq-navbar-title>
                </kbq-navbar-item>
                <kbq-navbar-divider />
                <kbq-navbar-item>
                    <i kbq-icon="kbq-play_16"></i>
                    <kbq-navbar-title>Second</kbq-navbar-title>
                </kbq-navbar-item>
                <kbq-navbar-item>
                    <i kbq-icon="kbq-pause_16"></i>
                    <kbq-navbar-title>Third</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestCollapseApp {
    asLinks = false;
}

@Component({
    selector: 'test-collapse-dropdown-app',
    imports: [KbqNavbarModule, KbqIconModule, KbqDropdownModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item [kbqDropdownTriggerFor]="dropdown">
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>Dropdown</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class TestCollapseDropdownApp {}

/** An icon-only item, a divider, titled items and an `alwaysVisible` one: the third fit stage over them. */
@Component({
    selector: 'test-more-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item>
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>First</kbq-navbar-title>
                </kbq-navbar-item>
                <kbq-navbar-item collapsedText="Clock" aria-label="Clock">
                    <i kbq-icon="kbq-clock_16"></i>
                </kbq-navbar-item>
                <kbq-navbar-divider />
                <kbq-navbar-item>
                    <i kbq-icon="kbq-play_16"></i>
                    <kbq-navbar-title>Third</kbq-navbar-title>
                </kbq-navbar-item>
                <kbq-navbar-item alwaysVisible>
                    <i kbq-icon="kbq-pause_16"></i>
                    <kbq-navbar-title>Pinned</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestMoreApp {}

/** The label chain of an icon-only item over its row in the «More» panel: collapsedText, aria-label, tooltip. */
@Component({
    selector: 'test-more-panel-text-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item>
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>Anchor</kbq-navbar-title>
                </kbq-navbar-item>
                <kbq-navbar-item [collapsedText]="collapsedText" [aria-label]="ariaLabel" [tooltipText]="tooltipText">
                    <i kbq-icon="kbq-bell_16"></i>
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestMorePanelTextApp {
    collapsedText = '';
    ariaLabel: string | null = null;
    tooltipText = '';
}

@Component({
    selector: 'test-two-containers-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item>
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>First</kbq-navbar-title>
                </kbq-navbar-item>
                <kbq-navbar-item>
                    <i kbq-icon="kbq-play_16"></i>
                    <kbq-navbar-title>Second</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
            <!-- jsdom loads no component styles, so the gap the stylesheet puts between containers is inline. -->
            <kbq-navbar-container style="margin-left: 24px">
                <kbq-navbar-item aria-label="Settings">
                    <i kbq-icon="kbq-gear_16"></i>
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestTwoContainersApp {}

@Component({
    selector: 'test-title-app',
    imports: [KbqNavbarModule],
    template: `
        <kbq-navbar-title>{{ titleText }}</kbq-navbar-title>
    `
})
class TestTitleApp {
    titleText: string = '';
}

@Component({
    selector: 'test-brand-app',
    imports: [KbqNavbarModule],
    template: `
        <kbq-vertical-navbar>
            <kbq-navbar-container>
                <a href="#" kbq-navbar-brand [collapsedText]="collapsedText">
                    <div kbq-navbar-title>App Name</div>
                </a>
            </kbq-navbar-container>
        </kbq-vertical-navbar>
    `
})
class TestBrandApp {
    collapsedText: string = '';
}

@Component({
    selector: 'test-non-anchor-brand-app',
    imports: [KbqNavbarModule, KbqIconModule, KbqButtonModule],
    template: `
        <kbq-vertical-navbar>
            <kbq-navbar-container>
                <div kbq-navbar-brand>
                    <div kbq-navbar-title>App Name</div>
                    @if (withButton) {
                        <button kbq-button>Action</button>
                    }
                </div>
            </kbq-navbar-container>
        </kbq-vertical-navbar>
    `
})
class TestNonAnchorBrandApp {
    withButton = false;
}

@Component({
    selector: 'test-disabled-brand-app',
    imports: [KbqNavbarModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <a href="#" kbq-navbar-brand disabled (click)="clicked = true">
                    <div kbq-navbar-title>App Name</div>
                </a>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestDisabledBrandApp {
    clicked = false;
}

@Component({
    selector: 'test-brand-long-title-app',
    imports: [KbqNavbarModule],
    template: `
        <kbq-vertical-navbar [expanded]="expanded">
            <kbq-navbar-container>
                <a href="#" kbq-navbar-brand>
                    <div kbq-navbar-title>{{ titleText }}</div>
                </a>
            </kbq-navbar-container>
        </kbq-vertical-navbar>
    `
})
class TestBrandLongTitleApp {
    titleText: string = 'App Name';
    expanded: boolean = true;
}

@Component({
    selector: 'test-brand-horizontal-app',
    imports: [KbqNavbarModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <a href="#" kbq-navbar-brand>
                    <div kbq-navbar-title>App Name</div>
                </a>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestBrandHorizontalApp {}

@Component({
    selector: 'test-vertical-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-vertical-navbar [openOver]="openOver">
            <kbq-navbar-container>
                <kbq-navbar-item>
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>First item</kbq-navbar-title>
                </kbq-navbar-item>
                <kbq-navbar-item>
                    <i kbq-icon="kbq-play_16"></i>
                    <kbq-navbar-title>Second item</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
            <button kbq-navbar-toggle></button>
        </kbq-vertical-navbar>
    `
})
class TestVerticalApp {
    openOver = false;
}

@Component({
    selector: 'test-vertical-item-title-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-vertical-navbar [expanded]="expanded">
            <kbq-navbar-container>
                <kbq-navbar-item>
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>{{ titleText }}</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
            <button kbq-navbar-toggle></button>
        </kbq-vertical-navbar>
    `
})
class TestVerticalItemTitleApp {
    readonly title = viewChild.required(KbqNavbarTitle, { read: ElementRef<HTMLElement> });

    titleText = 'User Management and Access Control';
    expanded = false;
}

@Component({
    selector: 'test-vertical-bento-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-vertical-navbar [expanded]="true">
            <kbq-navbar-container>
                <kbq-navbar-item bento>
                    <i kbq-icon="kbq-bento-menu_16"></i>
                    <kbq-navbar-title>Services</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
            <button kbq-navbar-toggle></button>
        </kbq-vertical-navbar>
    `
})
class TestVerticalBentoApp {}

@Component({
    selector: 'test-two-vertical-navbars-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        @for (navbar of navbars; track navbar) {
            <kbq-vertical-navbar>
                <kbq-navbar-container>
                    <kbq-navbar-item>
                        <i kbq-icon="kbq-circle-info_16"></i>
                        <kbq-navbar-title>{{ navbar }}</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>
                <button kbq-navbar-toggle></button>
            </kbq-vertical-navbar>
        }
    `
})
class TestTwoVerticalNavbarsApp {
    readonly navbars = ['first', 'second'];
}

@Component({
    selector: 'test-vertical-dropdown-app',
    imports: [KbqNavbarModule, KbqIconModule, KbqDropdownModule],
    template: `
        <kbq-vertical-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item [kbqDropdownTriggerFor]="dropdown">
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>With dropdown</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
            <button kbq-navbar-toggle></button>
        </kbq-vertical-navbar>

        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class TestVerticalDropdownApp {}

const EXTERNAL_NAVBAR_CONFIGURATION = { toggle: { expand: 'Open it', collapse: 'Close it' } };

@Component({
    selector: 'test-external-config-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-vertical-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item>
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>First item</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
            <button kbq-navbar-toggle></button>
        </kbq-vertical-navbar>
    `,
    providers: [{ provide: KBQ_NAVBAR_LOCALE_CONFIGURATION, useValue: EXTERNAL_NAVBAR_CONFIGURATION }]
})
class TestExternalConfigApp {}

@Component({
    selector: 'test-dropdown-tooltip-app',
    imports: [KbqNavbarModule, KbqIconModule, KbqDropdownModule],
    template: `
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>

        <kbq-vertical-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item #verticalTrigger="kbqDropdownTrigger" bento [kbqDropdownTriggerFor]="dropdown">
                    <i kbq-icon="kbq-bento-menu_16" color="contrast"></i>
                    <kbq-navbar-title>All apps</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
            <button kbq-navbar-toggle></button>
        </kbq-vertical-navbar>

        <kbq-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item
                    #horizontalTrigger="kbqDropdownTrigger"
                    tooltipText="All apps"
                    [kbqDropdownTriggerFor]="horizontalDropdown"
                >
                    <i kbq-icon="kbq-bento-menu_16" color="contrast"></i>
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>

        <kbq-dropdown #horizontalDropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class TestDropdownTooltipApp {
    readonly verticalTrigger = viewChild.required('verticalTrigger', { read: KbqDropdownTrigger });
    readonly horizontalTrigger = viewChild.required('horizontalTrigger', { read: KbqDropdownTrigger });
}

/** The tooltip directive is imported on purpose: navbar hosts own a tooltip and must not match it a second time. */
@Component({
    selector: 'test-tooltip-app',
    imports: [KbqNavbarModule, KbqIconModule, KbqToolTipModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <a href="#" kbq-navbar-brand tooltipText="Brand">
                    <kbq-navbar-logo>
                        <i kbq-icon="kbq-circle-info_16"></i>
                    </kbq-navbar-logo>
                </a>
                <kbq-navbar-item tooltipText="Notifications">
                    <i kbq-icon="kbq-circle-info_16"></i>
                </kbq-navbar-item>
                <button kbq-navbar-item tooltipText="Settings">
                    <i kbq-icon="kbq-play_16"></i>
                </button>
            </kbq-navbar-container>
        </kbq-navbar>

        <button id="plain" kbqTooltip="Plain"></button>
    `
})
class TestTooltipApp {}

@Component({
    selector: 'test-tooltip-selector-app',
    imports: [KbqNavbarModule, KbqIconModule, KbqToolTipModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item kbqTooltip="Notifications">
                    <i kbq-icon="kbq-circle-info_16"></i>
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>
    `
})
class TestTooltipSelectorApp {}

@Component({
    selector: 'test-nested-tooltip-defaults-app',
    imports: [KbqNavbarModule, KbqIconModule, KbqToolTipModule],
    template: `
        <kbq-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item>
                    <button
                        id="nested-horizontal"
                        kbqTooltip="Horizontal"
                        [kbqTooltipOffset]="horizontalOffset"
                    ></button>
                </kbq-navbar-item>
            </kbq-navbar-container>
        </kbq-navbar>

        <kbq-vertical-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item>
                    <button id="nested-vertical" kbqTooltip="Vertical" [kbqTooltipOffset]="verticalOffset"></button>
                </kbq-navbar-item>
            </kbq-navbar-container>
            <button kbq-navbar-toggle></button>
        </kbq-vertical-navbar>

        <kbq-navbar-item id="standalone-item" />
    `
})
class TestNestedTooltipDefaultsApp {
    horizontalOffset: number | null | undefined;
    verticalOffset: number | null | undefined;
}

@Component({
    selector: 'test-in-overlay-layer-app',
    imports: [KbqNavbarModule, KbqDropdownModule, KbqOverlayLayer],
    template: `
        <div kbqOverlayLayer>
            <kbq-navbar>
                <kbq-navbar-container>
                    <kbq-navbar-item
                        #horizontalTrigger="kbqDropdownTrigger"
                        [kbqDropdownTriggerFor]="horizontalDropdown"
                    >
                        <kbq-navbar-title>Horizontal</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>
            </kbq-navbar>

            <kbq-vertical-navbar>
                <kbq-navbar-container>
                    <kbq-navbar-item #verticalTrigger="kbqDropdownTrigger" [kbqDropdownTriggerFor]="verticalDropdown">
                        <kbq-navbar-title>Vertical</kbq-navbar-title>
                    </kbq-navbar-item>
                </kbq-navbar-container>
            </kbq-vertical-navbar>

            <kbq-dropdown #horizontalDropdown="kbqDropdown">
                <button kbq-dropdown-item>Item</button>
            </kbq-dropdown>

            <kbq-dropdown #verticalDropdown="kbqDropdown">
                <button kbq-dropdown-item>Item</button>
            </kbq-dropdown>
        </div>
    `
})
class TestInOverlayLayerApp {
    readonly horizontalTrigger = viewChild.required('horizontalTrigger', { read: KbqDropdownTrigger });
    readonly verticalTrigger = viewChild.required('verticalTrigger', { read: KbqDropdownTrigger });
}

/** Caps the runs of an effect that would otherwise loop, so that a regression fails instead of hanging. */
const EFFECT_RUN_LIMIT = 10;

@Component({
    selector: 'test-vertical-driven-by-effect-app',
    imports: [KbqNavbarModule, KbqIconModule],
    template: `
        <kbq-vertical-navbar>
            <kbq-navbar-container>
                <kbq-navbar-item>
                    <i kbq-icon="kbq-circle-info_16"></i>
                    <kbq-navbar-title>First item</kbq-navbar-title>
                </kbq-navbar-item>
            </kbq-navbar-container>
            <button kbq-navbar-toggle></button>
        </kbq-vertical-navbar>
    `
})
class TestVerticalDrivenByEffectApp {
    readonly navbar = viewChild.required(KbqVerticalNavbar);
    readonly toggle = viewChild.required(KbqNavbarToggle);

    readonly action = signal<'navbar' | 'toggle' | null>(null);
    runs = 0;

    constructor() {
        effect(() => {
            const action = this.action();

            if (!action || this.runs === EFFECT_RUN_LIMIT) return;

            this.runs++;

            if (action === 'navbar') {
                this.navbar().toggle();
            } else {
                this.toggle().toggle();
            }
        });
    }
}
