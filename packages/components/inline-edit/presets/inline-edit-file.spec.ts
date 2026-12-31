import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import { KBQ_LOCALE_ID, kbqLocaleServiceProvider } from '@koobiq/components/core';
import type { KbqFileItem } from '@koobiq/components/file-upload';
import { KbqFileUploadModule } from '@koobiq/components/file-upload';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditFile } from './inline-edit-file';

const FILE_ALPHA = 'alpha.txt';
const FILE_BETA = 'beta.txt';

const createMockFile = (fileName: string): File => new File(['test'] satisfies BlobPart[], fileName);

const createFileItem = (fileName: string): KbqFileItem => ({ file: createMockFile(fileName) });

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

const viewFileName = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('.kbq-file-item__text')?.textContent?.trim() ?? '';

const viewFileSize = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('.kbq-file-item__size')?.textContent?.trim() ?? '';

const inlineEdit = (fixture: ComponentFixture<unknown>): KbqInlineEdit =>
    fixture.debugElement.query(By.directive(KbqInlineEdit)).componentInstance as KbqInlineEdit;

const openEditMode = async (fixture: ComponentFixture<unknown>): Promise<void> => {
    fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.click();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
};

const fileImports = [ReactiveFormsModule, KbqFileUploadModule, KbqInlineEdit, KbqInlineEditFile];

describe('KbqInlineEditFile', () => {
    afterEach(() => vi.useRealTimers());

    it('should show the localized empty label when no file is selected', () => {
        const fixture = setup(EmptyHost);

        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should show the file name for a File control value', () => {
        const fixture = setup(FileValueHost);

        expect(viewFileName(fixture)).toBe(FILE_ALPHA);
    });

    it('should show the file name for a KbqFileItem control value', () => {
        const fixture = setup(FileItemValueHost);

        expect(viewFileName(fixture)).toBe(FILE_ALPHA);
    });

    it('should show formatted file size in view mode', () => {
        const fixture = setup(FileItemValueHost);

        expect(viewFileSize(fixture)).toBeTruthy();
    });

    it('should restore the last saved file when rollback follows a failed save', async () => {
        vi.useFakeTimers();

        const fixture = setup(SaveHandlerHost);

        await openEditMode(fixture);
        fixture.componentInstance.control.setValue(createFileItem(FILE_BETA));
        inlineEdit(fixture).commit();
        fixture.detectChanges();

        fixture.componentInstance.request$.error(new Error('Server error'));
        fixture.detectChanges();

        expect(viewFileName(fixture)).toBe(FILE_BETA);

        inlineEdit(fixture).rollback();
        fixture.detectChanges();

        expect(viewFileName(fixture)).toBe(FILE_ALPHA);
        expect(fileOf(fixture.componentInstance.control.value)?.name).toBe(FILE_ALPHA);
    });
});

const fileOf = (value: unknown): File | null => {
    if (value == null) return null;
    if (value instanceof File) return value;
    if (typeof value === 'object' && 'file' in value && value.file instanceof File) return value.file;

    return null;
};

@Component({
    imports: fileImports,
    template: `
        <kbq-inline-edit>
            <kbq-single-file-upload kbqInlineEditFile [formControl]="control" />
        </kbq-inline-edit>
    `
})
class EmptyHost {
    readonly control = new FormControl<File | KbqFileItem | null>(null);
}

@Component({
    imports: fileImports,
    template: `
        <kbq-inline-edit>
            <kbq-single-file-upload kbqInlineEditFile [formControl]="control" />
        </kbq-inline-edit>
    `
})
class FileValueHost {
    readonly control = new FormControl<File | KbqFileItem | null>(createMockFile(FILE_ALPHA));
}

@Component({
    imports: fileImports,
    template: `
        <kbq-inline-edit>
            <kbq-single-file-upload kbqInlineEditFile [formControl]="control" />
        </kbq-inline-edit>
    `
})
class FileItemValueHost {
    readonly control = new FormControl<File | KbqFileItem | null>(createFileItem(FILE_ALPHA));
}

@Component({
    imports: fileImports,
    template: `
        <kbq-inline-edit
            #inlineEdit="kbqInlineEdit"
            [saveHandler]="saveHandler"
            [getValueHandler]="readValue"
            [setValueHandler]="restoreValue"
        >
            <kbq-single-file-upload kbqInlineEditFile [formControl]="control" (fileChange)="inlineEdit.commit()" />
        </kbq-inline-edit>
    `
})
class SaveHandlerHost {
    readonly control = new FormControl<File | KbqFileItem | null>(createFileItem(FILE_ALPHA));
    readonly request$ = new Subject<void>();

    readonly saveHandler = () => this.request$;

    readonly readValue = (): File | KbqFileItem | null => this.control.value;

    readonly restoreValue = (value: unknown): void => {
        this.control.setValue(value == null ? null : (value as File | KbqFileItem));
    };
}
