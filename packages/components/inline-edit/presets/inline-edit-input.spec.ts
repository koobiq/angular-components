import { ENTER, ESCAPE } from '@angular/cdk/keycodes';
import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import { dispatchKeyboardEvent, KBQ_LOCALE_ID, kbqLocaleServiceProvider, typeInElement } from '@koobiq/components/core';
import { KbqInlineEdit, KbqInlineEditViewMode } from '../inline-edit';
import { KbqInlineEditInput } from './inline-edit-input';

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
    fixture.nativeElement.querySelector('.kbq-inline-edit-input__text')?.textContent?.trim() ?? '';

const openEditMode = async (fixture: ComponentFixture<unknown>): Promise<HTMLInputElement> => {
    fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.click();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);

    const input = document.querySelector<HTMLInputElement>('.cdk-overlay-pane input');

    if (!input) {
        throw new Error('Edit mode did not open an input.');
    }

    return input;
};

describe('KbqInlineEditInput', () => {
    afterEach(() => vi.useRealTimers());

    it('should render the localized empty label for an empty control', () => {
        const fixture = setup(EmptyHost);

        expect(fixture.nativeElement.textContent).toContain('Не заполнено');
    });

    it('should render the en-US empty label when that locale is active', () => {
        const fixture = setup(EmptyHost, 'en-US');

        expect(fixture.nativeElement.textContent).toContain('Not filled');
        expect(fixture.nativeElement.textContent).not.toContain('Не заполнено');
    });

    it('should render the placeholder instead of the empty label', () => {
        const fixture = setup(PlaceholderHost);

        expect(fixture.nativeElement.textContent).toContain('Not assigned');
        expect(fixture.nativeElement.textContent).not.toContain('Не заполнено');
    });

    it('should show the control value in a single-line view', () => {
        const fixture = setup(ValueHost);
        const view = fixture.nativeElement.querySelector('.kbq-inline-edit-input__text');

        expect(viewText(fixture)).toBe('Spain');
        expect(view?.classList.contains('kbq-inline-edit-input__text')).toBe(true);
    });

    it('should follow the control while idle', () => {
        const fixture = setup(EmptyHost);

        fixture.componentInstance.control.setValue('Spain');
        fixture.detectChanges();

        expect(viewText(fixture)).toBe('Spain');
    });

    it('should keep the opened value until commit', async () => {
        vi.useFakeTimers();

        const fixture = setup(ValueHost);
        const input = await openEditMode(fixture);

        typeInElement('Portugal', input);
        fixture.detectChanges();

        expect(viewText(fixture)).toBe('Spain');

        dispatchKeyboardEvent(input, 'keydown', ENTER, input, 'Enter');
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(viewText(fixture)).toBe('Portugal');
        expect(fixture.componentInstance.control.value).toBe('Portugal');
    });

    it('should not show action buttons by default', async () => {
        vi.useFakeTimers();

        const fixture = setup(ValueHost);
        const edit = fixture.debugElement.query(By.directive(KbqInlineEdit)).componentInstance as KbqInlineEdit;

        expect(edit.showActions()).toBe(false);

        await openEditMode(fixture);

        expect(document.querySelector('.kbq-inline-edit__action-buttons')).toBeNull();
    });

    it('should restore the opened value when escape cancels the draft', async () => {
        vi.useFakeTimers();

        const fixture = setup(ValueHost);
        const input = await openEditMode(fixture);

        typeInElement('Portugal', input);
        fixture.detectChanges();

        dispatchKeyboardEvent(input, 'keydown', ESCAPE, input, 'Escape');
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(viewText(fixture)).toBe('Spain');
        expect(fixture.componentInstance.control.value).toBe('Spain');
    });

    it('should restore the opened value when rollback follows a failed save', async () => {
        vi.useFakeTimers();

        const fixture = setup(SaveHandlerHost);
        const input = await openEditMode(fixture);

        typeInElement('Portugal', input);
        dispatchKeyboardEvent(input, 'keydown', ENTER, input, 'Enter');
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        fixture.componentInstance.request$.error(new Error('Server error'));
        fixture.detectChanges();

        const edit = fixture.debugElement.query(By.directive(KbqInlineEdit)).componentInstance as KbqInlineEdit;

        edit.rollback();
        fixture.detectChanges();

        expect(viewText(fixture)).toBe('Spain');
        expect(fixture.componentInstance.control.value).toBe('Spain');
    });

    it('should stay in edit mode when a required control is cleared', async () => {
        vi.useFakeTimers();

        const fixture = setup(RequiredHost);
        const input = await openEditMode(fixture);

        typeInElement('', input);
        fixture.detectChanges();

        dispatchKeyboardEvent(input, 'keydown', ENTER, input, 'Enter');
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        const edit = fixture.debugElement.query(By.directive(KbqInlineEdit)).componentInstance as KbqInlineEdit;

        expect(edit.mode()).toBe('edit');
    });

    it('should replace the default view with a projected template', () => {
        const fixture = setup(CustomViewHost);

        expect(fixture.nativeElement.querySelector('.kbq-inline-edit-input__text')).toBeNull();
        expect(fixture.nativeElement.querySelector('.custom-view')?.textContent?.trim()).toBe('Spain');
    });
});

@Component({
    selector: 'empty-inline-edit-input-host',
    imports: [ReactiveFormsModule, KbqInlineEditInput],
    template: `
        <kbq-inline-edit-input [formControl]="control" />
    `
})
class EmptyHost {
    readonly control = new FormControl('', { nonNullable: true });
}

@Component({
    selector: 'placeholder-inline-edit-input-host',
    imports: [ReactiveFormsModule, KbqInlineEditInput],
    template: `
        <kbq-inline-edit-input placeholder="Not assigned" [formControl]="control" />
    `
})
class PlaceholderHost {
    readonly control = new FormControl('', { nonNullable: true });
}

@Component({
    selector: 'value-inline-edit-input-host',
    imports: [ReactiveFormsModule, KbqInlineEditInput],
    template: `
        <kbq-inline-edit-input [formControl]="control" />
    `
})
class ValueHost {
    readonly control = new FormControl('Spain', { nonNullable: true });
}

@Component({
    selector: 'custom-view-inline-edit-input-host',
    imports: [ReactiveFormsModule, KbqInlineEditInput, KbqInlineEditViewMode],
    template: `
        <kbq-inline-edit-input [formControl]="control">
            <ng-template let-value kbqInlineEditViewMode>
                <span class="custom-view">{{ value }}</span>
            </ng-template>
        </kbq-inline-edit-input>
    `
})
class CustomViewHost {
    readonly control = new FormControl('Spain', { nonNullable: true });
}

@Component({
    selector: 'save-handler-inline-edit-input-host',
    imports: [ReactiveFormsModule, KbqInlineEditInput],
    template: `
        <kbq-inline-edit-input [formControl]="control" [saveHandler]="saveHandler" />
    `
})
class SaveHandlerHost {
    readonly control = new FormControl('Spain', { nonNullable: true });
    readonly request$ = new Subject<void>();

    readonly saveHandler = () => this.request$;
}

@Component({
    selector: 'required-inline-edit-input-host',
    imports: [ReactiveFormsModule, KbqInlineEditInput],
    template: `
        <kbq-inline-edit-input [formControl]="control" />
    `
})
class RequiredHost {
    readonly control = new FormControl('Spain', { nonNullable: true, validators: Validators.required });
}
