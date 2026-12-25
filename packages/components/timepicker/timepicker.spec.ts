import {
    BACKSPACE,
    DELETE,
    DOWN_ARROW,
    END,
    ESCAPE,
    HOME,
    LEFT_ARROW,
    ONE,
    RIGHT_ARROW,
    SPACE,
    TWO,
    UP_ARROW
} from '@angular/cdk/keycodes';
import {
    ChangeDetectionStrategy,
    Component,
    type DebugElement,
    effect,
    inject,
    Injectable,
    signal,
    type Type,
    viewChild,
    viewChildren
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
    type AsyncValidatorFn,
    FormControl,
    type FormControlStatus,
    FormGroup,
    FormsModule,
    type NgModel,
    ReactiveFormsModule,
    UntypedFormControl,
    type ValidationErrors,
    Validators
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import { DateTime } from 'luxon';
import { map, type Observable, timer } from 'rxjs';
import { KbqLuxonDateModule, LuxonDateAdapter } from '@koobiq/angular-luxon-adapter/adapter';
import { KbqMomentDateModule } from '@koobiq/angular-moment-adapter/adapter';
import {
    createKeyboardEvent,
    DateAdapter,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    ErrorStateMatcher,
    KBQ_DATE_LOCALE,
    KBQ_LOCALE_SERVICE,
    KbqDateTimezoneService,
    kbqErrorStateMatcherProvider,
    ShowOnControlDirtyErrorStateMatcher,
    ShowOnFormSubmitErrorStateMatcher,
    validationTooltipHideDelay
} from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqToolTipModule, KbqTooltipTrigger } from '@koobiq/components/tooltip';
import {
    DEFAULT_TIME_FORMAT,
    KbqTimepicker,
    KbqTimepickerModule,
    TIMEFORMAT_PLACEHOLDERS,
    TimeFormats,
    TimeFormatToLocaleKeys
} from './index';

const createStandaloneComponent = <T>(component: Type<T>, providers: any[] = []): ComponentFixture<T> => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [component], providers }).compileComponents();
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

const getSubmitButton = (fixture: ComponentFixture<unknown>): HTMLButtonElement =>
    fixture.debugElement.query(By.css('button[type="submit"]')).nativeElement;

const getTimepickerElement = (fixture: ComponentFixture<unknown>): HTMLInputElement =>
    fixture.debugElement.query(By.directive(KbqTimepicker)).nativeElement;

const getTimepickerPrefixIconElement = (fixture: ComponentFixture<unknown>): HTMLElement =>
    fixture.debugElement.query(By.css('i[kbq-icon]')).nativeElement;

const customErrorStateMatcher: ErrorStateMatcher = {
    isErrorState: (control) => !!control?.untouched
};

const ASYNC_VALIDATOR_TIMER_DUE = 1000;

const getAsyncValidator =
    (valid: boolean = true): AsyncValidatorFn =>
    (): Observable<ValidationErrors | null> =>
        timer(ASYNC_VALIDATOR_TIMER_DUE).pipe(map(() => (!valid ? { test: { actual: valid } } : null)));

@Component({
    selector: 'test-app',
    imports: [FormsModule, KbqTimepickerModule, KbqIconModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <i kbqPrefix kbq-icon="kbq-clock_16"></i>
            <input
                #ngModel="ngModel"
                kbqTimepicker
                [format]="timeFormat"
                [min]="minTime"
                [max]="maxTime"
                [disabled]="isDisabled"
                [(ngModel)]="timeValue"
            />
        </kbq-form-field>
    `
})
class TestApp {
    adapter = inject<DateAdapter<DateTime>>(DateAdapter);

    readonly ngModel = viewChild.required<NgModel>('ngModel');

    timeFormat: TimeFormats;
    minTime: DateTime;
    maxTime: DateTime;
    timeValue: DateTime;
    isDisabled: boolean;

    constructor() {
        const adapter = this.adapter;

        this.timeValue = adapter.createDateTime(1970, 1, 1, 12, 18, 28, 100);
    }
}

describe(KbqTimepicker.name, () => {
    let fixture: ComponentFixture<TestApp>;
    let testComponent: TestApp;
    let inputElementDebug: DebugElement;
    let adapter: DateAdapter<DateTime>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                FormsModule,
                KbqFormFieldModule,
                KbqTimepickerModule,
                KbqIconModule,
                KbqLuxonDateModule,
                TestApp
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(TestApp);
        testComponent = fixture.debugElement.componentInstance;
        inputElementDebug = fixture.debugElement.query(By.directive(KbqTimepicker));
        adapter = testComponent.adapter;

        fixture.detectChanges();
    });

    afterEach(() => vi.useRealTimers());

    describe('caret handling', () => {
        const charWidth = 10;
        const padding = 8;
        const clientWidth = 40;
        const value = '12:18:28';

        // `clearMocks` only clears call records, so the prototype patch has to be undone by hand.
        afterEach(() => vi.restoreAllMocks());

        it('should scroll the part the caret moves to into view', async () => {
            vi.useFakeTimers();

            // Three parts, so the caret can land on one that is neither end of the value.
            testComponent.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            const input = getTimepickerElement(fixture);

            expect(input.value).toBe(value);

            // jsdom lays nothing out, so the metrics the reveal reads have to be supplied.
            vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
                return (this.textContent || '').length * charWidth;
            });
            input.style.padding = `0 ${padding}px`;
            Object.defineProperty(input, 'scrollWidth', {
                value: value.length * charWidth + padding * 2,
                configurable: true
            });
            Object.defineProperty(input, 'clientWidth', { value: clientWidth, configurable: true });

            let scrollLeft = 0;

            Object.defineProperty(input, 'scrollLeft', {
                get: () => scrollLeft,
                set: (offset: number) => (scrollLeft = offset),
                configurable: true
            });

            input.focus();
            // The caret sits at the end of the hours, so the minutes are the part it moves on to.
            input.setSelectionRange(2, 2);

            inputElementDebug.injector.get(KbqTimepicker).onInput();
            await vi.advanceTimersByTimeAsync(0);

            expect([input.selectionStart, input.selectionEnd]).toEqual([3, 5]);
            // Just enough to show the end of the minutes: neither end of the value.
            expect(input.scrollLeft).toBe(padding + 5 * charWidth + padding - clientWidth);
        });
    });

    describe('Core attributes support', () => {
        it('Timepicker disabled state switching on/off', () => {
            testComponent.isDisabled = true;
            fixture.detectChanges();

            expect(inputElementDebug.nativeElement.disabled).toBe(true);

            testComponent.isDisabled = false;
            fixture.detectChanges();

            expect(inputElementDebug.nativeElement.disabled).toBe(false);
        });

        it('Placeholder set on default timeFormat', () => {
            fixture.detectChanges();
            expect(inputElementDebug.nativeElement.placeholder).toBe('чч:мм');
        });

        it('Correct placeholder set for non-default time format', () => {
            testComponent.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            expect(inputElementDebug.nativeElement.placeholder).toBe('чч:мм:сс');
        });

        it('should save date part of model when time is changed', () => {
            testComponent.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            const originDateTime = testComponent.timeValue;

            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '10:10:10'
                }
            });

            fixture.detectChanges();

            expect(testComponent.adapter.getYear(testComponent.timeValue as DateTime)).toEqual(
                testComponent.adapter.getYear(originDateTime)
            );

            expect(testComponent.adapter.getMonth(testComponent.timeValue as DateTime)).toEqual(
                testComponent.adapter.getMonth(originDateTime)
            );

            expect(testComponent.adapter.getDate(testComponent.timeValue as DateTime)).toEqual(
                testComponent.adapter.getDate(originDateTime)
            );

            expect(testComponent.adapter.getHours(testComponent.timeValue as DateTime)).toEqual(10);

            expect(testComponent.adapter.getMinutes(testComponent.timeValue as DateTime)).toEqual(10);

            expect(testComponent.adapter.getSeconds(testComponent.timeValue as DateTime)).toEqual(10);
        });
    });

    describe('input mask', () => {
        it('should stay empty unfocused and show the adapter time template on focus (focusedOnly)', () => {
            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            expect(input.value).toBe('');
            expect(input.placeholder).toBe('чч:мм');
            expect(fixture.componentInstance.timepicker().empty()).toBe(true);
            expect(fixture.componentInstance.control.value).toBeNull();

            input.focus();
            expect(input.value).toBe('чч:мм');
            expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);
            expect(fixture.componentInstance.timepicker().empty()).toBe(true);

            input.blur();
            expect(input.value).toBe('');
            expect(fixture.componentInstance.timepicker().empty()).toBe(true);
        });

        it('keeps the date and hidden precision when the minutes are retyped', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const adapter = TestBed.inject<DateAdapter<DateTime>>(DateAdapter);
            const original = adapter.createDateTime(2024, 4, 17, 10, 30, 35, 250);

            fixture.componentInstance.control.setValue(original);
            fixture.detectChanges();

            const input = getTimepickerElement(fixture);

            input.focus();
            input.setSelectionRange(3, 5);
            dispatchKeyboardEvent(input, 'keydown', '4'.charCodeAt(0), undefined, '4');
            await vi.advanceTimersByTimeAsync(0);
            dispatchKeyboardEvent(input, 'keydown', '5'.charCodeAt(0), undefined, '5');
            await vi.advanceTimersByTimeAsync(0);

            const value = fixture.componentInstance.control.value!;

            expect(adapter.getYear(value)).toBe(adapter.getYear(original));
            expect(adapter.getMonth(value)).toBe(adapter.getMonth(original));
            expect(adapter.getDate(value)).toBe(adapter.getDate(original));
            expect(adapter.getHours(value)).toBe(10);
            expect(adapter.getMinutes(value)).toBe(45);
            expect(adapter.getSeconds(value)).toBe(35);
            expect(adapter.getMilliseconds(value)).toBe(250);
        });

        it('paints only the typed prefix in the text color and leaves the mask tail gray', () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();

            const filler = input.parentElement?.querySelector('.kbq-mask-filler');

            expect(input.classList.contains('kbq-mask-filler-on')).toBe(true);
            expect(filler?.querySelector('.kbq-mask-filler__value')?.textContent).toBe('');
            expect(filler?.querySelector('.kbq-mask-filler__tail')?.textContent).toBe('чч:мм');

            dispatchKeyboardEvent(input, 'keydown', '1'.charCodeAt(0), undefined, '1');

            expect(input.value).toBe('1ч:мм');
            expect(filler?.querySelector('.kbq-mask-filler__value')?.textContent).toBe('1');
            expect(filler?.querySelector('.kbq-mask-filler__tail')?.textContent).toBe('ч:мм');
        });

        it('should insert Persian digits typed as keys', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();

            dispatchKeyboardEvent(input, 'keydown', '۵'.charCodeAt(0), undefined, '۵');
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toBe('05:мм');
        });

        it('should not show the mask template while readonly even when focused', () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({ imports: [TimepickerReadonly] }).compileComponents();

            const fixture = TestBed.createComponent(TimepickerReadonly);

            fixture.componentInstance.readonly = true;
            fixture.componentInstance.model = null;
            fixture.componentInstance.control.setValue(null);
            fixture.detectChanges();

            const input = getTimepickerElement(fixture);

            expect(input.value).toBe('');

            input.focus();
            expect(input.value).toBe('');
        });

        it('clamps the caret and selection to cleanLength via the caret guard', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();
            expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);

            input.setSelectionRange(3, 5);
            document.dispatchEvent(new Event('selectionchange'));
            expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);

            for (const key of '123') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
                await vi.advanceTimersByTimeAsync(0);
            }

            expect(input.value).toBe('12:3м');

            input.setSelectionRange(0, 5);
            document.dispatchEvent(new Event('selectionchange'));
            expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);
        });

        it('does not override a selection inside a complete value', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();

            for (const key of '1230') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
                await vi.advanceTimersByTimeAsync(0);
            }

            input.setSelectionRange(0, 2);
            document.dispatchEvent(new Event('selectionchange'));

            expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
        });

        it('keeps the caret clamped at cleanLength after completing hours on incomplete input', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();

            for (const key of '12') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
                await vi.advanceTimersByTimeAsync(0);
            }

            expect(input.value).toBe('12:мм');
            expect([input.selectionStart, input.selectionEnd]).toEqual([2, 2]);
        });

        it('moves to the next segment on separator for complete values and zero-pads single digits', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();

            // Single digit + ':' pads to '01:мм' and next digit enters minutes
            dispatchKeyboardEvent(input, 'keydown', '1'.charCodeAt(0), undefined, '1');
            dispatchKeyboardEvent(input, 'keydown', 190, undefined, ':');
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toBe('01:мм');
            expect([input.selectionStart, input.selectionEnd]).toEqual([2, 2]);

            dispatchKeyboardEvent(input, 'keydown', '3'.charCodeAt(0), undefined, '3');
            dispatchKeyboardEvent(input, 'keydown', '0'.charCodeAt(0), undefined, '0');
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toBe('01:30');

            // Complete value: separator at index 2 selects minutes [3, 5]
            input.setSelectionRange(2, 2);
            dispatchKeyboardEvent(input, 'keydown', 190, undefined, ':');
            await vi.advanceTimersByTimeAsync(0);

            expect([input.selectionStart, input.selectionEnd]).toEqual([3, 5]);
        });

        it('rebuilds the focused mask when placeholder changes and falls back for free-text placeholders', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerWithDynamicPlaceholder);
            const input = getTimepickerElement(fixture);

            expect(input.value).toBe('');

            input.focus();
            expect(input.value).toBe('чч:мм');

            fixture.componentInstance.placeholder.set('hh:mm');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(input.placeholder).toBe('hh:mm');
            expect(input.value).toBe('hh:mm');

            fixture.componentInstance.placeholder.set('Start time');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(input.placeholder).toBe('Start time');
            expect(input.value).toBe('чч:мм');
        });

        it('should replace placeholders with typed digits and insert the separator automatically', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();

            for (const key of '1230') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
                await vi.advanceTimersByTimeAsync(0);
            }

            expect(input.value).toBe('12:30');
            expect(fixture.componentInstance.control.value?.toFormat('HH:mm')).toBe('12:30');
        });

        it('uses the full adapter-derived mask for HH:mm:ss', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            fixture.componentInstance.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            expect(input.value).toBe('');
            expect(input.placeholder).toBe('чч:мм:сс');

            input.focus();
            expect(input.value).toBe('чч:мм:сс');

            for (const key of '123045') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
                await vi.advanceTimersByTimeAsync(0);
            }

            expect(input.value).toBe('12:30:45');
            expect(fixture.componentInstance.control.value?.toFormat('HH:mm:ss')).toBe('12:30:45');
        });

        it('rejects letters without changing the masked value', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);
            const incorrectInput = vi.fn();

            fixture.componentInstance.timepicker().incorrectInput.subscribe(incorrectInput);

            input.focus();

            for (const key of 'abc') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
                await vi.advanceTimersByTimeAsync(0);
            }

            expect(input.value).toBe('чч:мм');
            expect(fixture.componentInstance.control.value).toBeNull();
            expect(incorrectInput).toHaveBeenCalledTimes(3);
        });

        it('clears the model when deleting a trailing digit and zero-fills middle deletions without shifting minutes', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();

            for (const key of '1234') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
                await vi.advanceTimersByTimeAsync(0);
            }

            await vi.runOnlyPendingTimersAsync();

            expect(input.value).toBe('12:34');
            expect(fixture.componentInstance.control.value?.toFormat('HH:mm')).toBe('12:34');

            // Middle Backspace replaces '2' with '0' -> '10:34' (never shifts minutes into hours)
            input.setSelectionRange(2, 2);
            dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toBe('10:34');
            expect([input.selectionStart, input.selectionEnd]).toEqual([1, 1]);
            expect(fixture.componentInstance.control.value?.toFormat('HH:mm')).toBe('10:34');

            // Trailing Backspace clears model immediately and walks back across separator
            input.setSelectionRange(5, 5);
            dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toBe('10:3м');
            expect([input.selectionStart, input.selectionEnd]).toEqual([4, 4]);
            expect(fixture.componentInstance.control.value).toBeNull();

            // Delete at cleanLength boundary never enters the placeholder
            dispatchKeyboardEvent(input, 'keydown', DELETE);
            await vi.advanceTimersByTimeAsync(0);
            expect(input.value).toBe('10:3м');
            expect([input.selectionStart, input.selectionEnd]).toEqual([4, 4]);

            dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
            await vi.advanceTimersByTimeAsync(0);
            expect(input.value).toBe('10:мм');
            expect([input.selectionStart, input.selectionEnd]).toEqual([2, 2]);

            dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
            await vi.advanceTimersByTimeAsync(0);
            expect(input.value).toBe('1ч:мм');
            expect([input.selectionStart, input.selectionEnd]).toEqual([1, 1]);

            dispatchKeyboardEvent(input, 'keydown', BACKSPACE);
            await vi.advanceTimersByTimeAsync(0);
            expect(input.value).toBe('чч:мм');
            expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);
            expect(fixture.componentInstance.control.value).toBeNull();
        });

        it('restricts horizontal arrow navigation to cleanLength on incomplete input', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();

            for (const key of '123') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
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

        it('normalizes native cut and mobile input events', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();

            input.value = '9чч:мм';
            input.setSelectionRange(1, 1);
            input.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: '9', bubbles: true }));
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toBe('09:мм');
            expect([input.selectionStart, input.selectionEnd]).toEqual([2, 2]);

            input.value = '12:';
            input.setSelectionRange(3, 3);
            input.dispatchEvent(new InputEvent('input', { inputType: 'deleteByCut', bubbles: true }));
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toBe('12:мм');
            expect([input.selectionStart, input.selectionEnd]).toEqual([2, 2]);
        });

        it('parses am/pm time on blur in en-US locale without colliding with the m placeholder', () => {
            const fixture = createStandaloneComponent(TimepickerSignalInputs, [
                { provide: KBQ_DATE_LOCALE, useValue: 'en-US' }
            ]);
            const input = getTimepickerElement(fixture);

            dispatchFakeEvent(input, 'focus');
            input.value = '1:30 pm';
            dispatchFakeEvent(input, 'blur');

            expect(input.value).toBe('13:30');
            expect(fixture.componentInstance.control.value?.toFormat('HH:mm')).toBe('13:30');
            expect(fixture.componentInstance.control.errors).toBeNull();
        });

        it('parses a partial HH:mm:ss value that becomes complete when switching format to HH:mm', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            fixture.componentInstance.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            input.focus();

            for (const key of '12345') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
                await vi.advanceTimersByTimeAsync(0);
            }

            expect(input.value).toBe('12:34:5с');
            expect(fixture.componentInstance.control.value).toBeNull();

            fixture.componentInstance.timeFormat = TimeFormats.HHmm;
            fixture.detectChanges();

            expect(input.value).toBe('12:34');
            expect(fixture.componentInstance.control.value?.toFormat('HH:mm')).toBe('12:34');
            expect([input.selectionStart, input.selectionEnd]).toEqual([5, 5]);
        });

        it('supports a custom time separator from adapter variables for typing, navigation, and parsing', async () => {
            vi.useFakeTimers();

            @Injectable()
            class DotTimeLuxonDateAdapter extends LuxonDateAdapter {
                constructor() {
                    super();
                    this.config = {
                        ...this.config,
                        variables: { ...this.config.variables, TIME: 'HH.mm', SECONDS: 'ss' }
                    };
                }
            }

            @Component({
                imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule],
                template: `
                    <kbq-form-field>
                        <input kbqTimepicker [formControl]="control" />
                    </kbq-form-field>
                `,
                providers: [{ provide: DateAdapter, useClass: DotTimeLuxonDateAdapter }],
                changeDetection: ChangeDetectionStrategy.OnPush
            })
            class DotSeparatorTimepickerHost {
                readonly control = new FormControl<DateTime | null>(null);
            }

            const fixture = createStandaloneComponent(DotSeparatorTimepickerHost);

            const input = getTimepickerElement(fixture);

            input.focus();
            expect(input.value).toBe('чч.мм');

            for (const key of '1425') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
                await vi.advanceTimersByTimeAsync(0);
            }

            await vi.runOnlyPendingTimersAsync();

            expect(input.value).toBe('14.25');
            expect(fixture.componentInstance.control.value?.toFormat('HH:mm')).toBe('14:25');

            // Arrow navigation uses the custom separator
            input.setSelectionRange(0, 2);
            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            await vi.advanceTimersByTimeAsync(0);

            expect([input.selectionStart, input.selectionEnd]).toEqual([3, 5]);
        });

        it('renders HH:mm when format is HHmm even if the adapter TIME includes seconds', async () => {
            vi.useFakeTimers();

            @Injectable()
            class SecondsTimeLuxonDateAdapter extends LuxonDateAdapter {
                constructor() {
                    super();
                    this.config = {
                        ...this.config,
                        variables: { ...this.config.variables, TIME: 'HH:mm:ss', SECONDS: 'ss' }
                    };
                }
            }

            @Component({
                imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule],
                template: `
                    <kbq-form-field>
                        <input kbqTimepicker [formControl]="control" [format]="format" />
                    </kbq-form-field>
                `,
                providers: [{ provide: DateAdapter, useClass: SecondsTimeLuxonDateAdapter }],
                changeDetection: ChangeDetectionStrategy.OnPush
            })
            class SecondsAdapterTimepickerHost {
                readonly control = new FormControl<DateTime | null>(null);
                format = TimeFormats.HHmm;
            }

            const fixture = createStandaloneComponent(SecondsAdapterTimepickerHost);
            const input = getTimepickerElement(fixture);

            input.focus();

            expect(input.value).toBe('чч:мм');
            expect(input.size).toBe(5);
        });

        it('zero-pads a single digit before a non-colon separator', async () => {
            vi.useFakeTimers();

            @Injectable()
            class DotPadLuxonDateAdapter extends LuxonDateAdapter {
                constructor() {
                    super();
                    this.config = {
                        ...this.config,
                        variables: { ...this.config.variables, TIME: 'HH.mm', SECONDS: 'ss' }
                    };
                }
            }

            @Component({
                imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule],
                template: `
                    <kbq-form-field>
                        <input #picker="kbqTimepicker" kbqTimepicker [formControl]="control" />
                    </kbq-form-field>
                `,
                providers: [{ provide: DateAdapter, useClass: DotPadLuxonDateAdapter }],
                changeDetection: ChangeDetectionStrategy.OnPush
            })
            class DotPadTimepickerHost {
                readonly picker = viewChild.required<KbqTimepicker<DateTime>>('picker');

                readonly control = new FormControl<DateTime | null>(null);
            }

            const fixture = createStandaloneComponent(DotPadTimepickerHost);
            const input = getTimepickerElement(fixture);

            input.focus();

            input.value = '1.';
            fixture.componentInstance.picker().onInput();
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toBe('01.00');
        });

        it('advances to the next segment on Space even with a collapsed caret on a filled time', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);

            fixture.componentInstance.control.setValue(DateTime.fromObject({ hour: 12, minute: 30 }));
            fixture.detectChanges();

            const input = getTimepickerElement(fixture);

            input.focus();
            input.setSelectionRange(1, 1);

            dispatchKeyboardEvent(input, 'keydown', SPACE);
            await vi.advanceTimersByTimeAsync(0);

            expect([input.selectionStart, input.selectionEnd]).toEqual([3, 5]);
        });

        it('emits incorrect input when Space is rejected and wraps Space on the last segment', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const incorrectInput = vi.fn();
            const input = getTimepickerElement(fixture);

            fixture.componentInstance.timepicker().incorrectInput.subscribe(incorrectInput);
            input.focus();
            dispatchKeyboardEvent(input, 'keydown', SPACE);
            await vi.advanceTimersByTimeAsync(0);

            expect(incorrectInput).toHaveBeenCalledTimes(1);

            fixture.componentInstance.control.setValue(DateTime.fromObject({ hour: 12, minute: 30 }));
            fixture.detectChanges();
            input.focus();
            input.setSelectionRange(3, 5);
            dispatchKeyboardEvent(input, 'keydown', SPACE);
            await vi.advanceTimersByTimeAsync(0);

            expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
            expect(incorrectInput).toHaveBeenCalledTimes(1);
        });

        it('keeps native readonly inputs empty on focus and blocks edits', () => {
            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.readOnly = true;
            input.focus();
            dispatchFakeEvent(input, 'focus');

            expect(input.value).toBe('');

            dispatchKeyboardEvent(input, 'keydown', '1'.charCodeAt(0), undefined, '1');
            expect(input.value).toBe('');
        });

        it('masks input with KbqMomentDateModule', async () => {
            vi.useFakeTimers();

            @Component({
                imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqMomentDateModule],
                template: `
                    <kbq-form-field>
                        <input kbqTimepicker [formControl]="control" />
                    </kbq-form-field>
                `,
                changeDetection: ChangeDetectionStrategy.OnPush
            })
            class MomentTimepickerHost {
                readonly control = new FormControl<any>(null);
            }

            const fixture = createStandaloneComponent(MomentTimepickerHost);
            const input = getTimepickerElement(fixture);

            expect(input.value).toBe('');

            input.focus();
            expect(input.value).toBe('чч:мм');

            for (const key of '1430') {
                dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
                await vi.advanceTimersByTimeAsync(0);
            }

            await vi.runOnlyPendingTimersAsync();

            expect(input.value).toBe('14:30');
            expect(fixture.componentInstance.control.value?.format('HH:mm')).toBe('14:30');
        });

        it('keeps the existing am/pm paste behavior', () => {
            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();

            fixture.debugElement.query(By.directive(KbqTimepicker)).triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: { getData: () => '1:30 am' }
            });

            expect(input.value).toBe('01:30');
            expect(fixture.componentInstance.control.value?.toFormat('HH:mm')).toBe('01:30');
        });

        it('clears the empty template on blur without emitting a value or parse error', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const input = getTimepickerElement(fixture);

            input.focus();
            await vi.advanceTimersByTimeAsync(0);
            expect(input.value).toBe('чч:мм');

            input.blur();
            await vi.advanceTimersByTimeAsync(0);

            expect(input.value).toBe('');
            expect(fixture.componentInstance.control.value).toBeNull();
            expect(fixture.componentInstance.control.hasError('kbqTimepickerParse')).toBe(false);
        });
    });

    describe('Timerange validation', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestApp);
            testComponent = fixture.debugElement.componentInstance;
            inputElementDebug = fixture.debugElement.query(By.directive(KbqTimepicker));

            testComponent.timeValue = adapter.createDateTime(1970, 1, 11, 12, 18, 28, 0);
            fixture.detectChanges();
        });

        it('Should accept simple time set', () => {
            expect(inputElementDebug.nativeElement.classList.contains('ng-valid')).toBe(true);
        });

        it('Should invalidate time lower then min-time', async () => {
            vi.useFakeTimers();

            testComponent.minTime = adapter.createDateTime(1970, 1, 11, 13, 59, 0, 0);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            expect(inputElementDebug.nativeElement.classList.contains('ng-invalid')).toBe(true);
        });

        it('Should invalidate time higher then max-time', () => {
            testComponent.maxTime = adapter.createDateTime(1970, 1, 11, 11, 0, 0, 0);
            fixture.detectChanges();
            expect(inputElementDebug.nativeElement.classList.contains('ng-invalid')).toBe(true);
        });

        it('Should invalidate time lower then min-time after typing while focused and blurring', () => {
            testComponent.minTime = adapter.createDateTime(1970, 1, 11, 13, 59, 0, 0);
            fixture.detectChanges();

            inputElementDebug.triggerEventHandler('focus', { target: inputElementDebug.nativeElement });
            fixture.detectChanges();

            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '10:00'
                }
            });
            fixture.detectChanges();

            inputElementDebug.triggerEventHandler('blur', { target: inputElementDebug.nativeElement });
            fixture.detectChanges();

            expect(inputElementDebug.nativeElement.classList.contains('ng-invalid')).toBe(true);
        });
    });

    describe('Display time corresponding to timeformat', () => {
        it('Using HH:mm:ss', () => {
            testComponent.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            expect(inputElementDebug.nativeElement.value).toBe('12:18:28');
        });

        it('Using HH:mm', () => {
            testComponent.timeFormat = TimeFormats.HHmm;
            fixture.detectChanges();

            expect(inputElementDebug.nativeElement.value).toBe('12:18');
        });

        it('Using default format', () => {
            fixture.detectChanges();

            expect(inputElementDebug.nativeElement.value).toBe('12:18');
        });

        it('Using unknown/error/unsupported format', () => {
            testComponent.timeFormat = 'Hourglass' as TimeFormats;
            fixture.detectChanges();

            expect(inputElementDebug.nativeElement.value).toBe('12:18');
        });

        it('When the format updates', async () => {
            vi.useFakeTimers();

            testComponent.timeValue = adapter.createDateTime(1970, 1, 11, 0, 0, 0, 0);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            testComponent.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();
            expect(inputElementDebug.nativeElement.value).toBe('00:00:00');

            testComponent.timeFormat = TimeFormats.HHmm;
            fixture.detectChanges();
            expect(inputElementDebug.nativeElement.value).toBe('00:00');
        });
    });

    describe('Convert user input', () => {
        it('Convert input, format HH:mm:ss', async () => {
            vi.useFakeTimers();

            testComponent.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('12:18:28');

            inputElementDebug.nativeElement.value = '18:08:08';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(testComponent.timeValue.toString()).toContain('18:08:08');
        });

        it('Convert input as direct input (onInput), format HH:mm', async () => {
            vi.useFakeTimers();

            testComponent.timeFormat = TimeFormats.HHmm;
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('12:18');

            inputElementDebug.nativeElement.value = '18:09';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(testComponent.timeValue.toString()).toContain('18:09');
        });

        it('Should not change model on blur', () => {
            const date = testComponent.adapter.toIso8601(testComponent.timeValue);

            expect(testComponent.adapter.toIso8601(testComponent.ngModel().value)).toBe(date);

            inputElementDebug.triggerEventHandler('blur', { target: inputElementDebug.nativeElement });

            fixture.detectChanges();

            expect(testComponent.adapter.toIso8601(testComponent.ngModel().value)).toBe(date);
        });

        it('Add lead zeros on blur', () => {
            expect(testComponent.ngModel().valid).toBeTruthy();
            inputElementDebug.nativeElement.value = '1';

            inputElementDebug.triggerEventHandler('blur', { target: inputElementDebug.nativeElement });

            expect(inputElementDebug.nativeElement.value).toBe('01:00');
        });

        it('Convert user input (add lead zero)', async () => {
            vi.useFakeTimers();

            testComponent.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            inputElementDebug.nativeElement.value = '1*';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toEqual('01:00:00');

            inputElementDebug.nativeElement.value = '01:1*';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toEqual('01:01:00');

            inputElementDebug.nativeElement.value = '01:01:1*';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toEqual('01:01:01');

            inputElementDebug.nativeElement.value = '01:1*:10';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toEqual('01:01:10');

            inputElementDebug.nativeElement.value = '1*:10:10';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toEqual('01:10:10');
        });
    });

    describe('Paste value from clipboard', () => {
        it('Paste value from clipboard', () => {
            testComponent.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '19:01:08'
                }
            });
            fixture.detectChanges();
            expect(testComponent.timeValue.toString()).toContain('19:01:08');
        });

        it('Paste 12h value from clipboard', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '07:15 pm'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('19:15:00');
        });

        it('Paste am/pm from clipboard: 1:3 am', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '1:3 am'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('01:03:00');
        });

        it('Paste am/pm from clipboard: 01:3 am', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '01:3 am'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('01:03:00');
        });

        it('Paste am/pm from clipboard: 1:30 am', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '1:30 am'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('01:30:00');
        });

        it('Paste am/pm from clipboard: 01:30 am', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '01:30 am'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('01:30:00');
        });

        it('Paste am/pm from clipboard: 10:3 am', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '10:3 am'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('10:03:00');
        });

        it('Paste am/pm from clipboard: 10:30 am', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '10:30 am'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('10:30:00');
        });

        it('Paste am/pm from clipboard: 10:30 Pm', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '10:30 pm'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('22:30:00');
        });

        it('Paste am/pm from clipboard: 12:3 aM', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '12:3 aM'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('00:03:00');
        });

        it('Paste am/pm from clipboard: 11:3 PM', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '11:3 PM'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('23:03:00');
        });

        it('Paste am/pm from clipboard: 11:3 a', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '11:3 a'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('11:03:00');
        });

        it('Paste am/pm from clipboard: 11:3 p', () => {
            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '11:3 p'
                }
            });
            fixture.detectChanges();

            expect(testComponent.timeValue.toString()).toContain('23:03:00');
        });
    });

    describe('Keyboard value control', () => {
        beforeEach(async () => {
            testComponent.timeValue = adapter.createDateTime(1970, 1, 11, 23, 0, 0, 0);
            testComponent.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();
            await fixture.whenStable();
        });

        it('should move one part per arrow key when the next key comes before the selection lands', async () => {
            vi.useFakeTimers();

            const input: HTMLInputElement = inputElementDebug.nativeElement;

            input.focus();
            input.setSelectionRange(6, 8);

            // Both within one task, as a quick key repeat on a busy page delivers them: the selection the
            // first one moves is set on a timer.
            dispatchKeyboardEvent(input, 'keydown', LEFT_ARROW);
            dispatchKeyboardEvent(input, 'keydown', LEFT_ARROW);
            await vi.advanceTimersByTimeAsync(0);

            expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
        });

        it('Should ignore SPACE keyDown', async () => {
            vi.useFakeTimers();

            expect(inputElementDebug.nativeElement.value).toBe('23:00:00');

            const spaceEvent: KeyboardEvent = createKeyboardEvent('keydown', SPACE);

            dispatchEvent(inputElementDebug.nativeElement, spaceEvent);
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toBe('23:00:00');
        });

        it('Input hours above max', async () => {
            vi.useFakeTimers();

            expect(inputElementDebug.nativeElement.value).toBe('23:00:00');

            inputElementDebug.nativeElement.value = '24';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toBe('23:00:00');
        });

        it('Input minutes above max', async () => {
            vi.useFakeTimers();

            expect(inputElementDebug.nativeElement.value).toBe('23:00:00');

            inputElementDebug.nativeElement.value = '23:99';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toBe('23:59:00');
        });

        it('Input seconds above max', async () => {
            vi.useFakeTimers();

            expect(inputElementDebug.nativeElement.value).toBe('23:00:00');

            inputElementDebug.nativeElement.value = '23:00:99';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toBe('23:00:59');
        });

        it('Should normalize incomplete value instead of letting it grow', async () => {
            vi.useFakeTimers();

            inputElementDebug.nativeElement.value = '911:1';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toBe('23:1');
        });

        it('Should trim time part longer than two digits', async () => {
            vi.useFakeTimers();

            inputElementDebug.nativeElement.value = '0001:1';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toBe('01:1');
        });

        it('Should normalize time part with more than four digits', async () => {
            vi.useFakeTimers();

            inputElementDebug.nativeElement.value = '123456';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toBe('23:00:00');
        });

        it('Should keep intermediate value untouched while typing', async () => {
            vi.useFakeTimers();

            inputElementDebug.nativeElement.value = '12:3';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toBe('12:3');

            inputElementDebug.nativeElement.value = '1';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            expect(inputElementDebug.nativeElement.value).toBe('1');
        });

        it('Increase hours by ArrowUp key and cycle from max to min', async () => {
            vi.useFakeTimers();

            expect(inputElementDebug.nativeElement.value).toBe('23:00:00');

            inputElementDebug.nativeElement.selectionStart = 1;
            inputElementDebug.triggerEventHandler('keydown', { preventDefault: () => null, keyCode: UP_ARROW });

            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();
            expect(inputElementDebug.nativeElement.value).toBe('00:00:00');
        });

        it('Decrease minutes by ArrowDown key and cycle from min to max', async () => {
            vi.useFakeTimers();

            inputElementDebug.nativeElement.selectionStart = 3;
            inputElementDebug.triggerEventHandler('keydown', { preventDefault: () => null, keyCode: DOWN_ARROW });
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();

            expect(inputElementDebug.nativeElement.value).toBe('23:59:00');
        });

        it('Manual keyboard input digit-by-digit', () => {
            const inputNativeElement = inputElementDebug.nativeElement;

            inputNativeElement.selectionStart = 0;
            inputNativeElement.selectionEnd = 2;

            const key1PressEvent: KeyboardEvent = createKeyboardEvent('keydown', ONE);

            dispatchEvent(inputNativeElement, key1PressEvent);
            inputNativeElement.value = `1${inputNativeElement.value.substring(2)}`;
            inputNativeElement.selectionStart = 1;
            inputNativeElement.selectionEnd = 1;
            dispatchFakeEvent(inputNativeElement, 'input');
            fixture.detectChanges();

            expect(inputNativeElement.value).toBe('1:00:00');

            const key2PressEvent: KeyboardEvent = createKeyboardEvent('keydown', TWO);

            dispatchEvent(inputNativeElement, key2PressEvent);
            const inputStringBeforeInsertion = inputNativeElement.value.substring(0, 1);
            const inputStringAfterInsertion = inputNativeElement.value.substring(1);

            inputNativeElement.value = `${inputStringBeforeInsertion}2${inputStringAfterInsertion}`;
            inputNativeElement.selectionStart = 2;
            inputNativeElement.selectionEnd = 2;
            dispatchFakeEvent(inputNativeElement, 'input');
            fixture.detectChanges();

            expect(inputNativeElement.value).toBe('12:00:00');
        });
    });

    @Component({
        selector: 'test-app',
        imports: [ReactiveFormsModule, KbqFormFieldModule, KbqTimepickerModule, KbqIconModule],
        template: `
            <kbq-form-field>
                <i kbqPrefix kbq-icon="kbq-clock_16"></i>
                <input kbqTimepicker [format]="timeFormat" [formControl]="formControl" />
            </kbq-form-field>
        `
    })
    class TimePickerWithNullFormControlValue {
        formControl: UntypedFormControl = new UntypedFormControl();
        timeFormat: string;
    }

    describe('with null formControl value', () => {
        let fixture: ComponentFixture<TimePickerWithNullFormControlValue>;
        let testComponent: TimePickerWithNullFormControlValue;
        let inputElementDebug: DebugElement;

        beforeEach(() => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({
                imports: [
                    FormsModule,
                    ReactiveFormsModule,
                    KbqFormFieldModule,
                    KbqTimepickerModule,
                    KbqIconModule,
                    KbqLuxonDateModule,
                    TimePickerWithNullFormControlValue
                ]
            }).compileComponents();

            const mockedAdapter: DateAdapter<any> = TestBed.inject(DateAdapter);

            vi.spyOn(mockedAdapter, 'today').mockImplementation(() =>
                mockedAdapter.createDateTime(2020, 0, 1, 2, 3, 4, 5)
            );

            fixture = TestBed.createComponent(TimePickerWithNullFormControlValue);
            testComponent = fixture.debugElement.componentInstance;

            fixture.detectChanges();

            inputElementDebug = fixture.debugElement.query(By.directive(KbqTimepicker));
        });

        it('Paste value from clipboard when formControl value is null', () => {
            testComponent.timeFormat = 'HH:mm:ss';
            fixture.detectChanges();

            expect(testComponent.formControl.value).toBeNull();

            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '19:01:02'
                }
            });
            fixture.detectChanges();

            expect(testComponent.formControl.value.toString()).toContain('2020-01-01T19:01:02');
        });

        it('Create time from input when formControl value is null', async () => {
            vi.useFakeTimers();

            testComponent.timeFormat = 'HH:mm';
            fixture.detectChanges();

            expect(testComponent.formControl.value).toBeNull();

            inputElementDebug.nativeElement.value = '18:09';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            fixture.detectChanges();

            expect(testComponent.formControl.value.toString()).toContain('2020-01-01T18:09');
        });

        it('reports a parse error while the browser rejects the input as bad', () => {
            const input: HTMLInputElement = inputElementDebug.nativeElement;

            // What a native time input reports for text it cannot parse: no value, but bad input.
            Object.defineProperty(input, 'validity', { value: { badInput: true } });
            inputElementDebug.injector.get(KbqTimepicker).onInput();
            testComponent.formControl.updateValueAndValidity();

            expect(testComponent.formControl.hasError('kbqTimepickerParse')).toBe(true);
        });
    });

    @Component({
        selector: 'test-app',
        imports: [FormsModule, KbqFormFieldModule, KbqTimepickerModule, KbqIconModule],
        template: `
            <kbq-form-field>
                <i kbqPrefix kbq-icon="kbq-clock_16"></i>
                <input kbqTimepicker [format]="timeFormat" [(ngModel)]="model" />
            </kbq-form-field>
        `
    })
    class TimePickerWithNullModelValue {
        timeFormat: string;
        model: any = null;
    }

    describe('with null model value', () => {
        let fixture: ComponentFixture<TimePickerWithNullModelValue>;
        let testComponent: TimePickerWithNullModelValue;
        let inputElementDebug: DebugElement;

        beforeEach(() => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({
                imports: [
                    FormsModule,
                    KbqFormFieldModule,
                    KbqTimepickerModule,
                    KbqIconModule,
                    KbqLuxonDateModule,
                    TimePickerWithNullModelValue
                ]
            }).compileComponents();

            const mockedAdapter: DateAdapter<any> = TestBed.inject(DateAdapter);

            vi.spyOn(mockedAdapter, 'today').mockImplementation(() =>
                mockedAdapter.createDateTime(2020, 0, 1, 2, 3, 4, 5)
            );

            fixture = TestBed.createComponent(TimePickerWithNullModelValue);
            testComponent = fixture.debugElement.componentInstance;
            inputElementDebug = fixture.debugElement.query(By.directive(KbqTimepicker));

            fixture.detectChanges();
        });

        it('Paste value from clipboard when model value is null', () => {
            testComponent.timeFormat = 'HH:mm:ss';
            fixture.detectChanges();

            expect(testComponent.model).toBeNull();

            inputElementDebug.triggerEventHandler('paste', {
                preventDefault: () => null,
                clipboardData: {
                    getData: () => '19:01:02'
                }
            });
            fixture.detectChanges();

            expect(testComponent.model.toString()).toContain('2020-01-01T19:01:02');
        });

        it('Create time from input when model value is null', async () => {
            vi.useFakeTimers();

            testComponent.timeFormat = 'HH:mm';
            fixture.detectChanges();

            expect(testComponent.model).toBeNull();

            inputElementDebug.nativeElement.value = '18:09';
            dispatchFakeEvent(inputElementDebug.nativeElement, 'keydown');
            await vi.advanceTimersByTimeAsync(1);

            fixture.detectChanges();

            expect(testComponent.model.toString()).toContain('2020-01-01T18:09');
        });
    });

    @Component({
        selector: 'test-app',
        imports: [FormsModule, KbqFormFieldModule, KbqTimepickerModule, KbqIconModule],
        template: `
            <kbq-form-field>
                <i kbqPrefix kbq-icon="kbq-clock_16"></i>
                <input kbqTimepicker [format]="timeFormat" [(ngModel)]="model" />
            </kbq-form-field>
        `
    })
    class TimepickerWithLocaleChange {
        readonly localeService = inject(KBQ_LOCALE_SERVICE);

        timeFormat: TimeFormats;
        model: any = null;
    }

    describe('with Locale change', () => {
        let fixture: ComponentFixture<TimepickerWithLocaleChange>;
        let testComponent: TimepickerWithLocaleChange;
        let inputElementDebug: DebugElement;

        const getPlaceholderForCurrentLocale = (selectedFormat?: TimeFormats): string =>
            testComponent.localeService.current.timepicker.placeholder[
                TimeFormatToLocaleKeys[selectedFormat || DEFAULT_TIME_FORMAT]
            ];

        beforeEach(() => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({
                imports: [
                    FormsModule,
                    KbqFormFieldModule,
                    KbqTimepickerModule,
                    KbqIconModule,
                    KbqLuxonDateModule,
                    TimepickerWithLocaleChange
                ]
            }).compileComponents();

            fixture = TestBed.createComponent(TimepickerWithLocaleChange);
            testComponent = fixture.debugElement.componentInstance;
            inputElementDebug = fixture.debugElement.query(By.directive(KbqTimepicker));

            fixture.detectChanges();
        });

        it('should get placeholder from localeService', () => {
            expect(inputElementDebug.nativeElement.getAttribute('placeholder')).toBe(
                TIMEFORMAT_PLACEHOLDERS[DEFAULT_TIME_FORMAT]
            );
            expect(getPlaceholderForCurrentLocale()).toEqual(TIMEFORMAT_PLACEHOLDERS[DEFAULT_TIME_FORMAT]);
        });

        it('should update placeholder of nativeElement on locale change', () => {
            testComponent.localeService.setLocale('en-US');
            fixture.detectChanges();
            expect(inputElementDebug.nativeElement.getAttribute('placeholder')).toBe(getPlaceholderForCurrentLocale());
        });

        it('should apply localized format on format change', () => {
            const selectedFormat = TimeFormats.HHmmss;

            testComponent.timeFormat = selectedFormat;
            fixture.detectChanges();

            expect(getPlaceholderForCurrentLocale(selectedFormat)).toEqual(TIMEFORMAT_PLACEHOLDERS[selectedFormat]);
            expect(inputElementDebug.nativeElement.getAttribute('placeholder')).toBe(
                getPlaceholderForCurrentLocale(selectedFormat)
            );

            testComponent.localeService.setLocale('en-US');
            fixture.detectChanges();
            expect(inputElementDebug.nativeElement.getAttribute('placeholder')).toBe(
                getPlaceholderForCurrentLocale(selectedFormat)
            );
        });
    });

    @Component({
        imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule, KbqIconModule],
        template: `
            <form [formGroup]="form">
                <kbq-form-field>
                    <i kbq-icon="kbq-clock_16" kbqPrefix [autoColor]="true"></i>
                    <input kbqTimepicker formControlName="input" [errorStateMatcher]="errorStateMatcher" />
                </kbq-form-field>
                <button type="submit">Submit</button>
            </form>
        `
    })
    class TimepickerWithErrorStateMatcher {
        readonly timepicker = viewChild.required(KbqTimepicker);

        readonly form = new FormGroup({ input: new FormControl<DateTime | null>(null, Validators.required) });
        errorStateMatcher: ErrorStateMatcher = new ErrorStateMatcher();
    }

    @Component({
        imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
        template: `
            <form [formGroup]="form">
                <kbq-form-field>
                    <input kbqTimepicker formControlName="input" />
                </kbq-form-field>
            </form>
        `,
        providers: [
            kbqErrorStateMatcherProvider(customErrorStateMatcher)
        ]
    })
    class TimepickerWithDIErrorStateMatcher {
        readonly timepicker = viewChild.required(KbqTimepicker);

        readonly form = new FormGroup({ input: new FormControl<DateTime | null>(null, Validators.required) });
    }

    describe('ErrorStateMatcher', () => {
        describe(ErrorStateMatcher.name, () => {
            it('should not be in error state initially when invalid but untouched', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                expect(fixture.componentInstance.timepicker().errorState()).toBe(false);
            });

            it('should be in error state when invalid and touched', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                fixture.componentInstance.form.controls.input.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.timepicker().errorState()).toBe(true);
            });

            it('should apply kbq-error class to a prefix clock icon when invalid and touched', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                expect(getTimepickerPrefixIconElement(fixture).classList.contains('kbq-error')).toBe(false);

                fixture.componentInstance.form.controls.input.markAsTouched();
                fixture.detectChanges();

                expect(getTimepickerPrefixIconElement(fixture).classList.contains('kbq-error')).toBe(true);
            });

            it('should be in error state when form is submitted and control is invalid', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                getSubmitButton(fixture).click();
                fixture.detectChanges();

                expect(fixture.componentInstance.timepicker().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and update errorState on blur', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);
                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.timepicker().errorState()).toBe(false);

                // KbqTimepicker is its own ControlValueAccessor and only marks the control
                // touched on a focus -> blur transition, so focus has to happen first.
                getTimepickerElement(fixture).dispatchEvent(new Event('focus'));
                getTimepickerElement(fixture).dispatchEvent(new Event('blur'));
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.timepicker().errorState()).toBe(true);
            });
        });

        describe(ShowOnFormSubmitErrorStateMatcher.name, () => {
            it('should not be in error state when invalid and touched but form not submitted', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.componentInstance.form.controls.input.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.timepicker().errorState()).toBe(false);
            });

            it('should be in error state after form is submitted when invalid', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.detectChanges();

                getSubmitButton(fixture).click();
                fixture.detectChanges();

                expect(fixture.componentInstance.timepicker().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and NOT update errorState on blur', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.detectChanges();

                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.timepicker().errorState()).toBe(false);

                getTimepickerElement(fixture).dispatchEvent(new Event('blur'));
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.timepicker().errorState()).toBe(false);
            });
        });

        describe(ShowOnControlDirtyErrorStateMatcher.name, () => {
            it('should not be in error state when invalid but pristine', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.detectChanges();

                expect(fixture.componentInstance.timepicker().errorState()).toBe(false);
            });

            it('should be in error state when invalid and dirty', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.componentInstance.form.controls.input.markAsDirty();
                fixture.detectChanges();

                expect(fixture.componentInstance.timepicker().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and NOT update errorState on blur', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.detectChanges();

                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.timepicker().errorState()).toBe(false);

                getTimepickerElement(fixture).dispatchEvent(new Event('blur'));
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.timepicker().errorState()).toBe(false);
            });
        });

        describe('custom ErrorStateMatcher', () => {
            it('should override errorStateMatcher by kbqErrorStateMatcherProvider', () => {
                const fixture = createStandaloneComponent(TimepickerWithDIErrorStateMatcher);

                expect(fixture.componentInstance.timepicker().errorState()).toBe(true);

                fixture.componentInstance.form.controls.input.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.timepicker().errorState()).toBe(false);
            });

            it('should use custom errorStateMatcher logic', () => {
                const fixture = createStandaloneComponent(TimepickerWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = customErrorStateMatcher;
                fixture.detectChanges();

                expect(fixture.componentInstance.timepicker().errorState()).toBe(true);

                fixture.componentInstance.form.controls.input.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.timepicker().errorState()).toBe(false);
            });
        });
    });

    @Component({
        imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
        template: `
            <kbq-form-field>
                <input kbqTimepicker [formControl]="control" />
            </kbq-form-field>
        `
    })
    class TimepickerControlWithAsyncValidators {
        readonly timepicker = viewChild.required(KbqTimepicker);

        readonly control = new FormControl<DateTime | null>(null, {
            asyncValidators: [getAsyncValidator()]
        });
    }

    describe('async validation', () => {
        it('should emit VALID via statusChanges on blur', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerControlWithAsyncValidators);
            const { control, timepicker } = fixture.componentInstance;
            const statuses: FormControlStatus[] = [];

            const subscription = control.statusChanges.subscribe((status) => statuses.push(status));

            control.setValue(DateTime.fromObject({ hour: 10, minute: 0 }));

            expect(control.status).toBe('PENDING');
            expect(statuses).toEqual(['PENDING']);

            await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

            expect(control.status).toBe('VALID');
            expect(statuses).toEqual(['PENDING', 'VALID']);

            timepicker().onBlur();
            await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

            expect(control.status).toBe('VALID');
            expect(statuses).toEqual(['PENDING', 'VALID']);

            subscription.unsubscribe();
        });
    });
    describe('signal inputs', () => {
        it('should clamp an unsupported format to the default', () => {
            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const timepicker = fixture.componentInstance.timepicker();

            // `DEFAULT_TIME_FORMAT` is also the initial value, so start elsewhere: otherwise a binding that never
            // arrived would pass for a clamp.
            fixture.componentInstance.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            expect(timepicker.format()).toBe(TimeFormats.HHmmss);

            fixture.componentInstance.timeFormat = 'Hourglass' as TimeFormats;
            fixture.detectChanges();

            expect(timepicker.format()).toBe(DEFAULT_TIME_FORMAT);
        });

        it('should keep partially typed text when the format changes', () => {
            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const timepicker = fixture.componentInstance.timepicker();
            const input = fixture.debugElement.query(By.directive(KbqTimepicker)).nativeElement as HTMLInputElement;

            input.value = '1';
            timepicker.onInput();
            fixture.detectChanges();

            expect(input.value).toBe('1');

            fixture.componentInstance.timeFormat = TimeFormats.HHmmss;
            fixture.detectChanges();

            // With no complete value the partial digit is carried to the new format instead of being erased.
            expect(input.value).toBe('1');
        });

        it('should not touch the form on the first change detection when no min or max is bound', () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({ imports: [TimepickerInFormGroup] }).compileComponents();

            const fixture = TestBed.createComponent(TimepickerInFormGroup);
            const { group } = fixture.componentInstance;
            const emissions: string[] = [];

            group.controls.time.valueChanges.subscribe(() => emissions.push('control value'));
            group.controls.time.statusChanges.subscribe(() => emissions.push('control status'));
            group.valueChanges.subscribe(() => emissions.push('group value'));

            fixture.detectChanges();

            // Revalidating from an effect ran once with nothing bound, so a form emitted on open.
            expect(emissions).toEqual([]);
        });

        it('should report the bound min and max rather than the parsed ones', () => {
            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const timepicker = fixture.componentInstance.timepicker();

            expect(timepicker.min()).toBeNull();
            expect(timepicker.max()).toBeNull();

            fixture.componentInstance.min = 'not a time' as unknown as DateTime;
            fixture.componentInstance.max = 'nor this' as unknown as DateTime;
            fixture.detectChanges();

            // The getter used to hand back the parsed value, so an unparseable bound value read as null.
            expect(timepicker.min()).toBe('not a time');
            expect(timepicker.max()).toBe('nor this');
        });

        it('should stop driving a validation tooltip once it is rebound', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerWithValidationTooltip);
            const { componentInstance } = fixture;
            const [first, second] = componentInstance.tooltips();
            const firstShow = vi.spyOn(first, 'show').mockImplementation(() => {});
            const secondShow = vi.spyOn(second, 'show').mockImplementation(() => {});

            vi.spyOn(first, 'hide').mockImplementation(() => {});
            vi.spyOn(second, 'hide').mockImplementation(() => {});

            componentInstance.timepicker().incorrectInput.emit();

            expect(firstShow).toHaveBeenCalledTimes(1);
            expect(secondShow).not.toHaveBeenCalled();

            componentInstance.tooltip = 'second';
            fixture.detectChanges();

            componentInstance.timepicker().incorrectInput.emit();

            // The old setter never unsubscribed, so the first tooltip kept receiving every rejection.
            expect(firstShow).toHaveBeenCalledTimes(1);
            expect(secondShow).toHaveBeenCalledTimes(1);

            await vi.advanceTimersByTimeAsync(validationTooltipHideDelay);
        });

        it('should give an unbound tooltip its own trigger and delay back', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerWithValidationTooltip);
            const { componentInstance } = fixture;
            const [first, second] = componentInstance.tooltips();
            // `second` was never bound, so it still holds a tooltip's own values.
            const { trigger, enterDelay } = second;

            expect(first.trigger).toBe('manual');

            componentInstance.tooltip = 'none';
            fixture.detectChanges();

            // Left on `manual`, the tooltip would have no hover or focus listeners and never open again.
            expect(first.trigger).toBe(trigger);
            expect(first.enterDelay).toBe(enterDelay);
        });

        it('should close the tooltip and drop the pending hide when unbound while it is open', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TimepickerWithValidationTooltip);
            const { componentInstance } = fixture;
            const [first] = componentInstance.tooltips();

            vi.spyOn(first, 'show').mockImplementation(() => {});

            const hide = vi.spyOn(first, 'hide').mockImplementation(() => {});

            componentInstance.timepicker().incorrectInput.emit();

            componentInstance.tooltip = 'none';
            fixture.detectChanges();

            expect(hide).toHaveBeenCalledTimes(1);

            // The timer is cleared rather than left to reach a tooltip this timepicker no longer drives.
            await vi.advanceTimersByTimeAsync(validationTooltipHideDelay);

            expect(hide).toHaveBeenCalledTimes(1);
        });

        it('should re-run the validators when min changes', () => {
            const fixture = createStandaloneComponent(TimepickerSignalInputs);
            const { control } = fixture.componentInstance;

            control.setValue(DateTime.fromObject({ hour: 10, minute: 0 }));
            fixture.detectChanges();

            expect(control.errors).toBeNull();

            fixture.componentInstance.min = DateTime.fromObject({ hour: 12, minute: 0 });
            fixture.detectChanges();

            expect(control.hasError('kbqTimepickerLowerThenMin')).toBe(true);
        });

        it('should report an unbound disabled and required as false', () => {
            const fixture = createStandaloneComponent(TimepickerWithoutBindings);
            const timepicker = fixture.componentInstance.timepicker();

            // `KbqFormFieldControl` types both as `boolean`, and the form field reads them through it.
            expect(timepicker.disabled()).toBe(false);
            expect(timepicker.required()).toBe(false);
        });
    });

    describe('required attribute', () => {
        it('should leave the attribute off an input without required', () => {
            const input = getTimepickerElement(createStandaloneComponent(TimepickerWithoutBindings));

            expect(input.hasAttribute('required')).toBe(false);
            expect(input.checkValidity()).toBe(true);
        });

        it('should follow the required input', () => {
            const fixture = createStandaloneComponent(TimepickerWithRequired);
            const input = getTimepickerElement(fixture);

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

    describe('text that is not a time', () => {
        const setup = (host: Type<TimepickerWithFormControl> = TimepickerWithFormControl) => {
            const fixture = createStandaloneComponent(host);
            const { control, timepicker } = fixture.componentInstance;
            const debugElement = fixture.debugElement.query(By.directive(KbqTimepicker));
            const input: HTMLInputElement = debugElement.nativeElement;
            const values: (string | null)[] = [];
            const incorrectInput = vi.fn();

            control.valueChanges.subscribe((value) => values.push(value?.toFormat('HH:mm') ?? null));
            timepicker().incorrectInput.subscribe(incorrectInput);

            return {
                control,
                input,
                values,
                incorrectInput,
                paste: (text: string) =>
                    debugElement.triggerEventHandler('paste', {
                        preventDefault: () => null,
                        clipboardData: { getData: () => text }
                    }),
                drop: (text: string) => {
                    const preventDefault = vi.fn();

                    debugElement.triggerEventHandler('drop', { preventDefault, dataTransfer: { getData: () => text } });

                    return preventDefault;
                },
                // An edit that comes with no keydown - an undo, an IME, autofill - followed by leaving the field.
                writeAndBlur: (text: string) => {
                    dispatchFakeEvent(input, 'focus');
                    input.value = text;
                    dispatchFakeEvent(input, 'blur');
                }
            };
        };

        it.each(['abc', '--', '1a2b3c4d5'])('should reject the pasted text "%s"', (text) => {
            const { control, input, values, incorrectInput, paste } = setup();

            paste(text);

            expect(input.value).toBe('10:30');
            expect(control.value?.toFormat('HH:mm')).toBe('10:30');
            expect(values).toEqual([]);
            expect(incorrectInput).toHaveBeenCalledTimes(1);
        });

        it('should not report an empty paste as incorrect input', () => {
            const { input, incorrectInput, paste } = setup();

            paste('');

            expect(input.value).toBe('10:30');
            expect(incorrectInput).not.toHaveBeenCalled();
        });

        it('should take a dropped time in place of the native insertion', () => {
            const { control, input, values, incorrectInput, drop } = setup();

            const preventDefault = drop('19:01');

            expect(preventDefault).toHaveBeenCalledTimes(1);
            expect(input.value).toBe('19:01');
            expect(control.value?.toFormat('HH:mm')).toBe('19:01');
            expect(values).toEqual(['19:01']);
            expect(incorrectInput).not.toHaveBeenCalled();
        });

        it('should reject dropped text that is not a time', () => {
            const { control, input, values, incorrectInput, drop } = setup();

            const preventDefault = drop('abc');

            expect(preventDefault).toHaveBeenCalledTimes(1);
            expect(input.value).toBe('10:30');
            expect(control.value?.toFormat('HH:mm')).toBe('10:30');
            expect(values).toEqual([]);
            expect(incorrectInput).toHaveBeenCalledTimes(1);
        });

        it('should ignore text dragged within the field itself', () => {
            const { input, values, incorrectInput, drop } = setup();

            dispatchFakeEvent(input, 'dragstart');
            drop('10');

            expect(input.value).toBe('10:30');
            expect(values).toEqual([]);
            expect(incorrectInput).not.toHaveBeenCalled();

            dispatchFakeEvent(input, 'dragend');
            drop('19:01');

            expect(input.value).toBe('19:01');
        });

        it('should focus the field on a drop, which marks the control as touched', () => {
            const { control, input, drop } = setup();

            expect(control.touched).toBe(false);

            drop('19:01');

            expect(document.activeElement).toBe(input);
            expect(control.touched).toBe(true);
        });

        it('should mark the control as touched by a drop into a window that is not active', () => {
            const { control, input, drop } = setup();

            // What `focus()` amounts to there: the element becomes active and no event fires.
            vi.spyOn(input, 'focus').mockImplementation(() => undefined);

            drop('19:01');

            expect(control.touched).toBe(true);
        });

        it('should ignore a drop on a disabled field', () => {
            const { control, input, values, incorrectInput, drop } = setup();

            control.disable();
            values.length = 0;

            drop('19:01');

            expect(input.value).toBe('10:30');
            expect(control.value?.toFormat('HH:mm')).toBe('10:30');
            expect(values).toEqual([]);
            expect(incorrectInput).not.toHaveBeenCalled();
        });

        it.each([
            ['12:30 pm', '12:30'],
            ['12:30 am', '00:30'],
            ['1:30 pm', '13:30'],
            ['1:30 am', '01:30']
        ])('should read "%s" on the same day', (text, time) => {
            const { control, paste } = setup();

            paste(text);

            expect(control.value?.toFormat('yyyy-MM-dd HH:mm')).toBe(`2024-05-17 ${time}`);
        });

        it.each(['13:30 pm', '19:30 pm', '19:30 am'])('should reject the 12-hour time "%s"', (text) => {
            const { control, input, incorrectInput, paste } = setup();

            paste(text);

            expect(input.value).toBe('10:30');
            expect(control.value?.toFormat('HH:mm')).toBe('10:30');
            expect(incorrectInput).toHaveBeenCalledTimes(1);
        });

        it('should tell a control that commits on blur on the first blur', () => {
            const { control, writeAndBlur } = setup(TimepickerWithFormControlOnBlur);

            writeAndBlur('abc');

            expect(control.value).toBeNull();
            expect(control.errors).toEqual({ kbqTimepickerParse: { text: 'abc' } });
        });

        it('should commit a completed time to a control that commits on blur', () => {
            const { control, input, writeAndBlur } = setup(TimepickerWithFormControlOnBlur);

            writeAndBlur('7');

            expect(input.value).toBe('07:00');
            expect(control.value?.toFormat('HH:mm')).toBe('07:00');
        });

        it('should not take a time entered over it for an erased text in a control that commits on blur', () => {
            const { control, writeAndBlur } = setup(TimepickerWithFormControlOnBlur);

            writeAndBlur('abc');
            writeAndBlur('7');

            expect(control.value?.toFormat('HH:mm')).toBe('07:00');
            expect(control.errors).toBeNull();
        });

        it('should tell the form again of an error dropped by a validation run while focused', () => {
            const { control, input, writeAndBlur } = setup();

            writeAndBlur('abc');
            dispatchFakeEvent(input, 'focus');
            control.updateValueAndValidity();

            expect(control.errors).toBeNull();

            dispatchFakeEvent(input, 'blur');

            expect(control.errors).toEqual({ kbqTimepickerParse: { text: 'abc' } });
        });

        it('should keep the text and its error when the time zone changes', () => {
            const { control, input, writeAndBlur } = setup();

            writeAndBlur('abc');
            TestBed.inject(KbqDateTimezoneService).setTimezone('Asia/Tokyo');

            expect(input.value).toBe('abc');
            expect(control.errors).toEqual({ kbqTimepickerParse: { text: 'abc' } });
        });

        it.each([
            ['abc', 'abc'],
            ['', '']
        ])('should drop the value without a form when the text is "%s"', (text, rendered) => {
            const fixture = createStandaloneComponent(TimepickerWithoutBindings);
            const { timepicker } = fixture.componentInstance;
            const input = getTimepickerElement(fixture);

            dispatchFakeEvent(input, 'focus');
            input.value = '10:30';
            dispatchFakeEvent(input, 'blur');

            expect(timepicker().value()).not.toBeNull();

            dispatchFakeEvent(input, 'focus');
            input.value = text;
            dispatchFakeEvent(input, 'blur');

            expect(input.value).toBe(rendered);
            expect(timepicker().value()).toBeNull();
        });

        it('should tell the form once, on blur', () => {
            const { control, input, values, writeAndBlur } = setup();

            writeAndBlur('abc');

            expect(input.value).toBe('abc');
            expect(control.value).toBeNull();
            expect(control.errors).toEqual({ kbqTimepickerParse: { text: 'abc' } });
            expect(values).toEqual([null]);

            // Every emission restarts the async validators of the form.
            writeAndBlur('abc');

            expect(values).toEqual([null]);
        });

        it('should tell the form again after a value written in between', () => {
            const { control, values, writeAndBlur } = setup();

            writeAndBlur('abc');
            control.setValue(DateTime.fromISO('2024-05-17T11:00:00'));
            writeAndBlur('abc');

            expect(control.value).toBeNull();
            expect(control.hasError('kbqTimepickerParse')).toBe(true);
            expect(values).toEqual([null, '11:00', null]);
        });

        it('should drop the parse error once the text is erased', () => {
            const { control, values, writeAndBlur } = setup();

            writeAndBlur('abc');
            writeAndBlur('');

            expect(control.value).toBeNull();
            expect(control.errors).toBeNull();
            expect(values).toEqual([null, null]);
        });

        it('should take a time entered over it', () => {
            const { control, input, writeAndBlur } = setup();

            writeAndBlur('abc');
            writeAndBlur('7');

            expect(input.value).toBe('07:00');
            expect(control.value?.toFormat('HH:mm')).toBe('07:00');
            expect(control.errors).toBeNull();
        });
    });

    describe('cleaner', () => {
        it('should follow the value written by a form control and by a binding', async () => {
            const fixture = createStandaloneComponent(TimepickerWithCleaner);
            const host = fixture.componentInstance;
            const state = () => ({
                empty: host.timepickers().map((timepicker) => timepicker.empty()),
                cleaners: fixture.debugElement.queryAll(By.css('.kbq-form-field__cleaner')).length
            });

            await fixture.whenStable();

            expect(state()).toEqual({ empty: [false, false], cleaners: 2 });

            host.control.setValue(null);
            host.value.set(null);
            await fixture.whenStable();

            expect(state()).toEqual({ empty: [true, true], cleaners: 0 });

            host.control.setValue(DateTime.fromISO('2024-05-17T11:45:00'));
            host.value.set(DateTime.fromISO('2024-05-17T11:45:00'));
            await fixture.whenStable();

            expect(state()).toEqual({ empty: [false, false], cleaners: 2 });
        });
    });

    describe('readonly', () => {
        const VALUE = DateTime.fromISO('2024-05-17T10:30:00');
        const TEXT = '10:30';

        const setup = async () => {
            // Not createStandaloneComponent: its fixture.autoDetectChanges() lets a scheduled pass read the
            // plain field below before an explicit detectChanges runs, which fails the checkNoChanges pass.
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({ imports: [TimepickerReadonly] }).compileComponents();

            const fixture = TestBed.createComponent(TimepickerReadonly);

            fixture.componentInstance.readonly = true;
            fixture.detectChanges();
            await fixture.whenStable();

            return fixture;
        };

        const getInputs = (fixture: ComponentFixture<TimepickerReadonly>): HTMLInputElement[] =>
            fixture.debugElement.queryAll(By.directive(KbqTimepicker)).map((d) => d.nativeElement as HTMLInputElement);

        it('should keep the inputs focusable with a selectable value', async () => {
            const fixture = await setup();

            for (const input of getInputs(fixture)) {
                expect(input.readOnly).toBe(true);

                input.focus();

                expect(document.activeElement).toBe(input);

                input.setSelectionRange(0, 2);

                expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
            }
        });

        it('should hide the placeholder while readonly', async () => {
            const fixture = await setup();
            const input = getTimepickerElement(fixture);

            expect(input.getAttribute('placeholder')).toBeNull();

            fixture.componentInstance.readonly = false;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(input.getAttribute('placeholder')).toBeTruthy();
        });

        it('should add the kbq-form-field_readonly class to the form fields', async () => {
            const fixture = await setup();

            const formFields = fixture.debugElement.queryAll(By.css('kbq-form-field'));

            for (const formField of formFields) {
                expect(formField.nativeElement.classList).toContain('kbq-form-field_readonly');
            }

            fixture.componentInstance.readonly = false;
            fixture.detectChanges();
            await fixture.whenStable();

            for (const formField of formFields) {
                expect(formField.nativeElement.classList).not.toContain('kbq-form-field_readonly');
            }
        });

        it('should hide the cleaner while readonly', async () => {
            const fixture = await setup();

            expect(fixture.debugElement.queryAll(By.css('.kbq-form-field__cleaner'))).toHaveLength(0);

            fixture.componentInstance.readonly = false;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(fixture.debugElement.queryAll(By.css('.kbq-form-field__cleaner'))).toHaveLength(2);
        });

        it('should not change the model and the control on typing', async () => {
            vi.useFakeTimers();

            const fixture = await setup();
            const host = fixture.componentInstance;
            const modelBefore = host.model;
            const controlValueBefore = host.control.value;

            for (const input of getInputs(fixture)) {
                input.focus();
                input.setSelectionRange(0, 2);

                dispatchKeyboardEvent(input, 'keydown', ONE);
                dispatchEvent(input, createKeyboardEvent('keydown', UP_ARROW));
            }

            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();

            for (const input of getInputs(fixture)) {
                expect(input.value).toBe(TEXT);
            }

            expect(host.model).toBe(modelBefore);
            expect(host.control.value).toBe(controlValueBefore);
        });

        it('should not change the value on paste', async () => {
            const fixture = await setup();
            const host = fixture.componentInstance;
            const modelBefore = host.model;

            for (const debugElement of fixture.debugElement.queryAll(By.directive(KbqTimepicker))) {
                debugElement.triggerEventHandler('paste', {
                    preventDefault: () => null,
                    clipboardData: { getData: () => '19:01:08' }
                });
            }

            await fixture.whenStable();

            expect(host.model).toBe(modelBefore);
            expect(host.control.value?.toMillis()).toBe(VALUE.toMillis());
            expect(getTimepickerElement(fixture).value).toBe(TEXT);
        });

        it('should not change the value on drop', async () => {
            const fixture = await setup();
            const host = fixture.componentInstance;
            const modelBefore = host.model;

            fixture.debugElement.queryAll(By.directive(KbqTimepicker))[0]!.triggerEventHandler('drop', {
                preventDefault: () => null,
                dataTransfer: { getData: () => '19:01:08' }
            });

            await fixture.whenStable();

            expect(host.model).toBe(modelBefore);
            expect(getTimepickerElement(fixture).value).toBe(TEXT);
        });

        it('should not clear the value on Escape while readonly', async () => {
            const fixture = await setup();
            const host = fixture.componentInstance;
            const modelBefore = host.model;
            const input = getTimepickerElement(fixture);

            input.focus();

            dispatchKeyboardEvent(input, 'keydown', ESCAPE);
            await fixture.whenStable();

            expect(host.model).toBe(modelBefore);
            expect(input.value).toBe(TEXT);
        });

        it('should still render form control writes while readonly', async () => {
            const fixture = await setup();
            const host = fixture.componentInstance;
            const reactiveInput = getInputs(fixture)[1]!;

            host.control.setValue(DateTime.fromISO('2024-05-17T11:45:00'));
            await fixture.whenStable();

            expect(reactiveInput.value).toBe('11:45');
        });

        it('should apply a static readonly attribute', async () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({ imports: [TimepickerReadonlyAttribute] }).compileComponents();

            const fixture = TestBed.createComponent(TimepickerReadonlyAttribute);

            fixture.detectChanges();
            await fixture.whenStable();

            const input = getTimepickerElement(fixture);

            expect(input.readOnly).toBe(true);
            expect(input.getAttribute('placeholder')).toBeNull();
            expect(input.value).toBe(TEXT);
        });

        it('should keep a readonly attribute the template binds', async () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({ imports: [TimepickerReadonlyAttrBinding] }).compileComponents();

            const fixture = TestBed.createComponent(TimepickerReadonlyAttrBinding);

            fixture.detectChanges();
            await fixture.whenStable();

            const input = getTimepickerElement(fixture);

            expect(input.readOnly).toBe(true);
            expect(input.getAttribute('readonly')).toBe('');
        });

        it('should keep a read-only state set on the element before the first pass', async () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({ imports: [TimepickerReadonlyPlain] }).compileComponents();

            const fixture = TestBed.createComponent(TimepickerReadonlyPlain);
            const input = getTimepickerElement(fixture);

            input.readOnly = true;

            fixture.detectChanges();
            await fixture.whenStable();

            expect(input.readOnly).toBe(true);
        });

        it('should ignore text the element holds on blur while readonly', async () => {
            const fixture = await setup();
            const host = fixture.componentInstance;
            const input = getTimepickerElement(fixture);

            host.readonly = false;
            fixture.detectChanges();

            input.focus();

            input.value = '19:01';

            host.readonly = true;
            fixture.detectChanges();

            dispatchFakeEvent(input, 'blur');
            await fixture.whenStable();

            expect(host.model).toEqual(VALUE);
            expect(host.control.value).toEqual(VALUE);
            expect(host.control.dirty).toBe(false);

            // The text goes with the model: a read-only field is the one the user cannot correct.
            expect(input.value).toBe(TEXT);
        });
    });

    describe('called from an effect', () => {
        it('should not make an effect that sets the form control run again', async () => {
            const fixture = createStandaloneComponent(TimepickerWrittenByEffect);
            const host = fixture.componentInstance;

            await fixture.whenStable();
            host.write.set(true);
            await fixture.whenStable();

            getTimepickerElement(fixture).focus();
            await fixture.whenStable();

            expect(host.timepicker().focused()).toBe(true);
            expect(host.runs).toBe(1);
        });
    });

    describe('the subscription to a control the consumer owns', () => {
        const LATER_TIME = DateTime.fromISO('2024-05-17T13:00:00');

        it('should stop writing to the directive once the input is removed', async () => {
            const fixture = createStandaloneComponent(TimepickerInsideConditional);
            const host = fixture.componentInstance;

            await fixture.whenStable();

            const timepicker = host.timepicker();
            const written = DateTime.fromISO('2024-05-17T10:00:00');

            host.control.setValue(written, { emitModelToViewChange: false });

            expect(timepicker.value()?.toISO()).toBe(written.toISO());

            host.shown.set(false);
            await fixture.whenStable();

            host.control.setValue(DateTime.fromISO('2024-05-17T11:30:00'), { emitModelToViewChange: false });

            expect(timepicker.value()?.toISO()).toBe(written.toISO());
        });

        it('should bind a swapped disabled control and keep the text on a model-only write', async () => {
            const fixture = createStandaloneComponent(TimepickerWithReassignedControl);
            const host = fixture.componentInstance;

            await fixture.whenStable();
            TestBed.inject(KbqDateTimezoneService).setTimezone('utc');

            const second = new FormControl<DateTime | null>({
                value: DateTime.fromISO('2024-05-17T01:30:00+03:00'),
                disabled: true
            });

            host.control = second;
            fixture.detectChanges();
            await fixture.whenStable();

            const textBefore = getTimepickerElement(fixture).value;

            expect(textBefore).not.toBe('');

            // 03:30+03 is 00:30 in UTC, a clock the field would render rather than repeat the old one.
            const next = DateTime.fromISO('2024-05-18T03:30:00+03:00');

            second.setValue(next, { emitModelToViewChange: false });

            const value = host.timepicker().value();

            expect(value?.toMillis()).toBe(next.toMillis());
            expect(value?.zoneName).toBe('UTC');
            expect(getTimepickerElement(fixture).value).toBe(textBefore);
        });

        it('should keep the control own date object when no zone rebase applies', async () => {
            const fixture = createStandaloneComponent(TimepickerWithReassignedControl);
            const host = fixture.componentInstance;

            await fixture.whenStable();

            host.control.setValue(LATER_TIME);

            expect(host.timepicker().value()).toBe(LATER_TIME);
        });

        it('should not make an effect that writes the control depend on the time zone', async () => {
            const fixture = createStandaloneComponent(TimepickerWrittenByEffect);
            const host = fixture.componentInstance;

            await fixture.whenStable();
            host.write.set(true);
            await fixture.whenStable();

            expect(host.runs).toBe(1);

            TestBed.inject(KbqDateTimezoneService).setTimezone('utc');
            await fixture.whenStable();

            expect(host.runs).toBe(1);
        });

        it('should clear the error state when the swapped control is valid', async () => {
            const fixture = createStandaloneComponent(TimepickerWithReassignedControl);
            const host = fixture.componentInstance;

            await fixture.whenStable();

            host.control.setErrors({ invalid: true });
            host.control.markAsTouched();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(host.timepicker().errorState()).toBe(true);

            host.control = new FormControl<DateTime | null>(null);
            fixture.detectChanges();
            await fixture.whenStable();

            expect(host.timepicker().errorState()).toBe(false);
        });

        it('should take the value from an ngModel binding', async () => {
            const fixture = createStandaloneComponent(TimepickerWithNgModel);
            const host = fixture.componentInstance;

            await fixture.whenStable();

            host.model = LATER_TIME;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(host.timepicker().value()?.toMillis()).toBe(LATER_TIME.toMillis());
        });

        it('should follow the control the binding points at, not the one it pointed at', async () => {
            const fixture = createStandaloneComponent(TimepickerWithReassignedControl);
            const host = fixture.componentInstance;
            const first = host.control;

            await fixture.whenStable();

            const second = new FormControl<DateTime | null>(DateTime.fromISO('2024-05-17T12:00:00'));

            host.control = second;
            fixture.detectChanges();
            await fixture.whenStable();

            first.setValue(DateTime.fromISO('2024-05-17T09:00:00'), { emitModelToViewChange: false });

            expect(host.timepicker().value()?.toMillis()).toBe(second.value?.toMillis());

            second.setValue(LATER_TIME, { emitModelToViewChange: false });

            expect(host.timepicker().value()?.toMillis()).toBe(LATER_TIME.toMillis());
        });

        it('should keep the new control value when the old one emits before the next check', async () => {
            const fixture = createStandaloneComponent(TimepickerInFormGroup);
            const host = fixture.componentInstance;
            const adapter = TestBed.inject<DateAdapter<DateTime>>(DateAdapter);

            await fixture.whenStable();

            const previous = host.group.controls.time;

            previous.setValue(DateTime.fromISO('2024-01-01T08:00:00'));
            fixture.detectChanges();
            await fixture.whenStable();

            const next = new FormControl({ value: DateTime.fromISO('2024-05-17T12:00:00'), disabled: true });

            host.group.setControl('time', next);
            previous.setValue(DateTime.fromISO('2024-01-02T08:15:00'));
            fixture.detectChanges();
            await fixture.whenStable();

            const adapted = adapter.deserialize(next.value);

            expect(host.timepicker().value()?.toMillis()).toBe(adapted?.toMillis());
        });
    });
});

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [formControl]="control" />
            <kbq-cleaner />
        </kbq-form-field>
        <kbq-form-field>
            <input kbqTimepicker [value]="value()" />
            <kbq-cleaner />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TimepickerWithCleaner {
    readonly timepickers = viewChildren(KbqTimepicker);

    readonly control = new FormControl<DateTime | null>(DateTime.fromISO('2024-05-17T10:30:00'));
    readonly value = signal<DateTime | null>(DateTime.fromISO('2024-05-17T10:30:00'));
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [formControl]="control" />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TimepickerWithFormControl {
    readonly timepicker = viewChild.required(KbqTimepicker);

    readonly control = new FormControl<DateTime | null>(DateTime.fromISO('2024-05-17T10:30:00'));
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [formControl]="control" />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TimepickerWithFormControlOnBlur {
    readonly timepicker = viewChild.required(KbqTimepicker);

    readonly control = new FormControl<DateTime | null>(DateTime.fromISO('2024-05-17T10:30:00'), { updateOn: 'blur' });
}

/** Caps the runs of an effect that would otherwise loop, so that a regression fails instead of hanging. */
const EFFECT_RUN_LIMIT = 10;

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [formControl]="control" />
        </kbq-form-field>
    `
})
class TimepickerWrittenByEffect {
    readonly timepicker = viewChild.required(KbqTimepicker);

    readonly control = new FormControl<DateTime | null>(null);
    readonly write = signal(false);
    runs = 0;

    constructor() {
        effect(() => {
            if (!this.write() || this.runs === EFFECT_RUN_LIMIT) return;

            this.runs++;
            this.control.setValue(DateTime.fromISO('2024-01-15T10:30:00'));
        });
    }
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker />
        </kbq-form-field>
    `
})
class TimepickerWithoutBindings {
    readonly timepicker = viewChild.required(KbqTimepicker);
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [required]="required" />
        </kbq-form-field>
    `
})
class TimepickerWithRequired {
    required = false;
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [formControl]="control" [format]="timeFormat" [min]="min" [max]="max" />
        </kbq-form-field>
    `
})
class TimepickerSignalInputs {
    readonly timepicker = viewChild.required(KbqTimepicker);

    control = new FormControl<DateTime | null>(null);
    timeFormat: TimeFormats = DEFAULT_TIME_FORMAT;
    min: DateTime | null = null;
    max: DateTime | null = null;
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [formControl]="control" [placeholder]="placeholder()" />
        </kbq-form-field>
    `
})
class TimepickerWithDynamicPlaceholder {
    readonly timepicker = viewChild.required(KbqTimepicker);

    readonly placeholder = signal('чч:мм');
    readonly control = new FormControl<DateTime | null>(null);
}

@Component({
    imports: [KbqLuxonDateModule, KbqFormFieldModule, KbqTimepickerModule, KbqToolTipModule, FormsModule],
    template: `
        <span #first="kbqTooltip" kbqTooltip="first"></span>
        <span #second="kbqTooltip" kbqTooltip="second"></span>

        <kbq-form-field>
            <input
                kbqTimepicker
                [kbqValidationTooltip]="tooltip === 'first' ? first : tooltip === 'second' ? second : undefined"
                [(ngModel)]="value"
            />
        </kbq-form-field>
    `
})
class TimepickerWithValidationTooltip {
    readonly timepicker = viewChild.required(KbqTimepicker);
    readonly tooltips = viewChildren(KbqTooltipTrigger);

    value: DateTime | null = null;
    tooltip: 'first' | 'second' | 'none' = 'first';
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <form [formGroup]="group">
            <kbq-form-field>
                <input kbqTimepicker formControlName="time" />
            </kbq-form-field>
        </form>
    `
})
class TimepickerInFormGroup {
    readonly timepicker = viewChild.required(KbqTimepicker);

    readonly group = new FormGroup({ time: new FormControl<DateTime | null>(null) });
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        @if (shown()) {
            <kbq-form-field>
                <input kbqTimepicker [formControl]="control" />
            </kbq-form-field>
        }
    `
})
class TimepickerInsideConditional {
    readonly timepicker = viewChild.required(KbqTimepicker);

    readonly control = new FormControl<DateTime | null>(null);
    readonly shown = signal(true);
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [formControl]="control" />
        </kbq-form-field>
    `
})
class TimepickerWithReassignedControl {
    readonly timepicker = viewChild.required(KbqTimepicker);

    control = new FormControl<DateTime | null>(null);
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, FormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [(ngModel)]="model" />
        </kbq-form-field>
    `
})
class TimepickerWithNgModel {
    readonly timepicker = viewChild.required(KbqTimepicker);

    model: DateTime | null = null;
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, FormsModule, ReactiveFormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [readonly]="readonly" [(ngModel)]="model" />
            <kbq-cleaner />
        </kbq-form-field>
        <kbq-form-field>
            <input kbqTimepicker [readonly]="readonly" [formControl]="control" />
            <kbq-cleaner />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TimepickerReadonly {
    readonly control = new FormControl<DateTime | null>(DateTime.fromISO('2024-05-17T10:30:00'));
    model: DateTime | null = DateTime.fromISO('2024-05-17T10:30:00');
    readonly = false;
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, KbqLuxonDateModule, FormsModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker readonly [ngModel]="model" />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TimepickerReadonlyAttribute {
    model: DateTime | null = DateTime.fromISO('2024-05-17T10:30:00');
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, KbqLuxonDateModule, FormsModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [attr.readonly]="locked ? '' : null" [ngModel]="model" />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TimepickerReadonlyAttrBinding {
    locked = true;
    model: DateTime | null = DateTime.fromISO('2024-05-17T10:30:00');
}

@Component({
    imports: [KbqFormFieldModule, KbqTimepickerModule, KbqLuxonDateModule, FormsModule],
    template: `
        <kbq-form-field>
            <input kbqTimepicker [ngModel]="model" />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TimepickerReadonlyPlain {
    model: DateTime | null = DateTime.fromISO('2024-05-17T10:30:00');
}
