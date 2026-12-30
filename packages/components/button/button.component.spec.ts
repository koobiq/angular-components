import { FocusMonitor } from '@angular/cdk/a11y';
import { DOWN_ARROW, ENTER, SPACE } from '@angular/cdk/keycodes';
import {
    type AfterContentInit,
    Component,
    ElementRef,
    type Provider,
    type Type,
    viewChild,
    viewChildren
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, RouterLink } from '@angular/router';
import {
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    KBQ_OVERFLOW_ITEM_COLLAPSE,
    KbqComponentColors,
    type KbqOrientation,
    leftIconClassName,
    rightIconClassName
} from '@koobiq/components/core';
import { KbqDropdownModule, KbqDropdownTrigger } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import {
    buttonLeftIconClassName,
    buttonRightIconClassName,
    KbqButton,
    type KbqButtonColor,
    KbqButtonCssStyler,
    KbqButtonGroupRoot,
    KbqButtonModule,
    type KbqButtonStyleInput,
    KbqButtonStyles
} from './index';

describe('KbqButton', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                KbqButtonModule,
                KbqDropdownModule,
                TestApp,
                AnchorWithoutHrefTestApp,
                DynamicHrefTestApp,
                ButtonDropdownTrigger,
                BoundStyleTestApp
            ]
        }).compileComponents();
    });

    it('should apply class based on color attribute', () => {
        const fixture = TestBed.createComponent(TestApp);

        const testComponent = fixture.debugElement.componentInstance;
        const buttonDebugElement = fixture.debugElement.query(By.css('button'));
        const aDebugElement = fixture.debugElement.query(By.css('a'));

        testComponent.buttonColor = KbqComponentColors.Theme;
        fixture.detectChanges();
        expect(buttonDebugElement.nativeElement.classList.contains('kbq-theme')).toBe(true);
        expect(aDebugElement.nativeElement.classList.contains('kbq-theme')).toBe(true);

        testComponent.buttonColor = KbqComponentColors.Contrast;
        fixture.detectChanges();
        expect(buttonDebugElement.nativeElement.classList.contains('kbq-contrast')).toBe(true);
        expect(aDebugElement.nativeElement.classList.contains('kbq-contrast')).toBe(true);

        testComponent.buttonColor = null;
        fixture.detectChanges();

        expect(buttonDebugElement.nativeElement.classList.contains('kbq-contrast')).toBe(false);
        expect(aDebugElement.nativeElement.classList.contains('kbq-contrast')).toBe(false);
    });

    it('should should not clear previous defined classes', () => {
        const fixture = TestBed.createComponent(TestApp);
        const testComponent = fixture.debugElement.componentInstance;
        const buttonDebugElement = fixture.debugElement.query(By.css('button'));

        buttonDebugElement.nativeElement.classList.add('custom-class');

        testComponent.buttonColor = KbqComponentColors.Theme;
        fixture.detectChanges();

        expect(buttonDebugElement.nativeElement.classList.contains('kbq-theme')).toBe(true);
        expect(buttonDebugElement.nativeElement.classList.contains('custom-class')).toBe(true);

        testComponent.buttonColor = KbqComponentColors.Contrast;
        fixture.detectChanges();

        expect(buttonDebugElement.nativeElement.classList.contains('kbq-theme')).toBe(false);
        expect(buttonDebugElement.nativeElement.classList.contains('kbq-contrast')).toBe(true);
        expect(buttonDebugElement.nativeElement.classList.contains('custom-class')).toBe(true);
    });

    describe('button[kbq-button]', () => {
        it('should handle a click on the button', () => {
            const fixture = TestBed.createComponent(TestApp);
            const testComponent = fixture.debugElement.componentInstance;
            const buttonDebugElement = fixture.debugElement.query(By.css('button'));

            buttonDebugElement.nativeElement.click();
            expect(testComponent.clickCount).toBe(1);
        });

        it('should not increment if disabled', () => {
            const fixture = TestBed.createComponent(TestApp);
            const testComponent = fixture.debugElement.componentInstance;
            const buttonDebugElement = fixture.debugElement.query(By.css('button'));

            testComponent.isDisabled = true;
            fixture.detectChanges();

            buttonDebugElement.nativeElement.click();

            expect(testComponent.clickCount).toBe(0);
        });

        it('should disable the native button element', () => {
            const fixture = TestBed.createComponent(TestApp);
            const buttonNativeElement = fixture.nativeElement.querySelector('button');

            expect(buttonNativeElement.disabled).toBeFalsy();

            fixture.componentInstance.isDisabled = true;
            fixture.detectChanges();
            expect(buttonNativeElement.disabled).toBeTruthy();
        });
    });

    describe('a[kbq-button]', () => {
        it('should not redirect if disabled', () => {
            const fixture = TestBed.createComponent(TestApp);
            const testComponent = fixture.debugElement.componentInstance;
            const anchorElement: HTMLAnchorElement = fixture.debugElement.query(By.css('a')).nativeElement;

            testComponent.isDisabled = true;
            fixture.detectChanges();

            const event = new MouseEvent('click', { bubbles: true, cancelable: true });

            anchorElement.dispatchEvent(event);

            expect(testComponent.clickCount).toBe(0);
            expect(event.defaultPrevented).toBe(true);
        });

        it('should halt ENTER and SPACE keydown if disabled', () => {
            const fixture = TestBed.createComponent(TestApp);
            const testComponent = fixture.debugElement.componentInstance;
            const anchorElement: HTMLAnchorElement = fixture.debugElement.query(By.css('a')).nativeElement;

            testComponent.isDisabled = true;
            fixture.detectChanges();

            const enterEvent = dispatchKeyboardEvent(anchorElement, 'keydown', ENTER);
            const spaceEvent = dispatchKeyboardEvent(anchorElement, 'keydown', SPACE);

            expect(enterEvent.defaultPrevented).toBe(true);
            expect(spaceEvent.defaultPrevented).toBe(true);
        });

        it('should set aria-disabled if disabled', () => {
            const fixture = TestBed.createComponent(TestApp);
            const testComponent = fixture.debugElement.componentInstance;
            const anchorElement: HTMLAnchorElement = fixture.debugElement.query(By.css('a')).nativeElement;

            expect(anchorElement.getAttribute('aria-disabled')).toBeNull();

            testComponent.isDisabled = true;
            fixture.detectChanges();

            expect(anchorElement.getAttribute('aria-disabled')).toBe('true');

            // re-enabling must remove the attribute, not set it to "false"
            testComponent.isDisabled = false;
            fixture.detectChanges();

            expect(anchorElement.getAttribute('aria-disabled')).toBeNull();
        });

        it('should remove tabindex if disabled', () => {
            const fixture = TestBed.createComponent(TestApp);
            const testComponent = fixture.debugElement.componentInstance;
            const buttonDebugElement = fixture.debugElement.query(By.css('a'));

            expect(buttonDebugElement.nativeElement.getAttribute('tabIndex')).toBe(null);

            testComponent.isDisabled = true;
            fixture.detectChanges();
            expect(buttonDebugElement.nativeElement.getAttribute('tabIndex')).toBe('-1');
        });
    });

    it('should set .kbq-active class when button with associated dropdown clicked', () => {
        const fixture: ComponentFixture<ButtonDropdownTrigger> = TestBed.createComponent(ButtonDropdownTrigger);

        fixture.detectChanges();
        const buttonDebugElement = fixture.componentInstance;

        const trigger = buttonDebugElement.trigger();

        dispatchFakeEvent(trigger.nativeElement, 'click');
        fixture.detectChanges();
        expect(trigger.nativeElement.classList.contains('kbq-active')).toBeTruthy();
    });

    it('should not open an associated dropdown when the disabled button is clicked or keyboard-activated', () => {
        const fixture: ComponentFixture<DisabledButtonDropdownTrigger> =
            TestBed.createComponent(DisabledButtonDropdownTrigger);

        fixture.detectChanges();

        const { dropdownTrigger, trigger } = fixture.componentInstance;
        const anchorElement = trigger().nativeElement as HTMLAnchorElement;

        // click is halted by the capture-phase listener (stopImmediatePropagation), so the
        // dropdown trigger's own click handler never runs and the dropdown stays closed
        dispatchFakeEvent(anchorElement, 'click');
        fixture.detectChanges();

        expect(dropdownTrigger().opened).toBe(false);
        expect(anchorElement.classList.contains('kbq-active')).toBe(false);

        // ENTER / SPACE and the arrow keys the trigger opens on are all halted too
        [ENTER, SPACE, DOWN_ARROW].forEach((keyCode) => {
            dispatchKeyboardEvent(anchorElement, 'keydown', keyCode);
            fixture.detectChanges();

            expect(dropdownTrigger().opened).toBe(false);
        });
    });

    describe('kbqStyle', () => {
        it('should apply the filled style by default', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            const button = fixture.debugElement.query(By.css('button'));

            expect(button.nativeElement.classList.contains('kbq-button_filled')).toBe(true);
            expect(button.componentInstance.kbqStyle).toBe('kbq-button_filled');
        });

        it('should fall back to the filled style when a falsy value is set', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            const button = fixture.debugElement.query(By.css('button'));

            button.componentInstance.kbqStyle = KbqButtonStyles.Outline;
            fixture.detectChanges();
            expect(button.nativeElement.classList.contains('kbq-button_outline')).toBe(true);

            button.componentInstance.kbqStyle = '';
            fixture.detectChanges();
            expect(button.nativeElement.classList.contains('kbq-button_filled')).toBe(true);
        });

        it('should fall back to the filled style when the bound style turns undefined', () => {
            const fixture = TestBed.createComponent(BoundStyleTestApp);

            fixture.detectChanges();

            const button: HTMLElement = fixture.nativeElement.querySelector('button');

            expect(button.classList).toContain('kbq-button_outline');

            fixture.componentInstance.style = undefined;
            fixture.detectChanges();

            expect(button.classList).toContain('kbq-button_filled');
            expect(button.classList).not.toContain('kbq-button_outline');
        });
    });

    describe('default color', () => {
        // Each style has its own neutral color, and `kbq-button-theme()` selects on both classes at
        // once: a style paired with a color the design system does not define for it renders through
        // the style's unqualified fallback rule instead of its own tokens.
        const setStyle = (fixture: ComponentFixture<TestApp>, style: KbqButtonStyleInput) => {
            const button = fixture.debugElement.query(By.css('button'));

            button.componentInstance.kbqStyle = style;
            fixture.detectChanges();

            return button.nativeElement as HTMLElement;
        };

        it('should apply contrast-fade for the filled style', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            expect(setStyle(fixture, KbqButtonStyles.Filled).classList.contains('kbq-contrast-fade')).toBe(true);
        });

        it('should apply contrast-fade for the outline style', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            expect(setStyle(fixture, KbqButtonStyles.Outline).classList.contains('kbq-contrast-fade')).toBe(true);
        });

        it('should apply contrast for the transparent style', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            const element = setStyle(fixture, KbqButtonStyles.Transparent);

            expect(element.classList.contains('kbq-contrast')).toBe(true);
            expect(element.classList.contains('kbq-contrast-fade')).toBe(false);
        });

        it('should follow the style when it changes back and forth', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            expect(setStyle(fixture, KbqButtonStyles.Transparent).classList.contains('kbq-contrast')).toBe(true);
            expect(setStyle(fixture, KbqButtonStyles.Filled).classList.contains('kbq-contrast-fade')).toBe(true);
        });

        it('should keep an explicitly set color when the style changes', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.componentInstance.buttonColor = KbqComponentColors.ThemeFade;
            fixture.detectChanges();

            const element = setStyle(fixture, KbqButtonStyles.Transparent);

            expect(element.classList.contains('kbq-theme-fade')).toBe(true);
            expect(element.classList.contains('kbq-contrast')).toBe(false);
        });

        it('should keep a color set in code when the style changes', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            const button: KbqButton = fixture.debugElement.query(By.directive(KbqButton)).componentInstance;

            button.color.set(KbqComponentColors.Theme);

            const element = setStyle(fixture, KbqButtonStyles.Transparent);

            expect(button.color()).toBe(KbqComponentColors.Theme);
            expect(element.classList.contains('kbq-theme')).toBe(true);
        });

        it('should fall back to the style default when the color is cleared', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.componentInstance.buttonColor = KbqComponentColors.ThemeFade;
            fixture.detectChanges();

            const element = setStyle(fixture, KbqButtonStyles.Transparent);

            expect(element.classList.contains('kbq-theme-fade')).toBe(true);

            fixture.componentInstance.buttonColor = null;
            fixture.detectChanges();

            expect(element.classList.contains('kbq-contrast')).toBe(true);
            expect(element.classList.contains('kbq-theme-fade')).toBe(false);
        });

        it('should take the filled default for a custom style', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            const element = setStyle(fixture, 'changed-filter');

            expect(element.classList.contains('kbq-button_changed-filter')).toBe(true);
            expect(element.classList.contains('kbq-contrast-fade')).toBe(true);
        });
    });

    describe('tabIndex', () => {
        it('should not render a redundant tabindex on a native button', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            expect(fixture.debugElement.query(By.css('button')).nativeElement.hasAttribute('tabindex')).toBe(false);
            // An anchor keeps it: without `href` it would not be focusable at all.
            expect(fixture.debugElement.query(By.css('a')).nativeElement.getAttribute('tabindex')).toBe('0');
        });

        it('should reflect a custom tabIndex while enabled and -1 once disabled', () => {
            const fixture = TestBed.createComponent(TestApp);
            const testComponent = fixture.debugElement.componentInstance;

            testComponent.tabIndex = 3;
            fixture.detectChanges();

            const button = fixture.debugElement.query(By.css('button'));

            expect(button.nativeElement.getAttribute('tabindex')).toBe('3');
            expect(button.componentInstance.tabIndex).toBe(3);

            testComponent.isDisabled = true;
            fixture.detectChanges();

            expect(button.nativeElement.getAttribute('tabindex')).toBe('-1');
            expect(button.componentInstance.tabIndex).toBe(-1);
        });

        it('should never render NaN for a non-numeric tabIndex', () => {
            const fixture = TestBed.createComponent(TestApp);
            const testComponent = fixture.debugElement.componentInstance;

            testComponent.tabIndex = 'not-a-number';
            fixture.detectChanges();

            const button = fixture.debugElement.query(By.css('button'));

            expect(button.componentInstance.tabIndex).toBe(0);
            expect(button.nativeElement.getAttribute('tabindex')).not.toBe('NaN');
        });

        it.each([undefined, null])('a bound %s should restore the default tabIndex', (value) => {
            const fixture = TestBed.createComponent(TestApp);
            const testComponent = fixture.debugElement.componentInstance;

            testComponent.tabIndex = 3;
            fixture.detectChanges();

            testComponent.tabIndex = value;
            fixture.detectChanges();

            const button = fixture.debugElement.query(By.css('button'));

            expect(button.componentInstance.tabIndex).toBe(0);
            expect(button.nativeElement.hasAttribute('tabindex')).toBe(false);
        });
    });

    describe('accessibility', () => {
        it('should not set a role on a native button', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            expect(fixture.debugElement.query(By.css('button')).nativeElement.hasAttribute('role')).toBe(false);
        });

        it('should keep a role the consumer set on a native button', () => {
            // Only an anchor can lack an implicit role, so the button decides nothing for any other
            // host — a host binding would have to write `null` there, wiping out a role like the
            // `role="radio"` KbqButtonToggle renders on the button it composes.
            @Component({
                imports: [KbqButtonModule],
                template: `
                    <button kbq-button role="radio" [attr.aria-checked]="true">Radio</button>
                `
            })
            class ButtonWithRole {}

            const fixture = TestBed.createComponent(ButtonWithRole);

            fixture.detectChanges();
            fixture.detectChanges();

            expect(fixture.debugElement.query(By.css('button')).nativeElement.getAttribute('role')).toBe('radio');
        });

        it('should keep the link role on an anchor with href', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            expect(fixture.debugElement.query(By.css('a')).nativeElement.hasAttribute('role')).toBe(false);
        });

        it('should set role="button" on an anchor without href', () => {
            const fixture = TestBed.createComponent(AnchorWithoutHrefTestApp);

            // The role is resolved in `ngAfterViewInit`, so it lands on the following pass.
            fixture.detectChanges();
            fixture.detectChanges();

            expect(fixture.debugElement.query(By.css('a')).nativeElement.getAttribute('role')).toBe('button');
        });

        it('should drop role="button" once an href appears', () => {
            const fixture = TestBed.createComponent(DynamicHrefTestApp);

            fixture.detectChanges();
            fixture.detectChanges();

            const anchor = fixture.debugElement.query(By.css('a')).nativeElement;

            expect(anchor.getAttribute('role')).toBe('button');

            fixture.componentInstance.href = '/somewhere';
            fixture.detectChanges();

            expect(anchor.hasAttribute('role')).toBe(false);

            fixture.componentInstance.href = null;
            fixture.detectChanges();

            expect(anchor.getAttribute('role')).toBe('button');
        });

        // The fixture components are declared below, so the table hands back a class rather than one.
        it.each([
            ['without href', () => AnchorWithoutHrefTestApp, 'a'],
            ['with href', () => TestApp, 'a[href]']
        ])('should not rewrite the role of a settled anchor %s on every check', (_, testApp, selector) => {
            // `updateRole` runs from `ngAfterViewChecked`, i.e. on every pass, so an anchor whose role
            // is already right must not keep writing it to the DOM.
            const fixture = TestBed.createComponent(testApp());

            fixture.detectChanges();
            fixture.detectChanges();

            const anchor: HTMLAnchorElement = fixture.debugElement.query(By.css(selector)).nativeElement;
            const setAttribute = vi.spyOn(anchor, 'setAttribute');
            const removeAttribute = vi.spyOn(anchor, 'removeAttribute');

            fixture.detectChanges();
            fixture.detectChanges();

            expect(setAttribute).not.toHaveBeenCalledWith('role', expect.anything());
            expect(removeAttribute).not.toHaveBeenCalledWith('role');
        });

        it('should use the native disabled attribute on a button and aria-disabled on an anchor', () => {
            const fixture = TestBed.createComponent(TestApp);
            const testComponent = fixture.debugElement.componentInstance;

            testComponent.isDisabled = true;
            fixture.detectChanges();

            const button = fixture.debugElement.query(By.css('button')).nativeElement;
            const anchor = fixture.debugElement.query(By.css('a')).nativeElement;

            expect(button.hasAttribute('disabled')).toBe(true);
            expect(button.hasAttribute('aria-disabled')).toBe(false);

            // `disabled` is not a valid attribute on an anchor.
            expect(anchor.hasAttribute('disabled')).toBe(false);
            expect(anchor.getAttribute('aria-disabled')).toBe('true');
        });

        it('should expose aria-expanded on a dropdown trigger', () => {
            const fixture: ComponentFixture<ButtonDropdownTrigger> = TestBed.createComponent(ButtonDropdownTrigger);

            fixture.detectChanges();

            const trigger = fixture.componentInstance.trigger().nativeElement;

            // No `aria-haspopup`: the panel has no menu semantics for it to describe.
            expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
            expect(trigger.getAttribute('aria-expanded')).toBe('false');

            dispatchFakeEvent(trigger, 'click');
            fixture.detectChanges();

            expect(trigger.getAttribute('aria-expanded')).toBe('true');
        });
    });

    describe('accessibility with the router', () => {
        beforeEach(() => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({
                imports: [KbqButtonModule, RouterLink, RouterLinkTestApp],
                providers: [provideRouter([])]
            }).compileComponents();
        });

        it('should keep the link role on a routerLink anchor', () => {
            const fixture = TestBed.createComponent(RouterLinkTestApp);

            // `RouterLink` applies `href` through a host binding of the same element, so the role
            // must not be decided before its first update pass.
            fixture.detectChanges();
            fixture.detectChanges();

            const anchor = fixture.debugElement.query(By.css('a')).nativeElement;

            expect(anchor.hasAttribute('href')).toBe(true);
            expect(anchor.hasAttribute('role')).toBe(false);
        });
    });

    describe('focus management', () => {
        it('should monitor the host element and stop monitoring on destroy', () => {
            const fixture = TestBed.createComponent(TestApp);
            const focusMonitor = TestBed.inject(FocusMonitor);
            const stopMonitoring = vi.spyOn(focusMonitor, 'stopMonitoring');

            fixture.detectChanges();

            const host = fixture.debugElement.query(By.css('button')).nativeElement;

            fixture.destroy();

            expect(stopMonitoring).toHaveBeenCalledWith(host);
        });

        it('should move focus and track it via hasFocus', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            const button = fixture.debugElement.query(By.css('button'));

            expect(button.componentInstance.hasFocus).toBe(false);

            button.componentInstance.focus();

            expect(button.componentInstance.hasFocus).toBe(true);
            expect(document.activeElement).toBe(button.nativeElement);
        });

        it('should focus via the FocusMonitor with the keyboard origin', () => {
            const fixture = TestBed.createComponent(TestApp);
            const focusMonitor = TestBed.inject(FocusMonitor);
            const focusVia = vi.spyOn(focusMonitor, 'focusVia');

            fixture.detectChanges();

            const button = fixture.debugElement.query(By.css('button'));

            button.componentInstance.focusViaKeyboard();

            expect(focusVia).toHaveBeenCalledWith(button.nativeElement, 'keyboard');
        });

        it('should not move focus while disabled', () => {
            const fixture = TestBed.createComponent(TestApp);
            const focusMonitor = TestBed.inject(FocusMonitor);
            const focusVia = vi.spyOn(focusMonitor, 'focusVia');
            const testComponent = fixture.debugElement.componentInstance;

            testComponent.isDisabled = true;
            fixture.detectChanges();

            const button = fixture.debugElement.query(By.css('button'));

            button.componentInstance.focus();
            button.componentInstance.focusViaKeyboard();

            expect(button.componentInstance.hasFocus).toBe(false);
            expect(focusVia).not.toHaveBeenCalled();
            expect(document.activeElement).not.toBe(button.nativeElement);
        });

        it('should toggle hasFocus on focus and blur events', () => {
            const fixture = TestBed.createComponent(TestApp);

            fixture.detectChanges();

            const button = fixture.debugElement.query(By.css('button'));

            dispatchFakeEvent(button.nativeElement, 'focus');
            expect(button.componentInstance.hasFocus).toBe(true);

            dispatchFakeEvent(button.nativeElement, 'blur');
            expect(button.componentInstance.hasFocus).toBe(false);
        });
    });
});

describe('Button with icon', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                KbqButtonModule,
                KbqIconModule,
                KbqButtonPreserveWhitespacesTestApp,
                KbqButtonLabelledIconTestApp,
                KbqButtonCommentCaseTestApp,
                KbqButtonHtmlIconLeftCaseTestApp,
                KbqButtonHtmlIconRightCaseTestApp,
                KbqButtonTextIconCaseTestApp,
                KbqButtonTextIconLeftNgIfCaseTestApp,
                KbqButtonTextIconRightNgIfCaseTestApp,
                KbqButtonTextIconLeftRightNgIfCaseTestApp,
                KbqButtonHtmlNodesNCountIconLeftRightNgIfCaseTestApp,
                KbqButtonTwoIconsCaseTestApp,
                KbqButtonThreeIconsCaseTestApp,
                KbqButtonIconNgIfCaseTestApp
            ]
        }).compileComponents();
    });

    it('should not add left and right css classes when next/previous siblings are html comments or text nodes', () => {
        let fixture: ComponentFixture<KbqButtonCommentCaseTestApp | KbqButtonTextIconCaseTestApp>;

        [KbqButtonCommentCaseTestApp, KbqButtonTextIconCaseTestApp].forEach((comp) => {
            fixture = TestBed.createComponent(comp);
            fixture.detectChanges();

            expect(fixture.debugElement.query(By.css(`.${leftIconClassName}`))).toBeNull();
            expect(fixture.debugElement.query(By.css(`.${rightIconClassName}`))).toBeNull();

            expect(fixture.debugElement.query(By.css(`.${buttonLeftIconClassName}`))).toBeNull();
            expect(fixture.debugElement.query(By.css(`.${buttonRightIconClassName}`))).toBeNull();
        });
    });

    it('should add left and right css classes for left and right icons correspondingly for 2 icons in the button', () => {
        const fixture = TestBed.createComponent(KbqButtonTwoIconsCaseTestApp);

        fixture.detectChanges();

        expect(fixture.debugElement.query(By.css(`#icon1.${leftIconClassName}`))).not.toBeNull();
        expect(fixture.debugElement.query(By.css(`#icon1.${rightIconClassName}`))).toBeNull();

        expect(fixture.debugElement.query(By.css(`#icon2.${rightIconClassName}`))).not.toBeNull();
        expect(fixture.debugElement.query(By.css(`#icon2.${leftIconClassName}`))).toBeNull();

        expect(fixture.debugElement.query(By.css(`.${buttonLeftIconClassName}`))).not.toBeNull();
        expect(fixture.debugElement.query(By.css(`.${buttonRightIconClassName}`))).not.toBeNull();
    });

    it('should keep regular button styling and mark only outermost icons for more than 2 icons', () => {
        const fixture = TestBed.createComponent(KbqButtonThreeIconsCaseTestApp);

        fixture.detectChanges();

        const hostElement = fixture.debugElement.query(By.directive(KbqButton)).nativeElement;

        expect(hostElement.classList.contains('kbq-button')).toBeTruthy();
        expect(hostElement.classList.contains('kbq-button-icon')).toBeFalsy();

        expect(fixture.debugElement.query(By.css(`#icon1.${leftIconClassName}`))).not.toBeNull();
        expect(fixture.debugElement.query(By.css(`#icon3.${rightIconClassName}`))).not.toBeNull();

        expect(fixture.debugElement.query(By.css(`#icon2.${leftIconClassName}`))).toBeNull();
        expect(fixture.debugElement.query(By.css(`#icon2.${rightIconClassName}`))).toBeNull();
    });

    it('should add right css class when the previous sibling is an html element', () => {
        const fixture = TestBed.createComponent(KbqButtonHtmlIconRightCaseTestApp);

        fixture.detectChanges();

        expect(fixture.debugElement.query(By.css(`.${buttonRightIconClassName}`))).toBeTruthy();

        expect(fixture.debugElement.query(By.css(`.${buttonLeftIconClassName}`))).toBeFalsy();
    });

    it('should add left css class when the next sibling is an html element', () => {
        const fixture = TestBed.createComponent(KbqButtonHtmlIconLeftCaseTestApp);

        fixture.detectChanges();

        expect(fixture.debugElement.query(By.css(`.${buttonLeftIconClassName}`))).toBeTruthy();

        expect(fixture.debugElement.query(By.css(`.${buttonRightIconClassName}`))).toBeFalsy();
    });

    it('should add left css class when the right visible sibling is a text element and icon created with ngIf', () => {
        const fixture = TestBed.createComponent(KbqButtonTextIconLeftNgIfCaseTestApp);

        fixture.detectChanges();

        expect(fixture.debugElement.query(By.css(`.${buttonLeftIconClassName}`))).toBeTruthy();

        expect(fixture.debugElement.query(By.css(`.${buttonRightIconClassName}`))).toBeFalsy();
    });

    it('should NOT add left,right css class when the left,right visible sibling is a text element and icon created with ngIf', () => {
        const fixture = TestBed.createComponent(KbqButtonTextIconLeftRightNgIfCaseTestApp);

        fixture.detectChanges();

        expect(fixture.debugElement.query(By.css(`.${buttonLeftIconClassName}`))).toBeFalsy();

        expect(fixture.debugElement.query(By.css(`.${buttonRightIconClassName}`))).toBeFalsy();
    });
    it('should NOT add left,right css class when the more than 1 siblings on the left,right and icon created with ngIf', () => {
        const fixture = TestBed.createComponent(KbqButtonHtmlNodesNCountIconLeftRightNgIfCaseTestApp);

        fixture.detectChanges();

        expect(fixture.debugElement.query(By.css(`.${buttonLeftIconClassName}`))).toBeFalsy();

        expect(fixture.debugElement.query(By.css(`.${buttonRightIconClassName}`))).toBeFalsy();
    });

    it('should initialize icon styles even when the content-change callback is overridden', () => {
        const callback = vi.spyOn(KbqButton.prototype, 'projectContentChanged').mockImplementation(() => {});

        try {
            const fixture = TestBed.createComponent(KbqButtonLabelledIconTestApp);

            fixture.detectChanges();

            const host = fixture.debugElement.query(By.directive(KbqButton)).nativeElement as HTMLElement;

            expect(host.classList.contains('kbq-button-icon')).toBe(true);
        } finally {
            callback.mockRestore();
        }
    });

    it('should toggle host button class type on icon removal/reveal', async () => {
        // The fixture is an unnamed icon-only button on purpose: the accessible-name warning test uses it.
        vi.spyOn(console, 'warn').mockImplementation(() => {});

        const fixture = TestBed.createComponent(KbqButtonIconNgIfCaseTestApp);
        const debugElement = fixture.debugElement.query(By.directive(KbqButton));

        fixture.detectChanges();

        expect(debugElement.nativeElement.classList.contains('kbq-button-icon')).toBeTruthy();
        expect(debugElement.nativeElement.classList.contains('kbq-button')).toBeFalsy();

        fixture.debugElement.componentInstance.visible = false;
        fixture.detectChanges();

        await new Promise<void>((resolve) => setTimeout(resolve));

        expect(debugElement.nativeElement.classList.contains('kbq-button-icon')).toBeFalsy();
        expect(debugElement.nativeElement.classList.contains('kbq-button')).toBeTruthy();
    });

    it('should toggle the left icon class on icon removal/reveal', async () => {
        const fixture = TestBed.createComponent(KbqButtonTextIconLeftNgIfCaseTestApp);
        const debugElement = fixture.debugElement.query(By.directive(KbqButton));

        fixture.detectChanges();

        expect(debugElement.nativeElement.classList.contains('kbq-button')).toBeTruthy();
        expect(debugElement.nativeElement.classList.contains(buttonLeftIconClassName)).toBeTruthy();
        fixture.debugElement.componentInstance.visible = false;
        fixture.detectChanges();

        await new Promise<void>((resolve) => setTimeout(resolve));

        expect(debugElement.nativeElement.classList.contains(buttonLeftIconClassName)).toBeFalsy();
    });

    it('should toggle the right icon class on icon removal/reveal', async () => {
        const fixture = TestBed.createComponent(KbqButtonTextIconRightNgIfCaseTestApp);
        const debugElement = fixture.debugElement.query(By.directive(KbqButton));

        fixture.detectChanges();

        expect(debugElement.nativeElement.classList.contains('kbq-button')).toBeTruthy();
        expect(debugElement.nativeElement.classList.contains(buttonRightIconClassName)).toBeTruthy();
        fixture.debugElement.componentInstance.visible = false;
        fixture.detectChanges();

        await new Promise<void>((resolve) => setTimeout(resolve));

        expect(debugElement.nativeElement.classList.contains(buttonRightIconClassName)).toBeFalsy();
    });

    it('should style a standalone button when its first icon appears', async () => {
        // The fixture is an unnamed icon-only button on purpose: the accessible-name warning test uses it.
        vi.spyOn(console, 'warn').mockImplementation(() => {});

        const fixture = TestBed.createComponent(KbqButtonIconNgIfCaseTestApp);
        const debugElement = fixture.debugElement.query(By.directive(KbqButton));

        fixture.componentInstance.visible = false;
        fixture.detectChanges();

        expect(debugElement.nativeElement.classList.contains('kbq-button-icon')).toBeFalsy();
        expect(debugElement.nativeElement.classList.contains('kbq-button')).toBeTruthy();

        fixture.componentInstance.visible = true;
        fixture.detectChanges();

        await new Promise<void>((resolve) => setTimeout(resolve));

        expect(debugElement.nativeElement.classList.contains('kbq-button-icon')).toBeTruthy();
        expect(debugElement.nativeElement.classList.contains('kbq-button')).toBeFalsy();
    });

    it('provides the legacy styler when only the standalone button is imported', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const fixture = TestBed.createComponent(KbqButtonIconNgIfCaseTestApp);

        fixture.detectChanges();

        const host = fixture.debugElement.query(By.directive(KbqButton));
        const styler = host.injector.get(KbqButtonCssStyler);

        expect(fixture.componentInstance.legacyStyler()).toBe(styler);
        expect(styler.nativeElement).toBe(host.nativeElement);
        expect(styler.icons()).toHaveLength(1);
        expect(styler.isIconButton).toBe(true);
        expect(styler.hasNoLabel).toBe(true);

        fixture.componentInstance.visible = false;
        fixture.detectChanges();

        expect(styler.isIconButton).toBe(false);
    });

    it.each([true, false])('styles a button subclass with the legacy styler imported: %s', (importLegacyStyler) => {
        @Component({
            selector: 'button[legacy-button]',
            template: '<span class="kbq-button-wrapper"><span class="kbq-button-text"><ng-content /></span></span>'
        })
        class CustomButton extends KbqButton implements AfterContentInit {
            readonly legacyStyler = this.styler;
            initialized = false;

            ngAfterContentInit() {
                this.initialized = true;
            }
        }

        @Component({
            imports: [CustomButton, KbqButtonCssStyler, KbqIconModule],
            template: '<button kbq-button legacy-button aria-label="Settings"><i kbq-icon="kbq-gear_16"></i></button>'
        })
        class Host {
            readonly legacyQuery = viewChild.required(KbqButtonCssStyler);
        }

        if (!importLegacyStyler) TestBed.overrideComponent(Host, { remove: { imports: [KbqButtonCssStyler] } });

        const fixture = TestBed.createComponent(Host);

        fixture.detectChanges();

        const host = fixture.debugElement.query(By.directive(CustomButton));
        const button = host.injector.get(CustomButton);
        const styler = fixture.componentInstance.legacyQuery();

        expect(button.initialized).toBe(true);
        expect(button.legacyStyler).toBe(styler);
        expect(host.nativeElement.classList.contains('kbq-button-icon')).toBe(true);
        expect(styler.isIconButton).toBe(true);
        expect(styler.hasNoLabel).toBe(true);
        expect(styler.icons()).toHaveLength(1);
        expect(styler.nativeElement).toBe(host.nativeElement);

        host.nativeElement.querySelector('.kbq-button-text').append('Settings');
        button.legacyStyler.updateClassModifierForIcons();
        fixture.detectChanges();

        expect(styler.isIconButton).toBe(false);
        expect(styler.hasNoLabel).toBe(false);
        expect(host.nativeElement.classList.contains('kbq-button_no-label')).toBe(false);
    });

    it('should detect an icon-only button when whitespace is preserved', () => {
        const fixture = TestBed.createComponent(KbqButtonPreserveWhitespacesTestApp);
        const debugElement = fixture.debugElement.query(By.directive(KbqButton));

        fixture.detectChanges();

        expect(debugElement.nativeElement.classList.contains('kbq-button-icon')).toBeTruthy();
        expect(debugElement.nativeElement.classList.contains('kbq-button')).toBeFalsy();
    });

    it('should warn in dev mode when an icon-only button has no accessible name', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            TestBed.createComponent(KbqButtonIconNgIfCaseTestApp).detectChanges();

            expect(warn).toHaveBeenCalledWith(expect.stringContaining('no accessible name'), expect.anything());
        } finally {
            warn.mockRestore();
        }
    });

    it('should not warn when an icon-only button is labelled', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            TestBed.createComponent(KbqButtonLabelledIconTestApp).detectChanges();

            expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('no accessible name'), expect.anything());
        } finally {
            warn.mockRestore();
        }
    });
});

describe('Button with explicit prefix/suffix slots', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                KbqButtonModule,
                KbqIconModule,
                KbqButtonPrefixSlotReorderTestApp,
                KbqButtonSuffixSlotReorderTestApp,
                KbqButtonPrefixSuffixSlotTestApp,
                KbqButtonTwoIconsSlotTestApp,
                KbqButtonNonIconSlotsTestApp
            ]
        }).compileComponents();
    });

    it('should project [kbqButtonPrefix] into the leading slot even when written after the text', () => {
        const fixture = TestBed.createComponent(KbqButtonPrefixSlotReorderTestApp);

        fixture.detectChanges();

        const icon = fixture.debugElement.query(By.css('#left-icon')).nativeElement;
        const host = fixture.debugElement.query(By.directive(KbqButton)).nativeElement;

        // the leading slot moves the icon to the front, so the styler marks it left, not right
        expect(icon.classList.contains(leftIconClassName)).toBeTruthy();
        expect(icon.classList.contains(rightIconClassName)).toBeFalsy();

        expect(host.classList.contains(buttonLeftIconClassName)).toBeTruthy();
        expect(host.classList.contains(buttonRightIconClassName)).toBeFalsy();

        // text present -> regular (not icon-only) button
        expect(host.classList.contains('kbq-button')).toBeTruthy();
        expect(host.classList.contains('kbq-button-icon')).toBeFalsy();
    });

    it('should project [kbqButtonSuffix] into the trailing slot even when written before the text', () => {
        const fixture = TestBed.createComponent(KbqButtonSuffixSlotReorderTestApp);

        fixture.detectChanges();

        const icon = fixture.debugElement.query(By.css('#right-icon')).nativeElement;
        const host = fixture.debugElement.query(By.directive(KbqButton)).nativeElement;

        expect(icon.classList.contains(rightIconClassName)).toBeTruthy();
        expect(icon.classList.contains(leftIconClassName)).toBeFalsy();

        expect(host.classList.contains(buttonRightIconClassName)).toBeTruthy();
        expect(host.classList.contains(buttonLeftIconClassName)).toBeFalsy();
    });

    it('should place icons into the left/right slots regardless of their source order', () => {
        const fixture = TestBed.createComponent(KbqButtonPrefixSuffixSlotTestApp);

        fixture.detectChanges();

        expect(fixture.debugElement.query(By.css(`#left-icon.${leftIconClassName}`))).not.toBeNull();
        expect(fixture.debugElement.query(By.css(`#left-icon.${rightIconClassName}`))).toBeNull();

        expect(fixture.debugElement.query(By.css(`#right-icon.${rightIconClassName}`))).not.toBeNull();
        expect(fixture.debugElement.query(By.css(`#right-icon.${leftIconClassName}`))).toBeNull();

        const host = fixture.debugElement.query(By.directive(KbqButton)).nativeElement;

        expect(host.classList.contains(buttonLeftIconClassName)).toBeTruthy();
        expect(host.classList.contains(buttonRightIconClassName)).toBeTruthy();
        expect(host.classList.contains('kbq-button')).toBeTruthy();
    });

    it('should stay an icon-only button when both icons use slots in reversed order', () => {
        const fixture = TestBed.createComponent(KbqButtonTwoIconsSlotTestApp);

        fixture.detectChanges();

        const host = fixture.debugElement.query(By.directive(KbqButton)).nativeElement;

        expect(host.classList.contains('kbq-button-icon')).toBeTruthy();
        expect(host.classList.contains('kbq-button')).toBeFalsy();

        expect(fixture.debugElement.query(By.css(`#icon1.${leftIconClassName}`))).not.toBeNull();
        expect(fixture.debugElement.query(By.css(`#icon2.${rightIconClassName}`))).not.toBeNull();

        expect(host.classList.contains(buttonLeftIconClassName)).toBeTruthy();
        expect(host.classList.contains(buttonRightIconClassName)).toBeTruthy();
    });

    it('should give non-icon slot content the prefix/suffix host class so it is spaced from the text', () => {
        const fixture = TestBed.createComponent(KbqButtonNonIconSlotsTestApp);

        fixture.detectChanges();

        const prefix = fixture.debugElement.query(By.css('#prefix')).nativeElement;
        const suffix = fixture.debugElement.query(By.css('#suffix')).nativeElement;

        // the slot markers no longer depend on KbqIcon: arbitrary content carries its own spacing class
        expect(prefix.classList.contains('kbq-button-prefix')).toBeTruthy();
        expect(suffix.classList.contains('kbq-button-suffix')).toBeTruthy();
    });
});

describe('Button text container', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                KbqButtonModule,
                KbqIconModule,
                KbqButtonPrefixSuffixSlotTestApp,
                KbqButtonHtmlIconLeftCaseTestApp
            ]
        }).compileComponents();
    });

    it('should keep the text in .kbq-button-text and the marker-slot icons outside of it', () => {
        const fixture = TestBed.createComponent(KbqButtonPrefixSuffixSlotTestApp);

        fixture.detectChanges();

        const textSpan = fixture.debugElement.query(By.css('.kbq-button-text')).nativeElement;
        const wrapper = fixture.debugElement.query(By.css('.kbq-button-wrapper')).nativeElement;
        const leftIcon = fixture.debugElement.query(By.css('#left-icon')).nativeElement;
        const rightIcon = fixture.debugElement.query(By.css('#right-icon')).nativeElement;

        // the text container holds only the text
        expect(textSpan.textContent.trim()).toBe('Some text');

        // marker icons are siblings of the text container, not nested inside it
        expect(textSpan.contains(leftIcon)).toBe(false);
        expect(textSpan.contains(rightIcon)).toBe(false);
        expect(leftIcon.parentElement).toBe(wrapper);
        expect(rightIcon.parentElement).toBe(wrapper);
    });

    it('should nest a legacy default-slot icon inside .kbq-button-text and still mark it left', () => {
        const fixture = TestBed.createComponent(KbqButtonHtmlIconLeftCaseTestApp);

        fixture.detectChanges();

        const textSpan = fixture.debugElement.query(By.css('.kbq-button-text')).nativeElement;
        const icon = textSpan.querySelector('.kbq-icon');

        // legacy icon (no marker) lands inside the text container...
        expect(icon).not.toBeNull();
        // ...and the styler still flattens it out to mark it as the left icon
        expect(icon.classList.contains(leftIconClassName)).toBe(true);
    });

    it('should expose textElement (.kbq-button-text) and parentTextElement (.kbq-button-wrapper)', () => {
        const fixture = TestBed.createComponent(KbqButtonHtmlIconLeftCaseTestApp);

        fixture.detectChanges();

        const button = fixture.debugElement.query(By.directive(KbqButton)).componentInstance as KbqButton;

        expect(button.textElement.nativeElement.classList.contains('kbq-button-text')).toBe(true);
        expect(button.parentTextElement.nativeElement.classList.contains('kbq-button-wrapper')).toBe(true);

        // parent (width container) must wrap the child (measured text) — guards against the two
        // ViewChildren being swapped, which would break kbq-title overflow detection
        expect(button.parentTextElement.nativeElement.contains(button.textElement.nativeElement)).toBe(true);
    });
});

/**
 * The label box has to be a block container for `text-overflow: ellipsis` to be painted, but only a
 * flex context centres non-text content exactly. A selector cannot tell those cases apart, because it
 * cannot see text nodes — so the styler marks the text-free case and CSS keys off that class.
 * Asserted on the class rather than on a computed style: the unit tests load no component styles,
 * so `getComputedStyle` reports nothing either way.
 */
describe('Button without a label', () => {
    const hasNoLabelClass = (fixture: ComponentFixture<unknown>): boolean =>
        fixture.debugElement.query(By.directive(KbqButton)).nativeElement.classList.contains('kbq-button_no-label');

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                KbqButtonModule,
                KbqIconModule,
                KbqButtonIconNgIfCaseTestApp,
                KbqButtonHtmlIconLeftCaseTestApp,
                KbqButtonWrappedIconOnlyTestApp,
                KbqButtonWrappedIconAndTextTestApp
            ]
        }).compileComponents();
    });

    it('should mark a button whose only content is an icon', () => {
        // The fixture is an unnamed icon-only button on purpose: the accessible-name warning test uses it.
        vi.spyOn(console, 'warn').mockImplementation(() => {});

        const fixture = TestBed.createComponent(KbqButtonIconNgIfCaseTestApp);

        fixture.detectChanges();

        expect(hasNoLabelClass(fixture)).toBe(true);
    });

    it('should mark a button whose icon is nested in a wrapper element', () => {
        const fixture = TestBed.createComponent(KbqButtonWrappedIconOnlyTestApp);

        fixture.detectChanges();

        // the shape KbqButtonToggle projects: the icon is a descendant, not a direct child, so
        // neither the content query nor a child selector can see it
        expect(hasNoLabelClass(fixture)).toBe(true);
    });

    it('should not mark a button that has text alongside its icon', () => {
        const fixture = TestBed.createComponent(KbqButtonHtmlIconLeftCaseTestApp);

        fixture.detectChanges();

        expect(hasNoLabelClass(fixture)).toBe(false);
    });

    it('should not mark a button whose wrapped content includes text', () => {
        const fixture = TestBed.createComponent(KbqButtonWrappedIconAndTextTestApp);

        fixture.detectChanges();

        expect(hasNoLabelClass(fixture)).toBe(false);
    });
});

describe(KbqButtonGroupRoot.name, () => {
    function createComponent<T>(
        component: Type<T>,
        imports: any[] = [],
        providers: Provider[] = []
    ): ComponentFixture<T> {
        TestBed.resetTestingModule();

        TestBed.configureTestingModule({
            imports: [...imports, component],
            providers: [...providers]
        }).compileComponents();

        const fixture = TestBed.createComponent<T>(component);

        fixture.autoDetectChanges();

        return fixture;
    }

    it('should propagate style to all child buttons', () => {
        const fixture = createComponent(BasicButtonGroupRootTestComponent);
        const { componentInstance } = fixture;

        componentInstance.style = KbqButtonStyles.Outline;
        fixture.detectChanges();

        const buttons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[kbq-button]'));

        buttons.forEach((btn) => {
            expect(btn.classList.toString()).toContain(KbqButtonStyles.Outline);
        });
    });

    it('should fall back to Filled when falsy value is set', () => {
        const fixture = createComponent(BasicButtonGroupRootTestComponent);
        const { componentInstance } = fixture;

        expect(componentInstance.groupRoot().kbqStyle).toBe(`kbq-button-group-root_${KbqButtonStyles.Filled}`);
    });

    it('should fall back to Filled when the bound style turns undefined', () => {
        const fixture = createComponent(BasicButtonGroupRootTestComponent);
        const { componentInstance } = fixture;

        componentInstance.style = KbqButtonStyles.Outline;
        fixture.detectChanges();

        componentInstance.style = undefined;
        fixture.detectChanges();

        const buttons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[kbq-button]'));

        expect(componentInstance.groupRoot().kbqStyle).toBe(`kbq-button-group-root_${KbqButtonStyles.Filled}`);
        buttons.forEach((btn) => expect(btn.classList).toContain(`kbq-button_${KbqButtonStyles.Filled}`));
    });

    it('should propagate color to all child buttons', () => {
        const fixture = createComponent(BasicButtonGroupRootTestComponent);
        const { componentInstance } = fixture;

        componentInstance.color = KbqComponentColors.Theme;
        fixture.detectChanges();

        const buttons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[kbq-button]'));

        buttons.forEach((btn) => {
            expect(btn.classList.toString()).toContain(KbqComponentColors.Theme);
        });
    });

    it('should leave every child on the default color of its own style while the color is unbound', () => {
        const fixture = createComponent(UnboundColorGroupTestComponent);

        fixture.detectChanges();

        const [filled, transparent] = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('[kbq-button]'));

        expect(filled.classList.contains('kbq-contrast-fade')).toBe(true);
        expect(transparent.classList.contains('kbq-contrast')).toBe(true);
    });

    it('should propagate the group color over the default color of a style', () => {
        const fixture = createComponent(UnboundColorGroupTestComponent);
        const { componentInstance } = fixture;

        componentInstance.color = KbqComponentColors.Theme;
        fixture.detectChanges();

        Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('[kbq-button]')).forEach((btn) =>
            expect(btn.classList.contains('kbq-theme')).toBe(true)
        );
    });

    it('should keep a color set in code on a child when the group color changes', () => {
        const fixture = createComponent(UnboundColorGroupTestComponent);
        const { componentInstance } = fixture;

        componentInstance.color = KbqComponentColors.Theme;
        fixture.detectChanges();

        const button: KbqButton = fixture.debugElement.query(By.directive(KbqButton)).componentInstance;

        button.color.set(KbqComponentColors.Contrast);
        componentInstance.color = KbqComponentColors.ThemeFade;
        fixture.detectChanges();

        expect(button.color()).toBe(KbqComponentColors.Contrast);
        expect(fixture.nativeElement.querySelector('[kbq-button]').classList).toContain('kbq-contrast');
    });

    it('should revert to its own default color when the group color is unbound at runtime', () => {
        const fixture = createComponent(UnboundColorGroupTestComponent);
        const { componentInstance, nativeElement } = fixture;

        componentInstance.color = KbqComponentColors.Theme;
        fixture.detectChanges();

        componentInstance.color = null;
        fixture.detectChanges();

        const groupRoot: HTMLElement = nativeElement.querySelector('[kbqButtonGroupRoot]');

        expect(groupRoot.classList.contains('kbq-contrast-fade')).toBe(true);
        expect(groupRoot.classList.contains('kbq-theme')).toBe(false);
    });

    it('should release every child back to its style default when the group color is unbound at runtime', () => {
        const fixture = createComponent(UnboundColorGroupTestComponent);
        const { componentInstance } = fixture;

        componentInstance.color = KbqComponentColors.Theme;
        fixture.detectChanges();

        componentInstance.color = null;
        fixture.detectChanges();

        const [filled, transparent] = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('[kbq-button]'));

        expect(filled.classList.contains('kbq-contrast-fade')).toBe(true);
        expect(transparent.classList.contains('kbq-contrast')).toBe(true);
        expect(transparent.classList.contains('kbq-theme')).toBe(false);
    });

    it('should keep the group color when a non-default style is bound from the start', () => {
        // The shape of `button-group-style-example`: both inputs carry static values, so the color
        // and the style reach the children in the same pass through the group's effect.
        const fixture = createComponent(ColoredNonDefaultStyleGroupTestComponent);

        fixture.detectChanges();

        Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('[kbq-button]')).forEach((btn) => {
            expect(btn.classList.contains('kbq-theme-fade')).toBe(true);
            expect(btn.classList.contains('kbq-contrast-fade')).toBe(false);
        });
    });

    it('should keep the group color when the group style changes at runtime', () => {
        // The group propagates the color before the style, and a style change re-evaluates the
        // button's default color — so without a marker for "this color came from the group" the
        // style default would win over it.
        const fixture = createComponent(BasicButtonGroupRootTestComponent);
        const { componentInstance } = fixture;

        componentInstance.color = KbqComponentColors.Theme;
        fixture.detectChanges();

        componentInstance.style = KbqButtonStyles.Transparent;
        fixture.detectChanges();

        Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('[kbq-button]')).forEach((btn) => {
            expect(btn.classList.contains('kbq-theme')).toBe(true);
            expect(btn.classList.contains('kbq-contrast')).toBe(false);
        });
    });

    it('should propagate disabled state to all child buttons', () => {
        const fixture = createComponent(BasicButtonGroupRootTestComponent);
        const { componentInstance } = fixture;

        componentInstance.disabled = true;
        fixture.detectChanges();

        const buttons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[kbq-button]'));

        buttons.forEach((btn) => {
            expect(btn.hasAttribute('disabled')).toBeTruthy();
        });
    });

    it('should propagate color to dynamically added buttons via effect', () => {
        const fixture = createComponent(DynamicChildrenTestComponent);
        const { componentInstance } = fixture;

        componentInstance.color = KbqComponentColors.ThemeFade;
        fixture.detectChanges();

        componentInstance.showExtra = true;
        fixture.detectChanges();

        const buttons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[kbq-button]'));

        expect(buttons.length).toBe(2);

        buttons.forEach((btn) => {
            expect(btn.classList.contains('kbq-theme-fade')).toBe(true);
        });
    });

    it('should propagate style to dynamically added buttons via effect', () => {
        const fixture = createComponent(DynamicChildrenTestComponent);
        const { componentInstance } = fixture;

        componentInstance.style = KbqButtonStyles.Outline;
        fixture.detectChanges();

        componentInstance.showExtra = true;
        fixture.detectChanges();

        const buttons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[kbq-button]'));

        expect(buttons.length).toBe(2);

        buttons.forEach((btn) => {
            expect(btn.classList.toString()).toContain(KbqButtonStyles.Outline);
        });
    });

    it("should preserve an individual button's style when the group style changes", () => {
        const fixture = createComponent(OverriddenChildTestComponent);
        const { componentInstance } = fixture;

        componentInstance.groupStyle = KbqButtonStyles.Outline;
        fixture.detectChanges();

        const [overridden, inherited] = componentInstance.buttons();

        expect(overridden.kbqStyle).toBe(`kbq-button_${KbqButtonStyles.Transparent}`);
        expect(inherited.kbqStyle).toBe(`kbq-button_${KbqButtonStyles.Outline}`);
    });

    it('should style a button again once the style bound on the button turns undefined', () => {
        const fixture = createComponent(OverriddenChildTestComponent);
        const { componentInstance } = fixture;

        componentInstance.ownStyle = undefined;
        fixture.detectChanges();

        const [released] = componentInstance.buttons();

        expect(released.kbqStyle).toBe(`kbq-button_${KbqButtonStyles.Filled}`);

        componentInstance.groupStyle = KbqButtonStyles.Outline;
        fixture.detectChanges();

        expect(released.kbqStyle).toBe(`kbq-button_${KbqButtonStyles.Outline}`);
    });

    it("should preserve an individual button's color when the group color changes", () => {
        const fixture = createComponent(OverriddenChildTestComponent);
        const { componentInstance } = fixture;

        componentInstance.groupColor = KbqComponentColors.ThemeFade;
        fixture.detectChanges();

        const [overridden, inherited] = componentInstance.buttons();

        expect(overridden.color()).toBe(KbqComponentColors.Theme);
        expect(inherited.color()).toBe(KbqComponentColors.ThemeFade);
    });

    it('should preserve overrides when a button is added to the group', () => {
        const fixture = createComponent(OverriddenChildTestComponent);
        const { componentInstance } = fixture;

        componentInstance.groupStyle = KbqButtonStyles.Outline;
        fixture.detectChanges();

        componentInstance.showExtra = true;
        fixture.detectChanges();

        const [overridden] = componentInstance.buttons();

        expect(componentInstance.buttons().length).toBe(3);
        expect(overridden.kbqStyle).toBe(`kbq-button_${KbqButtonStyles.Transparent}`);
    });

    it('should disable every child while the group is disabled', () => {
        const fixture = createComponent(OverriddenChildTestComponent);
        const { componentInstance } = fixture;

        componentInstance.groupDisabled = true;
        fixture.detectChanges();

        componentInstance.buttons().forEach((button) => expect(button.disabled).toBe(true));
    });

    it('should keep an individually disabled button disabled when the group is re-enabled', () => {
        const fixture = createComponent(OverriddenChildTestComponent);
        const { componentInstance } = fixture;

        componentInstance.groupDisabled = true;
        fixture.detectChanges();

        componentInstance.groupDisabled = false;
        fixture.detectChanges();

        const [overridden, inherited] = componentInstance.buttons();

        expect(overridden.disabled).toBe(true);
        expect(inherited.disabled).toBe(false);
    });

    it('should not disable children while the disabled input is unbound', () => {
        const fixture = createComponent(DynamicChildrenTestComponent);

        fixture.detectChanges();

        const buttons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[kbq-button]'));

        buttons.forEach((btn) => expect(btn.hasAttribute('disabled')).toBe(false));
    });
});

describe('KbqButtonGroup', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [ButtonGroupTestApp]
        }).compileComponents();
    });

    it.each<KbqOrientation>(['horizontal', 'vertical'])(
        'should mark the %s orientation with a class',
        (orientation) => {
            const fixture = TestBed.createComponent(ButtonGroupTestApp);

            fixture.componentInstance.orientation = orientation;
            fixture.detectChanges();

            const group: HTMLElement = fixture.nativeElement.querySelector('kbq-button-group');

            expect(group.classList).toContain(`kbq-button-group_${orientation}`);
        }
    );

    it.each<KbqOrientation>(['horizontal', 'vertical'])(
        'should have no accessibility violations in the %s orientation',
        async (orientation) => {
            const fixture = TestBed.createComponent(ButtonGroupTestApp);

            fixture.componentInstance.orientation = orientation;
            fixture.detectChanges();

            await expect(fixture.nativeElement).toHaveNoViolations();
        }
    );
});

@Component({
    selector: 'test-app',
    imports: [KbqButtonModule, KbqDropdownModule],
    template: `
        <button
            kbq-button
            type="button"
            [color]="buttonColor"
            [disabled]="isDisabled"
            [tabIndex]="tabIndex"
            (click)="increment()"
        ></button>
        <a href="#" kbq-button [color]="buttonColor" [disabled]="isDisabled" (click)="increment()"></a>
    `
})
class TestApp {
    clickCount: number = 0;
    isDisabled: boolean = false;
    buttonColor: KbqButtonColor | null = null;
    tabIndex: number | string | null | undefined = 0;

    increment() {
        this.clickCount++;
    }
}

@Component({
    imports: [KbqButtonModule],
    template: `
        <button kbq-button [kbqStyle]="style">Button</button>
    `
})
class BoundStyleTestApp {
    style: KbqButtonStyleInput | undefined = KbqButtonStyles.Outline;
}

@Component({
    selector: 'anchor-without-href-test-app',
    imports: [KbqButtonModule],
    template: `
        <a kbq-button>Act</a>
    `
})
class AnchorWithoutHrefTestApp {}

@Component({
    selector: 'dynamic-href-test-app',
    imports: [KbqButtonModule],
    template: `
        <a kbq-button [attr.href]="href">Act</a>
    `
})
class DynamicHrefTestApp {
    href: string | null = null;
}

@Component({
    selector: 'router-link-test-app',
    imports: [KbqButtonModule, RouterLink],
    template: `
        <a kbq-button [routerLink]="['/somewhere']">Navigate</a>
    `
})
class RouterLinkTestApp {}

@Component({
    selector: 'button-comment-case',
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button" aria-label="Expand">
            <!-- comment-before -->
            <i kbq-icon="kbq-chevron-down-s_16"></i>
            <!-- comment-after -->
        </button>
    `
})
class KbqButtonCommentCaseTestApp {}

@Component({
    selector: 'button-html-icon-right-case',
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            <span>Some text</span>
            <i kbq-icon="kbq-chevron-down-s_16"></i>
        </button>
    `
})
class KbqButtonHtmlIconRightCaseTestApp {}

@Component({
    selector: 'button-html-icon-left-case',
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            <i kbq-icon="kbq-chevron-down-s_16"></i>
            <span>Some text</span>
        </button>
    `
})
class KbqButtonHtmlIconLeftCaseTestApp {}

@Component({
    selector: 'button-text-icon-case',
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            Some text
            <i kbq-icon="kbq-chevron-down-s_16"></i>
            Some text
        </button>
    `
})
class KbqButtonTextIconCaseTestApp {}

@Component({
    selector: 'button-text-icon-left-if-case',
    imports: [KbqButton, KbqIconModule],
    template: `
        <button kbq-button type="button">
            @if (visible) {
                <i kbq-icon="kbq-chevron-down-s_16"></i>
            }
            Some text
        </button>
    `
})
class KbqButtonTextIconLeftNgIfCaseTestApp {
    visible = true;
}

@Component({
    selector: 'button-text-icon-right-if-case',
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            Some text
            @if (visible) {
                <i kbq-icon="kbq-chevron-down-s_16"></i>
            }
        </button>
    `
})
class KbqButtonTextIconRightNgIfCaseTestApp {
    visible = true;
}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            Some text
            @if (visible) {
                <i kbq-icon="kbq-chevron-down-s_16"></i>
            }
            Some text
        </button>
    `
})
class KbqButtonTextIconLeftRightNgIfCaseTestApp {
    visible = true;
}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            <span>Some text</span>
            <span>Some text</span>
            <span>Some text</span>
            @if (visible) {
                <i kbq-icon="kbq-chevron-down-s_16"></i>
            }
            <span>Some text</span>
            <span>Some text</span>
            <span>Some text</span>
        </button>
    `
})
class KbqButtonHtmlNodesNCountIconLeftRightNgIfCaseTestApp {
    visible = true;
}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button" aria-label="Expand">
            <i id="icon1" kbq-icon="kbq-chevron-down-s_16"></i>
            <i id="icon2" kbq-icon="kbq-chevron-down-s_16"></i>
        </button>
    `
})
class KbqButtonTwoIconsCaseTestApp {}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            <i id="icon1" kbq-icon="kbq-chevron-down-s_16"></i>
            <i id="icon2" kbq-icon="kbq-chevron-down-s_16"></i>
            <i id="icon3" kbq-icon="kbq-chevron-down-s_16"></i>
        </button>
    `
})
class KbqButtonThreeIconsCaseTestApp {}

@Component({
    imports: [KbqButton, KbqIconModule],
    template: `
        <button kbq-button type="button">
            @if (visible) {
                <i kbq-icon="kbq-chevron-down-s_16"></i>
            }
        </button>
    `
})
class KbqButtonIconNgIfCaseTestApp {
    readonly legacyStyler = viewChild.required(KbqButtonCssStyler);

    visible = true;
}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button" aria-label="Expand">
            <i kbq-icon="kbq-chevron-down-s_16"></i>
        </button>
    `,
    // Verifies that icon-only detection ignores whitespace text nodes.
    preserveWhitespaces: true
})
class KbqButtonPreserveWhitespacesTestApp {}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button" aria-label="Expand">
            <i kbq-icon="kbq-chevron-down-s_16"></i>
        </button>
    `
})
class KbqButtonLabelledIconTestApp {}

@Component({
    selector: 'kbq-button-wrapped-icon-only-test-app',
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            <span class="wrapper"><i kbq-icon="kbq-chevron-down-s_16"></i></span>
        </button>
    `
})
class KbqButtonWrappedIconOnlyTestApp {}

@Component({
    selector: 'kbq-button-wrapped-icon-and-text-test-app',
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            <span class="wrapper">
                <i kbq-icon="kbq-chevron-down-s_16"></i>
                Some text
            </span>
        </button>
    `
})
class KbqButtonWrappedIconAndTextTestApp {}

@Component({
    imports: [KbqButtonModule, KbqDropdownModule],
    template: `
        <button #triggerEl kbq-button [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</button>
        <kbq-dropdown
            #dropdown="kbqDropdown"
            class="custom-one custom-two"
            [backdropClass]="backdropClass"
            [hasBackdrop]="true"
        >
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class ButtonDropdownTrigger {
    readonly trigger = viewChild.required('triggerEl', { read: ElementRef });

    backdropClass: string;
}

@Component({
    imports: [KbqButtonModule, KbqDropdownModule],
    template: `
        <a #triggerEl href="#" kbq-button disabled [kbqDropdownTriggerFor]="dropdown">Toggle dropdown</a>
        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item>Item</button>
        </kbq-dropdown>
    `
})
class DisabledButtonDropdownTrigger {
    readonly trigger = viewChild.required('triggerEl', { read: ElementRef });
    readonly dropdownTrigger = viewChild.required(KbqDropdownTrigger);
}

@Component({
    imports: [KbqButtonModule],
    template: `
        <div kbqButtonGroupRoot [kbqStyle]="style" [color]="color" [disabled]="disabled">
            <button kbq-button>First</button>
            <button kbq-button>Second</button>
            <button kbq-button>Third</button>
        </div>
    `
})
class BasicButtonGroupRootTestComponent {
    readonly groupRoot = viewChild.required(KbqButtonGroupRoot);

    style: KbqButtonStyleInput | undefined = KbqButtonStyles.Filled;
    color: KbqButtonColor = KbqComponentColors.ContrastFade;
    disabled = false;
}

@Component({
    imports: [KbqButtonModule],
    template: `
        <div kbqButtonGroupRoot [kbqStyle]="style" [color]="color">
            @if (showExtra) {
                <button kbq-button>Dynamic</button>
            }
            <button kbq-button>Static</button>
        </div>
    `
})
class DynamicChildrenTestComponent {
    readonly groupRoot = viewChild.required(KbqButtonGroupRoot);

    style: KbqButtonStyleInput = KbqButtonStyles.Filled;
    color: KbqButtonColor = KbqComponentColors.Theme;
    showExtra = false;
}

@Component({
    imports: [KbqButtonModule],
    template: `
        <div kbqButtonGroupRoot [color]="color">
            <button kbq-button>Filled</button>
            <button kbq-button [kbqStyle]="transparent">Transparent</button>
        </div>
    `
})
class UnboundColorGroupTestComponent {
    readonly transparent = KbqButtonStyles.Transparent;
    color: KbqButtonColor | null = null;
}

@Component({
    imports: [KbqButtonModule],
    template: `
        <div kbqButtonGroupRoot [color]="color" [kbqStyle]="style">
            <button kbq-button>First</button>
            <button kbq-button>Second</button>
        </div>
    `
})
class ColoredNonDefaultStyleGroupTestComponent {
    readonly color = KbqComponentColors.ThemeFade;
    readonly style = KbqButtonStyles.Outline;
}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            Some text
            <i id="left-icon" kbqButtonPrefix kbq-icon="kbq-chevron-down-s_16"></i>
        </button>
    `
})
class KbqButtonPrefixSlotReorderTestApp {}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            <i id="right-icon" kbqButtonSuffix kbq-icon="kbq-chevron-down-s_16"></i>
            Some text
        </button>
    `
})
class KbqButtonSuffixSlotReorderTestApp {}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button">
            <i id="right-icon" kbqButtonSuffix kbq-icon="kbq-chevron-down-s_16"></i>
            Some text
            <i id="left-icon" kbqButtonPrefix kbq-icon="kbq-chevron-down-s_16"></i>
        </button>
    `
})
class KbqButtonPrefixSuffixSlotTestApp {}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button kbq-button type="button" aria-label="Play">
            <i id="icon2" kbqButtonSuffix kbq-icon="kbq-chevron-down-s_16"></i>
            <i id="icon1" kbqButtonPrefix kbq-icon="kbq-play_16"></i>
        </button>
    `
})
class KbqButtonTwoIconsSlotTestApp {}

@Component({
    imports: [KbqButtonModule],
    template: `
        <button kbq-button type="button">
            <span id="prefix" kbqButtonPrefix>1</span>
            Some text
            <span id="suffix" kbqButtonSuffix>K</span>
        </button>
    `
})
class KbqButtonNonIconSlotsTestApp {}

@Component({
    imports: [KbqButtonModule],
    template: `
        <div kbqButtonGroupRoot [kbqStyle]="groupStyle" [color]="groupColor" [disabled]="groupDisabled">
            <button kbq-button [kbqStyle]="ownStyle" [color]="ownColor" [disabled]="true">Overridden</button>
            <button kbq-button>Inherited</button>
            @if (showExtra) {
                <button kbq-button>Dynamic</button>
            }
        </div>
    `
})
class OverriddenChildTestComponent {
    readonly buttons = viewChildren(KbqButton);

    groupStyle: KbqButtonStyleInput = KbqButtonStyles.Filled;
    groupColor: KbqButtonColor = KbqComponentColors.ContrastFade;
    groupDisabled = false;
    ownStyle: KbqButtonStyleInput | undefined = KbqButtonStyles.Transparent;
    readonly ownColor = KbqComponentColors.Theme;
    showExtra = false;
}

@Component({
    imports: [KbqButtonModule],
    template: `
        <kbq-button-group [orientation]="orientation">
            <button kbq-button>First</button>
            <button kbq-button>Second</button>
        </kbq-button-group>
    `
})
class ButtonGroupTestApp {
    orientation: KbqOrientation = 'horizontal';
}

@Component({
    imports: [KbqButtonModule, KbqIconModule],
    template: `
        <button id="icon-and-text" kbq-button type="button">
            <i kbqButtonPrefix kbq-icon="kbq-user_16"></i>
            <span><span class="label">Responsible</span></span>
        </button>

        <button id="two-icons" kbq-button type="button">
            <i class="leading" kbqButtonPrefix kbq-icon="kbq-shield_16"></i>
            <span class="label">Protection</span>
            <i class="trailing" kbqButtonSuffix kbq-icon="kbq-chevron-down-s_16"></i>
        </button>

        <button id="text-only" kbq-button type="button">
            <span><span class="label">Save</span></span>
        </button>

        <button id="svg-only" kbq-button type="button" aria-label="Save">
            <svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" /></svg>
        </button>

        <button id="icon-only" kbq-button type="button" aria-label="More">
            <i kbq-icon="kbq-ellipsis-vertical_16"></i>
        </button>
    `
})
class ButtonCollapseTestApp {}

describe('KbqButton overflow collapse provider', () => {
    const createCollapseFixture = () => {
        TestBed.configureTestingModule({
            imports: [ButtonCollapseTestApp]
        });

        const fixture = TestBed.createComponent(ButtonCollapseTestApp);

        fixture.detectChanges();

        return fixture;
    };

    it('should synchronously switch an icon+text button to icon-only classes on collapse and restore on expand', () => {
        const fixture = createCollapseFixture();
        const buttonDe = fixture.debugElement.query(By.css('#icon-and-text'));
        const buttonEl = buttonDe.nativeElement as HTMLButtonElement;
        const labelEl = buttonEl.querySelector('.label') as HTMLElement;
        const adapter = buttonDe.injector.get(KBQ_OVERFLOW_ITEM_COLLAPSE);
        const styler = buttonDe.injector.get(KbqButtonCssStyler);

        expect(adapter.canCollapse({ hiddenElements: [labelEl] })).toBe(true);
        expect(buttonEl.classList.contains('kbq-button')).toBe(true);
        expect(buttonEl.classList.contains('kbq-button-icon')).toBe(false);

        labelEl.classList.add('cdk-visually-hidden');
        adapter.collapse();

        // Applied synchronously before the next change detection pass.
        expect(buttonEl.classList.contains('kbq-button')).toBe(false);
        expect(buttonEl.classList.contains('kbq-button-icon')).toBe(true);
        expect(buttonEl.classList.contains(buttonLeftIconClassName)).toBe(false);
        expect(styler.isIconButton).toBe(true);
        expect(adapter.canCollapse({ hiddenElements: [labelEl] })).toBe(false);

        fixture.detectChanges();
        expect(buttonEl.classList.contains('kbq-button-icon')).toBe(true);

        labelEl.classList.remove('cdk-visually-hidden');
        adapter.expand();

        expect(buttonEl.classList.contains('kbq-button')).toBe(true);
        expect(buttonEl.classList.contains('kbq-button-icon')).toBe(false);
        expect(buttonEl.classList.contains(buttonLeftIconClassName)).toBe(true);
        expect(styler.isIconButton).toBe(false);
    });

    it('should keep the only SVG visible', () => {
        const fixture = createCollapseFixture();
        const button = fixture.debugElement.query(By.css('#svg-only'));
        const svg = (button.nativeElement as HTMLButtonElement).querySelector('svg')!;
        const adapter = button.injector.get(KBQ_OVERFLOW_ITEM_COLLAPSE);

        expect(adapter.canCollapse({ hiddenElements: [svg] })).toBe(false);
    });

    it('should not allow collapsing without hiddenElements, without an icon, or when already icon-only', () => {
        const fixture = createCollapseFixture();

        const iconAndTextDe = fixture.debugElement.query(By.css('#icon-and-text'));
        const iconAndTextAdapter = iconAndTextDe.injector.get(KBQ_OVERFLOW_ITEM_COLLAPSE);
        const iconEl = iconAndTextDe.nativeElement.querySelector('.kbq-icon') as HTMLElement;
        const labelEl = iconAndTextDe.nativeElement.querySelector('.label') as HTMLElement;

        expect(iconAndTextAdapter.canCollapse()).toBe(false);
        expect(iconAndTextAdapter.canCollapse({ hiddenElements: [] })).toBe(false);
        // Hiding the only icon leaves no visible icon.
        expect(iconAndTextAdapter.canCollapse({ hiddenElements: [iconEl, labelEl] })).toBe(false);

        const textOnlyDe = fixture.debugElement.query(By.css('#text-only'));
        const textOnlyLabel = textOnlyDe.nativeElement.querySelector('.label') as HTMLElement;

        expect(
            textOnlyDe.injector.get(KBQ_OVERFLOW_ITEM_COLLAPSE).canCollapse({ hiddenElements: [textOnlyLabel] })
        ).toBe(false);

        const iconOnlyDe = fixture.debugElement.query(By.css('#icon-only'));

        expect(
            iconOnlyDe.injector
                .get(KBQ_OVERFLOW_ITEM_COLLAPSE)
                .canCollapse({ hiddenElements: [iconOnlyDe.nativeElement.querySelector('.kbq-icon') as HTMLElement] })
        ).toBe(false);
    });

    it('should support hiding either prefix or suffix icon in a two-icon button', () => {
        const fixture = createCollapseFixture();
        const buttonDe = fixture.debugElement.query(By.css('#two-icons'));
        const buttonEl = buttonDe.nativeElement as HTMLButtonElement;
        const leadingEl = buttonEl.querySelector('.leading') as HTMLElement;
        const labelEl = buttonEl.querySelector('.label') as HTMLElement;
        const trailingEl = buttonEl.querySelector('.trailing') as HTMLElement;
        const adapter = buttonDe.injector.get(KBQ_OVERFLOW_ITEM_COLLAPSE);

        // Hide label + suffix, keep prefix.
        expect(adapter.canCollapse({ hiddenElements: [labelEl, trailingEl] })).toBe(true);
        labelEl.classList.add('cdk-visually-hidden');
        trailingEl.classList.add('cdk-visually-hidden');
        adapter.collapse();

        expect(buttonEl.classList.contains('kbq-button-icon')).toBe(true);
        expect(buttonEl.classList.contains(buttonLeftIconClassName)).toBe(false);
        expect(buttonEl.classList.contains(buttonRightIconClassName)).toBe(false);

        labelEl.classList.remove('cdk-visually-hidden');
        trailingEl.classList.remove('cdk-visually-hidden');
        adapter.expand();

        // Hide prefix + label, keep suffix.
        expect(adapter.canCollapse({ hiddenElements: [leadingEl, labelEl] })).toBe(true);
        leadingEl.classList.add('cdk-visually-hidden');
        labelEl.classList.add('cdk-visually-hidden');
        adapter.collapse();

        expect(buttonEl.classList.contains('kbq-button-icon')).toBe(true);
        expect(buttonEl.classList.contains(buttonLeftIconClassName)).toBe(false);
        expect(buttonEl.classList.contains(buttonRightIconClassName)).toBe(false);

        leadingEl.classList.remove('cdk-visually-hidden');
        labelEl.classList.remove('cdk-visually-hidden');
        adapter.expand();

        // Hide only label, keep both icons spaced as an icon pair.
        expect(adapter.canCollapse({ hiddenElements: [labelEl] })).toBe(true);
        labelEl.classList.add('cdk-visually-hidden');
        adapter.collapse();

        expect(buttonEl.classList.contains('kbq-button-icon')).toBe(true);
        expect(buttonEl.classList.contains(buttonLeftIconClassName)).toBe(true);
        expect(buttonEl.classList.contains(buttonRightIconClassName)).toBe(true);
    });

    it('should allow step-by-step collapse down to text-only and stop before emptying the button', () => {
        const fixture = createCollapseFixture();
        const buttonDe = fixture.debugElement.query(By.css('#two-icons'));
        const buttonEl = buttonDe.nativeElement as HTMLButtonElement;
        const leadingEl = buttonEl.querySelector('.leading') as HTMLElement;
        const labelEl = buttonEl.querySelector('.label') as HTMLElement;
        const trailingEl = buttonEl.querySelector('.trailing') as HTMLElement;
        const adapter = buttonDe.injector.get(KBQ_OVERFLOW_ITEM_COLLAPSE);

        // Step 1: hide suffix, keep prefix + label.
        expect(adapter.canCollapse({ hiddenElements: [trailingEl] })).toBe(true);
        trailingEl.classList.add('cdk-visually-hidden');
        adapter.collapse();

        expect(buttonEl.classList.contains('kbq-button')).toBe(true);
        expect(buttonEl.classList.contains(buttonLeftIconClassName)).toBe(true);
        expect(buttonEl.classList.contains(buttonRightIconClassName)).toBe(false);

        // Step 2: hide prefix too, keep label only (plain text button).
        expect(adapter.canCollapse({ hiddenElements: [trailingEl, leadingEl] })).toBe(true);
        leadingEl.classList.add('cdk-visually-hidden');
        adapter.collapse();

        expect(buttonEl.classList.contains('kbq-button')).toBe(true);
        expect(buttonEl.classList.contains(buttonLeftIconClassName)).toBe(false);
        expect(buttonEl.classList.contains(buttonRightIconClassName)).toBe(false);

        // Step 3: hiding the final remaining label would leave an empty button and must be rejected.
        expect(adapter.canCollapse({ hiddenElements: [trailingEl, leadingEl, labelEl] })).toBe(false);
    });

    it('should preserve accessible name and pass axe checks when collapsed with visually-hidden label', async () => {
        const fixture = createCollapseFixture();
        const buttonDe = fixture.debugElement.query(By.css('#icon-and-text'));
        const buttonEl = buttonDe.nativeElement as HTMLButtonElement;
        const labelEl = buttonEl.querySelector('.label') as HTMLElement;
        const adapter = buttonDe.injector.get(KBQ_OVERFLOW_ITEM_COLLAPSE);

        labelEl.classList.add('cdk-visually-hidden');
        adapter.collapse();
        fixture.detectChanges();

        await expect(buttonEl).toHaveNoViolations();
    });
});
