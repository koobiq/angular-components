import { ENTER, ESCAPE } from '@angular/cdk/keycodes';
import { Component, inject, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type AbstractControl, FormControl, ReactiveFormsModule, type ValidatorFn } from '@angular/forms';
import { By } from '@angular/platform-browser';
import type { DateTime } from 'luxon';
import { Subject } from 'rxjs';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import {
    DateAdapter,
    DateFormatter,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    KBQ_DATE_LOCALE,
    KBQ_LOCALE_ID,
    kbqLocaleServiceProvider
} from '@koobiq/components/core';
import { KbqDatepicker } from '@koobiq/components/datepicker';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditDate } from './inline-edit-date';

const NBSP = ' ';

let adapter: DateAdapter<DateTime>;
let formatter: DateFormatter<DateTime>;

const setup = <T>(component: Type<T>): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component, KbqLuxonDateModule],
        providers: [
            kbqLocaleServiceProvider(),
            { provide: KBQ_LOCALE_ID, useValue: 'ru-RU' },
            { provide: DateFormatter, deps: [DateAdapter, KBQ_DATE_LOCALE] }
        ]
    });

    adapter = TestBed.inject(DateAdapter);
    formatter = TestBed.inject(DateFormatter);

    // The month argument is 0-based: 15 June 2026, so a date of 2026 takes the current-year format.
    const today = adapter.createDateTime(2026, 5, 15, 0, 0, 0, 0);

    adapter.today = () => today;

    const fixture = TestBed.createComponent(component);

    fixture.autoDetectChanges();

    return fixture;
};

const view = (fixture: ComponentFixture<unknown>): HTMLElement | null =>
    fixture.nativeElement.querySelector('.kbq-inline-edit-date__text');

const viewText = (fixture: ComponentFixture<unknown>): string => view(fixture)?.textContent?.trim() ?? '';

const placeholderText = (fixture: ComponentFixture<unknown>): string =>
    view(fixture)?.querySelector('[kbqInlineEditPlaceholder]')?.textContent?.trim() ?? '';

const inlineEdit = (fixture: ComponentFixture<unknown>): KbqInlineEdit =>
    fixture.debugElement.query(By.directive(KbqInlineEdit)).componentInstance as KbqInlineEdit;

const openEditMode = async (fixture: ComponentFixture<unknown>): Promise<HTMLInputElement> => {
    fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.click();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();

    const input = document.querySelector<HTMLInputElement>('.cdk-overlay-pane input');

    if (!input) throw new Error('Edit mode did not open an input.');

    return input;
};

const pick = async (fixture: ComponentFixture<unknown>, date: DateTime): Promise<void> => {
    (fixture.debugElement.query(By.directive(KbqDatepicker)).componentInstance as KbqDatepicker<DateTime>).select(date);
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
};

const press = async (fixture: ComponentFixture<unknown>, input: HTMLInputElement, keyCode: number, key: string) => {
    dispatchKeyboardEvent(input, 'keydown', keyCode, input, key);
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
};

describe('KbqInlineEditDate', () => {
    afterEach(() => vi.useRealTimers());

    it('should render a date of the current year without the year', () => {
        const fixture = setup(CurrentYearHost);
        const { value } = fixture.componentInstance.control;

        expect(viewText(fixture)).toBe(formatter.absoluteLongDate(value!));
        expect(viewText(fixture)).toBe(`15${NBSP}июня`);
    });

    it('should render the year of a date of another year', () => {
        const fixture = setup(OtherYearHost);

        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015`);
    });

    it('should render the localized empty label for null', () => {
        const fixture = setup(EmptyHost);

        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should render the placeholder instead of the empty label', () => {
        const fixture = setup(PlaceholderHost);

        expect(placeholderText(fixture)).toBe('Not assigned');
    });

    it('should save a date picked in the calendar', async () => {
        vi.useFakeTimers();

        const fixture = setup(OtherYearHost);
        const input = await openEditMode(fixture);
        const picked = adapter.createDate(2015, 2, 9);

        await pick(fixture, picked);

        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015`);

        await press(fixture, input, ENTER, 'Enter');

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(adapter.compareDate(fixture.componentInstance.control.value!, picked)).toBe(0);
        expect(viewText(fixture)).toBe(`9${NBSP}марта 2015`);
    });

    it('should restore the opened date when escape cancels the draft', async () => {
        vi.useFakeTimers();

        const fixture = setup(OtherYearHost);
        const opened = fixture.componentInstance.control.value;
        const input = await openEditMode(fixture);

        await pick(fixture, adapter.createDate(2015, 2, 9));
        await press(fixture, input, ESCAPE, 'Escape');

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(fixture.componentInstance.control.value).toBe(opened);
        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015`);
    });

    it('should not send the opened day picked back', async () => {
        vi.useFakeTimers();

        const fixture = setup(SaveHandlerHost);
        const input = await openEditMode(fixture);

        // Another day first: the calendar does not emit a day it already holds.
        await pick(fixture, adapter.createDate(2015, 2, 9));
        await pick(fixture, adapter.createDate(2015, 2, 7));

        expect(fixture.componentInstance.control.value).not.toBe(fixture.componentInstance.opened);
        await press(fixture, input, ENTER, 'Enter');

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(fixture.componentInstance.saveHandler).not.toHaveBeenCalled();
    });

    it('should keep the parse check of the datepicker after the form control is set', async () => {
        vi.useFakeTimers();

        const fixture = setup(OtherYearHost);
        const { control } = fixture.componentInstance;
        const written = adapter.createDate(2015, 2, 8);

        // A write from the parent copies its validators again, which must not drop the ones the datepicker added.
        control.setValue(written);
        fixture.detectChanges();

        const input = await openEditMode(fixture);

        input.value = '12.';
        dispatchFakeEvent(input, 'input');
        dispatchFakeEvent(input, 'blur');
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        inlineEdit(fixture).commit();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(inlineEdit(fixture).mode()).toBe('edit');

        await press(fixture, input, ESCAPE, 'Escape');

        expect(control.value).toBe(written);
    });

    it('should drop a validator the form control replaced', async () => {
        vi.useFakeTimers();

        const fixture = setup(ReplacedValidatorHost);
        const { control } = fixture.componentInstance;

        control.setValidators(rejectDay(10));
        control.setValue(adapter.createDate(2015, 2, 7));
        fixture.detectChanges();

        let input = await openEditMode(fixture);

        await pick(fixture, adapter.createDate(2015, 2, 9));
        await press(fixture, input, ENTER, 'Enter');

        expect(inlineEdit(fixture).mode()).toBe('view');

        input = await openEditMode(fixture);
        await pick(fixture, adapter.createDate(2015, 2, 10));
        await press(fixture, input, ENTER, 'Enter');

        expect(inlineEdit(fixture).mode()).toBe('edit');
    });

    it('should send every time with a null compareWith', async () => {
        vi.useFakeTimers();

        const fixture = setup(SendAlwaysHost);
        const input = await openEditMode(fixture);

        await press(fixture, input, ENTER, 'Enter');

        expect(fixture.componentInstance.saveHandler).toHaveBeenCalledTimes(1);
    });
});

@Component({
    selector: 'current-year-inline-edit-date-host',
    imports: [ReactiveFormsModule, KbqInlineEditDate],
    template: `
        <kbq-inline-edit-date [formControl]="control" />
    `
})
class CurrentYearHost {
    readonly control = new FormControl<DateTime | null>(inject(DateAdapter<DateTime>).createDate(2026, 5, 15));
}

@Component({
    selector: 'other-year-inline-edit-date-host',
    imports: [ReactiveFormsModule, KbqInlineEditDate],
    template: `
        <kbq-inline-edit-date [formControl]="control" />
    `
})
class OtherYearHost {
    readonly control = new FormControl<DateTime | null>(inject(DateAdapter<DateTime>).createDate(2015, 2, 7));
}

@Component({
    selector: 'empty-inline-edit-date-host',
    imports: [ReactiveFormsModule, KbqInlineEditDate],
    template: `
        <kbq-inline-edit-date [formControl]="control" />
    `
})
class EmptyHost {
    readonly control = new FormControl<DateTime | null>(null);
}

@Component({
    selector: 'placeholder-inline-edit-date-host',
    imports: [ReactiveFormsModule, KbqInlineEditDate],
    template: `
        <kbq-inline-edit-date placeholder="Not assigned" [formControl]="control" />
    `
})
class PlaceholderHost {
    readonly control = new FormControl<DateTime | null>(null);
}

@Component({
    selector: 'save-handler-inline-edit-date-host',
    imports: [ReactiveFormsModule, KbqInlineEditDate],
    template: `
        <kbq-inline-edit-date [formControl]="control" [saveHandler]="saveHandler" />
    `
})
class SaveHandlerHost {
    readonly opened = inject(DateAdapter<DateTime>).createDate(2015, 2, 7);

    readonly control = new FormControl<DateTime | null>(this.opened);
    readonly request$ = new Subject<void>();
    readonly saveHandler = vi.fn(() => this.request$);
}

@Component({
    selector: 'send-always-inline-edit-date-host',
    imports: [ReactiveFormsModule, KbqInlineEditDate],
    template: `
        <kbq-inline-edit-date [formControl]="control" [saveHandler]="saveHandler" [compareWith]="null" />
    `
})
class SendAlwaysHost {
    readonly control = new FormControl<DateTime | null>(inject(DateAdapter<DateTime>).createDate(2015, 2, 7));
    readonly request$ = new Subject<void>();
    readonly saveHandler = vi.fn(() => this.request$);
}

const rejectDay =
    (day: number): ValidatorFn =>
    (control: AbstractControl<DateTime | null>) =>
        control.value?.day === day ? { rejected: true } : null;

@Component({
    selector: 'replaced-validator-inline-edit-date-host',
    imports: [ReactiveFormsModule, KbqInlineEditDate],
    template: `
        <kbq-inline-edit-date [formControl]="control" />
    `
})
class ReplacedValidatorHost {
    readonly control = new FormControl<DateTime | null>(
        inject(DateAdapter<DateTime>).createDate(2015, 2, 7),
        rejectDay(9)
    );
}
