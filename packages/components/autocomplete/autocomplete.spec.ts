import { Directionality } from '@angular/cdk/bidi';
import { DOWN_ARROW, ENTER, ESCAPE, RIGHT_ARROW, SPACE, TAB, UP_ARROW } from '@angular/cdk/keycodes';
import { OverlayContainer } from '@angular/cdk/overlay';
import { ScrollDispatcher } from '@angular/cdk/scrolling';
import { AsyncPipe } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    type OnDestroy,
    type OnInit,
    output,
    type Provider,
    signal,
    type Type,
    viewChild,
    viewChildren,
    ViewEncapsulation
} from '@angular/core';
import { type ComponentFixture, inject as testingInject, TestBed } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule, UntypedFormControl } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { EMPTY, map, type Observable, startWith, Subject, type Subscription, take } from 'rxjs';
import type { Mock } from 'vitest';
import {
    createKeyboardEvent,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    KBQ_PANEL_DEFAULT_MIN_WIDTH,
    KbqLocaleServiceModule,
    KbqOption,
    KbqOptionSelectionChange,
    KbqOverlayLayer,
    type KbqPanelMaxWidth,
    type KbqPanelWidth,
    type KbqTextQuery,
    typeInElement
} from '@koobiq/components/core';
import { KbqFormField, KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqInput, KbqInputModule } from '@koobiq/components/input';
import { KbqModalService } from '@koobiq/components/modal';
import { KbqTagList, KbqTagsModule } from '@koobiq/components/tags';
import { KbqTextareaModule } from '@koobiq/components/textarea';
import {
    getKbqAutocompleteMissingPanelError,
    KBQ_AUTOCOMPLETE_DEFAULT_OPTIONS,
    KbqAutocomplete,
    KbqAutocompleteModule,
    KbqAutocompleteOrigin,
    type KbqAutocompleteSelectedEvent,
    KbqAutocompleteTrigger
} from './index';

// The modal's own animation timeout, which is internal to its entry point.
const MODAL_ANIMATE_DURATION = 300;

describe('KbqAutocomplete', () => {
    let overlayContainer: OverlayContainer;
    let overlayContainerElement: HTMLElement;

    // Creates a test component fixture.
    function createComponent<T>(component: Type<T>, providers: Provider[] = []) {
        TestBed.configureTestingModule({
            imports: [
                KbqAutocompleteModule,
                KbqInputModule,
                FormsModule,
                ReactiveFormsModule,
                KbqLocaleServiceModule,
                component
            ],
            providers: [
                { provide: KBQ_AUTOCOMPLETE_DEFAULT_OPTIONS, useFactory: () => ({ autoActiveFirstOption: false }) },
                ...providers
            ]
        }).compileComponents();

        testingInject([OverlayContainer], (oc: OverlayContainer) => {
            overlayContainer = oc;
            overlayContainerElement = oc.getContainerElement();
        })();

        return TestBed.createComponent<T>(component);
    }

    afterEach(() => vi.useRealTimers());

    afterEach(
        testingInject([OverlayContainer], (currentOverlayContainer: OverlayContainer) => {
            // Since we're resetting the testing module in some of the tests,
            // we can potentially have multiple overlay containers.
            currentOverlayContainer.ngOnDestroy();
            overlayContainer.ngOnDestroy();
        })
    );

    it('should remove the host box via display: none', () => {
        const fixture = createComponent(SimpleAutocomplete);

        fixture.detectChanges();

        const autocomplete = fixture.debugElement.query(By.css('kbq-autocomplete')).nativeElement;

        expect(getComputedStyle(autocomplete).display).toBe('none');
    });

    describe('panel toggling', () => {
        let fixture: ComponentFixture<SimpleAutocomplete>;
        let input: HTMLInputElement;

        beforeEach(() => {
            fixture = createComponent(SimpleAutocomplete);
            fixture.detectChanges();
            input = fixture.debugElement.query(By.css('input')).nativeElement;
        });

        it('should open the panel when the input is focused', () => {
            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBeTruthy();

            expect(overlayContainerElement.textContent).toContain('Alabama');

            expect(overlayContainerElement.textContent).toContain('California');
        });

        it('should not open the panel on focus if the input is readonly', async () => {
            vi.useFakeTimers();

            const trigger = fixture.componentInstance.trigger();

            input.readOnly = true;
            fixture.detectChanges();

            expect(trigger.panelOpen).toBeFalsy();

            dispatchFakeEvent(input, 'focusin');
            await vi.runOnlyPendingTimersAsync();

            fixture.detectChanges();

            expect(trigger.panelOpen).toBeFalsy();
        });

        it('should not open using the arrow keys when the input is readonly', async () => {
            vi.useFakeTimers();

            const trigger = fixture.componentInstance.trigger();

            input.readOnly = true;
            fixture.detectChanges();

            expect(trigger.panelOpen).toBeFalsy();

            dispatchKeyboardEvent(input, 'keydown', DOWN_ARROW);
            await vi.runOnlyPendingTimersAsync();

            fixture.detectChanges();
            expect(trigger.panelOpen).toBeFalsy();
        });

        it('should open the panel programmatically', () => {
            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBeTruthy();

            expect(overlayContainerElement.textContent).toContain('Alabama');

            expect(overlayContainerElement.textContent).toContain('California');
        });

        it('should show the panel when the first open is after the initial zone stabilization', async () => {
            // Note that we're running outside the Angular zone, in order to be able
            // to test properly without the subscription from `_subscribeToClosingActions`
            // giving us a false positive.
            await fixture.ngZone!.runOutsideAngular(async () => {
                fixture.componentInstance.trigger().open();

                await Promise.resolve();
                expect(fixture.componentInstance.panel().showPanel()).toBeTruthy();
            });
        });

        it('should close the panel when the user clicks away', async () => {
            vi.useFakeTimers();

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();
            fixture.detectChanges();
            dispatchFakeEvent(document, 'click');

            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();
            expect(overlayContainerElement.textContent).toEqual('');
        });

        it('should close the panel when the user taps away on a touch device', async () => {
            vi.useFakeTimers();

            dispatchFakeEvent(input, 'focus');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            dispatchFakeEvent(document, 'touchend');

            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();
            expect(overlayContainerElement.textContent).toEqual('');
        });

        it('should close the panel when an option is clicked', async () => {
            vi.useFakeTimers();

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

            option.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();
            expect(overlayContainerElement.textContent).toEqual('');
        });

        it('should close the panel when a newly created option is clicked', async () => {
            vi.useFakeTimers();

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();
            fixture.detectChanges();

            // Filter down the option list to a subset of original options ('Alabama', 'California')
            typeInElement('al', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            let options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].click();

            // Changing value from 'Alabama' to 'al' to re-populate the option list,
            // ensuring that 'California' is created new.
            dispatchFakeEvent(input, 'focusin');
            typeInElement('al', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            // Picking an option closes the panel.
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            options = overlayContainerElement.querySelectorAll('kbq-option');
            options[1].click();
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();
            expect(overlayContainerElement.textContent).toEqual('');
        });

        it('should close the panel programmatically', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            fixture.componentInstance.trigger().closePanel();
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();
            expect(overlayContainerElement.textContent).toEqual('');
        });

        it('should not throw when attempting to close the panel of a destroyed autocomplete', () => {
            const trigger = fixture.componentInstance.trigger();

            trigger.open();
            fixture.detectChanges();
            fixture.destroy();

            expect(() => trigger.closePanel()).not.toThrow();
        });

        it('should hide the panel when the options list is empty', async () => {
            vi.useFakeTimers();

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector('.kbq-autocomplete-panel') as HTMLElement;

            expect(panel.classList).toContain('kbq-autocomplete_visible');

            // Filter down the option list such that no options match the value
            typeInElement('af', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(panel.classList).toContain('kbq-autocomplete_hidden');
        });

        it('should not open the panel when the `input` event is invoked on a non-focused input', () => {
            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();

            input.value = 'Alabama';
            dispatchFakeEvent(input, 'input');
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();
        });

        it('should toggle the visibility when typing and closing the panel', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.trigger().open();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-autocomplete-panel')!.classList).toContain(
                'kbq-autocomplete_visible'
            );

            typeInElement('x', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-autocomplete-panel')!.classList).toContain(
                'kbq-autocomplete_hidden'
            );

            fixture.componentInstance.trigger().closePanel();
            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            typeInElement('al', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-autocomplete-panel')!.classList).toContain(
                'kbq-autocomplete_visible'
            );
        });

        it('should provide the open state of the panel', async () => {
            vi.useFakeTimers();

            expect(fixture.componentInstance.panel().isOpen()).toBeFalsy();

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.panel().isOpen()).toBeTruthy();
        });

        it('should emit an event when the panel is opened', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(fixture.componentInstance.openedSpy).toHaveBeenCalled();
        });

        it('should not emit the `opened` event when no options are being shown', () => {
            fixture.componentInstance.filteredStates = fixture.componentInstance.states = [];
            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(fixture.componentInstance.openedSpy).not.toHaveBeenCalled();
        });

        it('should emit the `opened` event if the options come in after the panel is shown', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.filteredStates = fixture.componentInstance.states = [];
            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(fixture.componentInstance.openedSpy).not.toHaveBeenCalled();

            fixture.componentInstance.filteredStates = fixture.componentInstance.states = [
                { name: 'California', code: 'CA' }
            ];
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(fixture.componentInstance.openedSpy).toHaveBeenCalled();
        });

        it('should not emit the opened event multiple times while typing', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            expect(fixture.componentInstance.openedSpy).toHaveBeenCalledTimes(1);

            typeInElement('Alabam', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(fixture.componentInstance.openedSpy).toHaveBeenCalledTimes(1);
        });

        it('should emit an event when the panel is closed', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            fixture.componentInstance.trigger().closePanel();
            fixture.detectChanges();

            expect(fixture.componentInstance.closedSpy).toHaveBeenCalled();
        });

        it('should not emit the `closed` event when no options were shown', () => {
            fixture.componentInstance.filteredStates = fixture.componentInstance.states = [];
            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            fixture.componentInstance.trigger().closePanel();
            fixture.detectChanges();

            expect(fixture.componentInstance.closedSpy).not.toHaveBeenCalled();
        });

        it('should not be able to open the panel if the autocomplete is disabled', () => {
            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();

            fixture.componentInstance.autocompleteDisabled = true;
            fixture.detectChanges();

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();
        });

        it('should continue to update the model if the autocomplete is disabled', () => {
            fixture.componentInstance.autocompleteDisabled = true;
            fixture.detectChanges();

            typeInElement('hello', input);
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.value).toBe('hello');
        });
    });

    it('should have the correct text direction in RTL', () => {
        const rtlFixture = createComponent(SimpleAutocomplete, [
            { provide: Directionality, useFactory: () => ({ value: 'rtl', change: EMPTY }) }
        ]);

        rtlFixture.detectChanges();
        rtlFixture.componentInstance.trigger().open();
        rtlFixture.detectChanges();

        const boundingBox = overlayContainerElement.querySelector('.cdk-overlay-connected-position-bounding-box')!;

        expect(boundingBox.getAttribute('dir')).toEqual('rtl');
    });

    it('should update the panel direction if it changes for the trigger', () => {
        const dirProvider = { value: 'rtl', change: EMPTY };
        const rtlFixture = createComponent(SimpleAutocomplete, [
            { provide: Directionality, useFactory: () => dirProvider }
        ]);

        rtlFixture.detectChanges();
        rtlFixture.componentInstance.trigger().open();
        rtlFixture.detectChanges();

        let boundingBox = overlayContainerElement.querySelector('.cdk-overlay-connected-position-bounding-box')!;

        expect(boundingBox.getAttribute('dir')).toEqual('rtl');

        rtlFixture.componentInstance.trigger().closePanel();
        rtlFixture.detectChanges();

        dirProvider.value = 'ltr';
        rtlFixture.componentInstance.trigger().open();
        rtlFixture.detectChanges();

        boundingBox = overlayContainerElement.querySelector('.cdk-overlay-connected-position-bounding-box')!;
        expect(boundingBox.getAttribute('dir')).toEqual('ltr');
    });

    it('should be able to set a custom value for the `autocomplete` attribute', () => {
        const fixture = createComponent(AutocompleteWithNativeAutocompleteAttribute);
        const input = fixture.nativeElement.querySelector('input');

        fixture.detectChanges();

        expect(input.getAttribute('autocomplete')).toBe('changed');
    });

    it('should not throw when typing in an element with a null and disabled autocomplete', () => {
        const fixture = createComponent(InputWithoutAutocompleteAndDisabled);

        fixture.detectChanges();

        expect(() => {
            dispatchKeyboardEvent(fixture.nativeElement.querySelector('input'), 'keydown', SPACE);
            fixture.detectChanges();
        }).not.toThrow();
    });

    describe('forms integration', () => {
        let fixture: ComponentFixture<SimpleAutocomplete>;
        let input: HTMLInputElement;

        beforeEach(() => {
            fixture = createComponent(SimpleAutocomplete);
            fixture.detectChanges();

            input = fixture.debugElement.query(By.css('input')).nativeElement;
        });

        it('should update control value as user types with input value', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            typeInElement('a', input);
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.value).toEqual('a');

            typeInElement('al', input);
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.value).toEqual('al');
        });

        it('should update control value when autofilling', () => {
            // Simulate the browser autofilling the input by setting a value and
            // dispatching an `input` event while the input is out of focus.
            expect(document.activeElement).not.toBe(input);

            input.value = 'Alabama';
            dispatchFakeEvent(input, 'input');
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.value).toBe('Alabama');
        });

        it('should update control value when option is selected with option value', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[1].click();
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.value).toEqual({ code: 'CA', name: 'California' });
        });

        it('should select an option on shift + click', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[1].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.value).toEqual({ code: 'CA', name: 'California' });
        });

        it('should update the control back to a string if user types after an option is selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[1].click();
            fixture.detectChanges();

            typeInElement('Californi', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(fixture.componentInstance.stateCtrl.value).toEqual('Californi');
        });

        it('should fill the text field with display value when an option is selected', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[1].click();
            fixture.detectChanges();

            expect(input.value).toContain('California');
        });

        it('should fill the text field with value if displayWith is not set', () => {
            fixture.componentInstance.displayWith = null;
            fixture.componentInstance.filteredStates = fixture.componentInstance.filteredStates.map((state, index) =>
                index === 1 ? 'test value' : state
            );
            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[1].click();

            fixture.detectChanges();
            expect(input.value).toContain('test value');
        });

        it('should fill the text field correctly if value is set to obj programmatically', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.stateCtrl.setValue({ code: 'AL', name: 'Alabama' });
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(input.value).toContain('Alabama');
        });

        it('should clear the text field if value is reset programmatically', async () => {
            vi.useFakeTimers();

            typeInElement('Alabama', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            fixture.componentInstance.stateCtrl.reset();
            await vi.advanceTimersByTimeAsync(0);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toEqual('');
        });

        it('should disable input in view when disabled programmatically', () => {
            const formFieldElement = fixture.debugElement.query(By.css('.kbq-form-field')).nativeElement;

            expect(input.disabled).toBeFalsy();
            expect(formFieldElement.classList.contains('kbq-disabled')).toBeFalsy();

            fixture.componentInstance.stateCtrl.disable();
            fixture.detectChanges();

            expect(input.disabled).toBeTruthy();
            expect(formFieldElement.classList.contains('kbq-disabled')).toBeTruthy();
        });

        it('should mark the autocomplete control as dirty as user types', () => {
            expect(fixture.componentInstance.stateCtrl.dirty).toBeFalsy();

            typeInElement('a', input);
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.dirty).toBeTruthy();
        });

        it('should mark the autocomplete control as dirty when an option is selected', () => {
            expect(fixture.componentInstance.stateCtrl.dirty).toBeFalsy();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[1].click();
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.dirty).toBeTruthy();
        });

        it('should not mark the control dirty when the value is set programmatically', () => {
            expect(fixture.componentInstance.stateCtrl.dirty).toBeFalsy();

            fixture.componentInstance.stateCtrl.setValue('AL');
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.dirty).toBeFalsy();
        });

        it('should mark the autocomplete control as touched on blur', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            expect(fixture.componentInstance.stateCtrl.touched).toBe(false);

            dispatchFakeEvent(input, 'blur');
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.touched).toBe(true);
        });

        it('should disable the input when used with a value accessor and without `kbqInput`', () => {
            overlayContainer.ngOnDestroy();
            fixture.destroy();
            TestBed.resetTestingModule();

            const plainFixture = createComponent(PlainAutocompleteInputWithFormControl);

            plainFixture.detectChanges();
            input = plainFixture.nativeElement.querySelector('input');

            expect(input.disabled).toBe(false);

            plainFixture.componentInstance.formControl.disable();
            plainFixture.detectChanges();

            expect(input.disabled).toBe(true);
        });
    });

    describe('keyboard events', () => {
        let fixture: ComponentFixture<SimpleAutocomplete>;
        let input: HTMLInputElement;
        let DOWN_ARROW_EVENT: KeyboardEvent;
        let UP_ARROW_EVENT: KeyboardEvent;
        let ENTER_EVENT: KeyboardEvent;
        let trigger: KbqAutocompleteTrigger;
        let panel: KbqAutocomplete;

        beforeEach(() => {
            fixture = createComponent(SimpleAutocomplete);
            fixture.detectChanges();

            input = fixture.debugElement.query(By.css('input')).nativeElement;
            DOWN_ARROW_EVENT = createKeyboardEvent('keydown', DOWN_ARROW);
            UP_ARROW_EVENT = createKeyboardEvent('keydown', UP_ARROW);
            ENTER_EVENT = createKeyboardEvent('keydown', ENTER);

            trigger = fixture.componentInstance.trigger();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();
            panel = fixture.componentInstance.panel();
        });

        it('should not close the panel when DOWN key is pressed', () => {
            fixture.componentInstance.trigger().handleKeydown(DOWN_ARROW_EVENT);

            expect(fixture.componentInstance.trigger().panelOpen).toBe(true);

            expect(overlayContainerElement.textContent).toContain('Alabama');

            expect(overlayContainerElement.textContent).toContain('California');
        });

        it('should set the active item to the first option when DOWN key is pressed', () => {
            const componentInstance = fixture.componentInstance;
            const optionEls: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            expect(componentInstance.trigger().panelOpen).toBe(true);

            componentInstance.trigger().handleKeydown(DOWN_ARROW_EVENT);
            fixture.detectChanges();

            expect(componentInstance.trigger().activeOption === componentInstance.options().at(0)!).toBe(true);
            expect(optionEls[0].classList).toContain('kbq-active');
            expect(optionEls[1].classList).not.toContain('kbq-active');

            componentInstance.trigger().handleKeydown(DOWN_ARROW_EVENT);
            fixture.detectChanges();

            expect(componentInstance.trigger().activeOption === componentInstance.options().at(1)!).toBe(true);
            expect(optionEls[0].classList).not.toContain('kbq-active');
            expect(optionEls[1].classList).toContain('kbq-active');
        });

        it('should not set the active item to the last option when UP key is pressed', () => {
            const componentInstance = fixture.componentInstance;
            const optionEls: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            expect(componentInstance.trigger().panelOpen).toBe(true);

            componentInstance.trigger().handleKeydown(UP_ARROW_EVENT);
            fixture.detectChanges();

            expect(componentInstance.trigger().activeOption !== componentInstance.options().at(0)!).toBe(true);
            expect(optionEls[0].classList).not.toContain('kbq-active');

            componentInstance.trigger().handleKeydown(DOWN_ARROW_EVENT);
            fixture.detectChanges();

            expect(componentInstance.trigger().activeOption === componentInstance.options().at(0)!).toBe(true);
            expect(optionEls[0].classList).toContain('kbq-active');
        });

        it('should set the active item properly after filtering', () => {
            const componentInstance = fixture.componentInstance;

            typeInElement('o', input);
            fixture.detectChanges();

            componentInstance.trigger().handleKeydown(DOWN_ARROW_EVENT);
            fixture.detectChanges();

            const optionEls: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            expect(componentInstance.trigger().activeOption === componentInstance.options().at(0)!).toBe(true);

            expect(optionEls[0].classList).toContain('kbq-active');
            expect(optionEls[1].classList).not.toContain('kbq-active');
        });

        it('should navigate with the arrow keys and select the active option on ENTER', async () => {
            vi.useFakeTimers();

            trigger.handleKeydown(DOWN_ARROW_EVENT);
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            trigger.handleKeydown(DOWN_ARROW_EVENT);
            trigger.handleKeydown(DOWN_ARROW_EVENT);
            expect(trigger.activeOption).toBe(fixture.componentInstance.options()[2]);

            trigger.handleKeydown(UP_ARROW_EVENT);
            expect(trigger.activeOption).toBe(fixture.componentInstance.options()[1]);
            expect(input.value).toBe('');
            expect(trigger.panelOpen).toBe(true);

            trigger.handleKeydown(ENTER_EVENT);
            fixture.detectChanges();

            expect(input.value).toBe('California');
            expect(fixture.componentInstance.stateCtrl.value).toBe(fixture.componentInstance.states[1]);
            expect(trigger.panelOpen).toBe(false);
        });

        it('should prevent the default enter key action', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.trigger().handleKeydown(DOWN_ARROW_EVENT);
            await vi.runOnlyPendingTimersAsync();

            fixture.componentInstance.trigger().handleKeydown(ENTER_EVENT);

            expect(ENTER_EVENT.defaultPrevented).toBe(true);
        });

        it('should not prevent the default enter action for a closed panel after a user action', () => {
            fixture.componentInstance.trigger().handleKeydown(UP_ARROW_EVENT);
            fixture.detectChanges();

            fixture.componentInstance.trigger().closePanel();
            fixture.detectChanges();
            fixture.componentInstance.trigger().handleKeydown(ENTER_EVENT);

            expect(ENTER_EVENT.defaultPrevented).toBe(false);
        });

        it('should fill the text field, not select an option, when SPACE is entered', () => {
            typeInElement('New', input);
            fixture.detectChanges();

            const SPACE_EVENT = createKeyboardEvent('keydown', SPACE);

            fixture.componentInstance.trigger().handleKeydown(DOWN_ARROW_EVENT);
            fixture.detectChanges();

            fixture.componentInstance.trigger().handleKeydown(SPACE_EVENT);
            fixture.detectChanges();

            expect(input.value).not.toContain('New York');
        });

        it('should mark the control dirty when selecting an option from the keyboard', async () => {
            vi.useFakeTimers();

            expect(fixture.componentInstance.stateCtrl.dirty).toBe(false);

            fixture.componentInstance.trigger().handleKeydown(DOWN_ARROW_EVENT);
            await vi.runOnlyPendingTimersAsync();
            fixture.componentInstance.trigger().handleKeydown(ENTER_EVENT);
            fixture.detectChanges();

            expect(fixture.componentInstance.stateCtrl.dirty).toBe(true);
        });

        it('should open the panel again when typing after making a selection', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.trigger().handleKeydown(DOWN_ARROW_EVENT);
            await vi.runOnlyPendingTimersAsync();
            fixture.componentInstance.trigger().handleKeydown(ENTER_EVENT);
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBe(false);

            expect(overlayContainerElement.textContent).toEqual('');

            dispatchFakeEvent(input, 'focusin');
            typeInElement('Alabama', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(fixture.componentInstance.trigger().panelOpen).toBe(true);

            expect(overlayContainerElement.textContent).toContain('Alabama');
        });

        it('should not open the panel if the `input` event was dispatched with changing the value', async () => {
            vi.useFakeTimers();

            const trigger = fixture.componentInstance.trigger();

            dispatchFakeEvent(input, 'focusin');
            typeInElement('A', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(trigger.panelOpen).toBe(true);

            trigger.closePanel();
            fixture.detectChanges();

            expect(trigger.panelOpen).toBe(false);

            // Dispatch the event without actually changing the value
            // to simulate what happen in some cases on IE.
            dispatchFakeEvent(input, 'input');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(trigger.panelOpen).toBe(false);
        });

        it('should not move active option past the first when pressing UP from the top', () => {
            const scrollContainer = document.querySelector('.cdk-overlay-pane .kbq-autocomplete-panel')!;
            const componentInstance = fixture.componentInstance;

            fixture.componentInstance.trigger().handleKeydown(UP_ARROW_EVENT);
            fixture.detectChanges();

            expect(scrollContainer.scrollTop).toEqual(0);
            expect(componentInstance.trigger().activeOption).not.toBe(componentInstance.options().at(0)!);
        });

        it('should move the active option through the panel via DOWN/UP', () => {
            trigger.handleKeydown(DOWN_ARROW_EVENT);
            fixture.detectChanges();
            expect(panel.getScrollTop()).toEqual(0);
            expect(trigger.activeOption).toBe(fixture.componentInstance.options().at(0)!);

            Array.from({ length: 8 }).forEach(() => trigger.handleKeydown(DOWN_ARROW_EVENT));
            const optionsArray = fixture.componentInstance.options();

            expect(trigger.activeOption).toBe(optionsArray[8]);

            Array.from({ length: 6 }).forEach(() => trigger.handleKeydown(UP_ARROW_EVENT));
            expect(trigger.activeOption).toBe(optionsArray[2]);
            expect(panel.getScrollTop()).toEqual(0);
        });

        it('should close the panel when pressing escape', async () => {
            vi.useFakeTimers();

            const trigger = fixture.componentInstance.trigger();

            input.focus();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(document.activeElement).toBe(input);

            expect(trigger.panelOpen).toBe(true);

            dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(input);

            expect(trigger.panelOpen).toBe(false);
        });

        it('should prevent the default action when pressing escape', async () => {
            vi.useFakeTimers();

            const escapeEvent = dispatchKeyboardEvent(input, 'keydown', ESCAPE);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(escapeEvent.defaultPrevented).toBe(true);
        });

        it('should leave the default action of escape alone when the panel is closed', () => {
            trigger.closePanel();
            fixture.detectChanges();

            const escapeEvent = dispatchKeyboardEvent(input, 'keydown', ESCAPE);

            expect(escapeEvent.defaultPrevented).toBe(false);
        });

        it('should close the panel when pressing ALT + UP_ARROW', async () => {
            vi.useFakeTimers();

            const trigger = fixture.componentInstance.trigger();
            const upArrowEvent = createKeyboardEvent('keydown', UP_ARROW);

            Object.defineProperty(upArrowEvent, 'altKey', { get: () => true });

            input.focus();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(document.activeElement).toBe(input);

            expect(trigger.panelOpen).toBe(true);

            dispatchEvent(document.body, upArrowEvent);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(input);
            expect(trigger.panelOpen).toBe(false);
        });

        it('should close the panel when tabbing away from a trigger without results', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.states = [];
            fixture.componentInstance.filteredStates = [];
            fixture.detectChanges();
            input.focus();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('.kbq-autocomplete-panel')).toBeTruthy();

            dispatchKeyboardEvent(input, 'keydown', TAB);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('.kbq-autocomplete-panel')).toBeFalsy();
        });

        it('should reset the active option when closing with the escape key', async () => {
            vi.useFakeTimers();

            const trigger = fixture.componentInstance.trigger();

            trigger.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(trigger.panelOpen).toBe(true);
            expect(trigger.activeOption).toBeFalsy();

            // Press the down arrow a few times.
            for (let i = 0; i < 3; i++) {
                trigger.handleKeydown(DOWN_ARROW_EVENT);
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();
            }

            expect(trigger.activeOption).toBe(fixture.componentInstance.options()[2]);

            dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);
            await vi.runOnlyPendingTimersAsync();

            expect(trigger.activeOption).toBeFalsy();
        });

        it('should reset the active option when closing by selecting with enter', async () => {
            vi.useFakeTimers();

            const trigger = fixture.componentInstance.trigger();

            trigger.open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(trigger.panelOpen).toBe(true);
            expect(trigger.activeOption).toBeFalsy();

            // Press the down arrow a few times.
            for (let i = 0; i < 3; i++) {
                trigger.handleKeydown(DOWN_ARROW_EVENT);
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();
            }

            expect(trigger.activeOption).toBe(fixture.componentInstance.options()[2]);

            trigger.handleKeydown(ENTER_EVENT);
            await vi.advanceTimersByTimeAsync(0);

            expect(trigger.activeOption).toBeFalsy();
        });

        it.each([
            { key: 'UP', keyCode: UP_ARROW, hasActiveOption: false },
            { key: 'DOWN', keyCode: DOWN_ARROW, hasActiveOption: false },
            { key: 'UP', keyCode: UP_ARROW, hasActiveOption: true },
            { key: 'DOWN', keyCode: DOWN_ARROW, hasActiveOption: true }
        ])(
            'should leave Shift + $key to the input (active option: $hasActiveOption)',
            ({ keyCode, hasActiveOption }) => {
                if (hasActiveOption) {
                    trigger.handleKeydown(DOWN_ARROW_EVENT);
                    trigger.handleKeydown(DOWN_ARROW_EVENT);
                }

                const event = createKeyboardEvent('keydown', keyCode);

                Object.defineProperty(event, 'shiftKey', { value: true });

                dispatchEvent(input, event);
                fixture.detectChanges();

                expect(event.defaultPrevented).toBe(false);
                expect(trigger.activeOption).toBe(hasActiveOption ? fixture.componentInstance.options()[1] : null);
                expect(fixture.componentInstance.options().some((option) => option.selected)).toBe(false);
                expect(trigger.panelOpen).toBe(true);
            }
        );

        it('should expose setScrollTop / getScrollTop on the panel', () => {
            expect(panel.getScrollTop()).toBe(0);

            panel.setScrollTop(42);

            expect(panel.getScrollTop()).toBe(42);
        });
    });

    describe('Fallback positions', () => {
        it('should use below positioning by default', () => {
            const fixture = createComponent(SimpleAutocomplete);

            fixture.detectChanges();
            const inputReference = fixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            const inputBottom = inputReference.getBoundingClientRect().bottom;
            const panel = overlayContainerElement.querySelector('.kbq-autocomplete-panel')!;
            const panelTop = panel.getBoundingClientRect().top;

            expect(Math.floor(inputBottom)).toEqual(Math.floor(panelTop));

            expect(panel.classList).not.toContain('kbq-autocomplete-panel-above');
        });

        it('should reposition the panel on scroll', () => {
            // jsdom implements no scrolling and logs every window.scroll call; the scroll this test needs is
            // the ScrollDispatcher emission below.
            const scroll = vi.spyOn(window, 'scroll').mockImplementation(() => {});

            const scrolledSubject = new Subject();
            const spacer = document.createElement('div');
            const fixture = createComponent(SimpleAutocomplete, [
                {
                    provide: ScrollDispatcher,
                    useValue: {
                        scrolled: () => scrolledSubject.asObservable(),
                        register: () => {},
                        deregister: () => {}
                    }
                }
            ]);

            fixture.detectChanges();

            const inputReference = fixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

            spacer.style.height = '1000px';
            document.body.appendChild(spacer);

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            window.scroll(0, 100);
            scrolledSubject.next(null);
            fixture.detectChanges();

            const inputBottom = inputReference.getBoundingClientRect().bottom;
            const panel = overlayContainerElement.querySelector('.cdk-overlay-pane')!;
            const panelTop = panel.getBoundingClientRect().top;

            expect(Math.floor(inputBottom)).toEqual(Math.floor(panelTop));

            document.body.removeChild(spacer);
            window.scroll(0, 0);
            scroll.mockRestore();
        });

        it('should align panel properly when filtering in "above" position', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SimpleAutocomplete);

            fixture.detectChanges();

            const input = fixture.debugElement.query(By.css('input')).nativeElement;
            const inputReference = fixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

            // Push the autocomplete trigger down so it won't have room to open "below"
            inputReference.style.bottom = '0';
            inputReference.style.position = 'fixed';

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            typeInElement('f', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            const inputTop = inputReference.getBoundingClientRect().top;
            const panel = overlayContainerElement.querySelector('.kbq-autocomplete-panel')!;
            const panelBottom = panel.getBoundingClientRect().bottom;

            expect(Math.floor(inputTop)).toEqual(Math.floor(panelBottom));
        });

        it(
            'should fall back to above position when requested if options are added while ' + 'the panel is open',
            async () => {
                vi.useFakeTimers();

                const fixture = createComponent(SimpleAutocomplete);

                fixture.componentInstance.states = fixture.componentInstance.states.slice(0, 1);
                fixture.componentInstance.filteredStates = fixture.componentInstance.states.slice();
                fixture.detectChanges();

                const inputEl = fixture.debugElement.query(By.css('input')).nativeElement;
                const inputReference = fixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

                // Push the element down so it has a little bit of space, but not enough to render.
                inputReference.style.bottom = '75px';
                inputReference.style.position = 'fixed';

                dispatchFakeEvent(inputEl, 'focusin');
                fixture.detectChanges();
                fixture.detectChanges();

                const panel = overlayContainerElement.querySelector('.kbq-autocomplete-panel')!;
                let inputRect = inputReference.getBoundingClientRect();
                let panelRect = panel.getBoundingClientRect();

                expect(Math.floor(panelRect.top)).toBe(Math.floor(inputRect.bottom));

                for (let i = 0; i < 20; i++) {
                    fixture.componentInstance.filteredStates.push({ code: 'FK', name: 'Fake State' });
                    fixture.detectChanges();
                }

                // Request a position update now that there are too many suggestions to fit in the viewport.
                fixture.componentInstance.trigger().updatePosition();

                inputRect = inputReference.getBoundingClientRect();
                panelRect = panel.getBoundingClientRect();

                expect(Math.floor(panelRect.bottom)).toBe(Math.floor(inputRect.top));
                await vi.advanceTimersByTimeAsync(0);
            }
        );

        it('should not throw if a panel reposition is requested while the panel is closed', () => {
            const fixture = createComponent(SimpleAutocomplete);

            fixture.detectChanges();

            expect(() => fixture.componentInstance.trigger().updatePosition()).not.toThrow();
        });
    });

    describe('Option selection', () => {
        let fixture: ComponentFixture<SimpleAutocomplete>;

        beforeEach(() => {
            fixture = createComponent(SimpleAutocomplete);
            fixture.detectChanges();
        });

        it('should deselect any other selected option', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            let options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].click();
            fixture.detectChanges();

            const componentOptions = fixture.componentInstance.options();

            expect(componentOptions[0].selected).toBe(true);

            // Picking an option closes the panel.
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            options = overlayContainerElement.querySelectorAll('kbq-option');
            options[1].click();
            fixture.detectChanges();

            expect(componentOptions[0].selected).toBe(false);

            expect(componentOptions[1].selected).toBe(true);
        });

        it('should call deselect only on the previous selected option', () => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            let options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].click();
            fixture.detectChanges();

            const componentOptions = fixture.componentInstance.options();

            componentOptions.forEach((option) => vi.spyOn(option, 'deselect'));

            expect(componentOptions[0].selected).toBe(true);

            // Picking an option closes the panel.
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            options = overlayContainerElement.querySelectorAll('kbq-option');
            options[1].click();
            fixture.detectChanges();

            expect(componentOptions[0].deselect).toHaveBeenCalled();
            componentOptions.slice(1).forEach((option) => expect(option.deselect).not.toHaveBeenCalled());
        });

        it('should be able to preselect the first option', () => {
            overlayContainer.ngOnDestroy();
            fixture.destroy();
            TestBed.resetTestingModule();

            const preselectFixture = createComponent(AutocompleteWithAutoActiveFirstOption);

            preselectFixture.detectChanges();
            preselectFixture.componentInstance.trigger().open();
            preselectFixture.detectChanges();
            preselectFixture.detectChanges();

            expect(overlayContainerElement.querySelectorAll('kbq-option')[0].classList).toContain('kbq-active');
        });

        it('should let the input override the token', () => {
            overlayContainer.ngOnDestroy();
            fixture.destroy();
            TestBed.resetTestingModule();

            const overrideFixture = createComponent(AutocompleteWithAutoActiveFirstOption, [
                { provide: KBQ_AUTOCOMPLETE_DEFAULT_OPTIONS, useValue: { autoActiveFirstOption: true } }
            ]);

            overrideFixture.componentInstance.autoActiveFirstOption = false;
            overrideFixture.detectChanges();
            overrideFixture.componentInstance.trigger().open();
            overrideFixture.detectChanges();
            overrideFixture.detectChanges();

            expect(overlayContainerElement.querySelectorAll('kbq-option')[0].classList).not.toContain('kbq-active');
        });

        it('should be able to configure preselecting the first option globally', () => {
            overlayContainer.ngOnDestroy();
            fixture.destroy();
            TestBed.resetTestingModule();
            fixture = createComponent(SimpleAutocomplete, [
                { provide: KBQ_AUTOCOMPLETE_DEFAULT_OPTIONS, useValue: { autoActiveFirstOption: true } }
            ]);

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            expect(overlayContainerElement.querySelectorAll('kbq-option')[0].classList).toContain('kbq-active');
        });

        it('should not select the first option of a panel closed before it rendered', async () => {
            overlayContainer.ngOnDestroy();
            fixture.destroy();
            TestBed.resetTestingModule();

            const preselectFixture = createComponent(AutocompleteWithAutoActiveFirstOption);
            const { trigger } = preselectFixture.componentInstance;

            preselectFixture.detectChanges();
            await preselectFixture.whenStable();

            const optionSelected = vi.fn();

            trigger().autocomplete().optionSelected.subscribe(optionSelected);
            trigger().open();
            trigger().closePanel();
            preselectFixture.detectChanges();
            await preselectFixture.whenStable();

            expect(
                trigger()
                    .autocomplete()
                    .options.filter((option) => option.selected)
                    .map((option) => option.value)
            ).toEqual([]);
            expect(optionSelected).not.toHaveBeenCalled();
            expect(preselectFixture.componentInstance.selectedState).toBeUndefined();
        });

        it('should handle `optionSelections` being accessed too early', () => {
            overlayContainer.ngOnDestroy();
            fixture.destroy();
            fixture = TestBed.createComponent(SimpleAutocomplete);

            const spy = vi.fn();

            expect(fixture.componentInstance.trigger().autocomplete()).toBeFalsy();
            expect(() => {
                fixture.componentInstance.trigger().optionSelections.pipe(take(1)).subscribe(spy);
            }).not.toThrow();

            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

            option.click();
            fixture.detectChanges();
            fixture.detectChanges();

            expect(spy).toHaveBeenCalledWith(expect.any(KbqOptionSelectionChange));
        });

        it('should reposition the panel when the amount of options changes', async () => {
            vi.useFakeTimers();

            const formField = fixture.debugElement.query(By.css('.kbq-form-field')).nativeElement;
            const inputReference = formField.querySelector('.kbq-form-field__container');
            const input = inputReference.querySelector('input');

            formField.style.bottom = '100px';
            formField.style.position = 'fixed';

            typeInElement('Cali', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const inputBottom = inputReference.getBoundingClientRect().bottom;
            const panel = overlayContainerElement.querySelector('.kbq-autocomplete-panel')!;
            const panelTop = panel.getBoundingClientRect().top;

            expect(Math.floor(inputBottom)).toBe(Math.floor(panelTop));

            typeInElement('', input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const inputTop = inputReference.getBoundingClientRect().top;
            const panelBottom = panel.getBoundingClientRect().bottom;

            expect(Math.floor(inputTop)).toBe(Math.floor(panelBottom));
        });
    });

    describe('panel closing', () => {
        let fixture: ComponentFixture<SimpleAutocomplete>;
        let input: HTMLInputElement;
        let trigger: KbqAutocompleteTrigger;
        let closingActionFn: Mock;
        let closingActionsSub: Subscription;

        beforeEach(async () => {
            vi.useFakeTimers();

            fixture = createComponent(SimpleAutocomplete);
            fixture.detectChanges();

            input = fixture.debugElement.query(By.css('input')).nativeElement;

            trigger = fixture.componentInstance.trigger();
            closingActionFn = vi.fn();
            // Ahead of the trigger's own subscription, made once the panel renders: that one closes the panel, and
            // the outside click and Tab streams only report a panel that is still attached.
            closingActionsSub = trigger.panelClosingActions.subscribe(closingActionFn);

            trigger.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        afterEach(() => closingActionsSub.unsubscribe());

        it('should emit panel close event when clicking away', () => {
            expect(closingActionFn).not.toHaveBeenCalled();
            dispatchFakeEvent(document, 'click');
            expect(closingActionFn).toHaveBeenCalledWith(null);
        });

        it('should emit panel close event when tabbing out', () => {
            const tabEvent = createKeyboardEvent('keydown', TAB);

            input.focus();

            expect(closingActionFn).not.toHaveBeenCalled();
            trigger.handleKeydown(tabEvent);
            expect(closingActionFn).toHaveBeenCalledWith(null);
        });

        it('should not emit when tabbing away from a closed panel', () => {
            const tabEvent = createKeyboardEvent('keydown', TAB);

            input.focus();
            fixture.detectChanges();

            trigger.handleKeydown(tabEvent);

            // Ensure that it emitted once while the panel was open.
            expect(closingActionFn).toHaveBeenCalledTimes(1);

            trigger.handleKeydown(tabEvent);

            // Ensure that it didn't emit again when tabbing out again.
            expect(closingActionFn).toHaveBeenCalledTimes(1);
        });

        it('should emit panel close event when selecting an option', () => {
            const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

            expect(closingActionFn).not.toHaveBeenCalled();
            option.click();
            expect(closingActionFn).toHaveBeenCalledWith(expect.any(KbqOptionSelectionChange));
        });

        it('should close the panel when pressing escape', () => {
            expect(closingActionFn).not.toHaveBeenCalled();
            dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);
            expect(closingActionFn).toHaveBeenCalledWith(null);
        });
    });

    describe('onInputBlur callback', () => {
        it('should return true by default when blurring to a non-option target', () => {
            const fixture = createComponent(SimpleAutocomplete);

            fixture.detectChanges();

            const trigger = fixture.componentInstance.trigger();
            const blurEvent = { relatedTarget: document.createElement('button') } as unknown as FocusEvent;

            expect(trigger.onInputBlur()(blurEvent)).toBe(true);
        });

        it('should return false by default when blurring to a KBQ-OPTION target', () => {
            const fixture = createComponent(SimpleAutocomplete);

            fixture.detectChanges();

            const trigger = fixture.componentInstance.trigger();
            const optionEl = document.createElement('kbq-option');
            const blurEvent = { relatedTarget: optionEl } as unknown as FocusEvent;

            expect(trigger.onInputBlur()(blurEvent)).toBe(false);
        });

        it('should return true by default when relatedTarget is null', () => {
            const fixture = createComponent(SimpleAutocomplete);

            fixture.detectChanges();

            const trigger = fixture.componentInstance.trigger();
            const blurEvent = { relatedTarget: null } as unknown as FocusEvent;

            expect(trigger.onInputBlur()(blurEvent)).toBe(true);
        });

        it('should accept a custom callback via [kbqAutocompleteOnBlur]', () => {
            const fixture = createComponent(AutocompleteWithCustomOnBlur);

            fixture.detectChanges();

            const trigger = fixture.componentInstance.trigger();
            const blurEvent = { relatedTarget: null } as unknown as FocusEvent;

            expect(trigger.onInputBlur()(blurEvent)).toBe(false);
            expect(fixture.componentInstance.customBlurSpy).toHaveBeenCalledWith(blurEvent);
        });
    });

    describe('without kbqInput', () => {
        let fixture: ComponentFixture<AutocompleteWithNativeInput>;

        beforeEach(() => {
            fixture = createComponent(AutocompleteWithNativeInput);
            fixture.detectChanges();
        });

        it('should not throw when clicking outside', async () => {
            vi.useFakeTimers();

            dispatchFakeEvent(fixture.debugElement.query(By.css('input')).nativeElement, 'focus');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(() => dispatchFakeEvent(document, 'click')).not.toThrow();
        });
    });

    describe('with the panel rendered after the trigger', () => {
        it('should report selections to a subscriber that arrived before the panel', async () => {
            const fixture = createComponent(AutocompleteRenderedLater);

            fixture.detectChanges();

            const selections: KbqOptionSelectionChange[] = [];
            const subscription = fixture.componentInstance
                .trigger()
                .optionSelections.subscribe((selection) => selections.push(selection));

            fixture.componentInstance.panelShown.set(true);
            await fixture.whenStable();

            fixture.componentInstance.autocomplete()!.options.first.selectViaInteraction();

            expect(selections).toEqual([expect.any(KbqOptionSelectionChange)]);

            subscription.unsubscribe();
        });
    });

    describe('in a tag list', () => {
        it('should write the option text into its input rather than into the tag list', async () => {
            const fixture = createComponent(AutocompleteInTagList);
            const { trigger, tagList, input } = fixture.componentInstance;

            fixture.detectChanges();
            await fixture.whenStable();

            const tagListValue = tagList().value();

            trigger().open();
            fixture.detectChanges();
            (overlayContainerElement.querySelector('kbq-option') as HTMLElement).click();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(tagList().value()).toEqual(tagListValue);
            expect(input().value()).toBe('Delta');
        });
    });

    describe('misc', () => {
        it('should allow basic use without any forms directives', () => {
            expect(() => {
                const fixture = createComponent(AutocompleteWithoutForms);

                fixture.detectChanges();

                const input = fixture.debugElement.query(By.css('input')).nativeElement;

                typeInElement('d', input);
                fixture.detectChanges();

                const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                expect(options.length).toBe(1);
            }).not.toThrow();
        });

        it('should display an empty input when the value is undefined with ngModel', () => {
            const fixture = createComponent(AutocompleteWithNgModel);

            fixture.detectChanges();

            expect(fixture.debugElement.query(By.css('input')).nativeElement.value).toBe('');
        });

        it('should display the number when the selected option is the number zero', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(AutocompleteWithNumbers);

            fixture.componentInstance.selectedNumber = 0;
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(fixture.debugElement.query(By.css('input')).nativeElement.value).toBe('0');
        });

        it('should work when input is wrapped in ngIf', () => {
            const fixture = createComponent(NgIfAutocomplete);

            fixture.detectChanges();

            dispatchFakeEvent(fixture.debugElement.query(By.css('input')).nativeElement, 'focusin');
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBe(true);

            expect(overlayContainerElement.textContent).toContain('One');

            expect(overlayContainerElement.textContent).toContain('Two');
        });

        it('should filter properly with ngIf after setting the active item', () => {
            const fixture = createComponent(NgIfAutocomplete);

            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();

            const DOWN_ARROW_EVENT = createKeyboardEvent('keydown', DOWN_ARROW);

            fixture.componentInstance.trigger().handleKeydown(DOWN_ARROW_EVENT);
            fixture.detectChanges();

            const input = fixture.debugElement.query(By.css('input')).nativeElement;

            typeInElement('o', input);
            fixture.detectChanges();

            expect(fixture.componentInstance.kbqOptions().length).toBe(2);
        });

        it('should throw if the user attempts to open the panel too early', () => {
            const fixture = createComponent(AutocompleteWithoutPanel);

            fixture.detectChanges();

            expect(() => {
                fixture.componentInstance.trigger().open();
            }).toThrow(getKbqAutocompleteMissingPanelError());
        });

        it('should not throw on init, even if the panel is not defined', async () => {
            vi.useFakeTimers();

            await expect(
                (async () => {
                    const fixture = createComponent(AutocompleteWithoutPanel);

                    fixture.componentInstance.control.setValue('Something');
                    fixture.detectChanges();
                    await vi.advanceTimersByTimeAsync(0);
                })()
            ).resolves.not.toThrow();
        });

        it('should transfer the kbq-autocomplete classes to the panel element', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SimpleAutocomplete);

            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const autocomplete = fixture.debugElement.nativeElement.querySelector('kbq-autocomplete');
            const panel = overlayContainerElement.querySelector('.kbq-autocomplete-panel')!;

            expect(autocomplete.classList).not.toContain('class-one');
            expect(autocomplete.classList).not.toContain('class-two');

            expect(panel.classList).toContain('class-one');
            expect(panel.classList).toContain('class-two');
        });

        it('should replace the transferred classes instead of accumulating them', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(AutocompleteWithChangingClass);

            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector('.kbq-autocomplete-panel')!;

            expect(panel.classList).toContain('class-one');

            fixture.componentInstance.panelClass.set('class-two');
            fixture.detectChanges();

            expect(panel.classList).toContain('class-two');
            expect(panel.classList).not.toContain('class-one');
        });

        it('should survive a [class] binding that is not a string', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(AutocompleteWithChangingClass);

            fixture.detectChanges();

            fixture.componentInstance.trigger().open();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector('.kbq-autocomplete-panel')!;

            // `<kbq-autocomplete>` carries no static `class` attribute, so Angular hands the binding value
            // to the shadowing input raw rather than converting it to a string first.
            expect(() => {
                fixture.componentInstance.panelClass.set(undefined);
                fixture.detectChanges();
            }).not.toThrow();

            expect(panel.classList).not.toContain('class-one');

            fixture.componentInstance.panelClass.set({ 'class-map': true, 'class-off': false });
            fixture.detectChanges();

            expect(panel.classList).toContain('class-map');
            expect(panel.classList).not.toContain('class-off');

            fixture.componentInstance.panelClass.set(['class-a', 'class-b']);
            fixture.detectChanges();

            expect(panel.classList).toContain('class-a');
            expect(panel.classList).toContain('class-b');
        });

        // The "close" scroll strategy doesn't propagate in jsdom; it is covered by Playwright in
        // e2e.playwright-spec.ts → "Scroll strategy: close".

        it('should handle autocomplete being attached to number inputs', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(AutocompleteWithNumberInputAndNgModel);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            const input = fixture.debugElement.query(By.css('input')).nativeElement;

            typeInElement('1337', input);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selectedValue).toBe(1337);
        });
    });

    it('should not reopen a closed autocomplete when returning to a blurred tab', async () => {
        const fixture = createComponent(SimpleAutocomplete);

        fixture.detectChanges();
        await fixture.whenStable();

        const trigger = fixture.componentInstance.trigger();
        const input = fixture.debugElement.query(By.css('input')).nativeElement;

        input.focus();
        fixture.detectChanges();

        expect(trigger.panelOpen).toBe(true);

        trigger.closePanel();
        fixture.detectChanges();

        expect(trigger.panelOpen).toBe(false);

        // Simulate the user going to a different tab.
        dispatchFakeEvent(window, 'blur');
        input.blur();
        fixture.detectChanges();

        // Simulate the user coming back.
        dispatchFakeEvent(window, 'focus');
        input.focus();
        fixture.detectChanges();

        expect(trigger.panelOpen).toBe(false);
    });

    it('should match the panel width to the host when panelWidth is auto', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.componentInstance.width = 300;
        widthFixture.detectChanges();

        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

        vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 300 } as DOMRect);

        widthFixture.componentInstance.panelWidth = 'auto';
        widthFixture.detectChanges();
        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(overlayPane.style.width).toBe('300px');
    });

    it('should have panel width set to a CSS string value', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.componentInstance.width = 300;
        widthFixture.detectChanges();

        widthFixture.componentInstance.panelWidth = 'fit-content';
        widthFixture.detectChanges();
        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(overlayPane.style.width).toBe('fit-content');
    });

    it('should have panel width set to number value', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.componentInstance.width = 300;
        widthFixture.detectChanges();

        widthFixture.componentInstance.panelWidth = 400;
        widthFixture.detectChanges();
        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(Math.ceil(parseFloat(overlayPane.style.width as string))).toBe(400);
    });

    it(
        'should show the panel when the options are initialized later within a component with ' +
            'OnPush change detection',
        async () => {
            vi.useFakeTimers();

            const fixture = createComponent(AutocompleteWithOnPushDelay);

            fixture.detectChanges();
            dispatchFakeEvent(fixture.debugElement.query(By.css('input')).nativeElement, 'focusin');
            await vi.advanceTimersByTimeAsync(1000);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            await Promise.resolve().then(() => {
                const panel = overlayContainerElement.querySelector('.kbq-autocomplete-panel') as HTMLElement;
                const visibleClass = 'kbq-autocomplete_visible';

                fixture.detectChanges();
                expect(panel.classList).toContain(visibleClass);
            });
        }
    );

    it('should emit an event when an option is selected', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(AutocompleteWithSelectEvent);

        fixture.detectChanges();
        fixture.componentInstance.trigger().open();
        fixture.detectChanges();

        const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
        const spy = fixture.componentInstance.optionSelected;

        options[1].click();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(spy).toHaveBeenCalledTimes(1);

        const event = spy.mock.calls[spy.mock.calls.length - 1][0] as KbqAutocompleteSelectedEvent;

        expect(event.source).toBe(fixture.componentInstance.autocomplete());
        expect(event.option.value).toBe('Washington');
    });

    it('should emit an event when a newly-added option is selected', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(AutocompleteWithSelectEvent);

        fixture.detectChanges();
        fixture.componentInstance.trigger().open();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        fixture.componentInstance.states.push('Puerto Rico');
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
        const spy = fixture.componentInstance.optionSelected;

        options[3].click();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(spy).toHaveBeenCalledTimes(1);

        const event = spy.mock.calls[spy.mock.calls.length - 1][0] as KbqAutocompleteSelectedEvent;

        expect(event.source).toBe(fixture.componentInstance.autocomplete());
        expect(event.option.value).toBe('Puerto Rico');
    });

    it('should be able to set a custom panel connection element', () => {
        const fixture = createComponent(AutocompleteWithDifferentOrigin);

        fixture.detectChanges();
        fixture.componentInstance.connectedTo = fixture.componentInstance.alternateOrigin();
        fixture.detectChanges();
        fixture.componentInstance.trigger().open();
        fixture.detectChanges();
        fixture.detectChanges();

        const overlayRect = overlayContainerElement.querySelector('.cdk-overlay-pane')!.getBoundingClientRect();
        const originRect = fixture.nativeElement.querySelector('.origin').getBoundingClientRect();

        expect(Math.floor(overlayRect.top)).toBe(Math.floor(originRect.bottom));
    });

    it('should be able to change the origin after the panel has been opened', () => {
        const fixture = createComponent(AutocompleteWithDifferentOrigin);

        fixture.detectChanges();
        fixture.componentInstance.trigger().open();
        fixture.detectChanges();
        fixture.detectChanges();

        fixture.componentInstance.trigger().closePanel();
        fixture.detectChanges();

        fixture.componentInstance.connectedTo = fixture.componentInstance.alternateOrigin();
        fixture.detectChanges();

        fixture.componentInstance.trigger().open();
        fixture.detectChanges();
        fixture.detectChanges();

        const overlayRect = overlayContainerElement.querySelector('.cdk-overlay-pane')!.getBoundingClientRect();
        const originRect = fixture.nativeElement.querySelector('.origin').getBoundingClientRect();

        expect(Math.floor(overlayRect.top)).toBe(Math.floor(originRect.bottom));
    });

    it('should be able to re-type the same value when it is reset while open', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(SimpleAutocomplete);

        fixture.detectChanges();
        // The trigger writes a control value in a microtask: the initial one must not land on the typed text.
        await vi.advanceTimersByTimeAsync(0);
        const input = fixture.debugElement.query(By.css('input')).nativeElement;
        const formControl = fixture.componentInstance.stateCtrl;

        typeInElement('Cal', input);
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(formControl.value).toBe('Cal');

        formControl.setValue('');
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);

        expect(input.value).toBe('');

        typeInElement('Cal', input);
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(formControl.value).toBe('Cal');
    });

    it('should not close when clicking inside alternate origin', () => {
        const fixture = createComponent(AutocompleteWithDifferentOrigin);

        fixture.detectChanges();
        fixture.componentInstance.connectedTo = fixture.componentInstance.alternateOrigin();
        fixture.detectChanges();
        fixture.componentInstance.trigger().open();
        fixture.detectChanges();
        fixture.detectChanges();

        expect(fixture.componentInstance.trigger().panelOpen).toBe(true);

        const origin = fixture.nativeElement.querySelector('.origin');

        origin.click();
        fixture.detectChanges();

        expect(fixture.componentInstance.trigger().panelOpen).toBe(true);
    });

    it('should have correct min-width when opened', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.componentInstance.width = 300;
        widthFixture.detectChanges();

        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;
        const rectSpy = vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 300 } as DOMRect);

        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(300);

        widthFixture.componentInstance.trigger().closePanel();
        widthFixture.detectChanges();

        widthFixture.componentInstance.width = 500;
        widthFixture.detectChanges();
        rectSpy.mockReturnValue({ width: 500 } as DOMRect);

        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(500);
    });

    it('should update the min-width while the panel is open', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.componentInstance.width = 300;
        widthFixture.detectChanges();

        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;
        const rectSpy = vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 300 } as DOMRect);

        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(300);

        widthFixture.componentInstance.width = 500;
        widthFixture.detectChanges();
        rectSpy.mockReturnValue({ width: 500 } as DOMRect);

        // Re-open to trigger the else branch in attachOverlay which calls overlayRef.updateSize()
        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(500);
    });

    it('should re-measure the panel min-width once the panel has rendered', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.componentInstance.width = 300;
        widthFixture.detectChanges();

        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;
        // Simulate the host being narrower when the panel first opens, e.g. when the trigger lives
        // inside another overlay (inline-edit) that hasn't reached its final width yet.
        const rectSpy = vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 300 } as DOMRect);

        widthFixture.componentInstance.trigger().open();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        // The create-time measurement is applied before the panel renders.
        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(300);

        // The host reaches its final width by the time the panel renders.
        rectSpy.mockReturnValue({ width: 500 } as DOMRect);

        // The panel is re-measured after it renders.
        widthFixture.detectChanges();

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(500);
    });

    it('should update the panel min-width if the window is resized', async () => {
        vi.useFakeTimers();

        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.componentInstance.width = 300;
        widthFixture.detectChanges();

        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;
        const rectSpy = vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 300 } as DOMRect);

        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(300);

        widthFixture.componentInstance.width = 400;
        widthFixture.detectChanges();
        rectSpy.mockReturnValue({ width: 400 } as DOMRect);

        dispatchFakeEvent(window, 'resize');
        await vi.advanceTimersByTimeAsync(20);

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(400);
    });

    it('should have panel min-width match host width by default', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.componentInstance.width = 300;
        widthFixture.detectChanges();

        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

        vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 300 } as DOMRect);

        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(300);
    });

    it('should enforce panelMinWidth when host is narrower', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.detectChanges();

        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

        vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 100 } as DOMRect);

        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(200);
    });

    it('should use host width when wider than panelMinWidth', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.componentInstance.width = 400;
        widthFixture.detectChanges();

        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

        vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 400 } as DOMRect);

        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(400);
    });

    it('should respect a custom panelMinWidth input', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.detectChanges();

        widthFixture.componentInstance.panelMinWidth = 350;
        widthFixture.detectChanges();

        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

        vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 100 } as DOMRect);

        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(Math.ceil(parseFloat(overlayPane.style.minWidth as string))).toBe(350);
    });

    it('should use exact width when panelWidth is set, ignoring panelMinWidth', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.detectChanges();

        widthFixture.componentInstance.panelWidth = 250;
        widthFixture.detectChanges();

        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

        vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 100 } as DOMRect);

        widthFixture.componentInstance.trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(Math.ceil(parseFloat(overlayPane.style.width as string))).toBe(250);
        expect(overlayPane.style.minWidth).toBe('');
    });

    it('should drop a previously set panelWidth when it is unset at runtime', () => {
        const widthFixture = createComponent(SimpleAutocomplete);

        widthFixture.detectChanges();

        const { trigger } = widthFixture.componentInstance;
        const connectedEl = widthFixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

        vi.spyOn(connectedEl, 'getBoundingClientRect').mockReturnValue({ width: 100 } as DOMRect);

        widthFixture.componentInstance.panelWidth = 300;
        widthFixture.detectChanges();
        trigger().open();
        widthFixture.detectChanges();
        trigger().closePanel();
        widthFixture.detectChanges();

        // `OverlayRef.updateSize()` merges shallowly, so the resolver has to emit both keys or the
        // stale `width` stays applied to the pane.
        widthFixture.componentInstance.panelWidth = null;
        widthFixture.detectChanges();
        trigger().open();
        widthFixture.detectChanges();

        const overlayPane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        expect(overlayPane.style.width).toBe('');
        expect(overlayPane.style.minWidth).toBe('200px');
    });

    describe('Option selection with disabled items', () => {
        let fixture: ComponentFixture<AutocompleteWithDisabledItems>;

        beforeEach(() => {
            fixture = createComponent(AutocompleteWithDisabledItems);
            fixture.detectChanges();
        });

        it('should not autofocus on first item when it disabled', () => {
            fixture.componentInstance.autoActiveFirstOption = true;
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            expect(overlayContainerElement.querySelectorAll('kbq-option')[1].classList).toContain('kbq-active');
        });

        it('should not autofocus on first and second item when it disabled', () => {
            fixture.componentInstance.states[1].disabled = true;

            fixture.componentInstance.autoActiveFirstOption = true;
            fixture.detectChanges();
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            expect(overlayContainerElement.querySelectorAll('kbq-option')[2].classList).toContain('kbq-active');
        });
    });

    describe('Manage dropdown opening with openOnFocus when focus', () => {
        let fixture: ComponentFixture<AutocompleteWithOpenOnFocus>;
        let input: HTMLInputElement;

        beforeEach(() => {
            fixture = createComponent(AutocompleteWithOpenOnFocus);
            fixture.detectChanges();
            input = fixture.debugElement.query(By.css('input')).nativeElement;
        });

        it('should not open dropdown with disabled openOnFocus', () => {
            fixture.componentInstance.openOnFocus = false;
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBe(false);

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBe(false);
        });

        it('should open dropdown with enabled openOnFocus', () => {
            fixture.componentInstance.openOnFocus = true;
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBe(false);

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBe(true);
        });
    });

    describe('Manage dropdown opening with openOnFocus when focus in default state', () => {
        let fixture: ComponentFixture<SimpleAutocomplete>;
        let input: HTMLInputElement;

        beforeEach(() => {
            fixture = createComponent(SimpleAutocomplete);
            fixture.detectChanges();
            input = fixture.debugElement.query(By.css('input')).nativeElement;
        });

        it('should open dropdown when no openOnFocus attribute', () => {
            expect(fixture.componentInstance.trigger().panelOpen).toBe(false);

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBe(true);
        });
    });

    describe('with encapsulation: ViewEncapsulation.ShadowDom', () => {
        it('should open the panel when the input is the shadow-DOM focused element', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(TestShadowDomAutocomplete);

            fixture.detectChanges();
            const input: HTMLInputElement = fixture.debugElement.query(By.css('input')).nativeElement;

            // emulate native behavior
            input.focus();
            input.value = 'Alabama';
            dispatchFakeEvent(input, 'input');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.trigger().panelOpen).toBeTruthy();
        });

        it('should open the panel when the clicked input is the shadow-DOM focused element', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(TestShadowDomAutocomplete);

            fixture.detectChanges();
            const input: HTMLInputElement = fixture.debugElement.query(By.css('input')).nativeElement;

            expect(fixture.componentInstance.trigger().panelOpen).toBeFalsy();
            // emulate native behavior
            input.focus();
            dispatchFakeEvent(input, 'click');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger().panelOpen).toBeTruthy();
        });
    });

    describe('accessibility', () => {
        it('keeps the injected scrollbar track outside the role="listbox" element', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(SimpleAutocomplete);

            fixture.detectChanges();
            const input = fixture.debugElement.query(By.css('input')).nativeElement;

            dispatchFakeEvent(input, 'focusin');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector('.kbq-autocomplete-panel') as HTMLElement;
            const listbox = panel.querySelector('[role="listbox"]') as HTMLElement;
            const track = panel.querySelector('kbq-scrollbar-track');

            expect(track).toBeTruthy();
            expect(listbox).toBeTruthy();
            expect(listbox.contains(track)).toBe(false);
        });

        /** Element an IDREF attribute of `element` points at, or `null` when it points nowhere. */
        const getReferencedElement = (element: Element, attribute: string) =>
            document.getElementById(element.getAttribute(attribute) ?? '');

        /** Opens the panel and makes its first option active with the arrow key. */
        const openWithActiveOption = (fixture: ComponentFixture<SimpleAutocomplete | AutocompleteOnTextarea>) => {
            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();

            dispatchKeyboardEvent(fixture.nativeElement.querySelector('input, textarea'), 'keydown', DOWN_ARROW);
            fixture.detectChanges();
        };

        describe('input', () => {
            let fixture: ComponentFixture<SimpleAutocomplete>;
            let input: HTMLInputElement;

            beforeEach(() => {
                fixture = createComponent(SimpleAutocomplete);
                fixture.detectChanges();
                input = fixture.debugElement.query(By.css('input')).nativeElement;
            });

            it('should be a collapsed combobox while the panel is closed', () => {
                expect(input.getAttribute('role')).toBe('combobox');
                expect(input.getAttribute('aria-autocomplete')).toBe('list');
                expect(input.getAttribute('aria-expanded')).toBe('false');
                expect(input.hasAttribute('aria-controls')).toBe(false);
                expect(input.hasAttribute('aria-activedescendant')).toBe(false);
            });

            it('should point at the option list and its active option only while the panel is open', () => {
                openWithActiveOption(fixture);

                expect(input.getAttribute('aria-expanded')).toBe('true');
                expect(getReferencedElement(input, 'aria-controls')).toBe(
                    overlayContainerElement.querySelector('[role="listbox"]')
                );
                expect(getReferencedElement(input, 'aria-activedescendant')).toBe(
                    overlayContainerElement.querySelector('kbq-option')
                );

                fixture.componentInstance.trigger().closePanel();
                fixture.detectChanges();

                expect(input.getAttribute('aria-expanded')).toBe('false');
                expect(input.hasAttribute('aria-controls')).toBe(false);
                expect(input.hasAttribute('aria-activedescendant')).toBe(false);
            });

            it('should keep the autocomplete id on the panel element', () => {
                openWithActiveOption(fixture);

                expect(overlayContainerElement.querySelector('.kbq-autocomplete-panel')!.id).toBe(
                    fixture.componentInstance.panel().id
                );
            });

            it('should stay collapsed while the attached panel has no options to show', () => {
                fixture.componentInstance.filteredStates = fixture.componentInstance.states = [];
                fixture.detectChanges();

                fixture.componentInstance.trigger().open();
                fixture.detectChanges();

                expect(fixture.componentInstance.trigger().isAttached).toBe(true);
                expect(input.getAttribute('aria-expanded')).toBe('false');
                expect(input.hasAttribute('aria-controls')).toBe(false);
            });

            it('should drop the combobox semantics while the autocomplete is disabled', () => {
                fixture.componentInstance.autocompleteDisabled = true;
                fixture.detectChanges();

                expect(input.hasAttribute('role')).toBe(false);
                expect(input.hasAttribute('aria-expanded')).toBe(false);
                expect(input.hasAttribute('aria-autocomplete')).toBe(false);
            });

            it('should have no axe violations while the panel is closed', async () => {
                await expect(fixture.nativeElement).toHaveNoViolations();
            });

            it('should have no axe violations while the panel is open with an active option', async () => {
                openWithActiveOption(fixture);

                expect(input.hasAttribute('aria-activedescendant')).toBe(true);
                await expect(fixture.nativeElement).toHaveNoViolations();
            });

            it('should have no axe violations in the open panel', async () => {
                openWithActiveOption(fixture);

                expect(overlayContainerElement.querySelector('[role="listbox"]')).not.toBeNull();
                await expect(overlayContainerElement).toHaveNoViolations();
            });
        });

        describe('textarea', () => {
            let fixture: ComponentFixture<AutocompleteOnTextarea>;
            let textarea: HTMLTextAreaElement;

            beforeEach(() => {
                fixture = createComponent(AutocompleteOnTextarea);
                fixture.detectChanges();
                textarea = fixture.debugElement.query(By.css('textarea')).nativeElement;
            });

            it('should keep the native role and still point at the option list and its active option', () => {
                openWithActiveOption(fixture);

                expect(textarea.hasAttribute('role')).toBe(false);
                expect(textarea.hasAttribute('aria-expanded')).toBe(false);
                expect(textarea.getAttribute('aria-autocomplete')).toBe('list');
                expect(getReferencedElement(textarea, 'aria-controls')).toBe(
                    overlayContainerElement.querySelector('[role="listbox"]')
                );
                expect(getReferencedElement(textarea, 'aria-activedescendant')).toBe(
                    overlayContainerElement.querySelector('kbq-option')
                );
            });

            it('should have no axe violations while the panel is open with an active option', async () => {
                openWithActiveOption(fixture);

                expect(textarea.hasAttribute('aria-activedescendant')).toBe(true);
                await expect(fixture.nativeElement).toHaveNoViolations();
            });
        });

        describe('input of another type', () => {
            const createWithType = (type: string): HTMLInputElement => {
                const fixture = createComponent(AutocompleteWithInputType);

                fixture.componentInstance.type = type;
                fixture.detectChanges();

                return fixture.debugElement.query(By.css('input')).nativeElement;
            };

            // ARIA in HTML allows `combobox` on a text input only.
            it.each(['search', 'email', 'tel', 'url'])(
                'should keep the native role of a %s input and still set aria-autocomplete',
                (type) => {
                    const input = createWithType(type);

                    expect(input.hasAttribute('role')).toBe(false);
                    expect(input.hasAttribute('aria-expanded')).toBe(false);
                    expect(input.getAttribute('aria-autocomplete')).toBe('list');
                }
            );

            // `spinbutton` does not support `aria-autocomplete`.
            it('should leave a number input without autocomplete semantics', () => {
                const input = createWithType('number');

                expect(input.hasAttribute('role')).toBe(false);
                expect(input.hasAttribute('aria-expanded')).toBe(false);
                expect(input.hasAttribute('aria-autocomplete')).toBe(false);
            });
        });

        describe('option list name', () => {
            let fixture: ComponentFixture<AutocompleteWithFieldName>;

            /** Renders the host as configured, opens the panel and returns the option list. */
            const openListbox = (): Element => {
                fixture.detectChanges();
                fixture.componentInstance.trigger().open();
                fixture.detectChanges();

                return overlayContainerElement.querySelector('[role="listbox"]')!;
            };

            beforeEach(() => {
                fixture = createComponent(AutocompleteWithFieldName);
            });

            it('should take the placeholder of a field without a label', () => {
                fixture.componentInstance.placeholder = 'State';

                const listbox = openListbox();

                expect(listbox.getAttribute('aria-label')).toBe('State');
                expect(listbox.hasAttribute('aria-labelledby')).toBe(false);
            });

            it('should take the form-field label over the placeholder', () => {
                fixture.componentInstance.label = 'State';
                fixture.componentInstance.placeholder = 'Choose a state';

                const listbox = openListbox();

                expect(getReferencedElement(listbox, 'aria-labelledby')).toBe(
                    fixture.debugElement.query(By.css('label')).nativeElement
                );
                expect(listbox.hasAttribute('aria-label')).toBe(false);
            });

            it('should take the aria-label of the field over its label', () => {
                fixture.componentInstance.label = 'State';
                fixture.componentInstance.ariaLabel = 'US state';

                const listbox = openListbox();

                expect(listbox.getAttribute('aria-label')).toBe('US state');
                expect(listbox.hasAttribute('aria-labelledby')).toBe(false);
            });

            it('should take the aria-labelledby of the field over its aria-label', () => {
                fixture.componentInstance.ariaLabel = 'US state';
                fixture.componentInstance.ariaLabelledby = 'state-caption';

                const listbox = openListbox();

                expect(listbox.getAttribute('aria-labelledby')).toBe('state-caption');
                expect(listbox.hasAttribute('aria-label')).toBe(false);
            });

            it('should have no axe violations in the open panel of a field named by its label', async () => {
                fixture.componentInstance.label = 'State';

                openListbox();

                await expect(overlayContainerElement).toHaveNoViolations();
            });
        });

        describe('option list name without a label to reference', () => {
            let fixture: ComponentFixture<AutocompleteWithPlainLabel>;

            const openListbox = (): Element => {
                fixture.detectChanges();
                fixture.componentInstance.trigger().open();
                fixture.detectChanges();

                return overlayContainerElement.querySelector('[role="listbox"]')!;
            };

            beforeEach(() => {
                fixture = createComponent(AutocompleteWithPlainLabel);
            });

            it('should take the text of a label without an id', () => {
                fixture.componentInstance.label = 'State';

                const listbox = openListbox();

                expect(listbox.getAttribute('aria-label')).toBe('State');
                expect(listbox.hasAttribute('aria-labelledby')).toBe(false);
            });

            it('should take the title of a field whose label has no text', () => {
                fixture.componentInstance.title = 'State';

                const listbox = openListbox();

                expect(listbox.getAttribute('aria-label')).toBe('State');
                expect(listbox.hasAttribute('aria-labelledby')).toBe(false);
            });

            it('should have no axe violations in the open panel', async () => {
                fixture.componentInstance.label = 'State';

                openListbox();

                await expect(overlayContainerElement).toHaveNoViolations();
            });
        });
    });

    describe('kbqAutocompleteRelativeToCaret', () => {
        let fixture: ComponentFixture<CaretAutocomplete>;
        let input: HTMLInputElement;

        const getPane = () => overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

        beforeEach(() => {
            fixture = createComponent(CaretAutocomplete);
            fixture.detectChanges();
            input = fixture.debugElement.query(By.css('input')).nativeElement;
        });

        it('should position the panel from the caret instead of the field', () => {
            typeInElement('al', input);
            fixture.detectChanges();

            expect(fixture.componentInstance.trigger()['positionStrategy']!._origin).toEqual(
                expect.objectContaining({
                    x: expect.any(Number),
                    y: expect.any(Number),
                    width: 0,
                    height: expect.any(Number)
                })
            );
        });

        it('should size the panel to its options without applying panelMinWidth', () => {
            fixture.componentInstance.panelMinWidth = 300;
            fixture.detectChanges();

            typeInElement('al', input);
            fixture.detectChanges();

            expect(getPane().style.width).toBe('');
            expect(getPane().style.minWidth).toBe('0px');
        });

        it('should still apply an explicit panelWidth', () => {
            fixture.componentInstance.panelWidth = 400;
            fixture.detectChanges();

            typeInElement('al', input);
            fixture.detectChanges();

            expect(getPane().style.width).toBe('400px');
        });

        it('should position the panel again when the caret moves', () => {
            typeInElement('al', input);
            fixture.detectChanges();

            const updatePosition = vi.spyOn(fixture.componentInstance.trigger()['overlayRef']!, 'updatePosition');

            dispatchFakeEvent(input, 'keyup');

            expect(updatePosition).toHaveBeenCalled();
        });

        it('should stop following the caret once the panel is closed', () => {
            typeInElement('al', input);
            fixture.detectChanges();

            const updatePosition = vi.spyOn(fixture.componentInstance.trigger()['overlayRef']!, 'updatePosition');

            fixture.componentInstance.trigger().closePanel();
            dispatchFakeEvent(input, 'keyup');

            expect(updatePosition).not.toHaveBeenCalled();
        });

        it('should measure the caret again whenever the panel is positioned', async () => {
            vi.useFakeTimers();

            typeInElement('al', input);
            fixture.detectChanges();

            const origin = fixture.componentInstance.trigger()['positionStrategy']!._origin as { x: number };

            input.getBoundingClientRect = () => ({ left: 10, top: 20, width: 200, height: 32 }) as DOMRect;
            await vi.advanceTimersByTimeAsync(0);

            const before = origin.x;

            // The page scrolled, or the layout moved the field: nothing about the caret itself changed.
            input.getBoundingClientRect = () => ({ left: 70, top: 20, width: 200, height: 32 }) as DOMRect;
            await vi.advanceTimersByTimeAsync(0);

            expect(origin.x - before).toBe(60);
        });

        it('should let a panel opened from the caret end at the caret when it does not fit after it', () => {
            typeInElement('al', input);
            fixture.detectChanges();

            const positions = fixture.componentInstance.trigger()['positionStrategy']!._preferredPositions;

            expect(positions.map(({ overlayX, overlayY }) => `${overlayY}-${overlayX}`)).toEqual([
                'top-start',
                'bottom-start',
                'top-end',
                'bottom-end'
            ]);
        });
    });

    describe('kbqAutocompleteTextMode', () => {
        let fixture: ComponentFixture<TextModeAutocomplete>;
        let component: TextModeAutocomplete;
        let textarea: HTMLTextAreaElement;

        /** Puts `value` into the field with the caret at `caret`, as typing it would. */
        const typeAt = (value: string, caret = value.length) => {
            textarea.focus();
            textarea.value = value;
            textarea.setSelectionRange(caret, caret);
            dispatchFakeEvent(textarea, 'input');
            fixture.detectChanges();
            fixture.detectChanges();
        };

        const getOptions = () => overlayContainerElement.querySelectorAll<HTMLElement>('kbq-option');

        const getHint = (): HTMLElement | null => fixture.nativeElement.querySelector('.kbq-autocomplete-inline-hint');

        beforeEach(() => {
            fixture = createComponent(TextModeAutocomplete);
            component = fixture.componentInstance;
            fixture.detectChanges();
            textarea = fixture.debugElement.query(By.css('textarea')).nativeElement;
        });

        it('should open the panel for the word before the caret and report it as the query', async () => {
            vi.useFakeTimers();

            typeAt('Длинный тек');
            await vi.advanceTimersByTimeAsync(0);

            expect(component.trigger().panelOpen).toBe(true);
            expect(component.queries.at(-1)).toBe('тек');
            expect(overlayContainerElement.textContent).toContain('текст песни');
        });

        it('should keep the whole text as the form value', async () => {
            vi.useFakeTimers();

            typeAt('Длинный тек');
            await vi.advanceTimersByTimeAsync(0);

            expect(component.textCtrl.value).toBe('Длинный тек');
        });

        it('should not open the panel after whitespace', async () => {
            vi.useFakeTimers();

            typeAt('текст ');
            await vi.advanceTimersByTimeAsync(0);

            expect(component.trigger().panelOpen).toBe(false);
            expect(component.queries).toEqual([]);
        });

        it('should close the panel once the caret leaves the word', async () => {
            vi.useFakeTimers();

            typeAt('тек');
            await vi.advanceTimersByTimeAsync(0);
            typeAt('тек ');
            await vi.advanceTimersByTimeAsync(0);

            expect(component.trigger().panelOpen).toBe(false);
            expect(component.queries.at(-1)).toBeNull();
        });

        it('should replace only the word before the caret with the chosen option', async () => {
            vi.useFakeTimers();

            typeAt('Длинный тек');
            await vi.advanceTimersByTimeAsync(0);

            getOptions()[0].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(textarea.value).toBe('Длинный текст песни');
            expect(component.textCtrl.value).toBe('Длинный текст песни');
            expect(textarea.selectionStart).toBe('Длинный текст песни'.length);
            expect(component.trigger().panelOpen).toBe(false);
            expect(component.queries.at(-1)).toBeNull();
        });

        it('should keep the text after the caret', async () => {
            vi.useFakeTimers();

            typeAt('тек и дальше', 3);
            await vi.advanceTimersByTimeAsync(0);

            getOptions()[0].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(textarea.value).toBe('текст песни и дальше');
        });

        it('should insert what displayWith gives the option, but write the form value as it is', async () => {
            vi.useFakeTimers();

            component.displayWith = (value: string) => value.toUpperCase();
            fixture.detectChanges();

            component.textCtrl.setValue('plain тек');
            await vi.advanceTimersByTimeAsync(0);

            expect(textarea.value).toBe('plain тек');

            typeAt('plain тек');
            await vi.advanceTimersByTimeAsync(0);
            getOptions()[0].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(textarea.value).toBe('plain ТЕКСТ ПЕСНИ');
        });

        it('should not open the panel on ArrowDown', async () => {
            vi.useFakeTimers();

            typeAt('текст ');
            await vi.advanceTimersByTimeAsync(0);

            dispatchKeyboardEvent(textarea, 'keydown', DOWN_ARROW);
            fixture.detectChanges();

            expect(component.trigger().panelOpen).toBe(false);
        });

        it('should choose the active option on Enter without inserting a line break', async () => {
            vi.useFakeTimers();

            typeAt('тек');
            await vi.advanceTimersByTimeAsync(0);

            const event = dispatchKeyboardEvent(textarea, 'keydown', ENTER);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(event.defaultPrevented).toBe(true);
            expect(textarea.value).toBe('текст песни');
        });

        it('should honour kbqAutocompleteMinLength', async () => {
            vi.useFakeTimers();

            component.minLength = 3;
            fixture.detectChanges();

            typeAt('те');
            await vi.advanceTimersByTimeAsync(0);

            expect(component.trigger().panelOpen).toBe(false);

            typeAt('тек');
            await vi.advanceTimersByTimeAsync(0);

            expect(component.trigger().panelOpen).toBe(true);
        });

        describe('with triggers', () => {
            beforeEach(() => {
                component.triggers = ['/'];
                fixture.detectChanges();
            });

            it('should open right after the trigger', async () => {
                vi.useFakeTimers();

                typeAt('hello /');
                await vi.advanceTimersByTimeAsync(0);

                expect(component.trigger().panelOpen).toBe(true);
                expect(component.queries.at(-1)).toBe('');
                expect(component.triggersSeen.at(-1)).toBe('/');
            });

            it('should replace the query together with the trigger', async () => {
                vi.useFakeTimers();

                typeAt('hello /bo');
                await vi.advanceTimersByTimeAsync(0);

                getOptions()[0].click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                expect(textarea.value).toBe('hello /bold');
            });

            it('should not treat a plain word as a query', async () => {
                vi.useFakeTimers();

                typeAt('тек');
                await vi.advanceTimersByTimeAsync(0);

                expect(component.trigger().panelOpen).toBe(false);
            });
        });

        it('should leave Shift with an arrow to selecting text', async () => {
            vi.useFakeTimers();

            typeAt('тек');
            await vi.advanceTimersByTimeAsync(0);

            const event = createKeyboardEvent('keydown', DOWN_ARROW);

            Object.defineProperty(event, 'shiftKey', { value: true });
            dispatchEvent(textarea, event);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(event.defaultPrevented).toBe(false);
            expect(component.trigger().activeOption).toBe(component.trigger().autocomplete().options.first);
            expect(textarea.value).toBe('тек');
        });

        it('should not select an option that becomes active once the options arrive', async () => {
            vi.useFakeTimers();

            typeAt('тек');
            await vi.advanceTimersByTimeAsync(0);

            const { options } = component.trigger().autocomplete();

            expect(component.trigger().panelOpen).toBe(true);
            expect(component.trigger().activeOption).toBeTruthy();
            expect(options.some(({ selected }) => selected)).toBe(false);
        });

        it('should insert an option at the caret when the panel was opened without a query', async () => {
            vi.useFakeTimers();

            component.showAllOptions.set(true);
            typeAt('Tags: ');
            await vi.advanceTimersByTimeAsync(0);

            component.trigger().open();
            fixture.detectChanges();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            getOptions()[0].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(textarea.value).toBe('Tags: текст песни');
            expect(component.textCtrl.value).toBe('Tags: текст песни');
        });

        it('should drop the query and the hint of a text the form replaced', async () => {
            vi.useFakeTimers();

            typeAt('Длинный тек');
            await vi.advanceTimersByTimeAsync(0);

            component.textCtrl.setValue('');
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(component.trigger().panelOpen).toBe(false);
            expect(component.queries.at(-1)).toBeNull();
            expect(getHint()!.hidden).toBe(true);

            const event = dispatchKeyboardEvent(textarea, 'keydown', TAB);

            expect(event.defaultPrevented).toBe(false);
            expect(textarea.value).toBe('');
        });

        it('should not accept the hint of a text that changed without an input event', async () => {
            vi.useFakeTimers();

            typeAt('Длинный тек');
            await vi.advanceTimersByTimeAsync(0);

            textarea.value = 'Длинный';

            const event = dispatchKeyboardEvent(textarea, 'keydown', TAB);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(event.defaultPrevented).toBe(false);
            expect(textarea.value).toBe('Длинный');
            expect(component.trigger().panelOpen).toBe(false);
        });

        it('should drop the hint once text mode is switched off', async () => {
            vi.useFakeTimers();

            typeAt('Длинный тек');
            await vi.advanceTimersByTimeAsync(0);

            component.textMode = false;
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(getHint()!.hidden).toBe(true);

            const event = dispatchKeyboardEvent(textarea, 'keydown', TAB);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(event.defaultPrevented).toBe(false);
            expect(textarea.value).toBe('Длинный тек');
        });

        describe('inline hint', () => {
            afterEach(() => vi.restoreAllMocks());

            it('should not offer a hint that the field lays out on another row', async () => {
                vi.useFakeTimers();

                vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
                    // The hint wraps to the row after the typed word, where accepting it would not continue the word.
                    const top = this.classList.contains('kbq-autocomplete-inline-hint__hint') ? 40 : 20;

                    return [{ top, left: 0 }] as unknown as DOMRectList;
                });

                typeAt('Длинный тек');
                await vi.advanceTimersByTimeAsync(0);

                expect(getHint()!.hidden).toBe(true);

                const event = dispatchKeyboardEvent(textarea, 'keydown', TAB);

                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                expect(event.defaultPrevented).toBe(false);
                expect(textarea.value).toBe('Длинный тек');
            });

            it('should draw the rest of the active option after the caret', async () => {
                vi.useFakeTimers();

                typeAt('Длинный тек');
                await vi.advanceTimersByTimeAsync(0);

                const hint = getHint()!;

                expect(hint.hidden).toBe(false);
                expect(hint.querySelector('.kbq-autocomplete-inline-hint__hint')!.textContent).toBe('ст песни');
            });

            it('should accept the hint with Tab', async () => {
                vi.useFakeTimers();

                typeAt('Длинный тек');
                await vi.advanceTimersByTimeAsync(0);

                const event = dispatchKeyboardEvent(textarea, 'keydown', TAB);

                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                expect(event.defaultPrevented).toBe(true);
                expect(textarea.value).toBe('Длинный текст песни');
                expect(getHint()!.hidden).toBe(true);
            });

            it('should accept the hint with ArrowRight', async () => {
                vi.useFakeTimers();

                typeAt('тек');
                await vi.advanceTimersByTimeAsync(0);

                dispatchKeyboardEvent(textarea, 'keydown', RIGHT_ARROW);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                expect(textarea.value).toBe('текст песни');
            });

            it('should leave Tab alone when there is no hint', async () => {
                vi.useFakeTimers();

                component.inlineHint = false;
                fixture.detectChanges();

                typeAt('тек');
                await vi.advanceTimersByTimeAsync(0);

                const event = dispatchKeyboardEvent(textarea, 'keydown', TAB);

                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                expect(event.defaultPrevented).toBe(false);
                expect(textarea.value).toBe('тек');
            });

            it('should not draw a hint when text follows the caret on its line', async () => {
                vi.useFakeTimers();

                typeAt('тек дальше', 3);
                await vi.advanceTimersByTimeAsync(0);

                expect(getHint()?.hidden ?? true).toBe(true);
            });

            it('should not draw a hint for an option that does not continue the query', async () => {
                vi.useFakeTimers();

                typeAt('стур');
                await vi.advanceTimersByTimeAsync(0);

                expect(component.trigger().panelOpen).toBe(true);
                expect(getHint()?.hidden ?? true).toBe(true);
            });

            it('should not draw a hint when it is disabled', async () => {
                vi.useFakeTimers();

                component.inlineHint = false;
                fixture.detectChanges();

                typeAt('тек');
                await vi.advanceTimersByTimeAsync(0);

                expect(getHint()).toBeNull();
            });
        });

        describe('accessibility', () => {
            it('should describe the completion without a role or aria-expanded', () => {
                expect(textarea.getAttribute('aria-autocomplete')).toBe('both');
                expect(textarea.hasAttribute('role')).toBe(false);
                expect(textarea.hasAttribute('aria-expanded')).toBe(false);

                component.inlineHint = false;
                fixture.detectChanges();

                expect(textarea.getAttribute('aria-autocomplete')).toBe('list');
            });

            it('should point at the option list and its active option while the panel is open', async () => {
                vi.useFakeTimers();

                expect(textarea.hasAttribute('aria-controls')).toBe(false);

                typeAt('тек');
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                const listbox = overlayContainerElement.querySelector('[role="listbox"]')!;

                expect(textarea.getAttribute('aria-controls')).toBe(listbox.id);
                expect(textarea.getAttribute('aria-activedescendant')).toBe(getOptions()[0].id);

                component.trigger().closePanel();
                fixture.detectChanges();

                expect(textarea.hasAttribute('aria-controls')).toBe(false);
                expect(textarea.hasAttribute('aria-activedescendant')).toBe(false);
            });

            it('should have no accessibility violations', async () => {
                typeAt('тек');

                await expect(fixture.nativeElement).toHaveNoViolations();
            });
        });
    });

    describe('kbqAutocompleteTextMode in a view checked on push', () => {
        let fixture: ComponentFixture<TextFieldOnPushHost>;
        let textarea: HTMLTextAreaElement;

        const typeText = async (value: string) => {
            textarea.focus();
            textarea.value = value;
            textarea.setSelectionRange(value.length, value.length);
            dispatchFakeEvent(textarea, 'input');
            fixture.detectChanges();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();
        };

        beforeEach(() => {
            fixture = createComponent(TextFieldOnPushHost);
            fixture.detectChanges();
            textarea = fixture.debugElement.query(By.css('textarea')).nativeElement;
        });

        it('should announce the option that takes the place of the active one', async () => {
            vi.useFakeTimers();

            await typeText('тек');
            await typeText('тект');

            const options = overlayContainerElement.querySelectorAll('kbq-option');

            expect(options).toHaveLength(1);
            expect(textarea.getAttribute('aria-activedescendant')).toBe(options[0].id);
        });
    });

    describe('kbqAutocompleteTextMode in a field without a text selection', () => {
        it('should report the chosen option to the form', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(TextModeEmailAutocomplete);

            fixture.detectChanges();
            // Lets the initial value of the form land before typing.
            await vi.advanceTimersByTimeAsync(0);

            const input: HTMLInputElement = fixture.debugElement.query(By.css('input')).nativeElement;

            typeInElement('jo', input);
            fixture.detectChanges();

            expect(input.selectionStart).toBeNull();

            fixture.componentInstance.trigger().open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            overlayContainerElement.querySelector<HTMLElement>('kbq-option')!.click();

            expect(fixture.componentInstance.ctrl.value).toBe('john@x.io');

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toBe('john@x.io');
            expect(fixture.componentInstance.ctrl.value).toBe('john@x.io');
        });
    });

    describe('in a view checked on push', () => {
        it('should expose the panel state when it is opened and closed from code', () => {
            const fixture = createComponent(InputOnPushHost);

            fixture.detectChanges();

            const input: HTMLInputElement = fixture.debugElement.query(By.css('input')).nativeElement;
            const trigger = fixture.componentInstance.field().trigger();

            trigger.open();
            fixture.detectChanges();

            expect(input.getAttribute('aria-expanded')).toBe('true');
            expect(input.getAttribute('aria-controls')).toBe(
                overlayContainerElement.querySelector('[role="listbox"]')!.id
            );

            trigger.closePanel();
            fixture.detectChanges();

            expect(input.getAttribute('aria-expanded')).toBe('false');
            expect(input.hasAttribute('aria-controls')).toBe(false);
        });
    });

    describe('overlay layer', () => {
        it('should render the panel of an input inside the element into its overlay layer', () => {
            const fixture = createComponent(AutocompleteInOverlayLayer);

            fixture.detectChanges();
            dispatchFakeEvent(fixture.debugElement.query(By.css('input')).nativeElement, 'focusin');
            fixture.detectChanges();

            const overlayHost = fixture.componentInstance
                .autocomplete()
                .panel()
                .nativeElement.closest('.cdk-overlay-pane').parentElement;

            expect(overlayHost.parentElement).toBe(
                fixture.nativeElement.querySelector('[kbqOverlayLayer] > .kbq-overlay-layer')
            );
        });
    });

    // The modal yields Escape only to a control that consumed it to close a popup of its own.
    describe('inside a modal', () => {
        it('should close the panel on escape, and the modal once the panel is closed', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(AutocompleteInModalHost);
            const modalClosing = vi.fn();

            fixture.detectChanges();
            fixture.componentInstance.open().beforeClose.subscribe(modalClosing);
            await vi.advanceTimersByTimeAsync(MODAL_ANIMATE_DURATION);

            const input = overlayContainerElement.querySelector<HTMLInputElement>('input')!;
            const pressEscape = async () => {
                dispatchKeyboardEvent(input, 'keydown', ESCAPE);
                await vi.runOnlyPendingTimersAsync();
            };

            dispatchFakeEvent(input, 'focusin');
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('.kbq-autocomplete-panel')).not.toBeNull();

            await pressEscape();

            expect(overlayContainerElement.querySelector('.kbq-autocomplete-panel')).toBeNull();
            expect(modalClosing).not.toHaveBeenCalled();

            await pressEscape();

            expect(modalClosing).toHaveBeenCalledTimes(1);
        });
    });

    describe('called from an effect', () => {
        let fixture: ComponentFixture<AutocompleteDrivenByEffects>;
        let trigger: KbqAutocompleteTrigger;

        const settle = async (): Promise<void> => {
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        beforeEach(async () => {
            vi.useFakeTimers();

            fixture = createComponent(AutocompleteDrivenByEffects);
            await settle();
            trigger = fixture.componentInstance.trigger();
        });

        it('should not make an effect that opens it run again when the user closes it', async () => {
            fixture.componentInstance.wantOpen.set(true);
            await settle();

            expect(trigger.panelOpen).toBe(true);

            dispatchKeyboardEvent(document.body, 'keydown', ESCAPE);
            await settle();

            expect(trigger.panelOpen).toBe(false);
            expect(fixture.componentInstance.runs.open).toBe(1);
        });

        it('should stay openable when an effect closes it on an options change', async () => {
            fixture.componentInstance.closeOnOptionsChange.set(true);
            await settle();

            dispatchFakeEvent(fixture.debugElement.query(By.css('input')).nativeElement, 'focusin');
            await settle();

            expect(trigger.panelOpen).toBe(true);
            expect(fixture.componentInstance.runs.close).toBe(1);
        });
    });
});

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field [style.width.px]="width">
            <input
                kbqInput
                placeholder="State"
                [kbqAutocomplete]="auto"
                [kbqAutocompleteDisabled]="autocompleteDisabled"
                [formControl]="stateCtrl"
            />
        </kbq-form-field>

        <kbq-autocomplete
            #auto="kbqAutocomplete"
            class="class-one class-two"
            [displayWith]="displayWith"
            [panelMaxWidth]="panelMaxWidth"
            [panelMinWidth]="panelMinWidth"
            [panelWidth]="panelWidth"
            (opened)="openedSpy()"
            (closed)="closedSpy()"
        >
            @for (state of filteredStates; track state) {
                <kbq-option [value]="state" [style.height.px]="kbqOptionWidth">
                    <span>{{ state.code }}: {{ state.name }}</span>
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class SimpleAutocomplete implements OnDestroy {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);
    readonly panel = viewChild.required(KbqAutocomplete);
    readonly formField = viewChild.required(KbqFormField);
    readonly options = viewChildren(KbqOption);

    stateCtrl = new UntypedFormControl();
    filteredStates: any[];
    valueSub: Subscription;
    width: number;
    panelWidth: KbqPanelWidth | undefined;
    panelMinWidth: number = KBQ_PANEL_DEFAULT_MIN_WIDTH;
    panelMaxWidth: KbqPanelMaxWidth = null;
    kbqOptionWidth: number;
    autocompleteDisabled = false;
    displayWith: ((value: any) => string) | null = this.displayFn;
    openedSpy = vi.fn();
    closedSpy = vi.fn();
    states = [
        { code: 'AL', name: 'Alabama' },
        { code: 'CA', name: 'California' },
        { code: 'FL', name: 'Florida' },
        { code: 'KS', name: 'Kansas' },
        { code: 'MA', name: 'Massachusetts' },
        { code: 'NY', name: 'New York' },
        { code: 'OR', name: 'Oregon' },
        { code: 'PA', name: 'Pennsylvania' },
        { code: 'TN', name: 'Tennessee' },
        { code: 'VA', name: 'Virginia' },
        { code: 'WY', name: 'Wyoming' }
    ];

    constructor() {
        this.filteredStates = this.states;
        this.valueSub = this.stateCtrl.valueChanges.subscribe((val) => {
            this.filteredStates = val ? this.states.filter((s) => s.name.match(new RegExp(val, 'gi'))) : this.states;
        });
    }

    ngOnDestroy() {
        this.valueSub.unsubscribe();
    }

    displayFn(value: any): string {
        return value ? value.name : value;
    }
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field [style.width.px]="width">
            <input
                kbqInput
                placeholder="State"
                [kbqAutocomplete]="auto"
                [kbqAutocompleteDisabled]="autocompleteDisabled"
                [formControl]="stateCtrl"
            />
        </kbq-form-field>

        <kbq-autocomplete
            #auto="kbqAutocomplete"
            class="class-one class-two"
            [displayWith]="displayWith"
            (opened)="openedSpy()"
            (closed)="closedSpy()"
        >
            @for (state of filteredStates; track state) {
                <kbq-option [value]="state" [style.height.px]="kbqOptionWidth">
                    <span>{{ state.code }}: {{ state.name }}</span>
                </kbq-option>
            }
        </kbq-autocomplete>
    `,
    styles: ``,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.ShadowDom
})
class TestShadowDomAutocomplete implements OnDestroy {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);
    readonly panel = viewChild.required(KbqAutocomplete);
    readonly formField = viewChild.required(KbqFormField);
    readonly options = viewChildren(KbqOption);

    stateCtrl = new UntypedFormControl();
    filteredStates: any[];
    valueSub: Subscription;
    width: number;
    kbqOptionWidth: number;
    autocompleteDisabled = false;
    displayWith: ((value: any) => string) | null = this.displayFn;
    openedSpy = vi.fn();
    closedSpy = vi.fn();
    states = [
        { code: 'AL', name: 'Alabama' },
        { code: 'CA', name: 'California' },
        { code: 'FL', name: 'Florida' },
        { code: 'KS', name: 'Kansas' },
        { code: 'MA', name: 'Massachusetts' },
        { code: 'NY', name: 'New York' },
        { code: 'OR', name: 'Oregon' },
        { code: 'PA', name: 'Pennsylvania' },
        { code: 'TN', name: 'Tennessee' },
        { code: 'VA', name: 'Virginia' },
        { code: 'WY', name: 'Wyoming' }
    ];

    constructor() {
        this.filteredStates = this.states;
        this.valueSub = this.stateCtrl.valueChanges.subscribe((val) => {
            this.filteredStates = val ? this.states.filter((s) => s.name.match(new RegExp(val, 'gi'))) : this.states;
        });
    }

    ngOnDestroy() {
        this.valueSub.unsubscribe();
    }

    displayFn(value: any): string {
        return value ? value.name : value;
    }
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        ReactiveFormsModule,
        AsyncPipe
    ],
    template: `
        @if (isVisible) {
            <kbq-form-field>
                <input kbqInput placeholder="Choose" [kbqAutocomplete]="auto" [formControl]="optionCtrl" />
            </kbq-form-field>
        }

        <kbq-autocomplete #auto="kbqAutocomplete">
            @for (option of filteredOptions | async; track option) {
                <kbq-option [value]="option">
                    {{ option }}
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class NgIfAutocomplete {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);
    readonly kbqOptions = viewChildren(KbqOption);

    optionCtrl = new UntypedFormControl();
    filteredOptions: Observable<any>;
    isVisible = true;
    options = ['One', 'Two', 'Three'];

    constructor() {
        this.filteredOptions = this.optionCtrl.valueChanges.pipe(
            startWith(null),
            map((val: string) => {
                return val ? this.options.filter((option) => new RegExp(val, 'gi').test(option)) : this.options.slice();
            })
        );
    }
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput placeholder="State" [kbqAutocomplete]="auto" (input)="onInput($event.target?.value)" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete">
            @for (state of filteredStates; track state) {
                <kbq-option [value]="state">
                    <span>{{ state }}</span>
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithoutForms {
    filteredStates: any[];
    states = ['Alabama', 'California', 'Florida'];

    constructor() {
        this.filteredStates = this.states.slice();
    }

    onInput(value: any) {
        this.filteredStates = this.states.filter((s) => new RegExp(value, 'gi').test(s));
    }
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <input
                kbqInput
                placeholder="State"
                [kbqAutocomplete]="auto"
                [(ngModel)]="selectedState"
                (ngModelChange)="onInput($event)"
            />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete">
            @for (state of filteredStates; track state) {
                <kbq-option [value]="state">
                    <span>{{ state }}</span>
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithNgModel {
    filteredStates: any[];
    selectedState: string;
    states = ['New York', 'Washington', 'Oregon'];

    constructor() {
        this.filteredStates = this.states.slice();
    }

    onInput(value: any) {
        this.filteredStates = this.states.filter((s) => new RegExp(value, 'gi').test(s));
    }
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput placeholder="Number" [kbqAutocomplete]="auto" [(ngModel)]="selectedNumber" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete">
            @for (number of numbers; track number) {
                <kbq-option [value]="number">
                    <span>{{ number }}</span>
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithNumbers {
    selectedNumber: number;
    numbers = [0, 1, 2];
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <input type="text" kbqInput [kbqAutocomplete]="auto" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete">
            @for (option of options(); track option) {
                <kbq-option [value]="option">
                    {{ option }}
                </kbq-option>
            }
        </kbq-autocomplete>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class AutocompleteWithOnPushDelay implements OnInit {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    readonly options = signal<string[]>([]);

    ngOnInit() {
        setTimeout(() => this.options.set(['One']), 1000);
    }
}

@Component({
    imports: [
        KbqAutocompleteModule,
        ReactiveFormsModule,
        AsyncPipe
    ],
    template: `
        <input placeholder="Choose" [kbqAutocomplete]="auto" [formControl]="optionCtrl" />

        <kbq-autocomplete #auto="kbqAutocomplete">
            @for (option of filteredOptions | async; track option) {
                <kbq-option [value]="option">
                    {{ option }}
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithNativeInput {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);
    readonly kbqOptions = viewChildren(KbqOption);

    optionCtrl = new UntypedFormControl();
    filteredOptions: Observable<any>;
    options = ['En', 'To', 'Tre', 'Fire', 'Fem'];

    constructor() {
        this.filteredOptions = this.optionCtrl.valueChanges.pipe(
            startWith(null),
            map((val: string) => {
                return val ? this.options.filter((option) => new RegExp(val, 'gi').test(option)) : this.options.slice();
            })
        );
    }
}

@Component({
    imports: [
        KbqAutocompleteModule,
        ReactiveFormsModule
    ],
    template: `
        <input placeholder="Choose" [kbqAutocomplete]="auto" [formControl]="control" />
    `
})
class AutocompleteWithoutPanel {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    control = new UntypedFormControl();
}

@Component({
    imports: [
        KbqAutocompleteModule,
        KbqFormFieldModule,
        KbqInputModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList="kbqTagList">
                @for (tag of tags; track tag) {
                    <kbq-tag [value]="tag">{{ tag }}</kbq-tag>
                }
                <input kbqInput [kbqTagInputFor]="tagList" [kbqAutocomplete]="autocomplete" />
            </kbq-tag-list>
        </kbq-form-field>

        <kbq-autocomplete #autocomplete="kbqAutocomplete">
            <kbq-option value="Delta">Delta</kbq-option>
        </kbq-autocomplete>
    `
})
class AutocompleteInTagList {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);
    readonly tagList = viewChild.required(KbqTagList);
    readonly input = viewChild.required(KbqInput);

    readonly tags = ['Alpha', 'Beta'];
}

@Component({
    imports: [KbqAutocompleteModule],
    template: `
        <!-- eslint-disable-next-line @angular-eslint/template/no-non-null-assertion -- the panel renders later, which is what the test is about -->
        <input placeholder="Choose" [kbqAutocomplete]="autocomplete()!" />

        @if (panelShown()) {
            <kbq-autocomplete>
                <kbq-option value="One">One</kbq-option>
            </kbq-autocomplete>
        }
    `
})
class AutocompleteRenderedLater {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);
    readonly autocomplete = viewChild(KbqAutocomplete);

    readonly panelShown = signal(false);
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput placeholder="State" [kbqAutocomplete]="auto" [(ngModel)]="selectedState" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete" (optionSelected)="optionSelected($event)">
            @for (state of states; track state) {
                <kbq-option [value]="state">
                    <span>{{ state }}</span>
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithSelectEvent {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);
    readonly autocomplete = viewChild.required(KbqAutocomplete);

    selectedState: string;
    states = ['New York', 'Washington', 'Oregon'];
    optionSelected = vi.fn();
}

@Component({
    imports: [
        KbqAutocompleteModule,
        ReactiveFormsModule
    ],
    template: `
        <input [formControl]="formControl" [kbqAutocomplete]="auto" />
        <kbq-autocomplete #auto="kbqAutocomplete" />
    `
})
class PlainAutocompleteInputWithFormControl {
    formControl = new UntypedFormControl();
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <input type="number" kbqInput [kbqAutocomplete]="auto" [(ngModel)]="selectedValue" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete">
            @for (value of values; track value) {
                <kbq-option [value]="value">
                    {{ value }}
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithNumberInputAndNgModel {
    selectedValue: number;
    values = [1, 2, 3];
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        FormsModule
    ],
    template: `
        <div>
            <kbq-form-field>
                <input
                    kbqInput
                    [kbqAutocomplete]="auto"
                    [kbqAutocompleteConnectedTo]="connectedTo"
                    [(ngModel)]="selectedValue"
                />
            </kbq-form-field>
        </div>

        <div #origin="kbqAutocompleteOrigin" class="origin" kbqAutocompleteOrigin style="margin-top: 50px">
            Connection element
        </div>

        <kbq-autocomplete #auto="kbqAutocomplete">
            @for (value of values; track value) {
                <kbq-option [value]="value">
                    {{ value }}
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithDifferentOrigin {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);
    readonly alternateOrigin = viewChild.required(KbqAutocompleteOrigin);

    selectedValue: string;
    values = ['one', 'two', 'three'];
    connectedTo?: KbqAutocompleteOrigin;
}

@Component({
    imports: [
        KbqAutocompleteModule,
        FormsModule
    ],
    template: `
        <input autocomplete="changed" [kbqAutocomplete]="auto" [(ngModel)]="value" />
        <kbq-autocomplete #auto="kbqAutocomplete" />
    `
})
class AutocompleteWithNativeAutocompleteAttribute {
    value: string;
}

@Component({
    imports: [
        KbqAutocompleteModule
    ],
    template: '<input kbqAutocompleteDisabled [kbqAutocomplete]="null">'
})
class InputWithoutAutocompleteAndDisabled {}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput placeholder="States" [kbqAutocomplete]="auto" [(ngModel)]="selectedState" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete" [autoActiveFirstOption]="autoActiveFirstOption">
            @for (state of states; track state) {
                <kbq-option [value]="state.code" [disabled]="state.disabled">
                    <span>{{ state.name }}</span>
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithDisabledItems {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    autoActiveFirstOption = false;
    selectedState: string;
    states = [
        { code: 'AL', name: 'Alabama', disabled: true },
        { code: 'CA', name: 'California' },
        { code: 'FL', name: 'Florida' },
        { code: 'KS', name: 'Kansas' },
        { code: 'MA', name: 'Massachusetts' },
        { code: 'NY', name: 'New York' },
        { code: 'OR', name: 'Oregon' },
        { code: 'PA', name: 'Pennsylvania' },
        { code: 'TN', name: 'Tennessee' },
        { code: 'VA', name: 'Virginia' },
        { code: 'WY', name: 'Wyoming' }
    ];
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput placeholder="States" [kbqAutocomplete]="auto" [(ngModel)]="selectedState" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete" [openOnFocus]="openOnFocus">
            @for (state of states; track state) {
                <kbq-option [value]="state.code">
                    <span>{{ state.name }}</span>
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithOpenOnFocus {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    openOnFocus = false;
    selectedState: string;
    states = [
        { code: 'AL', name: 'Alabama' },
        { code: 'CA', name: 'California' },
        { code: 'FL', name: 'Florida' },
        { code: 'KS', name: 'Kansas' },
        { code: 'MA', name: 'Massachusetts' },
        { code: 'NY', name: 'New York' },
        { code: 'OR', name: 'Oregon' },
        { code: 'PA', name: 'Pennsylvania' },
        { code: 'TN', name: 'Tennessee' },
        { code: 'VA', name: 'Virginia' },
        { code: 'WY', name: 'Wyoming' }
    ];
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput [kbqAutocomplete]="auto" [kbqAutocompleteOnBlur]="customBlurSpy" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete">
            <kbq-option value="one">one</kbq-option>
        </kbq-autocomplete>
    `
})
class AutocompleteWithCustomOnBlur {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    customBlurSpy: Mock<(event: FocusEvent) => boolean> = vi.fn().mockReturnValue(false);
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput placeholder="States" [kbqAutocomplete]="auto" [(ngModel)]="selectedState" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete" [autoActiveFirstOption]="autoActiveFirstOption">
            @for (state of states; track state) {
                <kbq-option [value]="state.code">
                    <span>{{ state.name }}</span>
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithAutoActiveFirstOption {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    autoActiveFirstOption = true;
    selectedState: string;
    states = [
        { code: 'AL', name: 'Alabama' },
        { code: 'CA', name: 'California' },
        { code: 'FL', name: 'Florida' }
    ];
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput placeholder="States" [kbqAutocomplete]="auto" [(ngModel)]="selectedState" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete" [class]="panelClass()">
            @for (state of states; track state) {
                <kbq-option [value]="state.code">
                    <span>{{ state.name }}</span>
                </kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteWithChangingClass {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    readonly panelClass = signal<string | string[] | Record<string, boolean> | undefined>('class-one');
    selectedState: string;
    states = [
        { code: 'AL', name: 'Alabama' },
        { code: 'CA', name: 'California' }
    ];
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput [kbqAutocomplete]="auto" [kbqAutocompleteRelativeToCaret]="true" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete" [panelMinWidth]="panelMinWidth" [panelWidth]="panelWidth">
            @for (state of states; track state) {
                <kbq-option [value]="state">{{ state }}</kbq-option>
            }
        </kbq-autocomplete>
    `
})
class CaretAutocomplete {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    panelMinWidth: number = KBQ_PANEL_DEFAULT_MIN_WIDTH;
    panelWidth: KbqPanelWidth | undefined;
    readonly states = ['Alabama', 'Alaska', 'California'];
}

const TEXT_OPTIONS = ['текст песни', 'тектоник', 'текстурайзер', '/bold', '/italic'];

@Component({
    imports: [
        KbqFormFieldModule,
        KbqTextareaModule,
        KbqAutocompleteModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-label>Message</kbq-label>
            <textarea
                kbqTextarea
                [canGrow]="false"
                [formControl]="textCtrl"
                [kbqAutocomplete]="auto"
                [kbqAutocompleteInlineHint]="inlineHint"
                [kbqAutocompleteMinLength]="minLength"
                [kbqAutocompleteTextMode]="textMode"
                [kbqAutocompleteTriggers]="triggers"
                (kbqAutocompleteQueryChange)="onQueryChange($event)"
            ></textarea>
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete" [autoActiveFirstOption]="true" [displayWith]="displayWith">
            @for (option of filteredOptions(); track option) {
                <kbq-option [value]="option">{{ option }}</kbq-option>
            }
        </kbq-autocomplete>
    `
})
class TextModeAutocomplete {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    private readonly query = signal<string | null>(null);

    readonly textCtrl = new UntypedFormControl('');
    textMode = true;
    inlineHint = true;
    minLength: number | undefined;
    triggers: string[] = [];
    displayWith: ((value: string) => string) | null = null;
    readonly queries: (string | null)[] = [];
    readonly triggersSeen: (string | null)[] = [];

    /** Whether every option is shown while there is no query, as for a panel opened with `open()`. */
    readonly showAllOptions = signal(false);
    readonly filteredOptions = computed(() => {
        const query = this.query()?.toLocaleLowerCase() ?? (this.showAllOptions() ? '' : undefined);

        return query === undefined ? [] : TEXT_OPTIONS.filter((option) => option.toLocaleLowerCase().includes(query));
    });

    onQueryChange(query: KbqTextQuery | null): void {
        this.queries.push(query?.text ?? null);
        this.triggersSeen.push(query?.trigger ?? null);
        this.query.set(query?.text ?? null);
    }
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqInputModule,
        KbqAutocompleteModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput type="email" kbqAutocompleteTextMode [formControl]="ctrl" [kbqAutocomplete]="auto" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete">
            <kbq-option value="john@x.io">john@x.io</kbq-option>
        </kbq-autocomplete>
    `
})
class TextModeEmailAutocomplete {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    readonly ctrl = new UntypedFormControl('');
}

@Component({
    imports: [
        KbqAutocompleteModule
    ],
    template: `
        <textarea placeholder="State" [kbqAutocomplete]="auto"></textarea>

        <kbq-autocomplete #auto="kbqAutocomplete">
            @for (state of states; track state) {
                <kbq-option [value]="state">{{ state }}</kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteOnTextarea {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    readonly states = ['Alabama', 'California'];
}

@Component({
    imports: [
        KbqAutocompleteModule
    ],
    template: `
        <input placeholder="State" [type]="type" [kbqAutocomplete]="auto" />
        <kbq-autocomplete #auto="kbqAutocomplete" />
    `
})
class AutocompleteWithInputType {
    type: string;
}

@Component({
    imports: [
        KbqInputModule,
        KbqAutocompleteModule
    ],
    template: `
        <span id="state-caption">US state</span>

        <kbq-form-field>
            @if (label) {
                <kbq-label>{{ label }}</kbq-label>
            }
            <input
                kbqInput
                [attr.aria-label]="ariaLabel"
                [attr.aria-labelledby]="ariaLabelledby"
                [placeholder]="placeholder"
                [kbqAutocomplete]="auto"
            />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete">
            <kbq-option value="Alabama">Alabama</kbq-option>
        </kbq-autocomplete>
    `
})
class AutocompleteWithFieldName {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    label = '';
    placeholder = '';
    ariaLabel: string | null = null;
    ariaLabelledby: string | null = null;
}

@Component({
    imports: [
        KbqAutocompleteModule
    ],
    template: `
        <label>
            {{ label }}
            <input [attr.title]="title" [kbqAutocomplete]="auto" />
        </label>

        <kbq-autocomplete #auto="kbqAutocomplete">
            <kbq-option value="Alabama">Alabama</kbq-option>
        </kbq-autocomplete>
    `
})
class AutocompleteWithPlainLabel {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    label = '';
    title: string | null = null;
}

@Component({
    selector: 'text-field-on-push',
    imports: [
        KbqFormFieldModule,
        KbqTextareaModule,
        KbqAutocompleteModule
    ],
    template: `
        <kbq-form-field>
            <kbq-label>Message</kbq-label>
            <textarea
                kbqTextarea
                [canGrow]="false"
                [kbqAutocomplete]="autocomplete()"
                [kbqAutocompleteTextMode]="true"
                (kbqAutocompleteQueryChange)="queryChange.emit($event)"
            ></textarea>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TextFieldOnPush {
    readonly autocomplete = input.required<KbqAutocomplete>();

    readonly queryChange = output<KbqTextQuery | null>();
}

/** Declares the options outside the view of the field, so that nothing else marks that view for check. */
@Component({
    imports: [
        KbqAutocompleteModule,
        TextFieldOnPush
    ],
    template: `
        <text-field-on-push [autocomplete]="auto" (queryChange)="query.set($event?.text ?? null)" />

        <kbq-autocomplete #auto="kbqAutocomplete" [autoActiveFirstOption]="true">
            @for (option of filteredOptions(); track option) {
                <kbq-option [value]="option">{{ option }}</kbq-option>
            }
        </kbq-autocomplete>
    `
})
class TextFieldOnPushHost {
    protected readonly query = signal<string | null>(null);
    protected readonly filteredOptions = computed(() => {
        const query = this.query()?.toLocaleLowerCase();

        return query === undefined ? [] : TEXT_OPTIONS.filter((option) => option.toLocaleLowerCase().includes(query));
    });
}

@Component({
    selector: 'input-on-push',
    imports: [
        KbqFormFieldModule,
        KbqInputModule,
        KbqAutocompleteModule
    ],
    template: `
        <kbq-form-field>
            <input kbqInput aria-label="State" [kbqAutocomplete]="autocomplete()" />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class InputOnPush {
    readonly autocomplete = input.required<KbqAutocomplete>();

    readonly trigger = viewChild.required(KbqAutocompleteTrigger);
}

/** Declares the panel outside the view of the field, so that nothing the panel does marks that view for check. */
@Component({
    imports: [
        KbqAutocompleteModule,
        InputOnPush
    ],
    template: `
        <input-on-push [autocomplete]="auto" />

        <kbq-autocomplete #auto="kbqAutocomplete">
            <kbq-option value="Alabama">Alabama</kbq-option>
            <kbq-option value="California">California</kbq-option>
        </kbq-autocomplete>
    `
})
class InputOnPushHost {
    readonly field = viewChild.required(InputOnPush);
}

@Component({
    imports: [KbqInputModule, KbqAutocompleteModule, KbqOverlayLayer],
    template: `
        <div kbqOverlayLayer>
            <kbq-form-field>
                <input kbqInput placeholder="State" [kbqAutocomplete]="auto" />
            </kbq-form-field>

            <kbq-autocomplete #auto="kbqAutocomplete">
                <kbq-option value="Alabama">Alabama</kbq-option>
            </kbq-autocomplete>
        </div>
    `
})
class AutocompleteInOverlayLayer {
    readonly autocomplete = viewChild.required(KbqAutocomplete);
}

@Component({
    imports: [KbqInputModule, KbqAutocompleteModule],
    template: `
        <kbq-form-field>
            <input kbqInput placeholder="State" [kbqAutocomplete]="auto" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete">
            <kbq-option value="Alabama">Alabama</kbq-option>
        </kbq-autocomplete>
    `
})
class AutocompleteInModalContent {}

@Component({ template: '' })
class AutocompleteInModalHost {
    private readonly modalService = inject(KbqModalService);

    open() {
        return this.modalService.open({ kbqComponent: AutocompleteInModalContent });
    }
}

@Component({
    imports: [KbqInputModule, KbqAutocompleteModule],
    template: `
        <kbq-form-field>
            <input kbqInput placeholder="State" [kbqAutocomplete]="auto" />
        </kbq-form-field>

        <kbq-autocomplete #auto="kbqAutocomplete">
            @for (state of states(); track state) {
                <kbq-option [value]="state">{{ state }}</kbq-option>
            }
        </kbq-autocomplete>
    `
})
class AutocompleteDrivenByEffects {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    readonly states = signal(['Alabama', 'California']);
    readonly wantOpen = signal(false);
    readonly closeOnOptionsChange = signal(false);
    readonly runs = { open: 0, close: 0 };

    constructor() {
        effect(() => {
            if (!this.wantOpen()) return;

            this.runs.open++;
            this.trigger().open();
        });

        effect(() => {
            this.states();

            if (!this.closeOnOptionsChange()) return;

            this.runs.close++;
            this.trigger().closePanel();
        });
    }
}
