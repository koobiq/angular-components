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
    KBQ_DATE_LOCALE,
    KBQ_LOCALE_ID,
    kbqLocaleServiceProvider
} from '@koobiq/components/core';
import { KbqDatetime } from '@koobiq/components/datetime';
import { KbqFormField } from '@koobiq/components/form-field';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditDatetimeControl } from './inline-edit-datetime-control';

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

const viewText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('.kbq-inline-edit-datetime__text')?.textContent?.trim() ?? '';

const placeholderText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('[kbqInlineEditPlaceholder]')?.textContent?.trim() ?? '';

const inlineEdit = (fixture: ComponentFixture<unknown>): KbqInlineEdit =>
    fixture.debugElement.query(By.directive(KbqInlineEdit)).componentInstance as KbqInlineEdit;

const openEditMode = async (fixture: ComponentFixture<unknown>): Promise<void> => {
    fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.click();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
};

const datetimeFieldImports = [
    ReactiveFormsModule,
    KbqFormField,
    KbqDatetime,
    KbqInlineEdit,
    KbqInlineEditDatetimeControl
] as const;

describe('KbqInlineEditDatetimeControl', () => {
    afterEach(() => vi.useRealTimers());

    it('should render the localized empty label for null', () => {
        const fixture = setup(EmptyHost);

        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should render a formatted date and time for a filled value', () => {
        const fixture = setup(ValueHost);
        const value = fixture.componentInstance.control.value!;

        expect(viewText(fixture)).toBe(formatter.absoluteLongDateTime(value));
        expect(viewText(fixture)).toBe(`7${NBSP}марта 2015, 09:05`);
    });

    it('should restore the control when rollback follows a failed save', async () => {
        vi.useFakeTimers();

        const fixture = setup(SaveHandlerHost);
        const saved = fixture.componentInstance.control.value!;
        const next = adapter.createDateTime(2015, 2, 7, 14, 30, 0, 0);

        await openEditMode(fixture);
        fixture.componentInstance.control.setValue(next);
        fixture.detectChanges();

        inlineEdit(fixture).commit();
        fixture.detectChanges();

        fixture.componentInstance.request$.error(new Error('Server error'));
        fixture.detectChanges();

        expect(viewText(fixture)).toBe(formatter.absoluteLongDateTime(next));

        inlineEdit(fixture).rollback();
        fixture.detectChanges();

        expect(fixture.componentInstance.control.value).toEqual(saved);
        expect(viewText(fixture)).toBe(formatter.absoluteLongDateTime(saved));
    });
});

@Component({
    imports: [...datetimeFieldImports],
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-datetime kbqInlineEditDatetime [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class EmptyHost {
    readonly control = new FormControl<DateTime | null>(null);
}

@Component({
    imports: [...datetimeFieldImports],
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-datetime kbqInlineEditDatetime [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class ValueHost {
    readonly control = new FormControl<DateTime | null>(
        inject(DateAdapter<DateTime>).createDateTime(2015, 2, 7, 9, 5, 0, 0)
    );
}

@Component({
    imports: [...datetimeFieldImports],
    template: `
        <kbq-inline-edit [saveHandler]="saveHandler">
            <kbq-form-field>
                <kbq-datetime kbqInlineEditDatetime [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class SaveHandlerHost {
    readonly control = new FormControl<DateTime | null>(
        inject(DateAdapter<DateTime>).createDateTime(2015, 2, 7, 9, 5, 0, 0)
    );
    readonly request$ = new Subject<void>();

    readonly saveHandler = () => this.request$;
}
