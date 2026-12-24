import {
    type AfterContentInit,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    inject,
    input,
    type OnChanges,
    output,
    type SimpleChanges,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type DateAdapter, KbqDateTimezoneService, KbqTestId } from '@koobiq/components/core';
import { KbqCalendarBody, KbqCalendarCell, type KbqCalendarCellCssClasses } from './calendar-body.component';
import { injectRequiredDateAdapter } from './datepicker-errors';

const DAYS_PER_WEEK = 7;

/**
 * An internal component used to display a single month in the datepicker.
 *
 * @docs-private
 */
@Component({
    selector: 'kbq-month-view',
    imports: [
        KbqCalendarBody,
        KbqTestId
    ],
    templateUrl: './month-view.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    exportAs: 'kbqMonthView'
})
export class KbqMonthView<D> implements AfterContentInit, OnChanges {
    private changeDetectorRef = inject(ChangeDetectorRef);
    private readonly timezoneService = inject(KbqDateTimezoneService);

    /** @docs-private */
    readonly activeDateInput = input<D | undefined>(undefined, { alias: 'activeDate' });

    /** @docs-private */
    readonly selectedInput = input<D | null | undefined>(undefined, { alias: 'selected' });

    /** The minimum selectable date. */
    readonly minDate = input<D | null>(undefined!);

    /** The maximum selectable date. */
    readonly maxDate = input<D | null>(undefined!);

    /** Function used to filter which dates are selectable. */
    readonly dateFilter = input<(date: D) => boolean>(undefined!);

    /** Function that can be used to add custom CSS classes to dates. */
    readonly dateClass = input<(date: D) => KbqCalendarCellCssClasses>(undefined!);

    /** Emits when a new date is selected. */
    readonly selectedChange = output<D>();

    /** Emits when any date is selected. */
    readonly userSelection = output<void>();

    /** Emits when any date is activated. */
    readonly activeDateChange = output<D>();

    /** The body of calendar table */
    readonly kbqCalendarBody = viewChild.required(KbqCalendarBody);

    private _activeDate: D;
    private _selected: D | null = null;

    adapter: DateAdapter<D> = injectRequiredDateAdapter<D>();

    /** Grid of calendar cells representing the dates of the month. Defaults to `[]`. */
    weeks: KbqCalendarCell[][] = [];

    /** The number of blank cells in the first row before the 1st of the month. Defaults to `0`. */
    firstWeekOffset = 0;

    /**
     * The date of the month that the currently selected Date falls on.
     * Null if the currently selected Date is in another month.
     */
    selectedDate: number | null = null;

    /** The date of the month that today falls on. Null if today is in another month. */
    todayDate: number | null = null;

    /** The names of the weekdays. */
    weekdays: { long: string; narrow: string }[];

    /**
     * The date to display in this month view (everything other than the month and year is ignored).
     */
    get activeDate(): D {
        return this._activeDate;
    }

    set activeDate(value: D) {
        const oldValue = this._activeDate;

        this._activeDate = value;

        if (!this.hasSameMonthAndYear(oldValue, value)) {
            this.init();
        }
    }

    /** The currently selected date. */
    get selected(): D | null {
        return this._selected;
    }

    set selected(value: D | null) {
        this._selected = value;
        this.selectedDate = this.getDateInCurrentMonth(this._selected);
    }

    constructor() {
        const firstDayOfWeek = this.adapter.getFirstDayOfWeek();
        const narrowWeekdays = this.adapter.getDayOfWeekNames('short');
        const longWeekdays = this.adapter.getDayOfWeekNames('long');

        // Rotate the labels for days of the week based on the configured first day of the week.
        const weekdays = longWeekdays.map((long, i) => {
            return { long, narrow: narrowWeekdays[i]! };
        });

        this.weekdays = weekdays.slice(firstDayOfWeek).concat(weekdays.slice(0, firstDayOfWeek));

        this._activeDate = this.adapter.today();

        this.timezoneService.changes.pipe(takeUntilDestroyed()).subscribe(() => {
            // `todayDate` and the cell dates are resolved once, in `init()`, against the zone that was
            // active then; a new one can move which cell is today.
            this.init();
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        if (changes['selectedInput']) {
            const selected = this.selectedInput();

            if (selected !== undefined) this.selected = selected;
        }

        if (changes['activeDateInput']) {
            const activeDate = this.activeDateInput();

            if (activeDate !== undefined) this.activeDate = activeDate;
        }
    }

    ngAfterContentInit() {
        this.init();
    }

    /** Handles when a new date is selected. */
    dateSelected(date: number) {
        if (this.selectedDate !== date) {
            const selectedYear = this.adapter.getYear(this.activeDate);
            const selectedMonth = this.adapter.getMonth(this.activeDate);
            const selectedDate = this.adapter.createDate(selectedYear, selectedMonth, date);

            this.selectedChange.emit(selectedDate);
        }

        this.userSelection.emit();
    }

    /** Initializes this month view. */
    init() {
        this.selectedDate = this.getDateInCurrentMonth(this.selected);
        this.todayDate = this.getDateInCurrentMonth(this.adapter.today());

        const firstOfMonth = this.adapter.createDate(
            this.adapter.getYear(this.activeDate),
            this.adapter.getMonth(this.activeDate)
        );

        this.firstWeekOffset =
            (DAYS_PER_WEEK + this.adapter.getDayOfWeek(firstOfMonth) - this.adapter.getFirstDayOfWeek()) %
            DAYS_PER_WEEK;

        this.createWeekCells();
        this.changeDetectorRef.markForCheck();
    }

    /** Creates KbqCalendarCells for the dates in this month. */
    private createWeekCells() {
        const daysInMonth = this.adapter.getNumDaysInMonth(this.activeDate);
        const dateNames = this.adapter.getDateNames();

        let week: KbqCalendarCell[] = [];

        this.weeks = [week];

        for (let i = 0, cell = this.firstWeekOffset; i < daysInMonth; i++, cell++) {
            if (cell === DAYS_PER_WEEK) {
                week = [];
                this.weeks.push(week);
                cell = 0;
            }

            const date = this.adapter.createDate(
                this.adapter.getYear(this.activeDate),
                this.adapter.getMonth(this.activeDate),
                i + 1
            );
            const enabled = this.shouldEnableDate(date);
            const dateClass = this.dateClass();
            const cellClasses = dateClass ? dateClass(date) : undefined;

            week.push(new KbqCalendarCell(i + 1, dateNames[i]!, enabled, cellClasses));
        }
    }

    /** Date filter for the month */
    private shouldEnableDate(date: D): boolean {
        const dateFilter = this.dateFilter();
        const minDate = this.minDate();
        const maxDate = this.maxDate();

        return (
            !!date &&
            (!dateFilter || dateFilter(date)) &&
            (!minDate || this.adapter.compareDate(date, minDate) >= 0) &&
            (!maxDate || this.adapter.compareDate(date, maxDate) <= 0)
        );
    }

    /**
     * Gets the date in this month that the given Date falls on.
     * Returns null if the given Date is in another month.
     */
    private getDateInCurrentMonth(date: D | null): number | null {
        return date && this.hasSameMonthAndYear(date, this.activeDate) ? this.adapter.getDate(date) : null;
    }

    /** Checks whether the 2 dates are non-null and fall within the same month of the same year. */
    private hasSameMonthAndYear(d1: D | null, d2: D | null): boolean {
        return !!(
            d1 &&
            d2 &&
            this.adapter.getMonth(d1) === this.adapter.getMonth(d2) &&
            this.adapter.getYear(d1) === this.adapter.getYear(d2)
        );
    }
}
