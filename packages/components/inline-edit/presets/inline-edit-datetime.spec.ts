import { ENTER, ESCAPE } from '@angular/cdk/keycodes';
import { Component, inject, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import type { DateTime } from 'luxon';
import { Subject } from 'rxjs';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import {
    DateAdapter,
    DateFormatter,
    dispatchKeyboardEvent,
    KBQ_DATE_LOCALE,
    KBQ_LOCALE_ID,
    kbqLocaleServiceProvider
} from '@koobiq/components/core';
import { KbqDatepicker } from '@koobiq/components/datepicker';
import { KbqTimepicker } from '@koobiq/components/timepicker';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditDateTime } from './inline-edit-datetime';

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

    // The month argument is 0-based: 15 June 2026, so the year of a date of 2015 is rendered.
    const today = adapter.createDateTime(2026, 5, 15, 0, 0, 0, 0);

    adapter.today = () => today;

    const fixture = TestBed.createComponent(component);

    fixture.autoDetectChanges();

    return fixture;
};

const view = (fixture: ComponentFixture<unknown>): HTMLElement | null =>
    fixture.nativeElement.querySelector('.kbq-inline-edit-datetime__text');

const viewText = (fixture: ComponentFixture<unknown>): string => view(fixture)?.textContent?.trim() ?? '';

const placeholderText = (fixture: ComponentFixture<unknown>): string =>
    view(fixture)?.querySelector('[kbqInlineEditPlaceholder]')?.textContent?.trim() ?? '';

const inlineEdit = (fixture: ComponentFixture<unknown>): KbqInlineEdit =>
    fixture.debugElement.query(By.directive(KbqInlineEdit)).componentInstance as KbqInlineEdit;

const settle = async (fixture: ComponentFixture<unknown>): Promise<void> => {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(10);
    fixture.detectChanges();
};

const panelInput = (part: 'date' | 'time'): HTMLInputElement => {
    const input = document.querySelector<HTMLInputElement>(
        `.kbq-inline-edit__panel .kbq-inline-edit-datetime__${part} input`
    );

    if (!input) throw new Error(`Edit mode did not open the ${part} part.`);

    return input;
};

const openEditMode = async (fixture: ComponentFixture<unknown>): Promise<void> => {
    fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.click();
    await settle(fixture);
};

/** Replaces the text of the time part and lets it parse, as the timepicker does after a key. */
const typeTime = async (fixture: ComponentFixture<unknown>, text: string): Promise<void> => {
    const timepicker = fixture.debugElement.query(By.directive(KbqTimepicker)).injector.get(KbqTimepicker);

    panelInput('time').value = text;
    timepicker.onInput();
    await settle(fixture);
};

const pickDay = async (fixture: ComponentFixture<unknown>, date: DateTime): Promise<void> => {
    (fixture.debugElement.query(By.directive(KbqDatepicker)).componentInstance as KbqDatepicker<DateTime>).select(date);
    await settle(fixture);
};

const press = async (fixture: ComponentFixture<unknown>, keyCode: number, key: string): Promise<void> => {
    const input = panelInput('time');

    dispatchKeyboardEvent(input, 'keydown', keyCode, input, key);
    await settle(fixture);
};

describe('KbqInlineEditDateTime', () => {
    afterEach(() => vi.useRealTimers());

    it('should render the date and the time of the value', () => {
        const fixture = setup(ValueHost);
        const { value } = fixture.componentInstance.control;

        expect(viewText(fixture)).toBe(formatter.absoluteLongDateTime(value!));
        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015, 09:05`);
    });

    it('should render the localized empty label for null', () => {
        const fixture = setup(EmptyHost);

        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should render the placeholder instead of the empty label', () => {
        const fixture = setup(PlaceholderHost);

        expect(placeholderText(fixture)).toBe('Not assigned');
    });

    it('should open with the focus in the date part', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(ValueHost);

        await openEditMode(fixture);

        expect(document.activeElement).toBe(panelInput('date'));
    });

    it('should stay in edit mode and keep the value when the time is cleared', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(ValueHost);
        const { control, opened } = fixture.componentInstance;
        const changes = vi.fn();

        control.valueChanges.subscribe(changes);

        await openEditMode(fixture);
        await typeTime(fixture, '');
        await press(fixture, ENTER, 'Enter');

        expect(panelInput('time').value).toBe('');
        expect(inlineEdit(fixture).mode()).toBe('edit');
        expect(control.value).toBe(opened);
        expect(changes).not.toHaveBeenCalled();
        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015, 09:05`);
    });

    it('should read the opened value while a part is empty and the combined one once both are filled', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(ValueHost);
        const { control, opened } = fixture.componentInstance;
        const read = () => inlineEdit(fixture).getValueHandler()?.();

        await openEditMode(fixture);
        await typeTime(fixture, '');

        expect(adapter.compareDateTime(read(), opened)).toBe(0);

        await typeTime(fixture, '14:30');

        expect(adapter.compareDateTime(read(), control.value!)).toBe(0);
        expect(adapter.getHours(control.value!)).toBe(14);
    });

    it('should save on enter in the time part', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(ValueHost);

        await openEditMode(fixture);
        panelInput('time').focus();
        await press(fixture, ENTER, 'Enter');

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(fixture.componentInstance.saved).toHaveBeenCalledTimes(1);
    });

    it('should save the combined value once both parts are filled', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(ValueHost);
        const { control } = fixture.componentInstance;

        await openEditMode(fixture);
        await typeTime(fixture, '');
        await typeTime(fixture, '14:30');
        await press(fixture, ENTER, 'Enter');

        const value = control.value!;

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(adapter.getHours(value)).toBe(14);
        expect(adapter.getMinutes(value)).toBe(30);
        expect(adapter.compareDate(value, adapter.createDate(2015, 2, 7))).toBe(0);
        expect(viewText(fixture)).toBe(formatter.absoluteLongDateTime(value));
        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015, 14:30`);
    });

    it('should restore the opened value when escape cancels a half-filled draft', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(ValueHost);
        const { control, opened } = fixture.componentInstance;

        await openEditMode(fixture);
        await typeTime(fixture, '');

        const time = panelInput('time');

        await press(fixture, ESCAPE, 'Escape');

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(adapter.compareDateTime(control.value!, opened)).toBe(0);
        expect(time.value).toBe('09:05');
        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015, 09:05`);
    });

    it('should hand null back to the form control when escape cancels a value entered into an empty field', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(EmptyHost);
        const { control } = fixture.componentInstance;

        await openEditMode(fixture);
        await pickDay(fixture, adapter.createDate(2015, 2, 7));

        expect(control.value).toBeNull();

        await typeTime(fixture, '14:30');

        expect(control.value).not.toBeNull();

        await press(fixture, ESCAPE, 'Escape');

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(control.value).toBeNull();
        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should not send the opened date and time typed again', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(SaveHandlerHost);
        const { control, opened, saveHandler } = fixture.componentInstance;

        await openEditMode(fixture);
        await typeTime(fixture, '');
        await typeTime(fixture, '09:05');
        await press(fixture, ENTER, 'Enter');

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(saveHandler).not.toHaveBeenCalled();
        expect(control.value).toBe(opened);
    });
});

@Component({
    selector: 'value-inline-edit-datetime-host',
    imports: [ReactiveFormsModule, KbqInlineEditDateTime],
    template: `
        <kbq-inline-edit-datetime [formControl]="control" (saved)="saved()" />
    `
})
class ValueHost {
    readonly opened = inject(DateAdapter<DateTime>).createDateTime(2015, 2, 7, 9, 5, 3, 45);

    readonly control = new FormControl<DateTime | null>(this.opened);
    readonly saved = vi.fn();
}

@Component({
    selector: 'empty-inline-edit-datetime-host',
    imports: [ReactiveFormsModule, KbqInlineEditDateTime],
    template: `
        <kbq-inline-edit-datetime [formControl]="control" />
    `
})
class EmptyHost {
    readonly control = new FormControl<DateTime | null>(null);
}

@Component({
    selector: 'placeholder-inline-edit-datetime-host',
    imports: [ReactiveFormsModule, KbqInlineEditDateTime],
    template: `
        <kbq-inline-edit-datetime placeholder="Not assigned" [formControl]="control" />
    `
})
class PlaceholderHost {
    readonly control = new FormControl<DateTime | null>(null);
}

@Component({
    selector: 'save-handler-inline-edit-datetime-host',
    imports: [ReactiveFormsModule, KbqInlineEditDateTime],
    template: `
        <kbq-inline-edit-datetime [formControl]="control" [saveHandler]="saveHandler" />
    `
})
class SaveHandlerHost {
    // Whole minutes: a time typed into the time part carries no seconds.
    readonly opened = inject(DateAdapter<DateTime>).createDateTime(2015, 2, 7, 9, 5, 0, 0);

    readonly control = new FormControl<DateTime | null>(this.opened);
    readonly request$ = new Subject<void>();
    readonly saveHandler = vi.fn(() => this.request$);
}
