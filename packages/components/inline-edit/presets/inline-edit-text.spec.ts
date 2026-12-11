import { ENTER } from '@angular/cdk/keycodes';
import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { dispatchKeyboardEvent, KBQ_LOCALE_ID, kbqLocaleServiceProvider, typeInElement } from '@koobiq/components/core';
import { KbqFormField } from '@koobiq/components/form-field';
import { KbqInput } from '@koobiq/components/input';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditText } from './inline-edit-text';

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
    fixture.nativeElement.querySelector('.kbq-inline-edit__view-content')?.textContent?.trim() ?? '';

const openEditMode = async (fixture: ComponentFixture<unknown>): Promise<HTMLInputElement> => {
    fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.click();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);

    const input = document.querySelector<HTMLInputElement>('.cdk-overlay-pane input');

    if (!input) throw new Error('Edit mode did not open an input.');

    return input;
};

@Component({
    imports: [ReactiveFormsModule, KbqFormField, KbqInput, KbqInlineEdit, KbqInlineEditText],
    template: `
        <form [formGroup]="form">
            <kbq-inline-edit>
                <kbq-form-field>
                    <input kbqInput kbqInlineEditText formControlName="name" />
                </kbq-form-field>
            </kbq-inline-edit>
        </form>
    `
})
class TextHost {
    readonly form = new FormGroup({
        name: new FormControl('', { nonNullable: true })
    });
}

@Component({
    imports: [ReactiveFormsModule, KbqFormField, KbqInput, KbqInlineEdit, KbqInlineEditText],
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <input kbqInput kbqInlineEditText placeholder="Имя" [formControl]="name" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class PlaceholderHost {
    readonly name = new FormControl('', { nonNullable: true });
}

describe('KbqInlineEditText', () => {
    afterEach(() => vi.useRealTimers());

    it('should show the localized empty label for an empty control', () => {
        const fixture = setup(TextHost);

        expect(viewText(fixture)).toBe('Не заполнено');
    });

    it('should show the input placeholder instead of the empty label', () => {
        const fixture = setup(PlaceholderHost);

        expect(viewText(fixture)).toBe('Имя');
    });

    it('should keep the opened value while the input changes and publish it on enter', async () => {
        vi.useFakeTimers();

        const fixture = setup(TextHost);
        const edit = fixture.debugElement.query(By.directive(KbqInlineEdit)).componentInstance as KbqInlineEdit;

        fixture.componentInstance.form.controls.name.setValue('Alpha');
        fixture.detectChanges();

        expect(viewText(fixture)).toBe('Alpha');

        const input = await openEditMode(fixture);

        typeInElement('Beta', input);
        fixture.detectChanges();

        expect(edit.mode()).toBe('edit');
        expect(edit.displayedValue()).toBe('Alpha');

        dispatchKeyboardEvent(input, 'keydown', ENTER, input, 'Enter');
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(edit.mode()).toBe('view');
        expect(viewText(fixture)).toBe('Beta');
    });
});
