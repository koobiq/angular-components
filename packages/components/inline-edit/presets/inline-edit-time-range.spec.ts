import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import {
    DateAdapter,
    DateFormatter,
    KBQ_DATE_LOCALE,
    KBQ_LOCALE_ID,
    KbqFormattersModule,
    kbqLocaleServiceProvider,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqTimeRange } from '@koobiq/components/time-range';
import type { KbqTimeRangeRange } from '../../time-range/types';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditTimeRange } from './inline-edit-time-range';

const setup = <T>(component: Type<T>, localeId = 'ru-RU'): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component, KbqLuxonDateModule, KbqFormattersModule],
        providers: [
            kbqLocaleServiceProvider(),
            { provide: KBQ_LOCALE_ID, useValue: localeId },
            { provide: DateFormatter, deps: [DateAdapter, KBQ_DATE_LOCALE] }
        ]
    });

    const fixture = TestBed.createComponent(component);

    fixture.autoDetectChanges();

    return fixture;
};

const viewText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('.kbq-inline-edit-time-range__text')?.textContent?.trim() ?? '';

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

const timeRangeImports = [ReactiveFormsModule, KbqTimeRange, KbqInlineEdit, KbqInlineEditTimeRange] as const;

@Component({
    imports: [...timeRangeImports],
    template: `
        <kbq-inline-edit>
            <kbq-time-range kbqInlineEditTimeRange [formControl]="control" />
        </kbq-inline-edit>
    `
})
class AllTimeHost {
    readonly control = new FormControl<KbqTimeRangeRange>({ type: 'allTime' }, { nonNullable: true });
}

@Component({
    imports: [...timeRangeImports],
    template: `
        <kbq-inline-edit>
            <kbq-time-range kbqInlineEditTimeRange [nonNullable]="false" [formControl]="control" />
        </kbq-inline-edit>
    `
})
class NullableEmptyHost {
    readonly control = new FormControl<KbqTimeRangeRange | null>(null);
}

describe('KbqInlineEditTimeRange', () => {
    afterEach(() => vi.useRealTimers());

    it('should open the time-range popover when edit mode opens', async () => {
        vi.useFakeTimers();

        const fixture = setup(AllTimeHost);

        await openEditMode(fixture);

        expect(inlineEdit(fixture).mode()).toBe('edit');
        expect(document.querySelector('.cdk-overlay-pane kbq-time-range-editor')).not.toBeNull();
    });

    it('should show the same title string as kbq-time-range-title for allTime', () => {
        const fixture = setup(AllTimeHost);

        expect(viewText(fixture)).toBe(ruRULocaleData.timeRange.editor.allTime);
    });

    it('should show the time-range title placeholder when the control is null', () => {
        const fixture = setup(NullableEmptyHost);

        expect(placeholderText(fixture)).toBe(ruRULocaleData.timeRange.title.placeholder);
    });
});
