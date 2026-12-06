import { ENTER, ESCAPE } from '@angular/cdk/keycodes';
import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import {
    createKeyboardEvent,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    KBQ_LOCALE_ID,
    kbqLocaleServiceProvider
} from '@koobiq/components/core';
import { KbqInlineEdit, KbqInlineEditViewMode } from '../inline-edit';
import { KbqInlineEditTextarea } from './inline-edit-textarea';

const setup = <T>(component: Type<T>, localeId = 'ru-RU'): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component],
        providers: [kbqLocaleServiceProvider(), { provide: KBQ_LOCALE_ID, useValue: localeId }]
    });

    const fixture = TestBed.createComponent(component);

    fixture.autoDetectChanges();

    return fixture;
};

const viewElement = (fixture: ComponentFixture<unknown>): HTMLElement | null =>
    fixture.nativeElement.querySelector('.kbq-inline-edit-textarea__text');

const viewText = (fixture: ComponentFixture<unknown>): string => viewElement(fixture)?.textContent?.trim() ?? '';

const inlineEdit = (fixture: ComponentFixture<unknown>): KbqInlineEdit =>
    fixture.debugElement.query(By.directive(KbqInlineEdit)).componentInstance as KbqInlineEdit;

const typeInTextarea = (value: string, element: HTMLTextAreaElement): void => {
    element.focus();
    element.value = value;
    dispatchFakeEvent(element, 'input');
};

const openEditMode = async (fixture: ComponentFixture<unknown>): Promise<HTMLTextAreaElement> => {
    fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.click();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);

    const textarea = document.querySelector<HTMLTextAreaElement>('.cdk-overlay-pane textarea');

    if (!textarea) {
        throw new Error('Edit mode did not open a textarea.');
    }

    return textarea;
};

const pressEnter = (textarea: HTMLTextAreaElement, ctrl = false): void => {
    const event = createKeyboardEvent('keydown', ENTER, textarea, 'Enter');

    if (ctrl) {
        Object.defineProperties(event, {
            ctrlKey: { get: () => true }
        });
    }

    dispatchEvent(textarea, event);
};

const actionButtonLabels = (): Array<string | null> =>
    Array.from(
        document.querySelectorAll<HTMLButtonElement>('.cdk-overlay-pane .kbq-inline-edit__action-buttons button'),
        (button) => button.getAttribute('aria-label')
    );

describe('KbqInlineEditTextarea', () => {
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

    it('should keep a line break in the view', () => {
        const fixture = setup(MultilineHost);
        const view = viewElement(fixture);

        expect(view?.classList.contains('kbq-inline-edit-textarea__text')).toBe(true);
        expect(view?.textContent).toContain('\n');
        expect(viewText(fixture)).toBe('Line one\nLine two');
    });

    it('should follow the control while idle', () => {
        const fixture = setup(EmptyHost);

        fixture.componentInstance.control.setValue('Line one\nLine two');
        fixture.detectChanges();

        expect(viewText(fixture)).toBe('Line one\nLine two');
        expect(viewElement(fixture)?.textContent).toContain('\n');
    });

    it('should show save and cancel buttons in the edit panel by default', async () => {
        vi.useFakeTimers();

        const fixture = setup(ValueHost);

        expect(inlineEdit(fixture).showActions()).toBe(true);

        await openEditMode(fixture);

        expect(actionButtonLabels()).toEqual(['Сохранить', 'Отменить']);
    });

    it('should stay in edit mode when Enter is pressed in the textarea', async () => {
        vi.useFakeTimers();

        const fixture = setup(ValueHost);
        const textarea = await openEditMode(fixture);

        typeInTextarea('Line one\nLine two', textarea);
        fixture.detectChanges();

        pressEnter(textarea);
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(inlineEdit(fixture).mode()).toBe('edit');
        expect(viewText(fixture)).toBe('Spain');
    });

    it('should save on Ctrl+Enter and keep the line break', async () => {
        vi.useFakeTimers();

        const fixture = setup(ValueHost);
        const textarea = await openEditMode(fixture);

        typeInTextarea('Line one\nLine two', textarea);
        fixture.detectChanges();

        expect(viewText(fixture)).toBe('Spain');

        pressEnter(textarea, true);
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(viewElement(fixture)?.textContent).toContain('\n');
        expect(viewText(fixture)).toBe('Line one\nLine two');
        expect(fixture.componentInstance.control.value).toBe('Line one\nLine two');
    });

    it('should save on the save button and keep the line break', async () => {
        vi.useFakeTimers();

        const fixture = setup(ValueHost);
        const textarea = await openEditMode(fixture);

        typeInTextarea('Line one\nLine two', textarea);
        fixture.detectChanges();

        const saveButton = document.querySelector<HTMLButtonElement>(
            '.cdk-overlay-pane .kbq-inline-edit__action-buttons button[aria-label="Сохранить"]'
        );

        saveButton?.click();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(inlineEdit(fixture).mode()).toBe('view');
        expect(viewElement(fixture)?.textContent).toContain('\n');
        expect(viewText(fixture)).toBe('Line one\nLine two');
        expect(fixture.componentInstance.control.value).toBe('Line one\nLine two');
    });

    it('should restore the opened value when escape cancels the draft', async () => {
        vi.useFakeTimers();

        const fixture = setup(ValueHost);
        const textarea = await openEditMode(fixture);

        typeInTextarea('Line one\nLine two', textarea);
        fixture.detectChanges();

        dispatchKeyboardEvent(textarea, 'keydown', ESCAPE, textarea, 'Escape');
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(viewText(fixture)).toBe('Spain');
        expect(fixture.componentInstance.control.value).toBe('Spain');
    });

    it('should restore the opened value when rollback follows a failed save', async () => {
        vi.useFakeTimers();

        const fixture = setup(SaveHandlerHost);
        const textarea = await openEditMode(fixture);

        typeInTextarea('Portugal', textarea);
        pressEnter(textarea, true);
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        fixture.componentInstance.request$.error(new Error('Server error'));
        fixture.detectChanges();

        inlineEdit(fixture).rollback();
        fixture.detectChanges();

        expect(viewText(fixture)).toBe('Spain');
        expect(fixture.componentInstance.control.value).toBe('Spain');
    });

    it('should stay in edit mode when a required control is cleared', async () => {
        vi.useFakeTimers();

        const fixture = setup(RequiredHost);
        const textarea = await openEditMode(fixture);

        typeInTextarea('', textarea);
        fixture.detectChanges();

        pressEnter(textarea, true);
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(inlineEdit(fixture).mode()).toBe('edit');
    });

    it('should replace the default view with a projected template', () => {
        const fixture = setup(CustomViewHost);

        expect(fixture.nativeElement.querySelector('.kbq-inline-edit-textarea__text')).toBeNull();
        expect(fixture.nativeElement.querySelector('.custom-view')?.textContent?.trim()).toBe('Line one\nLine two');
    });
});

@Component({
    selector: 'empty-inline-edit-textarea-host',
    imports: [ReactiveFormsModule, KbqInlineEditTextarea],
    template: `
        <kbq-inline-edit-textarea [formControl]="control" />
    `
})
class EmptyHost {
    readonly control = new FormControl('', { nonNullable: true });
}

@Component({
    selector: 'placeholder-inline-edit-textarea-host',
    imports: [ReactiveFormsModule, KbqInlineEditTextarea],
    template: `
        <kbq-inline-edit-textarea placeholder="Not assigned" [formControl]="control" />
    `
})
class PlaceholderHost {
    readonly control = new FormControl('', { nonNullable: true });
}

@Component({
    selector: 'multiline-inline-edit-textarea-host',
    imports: [ReactiveFormsModule, KbqInlineEditTextarea],
    template: `
        <kbq-inline-edit-textarea [formControl]="control" />
    `
})
class MultilineHost {
    readonly control = new FormControl('Line one\nLine two', { nonNullable: true });
}

@Component({
    selector: 'value-inline-edit-textarea-host',
    imports: [ReactiveFormsModule, KbqInlineEditTextarea],
    template: `
        <kbq-inline-edit-textarea [formControl]="control" />
    `
})
class ValueHost {
    readonly control = new FormControl('Spain', { nonNullable: true });
}

@Component({
    selector: 'custom-view-inline-edit-textarea-host',
    imports: [ReactiveFormsModule, KbqInlineEditTextarea, KbqInlineEditViewMode],
    template: `
        <kbq-inline-edit-textarea [formControl]="control">
            <ng-template let-value kbqInlineEditViewMode>
                <span class="custom-view">{{ value }}</span>
            </ng-template>
        </kbq-inline-edit-textarea>
    `
})
class CustomViewHost {
    readonly control = new FormControl('Line one\nLine two', { nonNullable: true });
}

@Component({
    selector: 'save-handler-inline-edit-textarea-host',
    imports: [ReactiveFormsModule, KbqInlineEditTextarea],
    template: `
        <kbq-inline-edit-textarea [formControl]="control" [saveHandler]="saveHandler" />
    `
})
class SaveHandlerHost {
    readonly control = new FormControl('Spain', { nonNullable: true });
    readonly request$ = new Subject<void>();

    readonly saveHandler = () => this.request$;
}

@Component({
    selector: 'required-inline-edit-textarea-host',
    imports: [ReactiveFormsModule, KbqInlineEditTextarea],
    template: `
        <kbq-inline-edit-textarea [formControl]="control" />
    `
})
class RequiredHost {
    readonly control = new FormControl('Spain', { nonNullable: true, validators: Validators.required });
}
