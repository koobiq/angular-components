import { inject, InjectionToken, LOCALE_ID } from '@angular/core';
import type { Observable } from 'rxjs';
import { DateAdapter as BaseDateAdapter } from '@koobiq/date-adapter';

/** InjectionToken for datepicker that can be used to override default locale code. */
export const KBQ_DATE_LOCALE = new InjectionToken<string>('KBQ_DATE_LOCALE', {
    providedIn: 'root',
    factory: KBQ_DATE_LOCALE_FACTORY
});

/** @docs-private */
export function KBQ_DATE_LOCALE_FACTORY(): string {
    return inject(LOCALE_ID);
}

export abstract class DateAdapter<D> extends BaseDateAdapter<D> {
    /** A stream that emits when the locale changes. */
    abstract get localeChanges(): Observable<any>;
}

/** True when rebasing into the active zone did not move the clock a field shows. */
const sameWallClock = <D>(adapter: DateAdapter<D>, left: D, right: D): boolean =>
    adapter.getYear(left) === adapter.getYear(right) &&
    adapter.getMonth(left) === adapter.getMonth(right) &&
    adapter.getDate(left) === adapter.getDate(right) &&
    adapter.getHours(left) === adapter.getHours(right) &&
    adapter.getMinutes(left) === adapter.getMinutes(right) &&
    adapter.getSeconds(left) === adapter.getSeconds(right);

/**
 * Turns a form control's value into the date a field stores: adapted to the active zone, except that the
 * control's own date object is kept when rebasing did not move the clock the field shows, so a calendar
 * pick stays that object.
 *
 * Callers store the result in their signal under `untracked`, including the call itself: the adaptation
 * reads the time zone, and a control written from an `effect()` must not make that effect depend on it.
 *
 * @docs-private
 */
export function kbqAdaptControlDate<D>(adapter: DateAdapter<D>, value: D | null): D | null {
    const raw = adapter.isDateInstance(value) && adapter.isValid(value as D) ? value : null;
    const adapted = adapter.deserialize(value);
    const date = adapted && adapter.isDateInstance(adapted) && adapter.isValid(adapted) ? adapted : null;

    if (raw && date && sameWallClock(adapter, raw, date)) return raw;

    return date;
}
