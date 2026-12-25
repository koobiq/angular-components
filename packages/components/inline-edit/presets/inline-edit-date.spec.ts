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
import { KbqDatepickerModule } from '@koobiq/components/datepicker';
import { KbqFormField, KbqSuffix } from '@koobiq/components/form-field';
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

const dateFieldImports = [
    ReactiveFormsModule,
    KbqFormField,
    KbqSuffix,
    KbqDatepickerModule,
    KbqInlineEdit,
    KbqInlineEditDate
] as const;

const dateFieldTemplate = (control: 'formControl' | 'formControlName', extra = '') => `
    <kbq-inline-edit>
        <kbq-form-field>
            <input
                kbqInlineEditDate
                ${extra}
                ${control === 'formControl' ? '[formControl]="control"' : 'formControlName="day"'}
                [kbqDatepicker]="picker"
            />
            <kbq-datepicker-toggle-icon kbqSuffix [for]="picker" />
            <kbq-datepicker #picker />
        </kbq-form-field>
    </kbq-inline-edit>
`;

describe('KbqInlineEditDate', () => {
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

    it('should follow the control value in view mode while idle', () => {
        const fixture = setup(OtherYearHost);
        const next = adapter.createDate(2026, 5, 20);

        fixture.componentInstance.control.setValue(next);
        fixture.detectChanges();

        expect(viewText(fixture)).toBe(`20${NBSP}июня`);
        expect(adapter.compareDate(fixture.componentInstance.control.value!, next)).toBe(0);
    });
});

@Component({
    imports: [...dateFieldImports],
    template: dateFieldTemplate('formControl')
})
class CurrentYearHost {
    readonly control = new FormControl<DateTime | null>(inject(DateAdapter<DateTime>).createDate(2026, 5, 15));
}

@Component({
    imports: [...dateFieldImports],
    template: dateFieldTemplate('formControl')
})
class OtherYearHost {
    readonly control = new FormControl<DateTime | null>(inject(DateAdapter<DateTime>).createDate(2015, 2, 7));
}

@Component({
    imports: [...dateFieldImports],
    template: dateFieldTemplate('formControl')
})
class EmptyHost {
    readonly control = new FormControl<DateTime | null>(null);
}

@Component({
    imports: [...dateFieldImports],
    template: dateFieldTemplate('formControl', 'placeholder="Not assigned"')
})
class PlaceholderHost {
    readonly control = new FormControl<DateTime | null>(null);
}
