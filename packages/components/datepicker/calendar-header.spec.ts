import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, inject as inject_1 } from '@angular/core';
import { type ComponentFixture, inject, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { DateTime } from 'luxon';
import { KbqLuxonDateModule, LuxonDateAdapter } from '@koobiq/angular-luxon-adapter/adapter';
import { DateAdapter, ruRULocaleData } from '@koobiq/components/core';
import { KbqSelect } from '@koobiq/components/select';
import { KbqCalendar } from './calendar.component';
import { KbqCalendarHeader } from './calendar-header.component';
import { KbqDatepickerModule } from './datepicker-module';

describe('KbqCalendarHeader', () => {
    let adapter: LuxonDateAdapter;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                KbqLuxonDateModule,
                KbqDatepickerModule,
                StandardCalendar
            ],
            providers: [
                { provide: DateAdapter, useClass: LuxonDateAdapter }
            ]
        }).compileComponents();
    });

    beforeEach(inject([DateAdapter], (d: LuxonDateAdapter) => {
        adapter = d;
    }));

    describe('standard calendar', () => {
        let fixture: ComponentFixture<StandardCalendar>;
        let calendarElement: HTMLElement;
        let prevButton: HTMLElement;
        let nextButton: HTMLElement;
        let calendarInstance: KbqCalendar<DateTime>;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardCalendar);
            fixture.detectChanges();

            const calendarDebugElement = fixture.debugElement.query(By.directive(KbqCalendar));

            calendarElement = calendarDebugElement.nativeElement;
            prevButton = calendarElement.querySelector<HTMLElement>('.kbq-calendar-header__previous-button')!;
            nextButton = calendarElement.querySelector<HTMLElement>('.kbq-calendar-header__next-button')!;

            calendarInstance = calendarDebugElement.componentInstance;
        });

        it('should be in month view with specified month active', () => {
            expect(adapter.format(calendarInstance.activeDate, 'yyyyMMdd')).toEqual('20170131');
        });

        it('should go to next and previous month', () => {
            expect(adapter.format(calendarInstance.activeDate, 'yyyyMMdd')).toEqual('20170131');

            nextButton.click();
            fixture.detectChanges();

            expect(adapter.format(calendarInstance.activeDate, 'yyyyMMdd')).toEqual('20170228');

            prevButton.click();
            fixture.detectChanges();

            expect(adapter.format(calendarInstance.activeDate, 'yyyyMMdd')).toEqual('20170128');
        });
    });

    describe('accessibility', () => {
        let fixture: ComponentFixture<StandardCalendar>;
        let overlayContainerElement: HTMLElement;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardCalendar);
            fixture.detectChanges();
            overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
        });

        const getHeader = (): HTMLElement => fixture.nativeElement.querySelector('kbq-calendar-header');

        it('should name the month and year lists', () => {
            const [month, year] = Array.from(getHeader().querySelectorAll('kbq-select'));
            const monthButton = month.querySelector('[kbq-select-matcher]')!;
            const yearButton = year.querySelector('[kbq-select-matcher]')!;

            // `[tabIndex]="-1"` moves the combobox, and its name, onto the matcher button.
            expect(month.getAttribute('aria-label')).toBeNull();
            expect(year.getAttribute('aria-label')).toBeNull();
            expect(monthButton.getAttribute('role')).toBe('combobox');
            expect(yearButton.getAttribute('role')).toBe('combobox');
            expect(monthButton.getAttribute('aria-label')).toBe(ruRULocaleData.a11y.month);
            expect(yearButton.getAttribute('aria-label')).toBe(ruRULocaleData.a11y.year);
        });

        it('should have no axe violations', async () => {
            await expect(getHeader()).toHaveNoViolations();
        });

        it.each([
            { list: 'month', index: 0 },
            { list: 'year', index: 1 }
        ])(
            'should have no axe violations in the open $list list',
            async ({ index }) => {
                fixture.debugElement.queryAll(By.directive(KbqSelect))[index].componentInstance.open();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                await expect(overlayContainerElement).toHaveNoViolations();
            },
            15_000
        );
    });

    describe('month options', () => {
        const enabledMonths = (fixture: ComponentFixture<KbqCalendarHeader<DateTime>>): number[] => {
            return fixture.componentInstance.monthNames.filter((month) => !month.disabled).map((month) => month.value);
        };

        it('should disable months outside min and max when they fall in the same year', () => {
            const fixture = TestBed.createComponent(KbqCalendarHeader<DateTime>);

            fixture.componentRef.setInput('minDate', adapter.createDate(2024, 2, 10));
            fixture.componentRef.setInput('maxDate', adapter.createDate(2024, 7, 20));
            fixture.componentRef.setInput('activeDate', adapter.createDate(2024, 4, 1));
            fixture.detectChanges();

            expect(enabledMonths(fixture)).toEqual([2, 3, 4, 5, 6, 7]);
        });

        it('should keep each bound when min and max fall in different years', () => {
            const fixture = TestBed.createComponent(KbqCalendarHeader<DateTime>);

            fixture.componentRef.setInput('minDate', adapter.createDate(2023, 2, 10));
            fixture.componentRef.setInput('maxDate', adapter.createDate(2025, 7, 20));
            fixture.componentRef.setInput('activeDate', adapter.createDate(2024, 4, 1));
            fixture.detectChanges();

            expect(enabledMonths(fixture)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);

            fixture.componentRef.setInput('activeDate', adapter.createDate(2023, 5, 1));
            fixture.detectChanges();

            expect(enabledMonths(fixture)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);

            fixture.componentRef.setInput('activeDate', adapter.createDate(2025, 5, 1));
            fixture.detectChanges();

            expect(enabledMonths(fixture)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
        });

        it('should disable every month when the active year falls outside the bounds', () => {
            const fixture = TestBed.createComponent(KbqCalendarHeader<DateTime>);

            fixture.componentRef.setInput('minDate', adapter.createDate(2024, 2, 10));
            fixture.componentRef.setInput('maxDate', adapter.createDate(2024, 7, 20));
            fixture.componentRef.setInput('activeDate', adapter.createDate(2023, 4, 1));
            fixture.detectChanges();

            expect(enabledMonths(fixture)).toEqual([]);

            fixture.componentRef.setInput('activeDate', adapter.createDate(2025, 4, 1));
            fixture.detectChanges();

            expect(enabledMonths(fixture)).toEqual([]);
        });

        it('should re-enable months past the max when the max date binding is lifted', () => {
            const fixture = TestBed.createComponent(KbqCalendarHeader<DateTime>);

            fixture.componentRef.setInput('minDate', adapter.createDate(2024, 2, 10));
            fixture.componentRef.setInput('maxDate', adapter.createDate(2024, 7, 20));
            fixture.componentRef.setInput('activeDate', adapter.createDate(2024, 4, 1));
            fixture.detectChanges();

            expect(enabledMonths(fixture)).toEqual([2, 3, 4, 5, 6, 7]);

            fixture.componentRef.setInput('maxDate', null);
            fixture.detectChanges();

            expect(enabledMonths(fixture)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
        });
    });

    describe('without a DateAdapter', () => {
        it('should say which provider is missing', () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({ imports: [KbqCalendarHeader] });

            expect(() => TestBed.createComponent(KbqCalendarHeader)).toThrow(
                /KbqDatepicker: No provider found for DateAdapter/
            );
        });
    });
});

@Component({
    imports: [KbqLuxonDateModule, KbqDatepickerModule],
    template: `
        <kbq-calendar
            [startAt]="startDate"
            [(selected)]="selected"
            (yearSelected)="selectedYear = $event"
            (monthSelected)="selectedMonth = $event"
        />
    `
})
class StandardCalendar {
    adapter = inject_1<DateAdapter<DateTime>>(DateAdapter);
    selected: DateTime;
    selectedYear: DateTime;
    selectedMonth: DateTime;
    startDate = this.adapter.createDate(2017, 0, 31);
}
