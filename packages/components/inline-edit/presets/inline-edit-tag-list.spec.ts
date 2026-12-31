import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { KbqAutocompleteModule } from '@koobiq/components/autocomplete';
import { KBQ_LOCALE_ID, kbqLocaleServiceProvider } from '@koobiq/components/core';
import { KbqFormField } from '@koobiq/components/form-field';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqTagsModule } from '@koobiq/components/tags';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditTagList } from './inline-edit-tag-list';

const setup = <T>(component: Type<T>, localeId = 'ru-RU'): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component],
        providers: [kbqLocaleServiceProvider(), { provide: KBQ_LOCALE_ID, useValue: localeId }]
    });

    const fixture = TestBed.createComponent(component);

    fixture.autoDetectChanges();

    return fixture;
};

const placeholderText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('[kbqInlineEditPlaceholder]')?.textContent?.trim() ?? '';

const badges = (fixture: ComponentFixture<unknown>): string[] =>
    Array.from(
        fixture.nativeElement.querySelectorAll('.kbq-inline-edit-tag-list__badges kbq-badge'),
        (badge) => (badge as HTMLElement).textContent?.trim() ?? ''
    );

const tagListImports = [
    ReactiveFormsModule,
    KbqFormField,
    KbqTagsModule,
    KbqInputModule,
    KbqInlineEdit,
    KbqInlineEditTagList
];

describe('KbqInlineEditTagList', () => {
    it('should show the localized empty label for tag input', () => {
        const fixture = setup(TagInputHost);

        expect(badges(fixture)).toEqual([]);
        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should show a badge per tag value for tag input', () => {
        const fixture = setup(TagInputValueHost);

        expect(badges(fixture)).toEqual(['alpha']);
    });

    it('should show the localized empty label for tag autocomplete', () => {
        const fixture = setup(TagAutocompleteHost);

        expect(badges(fixture)).toEqual([]);
        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should show a badge per tag value for tag autocomplete', () => {
        const fixture = setup(TagAutocompleteValueHost);

        expect(badges(fixture)).toEqual(['alpha']);
    });
});

@Component({
    imports: tagListImports,
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-tag-list #tagList="kbqTagList" kbqInlineEditTagList [formControl]="control">
                    <input kbqInput [kbqTagInputFor]="tagList" />
                </kbq-tag-list>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class TagInputHost {
    readonly control = new FormControl<string[]>([], { nonNullable: true });
}

@Component({
    imports: tagListImports,
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-tag-list #tagList="kbqTagList" kbqInlineEditTagList [formControl]="control">
                    @for (tag of control.value; track $index) {
                        <kbq-tag [value]="tag">{{ tag }}</kbq-tag>
                    }
                    <input kbqInput [kbqTagInputFor]="tagList" />
                </kbq-tag-list>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class TagInputValueHost {
    readonly control = new FormControl<string[]>(['alpha'], { nonNullable: true });
}

@Component({
    imports: [...tagListImports, KbqAutocompleteModule],
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-tag-list #tagList="kbqTagList" kbqInlineEditTagList [formControl]="control">
                    <input kbqInput [kbqTagInputFor]="tagList" [kbqAutocomplete]="autocomplete" />
                </kbq-tag-list>

                <kbq-autocomplete #autocomplete="kbqAutocomplete">
                    @for (option of options; track option) {
                        <kbq-option [value]="option">{{ option }}</kbq-option>
                    }
                </kbq-autocomplete>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class TagAutocompleteHost {
    readonly options = ['alpha', 'beta'];
    readonly control = new FormControl<string[]>([], { nonNullable: true });
}

@Component({
    imports: [...tagListImports, KbqAutocompleteModule],
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-tag-list #tagList="kbqTagList" kbqInlineEditTagList [formControl]="control">
                    @for (tag of control.value; track $index) {
                        <kbq-tag [value]="tag">{{ tag }}</kbq-tag>
                    }
                    <input kbqInput [kbqTagInputFor]="tagList" [kbqAutocomplete]="autocomplete" />

                    <kbq-autocomplete #autocomplete="kbqAutocomplete">
                        @for (option of options; track option) {
                            <kbq-option [value]="option">{{ option }}</kbq-option>
                        }
                    </kbq-autocomplete>
                </kbq-tag-list>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class TagAutocompleteValueHost {
    readonly options = ['alpha', 'beta'];
    readonly control = new FormControl<string[]>(['alpha'], { nonNullable: true });
}
