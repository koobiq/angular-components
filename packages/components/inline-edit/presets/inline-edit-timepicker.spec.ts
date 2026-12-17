import { Component, inject, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import type { DateTime } from 'luxon';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import {
    DateAdapter,
    DateFormatter,
    KBQ_DATE_LOCALE,
    KBQ_LOCALE_ID,
    kbqLocaleServiceProvider
} from '@koobiq/components/core';
import { KbqFormField } from '@koobiq/components/form-field';
import { DEFAULT_TIME_FORMAT, KbqTimepickerModule } from '@koobiq/components/timepicker';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditTimepicker } from './inline-edit-timepicker';

let adapter: DateAdapter<DateTime>;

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

    const today = adapter.createDateTime(2026, 5, 15, 0, 0, 0, 0);

    adapter.today = () => today;

    const fixture = TestBed.createComponent(component);

    fixture.autoDetectChanges();

    return fixture;
};

const viewText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('.kbq-inline-edit-timepicker__text')?.textContent?.trim() ?? '';

const placeholderText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('[kbqInlineEditPlaceholder]')?.textContent?.trim() ?? '';

const timeFieldImports = [
    ReactiveFormsModule,
    KbqFormField,
    KbqTimepickerModule,
    KbqInlineEdit,
    KbqInlineEditTimepicker
] as const;

const timeFieldTemplate = (control: 'formControl' | 'formControlName') => `
    <kbq-inline-edit>
        <kbq-form-field>
            <input kbqTimepicker kbqInlineEditTimepicker ${control === 'formControl' ? '[formControl]="control"' : 'formControlName="time"'} />
        </kbq-form-field>
    </kbq-inline-edit>
`;

describe('KbqInlineEditTimepicker', () => {
    it('should render the localized empty label for null', () => {
        const fixture = setup(EmptyHost);

        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should render the time in the default timepicker format', () => {
        const fixture = setup(ValueHost);
        const value = fixture.componentInstance.control.value!;

        expect(viewText(fixture)).toBe(adapter.format(value, DEFAULT_TIME_FORMAT));
        expect(viewText(fixture)).toBe('14:30');
    });
});

@Component({
    imports: [...timeFieldImports],
    template: timeFieldTemplate('formControl')
})
class EmptyHost {
    readonly control = new FormControl<DateTime | null>(null);
}

@Component({
    imports: [...timeFieldImports],
    template: timeFieldTemplate('formControl')
})
class ValueHost {
    readonly control = new FormControl<DateTime | null>(
        inject(DateAdapter<DateTime>).createDateTime(2026, 5, 15, 14, 30, 0, 0)
    );
}
