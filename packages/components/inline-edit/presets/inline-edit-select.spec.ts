import { ESCAPE } from '@angular/cdk/keycodes';
import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import { dispatchKeyboardEvent, KBQ_LOCALE_ID, kbqLocaleServiceProvider } from '@koobiq/components/core';
import { KbqInlineEdit, KbqInlineEditViewMode } from '../inline-edit';
import {
    KbqInlineEditSelect,
    type KbqInlineEditSelectOption,
    KbqInlineEditSelectOptionTemplate
} from './inline-edit-select';

const OPTIONS: KbqInlineEditSelectOption<string>[] = [
    { value: 'Alpha', label: 'Alpha' },
    { value: 'Beta', label: 'Beta' }
];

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
    fixture.nativeElement.querySelector('.kbq-inline-edit-select__text')?.textContent?.trim() ?? '';

const placeholderText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('[kbqInlineEditPlaceholder]')?.textContent?.trim() ?? '';

const badges = (fixture: ComponentFixture<unknown>): string[] =>
    Array.from(
        fixture.nativeElement.querySelectorAll('.kbq-inline-edit-select__badges kbq-badge'),
        (badge) => (badge as HTMLElement).textContent?.trim() ?? ''
    );

const inlineEdit = (fixture: ComponentFixture<unknown>): KbqInlineEdit =>
    fixture.debugElement.query(By.directive(KbqInlineEdit)).componentInstance as KbqInlineEdit;

const openEditMode = async (fixture: ComponentFixture<unknown>): Promise<void> => {
    fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.click();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
};

const panelOptions = (): HTMLElement[] =>
    Array.from(document.querySelectorAll<HTMLElement>('.kbq-select__panel kbq-option'));

const choose = async (fixture: ComponentFixture<unknown>, label: string): Promise<void> => {
    const option = panelOptions().find((element) => element.textContent?.trim() === label);

    if (!option) throw new Error(`No option "${label}".`);

    option.click();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
};

describe('KbqInlineEditSelect', () => {
    afterEach(() => vi.useRealTimers());

    describe('single', () => {
        it('should show the label of the initial value before any click', () => {
            const fixture = setup(SingleHost);

            expect(viewText(fixture)).toBe('Alpha');
        });

        it('should close edit mode and save the chosen option', async () => {
            vi.useFakeTimers();

            const fixture = setup(SingleHost);

            await openEditMode(fixture);
            await choose(fixture, 'Beta');

            expect(inlineEdit(fixture).mode()).toBe('view');
            expect(viewText(fixture)).toBe('Beta');
            expect(fixture.componentInstance.control.value).toBe('Beta');
        });

        it('should show the localized empty label for null', () => {
            const fixture = setup(EmptyHost);

            expect(placeholderText(fixture)).toBe('Не заполнено');
        });

        it('should show the placeholder instead of the empty label', () => {
            const fixture = setup(PlaceholderHost);

            expect(placeholderText(fixture)).toBe('Not assigned');
        });

        it('should show the placeholder when no option matches', () => {
            const fixture = setup(MissingHost);

            expect(placeholderText(fixture)).toBe('Not assigned');
            expect(viewText(fixture)).not.toContain('missing');
        });

        it('should render the edit form field without borders', () => {
            const fixture = setup(SingleHost);

            expect(fixture.nativeElement.querySelector('kbq-form-field.kbq-form-field_no-borders')).not.toBeNull();
        });
    });

    describe('multiple', () => {
        it('should show a badge per known value only', () => {
            const fixture = setup(MultipleHost);

            expect(badges(fixture)).toEqual(['Alpha']);
        });

        it('should show the placeholder for an empty array', () => {
            const fixture = setup(MultipleEmptyHost);

            expect(badges(fixture)).toEqual([]);
            expect(placeholderText(fixture)).toBe('Не заполнено');
        });

        it('should stay in edit mode after a choice and commit on the outside click', async () => {
            vi.useFakeTimers();

            const fixture = setup(MultipleEmptyHost);

            await openEditMode(fixture);
            await choose(fixture, 'Alpha');
            await choose(fixture, 'Beta');

            expect(inlineEdit(fixture).mode()).toBe('edit');

            document.body.click();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(fixture.componentInstance.control.value).toEqual(['Alpha', 'Beta']);
            expect(badges(fixture)).toEqual(['Alpha', 'Beta']);
        });

        it('should render a cleaner inside the select and keep the borders', async () => {
            vi.useFakeTimers();

            const fixture = setup(MultipleHost);

            await openEditMode(fixture);

            expect(document.querySelector('.cdk-overlay-pane kbq-select kbq-cleaner')).not.toBeNull();
            expect(document.querySelector('.cdk-overlay-pane kbq-form-field.kbq-form-field_no-borders')).toBeNull();
        });
    });

    describe('shared', () => {
        it('should match objects with compareWith', async () => {
            vi.useFakeTimers();

            const fixture = setup(CompareHost);

            expect(viewText(fixture)).toBe('First');

            await openEditMode(fixture);

            const selected = document.querySelectorAll('.kbq-select__panel kbq-option.kbq-selected');

            expect(selected).toHaveLength(1);
            expect(selected[0]?.textContent?.trim()).toBe('First');
        });

        it('should render a custom option template', async () => {
            vi.useFakeTimers();

            const fixture = setup(OptionTemplateHost);

            await openEditMode(fixture);

            expect(Array.from(document.querySelectorAll('.custom-option'), (el) => el.textContent?.trim())).toEqual([
                'Alpha!',
                'Beta!'
            ]);
        });

        it('should replace the default view with a projected template', () => {
            const fixture = setup(CustomViewHost);

            expect(fixture.nativeElement.querySelector('.kbq-inline-edit-select__text')).toBeNull();
            expect(fixture.nativeElement.querySelector('.custom-view')?.textContent?.trim()).toBe('Alpha');
        });

        it('should restore the opened value on escape', async () => {
            vi.useFakeTimers();

            const fixture = setup(MultipleHost);

            await openEditMode(fixture);
            await choose(fixture, 'Beta');

            expect(fixture.componentInstance.control.value).toContain('Beta');

            const trigger = document.querySelector<HTMLElement>('.cdk-overlay-pane kbq-select');

            // The first Escape closes the select panel, the second cancels the edit.
            for (let i = 0; i < 2; i++) {
                dispatchKeyboardEvent(trigger!, 'keydown', ESCAPE, trigger!, 'Escape');
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();
            }

            fixture.detectChanges();

            expect(badges(fixture)).toEqual(['Alpha']);
            expect(fixture.componentInstance.control.value).toEqual(['Alpha', 'nope']);
        });

        it('should keep null on escape in multiple mode', async () => {
            vi.useFakeTimers();

            const fixture = setup(MultipleNullHost);

            expect(placeholderText(fixture)).toBe('Не заполнено');

            await openEditMode(fixture);

            const trigger = document.querySelector<HTMLElement>('.cdk-overlay-pane kbq-select');

            for (let i = 0; i < 2; i++) {
                dispatchKeyboardEvent(trigger!, 'keydown', ESCAPE, trigger!, 'Escape');
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();
            }

            expect(fixture.componentInstance.control.value).toBeNull();
        });

        it('should restore the last saved value when rollback follows a failed save', async () => {
            vi.useFakeTimers();

            const fixture = setup(SaveHandlerHost);

            await openEditMode(fixture);
            await choose(fixture, 'Beta');

            fixture.componentInstance.request$.error(new Error('Server error'));
            fixture.detectChanges();

            expect(viewText(fixture)).toBe('Beta');

            inlineEdit(fixture).rollback();
            fixture.detectChanges();

            expect(viewText(fixture)).toBe('Alpha');
            expect(fixture.componentInstance.control.value).toBe('Alpha');
        });
    });
});

@Component({
    selector: 'single-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect],
    template: `
        <kbq-inline-edit-select [options]="options" [formControl]="control" />
    `
})
class SingleHost {
    readonly options = OPTIONS;
    readonly control = new FormControl<string | null>('Alpha');
}

@Component({
    selector: 'empty-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect],
    template: `
        <kbq-inline-edit-select [options]="options" [formControl]="control" />
    `
})
class EmptyHost {
    readonly options = OPTIONS;
    readonly control = new FormControl<string | null>(null);
}

@Component({
    selector: 'placeholder-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect],
    template: `
        <kbq-inline-edit-select placeholder="Not assigned" [options]="options" [formControl]="control" />
    `
})
class PlaceholderHost {
    readonly options = OPTIONS;
    readonly control = new FormControl<string | null>(null);
}

@Component({
    selector: 'missing-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect],
    template: `
        <kbq-inline-edit-select placeholder="Not assigned" [options]="options" [formControl]="control" />
    `
})
class MissingHost {
    readonly options = OPTIONS;
    readonly control = new FormControl<string | null>('missing');
}

@Component({
    selector: 'multiple-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect],
    template: `
        <kbq-inline-edit-select multiple [options]="options" [formControl]="control" />
    `
})
class MultipleHost {
    readonly options = OPTIONS;
    readonly control = new FormControl<string[]>(['Alpha', 'nope'], { nonNullable: true });
}

@Component({
    selector: 'multiple-null-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect],
    template: `
        <kbq-inline-edit-select multiple [options]="options" [formControl]="control" />
    `
})
class MultipleNullHost {
    readonly options = OPTIONS;
    readonly control = new FormControl<string[] | null>(null);
}

@Component({
    selector: 'multiple-empty-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect],
    template: `
        <kbq-inline-edit-select multiple [options]="options" [formControl]="control" />
    `
})
class MultipleEmptyHost {
    readonly options = OPTIONS;
    readonly control = new FormControl<string[]>([], { nonNullable: true });
}

interface Item {
    id: number;
}

@Component({
    selector: 'compare-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect],
    template: `
        <kbq-inline-edit-select [options]="options" [compareWith]="compareWith" [formControl]="control" />
    `
})
class CompareHost {
    readonly options: KbqInlineEditSelectOption<Item>[] = [
        { value: { id: 1 }, label: 'First' },
        { value: { id: 2 }, label: 'Second' }
    ];
    readonly control = new FormControl<Item | null>({ id: 1 });

    readonly compareWith = (a: Item | null, b: Item | null): boolean => a?.id === b?.id;
}

@Component({
    selector: 'option-template-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect, KbqInlineEditSelectOptionTemplate],
    template: `
        <kbq-inline-edit-select [options]="options" [formControl]="control">
            <ng-template let-option kbqInlineEditSelectOption>
                <span class="custom-option">{{ option.label }}!</span>
            </ng-template>
        </kbq-inline-edit-select>
    `
})
class OptionTemplateHost {
    readonly options = OPTIONS;
    readonly control = new FormControl<string | null>('Alpha');
}

@Component({
    selector: 'custom-view-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect, KbqInlineEditViewMode],
    template: `
        <kbq-inline-edit-select [options]="options" [formControl]="control">
            <ng-template let-value kbqInlineEditViewMode>
                <span class="custom-view">{{ value }}</span>
            </ng-template>
        </kbq-inline-edit-select>
    `
})
class CustomViewHost {
    readonly options = OPTIONS;
    readonly control = new FormControl<string | null>('Alpha');
}

@Component({
    selector: 'save-handler-inline-edit-select-host',
    imports: [ReactiveFormsModule, KbqInlineEditSelect],
    template: `
        <kbq-inline-edit-select [options]="options" [formControl]="control" [saveHandler]="saveHandler" />
    `
})
class SaveHandlerHost {
    readonly options = OPTIONS;
    readonly control = new FormControl<string | null>('Alpha');
    readonly request$ = new Subject<void>();

    readonly saveHandler = () => this.request$;
}
