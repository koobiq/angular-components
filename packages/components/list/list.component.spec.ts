import { FocusMonitor } from '@angular/cdk/a11y';
import { Component, signal, viewChildren } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { dispatchFakeEvent, dispatchKeyboardEvent, ENTER } from '@koobiq/components/core';
import { KbqListItem, KbqListModule, KbqListOption } from './index';

describe('KbqList', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqListModule]
        }).compileComponents();
    });

    it('should add and remove focus class on focus/blur', () => {
        const fixture = TestBed.createComponent(TestListWithOneAnchorItem);

        fixture.detectChanges();
        const listItemEl = fixture.debugElement.query(By.css('.kbq-list-item'));

        expect(listItemEl.nativeElement.classList).not.toContain('kbq-focused');

        dispatchFakeEvent(listItemEl.nativeElement, 'focus');
        fixture.detectChanges();
        expect(listItemEl.nativeElement.classList).toContain('kbq-focused');

        dispatchFakeEvent(listItemEl.nativeElement, 'blur');
        fixture.detectChanges();
        expect(listItemEl.nativeElement.classList).not.toContain('kbq-focused');
    });

    it('should not apply any additional class to a list without lines', () => {
        const fixture = TestBed.createComponent(TestListWithOneItem);
        const listItem = fixture.debugElement.query(By.css('kbq-list-item'));

        fixture.detectChanges();
        expect(listItem.nativeElement.className).toBe('kbq-list-item');
    });

    it('should not clear custom classes provided by user', () => {
        const fixture = TestBed.createComponent(TestListWithItemWithCssClass);

        fixture.detectChanges();

        const listItems = fixture.debugElement.children[0].queryAll(By.css('kbq-list-item'));

        expect(listItems[0].nativeElement.classList.contains('test-class')).toBe(true);
    });

    // `kbq-list` is a plain container, not a listbox: consumers decide the semantics themselves
    // (`kbq-file-upload` renders it with `role="list"`). The selectable variant that does carry
    // listbox semantics is `kbq-list-selection` — see list-selection.component.spec.ts.
    it('should not set any implicit aria role', () => {
        const fixture = TestBed.createComponent(TestListWithMultipleItems);

        fixture.detectChanges();

        const list = fixture.debugElement.children[0];
        const listItem = fixture.debugElement.children[0].query(By.css('kbq-list-item'));

        expect(list.nativeElement.getAttribute('role')).toBeNull();

        expect(listItem.nativeElement.getAttribute('role')).toBeNull();
    });

    it('should match button[kbq-list-item] and toggle focus class on focus/blur', () => {
        const fixture = TestBed.createComponent(TestListWithButtonItem);

        fixture.detectChanges();
        const buttonEl = fixture.debugElement.query(By.css('button.kbq-list-item'));

        expect(buttonEl).not.toBeNull();
        expect(fixture.componentInstance.listItems()).toHaveLength(1);
        expect(buttonEl.nativeElement.classList).not.toContain('kbq-focused');

        dispatchFakeEvent(buttonEl.nativeElement, 'focus');
        fixture.detectChanges();
        expect(buttonEl.nativeElement.classList).toContain('kbq-focused');

        dispatchFakeEvent(buttonEl.nativeElement, 'blur');
        fixture.detectChanges();
        expect(buttonEl.nativeElement.classList).not.toContain('kbq-focused');
    });

    it('should track keyboard focus with FocusMonitor and stop monitoring on destroy', () => {
        const focusMonitor = TestBed.inject(FocusMonitor);
        const stopMonitoringSpy = vi.spyOn(focusMonitor, 'stopMonitoring');
        const fixture = TestBed.createComponent(TestNavigationList);

        fixture.detectChanges();
        const anchorEl: HTMLElement = fixture.debugElement.query(By.css('a.kbq-list-item')).nativeElement;

        focusMonitor.focusVia(anchorEl, 'keyboard');
        expect(anchorEl.classList).toContain('cdk-keyboard-focused');

        focusMonitor.focusVia(anchorEl, 'mouse');
        expect(anchorEl.classList).not.toContain('cdk-keyboard-focused');

        fixture.destroy();
        expect(stopMonitoringSpy).toHaveBeenCalled();
    });

    it('should have no accessibility violations for interactive link and button items', async () => {
        const fixture = TestBed.createComponent(TestNavigationList);

        fixture.detectChanges();

        await expect(fixture.nativeElement).toHaveNoViolations();
    });

    it('should set aria-disabled, tabindex=-1 and block activation on disabled anchor item', () => {
        const fixture = TestBed.createComponent(TestDisabledInteractiveItems);

        fixture.detectChanges();
        const anchorEl: HTMLAnchorElement = fixture.debugElement.query(By.css('a.kbq-list-item')).nativeElement;

        expect(anchorEl.classList).toContain('kbq-disabled');
        expect(anchorEl.getAttribute('aria-disabled')).toBe('true');
        expect(anchorEl.getAttribute('tabindex')).toBe('-1');
        expect(anchorEl.hasAttribute('disabled')).toBe(false);

        const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });

        anchorEl.dispatchEvent(clickEvent);
        expect(clickEvent.defaultPrevented).toBe(true);
        expect(fixture.componentInstance.anchorClicks).toBe(0);

        const enterEvent = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });

        anchorEl.dispatchEvent(enterEvent);
        expect(enterEvent.defaultPrevented).toBe(true);

        fixture.componentInstance.disabled.set(false);
        fixture.detectChanges();

        expect(anchorEl.classList).not.toContain('kbq-disabled');
        expect(anchorEl.getAttribute('aria-disabled')).toBeNull();
        expect(anchorEl.getAttribute('tabindex')).toBeNull();

        const enabledClick = new MouseEvent('click', { bubbles: true, cancelable: true });

        anchorEl.dispatchEvent(enabledClick);
        expect(fixture.componentInstance.anchorClicks).toBe(1);
    });

    it('should set native disabled attribute on disabled button item without aria-disabled', () => {
        const fixture = TestBed.createComponent(TestDisabledInteractiveItems);

        fixture.detectChanges();
        const buttonEl: HTMLButtonElement = fixture.debugElement.query(By.css('button.kbq-list-item')).nativeElement;

        expect(buttonEl.classList).toContain('kbq-disabled');
        expect(buttonEl.hasAttribute('disabled')).toBe(true);
        expect(buttonEl.getAttribute('aria-disabled')).toBeNull();
        expect(buttonEl.getAttribute('tabindex')).toBeNull();

        fixture.componentInstance.disabled.set(false);
        fixture.detectChanges();

        expect(buttonEl.classList).not.toContain('kbq-disabled');
        expect(buttonEl.hasAttribute('disabled')).toBe(false);
    });

    it('should not swallow Enter on an interactive list item inside kbq-list-selection', () => {
        const fixture = TestBed.createComponent(TestInteractiveItemInsideListSelection);

        fixture.detectChanges();
        const anchorEl: HTMLAnchorElement = fixture.debugElement.query(By.css('a.kbq-list-item')).nativeElement;
        const option = fixture.componentInstance.options()[0]!;

        const event = dispatchKeyboardEvent(anchorEl, 'keydown', ENTER);

        fixture.detectChanges();
        expect(event.defaultPrevented).toBe(false);
        expect(option.selected).toBe(false);
    });
});

class BaseTestList {
    items: any[] = [
        { name: 'Paprika', description: 'A seasoning' },
        { name: 'Pepper', description: 'Another seasoning' }
    ];
}

@Component({
    imports: [
        KbqListModule
    ],
    template: `
        <kbq-list>
            <a kbq-list-item>Paprika</a>
        </kbq-list>
    `
})
class TestListWithOneAnchorItem extends BaseTestList {
    // This needs to be declared directly on the class; if declared on the BaseTestList superclass,
    // it doesn't get populated.
    readonly listItems = viewChildren(KbqListItem);
}

@Component({
    imports: [
        KbqListModule
    ],
    template: `
        <kbq-list>
            <kbq-list-item>Paprika</kbq-list-item>
        </kbq-list>
    `
})
class TestListWithOneItem extends BaseTestList {}

@Component({
    imports: [
        KbqListModule
    ],
    template: `
        <kbq-list>
            @for (item of items; track item) {
                <kbq-list-item class="test-class">
                    <h3 kbq-line>{{ item.name }}</h3>
                    <p kbq-line>{{ item.description }}</p>
                </kbq-list-item>
            }
        </kbq-list>
    `
})
class TestListWithItemWithCssClass extends BaseTestList {}

@Component({
    imports: [
        KbqListModule
    ],
    template: `
        <kbq-list>
            @for (item of items; track item) {
                <kbq-list-item>
                    <h3 kbq-line>{{ item.name }}</h3>
                </kbq-list-item>
            }
        </kbq-list>
    `
})
class TestListWithMultipleItems extends BaseTestList {}

@Component({
    imports: [KbqListModule],
    template: `
        <kbq-list>
            <button kbq-list-item type="button">Open dialog</button>
        </kbq-list>
    `
})
class TestListWithButtonItem {
    readonly listItems = viewChildren(KbqListItem);
}

@Component({
    imports: [KbqListModule],
    template: `
        <nav aria-label="Sections">
            <kbq-list>
                <a kbq-list-item class="kbq-selected" aria-current="page" href="#overview">Overview</a>
                <a kbq-list-item href="#settings">Settings</a>
                <button kbq-list-item type="button">Open dialog</button>
            </kbq-list>
        </nav>
    `
})
class TestNavigationList {}

@Component({
    imports: [KbqListModule],
    template: `
        <kbq-list>
            <a kbq-list-item href="#disabled" [disabled]="disabled()" (click)="onAnchorClick($event)">Disabled link</a>
            <button kbq-list-item type="button" [disabled]="disabled()">Disabled button</button>
        </kbq-list>
    `
})
class TestDisabledInteractiveItems {
    readonly disabled = signal(true);
    anchorClicks = 0;

    onAnchorClick(event: MouseEvent): void {
        event.preventDefault();
        this.anchorClicks++;
    }
}

@Component({
    imports: [KbqListModule],
    template: `
        <kbq-list-selection aria-label="Mixed">
            <kbq-list-option value="one">One</kbq-list-option>
            <a kbq-list-item href="#action">Action link</a>
        </kbq-list-selection>
    `
})
class TestInteractiveItemInsideListSelection {
    readonly options = viewChildren(KbqListOption);
}
