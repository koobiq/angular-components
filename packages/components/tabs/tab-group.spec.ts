import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FocusMonitor } from '@angular/cdk/a11y';
import { ENTER, LEFT_ARROW, SPACE, TAB } from '@angular/cdk/keycodes';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import { AsyncPipe } from '@angular/common';
import {
    type AfterViewInit,
    ChangeDetectorRef,
    Component,
    type DebugElement,
    effect,
    inject,
    type OnInit,
    signal,
    type Type,
    viewChild,
    viewChildren
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Observable, Subject } from 'rxjs';
import { KbqBadgeModule } from '@koobiq/components/badge';
import {
    createKeyboardEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    KBQ_PARENT_ANIMATION_COMPONENT,
    KBQ_STATE_STORE,
    KbqStateSavingService,
    type KbqStateStore
} from '@koobiq/components/core';
import { KbqIconButton, KbqIconModule } from '@koobiq/components/icon';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { KbqTab } from './tab.component';
import { KBQ_TABS_CONFIG, KbqTabGroup, type KbqTabHeaderPosition, type KbqTabSelectBy } from './tab-group.component';
import { KbqTabHeader } from './tab-header.component';
import { KbqTabsModule } from './tabs.module';

/** Debounce the group applies to header resizes. See `RESIZE_DEBOUNCE_INTERVAL`. */
const RESIZE_DEBOUNCE_INTERVAL = 100;

/** Stands in for the CDK observer, which never emits under jsdom. */
class MockSharedResizeObserver {
    private readonly entries = new Subject<ResizeObserverEntry[]>();

    observe(_element: Element): Observable<ResizeObserverEntry[]> {
        return this.entries.asObservable();
    }

    trigger(): void {
        this.entries.next([]);
    }
}

describe('KbqTabGroup', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                KbqTabsModule,
                SimpleTabsTestApp,
                SimpleDynamicTabsTestApp,
                AsyncTabsTestApp,
                DisabledTabsTestApp,
                TabGroupWithSimpleApi,
                TemplateTabs,
                TabGroupWithIsActiveBinding,
                TabGroupWithSelectedIndexBinding,
                TestSelectionByIndexOrTabIdApp,
                TabsWithDisabledFirstTab,
                TabsWithDisabledFirstTabAndSelectedIndex,
                TabsWithTooltipTitle
            ]
        }).compileComponents();
    });

    describe('basic behavior', () => {
        let fixture: ComponentFixture<SimpleTabsTestApp>;
        let element: HTMLElement;

        beforeEach(() => {
            fixture = TestBed.createComponent(SimpleTabsTestApp);
            element = fixture.nativeElement;
        });

        it('should default to the first tab', () => {
            checkSelectedIndex(1, fixture);
        });

        it('will properly load content on first change detection pass', () => {
            fixture.detectChanges();
            expect(element.querySelectorAll('.kbq-tab-body')[1].querySelectorAll('span').length).toBe(3);
        });

        it('should put the header above when the bound headerPosition turns undefined', () => {
            fixture.componentInstance.headerPosition = 'below';
            fixture.detectChanges();

            const tabGroup: KbqTabGroup = fixture.debugElement.query(By.directive(KbqTabGroup)).componentInstance;
            const tabGroupNode: HTMLElement = element.querySelector('kbq-tab-group')!;

            expect(tabGroupNode.classList).toContain('kbq-tab-group_inverted-header');

            fixture.componentInstance.headerPosition = undefined;
            fixture.detectChanges();

            expect(tabGroup.headerPosition).toBe('above');
            expect(tabGroupNode.classList).not.toContain('kbq-tab-group_inverted-header');
        });

        it('should change selected index on click', async () => {
            const component = fixture.debugElement.componentInstance;

            component.selectedIndex = 0;
            fixture.detectChanges();
            await fixture.whenStable();
            checkSelectedIndex(0, fixture);

            fixture.debugElement.queryAll(By.css('.kbq-tab-label'))[1].nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();
            checkSelectedIndex(1, fixture);

            fixture.debugElement.queryAll(By.css('.kbq-tab-label'))[2].nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();
            checkSelectedIndex(2, fixture);
        });

        it('should support two-way binding for selectedIndex', async () => {
            const component = fixture.componentInstance;

            component.selectedIndex = 0;

            fixture.detectChanges();

            const tabLabel = fixture.debugElement.queryAll(By.css('.kbq-tab-label'))[1];

            tabLabel.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(component.selectedIndex).toBe(1);
        });

        it('should set to correct tab on fast change', async () => {
            vi.useFakeTimers();

            const component = fixture.componentInstance;

            component.selectedIndex = 0;
            fixture.detectChanges();

            await vi.advanceTimersByTimeAsync(1);
            component.selectedIndex = 1;
            fixture.detectChanges();

            await vi.advanceTimersByTimeAsync(1);
            component.selectedIndex = 0;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(component.selectedIndex).toBe(0);
        });

        it('should change tabs based on selectedIndex', async () => {
            const component = fixture.componentInstance;
            const tabComponent = fixture.debugElement.query(By.css('kbq-tab-group')).componentInstance;

            const handleSelectionSpyFn = vi.spyOn(component, 'handleSelection');

            checkSelectedIndex(1, fixture);

            tabComponent.selectedIndex = 2;

            checkSelectedIndex(2, fixture);
            await fixture.whenStable();

            expect(handleSelectionSpyFn).toHaveBeenCalledTimes(1);
            expect(component.selectEvent.index).toBe(2);
        });

        it('should update tab positions when selected index is changed', () => {
            fixture.detectChanges();
            const component: KbqTabGroup = fixture.debugElement.query(By.css('kbq-tab-group')).componentInstance;
            const tabs: KbqTab[] = component.tabs.toArray();

            expect(tabs[0].position).toBeLessThan(0);
            expect(tabs[1].position).toBe(0);
            expect(tabs[2].position).toBeGreaterThan(0);

            component.selectedIndex = 2;
            fixture.detectChanges();
            expect(tabs[0].position).toBeLessThan(0);
            expect(tabs[1].position).toBeLessThan(0);
            expect(tabs[2].position).toBe(0);

            component.selectedIndex = 0;
            fixture.detectChanges();
            expect(tabs[0].position).toBe(0);
            expect(tabs[1].position).toBeGreaterThan(0);
            expect(tabs[2].position).toBeGreaterThan(0);
        });

        it('should clamp the selected index to the size of the number of tabs', () => {
            fixture.detectChanges();
            const component: KbqTabGroup = fixture.debugElement.query(By.css('kbq-tab-group')).componentInstance;

            fixture.componentInstance.selectedIndex = -1;
            fixture.detectChanges();
            expect(component.selectedIndex).toBe(0);

            fixture.componentInstance.selectedIndex = 3;
            fixture.detectChanges();
            expect(component.selectedIndex).toBe(2);
        });

        it('should not crash when setting the selected index to NaN', () => {
            const component = fixture.debugElement.componentInstance;

            expect(() => {
                component.selectedIndex = NaN;
                fixture.detectChanges();
            }).not.toThrow();
        });

        it('should set the isActive flag on each of the tabs', async () => {
            fixture.detectChanges();
            await fixture.whenStable();

            const tabs = fixture.componentInstance.tabs();

            expect(tabs[0].isActive).toBe(false);
            expect(tabs[1].isActive).toBe(true);
            expect(tabs[2].isActive).toBe(false);

            fixture.componentInstance.selectedIndex = 2;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(tabs[0].isActive).toBe(false);
            expect(tabs[1].isActive).toBe(false);
            expect(tabs[2].isActive).toBe(true);
        });

        it('should fire animation done event', async () => {
            fixture.detectChanges();

            const animationDoneSpyFn = vi.spyOn(fixture.componentInstance, 'animationDone');
            // Tab two is already selected; the event comes with switching to another one.
            const tabLabel = fixture.debugElement.queryAll(By.css('.kbq-tab-label'))[2];

            tabLabel.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(animationDoneSpyFn).toHaveBeenCalled();
        });

        it('should emit focusChange event on click', () => {
            const handleFocusSpyFn = vi.spyOn(fixture.componentInstance, 'handleFocus');

            fixture.detectChanges();

            const tabLabels = fixture.debugElement.queryAll(By.css('.kbq-tab-label'));

            expect(handleFocusSpyFn).toHaveBeenCalledTimes(0);

            tabLabels[2].nativeElement.click();
            fixture.detectChanges();

            expect(handleFocusSpyFn).toHaveBeenCalledTimes(1);
            expect(handleFocusSpyFn).toHaveBeenCalledWith(expect.objectContaining({ index: 2 }));
        });

        it('should emit focusChange on arrow key navigation', () => {
            const handleFocusSpyFn = vi.spyOn(fixture.componentInstance, 'handleFocus');

            fixture.detectChanges();

            const tabLabels = fixture.debugElement.queryAll(By.css('.kbq-tab-label'));
            const tabLabelContainer = fixture.debugElement.query(By.css('.kbq-tab-header__container'))
                .nativeElement as HTMLElement;

            expect(handleFocusSpyFn).toHaveBeenCalledTimes(0);

            // In order to verify that the `focusChange` event also fires with the correct
            // index, we focus the second tab before testing the keyboard navigation.
            tabLabels[2].nativeElement.click();
            fixture.detectChanges();

            expect(handleFocusSpyFn).toHaveBeenCalledTimes(1);

            dispatchKeyboardEvent(tabLabelContainer, 'keydown', LEFT_ARROW);

            expect(handleFocusSpyFn).toHaveBeenCalledTimes(2);
            expect(handleFocusSpyFn).toHaveBeenCalledWith(expect.objectContaining({ index: 1 }));
        });
    });

    describe('animation duration', () => {
        it('should fall back to the configured duration when the bound animationDuration turns undefined', () => {
            TestBed.configureTestingModule({
                providers: [{ provide: KBQ_TABS_CONFIG, useValue: { animationDuration: '300ms' } }]
            });

            const fixture = TestBed.createComponent(SimpleTabsTestApp);

            fixture.componentInstance.animationDuration = '500ms';
            fixture.detectChanges();

            const tabGroup: KbqTabGroup = fixture.debugElement.query(By.directive(KbqTabGroup)).componentInstance;

            expect(tabGroup.animationDuration).toBe('500ms');

            fixture.componentInstance.animationDuration = undefined;
            fixture.detectChanges();

            expect(tabGroup.animationDuration).toBe('300ms');
        });
    });

    describe('disable tabs', () => {
        let fixture: ComponentFixture<DisabledTabsTestApp>;
        let headerList: DebugElement;

        beforeEach(() => {
            fixture = TestBed.createComponent(DisabledTabsTestApp);
            headerList = fixture.debugElement.query(By.css('.kbq-tab-list__content'));
        });

        it('should have one disabled tab', () => {
            fixture.detectChanges();
            const labels = headerList.queryAll(By.css('[aria-disabled="true"]'));

            expect(labels.length).toBe(1);
        });

        it('should set the disabled flag on tab', () => {
            fixture.detectChanges();

            const tabs = fixture.componentInstance.tabs();
            let labels = headerList.queryAll(By.css('[aria-disabled="true"]'));

            expect(tabs[2].disabled).toBe(false);
            expect(labels.length).toBe(1);

            fixture.componentInstance.isDisabled = true;
            fixture.detectChanges();

            expect(tabs[2].disabled).toBe(true);
            labels = headerList.queryAll(By.css('[aria-disabled="true"]'));
            expect(labels.length).toBe(2);
        });

        it('should mark a disabled tab with aria-disabled rather than a bare disabled attribute', () => {
            fixture.detectChanges();

            const labels = headerList.queryAll(By.css('[role="tab"]'));

            // `disabled` is an HTML attribute of form controls only, and no assistive technology reads
            // it off a div.
            expect(labels.some((label) => label.nativeElement.hasAttribute('disabled'))).toBe(false);
            expect(labels[1].nativeElement.getAttribute('aria-disabled')).toBe('true');
            expect(labels[0].nativeElement.getAttribute('aria-disabled')).toBe('false');
        });

        it('should keep exactly one tab in the tab order when the selected tab is disabled', () => {
            const disabledFirst = TestBed.createComponent(TabsWithDisabledFirstTab);

            disabledFirst.detectChanges();

            const labels: HTMLElement[] = Array.from(disabledFirst.nativeElement.querySelectorAll('[role="tab"]'));

            expect(labels.map((label) => label.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
        });

        it('should default the selection to the first enabled tab', () => {
            const disabledFirst = TestBed.createComponent(TabsWithDisabledFirstTab);

            disabledFirst.detectChanges();

            expect(disabledFirst.componentInstance.tabGroup().selectedIndex).toBe(1);
        });

        it.each([undefined, null])('should restore the default selection for a bound %s selectedIndex', (value) => {
            const disabledFirst = TestBed.createComponent(TabsWithDisabledFirstTabAndSelectedIndex);

            disabledFirst.detectChanges();

            expect(disabledFirst.componentInstance.tabGroup().selectedIndex).toBe(2);

            disabledFirst.componentInstance.selectedIndex = value;
            disabledFirst.detectChanges();

            expect(disabledFirst.componentInstance.tabGroup().selectedIndex).toBe(1);
        });

        it('should put the tab stop on the selected tab from the very first render', () => {
            // The labels are projected content of `KbqTabGroup`'s own template, so their
            // `[attr.tabindex]` is evaluated before the header's `ngAfterContentInit` builds the
            // `FocusKeyManager`. Reading the header's focus position before that point must fall back
            // to the selection, not to index 0, or a group opened on any tab but the first hands the
            // tab stop to the wrong tab until the next animation frame repaints it.
            const selectedSecond = TestBed.createComponent(SimpleTabsTestApp);

            selectedSecond.detectChanges();

            const labels: HTMLElement[] = Array.from(selectedSecond.nativeElement.querySelectorAll('[role="tab"]'));

            expect(selectedSecond.componentInstance.selectedIndex).toBe(1);
            expect(labels.map((label) => label.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
        });
    });

    describe('dynamic binding tabs', () => {
        let fixture: ComponentFixture<SimpleDynamicTabsTestApp>;

        beforeEach(async () => {
            fixture = TestBed.createComponent(SimpleDynamicTabsTestApp);
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();
        });

        it('should be able to add a new tab, select it, and have correct origin position', async () => {
            const component: KbqTabGroup = fixture.debugElement.query(By.css('kbq-tab-group')).componentInstance;

            let tabs: KbqTab[] = component.tabs.toArray();

            expect(tabs[0].origin).toBe(null);
            expect(tabs[1].origin).toBe(0);
            expect(tabs[2].origin).toBe(null);

            fixture.componentInstance.tabs.push({ label: 'New tab', content: 'to right of index' });
            fixture.componentInstance.selectedIndex = 4;
            fixture.detectChanges();
            await fixture.whenStable();

            tabs = component.tabs.toArray();
            expect(tabs[3].origin).toBeGreaterThanOrEqual(0);

            fixture.componentInstance.selectedIndex = 0;
            fixture.detectChanges();
            await fixture.whenStable();

            fixture.componentInstance.tabs.push({ label: 'New tab', content: 'to left of index' });
            fixture.detectChanges();
            await fixture.whenStable();

            tabs = component.tabs.toArray();
            expect(tabs[0].origin).toBeLessThan(0);
        });

        it('should update selected index if the last tab removed while selected', async () => {
            const component: KbqTabGroup = fixture.debugElement.query(By.css('kbq-tab-group')).componentInstance;

            const numberOfTabs = component.tabs.length;

            fixture.componentInstance.selectedIndex = numberOfTabs - 1;
            fixture.detectChanges();
            await fixture.whenStable();

            fixture.componentInstance.tabs.pop();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(component.selectedIndex).toBe(numberOfTabs - 2);
        });

        it('should maintain the selected tab if a new tab is added', () => {
            fixture.detectChanges();
            const component: KbqTabGroup = fixture.debugElement.query(By.css('kbq-tab-group')).componentInstance;

            fixture.componentInstance.selectedIndex = 1;
            fixture.detectChanges();

            fixture.componentInstance.tabs.unshift({ label: 'New tab', content: 'at the start' });
            fixture.detectChanges();

            expect(component.selectedIndex).toBe(2);
            expect(component.tabs.toArray()[2].isActive).toBe(true);
        });

        it('should maintain the selected tab if a tab is removed', () => {
            fixture.componentInstance.selectedIndex = 1;
            fixture.detectChanges();

            const component: KbqTabGroup = fixture.debugElement.query(By.css('kbq-tab-group')).componentInstance;

            fixture.componentInstance.tabs.splice(0, 1);
            fixture.detectChanges();

            expect(component.selectedIndex).toBe(0);
            expect(component.tabs.toArray()[0].isActive).toBe(true);
        });

        it('should be able to select a new tab after creation', async () => {
            fixture.detectChanges();
            const component: KbqTabGroup = fixture.debugElement.query(By.css('kbq-tab-group')).componentInstance;

            fixture.componentInstance.tabs.push({ label: 'Last tab', content: 'at the end' });
            fixture.componentInstance.selectedIndex = 3;

            fixture.detectChanges();
            await fixture.whenStable();

            expect(component.selectedIndex).toBe(3);
            expect(component.tabs.toArray()[3].isActive).toBe(true);
        });

        it('should not fire `selectedTabChange` when the amount of tabs changes', async () => {
            fixture.detectChanges();
            fixture.componentInstance.selectedIndex = 1;
            fixture.detectChanges();

            const handleSelectionSpyFn = vi.spyOn(fixture.componentInstance, 'handleSelection');

            fixture.componentInstance.tabs.unshift({ label: 'New tab', content: 'at the start' });
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            expect(handleSelectionSpyFn).not.toHaveBeenCalled();
        });
    });

    describe('async tabs', () => {
        let fixture: ComponentFixture<AsyncTabsTestApp>;

        it('should show tabs when they are available', async () => {
            vi.useFakeTimers();
            fixture = TestBed.createComponent(AsyncTabsTestApp);

            expect(fixture.debugElement.queryAll(By.css('.kbq-tab-label')).length).toBe(0);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(fixture.debugElement.queryAll(By.css('.kbq-tab-label')).length).toBe(2);
        });
    });

    describe('with simple api', () => {
        let fixture: ComponentFixture<TabGroupWithSimpleApi>;
        let tabGroup: KbqTabGroup;

        beforeEach(async () => {
            fixture = TestBed.createComponent(TabGroupWithSimpleApi);
            fixture.detectChanges();
            await fixture.whenStable();

            tabGroup = fixture.debugElement.query(By.directive(KbqTabGroup)).componentInstance as KbqTabGroup;
        });

        it('should support a tab-group with the simple api', async () => {
            expect(getSelectedLabel(fixture).textContent).toMatch('Junk food');
            expect(getSelectedContent(fixture).textContent).toMatch('Pizza, fries');

            tabGroup.selectedIndex = 2;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(getSelectedLabel(fixture).textContent).toMatch('Fruit');
            expect(getSelectedContent(fixture).textContent).toMatch('Apples, grapes');

            fixture.componentInstance.otherLabel = 'Chips';
            fixture.componentInstance.otherContent = 'Salt, vinegar';
            fixture.detectChanges();

            expect(getSelectedLabel(fixture).textContent).toMatch('Chips');
            expect(getSelectedContent(fixture).textContent).toMatch('Salt, vinegar');
        });

        it('should support @ViewChild in the tab content', () => {
            expect(fixture.componentInstance.legumes()).toBeTruthy();
        });

        it('should only have the active tab in the DOM', async () => {
            expect(fixture.nativeElement.textContent).toContain('Pizza, fries');
            expect(fixture.nativeElement.textContent).not.toContain('Peanuts');

            tabGroup.selectedIndex = 3;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(fixture.nativeElement.textContent).not.toContain('Pizza, fries');
            expect(fixture.nativeElement.textContent).toContain('Peanuts');
        });

        it('should support setting the header position', () => {
            const tabGroupNode = fixture.debugElement.query(By.css('kbq-tab-group')).nativeElement;

            expect(tabGroupNode.classList).not.toContain('kbq-tab-group_inverted-header');

            tabGroup.headerPosition = 'below';
            fixture.detectChanges();

            expect(tabGroupNode.classList).toContain('kbq-tab-group_inverted-header');
        });
    });

    describe('lazy loaded tabs', () => {
        it('should lazy load the second tab', async () => {
            const fixture = TestBed.createComponent(TemplateTabs);

            fixture.detectChanges();
            await fixture.whenStable();

            const secondLabel = fixture.debugElement.queryAll(By.css('.kbq-tab-label'))[1];

            secondLabel.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            const child = fixture.debugElement.query(By.css('.child'));

            expect(child.nativeElement).toBeDefined();
        });
    });

    describe('special cases', () => {
        it('should not throw an error when binding isActive to the view', async () => {
            const fixture = TestBed.createComponent(TabGroupWithIsActiveBinding);

            expect(() => fixture.detectChanges()).not.toThrow();
            await fixture.whenStable();
            expect(() => fixture.detectChanges()).not.toThrow();

            expect(fixture.nativeElement.textContent).toContain('pizza is active');
        });

        it('should not throw an error when binding selectedIndex to the view', () => {
            const fixture = TestBed.createComponent(TabGroupWithSelectedIndexBinding);
            const selectedIndex = (): string => fixture.nativeElement.querySelector('.selected-index').textContent;

            expect(() => fixture.detectChanges()).not.toThrow();
            expect(selectedIndex()).toBe('0');

            fixture.debugElement.queryAll(By.css('.kbq-tab-label'))[1].nativeElement.click();

            expect(() => fixture.detectChanges()).not.toThrow();
            expect(selectedIndex()).toBe('1');
        });
    });

    describe('with selection by activeTab input', () => {
        let fixture: ComponentFixture<TestSelectionByIndexOrTabIdApp>;
        let instance: TestSelectionByIndexOrTabIdApp;

        beforeEach(() => {
            fixture = TestBed.createComponent(TestSelectionByIndexOrTabIdApp);
            instance = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should select by number and assign number to binded property', () => {
            const indexToSelect: number = instance.tabs().length - 1;

            expect(instance.selectBy).toEqual(1);
            checkSelectedIndex(instance.selectBy as number, fixture);

            instance.selectBy = indexToSelect;
            fixture.detectChanges();
            checkSelectedIndex(indexToSelect, fixture);
            expect(typeof instance.selectBy).toEqual('number');
        });

        it('should select by string and assign string type to binded property', async () => {
            vi.useFakeTimers();

            const indexToSelect = 0;

            instance.selectBy = instance.tabs().at(indexToSelect)!.tabId();
            expect(instance.selectBy).toEqual('first');
            fixture.detectChanges();
            checkSelectedIndex(indexToSelect, fixture);

            const tabLabels: DebugElement[] = fixture.debugElement.queryAll(By.css('.kbq-tab-label'));

            dispatchMouseEvent(tabLabels[tabLabels.length - 1].nativeElement, 'click');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            checkSelectedIndex(tabLabels.length - 1, fixture);
            expect(typeof instance.selectBy).toEqual('string');
            expect(instance.selectBy).toEqual('last');
            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('label tooltips', () => {
        const labelTooltips = (fixture: ComponentFixture<unknown>): KbqTooltipTrigger[] =>
            fixture.debugElement
                .queryAll(By.css('.kbq-tab-label'))
                .map((label) => label.injector.get(KbqTooltipTrigger));

        it('updates the label tooltip when the bound tooltipTitle changes', () => {
            const fixture = TestBed.createComponent(TabsWithTooltipTitle);

            fixture.detectChanges();

            const [labelTooltip] = labelTooltips(fixture);

            expect(labelTooltip.content).toBe('First hint');

            fixture.componentInstance.tooltipTitle = 'Second hint';
            fixture.detectChanges();

            expect(labelTooltip.content).toBe('Second hint');
        });

        it('clears the label tooltip when the bound tooltipTitle turns undefined', () => {
            const fixture = TestBed.createComponent(TabsWithTooltipTitle);

            fixture.detectChanges();

            const [labelTooltip] = labelTooltips(fixture);
            const [tab] = fixture.componentInstance.tabs();

            fixture.componentInstance.tooltipTitle = undefined;
            fixture.detectChanges();

            expect(tab.tooltipTitle).toBe('');
            expect(labelTooltip.content).toBe('');
        });
    });

    /**
     * Checks that the `selectedIndex` has been updated; checks that the label and body have their
     * respective `active` classes
     */
    function checkSelectedIndex(expectedIndex: number, fixture: ComponentFixture<any>) {
        fixture.detectChanges();

        const tabComponent: KbqTabGroup = fixture.debugElement.query(By.css('kbq-tab-group')).componentInstance;

        expect(tabComponent.selectedIndex).toBe(expectedIndex);

        const tabLabelElement = fixture.debugElement.query(
            By.css(`.kbq-tab-label:nth-of-type(${expectedIndex + 1})`)
        ).nativeElement;

        expect(tabLabelElement.classList.contains('kbq-selected')).toBe(true);

        const tabContentElement = fixture.debugElement.query(
            By.css(`kbq-tab-body:nth-of-type(${expectedIndex + 1})`)
        ).nativeElement;

        expect(tabContentElement.classList.contains('kbq-tab-body__active')).toBe(true);
    }

    function getSelectedLabel(fixture: ComponentFixture<any>): HTMLElement {
        return fixture.nativeElement.querySelector('.kbq-selected');
    }

    function getSelectedContent(fixture: ComponentFixture<any>): HTMLElement {
        return fixture.nativeElement.querySelector('.kbq-tab-body__active');
    }
});

describe('KbqTabGroup ARIA', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqTabsModule, SimpleTabsTestApp, VerticalTabsTestApp]
        }).compileComponents();
    });

    const createFixture = () => {
        const fixture = TestBed.createComponent(SimpleTabsTestApp);

        fixture.detectChanges();

        return fixture;
    };

    const labelsOf = (fixture: ComponentFixture<unknown>): HTMLElement[] =>
        Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));

    const bodiesOf = (fixture: ComponentFixture<unknown>): HTMLElement[] =>
        Array.from(fixture.nativeElement.querySelectorAll('kbq-tab-body'));

    it('should render the label strip as a tablist', () => {
        const fixture = createFixture();
        const tablist = fixture.nativeElement.querySelector('[role="tablist"]');

        expect(tablist).toBeTruthy();
        expect(tablist.getAttribute('aria-owns')).toBe(
            labelsOf(fixture)
                .map((tab) => tab.id)
                .join(' ')
        );
    });

    it('should render every label as a tab', () => {
        const fixture = createFixture();

        expect(labelsOf(fixture).map((label) => label.getAttribute('role'))).toEqual(['tab', 'tab', 'tab']);
    });

    it('should mark only the selected label as selected', () => {
        const fixture = createFixture();

        expect(labelsOf(fixture).map((label) => label.getAttribute('aria-selected'))).toEqual([
            'false',
            'true',
            'false'
        ]);
    });

    it('should point aria-controls of tab N at the id of body N', () => {
        const fixture = createFixture();
        const bodyIds = bodiesOf(fixture).map((body) => body.getAttribute('id'));

        expect(labelsOf(fixture).map((label) => label.getAttribute('aria-controls'))).toEqual(bodyIds);
        expect(bodyIds.every((id) => !!id)).toBe(true);
    });

    it('should point aria-labelledby of body N back at the id of tab N', () => {
        const fixture = createFixture();
        const labelIds = labelsOf(fixture).map((label) => label.getAttribute('id'));

        expect(bodiesOf(fixture).map((body) => body.getAttribute('aria-labelledby'))).toEqual(labelIds);
        expect(labelIds.every((id) => !!id)).toBe(true);
    });

    it('should render every body as a tabpanel and give only the active one a tab stop', () => {
        const fixture = createFixture();
        const bodies = bodiesOf(fixture);

        expect(bodies.map((body) => body.getAttribute('role'))).toEqual(['tabpanel', 'tabpanel', 'tabpanel']);
        expect(bodies.map((body) => body.getAttribute('tabindex'))).toEqual([null, '0', null]);
    });

    it('should announce the orientation of a vertical tablist and nothing on a horizontal one', () => {
        const fixture = createFixture();

        expect(fixture.nativeElement.querySelector('[role="tablist"]').hasAttribute('aria-orientation')).toBe(false);

        const vertical = TestBed.createComponent(VerticalTabsTestApp);

        vertical.detectChanges();

        expect(vertical.nativeElement.querySelector('[role="tablist"]').getAttribute('aria-orientation')).toBe(
            'vertical'
        );
    });

    it('should have no axe violations in either orientation', async () => {
        await expect(createFixture().nativeElement).toHaveNoViolations();

        const vertical = TestBed.createComponent(VerticalTabsTestApp);

        vertical.detectChanges();

        await expect(vertical.nativeElement).toHaveNoViolations();
    });
});

describe('KbqTabGroup vertical binding', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqTabsModule, VerticalTabsTestApp]
        }).compileComponents();
    });

    it('should add and remove the vertical class as the binding changes', () => {
        const fixture = TestBed.createComponent(VerticalTabsTestApp);

        fixture.detectChanges();

        const group: HTMLElement = fixture.nativeElement.querySelector('kbq-tab-group');

        expect(group.classList.contains('kbq-tab-group_vertical')).toBe(true);

        fixture.componentInstance.vertical = false;
        fixture.detectChanges();

        expect(group.classList.contains('kbq-tab-group_vertical')).toBe(false);
    });

    it('should restore pagination when the header stops being vertical', () => {
        const fixture = TestBed.createComponent(VerticalTabsTestApp);

        fixture.detectChanges();

        const header = fixture.debugElement.query(By.directive(KbqTabHeader)).componentInstance as KbqTabHeader;

        expect(header.disablePagination).toBe(true);

        fixture.componentInstance.vertical = false;
        fixture.detectChanges();

        expect(header.disablePagination).toBe(false);
    });

    it('should not overwrite an explicit disablePagination when the header stops being vertical', () => {
        const fixture = TestBed.createComponent(VerticalTabsTestApp);

        fixture.componentInstance.vertical = false;
        fixture.detectChanges();

        const header = fixture.debugElement.query(By.directive(KbqTabHeader)).componentInstance as KbqTabHeader;

        header.disablePagination = true;
        fixture.componentInstance.vertical = true;
        fixture.detectChanges();
        fixture.componentInstance.vertical = false;
        fixture.detectChanges();

        expect(header.disablePagination).toBe(true);
    });
});

describe('KbqTabGroup overflow tooltip', () => {
    let resizeObserver: MockSharedResizeObserver;

    beforeEach(() => {
        resizeObserver = new MockSharedResizeObserver();
        TestBed.configureTestingModule({
            imports: [KbqTabsModule, VerticalTabsTestApp],
            providers: [{ provide: SharedResizeObserver, useValue: resizeObserver }]
        }).compileComponents();

        // `debounceTime` schedules on an interval and then checks the clock.
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    });

    afterEach(() => vi.useRealTimers());

    const overflow = (label: HTMLElement, isOverflown: boolean) => {
        const content = label.querySelector('.kbq-tab-label__content')!;

        Object.defineProperty(content, 'scrollWidth', { configurable: true, value: isOverflown ? 200 : 100 });
        Object.defineProperty(content, 'clientWidth', { configurable: true, value: 100 });
    };

    /** Resizes the header and renders once the debounced re-measure is due. */
    const resize = (fixture: ComponentFixture<unknown>) => {
        resizeObserver.trigger();
        vi.advanceTimersByTime(RESIZE_DEBOUNCE_INTERVAL);
        fixture.detectChanges();
    };

    it('should enable and disable the tooltip as the header is resized', () => {
        const fixture = TestBed.createComponent(VerticalTabsTestApp);

        fixture.detectChanges();

        const group = fixture.debugElement.query(By.directive(KbqTabGroup)).componentInstance as KbqTabGroup;
        const tab = group.tabs.first;
        const label = fixture.debugElement.query(By.css('.kbq-tab-label'));
        const tooltip = label.injector.get(KbqTooltipTrigger);

        expect(tab.isOverflown).toBe(false);
        expect(tooltip.disabled).toBe(true);

        overflow(label.nativeElement, true);
        resize(fixture);

        expect(tab.isOverflown).toBe(true);
        expect(tooltip.disabled).toBe(false);
        expect(tooltip.content).toBe('A very long tab label that can be truncated\n');

        overflow(label.nativeElement, false);
        resize(fixture);

        expect(tab.isOverflown).toBe(false);
        expect(tooltip.disabled).toBe(true);
    });

    it('should ignore resizes while the group is horizontal', () => {
        const fixture = TestBed.createComponent(VerticalTabsTestApp);

        fixture.componentInstance.vertical = false;
        fixture.detectChanges();

        const group = fixture.debugElement.query(By.directive(KbqTabGroup)).componentInstance as KbqTabGroup;

        overflow(fixture.nativeElement.querySelector('.kbq-tab-label'), true);
        resize(fixture);

        expect(group.tabs.first.isOverflown).toBe(false);
    });

    it('should show the overflow tooltip when the tab is keyboard-focused', async () => {
        vi.useFakeTimers();

        const fixture = TestBed.createComponent(VerticalTabsTestApp);

        fixture.detectChanges();

        const label = fixture.debugElement.query(By.css('.kbq-tab-label'));
        const tooltip = label.injector.get(KbqTooltipTrigger);
        const tab = label.nativeElement.querySelector('[role="tab"]') as HTMLElement;

        overflow(label.nativeElement, true);
        resize(fixture);

        expect(tooltip.disabled).toBe(false);

        TestBed.inject(FocusMonitor).focusVia(tab, 'keyboard');
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        expect(tooltip.isOpen).toBe(true);
    });
});

describe('KbqTabGroup focus management', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqTabsModule, ClosableTabsTestApp]
        }).compileComponents();
    });

    const labelsOf = (fixture: ComponentFixture<unknown>): HTMLElement[] =>
        Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));

    it('should move focus to the neighbouring tab when the focused one is removed', () => {
        const fixture = TestBed.createComponent(ClosableTabsTestApp);

        fixture.detectChanges();

        const header = fixture.debugElement.query(By.directive(KbqTabHeader)).componentInstance as KbqTabHeader;
        const labels = labelsOf(fixture);

        header.focusIndex = labels.length - 1;
        fixture.detectChanges();

        expect(document.activeElement).toBe(labels[labels.length - 1]);

        fixture.componentInstance.tabs.pop();
        fixture.detectChanges();

        const remaining = labelsOf(fixture);

        expect(document.activeElement).toBe(remaining[remaining.length - 1]);
    });

    it('should leave focus alone when the strip never had it', () => {
        const fixture = TestBed.createComponent(ClosableTabsTestApp);

        fixture.detectChanges();

        fixture.componentInstance.tabs.pop();
        fixture.detectChanges();

        expect(document.activeElement).toBe(document.body);
    });
});

describe('KbqTabGroup animation parent', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqTabsModule, SimpleTabsTestApp]
        }).compileComponents();
    });

    it('should provide itself as the parent animation component', () => {
        const fixture = TestBed.createComponent(SimpleTabsTestApp);

        fixture.detectChanges();

        const groupDebugElement = fixture.debugElement.query(By.directive(KbqTabGroup));

        expect(groupDebugElement.injector.get(KBQ_PARENT_ANIMATION_COMPONENT)).toBe(
            groupDebugElement.componentInstance
        );
    });
});

describe('nested KbqTabGroup with enabled animations', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqTabsModule, NestedTabs]
        }).compileComponents();
    });

    it('should not throw when creating a component with nested tab groups', async () => {
        let fixture!: ComponentFixture<NestedTabs>;

        expect(() => {
            fixture = TestBed.createComponent(NestedTabs);

            fixture.detectChanges();
        }).not.toThrow();
        await fixture.whenStable();
    });
});

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group
            class="tab-group"
            [animationDuration]="animationDuration"
            [headerPosition]="headerPosition"
            [(selectedIndex)]="selectedIndex"
            (animationDone)="animationDone()"
            (focusChange)="handleFocus($event)"
            (selectedTabChange)="handleSelection($event)"
        >
            <kbq-tab>
                <ng-template kbq-tab-label>Tab One</ng-template>
                Tab one content
            </kbq-tab>
            <kbq-tab>
                <ng-template kbq-tab-label>Tab Two</ng-template>
                <span>Tab</span>
                <span>two</span>
                <span>content</span>
            </kbq-tab>
            <kbq-tab>
                <ng-template kbq-tab-label>Tab Three</ng-template>
                Tab three content
            </kbq-tab>
        </kbq-tab-group>
    `
})
class SimpleTabsTestApp {
    readonly tabs = viewChildren(KbqTab);

    selectedIndex: number = 1;
    selectEvent: any;
    headerPosition: KbqTabHeaderPosition | undefined = 'above';
    animationDuration: string | undefined;

    handleFocus(_event: any) {}

    handleSelection(event: any) {
        this.selectEvent = event;
    }

    animationDone() {}
}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group
            class="tab-group"
            [(selectedIndex)]="selectedIndex"
            (focusChange)="handleFocus($event)"
            (selectedTabChange)="handleSelection($event)"
        >
            @for (tab of tabs; track tab) {
                <kbq-tab>
                    <ng-template kbq-tab-label>{{ tab.label }}</ng-template>
                    {{ tab.content }}
                </kbq-tab>
            }
        </kbq-tab-group>
    `
})
class SimpleDynamicTabsTestApp {
    tabs = [
        { label: 'Label 1', content: 'Content 1' },
        { label: 'Label 2', content: 'Content 2' },
        { label: 'Label 3', content: 'Content 3' }
    ];
    selectedIndex: number = 1;

    handleFocus(_event: any) {}

    handleSelection(_event: any) {}
}

@Component({
    selector: 'test-app',
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group class="tab-group">
            <kbq-tab>
                <ng-template kbq-tab-label>Tab One</ng-template>
                Tab one content
            </kbq-tab>
            <kbq-tab disabled>
                <ng-template kbq-tab-label>Tab Two</ng-template>
                Tab two content
            </kbq-tab>
            <kbq-tab [disabled]="isDisabled">
                <ng-template kbq-tab-label>Tab Three</ng-template>
                Tab three content
            </kbq-tab>
        </kbq-tab-group>
    `
})
class DisabledTabsTestApp {
    readonly tabs = viewChildren(KbqTab);

    isDisabled = false;
}

@Component({
    imports: [KbqTabsModule, AsyncPipe],
    template: `
        <kbq-tab-group class="tab-group">
            @for (tab of tabs | async; track tab) {
                <kbq-tab>
                    <ng-template kbq-tab-label>{{ tab.label }}</ng-template>
                    {{ tab.content }}
                </kbq-tab>
            }
        </kbq-tab-group>
    `
})
class AsyncTabsTestApp implements OnInit {
    private tabsItems = [
        { label: 'one', content: 'one' },
        { label: 'two', content: 'two' }
    ];

    tabs: Observable<any>;

    ngOnInit() {
        // Use ngOnInit because there is some issue with scheduling the async task in the constructor.
        this.tabs = new Observable((observer: any) => {
            setTimeout(() => observer.next(this.tabsItems));
        });
    }
}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group>
            <kbq-tab label="Junk food">Pizza, fries</kbq-tab>
            <kbq-tab label="Vegetables">Broccoli, spinach</kbq-tab>
            <kbq-tab [label]="otherLabel">{{ otherContent }}</kbq-tab>
            <kbq-tab label="Legumes"><p #legumes>Peanuts</p></kbq-tab>
        </kbq-tab-group>
    `
})
class TabGroupWithSimpleApi {
    readonly legumes = viewChild.required<any>('legumes');

    otherLabel = 'Fruit';
    otherContent = 'Apples, grapes';
}

@Component({
    selector: 'nested-tabs',
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group>
            <kbq-tab label="One">Tab one content</kbq-tab>
            <kbq-tab label="Two">
                Tab two content
                <kbq-tab-group [dynamicHeight]="true">
                    <kbq-tab label="Inner tab one">Inner content one</kbq-tab>
                    <kbq-tab label="Inner tab two">Inner content two</kbq-tab>
                </kbq-tab-group>
            </kbq-tab>
        </kbq-tab-group>
    `
})
class NestedTabs {}

@Component({
    selector: 'template-tabs',
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group [useStateSaving]="false">
            <kbq-tab label="One">Eager</kbq-tab>
            <kbq-tab label="Two">
                <ng-template kbqTabContent>
                    <div class="child">Hi</div>
                </ng-template>
            </kbq-tab>
        </kbq-tab-group>
    `
})
class TemplateTabs {}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group>
            <kbq-tab #pizza label="Junk food">Pizza, fries</kbq-tab>
            <kbq-tab label="Vegetables">Broccoli, spinach</kbq-tab>
        </kbq-tab-group>

        @if (pizza.isActive) {
            <div>pizza is active</div>
        }
    `
})
class TabGroupWithIsActiveBinding {}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group #group="kbqTabGroup" [useStateSaving]="false">
            <kbq-tab label="Junk food">Pizza, fries</kbq-tab>
            <kbq-tab label="Vegetables">Broccoli, spinach</kbq-tab>
        </kbq-tab-group>

        <div class="selected-index">{{ group.selectedIndex }}</div>
    `
})
class TabGroupWithSelectedIndexBinding {}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group class="tab-group" [(activeTab)]="selectBy">
            <kbq-tab tabId="first">
                <ng-template kbq-tab-label>Tab first</ng-template>
                Tab first content
            </kbq-tab>
            <kbq-tab tabId="second">
                <ng-template kbq-tab-label>Tab second</ng-template>
                <span>Tab</span>
                <span>second</span>
                <span>content</span>
            </kbq-tab>
            <kbq-tab tabId="last">
                <ng-template kbq-tab-label>Tab last</ng-template>
                Tab last content
            </kbq-tab>
        </kbq-tab-group>
    `
})
class TestSelectionByIndexOrTabIdApp {
    readonly tabs = viewChildren(KbqTab);

    selectBy: KbqTabSelectBy = 1;
}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group>
            <kbq-tab disabled label="One">Tab one content</kbq-tab>
            <kbq-tab label="Two">Tab two content</kbq-tab>
            <kbq-tab label="Three">Tab three content</kbq-tab>
        </kbq-tab-group>
    `
})
class TabsWithDisabledFirstTab {
    readonly tabGroup = viewChild.required(KbqTabGroup);
}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group [selectedIndex]="selectedIndex">
            <kbq-tab disabled label="One">Tab one content</kbq-tab>
            <kbq-tab label="Two">Tab two content</kbq-tab>
            <kbq-tab label="Three">Tab three content</kbq-tab>
        </kbq-tab-group>
    `
})
class TabsWithDisabledFirstTabAndSelectedIndex {
    readonly tabGroup = viewChild.required(KbqTabGroup);

    selectedIndex: number | null | undefined = 2;
}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group [vertical]="vertical">
            <kbq-tab label="A very long tab label that can be truncated">One</kbq-tab>
            <kbq-tab label="Two">Two</kbq-tab>
        </kbq-tab-group>
    `
})
class VerticalTabsTestApp {
    vertical = true;
}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group [useStateSaving]="false">
            @for (tab of tabs; track tab) {
                <kbq-tab [label]="tab">{{ tab }} content</kbq-tab>
            }
        </kbq-tab-group>
    `
})
class ClosableTabsTestApp {
    tabs = ['One', 'Two', 'Three'];
}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group>
            <kbq-tab empty label="One" [tooltipTitle]="tooltipTitle">One</kbq-tab>
            <kbq-tab label="Two">Two</kbq-tab>
        </kbq-tab-group>
    `
})
class TabsWithTooltipTitle {
    readonly tabs = viewChildren(KbqTab);

    tooltipTitle: string | undefined = 'First hint';
}

/** In-memory `KbqStateStore` used to make state-saving tests deterministic. */
class InMemoryStateStore implements KbqStateStore {
    readonly store = new Map<string, unknown>();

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

/** A tab group nobody drives, whose tabs carry ids — the case persistence targets. */
@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group [stateSavingKey]="stateSavingKey" [useStateSaving]="useStateSaving">
            @for (tab of tabs; track tab) {
                <kbq-tab [tabId]="tab">
                    <ng-template kbq-tab-label>Tab {{ tab }}</ng-template>
                    Tab {{ tab }} content
                </kbq-tab>
            }
        </kbq-tab-group>
    `
})
class UncontrolledTabs {
    readonly group = viewChild.required(KbqTabGroup);

    tabs = ['first', 'second', 'last'];
    useStateSaving = true;

    /** An empty key leaves the group on the key derived from its position in the document. */
    stateSavingKey = 'tabs-key';
}

/** A group whose selection the application drives, under the same key the uncontrolled one uses. */
@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group stateSavingKey="tabs-key" [(selectedIndex)]="selectedIndex">
            <kbq-tab tabId="first">
                <ng-template kbq-tab-label>Tab first</ng-template>
                Tab first content
            </kbq-tab>
            <kbq-tab tabId="second">
                <ng-template kbq-tab-label>Tab second</ng-template>
                Tab second content
            </kbq-tab>
            <kbq-tab tabId="last">
                <ng-template kbq-tab-label>Tab last</ng-template>
                Tab last content
            </kbq-tab>
        </kbq-tab-group>
    `
})
class ControlledTabs {
    readonly group = viewChild.required(KbqTabGroup);

    selectedIndex = 1;
}

/** The same, with nothing to identify a tab by — selection then falls back to the position. */
@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group stateSavingKey="idless-key">
            <kbq-tab>
                <ng-template kbq-tab-label>One</ng-template>
                One
            </kbq-tab>
            <kbq-tab>
                <ng-template kbq-tab-label>Two</ng-template>
                Two
            </kbq-tab>
        </kbq-tab-group>
    `
})
class IdlessTabs {
    readonly group = viewChild.required(KbqTabGroup);
}

/** A group bound to `activeTab` before the application has picked a tab. */
@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group stateSavingKey="tabs-key" [(activeTab)]="activeTab">
            <kbq-tab label="First" tabId="first">First</kbq-tab>
            <kbq-tab label="Second" tabId="second">Second</kbq-tab>
            <kbq-tab label="Last" tabId="last">Last</kbq-tab>
        </kbq-tab-group>
    `
})
class UnsetActiveTabTabs {
    readonly group = viewChild.required(KbqTabGroup);

    activeTab?: KbqTabSelectBy;
}

describe('KbqTabGroup state saving', () => {
    let store: InMemoryStateStore;

    /** Creates the group against `store`. Seed the store first to model what the previous visit left. */
    const create = <T>(type: Type<T>): ComponentFixture<T> => {
        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const created = TestBed.createComponent(type);

        created.detectChanges();

        return created;
    };

    /** Clicks the label of the tab at `index`. */
    const clickTab = (created: ComponentFixture<unknown>, index: number): void => {
        const labels = created.nativeElement.querySelectorAll('.kbq-tab-label');

        dispatchMouseEvent(labels[index], 'click');
        created.detectChanges();
    };

    beforeEach(() => {
        store = new InMemoryStateStore();

        TestBed.configureTestingModule({
            imports: [KbqTabsModule, UncontrolledTabs, ControlledTabs, IdlessTabs, UnsetActiveTabTabs]
        }).compileComponents();
    });

    it('restores the tab the previous visit left selected', () => {
        store.setState('tabs-key', { tabId: 'last', index: 2 });

        const fixture = create(UncontrolledTabs);

        expect(fixture.componentInstance.group().selectedIndex).toBe(2);
    });

    it('prefers the id over the position when the tabs were reordered', () => {
        store.setState('tabs-key', { tabId: 'last', index: 2 });

        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const fixture = TestBed.createComponent(UncontrolledTabs);

        fixture.componentInstance.tabs = ['last', 'first', 'second'];
        fixture.detectChanges();

        expect(fixture.componentInstance.group().selectedIndex).toBe(0);
    });

    it('falls back to the position when the id names no tab', () => {
        store.setState('tabs-key', { tabId: 'gone', index: 1 });

        const fixture = create(UncontrolledTabs);

        expect(fixture.componentInstance.group().selectedIndex).toBe(1);
    });

    it('ignores a payload naming neither an existing id nor an existing position', () => {
        store.setState('tabs-key', { tabId: 'gone', index: 9 });

        const fixture = create(UncontrolledTabs);

        expect(fixture.componentInstance.group().selectedIndex).toBe(0);
    });

    it.each([['nonsense'], [42], [[]], [{ tabId: 'first' }], [{ index: -1 }], [{ index: 1.5 }]])(
        'ignores an unusable payload: %p',
        (payload) => {
            store.setState('tabs-key', payload);

            const fixture = create(UncontrolledTabs);

            expect(fixture.componentInstance.group().selectedIndex).toBe(0);
        }
    );

    it('persists the selected tab by id and by position', () => {
        const fixture = create(UncontrolledTabs);

        clickTab(fixture, 2);

        expect(store.getState('tabs-key')).toEqual({ tabId: 'last', index: 2 });
    });

    it('persists by position alone when the tabs carry no id, and says so once', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        const fixture = create(IdlessTabs);

        clickTab(fixture, 1);
        clickTab(fixture, 0);

        expect(store.getState('idless-key')).toEqual({ tabId: null, index: 0 });
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('has no `tabId`'));

        warn.mockRestore();
    });

    it('persists nothing while useStateSaving is unset', () => {
        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const fixture = TestBed.createComponent(UncontrolledTabs);

        fixture.componentInstance.useStateSaving = false;
        fixture.detectChanges();

        clickTab(fixture, 2);

        expect(store.store.size).toBe(0);
    });

    it('neither restores nor writes while the application drives the selection', () => {
        store.setState('tabs-key', { tabId: 'last', index: 2 });

        // Same key as the uncontrolled group, so the persisted state is genuinely within reach.
        const fixture = create(ControlledTabs);

        expect(fixture.componentInstance.group().selectedIndex).toBe(1);

        clickTab(fixture, 0);

        expect(store.getState('tabs-key')).toEqual({ tabId: 'last', index: 2 });
    });

    it('neither restores nor writes while activeTab is bound, before the application has picked a tab', () => {
        store.setState('tabs-key', { tabId: 'second', index: 1 });

        const fixture = create(UnsetActiveTabTabs);

        expect(fixture.componentInstance.group().selectedIndex).toBe(0);

        clickTab(fixture, 2);

        expect(store.getState('tabs-key')).toEqual({ tabId: 'second', index: 1 });
    });

    it('persists under a key derived from the document when none is given', () => {
        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const fixture = TestBed.createComponent(UncontrolledTabs);

        fixture.componentInstance.stateSavingKey = '';
        fixture.detectChanges();

        clickTab(fixture, 1);

        expect([...store.store.keys()]).toEqual([expect.stringMatching(/^#root\d+\/kbq-tab-group$/)]);
    });

    it('clears the persisted state on request and keeps persisting afterwards', () => {
        store.setState('tabs-key', { tabId: 'last', index: 2 });

        const fixture = create(UncontrolledTabs);
        const group = fixture.componentInstance.group();

        expect(group.hasSavedState).toBe(true);

        group.clearSavedState();

        expect(group.hasSavedState).toBe(false);
        expect(store.getState('tabs-key')).toBeNull();

        clickTab(fixture, 0);

        expect(store.getState('tabs-key')).toEqual({ tabId: 'first', index: 0 });
    });

    it('registers with the state saving service and leaves it on destroy', () => {
        const fixture = create(UncontrolledTabs);
        const service = TestBed.inject(KbqStateSavingService);

        // Mapped to plain data on purpose: deep-comparing a live directive makes the runner serialize it,
        // which throws while building the diff and hides the real failure.
        expect(service.components().map(({ name, key, enabled }) => ({ name, key, enabled }))).toEqual([
            { name: 'kbq-tab-group', key: 'tabs-key', enabled: true }
        ]);

        fixture.destroy();

        expect(service.components()).toEqual([]);
    });

    it('persists nothing when the group is not in the document as it initializes', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        store.setState('tabs-key', { tabId: 'last', index: 2 });

        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const fixture = TestBed.createComponent(UncontrolledTabs);

        // What a tab group projected into a closed overlay looks like.
        fixture.nativeElement.remove();
        fixture.detectChanges();

        expect(fixture.componentInstance.group().selectedIndex).toBe(0);
        expect(warn).not.toHaveBeenCalled();

        warn.mockRestore();
    });
});

/** A group that an effect selects a tab of, persisting the selection as a user's choice. */
@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group stateSavingKey="effect-key">
            @for (tab of tabs(); track tab) {
                <kbq-tab [label]="tab" [tabId]="tab">{{ tab }}</kbq-tab>
            }
        </kbq-tab-group>
    `
})
class TabGroupDrivenByEffect {
    readonly group = viewChild.required(KbqTabGroup);

    readonly tabs = signal(['first', 'second']);
    readonly select = signal(false);
    runs = 0;

    constructor() {
        effect(() => {
            // Capped, so that a regression fails instead of hanging.
            if (!this.select() || this.runs === 10) return;

            this.runs++;
            this.group().onSelectFocusedIndex(1);
        });
    }
}

describe('KbqTabGroup called from an effect', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TabGroupDrivenByEffect] });
        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: new InMemoryStateStore() });
    });

    it('should not make an effect that selects a tab re-run when a tab is added', async () => {
        const fixture = TestBed.createComponent(TabGroupDrivenByEffect);
        const { componentInstance } = fixture;

        fixture.detectChanges();
        componentInstance.select.set(true);
        fixture.detectChanges();
        await fixture.whenStable();

        expect(componentInstance.group().selectedIndex).toBe(1);

        dispatchMouseEvent(fixture.nativeElement.querySelectorAll('.kbq-tab-label')[0], 'click');
        fixture.detectChanges();
        await fixture.whenStable();
        componentInstance.tabs.set(['first', 'second', 'third']);
        fixture.detectChanges();
        await fixture.whenStable();

        expect(componentInstance.group().selectedIndex).toBe(0);
        expect(componentInstance.runs).toBe(1);
    });
});

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group [selectedIndex]="selected">
            <kbq-tab label="First"><button class="first-content">First</button></kbq-tab>
            <kbq-tab label="Second"><button class="second-content">Second</button></kbq-tab>
        </kbq-tab-group>
    `
})
class TabsSelectedWithDetectChangesInAfterViewInit implements AfterViewInit {
    private readonly changeDetectorRef = inject(ChangeDetectorRef);

    selected = 0;

    ngAfterViewInit(): void {
        this.selected = 1;
        this.changeDetectorRef.detectChanges();
    }
}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group [selectedIndex]="selected()">
            <kbq-tab label="First"><button class="first-content">First</button></kbq-tab>
            <kbq-tab label="Second"><button class="second-content">Second</button></kbq-tab>
        </kbq-tab-group>
    `
})
class TabsSelectedBySignalInAfterViewInit implements AfterViewInit {
    readonly selected = signal(0);

    ngAfterViewInit(): void {
        this.selected.set(1);
    }
}

describe('KbqTabGroup selection moved within the first frame', () => {
    const cases: [string, Type<unknown>][] = [
        ['by detectChanges() in ngAfterViewInit', TabsSelectedWithDetectChangesInAfterViewInit],
        ['by a signal written in ngAfterViewInit', TabsSelectedBySignalInAfterViewInit]
    ];

    for (const [name, host] of cases) {
        it(`should detach the content of the tab left before the first render, ${name}`, async () => {
            const fixture = TestBed.createComponent(host);

            fixture.detectChanges();
            await fixture.whenStable();

            expect(fixture.nativeElement.querySelector('.second-content')).not.toBeNull();
            expect(fixture.nativeElement.querySelector('.first-content')).toBeNull();
        });
    }
});

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group [selectedIndex]="selected()">
            <kbq-tab #first label="First">First</kbq-tab>
            <kbq-tab #second label="Second">Second</kbq-tab>
        </kbq-tab-group>

        <div class="active-tab">{{ first.isActive ? 'first' : '' }}{{ second.isActive ? 'second' : '' }}</div>
    `
})
class TabsWithIsActiveText {
    readonly selected = signal(0);
}

describe('KbqTab isActive', () => {
    it('should render the active tab after the application selects another one', async () => {
        const fixture = TestBed.createComponent(TabsWithIsActiveText);
        const activeTab = (): string => fixture.nativeElement.querySelector('.active-tab').textContent;
        // The group sets `isActive` in a microtask after its check, and only the render that follows shows it.
        const settle = async (): Promise<void> => {
            await fixture.whenStable();
            await fixture.whenStable();
        };

        fixture.autoDetectChanges();
        await settle();

        expect(activeTab()).toBe('first');

        fixture.componentInstance.selected.set(1);
        await settle();

        expect(activeTab()).toBe('second');
    });
});

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group>
            <kbq-tab label="Reports">Reports</kbq-tab>
            <kbq-tab #archive label="Archive">
                <ng-template kbqTabAction>
                    <button type="button" class="tab-action" tabindex="-1">More</button>
                </ng-template>
                Archive
            </kbq-tab>
            <kbq-tab>
                <ng-template kbqTabLabel iconOnly>Icon</ng-template>
                <ng-template kbqTabAction>
                    <button type="button" class="icon-tab-action">More</button>
                </ng-template>
                Icon
            </kbq-tab>
        </kbq-tab-group>
    `
})
class TabsWithAction {
    readonly archive = viewChild<KbqTab>('archive');
}

@Component({
    imports: [KbqTabsModule],
    template: `
        <kbq-tab-group>
            <kbq-tab label="Reports">
                <ng-template kbqTabAction>
                    <button type="button" class="selected-tab-action" tabindex="-1">More</button>
                </ng-template>
                Reports
            </kbq-tab>
            <kbq-tab label="Archive">Archive</kbq-tab>
        </kbq-tab-group>
    `
})
class TabsWithSelectedAction {}

@Component({
    imports: [KbqTabsModule, KbqIconButton],
    template: `
        <kbq-tab-group>
            <kbq-tab label="Reports">
                <ng-template kbqTabAction>
                    <button kbq-icon-button="kbq-ellipsis-vertical_16" type="button" aria-label="More"></button>
                </ng-template>
                Reports
            </kbq-tab>
        </kbq-tab-group>
    `
})
class TabsWithIconButtonAction {}

describe('KbqTab action', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqTabsModule, TabsWithAction, TabsWithSelectedAction, TabsWithIconButtonAction]
        });
    });

    it('should project the action into the label and skip an icon-only tab', () => {
        const fixture = TestBed.createComponent(TabsWithAction);

        fixture.detectChanges();

        const labels: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.kbq-tab-label'));

        expect(labels[1].querySelector('.tab-action')?.textContent).toBe('More');
        expect(labels[2].querySelector('.kbq-tab-label__action')).toBeNull();
        expect(fixture.nativeElement.querySelector('.kbq-tab-body__active .tab-action')).toBeNull();
    });

    it('should not select the tab when the action is clicked', () => {
        const fixture = TestBed.createComponent(TabsWithAction);
        const group = fixture.debugElement.query(By.directive(KbqTabGroup)).componentInstance as KbqTabGroup;

        fixture.detectChanges();
        fixture.nativeElement.querySelector('.tab-action').click();
        fixture.detectChanges();

        expect(group.selectedIndex).toBe(0);
    });

    it('should not select the tab when Enter or Space is pressed on the action button', () => {
        const fixture = TestBed.createComponent(TabsWithAction);
        const group = fixture.debugElement.query(By.directive(KbqTabGroup)).componentInstance as KbqTabGroup;

        fixture.detectChanges();
        const actionButton = fixture.nativeElement.querySelector('.tab-action') as HTMLButtonElement;

        const enterEvent = dispatchKeyboardEvent(actionButton, 'keydown', ENTER);

        fixture.detectChanges();

        expect(group.selectedIndex).toBe(0);
        expect(enterEvent.defaultPrevented).toBe(false);

        const spaceEvent = dispatchKeyboardEvent(actionButton, 'keydown', SPACE);

        fixture.detectChanges();

        expect(group.selectedIndex).toBe(0);
        expect(spaceEvent.defaultPrevented).toBe(false);
    });

    it('should focus the action when Tab is pressed on the focused tab', () => {
        const fixture = TestBed.createComponent(TabsWithAction);

        fixture.detectChanges();

        const tabs: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));
        const actionButton = fixture.nativeElement.querySelector('.tab-action') as HTMLButtonElement;

        tabs[1].focus();
        fixture.detectChanges();

        const event = dispatchKeyboardEvent(tabs[1], 'keydown', TAB);

        fixture.detectChanges();

        expect(document.activeElement).toBe(actionButton);
        expect(event.defaultPrevented).toBe(true);
        expect(tabs[1].classList.contains('cdk-keyboard-focused')).toBe(false);
    });

    it("should not reach the selected tab's action by Tab when that tab is not focused", () => {
        const fixture = TestBed.createComponent(TabsWithSelectedAction);

        fixture.detectChanges();

        const tabs: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));
        const selectedAction = fixture.nativeElement.querySelector('.selected-tab-action') as HTMLButtonElement;

        tabs[1].focus();
        fixture.detectChanges();

        const event = dispatchKeyboardEvent(tabs[1], 'keydown', TAB);

        fixture.detectChanges();

        expect(document.activeElement).not.toBe(selectedAction);
        expect(event.defaultPrevented).toBe(false);
        expect(selectedAction.tabIndex).toBe(-1);
    });

    it('should keep a default icon-button action out of the tab order after later change detection', () => {
        const fixture = TestBed.createComponent(TabsWithIconButtonAction);

        fixture.detectChanges();

        const action = fixture.nativeElement.querySelector('.kbq-icon-button') as HTMLButtonElement;

        expect(action.tabIndex).toBe(-1);

        fixture.detectChanges();

        expect(action.tabIndex).toBe(-1);
    });

    it('should return focus to the tab when Shift+Tab is pressed on the action', () => {
        const fixture = TestBed.createComponent(TabsWithAction);

        fixture.detectChanges();

        const tabs: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));
        const actionButton = fixture.nativeElement.querySelector('.tab-action') as HTMLButtonElement;

        tabs[1].focus();
        fixture.detectChanges();
        dispatchKeyboardEvent(tabs[1], 'keydown', TAB);
        fixture.detectChanges();

        expect(document.activeElement).toBe(actionButton);

        const event = createKeyboardEvent('keydown', TAB);

        Object.defineProperty(event, 'shiftKey', { get: () => true });
        actionButton.dispatchEvent(event);
        fixture.detectChanges();

        expect(document.activeElement).toBe(tabs[1]);
        expect(event.defaultPrevented).toBe(true);
    });

    it('should expose the action to AT when its tab is focused', () => {
        const fixture = TestBed.createComponent(TabsWithAction);

        fixture.detectChanges();

        const tabs: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));
        const actionHost = fixture.nativeElement
            .querySelectorAll('.kbq-tab-label')[1]
            .querySelector('.kbq-tab-label__action') as HTMLElement;

        expect(actionHost.getAttribute('aria-hidden')).toBe('true');

        tabs[1].focus();
        fixture.detectChanges();

        expect(actionHost.getAttribute('aria-hidden')).toBeNull();
    });

    it('should have no axe violations with a tab action', async () => {
        const fixture = TestBed.createComponent(TabsWithAction);

        fixture.detectChanges();

        await expect(fixture.nativeElement).toHaveNoViolations();
    });

    it('should have no axe violations when the tab with an action is focused', async () => {
        const fixture = TestBed.createComponent(TabsWithAction);

        fixture.detectChanges();

        const tabs: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));

        tabs[1].focus();
        fixture.detectChanges();

        await expect(fixture.nativeElement).toHaveNoViolations();
    });

    it('should have no axe violations when the tab action is focused', async () => {
        const fixture = TestBed.createComponent(TabsWithAction);

        fixture.detectChanges();

        const tabs: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));

        tabs[1].focus();
        fixture.detectChanges();
        dispatchKeyboardEvent(tabs[1], 'keydown', TAB);
        fixture.detectChanges();

        await expect(fixture.nativeElement).toHaveNoViolations();
    });

    it('should not widen the tab when the action becomes visible', () => {
        const fixture = TestBed.createComponent(TabsWithAction);

        fixture.detectChanges();

        const label = fixture.nativeElement.querySelectorAll('.kbq-tab-label')[1] as HTMLElement;
        const widthAtRest = label.offsetWidth;

        label.classList.add('kbq-selected');
        fixture.detectChanges();

        expect(label.offsetWidth).toBe(widthAtRest);
    });

    it('should hide a vertical tab badge while the action is visible', () => {
        const tabsCommonStyles = readFileSync(
            join(dirname(fileURLToPath(import.meta.url)), '_tabs-common.scss'),
            'utf8'
        );

        expect(tabsCommonStyles).toContain(
            '&.kbq-tab-label_vertical:is(.kbq-selected, :hover, :focus-within) kbq-badge'
        );
        expect(tabsCommonStyles).toContain('visibility: hidden');

        @Component({
            imports: [KbqTabsModule, KbqIconButton, KbqBadgeModule],
            template: `
                <kbq-tab-group vertical>
                    <kbq-tab>
                        <ng-template kbqTabLabel>
                            Reports
                            <kbq-badge class="tab-badge">3</kbq-badge>
                        </ng-template>
                        <ng-template kbqTabAction>
                            <button type="button" class="tab-action">More</button>
                        </ng-template>
                        Reports
                    </kbq-tab>
                    <kbq-tab label="Archive">Archive</kbq-tab>
                </kbq-tab-group>
            `
        })
        class VerticalTabWithBadge {}

        TestBed.configureTestingModule({ imports: [VerticalTabWithBadge] });
        const fixture = TestBed.createComponent(VerticalTabWithBadge);
        const group = fixture.debugElement.query(By.directive(KbqTabGroup)).componentInstance as KbqTabGroup;

        fixture.detectChanges();

        const label = fixture.nativeElement.querySelector('.kbq-tab-label_vertical') as HTMLElement;

        group.selectedIndex = 1;
        fixture.detectChanges();
        expect(label.classList.contains('kbq-selected')).toBe(false);

        group.selectedIndex = 0;
        fixture.detectChanges();

        expect(label.classList.contains('kbq-selected')).toBe(true);
        expect(label.querySelector('.kbq-tab-label__action .tab-action')).toBeTruthy();
    });

    it('should keep the action visible while its menu is open', () => {
        @Component({
            imports: [KbqTabsModule],
            template: `
                <kbq-tab-group>
                    <kbq-tab label="Reports">
                        <ng-template kbqTabAction>
                            <button type="button" aria-expanded="true">More</button>
                        </ng-template>
                        Reports
                    </kbq-tab>
                </kbq-tab-group>
            `
        })
        class TabWithOpenMenu {}

        TestBed.configureTestingModule({ imports: [TabWithOpenMenu] });
        const fixture = TestBed.createComponent(TabWithOpenMenu);

        fixture.detectChanges();

        const actionHost = fixture.nativeElement.querySelector('.kbq-tab-label__action') as HTMLElement;

        expect(getComputedStyle(actionHost).display).not.toBe('none');
    });

    it('should not render the action button when the tab is disabled', () => {
        const fixture = TestBed.createComponent(TabsWithAction);
        const group = fixture.debugElement.query(By.directive(KbqTabGroup)).componentInstance as KbqTabGroup;

        fixture.detectChanges();
        const actionButton = fixture.nativeElement.querySelector('.tab-action') as HTMLButtonElement;

        expect(actionButton).toBeTruthy();
        expect(group.selectedIndex).toBe(0);

        // Select the archive tab (index 1)
        group.selectedIndex = 1;
        fixture.detectChanges();

        expect(group.selectedIndex).toBe(1);
        expect(fixture.nativeElement.querySelector('.kbq-tab-label .tab-action')).toBeTruthy();

        // Disable the archive tab
        fixture.componentInstance.archive()!.disabled = true;
        fixture.detectChanges();

        // Action button should not be rendered
        expect(fixture.nativeElement.querySelector('.kbq-tab-label .tab-action')).toBeNull();
    });

    it('should not classify the action icon as a label icon', () => {
        const fixture = TestBed.createComponent(TabsWithLabelAndActionIcons);

        fixture.detectChanges();

        const label = fixture.nativeElement.querySelector('.kbq-tab-label') as HTMLElement;
        const labelIcon = label.querySelector('.kbq-tab-label__content .kbq-icon') as HTMLElement;
        const actionIcon = label.querySelector('.kbq-tab-label__action .kbq-icon') as HTMLElement;

        expect(labelIcon.classList.contains('kbq-icon_left')).toBe(true);
        expect(actionIcon.classList.contains('kbq-icon_left')).toBe(false);
        expect(actionIcon.classList.contains('kbq-icon_right')).toBe(false);
        expect(label.classList.contains('kbq-tab-label_with-icon-right')).toBe(false);
    });
});

@Component({
    imports: [KbqTabsModule, KbqIconModule, KbqIconButton],
    template: `
        <kbq-tab-group>
            <kbq-tab>
                <ng-template kbqTabLabel>
                    <i kbq-icon="kbq-bug_16"></i>
                    Reports
                </ng-template>
                <ng-template kbqTabAction>
                    <button kbq-icon-button="kbq-ellipsis-vertical_16" type="button" aria-label="More"></button>
                </ng-template>
                Reports
            </kbq-tab>
        </kbq-tab-group>
    `
})
class TabsWithLabelAndActionIcons {}
