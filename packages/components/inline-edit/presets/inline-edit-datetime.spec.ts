import { ENTER, ESCAPE } from '@angular/cdk/keycodes';
import { Component, inject, type Provider, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import type { DateTime } from 'luxon';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import {
    DateAdapter,
    DateFormatter,
    dispatchKeyboardEvent,
    KBQ_DATE_LOCALE,
    KBQ_LOCALE_ID,
    kbqLocaleServiceProvider
} from '@koobiq/components/core';
import { KbqDatepickerModule } from '@koobiq/components/datepicker';
import { KbqFormField, KbqSuffix } from '@koobiq/components/form-field';
import { KbqTimepicker } from '@koobiq/components/timepicker';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditDateTime } from './inline-edit-datetime';

const NBSP = ' ';

let adapter: DateAdapter<DateTime>;
let formatter: DateFormatter<DateTime>;

const setup = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component, KbqLuxonDateModule],
        providers: [
            kbqLocaleServiceProvider(),
            { provide: KBQ_LOCALE_ID, useValue: 'ru-RU' },
            { provide: DateFormatter, deps: [DateAdapter, KBQ_DATE_LOCALE] },
            ...providers
        ]
    });

    adapter = TestBed.inject(DateAdapter);
    formatter = TestBed.inject(DateFormatter);

    const today = adapter.createDateTime(2026, 5, 15, 0, 0, 0, 0);

    adapter.today = () => today;

    const fixture = TestBed.createComponent(component);

    fixture.autoDetectChanges();

    return fixture;
};

const viewText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('.kbq-inline-edit-datetime__text')?.textContent?.trim() ?? '';

const placeholderText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('[kbqInlineEditPlaceholder]')?.textContent?.trim() ?? '';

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

const typeTime = async (fixture: ComponentFixture<unknown>, text: string): Promise<void> => {
    const timepicker = fixture.debugElement.query(By.directive(KbqTimepicker)).injector.get(KbqTimepicker);

    panelInput('time').value = text;
    timepicker.onInput();
    await settle(fixture);
};

const pressEnter = async (fixture: ComponentFixture<unknown>, part: 'date' | 'time' = 'time'): Promise<void> => {
    const input = panelInput(part);

    dispatchKeyboardEvent(input, 'keydown', ENTER, input, 'Enter');
    await settle(fixture);
};

describe('KbqInlineEditDateTime', () => {
    afterEach(() => vi.useRealTimers());

    it('should render the date and the time when both parts are set', () => {
        const fixture = setup(ValueHost);
        const value = adapter.createDateTime(2015, 2, 7, 9, 5, 3, 45);

        expect(viewText(fixture)).toBe(formatter.absoluteLongDateTime(value));
        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015, 09:05`);
    });

    it('should render the localized empty label when both parts are empty', () => {
        expect(placeholderText(setup(EmptyHost))).toBe('Не заполнено');
    });

    it('should render the localized empty label when only one part is set', () => {
        expect(placeholderText(setup(PartialHost))).toBe('Не заполнено');
    });

    it('should stay in edit mode when a part is cleared', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(ValueHost);

        await openEditMode(fixture);
        await typeTime(fixture, '');
        await pressEnter(fixture);

        expect(inlineEdit(fixture).mode()).toBe('edit');
        expect(panelInput('time').value).toBe('');
        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015, 09:05`);
    });

    it('should update the view after both parts are valid and enter is pressed', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(ValueHost);

        await openEditMode(fixture);
        await typeTime(fixture, '');
        await typeTime(fixture, '14:30');
        await pressEnter(fixture);

        const value = adapter.createDateTime(2015, 2, 7, 14, 30, 3, 45);

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(viewText(fixture)).toBe(formatter.absoluteLongDateTime(value));
        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015, 14:30`);
    });

    it('should restore both pickers and the view on escape', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        const fixture = setup(ValueHost);

        await openEditMode(fixture);
        await typeTime(fixture, '14:30');

        const time = panelInput('time');

        dispatchKeyboardEvent(time, 'keydown', ESCAPE, time, 'Escape');
        await settle(fixture);

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(fixture.componentInstance.form.controls.time.value?.hour).toBe(9);
        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015, 09:05`);
    });
});

@Component({
    imports: [
        ReactiveFormsModule,
        KbqInlineEdit,
        KbqInlineEditDateTime,
        KbqFormField,
        KbqSuffix,
        KbqDatepickerModule,
        KbqTimepicker
    ],
    template: `
        <form [formGroup]="form">
            <kbq-inline-edit>
                <ng-container kbqInlineEditDateTime>
                    <kbq-form-field class="kbq-inline-edit-datetime__date">
                        <input formControlName="date" [kbqDatepicker]="picker" />
                        <kbq-datepicker-toggle-icon kbqSuffix [for]="picker" />
                        <kbq-datepicker #picker />
                    </kbq-form-field>
                    <kbq-form-field class="kbq-inline-edit-datetime__time">
                        <input kbqTimepicker formControlName="time" />
                    </kbq-form-field>
                </ng-container>
            </kbq-inline-edit>
        </form>
    `
})
class ValueHost {
    private readonly opened = inject(DateAdapter<DateTime>).createDateTime(2015, 2, 7, 9, 5, 3, 45);

    readonly form = new FormGroup({
        date: new FormControl<DateTime | null>(this.opened),
        time: new FormControl<DateTime | null>(this.opened)
    });
}

@Component({
    imports: [
        ReactiveFormsModule,
        KbqInlineEdit,
        KbqInlineEditDateTime,
        KbqFormField,
        KbqSuffix,
        KbqDatepickerModule,
        KbqTimepicker
    ],
    template: `
        <form [formGroup]="form">
            <kbq-inline-edit>
                <ng-container kbqInlineEditDateTime>
                    <kbq-form-field class="kbq-inline-edit-datetime__date">
                        <input formControlName="date" [kbqDatepicker]="picker" />
                        <kbq-datepicker-toggle-icon kbqSuffix [for]="picker" />
                        <kbq-datepicker #picker />
                    </kbq-form-field>
                    <kbq-form-field class="kbq-inline-edit-datetime__time">
                        <input kbqTimepicker formControlName="time" />
                    </kbq-form-field>
                </ng-container>
            </kbq-inline-edit>
        </form>
    `
})
class EmptyHost {
    readonly form = new FormGroup({
        date: new FormControl<DateTime | null>(null),
        time: new FormControl<DateTime | null>(null)
    });
}

@Component({
    imports: [
        ReactiveFormsModule,
        KbqInlineEdit,
        KbqInlineEditDateTime,
        KbqFormField,
        KbqSuffix,
        KbqDatepickerModule,
        KbqTimepicker
    ],
    template: `
        <form [formGroup]="form">
            <kbq-inline-edit>
                <ng-container kbqInlineEditDateTime>
                    <kbq-form-field class="kbq-inline-edit-datetime__date">
                        <input formControlName="date" [kbqDatepicker]="picker" />
                        <kbq-datepicker-toggle-icon kbqSuffix [for]="picker" />
                        <kbq-datepicker #picker />
                    </kbq-form-field>
                    <kbq-form-field class="kbq-inline-edit-datetime__time">
                        <input kbqTimepicker formControlName="time" />
                    </kbq-form-field>
                </ng-container>
            </kbq-inline-edit>
        </form>
    `
})
class PartialHost {
    private readonly dateValue = inject(DateAdapter<DateTime>).createDateTime(2015, 2, 7, 0, 0, 0, 0);

    readonly form = new FormGroup({
        date: new FormControl<DateTime | null>(this.dateValue),
        time: new FormControl<DateTime | null>(null)
    });
}
