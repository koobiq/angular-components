import { Directionality } from '@angular/cdk/bidi';
import {
    BACKSPACE,
    DELETE,
    DOWN_ARROW,
    END,
    ENTER,
    ESCAPE,
    HOME,
    LEFT_ARROW,
    ONE,
    RIGHT_ARROW,
    SPACE,
    UP_ARROW
} from '@angular/cdk/keycodes';
import { OverlayContainer } from '@angular/cdk/overlay';
import {
    ChangeDetectionStrategy,
    Component,
    effect,
    type FactoryProvider,
    inject as inject_1,
    input,
    LOCALE_ID,
    type Provider,
    signal,
    type Type,
    type ValueProvider,
    viewChild,
    viewChildren
} from '@angular/core';
import { type ComponentFixture, inject, TestBed } from '@angular/core/testing';
import {
    type AsyncValidatorFn,
    FormControl,
    type FormControlStatus,
    FormGroup,
    FormsModule,
    NgModel,
    ReactiveFormsModule,
    UntypedFormControl,
    type ValidationErrors,
    Validators
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import { BrowserDynamicTestingModule } from '@angular/platform-browser-dynamic/testing';
import { DateTime } from 'luxon';
import { map, type Observable, timer } from 'rxjs';
import type { MockInstance } from 'vitest';
import {
    KBQ_LUXON_DATE_FORMATS,
    KbqLuxonDateModule,
    LuxonDateAdapter,
    LuxonDateModule
} from '@koobiq/angular-luxon-adapter/adapter';
import { KbqMomentDateModule } from '@koobiq/angular-moment-adapter/adapter';
import {
    createKeyboardEvent,
    DateAdapter,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    ErrorStateMatcher,
    KBQ_DATE_FORMATS,
    KBQ_DATE_LOCALE,
    KBQ_LOCALE_SERVICE,
    KbqDateTimezoneService,
    kbqErrorStateMatcherProvider,
    kbqLocaleIDProvider,
    kbqLocaleServiceProvider,
    KbqOverlayLayer,
    ShowOnControlDirtyErrorStateMatcher,
    ShowOnFormSubmitErrorStateMatcher
} from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqModalModule, KbqModalService } from '@koobiq/components/modal';
import { KbqDatepicker } from './datepicker.component';
import {
    KBQ_DATEPICKER_LOCALE_CONFIGURATION,
    KbqDatepickerInput,
    type KbqDatepickerInputEvent,
    kbqDatepickerLocaleConfigurationProvider
} from './datepicker-input.directive';
import { KbqDatepickerToggleIconComponent } from './datepicker-toggle.component';
import { KbqDatepickerModule } from './index';

// The modal's own animation timeout, which is internal to its entry point.
const MODAL_ANIMATE_DURATION = 300;

const getDatepickerInputElement = (fixture: ComponentFixture<unknown>): HTMLInputElement =>
    fixture.debugElement.query(By.directive(KbqDatepickerInput)).nativeElement;

const getDatepickerNgModel = (fixture: ComponentFixture<unknown>): NgModel =>
    fixture.debugElement.query(By.directive(KbqDatepickerInput)).injector.get(NgModel);

/** Drives the masking engine the way a keystroke does. Call with fake timers. */
const typeIntoDatepickerInput = async (fixture: ComponentFixture<unknown>, value: string) => {
    const inputElement = getDatepickerInputElement(fixture);

    inputElement.value = value;
    dispatchKeyboardEvent(inputElement, 'keydown', ONE);
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
    await vi.runOnlyPendingTimersAsync();
    fixture.detectChanges();
};

/** A printable key the way a browser delivers it: unless the keydown is prevented, the key replaces the selection. */
const pressKey = (input: HTMLInputElement, key: string): void => {
    if (dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key).defaultPrevented) return;

    input.setRangeText(key, input.selectionStart!, input.selectionEnd!, 'end');
    dispatchFakeEvent(input, 'input');
};

/** Feeds a clipboard payload to the directive's `(paste)` handler. Call with fake timers. */
const pasteIntoDatepickerInput = async (fixture: ComponentFixture<unknown>, value: string) => {
    fixture.debugElement.query(By.directive(KbqDatepickerInput)).triggerEventHandler('paste', {
        preventDefault: () => null,
        clipboardData: { getData: () => value }
    });
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
    await vi.runOnlyPendingTimersAsync();
    fixture.detectChanges();
};

const getSubmitButton = (fixture: ComponentFixture<unknown>): HTMLButtonElement =>
    fixture.debugElement.query(By.css('button[type="submit"]')).nativeElement;

const getDatepickerToggleIconElement = (fixture: ComponentFixture<unknown>): HTMLElement =>
    fixture.debugElement.query(By.css('kbq-datepicker-toggle-icon i[kbq-icon-button]')).nativeElement;

/** A primary-button click the way a browser delivers it: the press moves the focus unless it is prevented. */
const clickWithMouse = (element: HTMLElement): void => {
    const mousedown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });

    element.dispatchEvent(mousedown);

    if (!mousedown.defaultPrevented) {
        const focusable = element.closest<HTMLElement>('[tabindex], button, input');

        if (focusable) {
            focusable.focus();
        } else {
            (document.activeElement as HTMLElement | null)?.blur();
        }
    }

    element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
    element.click();
};

const customErrorStateMatcher: ErrorStateMatcher = {
    isErrorState: (control) => !!control?.untouched
};

@Component({
    imports: [KbqDatepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <form [formGroup]="form">
            <kbq-form-field>
                <input formControlName="date" [kbqDatepicker]="d" [errorStateMatcher]="errorStateMatcher" />
                <kbq-datepicker-toggle-icon kbqSuffix [for]="d" />
                <kbq-datepicker #d />
            </kbq-form-field>
            <button type="submit">Submit</button>
        </form>
    `
})
class DatepickerWithErrorStateMatcher {
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);
    readonly datepickerToggle = viewChild.required(KbqDatepickerToggleIconComponent);

    readonly form = new FormGroup({ date: new FormControl<DateTime | null>(null, Validators.required) });
    errorStateMatcher: ErrorStateMatcher = new ErrorStateMatcher();
}

@Component({
    imports: [KbqDatepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <form [formGroup]="form">
            <kbq-form-field>
                <input formControlName="date" [kbqDatepicker]="d" />
                <kbq-datepicker #d />
            </kbq-form-field>
        </form>
    `,
    providers: [
        kbqErrorStateMatcherProvider(customErrorStateMatcher)
    ]
})
class DatepickerWithDIErrorStateMatcher {
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    readonly form = new FormGroup({ date: new FormControl<DateTime | null>(null, Validators.required) });
}

const ASYNC_VALIDATOR_TIMER_DUE = 1000;

const getAsyncValidator =
    (valid: boolean = true): AsyncValidatorFn =>
    (): Observable<ValidationErrors | null> =>
        timer(ASYNC_VALIDATOR_TIMER_DUE).pipe(map(() => (!valid ? { test: { actual: valid } } : null)));

@Component({
    imports: [KbqDatepickerModule, KbqFormFieldModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input [kbqDatepicker]="d" [formControl]="control" />
            <kbq-datepicker #d />
        </kbq-form-field>
    `
})
class DatepickerControlWithAsyncValidators {
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    readonly control = new FormControl<DateTime | null>(null, {
        asyncValidators: [getAsyncValidator()]
    });
}

describe('KbqDatepicker', () => {
    // Creates a test component fixture.
    function createComponent<T>(
        component: Type<T>,
        imports: Type<any>[] = [],
        providers: (FactoryProvider | ValueProvider)[] = [],
        entryComponents: Type<any>[] = []
    ): ComponentFixture<T> {
        TestBed.configureTestingModule({
            imports: [
                FormsModule,
                KbqDatepickerModule,
                KbqFormFieldModule,
                KbqInputModule,
                ReactiveFormsModule,
                ...imports,
                component,
                ...entryComponents
            ],
            providers: [
                { provide: KBQ_DATE_FORMATS, useValue: KBQ_LUXON_DATE_FORMATS },
                ...providers
            ]
        });

        TestBed.overrideModule(BrowserDynamicTestingModule, {}).compileComponents();

        return TestBed.createComponent(component);
    }

    afterEach(() => {
        vi.useRealTimers();
    });

    afterEach(inject([OverlayContainer], (container: OverlayContainer) => {
        container.ngOnDestroy();
    }));

    describe('with KbqLuxonDateModule', () => {
        describe('standard datepicker', () => {
            let fixture: ComponentFixture<StandardDatepicker>;
            let testComponent: StandardDatepicker;

            beforeEach(() => {
                vi.useFakeTimers();
                fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.datepicker().close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            });

            it('should focus input after close', async () => {
                const input = testComponent.datepicker().datepickerInput!.elementRef.nativeElement;

                input.focus();

                testComponent.datepicker().open();
                fixture.detectChanges();

                testComponent.datepicker().close(true);
                fixture.detectChanges();

                await vi.runOnlyPendingTimersAsync();

                expect(document.activeElement).toBe(input);
            });

            it('open non-touch should open popup', () => {
                expect(document.querySelector('.cdk-overlay-pane.kbq-datepicker__popup')).toBeNull();

                testComponent.datepicker().open();
                fixture.detectChanges();

                expect(document.querySelector('.cdk-overlay-pane.kbq-datepicker__popup')).not.toBeNull();
            });

            it('should open datepicker if opened input is set to true', async () => {
                testComponent.opened = true;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(document.querySelector('.kbq-datepicker__content')).not.toBeNull();

                testComponent.opened = false;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(document.querySelector('.kbq-datepicker__content')).toBeNull();
            });

            it('open in disabled mode should not open the calendar', () => {
                testComponent.disabled = true;
                fixture.detectChanges();

                expect(document.querySelector('.cdk-overlay-pane')).toBeNull();

                testComponent.datepicker().open();
                fixture.detectChanges();

                expect(document.querySelector('.cdk-overlay-pane')).toBeNull();
            });

            it('disabled datepicker input should open the calendar if datepicker is enabled', () => {
                testComponent.datepicker().disabled = false;
                testComponent.datepickerInput().disabled.set(true);
                fixture.detectChanges();

                expect(document.querySelector('.cdk-overlay-pane')).toBeNull();

                testComponent.datepicker().open();
                fixture.detectChanges();

                expect(document.querySelector('.cdk-overlay-pane')).not.toBeNull();
            });

            it('close should close popup', async () => {
                testComponent.datepicker().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const popup = document.querySelector('.cdk-overlay-pane')!;

                expect(popup).not.toBeNull();
                expect(popup.querySelector('.kbq-datepicker__content')).not.toBeNull();

                testComponent.datepicker().close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(popup.isConnected).toBe(false);
            });

            it('should close the popup when pressing ESCAPE', async () => {
                testComponent.datepicker().open();
                fixture.detectChanges();

                expect(testComponent.datepicker().opened).toBe(true);

                dispatchKeyboardEvent(fixture.nativeElement.querySelector('input'), 'keydown', ESCAPE);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(testComponent.datepicker().opened).toBe(false);
            });

            it('should reset the browsed month when reopened during exit', async () => {
                const datepicker = testComponent.datepicker();

                datepicker.open();
                fixture.detectChanges();

                const popup = document.querySelector<HTMLElement>('.kbq-datepicker__content')!;
                const month = popup.querySelector('.kbq-calendar-header__select-group button')!;
                const selectedMonth = month.textContent;

                popup.querySelector<HTMLElement>('.kbq-calendar-header__next-button')!.click();
                fixture.detectChanges();
                expect(month.textContent).not.toBe(selectedMonth);

                let finish!: () => void;
                const finished = new Promise<void>((resolve) => (finish = resolve));

                Object.defineProperty(popup, 'getAnimations', { value: () => [{ finished }] });
                datepicker.close();
                expect(popup.isConnected).toBe(true);
                datepicker.open();
                fixture.detectChanges();

                finish();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                const reopened = document.querySelector<HTMLElement>('.kbq-datepicker__content')!;

                expect(reopened.isConnected).toBe(true);
                expect(reopened.querySelector('.kbq-calendar-header__select-group button')!.textContent).toBe(
                    selectedMonth
                );
                reopened.querySelector<HTMLElement>('.kbq-calendar-header__next-button')!.click();
                fixture.detectChanges();
                expect(reopened.querySelector('.kbq-calendar-header__select-group button')!.textContent).not.toBe(
                    selectedMonth
                );
                dispatchKeyboardEvent(reopened, 'keydown', ESCAPE);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                expect(datepicker.opened).toBe(false);
                expect(reopened.isConnected).toBe(false);
            });

            it('should apply a changed backdrop when reopened during exit', async () => {
                const datepicker = testComponent.datepicker();

                datepicker.hasBackdrop = false;
                datepicker.open();
                fixture.detectChanges();

                const popup = document.querySelector('.kbq-datepicker__content')!;

                let finish!: () => void;
                const finished = new Promise<void>((resolve) => (finish = resolve));

                Object.defineProperty(popup, 'getAnimations', { value: () => [{ finished }] });
                datepicker.close();
                expect(popup.isConnected).toBe(true);
                datepicker.hasBackdrop = true;
                datepicker.open();
                fixture.detectChanges();

                finish();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                const reopened = document.querySelector<HTMLElement>('.kbq-datepicker__content')!;
                const pane = datepicker.popupRef!.overlayElement;

                expect(reopened.isConnected).toBe(true);
                expect(pane.inert).not.toBe(true);
                expect(pane.classList.contains('kbq-connected-overlay_closing')).toBe(false);
                expect(datepicker.popupRef?.backdropElement).toBeTruthy();
                const month = reopened.querySelector('.kbq-calendar-header__select-group button')!;
                const selectedMonth = month.textContent;

                reopened.querySelector<HTMLElement>('.kbq-calendar-header__next-button')!.click();
                fixture.detectChanges();
                expect(month.textContent).not.toBe(selectedMonth);
                dispatchKeyboardEvent(reopened, 'keydown', ESCAPE);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                expect(datepicker.opened).toBe(false);
                expect(reopened.isConnected).toBe(false);
            });

            it('should stay open when opened again before the closing has finished', async () => {
                const datepicker = testComponent.datepicker();
                const closed = vi.fn();

                datepicker.closedStream.subscribe(closed);

                datepicker.open();
                fixture.detectChanges();

                datepicker.close();
                datepicker.open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(datepicker.opened).toBe(true);
                expect(document.querySelector('.kbq-datepicker__content')).not.toBeNull();
                expect(closed).toHaveBeenCalledTimes(1);
            });

            it('clicking the currently selected date should close the calendar without firing selectedChanged', async () => {
                const nextSpyFn = vi.spyOn(testComponent.datepicker().selectedChanged, 'next');

                for (let changeCount = 1; changeCount < 3; changeCount++) {
                    const currentDay = changeCount;

                    testComponent.datepicker().open();
                    fixture.detectChanges();

                    expect(document.querySelector('kbq-datepicker__content')).not.toBeNull();

                    const datepickerInput = testComponent.datepickerInput();

                    expect(datepickerInput.value()?.toISO()).toEqual(DateTime.local(2020, 1, currentDay).toISO());

                    const cells = document.querySelectorAll('.kbq-calendar__body-cell');

                    dispatchMouseEvent(cells[1], 'click');
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();
                }

                expect(nextSpyFn).toHaveBeenCalledTimes(1);

                expect(testComponent.datepickerInput().value()?.toISO()).toEqual(DateTime.local(2020, 1, 2).toISO());
            });

            // The calendar handles no keys: the input's keydown is the only listener, and it ignores ENTER.
            // eslint-disable-next-line vitest/no-disabled-tests -- documents the defect described above until it is fixed
            it.skip('pressing enter on the currently selected date should close the calendar without firing selectedChanged', async () => {
                const nextSpyFn = vi.spyOn(testComponent.datepicker().selectedChanged, 'next');

                testComponent.datepicker().open();
                fixture.detectChanges();

                const calendarBodyEl = document.querySelector('.kbq-calendar__body') as HTMLElement;

                expect(calendarBodyEl).not.toBeNull();
                expect(testComponent.datepickerInput().value()?.toISO()).toEqual(DateTime.local(2020, 1, 1).toISO());

                dispatchKeyboardEvent(calendarBodyEl, 'keydown', ENTER);
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.datepicker().opened).toBe(false);
                expect(nextSpyFn).toHaveBeenCalledTimes(0);
                expect(testComponent.datepickerInput().value()?.toISO()).toEqual(DateTime.local(2020, 1, 1).toISO());
            });

            it('startAt should fallback to input value', () => {
                expect(testComponent.datepicker().startAt?.toISO()).toEqual(DateTime.local(2020, 1, 1).toISO());
            });

            it('should not throw when given wrong data type', () => {
                testComponent.date = '1/1/2017' as any;

                expect(() => fixture.detectChanges()).not.toThrow();
            });

            it('should clear out the backdrop subscriptions on close', async () => {
                for (let i = 0; i < 3; i++) {
                    testComponent.datepicker().open();
                    fixture.detectChanges();

                    testComponent.datepicker().close();
                    fixture.detectChanges();
                }

                testComponent.datepicker().open();
                fixture.detectChanges();

                const spy = vi.fn();
                const subscription = testComponent.datepicker().closedStream.subscribe(spy);

                document.body.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(spy).toHaveBeenCalledTimes(1);
                expect(testComponent.datepicker().opened).toBe(false);
                subscription.unsubscribe();
            });

            it('should reset the datepicker when it is closed externally', inject(
                [OverlayContainer],
                async (oldOverlayContainer: OverlayContainer) => {
                    // Destroy the old container manually since resetting the testing module won't do it.
                    oldOverlayContainer.ngOnDestroy();
                    TestBed.resetTestingModule();

                    // Stub out a `CloseScrollStrategy` so we can trigger a detachment via the `OverlayRef`.
                    fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                    fixture.detectChanges();
                    testComponent = fixture.componentInstance;

                    testComponent.datepicker().open();
                    fixture.detectChanges();

                    expect(testComponent.datepicker().opened).toBe(true);

                    document.body.click();
                    await vi.runOnlyPendingTimersAsync();
                    fixture.detectChanges();

                    expect(testComponent.datepicker().opened).toBe(false);
                }
            ));

            it('should close the datepicker using ALT + UP_ARROW', async () => {
                const inputEl = fixture.debugElement.query(By.css('input')).nativeElement;

                testComponent.datepicker().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(testComponent.datepicker().opened).toBe(true);

                const event = createKeyboardEvent('keydown', UP_ARROW);

                Object.defineProperty(event, 'altKey', { get: () => true });

                dispatchEvent(inputEl, event);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(testComponent.datepicker().opened).toBe(false);
                expect(event.defaultPrevented).toBe(true);
            });

            it('should open the datepicker using ALT + DOWN_ARROW', async () => {
                const inputEl = fixture.debugElement.query(By.css('input')).nativeElement;

                expect(testComponent.datepicker().opened).toBe(false);

                const event = createKeyboardEvent('keydown', DOWN_ARROW);

                Object.defineProperty(event, 'altKey', { get: () => true });

                dispatchEvent(inputEl, event);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(testComponent.datepicker().opened).toBe(true);
                expect(event.defaultPrevented).toBe(true);
            });

            it('should not open for ALT + DOWN_ARROW on readonly input', async () => {
                const input = fixture.nativeElement.querySelector('input');

                expect(testComponent.datepicker().opened).toBe(false);

                input.setAttribute('readonly', 'true');

                const event = createKeyboardEvent('keydown', DOWN_ARROW);

                Object.defineProperty(event, 'altKey', { get: () => true });

                dispatchEvent(input, event);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(testComponent.datepicker().opened).toBe(false);
                expect(event.defaultPrevented).toBe(false);
            });
        });

        describe('arrow keys', () => {
            it('should move one part per key when the next key comes before the selection lands', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();
                input.setSelectionRange(input.value.search(/\d+$/), input.value.length);

                // Both within one task, as a quick key repeat on a busy page delivers them: the selection the
                // first one moves is set on a timer.
                dispatchKeyboardEvent(input, 'keydown', LEFT_ARROW);
                dispatchKeyboardEvent(input, 'keydown', LEFT_ARROW);
                await vi.advanceTimersByTimeAsync(0);

                expect([input.selectionStart, input.selectionEnd]).toEqual([0, input.value.search(/\D/)]);
            });

            it('should type into the part the key moves to when the digits come before the selection lands', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();
                input.setSelectionRange(input.value.search(/\d+$/), input.value.length);

                dispatchKeyboardEvent(input, 'keydown', LEFT_ARROW);
                pressKey(input, '1');
                pressKey(input, '2');
                await vi.advanceTimersByTimeAsync(10);

                expect(input.value).toBe('01.12.2020');
            });
        });

        describe('typing', () => {
            // Each digit is parsed, and the next part selected, on timers: a scanner, an autotype or a busy page
            // delivers the next keys before those run.
            it.each([
                ['one at a time', true],
                ['before the timers of the previous ones run', false]
            ])('should fill the parts in turn with the keys typed %s', async (_, runTimersBetweenKeys) => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();
                input.select();

                for (const key of '24012024') {
                    pressKey(input, key);

                    if (runTimersBetweenKeys) await vi.advanceTimersByTimeAsync(10);
                }

                await vi.advanceTimersByTimeAsync(10);

                expect(input.value).toBe('24.01.2024');
                expect([input.selectionStart, input.selectionEnd]).toEqual([
                    input.value.search(/\d+$/),
                    input.value.length
                ]);
                expect(fixture.componentInstance.datepickerInput().value()?.toISODate()).toBe('2024-01-24');
            });
        });

        describe('input mask', () => {
            it('should stay empty unfocused and show the adapter mask template on focus (focusedOnly)', () => {
                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();

                const input = getDatepickerInputElement(fixture);

                expect(input.value).toBe('');
                expect(input.placeholder).toBe('дд.мм.гггг');
                expect(fixture.componentInstance.datepickerInput().empty()).toBe(true);
                expect(fixture.componentInstance.datepickerInput().value()).toBeNull();

                input.focus();
                expect(input.value).toBe('дд.мм.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);
                expect(fixture.componentInstance.datepickerInput().empty()).toBe(true);

                input.blur();
                expect(input.value).toBe('');
                expect(fixture.componentInstance.datepickerInput().empty()).toBe(true);
            });

            it('paints only the typed prefix in the text color and leaves the mask tail gray', () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();

                const input = getDatepickerInputElement(fixture);

                input.focus();

                const filler = input.parentElement?.querySelector('.kbq-mask-filler');
                const tail = filler?.querySelector('.kbq-mask-filler__tail');
                const typed = filler?.querySelector('.kbq-mask-filler__value');

                expect(input.value).toBe('дд.мм.гггг');
                expect(input.classList.contains('kbq-mask-filler-on')).toBe(true);
                expect(typed?.textContent).toBe('');
                expect(tail?.textContent).toBe('дд.мм.гггг');

                pressKey(input, '2');

                expect(input.value).toBe('2д.мм.гггг');
                expect(typed?.textContent).toBe('2');
                expect(tail?.textContent).toBe('д.мм.гггг');
            });

            it('should not show the mask template while readonly even when focused', () => {
                const fixture = createComponent(DatepickerReadonly, [KbqLuxonDateModule]);

                fixture.componentInstance.readonly = true;
                fixture.componentInstance.selected = null;
                fixture.componentInstance.control.setValue(null);
                fixture.detectChanges();

                const input = getDatepickerInputElement(fixture);

                expect(input.value).toBe('');

                input.focus();
                expect(input.value).toBe('');
            });

            it('should replace placeholders with typed digits and keep separators fixed', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();

                pressKey(input, '2');
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('2д.мм.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([1, 1]);

                for (const key of '4012024') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(10);
                }

                expect(input.value).toBe('24.01.2024');
                expect(fixture.componentInstance.datepickerInput().value()?.toISODate()).toBe('2024-01-24');
            });

            it('keeps the caret clamped at cleanLength on incomplete input and skips separators on next digit', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();

                pressKey(input, '2');
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('2д.мм.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([1, 1]);

                pressKey(input, '4');
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('24.мм.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([2, 2]);

                pressKey(input, '0');
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('24.0м.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([4, 4]);
            });

            it('auto-pads single digits that exceed segment tens bounds and rejects invalid values', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);
                const incorrectInput = vi.fn();

                fixture.componentInstance.datepickerInput().incorrectInput.subscribe(incorrectInput);

                input.focus();

                pressKey(input, '9');
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('09.мм.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([2, 2]);

                pressKey(input, '5');
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('09.05.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([5, 5]);

                // Backspace to empty and try typing invalid day 35
                input.setSelectionRange(0, 5);
                dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('дд.мм.гггг');

                pressKey(input, '3');
                pressKey(input, '5');
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('3д.мм.гггг');
                expect(incorrectInput).toHaveBeenCalledTimes(1);
            });

            it('pads a single-digit segment on separator and rejects separator on an empty segment', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);
                const incorrectInput = vi.fn();

                fixture.componentInstance.datepickerInput().incorrectInput.subscribe(incorrectInput);

                input.focus();

                // Separator on empty segment is rejected
                dispatchKeyboardEvent(input, 'keydown', 190, undefined, '.');
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('дд.мм.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);
                expect(incorrectInput).toHaveBeenCalledTimes(1);

                // Separator after single digit pads with leading zero
                pressKey(input, '2');
                dispatchKeyboardEvent(input, 'keydown', 190, undefined, '.');
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('02.мм.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([2, 2]);
            });

            it('rebuilds the focused template when the placeholder input changes and keeps the locale fallback for invalid or free-text placeholders', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerWithDynamicPlaceholder, [KbqLuxonDateModule]);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                expect(input.value).toBe('');

                input.focus();
                expect(input.value).toBe('дд.мм.гггг');

                // Custom mask-like placeholder with matching token order updates the template
                fixture.componentInstance.placeholder.set('dd.mm.yyyy');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(input.placeholder).toBe('dd.mm.yyyy');
                expect(input.value).toBe('dd.mm.yyyy');

                // Reordered token placeholder falls back to the locale template rather than mislabeling segments
                fixture.componentInstance.placeholder.set('yy.mm.dd');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(input.placeholder).toBe('yy.mm.dd');
                expect(input.value).toBe('дд.мм.гггг');

                // Free-text placeholder falls back to the locale template
                fixture.componentInstance.placeholder.set('Select start date');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(input.placeholder).toBe('Select start date');
                expect(input.value).toBe('дд.мм.гггг');
            });

            it('clears the FormControl immediately when deleting a digit and after erasing the full date', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerWithFormControl, [KbqLuxonDateModule]);
                const { formControl } = fixture.componentInstance;

                formControl.setValue(DateTime.local(2024, 1, 24));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);
                const valueChanges: (string | null)[] = [];

                fixture.componentInstance
                    .datepickerInput()
                    .valueChange.subscribe((val) => valueChanges.push(val?.toISODate() ?? null));

                input.focus();
                input.setSelectionRange(input.value.length, input.value.length);

                // First Backspace makes the date incomplete and immediately clears FormControl
                dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
                await vi.advanceTimersByTimeAsync(0);

                expect(input.value).toBe('24.01.202г');
                expect(formControl.value).toBeNull();
                expect(valueChanges).toEqual([null]);

                // Erasing all remaining digits and blurring keeps FormControl at null
                for (let i = 0; i < 8; i++) {
                    dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
                    await vi.advanceTimersByTimeAsync(0);
                }

                expect(input.value).toBe('дд.мм.гггг');
                expect(formControl.value).toBeNull();

                input.blur();
                await vi.advanceTimersByTimeAsync(0);

                expect(input.value).toBe('');
                expect(formControl.value).toBeNull();
                expect(fixture.componentInstance.datepickerInput().empty()).toBe(true);
            });

            it('advances to the next segment when pressing separator on a selected segment', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerWithFormControl, [KbqLuxonDateModule]);

                fixture.componentInstance.formControl.setValue(DateTime.local(2024, 1, 24));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);
                const incorrectInput = vi.fn();

                fixture.componentInstance.datepickerInput().incorrectInput.subscribe(incorrectInput);

                input.focus();
                input.setSelectionRange(0, 2);

                dispatchKeyboardEvent(input, 'keydown', 190, undefined, '.');
                await vi.advanceTimersByTimeAsync(0);

                expect(incorrectInput).not.toHaveBeenCalled();
                expect([input.selectionStart, input.selectionEnd]).toEqual([3, 5]);
            });

            it('clears the focused placeholder when disabled dynamically and stays empty on reset', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerWithFormControl, [KbqLuxonDateModule]);
                const { formControl } = fixture.componentInstance;

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();
                expect(input.value).toBe('дд.мм.гггг');

                formControl.disable();
                fixture.detectChanges();

                expect(input.value).toBe('');
                expect(fixture.componentInstance.datepickerInput().focused()).toBe(false);

                formControl.reset();
                fixture.detectChanges();

                expect(input.value).toBe('');
            });

            it('supports IME composition without interrupting until compositionend', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerWithFormControl, [KbqLuxonDateModule]);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();
                input.dispatchEvent(new Event('compositionstart', { bubbles: true }));
                input.value = '２дд.мм.гггг';
                input.setSelectionRange(1, 1);
                input.dispatchEvent(
                    new InputEvent('input', {
                        inputType: 'insertCompositionText',
                        data: '２',
                        isComposing: true,
                        bubbles: true
                    })
                );

                // Unchanged while composing
                expect(input.value).toBe('２дд.мм.гггг');

                input.dispatchEvent(new Event('compositionend', { bubbles: true }));
                await vi.advanceTimersByTimeAsync(0);

                expect(input.value).toBe('2д.мм.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([1, 1]);
            });

            it('masks input with KbqMomentDateModule', async () => {
                vi.useFakeTimers();

                TestBed.resetTestingModule();
                TestBed.configureTestingModule({
                    imports: [DatepickerWithFormControl, KbqMomentDateModule]
                });
                const fixture = TestBed.createComponent(DatepickerWithFormControl);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                expect(input.value).toBe('');

                input.focus();
                expect(input.value).toBe('дд.мм.гггг');

                for (const key of '24012024') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(0);
                }

                await vi.runOnlyPendingTimersAsync();

                expect(input.value).toBe('24.01.2024');
                expect(fixture.componentInstance.formControl.value?.format('YYYY-MM-DD')).toBe('2024-01-24');
            });

            it('clamps the caret and selection to cleanLength via the caret guard', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();
                expect(input.value).toBe('дд.мм.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);

                // Clicking into placeholder on empty input clamps back to [0, 0]
                input.setSelectionRange(5, 5);
                document.dispatchEvent(new Event('selectionchange'));
                expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);

                // Clicking/selecting into placeholder on partial input clamps to [0, cleanLength]
                for (const key of '240') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(0);
                }

                expect(input.value).toBe('24.0м.гггг');

                input.setSelectionRange(0, 10);
                document.dispatchEvent(new Event('selectionchange'));
                expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);
            });

            it('allows arrow navigation within cleanLength on partial input without entering placeholders', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();

                for (const key of '240') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(0);
                }

                expect([input.selectionStart, input.selectionEnd]).toEqual([4, 4]);

                dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
                expect([input.selectionStart, input.selectionEnd]).toEqual([4, 4]);

                dispatchKeyboardEvent(input, 'keydown', LEFT_ARROW);
                expect([input.selectionStart, input.selectionEnd]).toEqual([3, 3]);

                dispatchKeyboardEvent(input, 'keydown', HOME);
                expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);

                dispatchKeyboardEvent(input, 'keydown', END);
                expect([input.selectionStart, input.selectionEnd]).toEqual([4, 4]);
            });

            it('strips placeholder tail on blur so short years expand properly and parse errors stay clean', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerWithFormControl, [KbqLuxonDateModule]);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();

                for (const key of '240124') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(0);
                }

                expect(input.value).toBe('24.01.24гг');

                input.blur();
                await vi.advanceTimersByTimeAsync(0);

                expect(input.value).toBe('24.01.2024');
                expect(fixture.componentInstance.formControl.value?.toISODate()).toBe('2024-01-24');

                // Partial date blurs to clean text without placeholder letters
                input.focus();
                input.setSelectionRange(0, input.value.length);
                dispatchKeyboardEvent(input, 'keydown', BACKSPACE);

                for (const key of '240') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(0);
                }

                expect(input.value).toBe('24.0м.гггг');

                input.blur();
                await vi.advanceTimersByTimeAsync(0);

                expect(input.value).toBe('24.0');
                expect(fixture.componentInstance.formControl.errors).toEqual({
                    kbqDatepickerParse: { text: '24.0' }
                });

                // Refocusing restores the placeholder tail
                input.focus();
                expect(input.value).toBe('24.0м.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([4, 4]);
            });

            it('rejects letters without changing the masked value', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);
                const incorrectInput = vi.fn();

                fixture.componentInstance.datepickerInput().incorrectInput.subscribe(incorrectInput);

                input.focus();

                pressKey(input, 'a');
                await vi.advanceTimersByTimeAsync(0);

                expect(input.value).toBe('дд.мм.гггг');
                expect(incorrectInput).toHaveBeenCalledTimes(1);
            });

            it('handles Backspace across separators, middle deletion with zero-fill, and Delete at boundary', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();

                for (const key of '24012024') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(10);
                }

                expect(input.value).toBe('24.01.2024');

                // Middle Backspace replaces digit with 0 without creating placeholder holes
                input.setSelectionRange(2, 2);
                dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('20.01.2024');
                expect([input.selectionStart, input.selectionEnd]).toEqual([1, 1]);

                // Trailing Backspace clears back to template and skips separator
                input.setSelectionRange(input.value.length, input.value.length);
                dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('20.01.202г');
                expect(fixture.componentInstance.datepickerInput().value()).toBeNull();

                // Delete at cleanLength boundary never enters the placeholder
                dispatchKeyboardEvent(input, 'keydown', DELETE);
                await vi.advanceTimersByTimeAsync(0);
                expect(input.value).toBe('20.01.202г');
                expect([input.selectionStart, input.selectionEnd]).toEqual([9, 9]);
            });

            it('normalizes native cut and mobile input events', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();

                // Simulate mobile keyboard inserting '2' into template -> '2дд.мм.гггг'
                input.value = '2дд.мм.гггг';
                input.setSelectionRange(1, 1);
                input.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: '2', bubbles: true }));
                await vi.advanceTimersByTimeAsync(0);

                expect(input.value).toBe('2д.мм.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([1, 1]);

                // Simulate Ctrl+X cutting the trailing segment from a complete date
                input.value = '24.01.';
                input.setSelectionRange(6, 6);
                input.dispatchEvent(new InputEvent('input', { inputType: 'deleteByCut', bubbles: true }));
                await vi.advanceTimersByTimeAsync(0);

                expect(input.value).toBe('24.01.гггг');
                expect([input.selectionStart, input.selectionEnd]).toEqual([5, 5]);
            });

            it('fills the mask from paste', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                await pasteIntoDatepickerInput(fixture, '24/01/2024');

                const input = getDatepickerInputElement(fixture);

                expect(input.value).toBe('24.01.2024');
                expect(fixture.componentInstance.datepickerInput().value()?.toISODate()).toBe('2024-01-24');
            });

            it('rebuilds the template when KBQ_DATE_FORMATS changes', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(
                    StandardDatepicker,
                    [LuxonDateModule],
                    [
                        { provide: LOCALE_ID, useValue: 'en-US' },
                        { provide: KBQ_DATE_FORMATS, useValue: { dateInput: 'yyyy-MM-dd' } }
                    ]
                );

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                expect(input.value).toBe('');
                expect(input.placeholder).toBe('yyyy-mm-dd');

                input.focus();
                expect(input.value).toBe('yyyy-mm-dd');

                for (const key of '20240124') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(10);
                }

                expect(input.value).toBe('2024-01-24');
                expect(fixture.componentInstance.datepickerInput().value()?.toISODate()).toBe('2024-01-24');
            });

            it('renders a single-character date format instead of throwing', () => {
                const fixture = createComponent(
                    StandardDatepicker,
                    [LuxonDateModule],
                    [
                        { provide: KBQ_DATE_FORMATS, useValue: { dateInput: 'd.M.yyyy' } }
                    ]
                );

                fixture.detectChanges();

                expect(getDatepickerInputElement(fixture)).toBeTruthy();
            });

            it('parses a two-group format from the digits that exist', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(
                    StandardDatepicker,
                    [LuxonDateModule],
                    [
                        { provide: KBQ_DATE_FORMATS, useValue: { dateInput: 'dd.MM' } }
                    ]
                );

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();

                for (const key of '2412') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(10);
                }

                expect(input.value).toBe('24.12');
                expect(fixture.componentInstance.datepickerInput().value()?.toISODate()).toMatch(/^\d{4}-12-24$/);
            });

            it('wraps Space on the last segment to the first and rejects Space on an empty segment', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(StandardDatepicker, [LuxonDateModule]);
                const incorrectInput = vi.fn();

                fixture.componentInstance.date = null;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                fixture.componentInstance.datepickerInput().incorrectInput.subscribe(incorrectInput);
                input.focus();
                dispatchKeyboardEvent(input, 'keydown', SPACE);
                await vi.advanceTimersByTimeAsync(0);

                expect(incorrectInput).toHaveBeenCalledTimes(1);

                for (const key of '24012024') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(10);
                }

                input.setSelectionRange(6, 10);
                dispatchKeyboardEvent(input, 'keydown', SPACE);
                await vi.advanceTimersByTimeAsync(0);

                expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
                expect(incorrectInput).toHaveBeenCalledTimes(1);
            });

            it('commits an updateOn blur value when a focused input is disabled', async () => {
                vi.useFakeTimers();

                @Component({
                    imports: [KbqDatepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
                    template: `
                        <input [kbqDatepicker]="d" [formControl]="control" />
                        <kbq-datepicker #d />
                    `,
                    changeDetection: ChangeDetectionStrategy.OnPush
                })
                class BlurUpdateDatepicker {
                    readonly control = new FormControl<DateTime | null>(null, { updateOn: 'blur' });
                }

                const fixture = createComponent(BlurUpdateDatepicker, [KbqLuxonDateModule]);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();
                dispatchFakeEvent(input, 'focus');

                for (const key of '24012024') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(10);
                }

                expect(fixture.componentInstance.control.value).toBeNull();

                fixture.componentInstance.control.disable();
                fixture.detectChanges();

                expect(fixture.componentInstance.control.touched).toBe(true);
                expect(fixture.componentInstance.control.value?.toISODate()).toBe('2024-01-24');
            });

            it('emits null once when a deleted date is blurred', async () => {
                vi.useFakeTimers();

                @Component({
                    imports: [KbqDatepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
                    template: `
                        <input [kbqDatepicker]="d" [formControl]="control" />
                        <kbq-datepicker #d />
                    `,
                    changeDetection: ChangeDetectionStrategy.OnPush
                })
                class NullEmissionDatepicker {
                    readonly control = new FormControl<DateTime | null>(DateTime.local(2024, 1, 24));
                }

                const fixture = createComponent(NullEmissionDatepicker, [KbqLuxonDateModule]);
                const values: (DateTime | null)[] = [];

                fixture.componentInstance.control.valueChanges.subscribe((value) => values.push(value));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);

                input.focus();

                for (let i = 0; i < 8; i++) {
                    dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
                    await vi.advanceTimersByTimeAsync(0);
                }

                values.length = 0;
                input.blur();
                dispatchFakeEvent(input, 'blur');
                await vi.advanceTimersByTimeAsync(0);

                expect(values).toEqual([]);
            });

            it('preserves partial digits across a locale change', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerWithAdapterFormats, [KbqLuxonDateModule]);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const input = getDatepickerInputElement(fixture);
                const datepickerInput = fixture.componentInstance.datepickerInput();

                input.focus();

                for (const key of '2401') {
                    pressKey(input, key);
                    await vi.advanceTimersByTimeAsync(10);
                }

                expect(input.value).toBe('24.01.гггг');
                expect(datepickerInput.value()).toBeNull();
                expect(datepickerInput.empty()).toBe(false);

                TestBed.inject(KBQ_LOCALE_SERVICE).setLocale('en-US');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                // Digits are carried into the new template in the same order; value is still null and
                // the input is no longer empty, which shows validation/state were recalculated.
                expect(input.value).toBe('2401-mm-dd');
                expect(datepickerInput.value()).toBeNull();
                expect(datepickerInput.empty()).toBe(false);
            });
        });

        describe('caret handling', () => {
            const charWidth = 10;
            const padding = 8;
            const clientWidth = 60;
            const value = '24.01.2026';

            let fixture: ComponentFixture<StandardDatepicker>;
            let input: HTMLInputElement;
            let scrollLeft: number;

            // jsdom lays nothing out, so the metrics the reveal reads have to be supplied.
            const stubMetrics = () => {
                vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
                    return (this.textContent || '').length * charWidth;
                });
                Object.defineProperty(input, 'scrollWidth', {
                    value: value.length * charWidth + padding * 2,
                    configurable: true
                });
                Object.defineProperty(input, 'clientWidth', { value: clientWidth, configurable: true });
                Object.defineProperty(input, 'scrollLeft', {
                    get: () => scrollLeft,
                    set: (offset: number) => (scrollLeft = offset),
                    configurable: true
                });
            };

            beforeEach(() => {
                fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);
                fixture.detectChanges();

                input = getDatepickerInputElement(fixture);
                input.style.padding = `0 ${padding}px`;
                input.value = value;
                scrollLeft = 0;
                input.focus();
            });

            // `clearMocks` only clears call records, so the prototype patch has to be undone by hand.
            afterEach(() => vi.restoreAllMocks());

            it('should advance from the digit before a separator, not the one after it', async () => {
                vi.useFakeTimers();

                input.setSelectionRange(3, 3);

                fixture.componentInstance.datepickerInput().onInput();
                await vi.advanceTimersByTimeAsync(0);

                // Corrected back onto the day, so the month follows; uncorrected it would skip to the year.
                expect([input.selectionStart, input.selectionEnd]).toEqual([3, 5]);
            });

            it('should scroll the part the caret moves to into view', async () => {
                vi.useFakeTimers();

                stubMetrics();

                // The caret sits at the end of the day, so the month is the part it moves on to.
                input.setSelectionRange(2, 2);

                fixture.componentInstance.datepickerInput().onInput();
                await vi.advanceTimersByTimeAsync(0);

                expect([input.selectionStart, input.selectionEnd]).toEqual([3, 5]);
                // Just enough to show the end of the month: neither end of the value.
                expect(input.scrollLeft).toBe(padding + 5 * charWidth + padding - clientWidth);
            });
        });

        describe('datepicker with too many inputs', () => {
            it('should throw when multiple inputs registered', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(MultiInputDatepicker, [KbqLuxonDateModule]);

                expect(() => fixture.detectChanges()).toThrow();
            });
        });

        describe('datepicker that is assigned to input at a later point', () => {
            it('should not throw on ALT + DOWN_ARROW for input without datepicker', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DelayedDatepicker, [KbqLuxonDateModule]);

                fixture.detectChanges();

                expect(() => {
                    const event = createKeyboardEvent('keydown', DOWN_ARROW);

                    Object.defineProperty(event, 'altKey', { get: () => true });
                    dispatchEvent(fixture.nativeElement.querySelector('input'), event);
                    fixture.detectChanges();
                    vi.runOnlyPendingTimers();
                }).not.toThrow();
            });

            it('should handle value changes when a datepicker is assigned after init', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DelayedDatepicker, [KbqLuxonDateModule]);
                const testComponent: DelayedDatepicker = fixture.componentInstance;
                const toSelect = DateTime.local(2017, 1, 1);

                fixture.detectChanges();

                expect(testComponent.datepickerInput().value()).toBeNull();
                expect(testComponent.datepicker().selected).toBeNull();

                testComponent.assignedDatepicker = testComponent.datepicker();
                fixture.detectChanges();

                testComponent.assignedDatepicker.select(toSelect);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(testComponent.datepickerInput().value()?.toISO()).toEqual(toSelect.toISO());
                expect(testComponent.datepicker().selected?.toISO()).toEqual(toSelect.toISO());
            });
        });

        describe('datepicker with no inputs', () => {
            let fixture: ComponentFixture<NoInputDatepicker>;
            let testComponent: NoInputDatepicker;

            beforeEach(() => {
                fixture = createComponent(NoInputDatepicker, [KbqLuxonDateModule]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(() => {
                testComponent.datepicker().close();
                fixture.detectChanges();
            });

            it('should not throw when accessing disabled property', () => {
                expect(() => testComponent.datepicker().disabled).not.toThrow();
            });

            it('should throw when opened with no registered inputs', async () => {
                vi.useFakeTimers();

                expect(() => testComponent.datepicker().open()).toThrow();
            });
        });

        describe('datepicker subclass', () => {
            it('should open the popup of a subclass that provides no datepicker token', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerSubclassHost, [KbqLuxonDateModule]);

                fixture.detectChanges();

                const datepicker = fixture.componentInstance.datepicker();

                datepicker.open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(document.querySelector('.kbq-datepicker__content')).not.toBeNull();

                datepicker.close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            });
        });

        describe('datepicker with startAt', () => {
            let fixture: ComponentFixture<DatepickerWithStartAt>;
            let testComponent: DatepickerWithStartAt;

            beforeEach(() => {
                fixture = createComponent(DatepickerWithStartAt, [KbqLuxonDateModule]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(() => {
                testComponent.datepicker().close();
                fixture.detectChanges();
            });

            it('explicit startAt should override input value', () => {
                expect(testComponent.datepicker().startAt?.toISO()).toEqual(DateTime.local(2010, 1, 1).toISO());
            });
        });

        describe('datepicker with ngModel', () => {
            let fixture: ComponentFixture<DatepickerWithNgModel>;
            let testComponent: DatepickerWithNgModel;

            beforeEach(async () => {
                fixture = createComponent(DatepickerWithNgModel, [KbqLuxonDateModule]);
                fixture.detectChanges();

                await fixture.whenStable();
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(() => {
                testComponent.datepicker().close();
                fixture.detectChanges();
            });

            it('should update datepicker when model changes', async () => {
                vi.useFakeTimers();

                expect(testComponent.datepickerInput().value()).toBeNull();
                expect(testComponent.datepicker().selected).toBeNull();

                const selected = DateTime.local(2017, 1, 1);

                testComponent.selected = selected;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(testComponent.datepickerInput().value()?.toISO()).toEqual(selected?.toISO());
                expect(testComponent.datepicker().selected?.toISO()).toEqual(selected?.toISO());
            });

            it('should update model when date is selected', async () => {
                vi.useFakeTimers();

                expect(testComponent.selected).toBeNull();
                expect(testComponent.datepickerInput().value()).toBeNull();

                const selected = DateTime.local(2017, 1, 1);

                testComponent.datepicker().select(selected);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(testComponent.selected).toEqual(selected);
                expect(testComponent.datepickerInput().value()).toEqual(selected);
            });

            it('should mark input dirty after input', async () => {
                vi.useFakeTimers();

                const inputEl = fixture.debugElement.query(By.css('input')).nativeElement;

                expect(inputEl.classList).toContain('ng-pristine');

                inputEl.value = '01.01.2001';
                dispatchKeyboardEvent(inputEl, 'keydown', SPACE);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(inputEl.classList).toContain('ng-dirty');
            });

            it('should mark input dirty after date selected', async () => {
                vi.useFakeTimers();

                const inputEl = fixture.debugElement.query(By.css('input')).nativeElement;

                expect(inputEl.classList).toContain('ng-pristine');

                testComponent.datepicker().select(DateTime.local(2017, 1, 1));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(inputEl.classList).toContain('ng-dirty');
            });

            it('should not mark dirty after model change', async () => {
                vi.useFakeTimers();

                const inputEl = fixture.debugElement.query(By.css('input')).nativeElement;

                expect(inputEl.classList).toContain('ng-pristine');

                testComponent.selected = DateTime.local(2017, 1, 1);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(inputEl.classList).toContain('ng-pristine');
            });

            it('should mark input touched on focus', () => {
                const inputEl = fixture.debugElement.query(By.css('input')).nativeElement;

                expect(inputEl.classList).toContain('ng-untouched');
                expect(inputEl.classList).not.toContain('ng-touched');

                dispatchFakeEvent(inputEl, 'focus');
                fixture.detectChanges();

                expect(inputEl.classList).not.toContain('ng-untouched');
                expect(inputEl.classList).toContain('ng-touched');
            });

            it('should not reformat invalid dates on blur', () => {
                const inputEl = fixture.debugElement.query(By.css('input')).nativeElement;

                inputEl.value = 'very-valid-date';
                dispatchFakeEvent(inputEl, 'input');
                fixture.detectChanges();

                dispatchFakeEvent(inputEl, 'blur');
                fixture.detectChanges();

                expect(inputEl.value).toBe('very-valid-date');
            });

            it('should mark input touched on calendar selection', async () => {
                vi.useFakeTimers();

                const inputEl = fixture.debugElement.query(By.css('input')).nativeElement;

                expect(inputEl.classList).toContain('ng-untouched');

                testComponent.datepicker().select(DateTime.local(2017, 1, 1));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(inputEl.classList).toContain('ng-touched');
            });

            it('should save time part of model when date is selected', async () => {
                vi.useFakeTimers();

                const originDateTime = testComponent.adapter.createDateTime(2017, 1, 1, 1, 1, 10, 100);

                testComponent.datepicker().select(originDateTime);

                expect(testComponent.adapter.toIso8601(testComponent.selected as DateTime)).toEqual(
                    testComponent.adapter.toIso8601(originDateTime as DateTime)
                );

                const newDate = testComponent.adapter.createDate(2018, 1, 1);

                testComponent.datepicker().select(newDate);

                expect(testComponent.adapter.getYear(testComponent.selected as DateTime)).toEqual(
                    testComponent.adapter.getYear(newDate)
                );

                expect(testComponent.adapter.getMonth(testComponent.selected as DateTime)).toEqual(
                    testComponent.adapter.getMonth(newDate)
                );

                expect(testComponent.adapter.getDate(testComponent.selected as DateTime)).toEqual(
                    testComponent.adapter.getDate(newDate)
                );

                expect(testComponent.adapter.getHours(testComponent.selected as DateTime)).toEqual(
                    testComponent.adapter.getHours(originDateTime)
                );

                expect(testComponent.adapter.getMinutes(testComponent.selected as DateTime)).toEqual(
                    testComponent.adapter.getMinutes(originDateTime)
                );

                expect(testComponent.adapter.getSeconds(testComponent.selected as DateTime)).toEqual(
                    testComponent.adapter.getSeconds(originDateTime)
                );

                expect(testComponent.adapter.getMilliseconds(testComponent.selected as DateTime)).toEqual(
                    testComponent.adapter.getMilliseconds(originDateTime)
                );
            });
        });

        describe('datepicker with formControl', () => {
            let fixture: ComponentFixture<DatepickerWithFormControl>;
            let testComponent: DatepickerWithFormControl;

            beforeEach(() => {
                fixture = createComponent(DatepickerWithFormControl, [KbqLuxonDateModule]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(() => {
                testComponent.datepicker().close();
                fixture.detectChanges();
            });

            it('should update datepicker when formControl changes', () => {
                expect(testComponent.datepickerInput().value()).toBeNull();
                expect(testComponent.datepicker().selected).toBeNull();

                const selected = DateTime.local(2017, 1, 1);

                testComponent.formControl.setValue(selected);
                fixture.detectChanges();

                expect(testComponent.datepickerInput().value()?.toISO()).toEqual(selected?.toISO());
                expect(testComponent.datepicker().selected?.toISO()).toEqual(selected?.toISO());
            });

            it('should update formControl when date is selected', () => {
                expect(testComponent.formControl.value).toBeNull();
                expect(testComponent.datepickerInput().value()).toBeNull();

                const selected = DateTime.local(2017, 1, 1);

                testComponent.datepicker().select(selected);
                fixture.detectChanges();

                expect(testComponent.formControl.value).toEqual(selected);
                expect(testComponent.datepickerInput().value()).toEqual(selected);
            });

            it('should disable input when form control disabled', () => {
                const inputEl = fixture.debugElement.query(By.css('input')).nativeElement;

                expect(inputEl.disabled).toBe(false);

                testComponent.formControl.disable();
                fixture.detectChanges();

                expect(inputEl.disabled).toBe(true);
            });

            it('should disable toggle when form control disabled', () => {
                expect(testComponent.datepickerToggle().disabled).toBe(false);

                testComponent.formControl.disable();
                fixture.detectChanges();

                expect(testComponent.datepickerToggle().disabled).toBe(true);
            });

            it('should report a parse error while the browser rejects the input as bad', () => {
                const inputEl: HTMLInputElement = fixture.debugElement.query(By.css('input')).nativeElement;

                // What a native date input reports for text it cannot parse: no value, but bad input.
                Object.defineProperty(inputEl, 'validity', { value: { badInput: true } });
                dispatchFakeEvent(inputEl, 'blur');

                expect(testComponent.formControl.hasError('kbqDatepickerParse')).toBe(true);
            });

            it('should leave ESCAPE, the selection and the form alone while the calendar is closed', async () => {
                vi.useFakeTimers();

                const inputEl: HTMLInputElement = fixture.debugElement.query(By.css('input')).nativeElement;
                const valueChanges = vi.fn();

                testComponent.formControl.setValue(DateTime.local(2024, 5, 17));
                fixture.detectChanges();
                testComponent.formControl.valueChanges.subscribe(valueChanges);

                inputEl.focus();
                inputEl.setSelectionRange(0, 2);

                const escape = dispatchKeyboardEvent(inputEl, 'keydown', ESCAPE);

                await vi.runOnlyPendingTimersAsync();

                expect(escape.defaultPrevented).toBe(false);
                expect([inputEl.selectionStart, inputEl.selectionEnd]).toEqual([0, 2]);

                inputEl.value = '17.0';
                dispatchKeyboardEvent(inputEl, 'keydown', ESCAPE);
                await vi.runOnlyPendingTimersAsync();

                expect(valueChanges).not.toHaveBeenCalled();
            });
        });

        describe('ErrorStateMatcher', () => {
            describe(ErrorStateMatcher.name, () => {
                it('should not be in error state initially when invalid but untouched', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(false);
                });

                it('should be in error state when invalid and touched', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.componentInstance.form.controls.date.markAsTouched();
                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(true);
                });

                it('should apply kbq-error class to the datepicker toggle icon when invalid and touched', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.detectChanges();

                    expect(getDatepickerToggleIconElement(fixture).classList.contains('kbq-error')).toBe(false);

                    fixture.componentInstance.form.controls.date.markAsTouched();
                    fixture.detectChanges();

                    expect(getDatepickerToggleIconElement(fixture).classList.contains('kbq-error')).toBe(true);
                });

                it('should be in error state when form is submitted and control is invalid', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    // Bind [formGroup] first: submitting an unbound FormGroupDirective throws.
                    fixture.detectChanges();
                    getSubmitButton(fixture).click();
                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(true);
                });

                it('should call errorStateMatcher and update errorState on blur', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.detectChanges();

                    const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                    expect(spy).not.toHaveBeenCalled();
                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(false);

                    // focus first so that subsequent blur triggers focusChanged and marks control as touched
                    getDatepickerInputElement(fixture).dispatchEvent(new Event('focus'));
                    getDatepickerInputElement(fixture).dispatchEvent(new Event('blur'));
                    fixture.detectChanges();

                    expect(spy).toHaveBeenCalled();
                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(true);
                });
            });

            describe(ShowOnFormSubmitErrorStateMatcher.name, () => {
                it('should not be in error state when invalid and touched but form not submitted', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                    fixture.componentInstance.form.controls.date.markAsTouched();
                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(false);
                });

                it('should be in error state after form is submitted when invalid', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                    fixture.detectChanges();

                    getSubmitButton(fixture).click();
                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(true);
                });

                it('should call errorStateMatcher and NOT update errorState on blur', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.detectChanges();

                    fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                    fixture.detectChanges();

                    const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                    expect(spy).not.toHaveBeenCalled();
                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(false);

                    getDatepickerInputElement(fixture).dispatchEvent(new Event('focus'));
                    getDatepickerInputElement(fixture).dispatchEvent(new Event('blur'));
                    fixture.detectChanges();

                    expect(spy).toHaveBeenCalled();
                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(false);
                });
            });

            describe(ShowOnControlDirtyErrorStateMatcher.name, () => {
                it('should not be in error state when invalid but pristine', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(false);
                });

                it('should be in error state when invalid and dirty', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                    fixture.componentInstance.form.controls.date.markAsDirty();
                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(true);
                });

                it('should call errorStateMatcher and NOT update errorState on blur', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.detectChanges();

                    fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                    fixture.detectChanges();

                    const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                    expect(spy).not.toHaveBeenCalled();
                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(false);

                    getDatepickerInputElement(fixture).dispatchEvent(new Event('focus'));
                    getDatepickerInputElement(fixture).dispatchEvent(new Event('blur'));
                    fixture.detectChanges();

                    expect(spy).toHaveBeenCalled();
                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(false);
                });
            });

            describe('custom ErrorStateMatcher', () => {
                it('should override errorStateMatcher via kbqErrorStateMatcherProvider', () => {
                    const fixture = createComponent(DatepickerWithDIErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(true);

                    fixture.componentInstance.form.controls.date.markAsTouched();
                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(false);
                });

                it('should use custom errorStateMatcher', () => {
                    const fixture = createComponent(DatepickerWithErrorStateMatcher, [KbqLuxonDateModule]);

                    fixture.componentInstance.errorStateMatcher = customErrorStateMatcher;
                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(true);

                    fixture.componentInstance.form.controls.date.markAsTouched();
                    fixture.detectChanges();

                    expect(fixture.componentInstance.datepickerInput().errorState()).toBe(false);
                });
            });
        });

        describe('async validation', () => {
            it('should emit VALID via statusChanges on blur', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerControlWithAsyncValidators, [KbqLuxonDateModule]);

                fixture.detectChanges();

                const { datepickerInput, control } = fixture.componentInstance;
                const statuses: FormControlStatus[] = [];

                const subscription = control.statusChanges!.subscribe((status) => statuses.push(status));

                control.setValue(DateTime.local(2020, 1, 1));

                expect(control.status).toBe('PENDING');
                expect(statuses).toEqual(['PENDING']);

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

                expect(control.status).toBe('VALID');
                expect(statuses).toEqual(['PENDING', 'VALID']);

                datepickerInput().onBlur();
                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

                expect(control.status).toBe('VALID');
                expect(statuses).toEqual(['PENDING', 'VALID']);

                subscription.unsubscribe();
            });
        });

        describe('datepicker with kbq-datepicker-toggle', () => {
            let fixture: ComponentFixture<DatepickerWithToggle>;
            let testComponent: DatepickerWithToggle;

            beforeEach(() => {
                vi.useFakeTimers();
                fixture = createComponent(DatepickerWithToggle, [KbqLuxonDateModule]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.datepicker().close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            });

            it('should not throw when typing into an input without a form control', async () => {
                await expect(typeIntoDatepickerInput(fixture, '1')).resolves.not.toThrow();
            });

            it('should not throw when blurring a partially typed input without a form control', async () => {
                await typeIntoDatepickerInput(fixture, '1.2');

                expect(() => {
                    testComponent.input().onBlur();
                    vi.advanceTimersByTime(0);
                    vi.runOnlyPendingTimers();
                }).not.toThrow();
            });

            // The legacy `<kbq-datepicker-toggle>` (a wrapper around a real <button>) was
            // removed in v20.0.0 — the new `<kbq-datepicker-toggle-icon>` is an icon-only
            // directive whose host listens to (click) and projects an <i kbq-icon-button>.
            // Tests below query the host element directly instead of `By.css('button')`.
            it('should reflect the datepicker disabled state via aria-disabled on the toggle host', () => {
                testComponent.datepicker().disabled = true;
                fixture.detectChanges();

                const toggle = fixture.debugElement.query(By.css('kbq-datepicker-toggle-icon')).nativeElement;

                expect(toggle.getAttribute('aria-disabled')).toBe('true');

                dispatchMouseEvent(toggle, 'click');
                fixture.detectChanges();

                expect(testComponent.datepicker().opened).toBe(false);
            });

            it('should not open calendar when toggle clicked if input is disabled', () => {
                expect(testComponent.datepicker().disabled).toBe(false);

                testComponent.input().disabled.set(true);
                fixture.detectChanges();

                const toggle = fixture.debugElement.query(By.css('kbq-datepicker-toggle-icon')).nativeElement;

                expect(toggle.getAttribute('aria-disabled')).toBe('true');

                dispatchMouseEvent(toggle, 'click');
                fixture.detectChanges();

                expect(testComponent.datepicker().opened).toBe(false);
            });

            it('should not change focus on open/close calendar', () => {
                const input = fixture.debugElement.query(By.css('input')).nativeElement;

                fixture.detectChanges();

                input.focus();
                expect(document.activeElement).toBe(input);

                fixture.componentInstance.datepicker().open();
                fixture.detectChanges();

                const pane = document.querySelector('.cdk-overlay-pane')!;

                expect(pane).toBeTruthy();

                fixture.componentInstance.datepicker().close();
                fixture.detectChanges();

                expect(document.activeElement).toBe(input);
            });

            it('should toggle the kbq-active class on the inner icon-button while the datepicker is open', async () => {
                const innerIcon = fixture.debugElement.query(
                    By.css('kbq-datepicker-toggle-icon i[kbq-icon-button]')
                ).nativeElement;

                expect(innerIcon.classList).not.toContain('kbq-active');

                fixture.componentInstance.datepicker().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(innerIcon.classList).toContain('kbq-active');

                fixture.componentInstance.datepicker().close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(innerIcon.classList).not.toContain('kbq-active');
            });

            it('should return the focus to the input once a day is picked in a calendar opened from the toggle', async () => {
                clickWithMouse(getDatepickerToggleIconElement(fixture));
                fixture.detectChanges();

                clickWithMouse(document.querySelectorAll<HTMLElement>('.kbq-calendar__body-cell')[5]);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(testComponent.datepicker().opened).toBe(false);
                expect(document.activeElement).toBe(testComponent.input().elementRef.nativeElement);
            });

            it('should close on ESCAPE a calendar opened from the toggle', async () => {
                clickWithMouse(getDatepickerToggleIconElement(fixture));
                fixture.detectChanges();

                dispatchKeyboardEvent(document.activeElement!, 'keydown', ESCAPE);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(testComponent.datepicker().opened).toBe(false);
            });

            it('should close on ESCAPE pressed inside the calendar and return the focus to the input', async () => {
                clickWithMouse(getDatepickerToggleIconElement(fixture));
                fixture.detectChanges();

                const nextMonth = document.querySelector<HTMLElement>('.kbq-calendar-header__next-button')!;

                clickWithMouse(nextMonth);
                fixture.detectChanges();

                expect(document.activeElement).toBe(nextMonth);

                const escape = dispatchKeyboardEvent(nextMonth, 'keydown', ESCAPE);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(escape.defaultPrevented).toBe(true);
                expect(testComponent.datepicker().opened).toBe(false);
                expect(document.querySelector('.kbq-datepicker__content')).toBeNull();
                expect(document.activeElement).toBe(testComponent.input().elementRef.nativeElement);
            });

            it('should return the focus to the input when the toggle closes a calendar holding it', async () => {
                const toggle = getDatepickerToggleIconElement(fixture);

                clickWithMouse(toggle);
                fixture.detectChanges();

                const nextMonth = document.querySelector<HTMLElement>('.kbq-calendar-header__next-button')!;

                clickWithMouse(nextMonth);
                fixture.detectChanges();

                expect(document.activeElement).toBe(nextMonth);

                clickWithMouse(toggle);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(testComponent.datepicker().opened).toBe(false);
                expect(document.querySelector('.kbq-datepicker__content')).toBeNull();
                expect(document.activeElement).toBe(testComponent.input().elementRef.nativeElement);
            });

            it('should leave the focus where a press outside the calendar moved it', async () => {
                const outside = document.createElement('button');

                document.body.appendChild(outside);
                clickWithMouse(getDatepickerToggleIconElement(fixture));
                fixture.detectChanges();

                clickWithMouse(document.querySelector<HTMLElement>('.kbq-calendar-header__next-button')!);
                clickWithMouse(outside);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(testComponent.datepicker().opened).toBe(false);
                expect(document.activeElement).toBe(outside);

                outside.remove();
            });

            it('should close the month list of the calendar on ESCAPE and keep the calendar open', async () => {
                clickWithMouse(getDatepickerToggleIconElement(fixture));
                fixture.detectChanges();

                clickWithMouse(document.querySelector<HTMLElement>('.kbq-calendar-header__select-group button')!);
                await vi.runOnlyPendingTimersAsync();

                expect(document.querySelector('.kbq-calendar-select-panel')).not.toBeNull();

                dispatchKeyboardEvent(document.activeElement!, 'keydown', ESCAPE);
                await vi.runOnlyPendingTimersAsync();

                expect(document.querySelector('.kbq-calendar-select-panel')).toBeNull();
                expect(testComponent.datepicker().opened).toBe(true);

                dispatchKeyboardEvent(document.activeElement!, 'keydown', ESCAPE);
                await vi.runOnlyPendingTimersAsync();

                expect(testComponent.datepicker().opened).toBe(false);
                expect(document.activeElement).toBe(testComponent.input().elementRef.nativeElement);
            });

            it('should close on a second click on the toggle and open on the next one', async () => {
                const datepicker = testComponent.datepicker();
                const toggle = getDatepickerToggleIconElement(fixture);
                const events: string[] = [];

                datepicker.openedStream.subscribe(() => events.push('opened'));
                datepicker.closedStream.subscribe(() => events.push('closed'));

                clickWithMouse(toggle);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                clickWithMouse(toggle);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(datepicker.opened).toBe(false);
                expect(document.querySelector('.kbq-datepicker__content')).toBeNull();
                expect(events).toEqual(['opened', 'closed']);

                clickWithMouse(toggle);
                fixture.detectChanges();

                expect(datepicker.opened).toBe(true);
            });
        });

        describe('datepicker state read by an OnPush view', () => {
            it('should refresh the view when the datepicker is opened, closed and disabled from code', async () => {
                const fixture = createComponent(DatepickerWithStateReader, [KbqLuxonDateModule]);

                fixture.detectChanges();

                const datepicker = fixture.componentInstance.datepicker();
                const state = fixture.debugElement.query(By.css('.datepicker-state')).nativeElement;

                expect(state.textContent.trim()).toBe('closed enabled');

                datepicker.open();
                await fixture.whenStable();

                expect(state.textContent.trim()).toBe('opened enabled');

                datepicker.close();
                datepicker.disabled = true;
                await fixture.whenStable();

                expect(state.textContent.trim()).toBe('closed disabled');
            });
        });

        describe('datepicker with kbq-cleaner', () => {
            it('should follow the value written by a form control and by a binding', async () => {
                const fixture = createComponent(DatepickerWithCleaner, [KbqLuxonDateModule]);
                const host = fixture.componentInstance;
                const state = () => ({
                    empty: host.inputs().map((input) => input.empty()),
                    cleaners: fixture.debugElement.queryAll(By.css('.kbq-form-field__cleaner')).length
                });

                await fixture.whenStable();

                expect(state()).toEqual({ empty: [false, false], cleaners: 2 });

                host.control.setValue(null);
                host.value.set(null);
                await fixture.whenStable();

                expect(state()).toEqual({ empty: [true, true], cleaners: 0 });

                host.control.setValue(DateTime.local(2025, 1, 2));
                host.value.set(DateTime.local(2025, 1, 2));
                await fixture.whenStable();

                expect(state()).toEqual({ empty: [false, false], cleaners: 2 });
            });
        });

        describe('readonly', () => {
            let fixture: ComponentFixture<DatepickerReadonly>;
            let testComponent: DatepickerReadonly;

            beforeEach(() => {
                vi.useFakeTimers();
                fixture = createComponent(DatepickerReadonly, [KbqLuxonDateModule]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.datepicker().close();
                testComponent.reactiveDatepicker().close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            });

            it('should keep the input focusable with a selectable value', () => {
                const input = getDatepickerInputElement(fixture);

                expect(input.readOnly).toBe(true);

                input.focus();

                expect(document.activeElement).toBe(input);

                input.setSelectionRange(0, 2);

                expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
            });

            it('should hide the placeholder while readonly', () => {
                const input = getDatepickerInputElement(fixture);

                expect(input.getAttribute('placeholder')).toBeNull();

                testComponent.readonly = false;
                fixture.detectChanges();

                expect(input.getAttribute('placeholder')).toBeTruthy();
            });

            it('should add the kbq-form-field_readonly class to the form fields', () => {
                const formFields = fixture.debugElement.queryAll(By.css('kbq-form-field'));

                for (const formField of formFields) {
                    expect(formField.nativeElement.classList).toContain('kbq-form-field_readonly');
                }

                testComponent.readonly = false;
                fixture.detectChanges();

                for (const formField of formFields) {
                    expect(formField.nativeElement.classList).not.toContain('kbq-form-field_readonly');
                }
            });

            it('should hide the cleaner while readonly', () => {
                expect(fixture.debugElement.queryAll(By.css('.kbq-form-field__cleaner'))).toHaveLength(0);

                testComponent.readonly = false;
                fixture.detectChanges();

                expect(fixture.debugElement.queryAll(By.css('.kbq-form-field__cleaner'))).toHaveLength(2);
            });

            it('should not clear the value on Escape while readonly', () => {
                const input = getDatepickerInputElement(fixture);

                input.focus();

                dispatchKeyboardEvent(input, 'keydown', ESCAPE);
                fixture.detectChanges();

                expect(input.value).toBe('17.05.2024');
                expect(testComponent.selected).toEqual(DateTime.local(2024, 5, 17));
            });

            it('should not open the calendar from the toggle', () => {
                const toggle = fixture.debugElement.query(By.css('kbq-datepicker-toggle-icon')).nativeElement;

                expect(toggle.getAttribute('aria-disabled')).toBe('true');

                clickWithMouse(getDatepickerToggleIconElement(fixture));
                fixture.detectChanges();

                expect(testComponent.datepicker().opened).toBe(false);
                expect(document.querySelector('.cdk-overlay-pane')).toBeNull();
            });

            it('should not open the calendar on ALT + DOWN_ARROW', () => {
                const input = getDatepickerInputElement(fixture);

                const event = createKeyboardEvent('keydown', DOWN_ARROW);

                Object.defineProperty(event, 'altKey', { get: () => true });

                dispatchEvent(input, event);
                fixture.detectChanges();

                expect(testComponent.datepicker().opened).toBe(false);
                expect(document.querySelector('.cdk-overlay-pane')).toBeNull();
            });

            it('should not open the calendar from code', () => {
                testComponent.datepicker().open();
                testComponent.reactiveDatepicker().open();
                fixture.detectChanges();

                expect(testComponent.datepicker().opened).toBe(false);
                expect(testComponent.reactiveDatepicker().opened).toBe(false);
                expect(document.querySelector('.cdk-overlay-pane')).toBeNull();
            });

            it('should keep the value on arrow keys', async () => {
                const input = getDatepickerInputElement(fixture);

                input.focus();
                input.setSelectionRange(0, 2);

                dispatchEvent(input, createKeyboardEvent('keydown', UP_ARROW));
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                expect(input.value).toBe('17.05.2024');
                expect(testComponent.selected).toEqual(DateTime.local(2024, 5, 17));
            });

            it('should keep the value on paste', async () => {
                await pasteIntoDatepickerInput(fixture, '01.01.2020');

                expect(getDatepickerInputElement(fixture).value).toBe('17.05.2024');
                expect(testComponent.selected).toEqual(DateTime.local(2024, 5, 17));
            });

            it('should keep a reactive form control unchanged on arrow keys and paste', async () => {
                const reactiveInput = fixture.debugElement.queryAll(By.directive(KbqDatepickerInput))[1]!
                    .nativeElement as HTMLInputElement;

                reactiveInput.focus();
                reactiveInput.setSelectionRange(0, 2);

                dispatchEvent(reactiveInput, createKeyboardEvent('keydown', UP_ARROW));
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                fixture.debugElement.queryAll(By.directive(KbqDatepickerInput))[1]!.triggerEventHandler('paste', {
                    preventDefault: () => null,
                    clipboardData: { getData: () => '01.01.2020' }
                });
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                expect(reactiveInput.value).toBe('17.05.2024');
                expect(testComponent.control.value).toEqual(DateTime.local(2024, 5, 17));
            });

            it('should still render form control writes while readonly', async () => {
                testComponent.control.setValue(DateTime.local(2025, 1, 2));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                const reactiveInput = fixture.debugElement.queryAll(By.directive(KbqDatepickerInput))[1]!
                    .nativeElement as HTMLInputElement;

                expect(reactiveInput.value).toBe('02.01.2025');
            });

            it('should close an open calendar and drop a pick made after readonly turns on', async () => {
                testComponent.readonly = false;
                fixture.detectChanges();

                const datepicker = testComponent.datepicker();
                const datepickerInput = fixture.debugElement
                    .queryAll(By.directive(KbqDatepickerInput))[0]!
                    .injector.get(KbqDatepickerInput);
                const dateChangeSpy = vi.fn();

                datepicker.open();
                fixture.detectChanges();

                expect(datepicker.opened).toBe(true);

                const dayCell = document.querySelectorAll<HTMLElement>('.kbq-calendar__body-cell')[5]!;

                testComponent.readonly = true;
                fixture.detectChanges();

                expect(datepicker.opened).toBe(false);

                const subscription = datepickerInput.dateChange.subscribe(dateChangeSpy);

                clickWithMouse(dayCell);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                expect(testComponent.selected).toEqual(DateTime.local(2024, 5, 17));
                expect(dateChangeSpy).not.toHaveBeenCalled();

                subscription.unsubscribe();
            });

            it('should ignore text the element holds on blur while readonly', () => {
                const input = getDatepickerInputElement(fixture);

                testComponent.readonly = false;
                fixture.detectChanges();

                input.focus();
                fixture.detectChanges();

                input.value = '01.01.2020';

                testComponent.readonly = true;
                fixture.detectChanges();

                dispatchFakeEvent(input, 'blur');
                fixture.detectChanges();

                expect(testComponent.selected).toEqual(DateTime.local(2024, 5, 17));
                expect(testComponent.control.value).toEqual(DateTime.local(2024, 5, 17));
                expect(testComponent.control.dirty).toBe(false);

                // The text goes with the model: a read-only field is the one the user cannot correct.
                expect(input.value).toBe('17.05.2024');
            });
        });

        describe('datepicker with a static readonly attribute', () => {
            it('should apply a static readonly attribute', () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerReadonlyAttribute, [KbqLuxonDateModule]);

                fixture.detectChanges();

                const input = getDatepickerInputElement(fixture);

                expect(input.readOnly).toBe(true);
                expect(input.getAttribute('placeholder')).toBeNull();

                fixture.componentInstance.datepicker().open();
                fixture.detectChanges();

                expect(fixture.componentInstance.datepicker().opened).toBe(false);
                expect(document.querySelector('.cdk-overlay-pane')).toBeNull();
            });
        });

        describe('datepicker with the read-only state of the element set without the input', () => {
            it('should keep a readonly attribute the template binds', () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerReadonlyAttrBinding, [KbqLuxonDateModule]);

                fixture.detectChanges();

                const input = getDatepickerInputElement(fixture);

                expect(input.readOnly).toBe(true);
                expect(input.getAttribute('readonly')).toBe('');
            });

            it('should keep a read-only state set on the element before the first pass', () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerReadonlyPlain, [KbqLuxonDateModule]);
                const input = getDatepickerInputElement(fixture);

                input.readOnly = true;

                fixture.detectChanges();

                expect(input.readOnly).toBe(true);
            });
        });

        describe('datepicker with custom kbq-datepicker-toggle icon', () => {
            it('should render the projected custom icon and suppress the default kbq-icon-button', async () => {
                vi.useFakeTimers();

                const fixture = createComponent(DatepickerWithCustomIcon, [KbqLuxonDateModule]);

                fixture.detectChanges();

                const host = fixture.nativeElement.querySelector('kbq-datepicker-toggle-icon');

                expect(host).toBeTruthy();
                // Projected custom icon is rendered inside the host.
                expect(host.querySelector('.custom-icon')).toBeTruthy();
                // And the default <i kbq-icon-button="kbq-calendar-o_16"> is NOT projected
                // (ng-content fallback is replaced by user-supplied content).
                expect(host.querySelector('i[kbq-icon-button]')).toBeFalsy();
            });
        });

        describe('datepicker with min and max dates and validation', () => {
            let fixture: ComponentFixture<DatepickerWithMinAndMaxValidation>;
            let testComponent: DatepickerWithMinAndMaxValidation;

            beforeEach(() => {
                fixture = createComponent(DatepickerWithMinAndMaxValidation, [KbqLuxonDateModule]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(() => {
                testComponent.datepicker().close();
                fixture.detectChanges();
            });

            it('should mark invalid when value is before min', async () => {
                vi.useFakeTimers();

                testComponent.date = DateTime.local(2009, 12, 31);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(fixture.debugElement.query(By.css('input')).nativeElement.classList).toContain('ng-invalid');
            });

            it('should mark invalid when value is after max', async () => {
                vi.useFakeTimers();

                testComponent.date = DateTime.local(2020, 1, 2);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                fixture.detectChanges();

                expect(fixture.debugElement.query(By.css('input')).nativeElement.classList).toContain('ng-invalid');
            });

            it('should not mark invalid when value equals min', async () => {
                vi.useFakeTimers();

                testComponent.date = testComponent.minDate!;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(fixture.debugElement.query(By.css('input')).nativeElement.classList).not.toContain('ng-invalid');
            });

            it('should not mark invalid when value equals max', async () => {
                vi.useFakeTimers();

                testComponent.date = testComponent.maxDate;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(fixture.debugElement.query(By.css('input')).nativeElement.classList).not.toContain('ng-invalid');
            });

            it('should not mark invalid when value is between min and max', async () => {
                vi.useFakeTimers();

                testComponent.date = DateTime.local(2010, 1, 2);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(fixture.debugElement.query(By.css('input')).nativeElement.classList).not.toContain('ng-invalid');
            });

            it('should mark invalid when a date before min is typed', async () => {
                vi.useFakeTimers();

                await typeIntoDatepickerInput(fixture, '31.12.2009');

                expect(getDatepickerNgModel(fixture).errors).toHaveProperty('kbqDatepickerMin');
            });

            it('should mark invalid when a date after max is typed', async () => {
                vi.useFakeTimers();

                await typeIntoDatepickerInput(fixture, '02.01.2020');

                expect(getDatepickerNgModel(fixture).errors).toHaveProperty('kbqDatepickerMax');
            });

            it('should stay valid when a date inside the range is typed', async () => {
                vi.useFakeTimers();

                await typeIntoDatepickerInput(fixture, '02.01.2010');

                expect(getDatepickerNgModel(fixture).errors).toBeNull();
            });

            it('should mark invalid when a date before min is pasted', async () => {
                vi.useFakeTimers();

                await pasteIntoDatepickerInput(fixture, '31.12.2009');

                expect(getDatepickerNgModel(fixture).errors).toHaveProperty('kbqDatepickerMin');
            });
            it('should re-validate when min changes', async () => {
                vi.useFakeTimers();

                testComponent.date = DateTime.local(2015, 6, 15);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getDatepickerNgModel(fixture).errors).toBeNull();

                testComponent.minDate = DateTime.local(2016, 1, 1);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getDatepickerNgModel(fixture).errors).toHaveProperty('kbqDatepickerMin');
            });

            it('should lift min when its binding becomes unset', async () => {
                testComponent.date = DateTime.local(2009, 12, 31);
                fixture.detectChanges();
                await fixture.whenStable();

                expect(getDatepickerNgModel(fixture).errors).toHaveProperty('kbqDatepickerMin');

                testComponent.minDate = undefined;
                fixture.detectChanges();
                await fixture.whenStable();

                expect(getDatepickerNgModel(fixture).errors).toBeNull();
            });

            it('should keep a max written in code while the bound one does not change', async () => {
                const datepickerInput = fixture.debugElement
                    .query(By.directive(KbqDatepickerInput))
                    .injector.get(KbqDatepickerInput);

                testComponent.date = DateTime.local(2015, 6, 15);
                fixture.detectChanges();
                await fixture.whenStable();

                datepickerInput.max = DateTime.local(2015, 1, 1);
                testComponent.minDate = DateTime.local(2010, 1, 2);
                fixture.detectChanges();
                await fixture.whenStable();

                expect(getDatepickerNgModel(fixture).errors).toHaveProperty('kbqDatepickerMax');
            });

            it('should ignore an invalid min', async () => {
                vi.useFakeTimers();

                testComponent.minDate = DateTime.invalid('unparseable');
                testComponent.date = DateTime.local(2015, 6, 15);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getDatepickerNgModel(fixture).errors).toBeNull();
            });

            it('should ignore an invalid max', async () => {
                vi.useFakeTimers();

                testComponent.maxDate = DateTime.invalid('unparseable');
                testComponent.date = DateTime.local(2015, 6, 15);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getDatepickerNgModel(fixture).errors).toBeNull();
            });

            it('should not report a range error for an unparseable value', async () => {
                vi.useFakeTimers();

                testComponent.date = DateTime.invalid('unparseable');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getDatepickerNgModel(fixture).errors).toBeNull();
            });

            it('should change selected year in calendar if input year is less than MIN', async () => {
                vi.useFakeTimers();

                fixture.componentInstance.datepicker().open();
                fixture.detectChanges();

                const yearSelectValuePath = '.kbq-calendar-header__select-group kbq-select .kbq-button_transparent';
                const invalidYearLessThanMin = 2014;

                await typeIntoDatepickerInput(fixture, `01.01.${invalidYearLessThanMin}`);

                expect(fixture.componentInstance.date?.year).not.toEqual(fixture.componentInstance.minDate?.year);
                expect(fixture.componentInstance.date?.year).toEqual(invalidYearLessThanMin);
                expect(
                    fixture.debugElement.queryAll(By.css(yearSelectValuePath))[1].nativeElement.textContent
                ).toContain(invalidYearLessThanMin.toString());
            });
        });

        describe('datepicker with filter and validation', () => {
            let fixture: ComponentFixture<DatepickerWithFilterAndValidation>;
            let testComponent: DatepickerWithFilterAndValidation;

            beforeEach(() => {
                vi.useFakeTimers();
                fixture = createComponent(DatepickerWithFilterAndValidation, [KbqLuxonDateModule]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.datepicker().close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            });

            it('should mark input invalid', async () => {
                testComponent.date = DateTime.local(2017, 1, 1);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(fixture.debugElement.query(By.css('input')).nativeElement.classList).toContain('ng-invalid');

                testComponent.date = DateTime.local(2017, 1, 2);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(fixture.debugElement.query(By.css('input')).nativeElement.classList).not.toContain('ng-invalid');
            });

            it('should stop filtering once the bound filter turns undefined', async () => {
                testComponent.date = DateTime.local(2017, 1, 1);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getDatepickerInputElement(fixture).classList).toContain('ng-invalid');

                testComponent.filter = undefined;
                fixture.detectChanges();

                expect(getDatepickerInputElement(fixture).classList).not.toContain('ng-invalid');
            });

            it('should disable filtered calendar cells', () => {
                fixture.detectChanges();

                testComponent.datepicker().open();
                fixture.detectChanges();

                const cells = document.querySelectorAll('.kbq-calendar__body-cell-content');

                expect(cells[0].classList).toContain('kbq-disabled');
                expect(cells[1].classList).not.toContain('kbq-disabled');
            });
        });

        describe('datepicker with change and input events', () => {
            let fixture: ComponentFixture<DatepickerWithChangeAndInputEvents>;
            let testComponent: DatepickerWithChangeAndInputEvents;
            let inputEl: HTMLInputElement;
            let onDateChangeSpyFn: MockInstance;
            let onChangeSpyFn: MockInstance;
            let onDateInputSpyFn: MockInstance;

            beforeEach(() => {
                fixture = createComponent(DatepickerWithChangeAndInputEvents, [KbqLuxonDateModule]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
                inputEl = fixture.debugElement.query(By.css('input')).nativeElement;

                onChangeSpyFn = vi.spyOn(testComponent, 'onChange');
                onDateInputSpyFn = vi.spyOn(testComponent, 'onDateInput');
                onDateChangeSpyFn = vi.spyOn(testComponent, 'onDateChange');
            });

            afterEach(() => {
                testComponent.datepicker().close();
                fixture.detectChanges();
            });

            it('should fire input and dateInput events when user types input', async () => {
                vi.useFakeTimers();

                expect(onDateInputSpyFn).not.toHaveBeenCalled();

                await typeIntoDatepickerInput(fixture, '01.01.2001');

                expect(onDateInputSpyFn).toHaveBeenCalled();
            });

            it('should fire change and dateChange events when user commits typed input', async () => {
                vi.useFakeTimers();

                expect(onChangeSpyFn).not.toHaveBeenCalled();
                expect(onDateChangeSpyFn).not.toHaveBeenCalled();
                expect(onDateInputSpyFn).not.toHaveBeenCalled();

                dispatchFakeEvent(inputEl, 'change');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(onChangeSpyFn).toHaveBeenCalled();
                expect(onDateChangeSpyFn).toHaveBeenCalled();
                expect(onDateInputSpyFn).not.toHaveBeenCalled();
            });

            it('should emit dateChange once when the native change precedes blur', async () => {
                vi.useFakeTimers();

                inputEl.focus();
                fixture.detectChanges();

                await typeIntoDatepickerInput(fixture, '12.12.2011');

                dispatchFakeEvent(inputEl, 'change');
                fixture.detectChanges();
                dispatchFakeEvent(inputEl, 'blur');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(onDateChangeSpyFn).toHaveBeenCalledTimes(1);

                const event = onDateChangeSpyFn.mock.calls[0]![0] as KbqDatepickerInputEvent<DateTime>;

                expect(event.value?.toISODate()).toBe('2011-12-12');
            });

            it('should emit dateChange for a typed date committed after a calendar pick', async () => {
                vi.useFakeTimers();

                testComponent.datepicker().open();
                fixture.detectChanges();

                const cells = document.querySelectorAll('.kbq-calendar__body-cell');

                dispatchMouseEvent(cells[0], 'click');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(onDateChangeSpyFn).toHaveBeenCalledTimes(1);

                await typeIntoDatepickerInput(fixture, '13.12.2011');

                dispatchFakeEvent(inputEl, 'blur');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(onDateChangeSpyFn).toHaveBeenCalledTimes(2);

                const event = onDateChangeSpyFn.mock.calls[1]![0] as KbqDatepickerInputEvent<DateTime>;

                expect(event.value?.toISODate()).toBe('2011-12-13');
            });

            it('should update the form value on an edit inside a segment', async () => {
                vi.useFakeTimers();

                await typeIntoDatepickerInput(fixture, '17.05.2024');

                expect(testComponent.value?.toISODate()).toBe('2024-05-17');

                inputEl.setSelectionRange(0, 0);
                pressKey(inputEl, '1');
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                const expected = DateTime.fromFormat(inputEl.value, 'dd.MM.yyyy');

                expect(expected.isValid).toBe(true);
                expect(testComponent.value?.toISODate()).toBe(expected.toISODate());
            });

            it('should insert Persian digits typed as keys', async () => {
                vi.useFakeTimers();

                inputEl.focus();
                fixture.detectChanges();

                pressKey(inputEl, '۵');
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                expect(inputEl.value).toBe('05.мм.гггг');
            });

            it('should not restore an edit undone over a programmatic write', async () => {
                vi.useFakeTimers();

                await typeIntoDatepickerInput(fixture, '12.12.2011');

                testComponent.value = DateTime.local(2020, 1, 2);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(inputEl.value).toBe('02.01.2020');

                inputEl.focus();
                fixture.detectChanges();
                dispatchEvent(inputEl, new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, cancelable: true }));
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                expect(testComponent.value).toEqual(DateTime.local(2020, 1, 2));
                expect(inputEl.value).toBe('02.01.2020');
            });

            it('should fire dateInput event when user selects calendar date', async () => {
                vi.useFakeTimers();

                expect(onChangeSpyFn).not.toHaveBeenCalled();
                expect(onDateInputSpyFn).not.toHaveBeenCalled();

                expect(onDateChangeSpyFn).not.toHaveBeenCalled();

                testComponent.datepicker().open();
                fixture.detectChanges();

                const cells = document.querySelectorAll('.kbq-calendar__body-cell');

                dispatchMouseEvent(cells[0], 'click');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(onChangeSpyFn).not.toHaveBeenCalled();
                expect(onDateInputSpyFn).not.toHaveBeenCalled();

                expect(onDateChangeSpyFn).toHaveBeenCalled();
            });

            it('should not fire the dateInput event if the value has not changed', async () => {
                vi.useFakeTimers();

                expect(onDateInputSpyFn).not.toHaveBeenCalled();

                await typeIntoDatepickerInput(fixture, '12.12.2011');

                expect(onDateInputSpyFn).toHaveBeenCalledTimes(1);

                await typeIntoDatepickerInput(fixture, '12.12.2011');

                expect(onDateInputSpyFn).toHaveBeenCalledTimes(1);
            });

            it('should set datepicker selected value to null when input cleaned up', async () => {
                vi.useFakeTimers();

                expect(onDateInputSpyFn).not.toHaveBeenCalled();

                inputEl.value = '12.12.2011';
                dispatchKeyboardEvent(inputEl, 'keydown', ENTER);
                dispatchFakeEvent(inputEl, 'change');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                inputEl.value = '';
                dispatchKeyboardEvent(inputEl, 'keydown', ENTER);
                dispatchFakeEvent(inputEl, 'change');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(onDateChangeSpyFn).toHaveBeenCalledWith(expect.objectContaining({ value: null }));
                expect(testComponent.datepicker().selected).toBeNull();
            });
        });

        describe('with ISO 8601 strings as input', () => {
            let fixture: ComponentFixture<DatepickerWithISOStrings>;
            let testComponent: DatepickerWithISOStrings;

            beforeEach(() => {
                fixture = createComponent(DatepickerWithISOStrings, [KbqLuxonDateModule]);
                testComponent = fixture.componentInstance;
            });

            afterEach(() => {
                testComponent.datepicker().close();
                fixture.detectChanges();
            });

            it('should coerce ISO strings', async () => {
                vi.useFakeTimers();

                expect(() => fixture.detectChanges()).not.toThrow();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(testComponent.datepicker().startAt?.toISO()).toEqual(DateTime.local(2017, 7, 1).toISO());
            });

            // writeValue deserializes the ISO string, but setControl's valueChanges subscription then stores the
            // raw control value in the input, so its value stays a string.
            // eslint-disable-next-line vitest/no-disabled-tests -- documents the defect described above until it is fixed
            it.skip('should coerce an ISO string bound through ngModel', async () => {
                vi.useFakeTimers();

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(testComponent.datepickerInput().value()?.toISO()).toEqual(DateTime.local(2017, 6, 1).toISO());
            });
        });

        describe('with events', () => {
            let fixture: ComponentFixture<DatepickerWithEvents>;
            let testComponent: DatepickerWithEvents;

            beforeEach(() => {
                fixture = createComponent(DatepickerWithEvents, [KbqLuxonDateModule]);
                fixture.detectChanges();
                testComponent = fixture.componentInstance;
            });

            it('should dispatch an event when a datepicker is opened', () => {
                testComponent.datepicker().open();
                fixture.detectChanges();

                expect(testComponent.openedSpy).toHaveBeenCalled();
            });

            it('should dispatch an event when a datepicker is closed', async () => {
                vi.useFakeTimers();

                testComponent.datepicker().open();
                fixture.detectChanges();

                testComponent.datepicker().close();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(testComponent.closedSpy).toHaveBeenCalled();
            });
        });

        describe('datepicker that opens on focus', () => {
            let fixture: ComponentFixture<DatepickerOpeningOnFocus>;
            let testComponent: DatepickerOpeningOnFocus;
            let input: HTMLInputElement;

            beforeEach(() => {
                fixture = createComponent(DatepickerOpeningOnFocus, [KbqLuxonDateModule]);
                fixture.detectChanges();
                testComponent = fixture.componentInstance;
                input = fixture.debugElement.query(By.css('input')).nativeElement;
            });

            it('should not reopen if the browser fires the focus event asynchronously', async () => {
                vi.useFakeTimers();

                // Open initially by focusing.
                input.focus();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                // Due to some browser limitations we can't install a stub on `document.activeElement`
                // so instead we have to override the previously-focused element manually.
                (fixture.componentInstance.datepicker() as any)._focusedElementBeforeOpen = input;

                // Ensure that the datepicker is actually open.
                expect(testComponent.datepicker().opened).toBe(true);

                // Close the datepicker.
                testComponent.datepicker().close();
                fixture.detectChanges();

                // Schedule the input to be focused asynchronously.
                input.focus();
                fixture.detectChanges();

                // Flush out the scheduled tasks.
                await vi.runOnlyPendingTimersAsync();

                expect(testComponent.datepicker().opened).toBe(false);
            });
        });

        describe('datepicker directionality', () => {
            it('should pass along the directionality to the popup', () => {
                const fixture = createComponent(
                    StandardDatepicker,
                    [KbqLuxonDateModule],
                    [
                        {
                            provide: Directionality,
                            useValue: { value: 'rtl' }
                        }
                    ]
                );

                fixture.detectChanges();
                fixture.componentInstance.datepicker().open();
                fixture.detectChanges();

                const overlay = document.querySelector('.cdk-overlay-connected-position-bounding-box')!;

                expect(overlay.getAttribute('dir')).toBe('rtl');
            });

            it('should update the popup direction if the directionality value changes', async () => {
                vi.useFakeTimers();

                const dirProvider = { value: 'ltr' };
                const fixture = createComponent(
                    StandardDatepicker,
                    [KbqLuxonDateModule],
                    [
                        {
                            provide: Directionality,
                            useFactory: () => dirProvider
                        }
                    ]
                );

                fixture.detectChanges();
                fixture.componentInstance.datepicker().open();
                fixture.detectChanges();

                let overlay = document.querySelector('.cdk-overlay-connected-position-bounding-box')!;

                expect(overlay.getAttribute('dir')).toBe('ltr');

                fixture.componentInstance.datepicker().close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                dirProvider.value = 'rtl';
                fixture.componentInstance.datepicker().open();
                fixture.detectChanges();

                overlay = document.querySelector('.cdk-overlay-connected-position-bounding-box')!;

                expect(overlay.getAttribute('dir')).toBe('rtl');
                await vi.runOnlyPendingTimersAsync();
            });
        });
    });

    describe('with missing DateAdapter and KBQ_DATE_FORMATS', () => {
        it('should throw when created', () => {
            expect(() => createComponent(StandardDatepicker)).toThrow(/KbqDatepicker: No provider found for .*/);
        });
    });

    // `KbqModalService` builds the modal content from the root injector, so `KbqDatepickerModule`'s own
    // providers are out of reach there — `KBQ_DATEPICKER_SCROLL_STRATEGY` has to carry a root default for the
    // calendar to open at all. Every suite above pulls the module into the TestBed root, which hides the gap.
    describe('inside a modal', () => {
        beforeEach(() => {
            // Only the app-level date wiring is registered here. `KbqDatepickerModule` deliberately stays a
            // standalone import of the modal content component, which is where the reported app had it.
            TestBed.configureTestingModule({
                imports: [KbqLuxonDateModule, DatepickerInModalHost],
                providers: [{ provide: KBQ_DATE_FORMATS, useValue: KBQ_LUXON_DATE_FORMATS }]
            });
        });

        it('should open the calendar', async () => {
            vi.useFakeTimers();

            const overlayContainer = TestBed.inject(OverlayContainer);
            const fixture = TestBed.createComponent(DatepickerInModalHost);

            fixture.detectChanges();

            expect(() => {
                fixture.componentInstance.open();
                fixture.detectChanges();
                vi.advanceTimersByTime(MODAL_ANIMATE_DURATION);
            }).not.toThrow();

            const toggle = overlayContainer
                .getContainerElement()
                .querySelector<HTMLElement>('kbq-datepicker-toggle-icon');

            expect(toggle).not.toBeNull();

            expect(() => {
                toggle!.click();
                fixture.detectChanges();
                vi.advanceTimersByTime(500);
            }).not.toThrow();

            expect(overlayContainer.getContainerElement().querySelector('kbq-datepicker__content')).not.toBeNull();
        });

        // CDK hands a key to the topmost overlay listening for keys: the calendar's, while it is open.
        it('should close the calendar, and not the modal, on ESCAPE', async () => {
            vi.useFakeTimers();

            const container = TestBed.inject(OverlayContainer).getContainerElement();
            const fixture = TestBed.createComponent(DatepickerInModalHost);
            const modalClosing = vi.fn();

            fixture.detectChanges();
            fixture.componentInstance.open().beforeClose.subscribe(modalClosing);
            await vi.advanceTimersByTimeAsync(MODAL_ANIMATE_DURATION);

            const input = container.querySelector<HTMLInputElement>('input')!;
            const openCalendar = async () => {
                clickWithMouse(container.querySelector<HTMLElement>('kbq-datepicker-toggle-icon i[kbq-icon-button]')!);
                await vi.runOnlyPendingTimersAsync();
            };
            const pressEscape = async (target: Element) => {
                dispatchKeyboardEvent(target, 'keydown', ESCAPE);
                await vi.runOnlyPendingTimersAsync();
            };

            await openCalendar();
            await pressEscape(input);

            expect(container.querySelector('.kbq-datepicker__content')).toBeNull();
            expect(modalClosing).not.toHaveBeenCalled();

            await openCalendar();

            const nextMonth = container.querySelector<HTMLElement>('.kbq-calendar-header__next-button')!;

            clickWithMouse(nextMonth);
            await pressEscape(nextMonth);

            expect(container.querySelector('.kbq-datepicker__content')).toBeNull();
            expect(document.activeElement).toBe(input);
            expect(modalClosing).not.toHaveBeenCalled();

            await pressEscape(input);

            expect(modalClosing).toHaveBeenCalledTimes(1);
        });
    });

    describe('placeholder', () => {
        const renderPlaceholder = (providers: Provider[]): { placeholder: string; focusedValue: string } => {
            TestBed.configureTestingModule({ imports: [LuxonDateModule, DatepickerWithDefaultPlaceholder], providers });

            const fixture = TestBed.createComponent(DatepickerWithDefaultPlaceholder);

            fixture.detectChanges();

            const input = getDatepickerInputElement(fixture);

            expect(input.value).toBe('');
            input.focus();

            return { placeholder: input.placeholder, focusedValue: input.value };
        };

        it('should follow LOCALE_ID without a locale service', () => {
            const { placeholder, focusedValue } = renderPlaceholder([{ provide: LOCALE_ID, useValue: 'en-US' }]);

            expect(placeholder).toBe('yyyy-mm-dd');
            expect(focusedValue).toBe('yyyy-mm-dd');
        });

        it('should follow KBQ_DATE_LOCALE without a locale service', () => {
            const { placeholder, focusedValue } = renderPlaceholder([{ provide: KBQ_DATE_LOCALE, useValue: 'es-LA' }]);

            expect(placeholder).toBe('dd/mm/aaaa');
            expect(focusedValue).toBe('dd/mm/aaaa');
        });

        it('should name the format the input takes for a date locale the library ships no strings for', () => {
            const { placeholder, focusedValue } = renderPlaceholder([{ provide: KBQ_DATE_LOCALE, useValue: 'zh-CN' }]);

            expect(placeholder).toBe('yyyy/mm/dd');
            expect(focusedValue).toBe('yyyy/mm/dd');
        });

        it('should name the format KBQ_DATE_FORMATS sets rather than the one of the date locale', () => {
            const { placeholder, focusedValue } = renderPlaceholder([
                { provide: LOCALE_ID, useValue: 'en-US' },
                { provide: KBQ_DATE_FORMATS, useValue: { dateInput: 'dd.MM.yyyy' } }
            ]);

            expect(placeholder).toBe('dd.mm.yyyy');
            expect(focusedValue).toBe('dd.mm.yyyy');
        });

        it('should follow the date locale of a date adapter provided on a component', () => {
            TestBed.configureTestingModule({
                imports: [DatepickerWithOwnDateAdapter],
                providers: [{ provide: KBQ_DATE_LOCALE, useValue: 'ru-RU' }]
            });

            const fixture = TestBed.createComponent(DatepickerWithOwnDateAdapter);

            fixture.detectChanges();

            const input = getDatepickerInputElement(fixture);

            expect(input.placeholder).toBe('yyyy-mm-dd');
            expect(input.value).toBe('');

            input.focus();
            expect(input.value).toBe('yyyy-mm-dd');
        });

        it('should keep the strings provided for the token', () => {
            const { placeholder, focusedValue } = renderPlaceholder([
                { provide: KBQ_DATE_LOCALE, useValue: 'zh-CN' },
                { provide: KBQ_DATEPICKER_LOCALE_CONFIGURATION, useValue: { placeholder: 'date' } }
            ]);

            expect(placeholder).toBe('date');
            expect(focusedValue).toBe('yyyy/mm/dd');
        });

        it('should apply kbqDatepickerLocaleConfigurationProvider over the date locale', () => {
            const { placeholder, focusedValue } = renderPlaceholder([
                { provide: KBQ_DATE_LOCALE, useValue: 'zh-CN' },
                kbqDatepickerLocaleConfigurationProvider({ placeholder: 'date' })
            ]);

            expect(placeholder).toBe('date');
            expect(focusedValue).toBe('yyyy/mm/dd');
        });

        it('should follow the locale service over KBQ_DATE_LOCALE', () => {
            const { placeholder, focusedValue } = renderPlaceholder([
                { provide: KBQ_DATE_LOCALE, useValue: 'en-US' },
                kbqLocaleIDProvider('pt-BR'),
                kbqLocaleServiceProvider()
            ]);

            expect(placeholder).toBe('dd/mm/yyyy');
            expect(focusedValue).toBe('dd/mm/yyyy');
        });
    });

    describe('required attribute', () => {
        const render = <T>(component: Type<T>): ComponentFixture<T> => {
            TestBed.configureTestingModule({ imports: [LuxonDateModule, component] });

            const fixture = TestBed.createComponent(component);

            fixture.detectChanges();

            return fixture;
        };

        it('should leave the attribute off an input without required', () => {
            const input = getDatepickerInputElement(render(DatepickerWithDefaultPlaceholder));

            expect(input.hasAttribute('required')).toBe(false);
            expect(input.checkValidity()).toBe(true);
        });

        it('should follow the required input', () => {
            const fixture = render(DatepickerWithRequired);
            const input = getDatepickerInputElement(fixture);

            // A boolean attribute is on whatever its value, so `required="false"` would make the input required.
            expect(input.hasAttribute('required')).toBe(false);
            expect(input.checkValidity()).toBe(true);

            fixture.componentInstance.required = true;
            fixture.detectChanges();

            expect(input.hasAttribute('required')).toBe(true);
            expect(input.checkValidity()).toBe(false);

            fixture.componentInstance.required = false;
            fixture.detectChanges();

            expect(input.hasAttribute('required')).toBe(false);
            expect(input.checkValidity()).toBe(true);
        });
    });

    // @koobiq/luxon-date-adapter carries locale data for a fixed set of locales, and its base constructor
    // calls setLocale before the subclass field that would widen it exists. KBQ_DATE_LOCALE: 'de-DE' therefore
    // throws inside the adapter constructor, before any assertion here runs.
    // eslint-disable-next-line vitest/no-disabled-tests -- documents the defect described above until it is fixed
    describe.skip('internationalization', () => {
        let fixture: ComponentFixture<DatepickerWithi18n>;
        let testComponent: DatepickerWithi18n;
        let input: HTMLInputElement;

        beforeEach(() => {
            fixture = createComponent(
                DatepickerWithi18n,
                [KbqLuxonDateModule],
                [{ provide: KBQ_DATE_LOCALE, useValue: 'de-DE' }]
            );
            fixture.detectChanges();
            testComponent = fixture.componentInstance;
            input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
        });

        it('should have the correct input value even when inverted date format', async () => {
            vi.useFakeTimers();

            const selected = DateTime.local(2017, 8, 1);

            testComponent.date = selected;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Normally the proper date format would 01.09.2017, but some browsers seem format the
            // date without the leading zero. (e.g. 1.9.2017).
            expect(input.value).toMatch(/0?1\.0?9\.2017/);
            expect(testComponent.datepickerInput().value).toBe(selected);
        });
    });

    describe('overlay layer', () => {
        it('should render the popup of an input inside the element into its overlay layer on every open', async () => {
            vi.useFakeTimers();

            const fixture = createComponent(DatepickerInOverlayLayer, [KbqLuxonDateModule]);

            fixture.detectChanges();

            const datepicker = fixture.componentInstance.datepicker();
            const getLayer = (): HTMLElement =>
                fixture.nativeElement.querySelector('[kbqOverlayLayer] > .kbq-overlay-layer');
            const getPopupHost = (): HTMLElement =>
                document.querySelector('.cdk-overlay-pane.kbq-datepicker__popup')!.parentElement!;

            datepicker.open();
            fixture.detectChanges();

            expect(getPopupHost().parentElement).toBe(getLayer());

            datepicker.close();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            datepicker.open();
            fixture.detectChanges();

            expect(getPopupHost().parentElement).toBe(getLayer());

            datepicker.close();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('called from an effect', () => {
        let fixture: ComponentFixture<DatepickerDrivenByEffect>;
        let host: DatepickerDrivenByEffect;

        const settle = async (): Promise<void> => {
            fixture.detectChanges();
            await fixture.whenStable();
        };

        beforeEach(async () => {
            fixture = createComponent(DatepickerDrivenByEffect, [KbqLuxonDateModule]);
            host = fixture.componentInstance;
            await settle();
        });

        it('should not make an effect that opens it re-run when it closes', async () => {
            host.action.set('open');
            await settle();

            expect(host.datepicker().opened).toBe(true);

            host.datepicker().close(false);
            await settle();

            expect(host.datepicker().opened).toBe(false);
            expect(host.runs).toBe(1);
        });

        it('should not loop when an effect toggles it', async () => {
            host.action.set('toggle');
            await settle();

            expect(host.datepicker().opened).toBe(true);
            expect(host.runs).toBe(1);

            host.datepicker().close(false);
            await settle();
        });

        it('should not make an effect that sets the form control run again', async () => {
            host.action.set('write');
            await settle();

            getDatepickerInputElement(fixture).focus();
            await settle();

            expect(host.datepickerInput().focused()).toBe(true);
            expect(host.runs).toBe(1);
        });
    });

    describe('text that is not a date', () => {
        const setup = (host: Type<DatepickerWithText> = DatepickerWithText) => {
            vi.useFakeTimers();

            const fixture = createComponent(host, [KbqLuxonDateModule]);

            fixture.detectChanges();

            const { control, datepickerInput } = fixture.componentInstance;
            const debugElement = fixture.debugElement.query(By.directive(KbqDatepickerInput));
            const input: HTMLInputElement = debugElement.nativeElement;
            const values: (string | null)[] = [];
            const incorrectInput = vi.fn();

            control.valueChanges.subscribe((value) => values.push(value?.toISODate() ?? null));
            datepickerInput().incorrectInput.subscribe(incorrectInput);

            const settle = async () => {
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();
            };

            return {
                control,
                input,
                values,
                incorrectInput,
                paste: async (text: string) => {
                    debugElement.triggerEventHandler('paste', {
                        preventDefault: () => null,
                        clipboardData: { getData: () => text }
                    });
                    await settle();
                },
                drop: async (text: string) => {
                    const preventDefault = vi.fn();

                    debugElement.triggerEventHandler('drop', { preventDefault, dataTransfer: { getData: () => text } });
                    await settle();

                    return preventDefault;
                },
                // An edit that comes with no keydown - an undo, an IME, autofill - followed by leaving the field.
                writeAndBlur: async (text: string) => {
                    dispatchFakeEvent(input, 'focus');
                    input.value = text;
                    dispatchFakeEvent(input, 'blur');
                    await settle();
                }
            };
        };

        it.each(['abc', '1a2b3c', '2024-05-17', '17', '17.05.20245', '17д05д2024'])(
            'should reject the pasted text "%s"',
            async (text) => {
                const { control, input, values, incorrectInput, paste } = setup();

                await paste(text);

                expect(input.value).toBe('17.05.2024');
                expect(control.value?.toISODate()).toBe('2024-05-17');
                expect(values).toEqual([]);
                expect(incorrectInput).toHaveBeenCalledTimes(1);
            }
        );

        it('should not report an empty paste as incorrect input', async () => {
            const { input, incorrectInput, paste } = setup();

            await paste('  ');

            expect(input.value).toBe('17.05.2024');
            expect(incorrectInput).not.toHaveBeenCalled();
        });

        it.each([
            ['18.05.2024', '2024-05-18'],
            [' 18/05/2024 ', '2024-05-18'],
            ['(18.05.2024).', '2024-05-18'],
            ['01.01.00', '2000-01-01'],
            ['18.5.24', '2024-05-18'],
            ['1.2.95', '1995-02-01'],
            ['12.12', '2024-12-12']
        ])('should take the pasted date "%s" at once', async (text, date) => {
            const { control, input, values, incorrectInput, paste } = setup();

            await paste(text);

            expect(control.value?.toISODate()).toBe(date);
            expect(input.value).toBe(DateTime.fromISO(date).toFormat('dd.MM.yyyy'));
            expect(values).toEqual([date]);
            expect(incorrectInput).not.toHaveBeenCalled();
        });

        it('should not cut the day of a date pasted into an empty field to the month pasted before', async () => {
            const { control, paste } = setup();

            await paste('15.02.2023');
            control.setValue(null);
            await paste('30.01.2024');

            expect(control.value?.toISODate()).toBe('2024-01-30');
        });

        it('should read a year of two zeros on blur as the paste does', async () => {
            const { control, writeAndBlur } = setup();

            await writeAndBlur('01.01.00');

            expect(control.value?.toISODate()).toBe('2000-01-01');
        });

        it('should keep the text and its error when the time zone changes', async () => {
            const { control, input, writeAndBlur } = setup();

            await writeAndBlur('abc');
            TestBed.inject(KbqDateTimezoneService).setTimezone('Asia/Tokyo');

            expect(input.value).toBe('abc');
            expect(control.errors).toEqual({ kbqDatepickerParse: { text: 'abc' } });
        });

        it('should not paste into a read-only field', async () => {
            const { input, values, paste } = setup();

            input.readOnly = true;
            await paste('18.05.2024');

            expect(input.value).toBe('17.05.2024');
            expect(values).toEqual([]);
        });

        it('should take a dropped date in place of the native insertion', async () => {
            const { control, input, values, drop } = setup();

            const preventDefault = await drop('18.05.2024');

            expect(preventDefault).toHaveBeenCalledTimes(1);
            expect(input.value).toBe('18.05.2024');
            expect(control.value?.toISODate()).toBe('2024-05-18');
            expect(values).toEqual(['2024-05-18']);
        });

        it('should reject dropped text that is not a date', async () => {
            const { control, input, values, incorrectInput, drop } = setup();

            const preventDefault = await drop('abc');

            expect(preventDefault).toHaveBeenCalledTimes(1);
            expect(input.value).toBe('17.05.2024');
            expect(control.value?.toISODate()).toBe('2024-05-17');
            expect(values).toEqual([]);
            expect(incorrectInput).toHaveBeenCalledTimes(1);
        });

        it('should ignore text dragged within the field itself', async () => {
            const { input, values, incorrectInput, drop } = setup();

            dispatchFakeEvent(input, 'dragstart');
            await drop('17');

            expect(input.value).toBe('17.05.2024');
            expect(values).toEqual([]);
            expect(incorrectInput).not.toHaveBeenCalled();

            dispatchFakeEvent(input, 'dragend');
            await drop('18.05.2024');

            expect(input.value).toBe('18.05.2024');
        });

        it('should ignore a drop on a disabled or read-only field', async () => {
            const { control, input, values, drop } = setup();

            control.disable();
            values.length = 0;
            await drop('18.05.2024');

            expect(input.value).toBe('17.05.2024');

            control.enable();
            values.length = 0;
            input.readOnly = true;
            await drop('18.05.2024');

            expect(input.value).toBe('17.05.2024');
            expect(values).toEqual([]);
        });

        it('should mark the control as touched by a drop into a window that is not active', async () => {
            const { control, input, drop } = setup();

            // What `focus()` amounts to there: the element becomes active and no event fires.
            vi.spyOn(input, 'focus').mockImplementation(() => undefined);

            await drop('18.05.2024');

            expect(control.touched).toBe(true);
        });

        it('should tell the form once, on blur', async () => {
            const { control, input, values, writeAndBlur } = setup();

            await writeAndBlur('abc');

            expect(input.value).toBe('abc');
            expect(control.value).toBeNull();
            expect(control.errors).toEqual({ kbqDatepickerParse: { text: 'abc' } });
            expect(values).toEqual([null]);

            // Every emission restarts the async validators of the form.
            await writeAndBlur('abc');

            expect(values).toEqual([null]);
        });

        it('should tell a control that commits on blur on the first blur', async () => {
            const { control, writeAndBlur } = setup(DatepickerWithTextOnBlur);

            await writeAndBlur('abc');

            expect(control.value).toBeNull();
            expect(control.errors).toEqual({ kbqDatepickerParse: { text: 'abc' } });
        });

        it('should commit a date to a control that commits on blur', async () => {
            const { control, writeAndBlur } = setup(DatepickerWithTextOnBlur);

            await writeAndBlur('abc');
            await writeAndBlur('18.05.2024');

            expect(control.value?.toISODate()).toBe('2024-05-18');
            expect(control.errors).toBeNull();
        });

        it('should drop the parse error once the text is erased', async () => {
            const { control, values, writeAndBlur } = setup();

            await writeAndBlur('abc');
            await writeAndBlur('');

            expect(control.value).toBeNull();
            expect(control.errors).toBeNull();
            expect(control.valid).toBe(true);
            expect(values).toEqual([null]);
        });

        it('should take a date entered over it', async () => {
            const { control, input, writeAndBlur } = setup();

            await writeAndBlur('abc');
            await writeAndBlur('18.5.24');

            expect(input.value).toBe('18.05.2024');
            expect(control.value?.toISODate()).toBe('2024-05-18');
            expect(control.errors).toBeNull();
        });
    });

    describe('the subscription to a control the consumer owns', () => {
        const LATER_DATE = DateTime.fromISO('2024-05-17T13:00:00');

        it('should stop writing to the directive once the input is removed', async () => {
            const fixture = createComponent(DatepickerInputInsideConditional, [KbqLuxonDateModule]);
            const host = fixture.componentInstance;

            fixture.detectChanges();

            const datepickerInput = host.datepickerInput();
            const written = DateTime.fromISO('2024-05-17T10:00:00');

            host.control.setValue(written, { emitModelToViewChange: false });

            expect(datepickerInput.value()?.toISO()).toBe(written.toISO());

            host.shown.set(false);
            await fixture.whenStable();

            host.control.setValue(DateTime.fromISO('2024-05-17T11:30:00'), { emitModelToViewChange: false });

            expect(datepickerInput.value()?.toISO()).toBe(written.toISO());
        });

        it('should bind a swapped disabled control and keep the text on a model-only write', () => {
            const fixture = createComponent(DatepickerInputWithReassignedControl, [KbqLuxonDateModule]);
            const host = fixture.componentInstance;

            fixture.detectChanges();
            TestBed.inject(KbqDateTimezoneService).setTimezone('utc');

            const second = new FormControl<DateTime | null>({
                value: DateTime.fromISO('2024-05-17T01:30:00+03:00'),
                disabled: true
            });

            host.control = second;
            fixture.detectChanges();

            const textBefore = getDatepickerInputElement(fixture).value;

            expect(textBefore).not.toBe('');

            const next = DateTime.fromISO('2024-05-18T03:30:00+03:00');

            second.setValue(next, { emitModelToViewChange: false });

            const value = host.datepickerInput().value();

            expect(value?.toMillis()).toBe(next.toMillis());
            expect(value?.zoneName).toBe('UTC');
            expect(getDatepickerInputElement(fixture).value).toBe(textBefore);
        });

        it('should keep the control own date object when no zone rebase applies', () => {
            const fixture = createComponent(DatepickerInputWithReassignedControl, [KbqLuxonDateModule]);
            const host = fixture.componentInstance;

            fixture.detectChanges();

            host.control.setValue(LATER_DATE);

            expect(host.datepickerInput().value()).toBe(LATER_DATE);
        });

        it('should not make an effect that writes the control depend on the time zone', async () => {
            const fixture = createComponent(DatepickerDrivenByEffect, [KbqLuxonDateModule]);
            const host = fixture.componentInstance;

            fixture.detectChanges();
            host.action.set('write');
            await fixture.whenStable();

            expect(host.runs).toBe(1);

            TestBed.inject(KbqDateTimezoneService).setTimezone('utc');
            await fixture.whenStable();

            expect(host.runs).toBe(1);
        });

        it('should clear the error state when the swapped control is valid', async () => {
            const fixture = createComponent(DatepickerInputWithReassignedControl, [KbqLuxonDateModule]);
            const host = fixture.componentInstance;

            fixture.detectChanges();

            host.control.setErrors({ invalid: true });
            host.control.markAsTouched();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(host.datepickerInput().errorState()).toBe(true);

            host.control = new FormControl<DateTime | null>(null);
            fixture.detectChanges();
            await fixture.whenStable();

            expect(host.datepickerInput().errorState()).toBe(false);
        });

        it('should take the value from an ngModel binding', async () => {
            const fixture = createComponent(DatepickerWithNgModel, [KbqLuxonDateModule]);
            const host = fixture.componentInstance;

            fixture.detectChanges();

            host.selected = LATER_DATE;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(host.datepickerInput().value()?.toMillis()).toBe(LATER_DATE.toMillis());
        });

        it('should follow the control the binding points at, not the one it pointed at', async () => {
            const fixture = createComponent(DatepickerInputWithReassignedControl, [KbqLuxonDateModule]);
            const host = fixture.componentInstance;
            const first = host.control;

            fixture.detectChanges();

            const second = new FormControl<DateTime | null>(DateTime.fromISO('2024-05-17T12:00:00'));

            host.control = second;
            fixture.detectChanges();
            await fixture.whenStable();

            first.setValue(DateTime.fromISO('2024-05-17T09:00:00'), { emitModelToViewChange: false });

            expect(host.datepickerInput().value()?.toMillis()).toBe(second.value?.toMillis());

            second.setValue(LATER_DATE, { emitModelToViewChange: false });

            expect(host.datepickerInput().value()?.toMillis()).toBe(LATER_DATE.toMillis());
        });

        it('should keep the new control value when the old one emits before the next check', () => {
            const fixture = createComponent(DatepickerInputInGroup, [KbqLuxonDateModule]);
            const host = fixture.componentInstance;
            const adapter = TestBed.inject<DateAdapter<DateTime>>(DateAdapter);

            fixture.detectChanges();

            const previous = host.group.controls.date;

            previous.setValue(DateTime.fromISO('2024-01-01T00:00:00'));
            fixture.detectChanges();

            const next = new FormControl({ value: DateTime.fromISO('2024-05-17T12:00:00+03:00'), disabled: true });

            host.group.setControl('date', next);
            previous.setValue(DateTime.fromISO('2024-01-02T00:00:00'));
            fixture.detectChanges();

            const adapted = adapter.deserialize(next.value);

            expect(host.datepickerInput().value()?.toMillis()).toBe(adapted?.toMillis());
        });
    });
});

@Component({
    imports: [KbqDatepickerModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <input [kbqDatepicker]="d" [formControl]="control" />
            <kbq-datepicker #d />
        </kbq-form-field>
    `
})
class DatepickerWithText {
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    readonly control = new FormControl<DateTime | null>(DateTime.fromISO('2024-05-17T10:30:00'));
}

@Component({
    imports: [KbqDatepickerModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <input [kbqDatepicker]="d" [formControl]="control" />
            <kbq-datepicker #d />
        </kbq-form-field>
    `
})
class DatepickerWithTextOnBlur {
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    readonly control = new FormControl<DateTime | null>(DateTime.fromISO('2024-05-17T10:30:00'), { updateOn: 'blur' });
}

/** Caps the runs of an effect that would otherwise loop, so that a regression fails instead of hanging. */
const EFFECT_RUN_LIMIT = 10;

@Component({
    imports: [KbqDatepickerModule, ReactiveFormsModule],
    template: `
        <input [kbqDatepicker]="d" [formControl]="control" />
        <kbq-datepicker #d />
    `
})
class DatepickerDrivenByEffect {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    readonly control = new FormControl<DateTime | null>(null);
    readonly action = signal<'open' | 'toggle' | 'write' | null>(null);
    runs = 0;

    constructor() {
        effect(() => {
            const action = this.action();

            if (!action || this.runs === EFFECT_RUN_LIMIT) return;

            this.runs++;

            if (action === 'open') {
                this.datepicker().open();
            } else if (action === 'toggle') {
                this.datepicker().toggle();
            } else {
                this.control.setValue(DateTime.fromISO('2024-01-15'));
            }
        });
    }
}

@Component({
    imports: [KbqDatepickerModule, KbqOverlayLayer],
    template: `
        <div kbqOverlayLayer>
            <input [kbqDatepicker]="d" />
            <kbq-datepicker #d />
        </div>
    `
})
class DatepickerInOverlayLayer {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
}

@Component({
    selector: 'datepicker-state',
    template: `
        <span class="datepicker-state">
            {{ datepicker().opened ? 'opened' : 'closed' }} {{ datepicker().disabled ? 'disabled' : 'enabled' }}
        </span>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class DatepickerState {
    readonly datepicker = input.required<KbqDatepicker<DateTime>>();
}

@Component({
    imports: [KbqDatepickerModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <input [formControl]="control" [kbqDatepicker]="first" />
            <kbq-cleaner />
            <kbq-datepicker #first />
        </kbq-form-field>
        <kbq-form-field>
            <input [kbqDatepicker]="second" [value]="value()" />
            <kbq-cleaner />
            <kbq-datepicker #second />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class DatepickerWithCleaner {
    readonly inputs = viewChildren(KbqDatepickerInput);

    readonly control = new FormControl<DateTime | null>(DateTime.local(2024, 5, 17));
    readonly value = signal<DateTime | null>(DateTime.local(2024, 5, 17));
}

@Component({
    imports: [
        KbqDatepickerModule,
        DatepickerState
    ],
    template: `
        <input [kbqDatepicker]="d" />
        <kbq-datepicker #d />
        <datepicker-state [datepicker]="d" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class DatepickerWithStateReader {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
}

@Component({
    imports: [
        KbqDatepickerModule
    ],
    template: `
        <input [kbqDatepicker]="d" [value]="date" />
        <kbq-datepicker #d [disabled]="disabled" [opened]="opened" />
    `
})
class StandardDatepicker {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    opened = false;
    disabled = false;
    date: DateTime | null = DateTime.local(2020, 1, 1);
}

@Component({
    imports: [KbqDatepickerModule],
    template: `
        <input [kbqDatepicker]="d" [value]="date" />
        <kbq-datepicker #d />
    `,
    // Leave the input format to the adapter so a locale service change actually changes the mask template.
    providers: [{ provide: KBQ_DATE_FORMATS, useValue: null }]
})
class DatepickerWithAdapterFormats {
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    date: DateTime | null = null;
}

@Component({
    imports: [
        KbqDatepickerModule
    ],
    template: `
        <input [kbqDatepicker]="d" />
        <input [kbqDatepicker]="d" />
        <kbq-datepicker #d />
    `
})
class MultiInputDatepicker {}

@Component({
    imports: [
        KbqDatepickerModule
    ],
    template: `
        <kbq-datepicker #d />
    `
})
class NoInputDatepicker {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
}

@Component({
    selector: 'test-datepicker',
    template: ''
})
class DatepickerSubclass<D> extends KbqDatepicker<D> {}

@Component({
    imports: [
        KbqDatepickerModule,
        DatepickerSubclass
    ],
    template: `
        <input [kbqDatepicker]="d" />
        <test-datepicker #d />
    `
})
class DatepickerSubclassHost {
    readonly datepicker = viewChild.required<DatepickerSubclass<DateTime>>('d');
}

@Component({
    imports: [
        KbqDatepickerModule
    ],
    template: `
        <input [kbqDatepicker]="d" [value]="date" />
        <kbq-datepicker #d [startAt]="startDate" />
    `
})
class DatepickerWithStartAt {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');

    date = DateTime.local(2020, 1, 1);
    startDate = DateTime.local(2010, 1, 1);
}

@Component({
    imports: [
        KbqDatepickerModule,
        FormsModule
    ],
    template: `
        <input [kbqDatepicker]="d" [(ngModel)]="selected" />
        <kbq-datepicker #d />
    `
})
class DatepickerWithNgModel {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    adapter = inject_1<DateAdapter<DateTime>>(DateAdapter);
    selected: DateTime | null = null;
}

@Component({
    imports: [
        ReactiveFormsModule,
        KbqDatepickerModule
    ],
    template: `
        <input [formControl]="formControl" [kbqDatepicker]="d" />
        <kbq-datepicker-toggle-icon kbqSuffix [for]="d" />
        <kbq-datepicker #d />
    `
})
class DatepickerWithFormControl {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);
    readonly datepickerToggle = viewChild.required(KbqDatepickerToggleIconComponent);

    formControl = new UntypedFormControl();
}

@Component({
    imports: [
        KbqDatepickerInput,
        KbqDatepicker,
        KbqDatepickerToggleIconComponent
    ],
    template: `
        <input [kbqDatepicker]="d" />
        <kbq-datepicker-toggle-icon kbqSuffix [for]="d" />
        <kbq-datepicker #d />
    `
})
class DatepickerWithToggle {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
    readonly input = viewChild.required(KbqDatepickerInput);
}

@Component({
    imports: [
        KbqDatepickerModule
    ],
    template: `
        <input [kbqDatepicker]="d" />
        <kbq-datepicker-toggle-icon kbqSuffix [for]="d">
            <div class="custom-icon" kbqDatepickerToggleIcon></div>
        </kbq-datepicker-toggle-icon>
        <kbq-datepicker #d />
    `
})
class DatepickerWithCustomIcon {}

@Component({
    imports: [
        KbqDatepickerModule,
        FormsModule
    ],
    template: `
        <input [kbqDatepicker]="d" [min]="minDate" [max]="maxDate" [(ngModel)]="date" />
        <kbq-datepicker-toggle-icon kbqSuffix [for]="d" />
        <kbq-datepicker #d />
    `
})
class DatepickerWithMinAndMaxValidation {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');

    date: DateTime | null;
    minDate: DateTime | undefined = DateTime.local(2010, 1, 1);
    maxDate: DateTime = DateTime.local(2020, 1, 1);
}

@Component({
    imports: [
        KbqDatepickerModule,
        FormsModule
    ],
    template: `
        <input [kbqDatepicker]="d" [kbqDatepickerFilter]="filter" [(ngModel)]="date" />
        <kbq-datepicker-toggle-icon kbqSuffix [for]="d" />
        <kbq-datepicker #d />
    `
})
class DatepickerWithFilterAndValidation {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');

    date: DateTime;

    filter: ((date: DateTime) => boolean) | undefined = (date: DateTime) => date.get('day') !== 1;
}

@Component({
    imports: [
        KbqDatepickerModule,
        FormsModule
    ],
    template: `
        <input
            [kbqDatepicker]="d"
            [(ngModel)]="value"
            (change)="onChange()"
            (dateChange)="onDateChange($event)"
            (dateInput)="onDateInput()"
        />
        <kbq-datepicker #d />
    `
})
class DatepickerWithChangeAndInputEvents {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');

    value: DateTime | null = null;

    onChange() {}

    onDateChange(_event: KbqDatepickerInputEvent<any>) {}

    onDateInput() {}
}

@Component({
    imports: [
        KbqDatepickerModule,
        FormsModule
    ],
    template: `
        <input [kbqDatepicker]="d" [(ngModel)]="date" />
        <kbq-datepicker #d />
    `
})
class DatepickerWithi18n {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    date: DateTime | null = DateTime.local(2010, 1, 1);
}

@Component({
    imports: [
        KbqDatepickerModule,
        FormsModule
    ],
    template: `
        <input [kbqDatepicker]="d" [min]="min" [max]="max" [(ngModel)]="value" />
        <kbq-datepicker #d [startAt]="startAt" />
    `
})
class DatepickerWithISOStrings {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    value = new Date(2017, 5, 1).toISOString();
    min = new Date(2017, 1, 1).toISOString();
    max = new Date(2017, 11, 31).toISOString();
    startAt = new Date(2017, 6, 1).toISOString();
}

@Component({
    imports: [
        KbqDatepickerModule,
        FormsModule
    ],
    template: `
        <input [kbqDatepicker]="d" [(ngModel)]="selected" />
        <kbq-datepicker #d (opened)="openedSpy()" (closed)="closedSpy()" />
    `
})
class DatepickerWithEvents {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');

    selected: DateTime | null = null;
    openedSpy = vi.fn();
    closedSpy = vi.fn();
}

@Component({
    imports: [KbqDatepickerModule],
    template: `
        <input [kbqDatepicker]="d" />
        <kbq-datepicker #d />
    `
})
class DatepickerWithDefaultPlaceholder {}

@Component({
    imports: [KbqDatepickerModule],
    template: `
        <input [kbqDatepicker]="d" [placeholder]="placeholder()" />
        <kbq-datepicker #d />
    `
})
class DatepickerWithDynamicPlaceholder {
    readonly placeholder = signal('дд.мм.гггг');
}

@Component({
    imports: [KbqDatepickerModule],
    template: `
        <input [kbqDatepicker]="d" [required]="required" />
        <kbq-datepicker #d />
    `
})
class DatepickerWithRequired {
    required = false;
}

@Component({
    imports: [KbqDatepickerModule],
    template: `
        <input [kbqDatepicker]="d" />
        <kbq-datepicker #d />
    `,
    providers: [
        { provide: KBQ_DATE_LOCALE, useValue: 'en-US' },
        { provide: DateAdapter, useClass: LuxonDateAdapter }
    ]
})
class DatepickerWithOwnDateAdapter {}

@Component({
    imports: [
        KbqDatepickerModule
    ],
    template: `
        <input [kbqDatepicker]="d" (focus)="d.open()" />
        <kbq-datepicker #d="kbqDatepicker" />
    `
})
class DatepickerOpeningOnFocus {
    readonly datepicker = viewChild.required(KbqDatepicker);
}

@Component({
    imports: [
        KbqDatepickerModule
    ],
    template: `
        <input [kbqDatepicker]="assignedDatepicker" [value]="date" />
        <kbq-datepicker #d />
    `
})
class DelayedDatepicker {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    date: DateTime | null;
    assignedDatepicker: KbqDatepicker<DateTime>;
}

@Component({
    imports: [
        KbqDatepickerModule,
        KbqFormFieldModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <input [kbqDatepicker]="d" [ngModel]="null" />
            <kbq-datepicker-toggle-icon kbqSuffix [for]="d" />
            <kbq-datepicker #d />
        </kbq-form-field>
    `
})
class DatepickerInModalContent {}

@Component({
    imports: [
        KbqModalModule
    ],
    template: ''
})
class DatepickerInModalHost {
    readonly modalService = inject_1(KbqModalService);

    open() {
        return this.modalService.open({ kbqComponent: DatepickerInModalContent });
    }
}

@Component({
    imports: [KbqDatepickerModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        @if (shown()) {
            <kbq-form-field>
                <input kbqDatepicker [formControl]="control" />
            </kbq-form-field>
        }
    `
})
class DatepickerInputInsideConditional {
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    readonly control = new FormControl<DateTime | null>(null);
    readonly shown = signal(true);
}

@Component({
    imports: [ReactiveFormsModule, KbqDatepickerModule],
    template: `
        <input [formControl]="control" [kbqDatepicker]="d" />
        <kbq-datepicker #d />
    `
})
class DatepickerInputWithReassignedControl {
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    control = new FormControl<DateTime | null>(null);
}

@Component({
    imports: [ReactiveFormsModule, KbqDatepickerModule],
    template: `
        <form [formGroup]="group">
            <input formControlName="date" [kbqDatepicker]="d" />
            <kbq-datepicker #d />
        </form>
    `
})
class DatepickerInputInGroup {
    readonly datepickerInput = viewChild.required(KbqDatepickerInput);

    readonly group = new FormGroup({ date: new FormControl<DateTime | null>(null) });
}

@Component({
    imports: [KbqDatepickerModule, KbqFormFieldModule, FormsModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <input [kbqDatepicker]="d" [readonly]="readonly" [(ngModel)]="selected" />
            <kbq-cleaner />
            <kbq-datepicker-toggle-icon kbqSuffix [for]="d" />
            <kbq-datepicker #d />
        </kbq-form-field>
        <kbq-form-field>
            <input [kbqDatepicker]="d2" [readonly]="readonly" [formControl]="control" />
            <kbq-cleaner />
            <kbq-datepicker #d2 />
        </kbq-form-field>
    `
})
class DatepickerReadonly {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');
    readonly reactiveDatepicker = viewChild.required<KbqDatepicker<DateTime>>('d2');

    readonly control = new FormControl<DateTime | null>(DateTime.local(2024, 5, 17));
    selected: DateTime | null = DateTime.local(2024, 5, 17);
    readonly = true;
}

@Component({
    imports: [KbqDatepickerModule, KbqFormFieldModule, FormsModule],
    template: `
        <kbq-form-field>
            <input readonly [kbqDatepicker]="d" [(ngModel)]="selected" />
            <kbq-datepicker #d />
        </kbq-form-field>
    `
})
class DatepickerReadonlyAttribute {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');

    selected: DateTime | null = DateTime.local(2024, 5, 17);
}

@Component({
    imports: [KbqDatepickerModule, KbqFormFieldModule, FormsModule],
    template: `
        <kbq-form-field>
            <input [kbqDatepicker]="d" [attr.readonly]="locked ? '' : null" [(ngModel)]="selected" />
            <kbq-datepicker #d />
        </kbq-form-field>
    `
})
class DatepickerReadonlyAttrBinding {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');

    locked = true;
    selected: DateTime | null = DateTime.local(2024, 5, 17);
}

@Component({
    imports: [KbqDatepickerModule, KbqFormFieldModule, FormsModule],
    template: `
        <kbq-form-field>
            <input [kbqDatepicker]="d" [(ngModel)]="selected" />
            <kbq-datepicker #d />
        </kbq-form-field>
    `
})
class DatepickerReadonlyPlain {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>('d');

    selected: DateTime | null = DateTime.local(2024, 5, 17);
}
