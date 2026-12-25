import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { KBQ_LOCALE_ID, kbqLocaleServiceProvider } from '@koobiq/components/core';
import { KbqFormField } from '@koobiq/components/form-field';
import { KbqTimezoneModule, type KbqTimezoneZone, offsetFormatter } from '@koobiq/components/timezone';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditTimezone } from './inline-edit-timezone';

const testZone: KbqTimezoneZone = {
    id: 'Europe/city1',
    offset: '-02:00:00',
    city: 'city1',
    countryCode: 'ru',
    countryName: 'Russia',
    cities: 'city4, city5'
};

const setup = <T>(component: Type<T>, localeId = 'ru-RU'): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component],
        providers: [kbqLocaleServiceProvider(), { provide: KBQ_LOCALE_ID, useValue: localeId }]
    });

    const fixture = TestBed.createComponent(component);

    fixture.autoDetectChanges();

    return fixture;
};

const viewText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('.kbq-inline-edit-timezone__text')?.textContent?.trim() ?? '';

const placeholderText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('[kbqInlineEditPlaceholder]')?.textContent?.trim() ?? '';

const timezoneImports = [
    ReactiveFormsModule,
    KbqFormField,
    KbqTimezoneModule,
    KbqInlineEdit,
    KbqInlineEditTimezone
];

describe('KbqInlineEditTimezone', () => {
    it('should show the localized empty label for null', () => {
        const fixture = setup(EmptyHost);

        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should show the label of the initial value before any click', () => {
        const fixture = setup(SelectedHost);
        const expected = `${offsetFormatter(testZone.offset!)} ${testZone.city}, ${testZone.cities}`;

        expect(viewText(fixture)).toBe(expected);
    });
});

@Component({
    imports: timezoneImports,
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-timezone-select kbqInlineEditTimezone [formControl]="control">
                    <kbq-timezone-option [value]="zone.id" [timezone]="zone" />
                </kbq-timezone-select>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class EmptyHost {
    readonly zone = testZone;
    readonly control = new FormControl<string | null>(null);
}

@Component({
    imports: timezoneImports,
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-timezone-select kbqInlineEditTimezone [formControl]="control">
                    <kbq-timezone-option [value]="zone.id" [timezone]="zone" />
                </kbq-timezone-select>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class SelectedHost {
    readonly zone = testZone;
    readonly control = new FormControl<string | null>(testZone.id);
}
