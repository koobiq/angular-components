import { DELETE, TAB } from '@angular/cdk/keycodes';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { DOCUMENT } from '@angular/common';
import {
    ChangeDetectorRef,
    Component,
    effect,
    ElementRef,
    inject as inject_1,
    type Provider,
    signal,
    viewChild
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
    type AbstractControl,
    type AsyncValidatorFn,
    FormControl,
    type FormControlStatus,
    FormsModule,
    ReactiveFormsModule,
    type ValidationErrors,
    Validators
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import { BehaviorSubject, map, Observable, timer } from 'rxjs';
import {
    createFakeEvent,
    createMouseEvent,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    enUSLocaleData,
    type ErrorStateMatcher,
    KBQ_LOCALE_SERVICE,
    type KbqDefaultSizes,
    kbqLocaleServiceProvider,
    type KbqPartialLocaleData,
    ruRULocaleData
} from '@koobiq/components/core';
import { kbqFormFieldDefaultOptionsProvider, KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqProgressSpinner } from '@koobiq/components/progress-spinner';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import {
    type KbqDropzoneData,
    KbqFileUploadEmptyState,
    KbqFullScreenDropzoneService,
    KbqLocalDropzone
} from './dropzone';
import {
    type KbqFile,
    type KbqFileItem,
    KbqFileUploadAddStrategy,
    type KbqFileUploadAddStrategyValues,
    KbqFileUploadAllowedType,
    kbqFileUploadCaptionContext
} from './file-upload';
import { KbqFileUploadModule } from './file-upload.module';
import { kbqFileUploadLocaleConfigurationProvider } from './file-upload.tokens';
import { KbqFileUploadCaption } from './file-upload-caption';
import { KbqMultipleFileUploadComponent } from './multiple-file-upload.component';
import { KbqFileDropDirective } from './primitives/file-drop';
import { KbqSingleFileUploadComponent } from './single-file-upload.component';

export const dispatchDragEvent = (type: string, { target }: { target: HTMLElement }) => {
    const file = createMockFile('test1.txt', { type: 'text/plain' });
    const dropEvent = new DragEvent(type, {
        dataTransfer: new DataTransfer()
    });

    dropEvent.dataTransfer?.items.add(file);

    target.dispatchEvent(dropEvent);

    return dropEvent;
};

const createFSFile = (name: string, type = '') => {
    const file: Partial<File> = { name, type, size: 0 };

    return {
        name,
        fullPath: name,
        isDirectory: false,
        isFile: true,
        file: (cb: (f: Partial<File>) => void) => cb(file)
    };
};

const createFakeFileItem = (
    name: string,
    type?: string
): { kind: string; webkitGetAsEntry(): Partial<FileSystemFileEntry> } => ({
    kind: 'file',
    webkitGetAsEntry: () => createFSFile(name, type) as Partial<FileSystemFileEntry>
});

function dispatchDropEventWithEntry<T>(fixture: ComponentFixture<T>, fileName = FILE_NAME, type?: string) {
    const fakeDropEvent = createFakeEvent('drop');

    (fakeDropEvent as any).dataTransfer = { items: [createFakeFileItem(fileName, type)] };

    dispatchEvent(fixture.debugElement.query(By.directive(KbqFileDropDirective)).nativeElement, fakeDropEvent);
    fixture.detectChanges();
}

const FILE_NAME = 'test.file';

const createMockFile = (fileName: string = FILE_NAME, options?: FilePropertyBag) =>
    new File(['test'] satisfies BlobPart[], fileName, options);

const createLoadingItem = (fileName: string = FILE_NAME): KbqFileItem => ({
    file: createMockFile(fileName),
    loading: new BehaviorSubject<boolean>(false),
    progress: new BehaviorSubject<number>(0)
});

/** A real `File` with the `fullPath` the drop path adds, so `size` and `name` survive. */
const createDroppedFile = (fileName: string): KbqFile =>
    Object.assign(createMockFile(fileName), { fullPath: fileName });

const getMockedChangeEvent = (fileNameOrFakeFile: string | Partial<File>) => {
    const event = createFakeEvent('change');

    const file = typeof fileNameOrFakeFile === 'string' ? createMockFile(fileNameOrFakeFile) : fileNameOrFakeFile;

    const target = document.createElement('input');

    Object.defineProperty(target, 'files', {
        get: () => ({
            item: (_index: number) => file as File,
            length: 1,
            0: file as File
        })
    });

    Object.defineProperty(event, 'target', {
        get: () => target
    });

    return event;
};

const A11Y_LOCALE = ruRULocaleData.fileUpload.a11y;

const announcementFor = (template: string, fileName: string) => template.replace('{{ fileName }}', fileName);

const getLiveRegionText = <T>(fixture: ComponentFixture<T>): string =>
    fixture.debugElement.query(By.css('[role="status"]')).nativeElement.textContent.trim();

/** The native input is recreated when the file count crosses zero, so it is re-read on every step. */
const addFiles = <T>(fixture: ComponentFixture<T>, fileUpload: KbqMultipleFileUploadComponent, fileNames: string[]) => {
    fileNames.forEach((fileName) => {
        dispatchEvent(fileUpload.input!.nativeElement, getMockedChangeEvent(fileName));
        fixture.detectChanges();
    });
};

const fileItemActionCssClass = 'kbq-file-upload__action';

const fileItemRowCssClass = 'kbq-file-upload__item';

const fileItemTextCssClass = 'kbq-file-item__text';

const ASYNC_VALIDATOR_TIMER_DUE = 1000;

const getAsyncValidator =
    (valid = true): AsyncValidatorFn =>
    (): Observable<ValidationErrors | null> =>
        timer(ASYNC_VALIDATOR_TIMER_DUE).pipe(map(() => (!valid ? { asyncError: { actual: valid } } : null)));

const MAX_FILE_LINES_FOR_TEST = 3;

function readFileAsText(file: File): Observable<string> {
    return new Observable((observer) => {
        const reader = new FileReader();

        reader.onload = () => {
            observer.next(reader.result as string);
            observer.complete();
        };

        reader.onerror = () => {
            observer.error(reader.error);
        };

        reader.readAsText(file);
    });
}

function fileContentLinesValidator(maxLines: number): AsyncValidatorFn {
    return (control: AbstractControl<KbqFileItem | null>): Observable<ValidationErrors | null> => {
        return new Observable((observer) => {
            if (!control.value) {
                observer.next(null);
                observer.complete();

                return;
            }

            const subscription = readFileAsText(control.value.file).subscribe({
                next: (content) => {
                    const lineCount = content.split('\n').length;

                    observer.next(lineCount > maxLines ? { maxLines: { max: maxLines, actual: lineCount } } : null);
                    observer.complete();
                },
                error: () => {
                    observer.next({ fileReadError: true });
                    observer.complete();
                }
            });

            return () => subscription.unsubscribe();
        });
    };
}

describe(KbqMultipleFileUploadComponent.name, () => {
    let component: BasicMultipleFileUpload;
    let fixture: ComponentFixture<BasicMultipleFileUpload>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                KbqFileUploadModule,
                FormsModule,
                ReactiveFormsModule,
                BasicMultipleFileUpload,
                ControlValueAccessorMultipleFileUpload,
                MultipleFileUploadWithAsyncValidator,
                MultipleFileUploadWithInvalidAsyncValidator,
                MultipleFileUploadWithHint,
                MultipleFileUploadWithHintAndError,
                MultipleFileUploadWithLabel,
                TwoWayBindingMultipleFileUpload,
                MultipleFileUploadWithBoundFiles,
                MultipleFileUploadWithErrorStateMatcher
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(BasicMultipleFileUpload);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('with focus and keyboard', () => {
        it('should toggle label focus state on input focused/blurred', async () => {
            vi.useFakeTimers();

            const fileInput: HTMLInputElement = component.fileUpload().input!.nativeElement;

            // Simulate focus via keyboard.
            dispatchKeyboardEvent(fixture.nativeElement, 'keydown', TAB);
            fileInput.focus();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const label: HTMLLabelElement = fixture.nativeElement.querySelector('label');

            expect(label.classList.contains('cdk-keyboard-focused')).toBeTruthy();

            dispatchKeyboardEvent(fixture.nativeElement, 'keydown', TAB);
            fileInput.blur();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(label.classList.contains('cdk-keyboard-focused')).toBeFalsy();
        });

        it('should NOT toggle label focus state on input focus if disabled', async () => {
            vi.useFakeTimers();

            const fileInput: HTMLInputElement = component.fileUpload().input!.nativeElement;

            component.disabled = true;
            fixture.detectChanges();

            // Simulate focus via keyboard.
            dispatchKeyboardEvent(fixture.nativeElement, 'keydown', TAB);
            dispatchFakeEvent(fileInput, 'focusin');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const label: HTMLLabelElement = fixture.nativeElement.querySelector('label');

            expect(label.classList.contains('cdk-keyboard-focused')).toBeFalsy();
        });

        it('should remove file via keydown.delete on the focused remove control', () => {
            component.disabled = false;
            fixture.detectChanges();

            const fileUpload = component.fileUpload();

            dispatchEvent(fileUpload.input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            const filesChangeSpy = vi.fn();
            const subscription = fileUpload.filesChange.subscribe(filesChangeSpy);

            // Dispatched at the control a keyboard user can actually reach, not at the row, which has
            // no tabindex — the row only ever sees the event because it bubbles up from here.
            fixture.debugElement
                .query(By.css(`.${fileItemActionCssClass}`))
                .nativeElement.dispatchEvent(
                    new KeyboardEvent('keydown', { key: 'Delete', keyCode: DELETE, bubbles: true })
                );
            fixture.detectChanges();

            subscription.unsubscribe();

            expect(filesChangeSpy).toHaveBeenCalledTimes(1);
            expect(filesChangeSpy.mock.calls[0][0]).toHaveLength(0);
            expect(component.files).toHaveLength(0);
        });

        // Every row carries the same button, so the localized "Remove" alone announces identically for
        // each one and gives no way to tell which file it deletes.
        it('should name the remove button after the file it removes', () => {
            component.disabled = false;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            const action = fixture.debugElement.query(By.css(`.${fileItemActionCssClass}`)).nativeElement;

            expect(action.getAttribute('aria-label')).toContain(FILE_NAME);
        });

        it('should move focus to the row that took the deleted row place', async () => {
            vi.useFakeTimers();

            component.disabled = false;
            fixture.detectChanges();

            addFiles(fixture, component.fileUpload(), ['a.file', 'b.file', 'c.file']);

            const actions = () => fixture.debugElement.queryAll(By.css(`.${fileItemActionCssClass}`));

            expect(actions()).toHaveLength(3);

            actions()[1].nativeElement.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Delete', keyCode: DELETE, bubbles: true })
            );
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.fileUpload().files.map(({ file }) => file.name)).toEqual(['a.file', 'c.file']);
            expect(document.activeElement).toBe(actions()[1].nativeElement);
        });

        it('should focus the file input when the last row is deleted', async () => {
            vi.useFakeTimers();

            component.disabled = false;
            fixture.detectChanges();

            addFiles(fixture, component.fileUpload(), ['a.file', 'b.file']);

            const actions = fixture.debugElement.queryAll(By.css(`.${fileItemActionCssClass}`));

            actions[1].nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            actions[0].nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(component.fileUpload().input!.nativeElement);
        });
    });

    describe('with accessibility', () => {
        it('should render a multiple file input', () => {
            expect(component.fileUpload().input!.nativeElement.multiple).toBe(true);
        });

        it('should link projected hints through aria-describedby', () => {
            const hintFixture = TestBed.createComponent(MultipleFileUploadWithHint);

            hintFixture.detectChanges();
            // The hint is projected into an `@if (hasHint)` whose condition reads the content query, so
            // it renders on the pass after the query resolves.
            hintFixture.detectChanges();

            const input: HTMLInputElement = hintFixture.componentInstance.fileUpload().input!.nativeElement;
            const hint: HTMLElement = hintFixture.nativeElement.querySelector('kbq-hint');

            expect(input.getAttribute('aria-describedby')).toBe(hint.getAttribute('id'));
        });

        it('should project kbq-error and update aria-describedby with the control error state', () => {
            const hintFixture = TestBed.createComponent(MultipleFileUploadWithHintAndError);

            hintFixture.detectChanges();
            hintFixture.detectChanges();

            const input: HTMLInputElement = hintFixture.componentInstance.fileUpload().input!.nativeElement;
            const hint: HTMLElement = hintFixture.nativeElement.querySelector('kbq-hint');

            expect(hintFixture.nativeElement.querySelector('kbq-error')).toBeNull();
            expect(input.getAttribute('aria-describedby')).toBe(hint.getAttribute('id'));

            hintFixture.componentInstance.control.markAsTouched();
            hintFixture.detectChanges();

            const error: HTMLElement = hintFixture.nativeElement.querySelector('kbq-error');

            expect(error).toBeTruthy();
            expect(input.getAttribute('aria-describedby')).toBe(
                `${error.getAttribute('id')} ${hint.getAttribute('id')}`
            );

            dispatchEvent(input, getMockedChangeEvent(FILE_NAME));
            hintFixture.detectChanges();

            expect(hintFixture.nativeElement.querySelector('kbq-error')).toBeNull();

            const inputAfterAdd = hintFixture.componentInstance.fileUpload().input!.nativeElement;

            expect(inputAfterAdd.getAttribute('aria-describedby')).toBe(hint.getAttribute('id'));
        });

        it('should associate a projected kbq-label with the file input', () => {
            const labelFixture = TestBed.createComponent(MultipleFileUploadWithLabel);

            labelFixture.detectChanges();
            labelFixture.detectChanges();

            const input: HTMLInputElement = labelFixture.componentInstance.fileUpload().input!.nativeElement;
            const label: HTMLLabelElement = labelFixture.nativeElement.querySelector('label.kbq-file-upload__label');

            expect(label.textContent).toContain('Attachments');
            expect(label.htmlFor).toBe(input.id);
            expect(label.id).toBe(`${input.id}-label`);
            expect(input.getAttribute('aria-labelledby')).toBe(`${label.id} ${input.id}-browse`);
        });

        it('should mark a required upload and show the marker when asked', () => {
            const requiredFixture = TestBed.createComponent(MultipleFileUploadWithRequiredLabel);

            requiredFixture.componentInstance.showRequiredMarker = true;
            requiredFixture.detectChanges();
            requiredFixture.detectChanges();

            const input: HTMLInputElement = requiredFixture.componentInstance.fileUpload().input!.nativeElement;
            const label: HTMLLabelElement = requiredFixture.nativeElement.querySelector('label.kbq-file-upload__label');

            expect(input.getAttribute('aria-required')).toBe('true');
            expect(label.classList.contains('kbq-file-upload__label_required')).toBe(true);

            requiredFixture.componentInstance.showRequiredMarker = false;
            requiredFixture.detectChanges();

            expect(input.getAttribute('aria-required')).toBe('true');
            expect(label.classList.contains('kbq-file-upload__label_required')).toBe(false);

            requiredFixture.componentInstance.control.clearValidators();
            requiredFixture.componentInstance.control.updateValueAndValidity();
            requiredFixture.detectChanges();

            expect(input.hasAttribute('aria-required')).toBe(false);
        });

        it('should mark the file input invalid while the control is in an error state', () => {
            const hintFixture = TestBed.createComponent(MultipleFileUploadWithHint);

            hintFixture.detectChanges();

            const input: HTMLInputElement = hintFixture.componentInstance.fileUpload().input!.nativeElement;

            expect(input.hasAttribute('aria-invalid')).toBe(false);

            hintFixture.componentInstance.control.markAsTouched();
            hintFixture.detectChanges();

            expect(input.getAttribute('aria-invalid')).toBe('true');
        });

        it('should mark a row with an error invalid', () => {
            const rowFixture = TestBed.createComponent(TwoWayBindingMultipleFileUpload);
            const row = () => rowFixture.debugElement.query(By.css(`.${fileItemRowCssClass}`)).nativeElement;

            rowFixture.componentInstance.files = [{ file: createMockFile(FILE_NAME) }];
            rowFixture.detectChanges();

            expect(row().hasAttribute('aria-invalid')).toBe(false);

            rowFixture.componentInstance.files = [{ file: createMockFile(FILE_NAME), hasError: true }];
            rowFixture.detectChanges();

            expect(row().getAttribute('aria-invalid')).toBe('true');
        });

        it('should announce an added file', async () => {
            vi.useFakeTimers();

            component.disabled = false;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getLiveRegionText(fixture)).toBe(announcementFor(A11Y_LOCALE.fileAdded, FILE_NAME));
        });

        it('should announce a removed file', async () => {
            vi.useFakeTimers();

            component.disabled = false;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            fixture.debugElement.query(By.css(`.${fileItemActionCssClass}`)).nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getLiveRegionText(fixture)).toBe(announcementFor(A11Y_LOCALE.fileRemoved, FILE_NAME));
        });

        it('should report skipped duplicates through rejected', () => {
            component.disabled = false;
            fixture.detectChanges();

            const duplicate: Partial<File> = { name: FILE_NAME, size: 4, type: '', lastModified: 1700000000000 };
            const rejectedSpy = vi.fn();
            const subscription = component.fileUpload().rejected.subscribe(rejectedSpy);

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(duplicate));
            fixture.detectChanges();
            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(duplicate));
            fixture.detectChanges();

            subscription.unsubscribe();

            expect(rejectedSpy).toHaveBeenCalledTimes(1);
            expect(rejectedSpy.mock.calls[0][0]).toEqual([duplicate]);
        });

        it('should have no violations while empty', async () => {
            await expect(fixture.nativeElement).toHaveNoViolations();
        });

        it('should have no violations with files in the list', async () => {
            component.disabled = false;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            await expect(fixture.nativeElement).toHaveNoViolations();
        });

        it('should have no violations while invalid', async () => {
            const hintFixture = TestBed.createComponent(MultipleFileUploadWithHint);

            hintFixture.detectChanges();
            hintFixture.componentInstance.control.markAsTouched();
            hintFixture.detectChanges();

            await expect(hintFixture.nativeElement).toHaveNoViolations();
        });
    });

    describe('with file queue change', () => {
        const emitRemoveEvent = () => {
            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            fixture.debugElement.query(By.css(`.${fileItemActionCssClass}`)).nativeElement.click();
            fixture.detectChanges();
        };

        it('should add files via input click', () => {
            expect(component.files).toBeUndefined();

            component.disabled = false;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            expect(component.onChange).toHaveBeenCalledTimes(1);
            expect(component.files).toHaveLength(1);
            expect(component.files[0].file.name).toBe(FILE_NAME);
        });

        it('should NOT add files via input click if disabled', () => {
            component.disabled = true;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));

            expect(component.onChange).toHaveBeenCalledTimes(0);
        });

        it('should remove file via button click in a row', () => {
            expect(component.files).toBeUndefined();

            component.disabled = false;
            fixture.detectChanges();

            emitRemoveEvent();

            expect(component.onChange).toHaveBeenCalledTimes(2);
            expect(component.files).toHaveLength(0);
        });

        it('should focus the file input after the last file is removed', async () => {
            vi.useFakeTimers();

            component.disabled = false;
            fixture.detectChanges();

            emitRemoveEvent();

            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(component.fileUpload().input!.nativeElement);
        });

        it('should NOT throw error on detectChanges in handler', () => {
            component.onChange = vi.fn().mockImplementation((files: KbqFileItem[]) => {
                component.files = files;
                component.cdr.detectChanges();
            });

            const fileUpload = component.fileUpload();

            vi.spyOn(fileUpload, 'deleteFile');

            dispatchEvent(fileUpload.input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            const event = createMouseEvent('click');

            expect(() => {
                component.fileUpload().deleteFile(0, event);
                fixture.detectChanges();
            }).not.toThrow();
        });
    });

    describe('with addStrategy input', () => {
        // Same object reused across dispatches so name/size/type/lastModified are guaranteed
        // identical, instead of relying on two `new File(...)` calls landing in the same millisecond.
        const duplicateFile: Partial<File> = { name: FILE_NAME, size: 4, type: '', lastModified: 1700000000000 };
        const otherFile: Partial<File> = { name: 'other.file', size: 4, type: '', lastModified: 1700000000000 };

        // The native input is inside the `@if (!files.length) {...} @else {...}` branch of the
        // template, so it gets destroyed/recreated when the file count crosses zero — must be
        // re-queried before every dispatch rather than cached once.
        const dispatchChange = (file: Partial<File>) => {
            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(file));
            fixture.detectChanges();
        };

        it('should default to concat strategy', () => {
            expect(component.fileUpload().addStrategy()).toBe(KbqFileUploadAddStrategy.Concat);
        });

        describe('concat strategy (default)', () => {
            it('should skip a file that duplicates one already in the list', () => {
                dispatchChange(duplicateFile);
                dispatchChange(duplicateFile);

                expect(component.files).toHaveLength(1);
            });

            it('should still add files that are genuinely different', () => {
                dispatchChange(duplicateFile);
                dispatchChange(otherFile);

                expect(component.files).toHaveLength(2);
            });

            it('should emit filesAdded with an empty array for a skipped duplicate', () => {
                const filesAddedSpy = vi.fn();
                const subscription = component.fileUpload().filesAdded.subscribe(filesAddedSpy);

                dispatchChange(duplicateFile);
                dispatchChange(duplicateFile);

                subscription.unsubscribe();

                expect(filesAddedSpy).toHaveBeenCalledTimes(2);
                expect(filesAddedSpy.mock.calls[1][0]).toHaveLength(0);
            });
        });

        describe('replace strategy', () => {
            beforeEach(() => {
                component.addStrategy.set(KbqFileUploadAddStrategy.Replace);
                fixture.detectChanges();
            });

            it('should replace the list instead of appending on a new selection', () => {
                dispatchChange(duplicateFile);
                dispatchChange(otherFile);

                expect(component.files).toHaveLength(1);
                expect(component.files[0].file.name).toBe('other.file');
            });

            // An empty directory unwraps to zero files, so `filesDropped` can carry an empty array.
            // Replacing the list with it would destroy a selection the user had already built.
            it('should keep the current list when a drop hands over no files', () => {
                const filesChangeSpy = vi.fn();

                dispatchChange(duplicateFile);

                const subscription = component.fileUpload().filesChange.subscribe(filesChangeSpy);

                component.fileUpload().onFileDropped([]);
                fixture.detectChanges();

                subscription.unsubscribe();

                expect(component.files).toHaveLength(1);
                expect(filesChangeSpy).not.toHaveBeenCalled();
            });
        });
    });

    describe('remove button tooltip', () => {
        it('should expose localized tooltip text on the remove button', () => {
            addFiles(fixture, component.fileUpload(), [FILE_NAME]);

            const removeButton = fixture.debugElement.query(By.css(`.kbq-file-upload__action`));

            expect(removeButton.injector.get(KbqTooltipTrigger).content).toBe(
                ruRULocaleData.fileUpload.multiple.remove
            );
            expect(removeButton.nativeElement.getAttribute('aria-label')).toBe(
                `${ruRULocaleData.a11y.remove} ${FILE_NAME}`
            );
        });
    });

    describe('with ellipsis in the center', () => {
        afterEach(() => vi.restoreAllMocks());

        it('should keep the hint for a long file name while the upload is disabled', async () => {
            vi.useFakeTimers();

            // Reading a name the host had to shorten is not an interaction with the control, so blocking the
            // control must not take it away. The single variant never suppressed it; this pins the multiple
            // variant to the same behaviour, which it only diverged from once `kbqTooltipDisabled` started
            // being honoured on a `kbqEllipsisCenter` host.

            // 500ms clears the ellipsis debounce (50ms) and the tooltip enterDelay (400ms).
            const settle = () => vi.advanceTimersByTimeAsync(500);

            vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(100);
            vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(400);

            const fakeFile = new File(['test'], 'very very very very very very very very very long file name.txt');

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(fakeFile));
            fixture.detectChanges();
            await settle();

            component.disabled = true;
            fixture.detectChanges();
            await settle();

            dispatchMouseEvent(
                fixture.debugElement.query(By.css(`.${fileItemTextCssClass}`)).nativeElement,
                'mouseenter'
            );
            fixture.detectChanges();
            await settle();

            expect(document.querySelector('.kbq-tooltip')).toBeTruthy();
        });
    });

    describe('with ControlValueAccessor', () => {
        let fixture: ComponentFixture<ControlValueAccessorMultipleFileUpload>;
        let component: ControlValueAccessorMultipleFileUpload;

        beforeEach(() => {
            fixture = TestBed.createComponent(ControlValueAccessorMultipleFileUpload);
            component = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should toggle the disabled state', () => {
            expect(component.fileUpload().disabled).toBe(false);

            component.control.disable();
            fixture.detectChanges();

            expect(component.fileUpload().disabled).toBe(true);

            component.control.enable();
            fixture.detectChanges();

            expect(component.fileUpload().disabled).toBe(false);
        });

        it('should update file value with setValue', () => {
            expect(component.fileUpload().files.length).toBeFalsy();

            const fakeFile: Partial<File> = createMockFile(FILE_NAME);
            const dt = new DataTransfer();

            dt.items.add(fakeFile as File);

            component.control.setValue(dt.files);

            expect(component.fileUpload().files.length).toBe(1);
        });

        it('should update form control touched on file added via click', () => {
            expect(component.control.touched).toBeFalsy();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            expect(component.control.touched).toBeTruthy();
        });

        it('should update form control touched on blur alone', () => {
            expect(component.control.touched).toBeFalsy();

            dispatchFakeEvent(component.fileUpload().input!.nativeElement, 'focusout', true);
            fixture.detectChanges();

            expect(component.control.touched).toBeTruthy();
        });

        it('should NOT mark the control touched while focus stays inside the uploader', () => {
            const host: HTMLElement = fixture.debugElement.query(
                By.directive(KbqMultipleFileUploadComponent)
            ).nativeElement;
            const event = createFakeEvent('focusout', true);

            Object.defineProperty(event, 'relatedTarget', { get: () => host.querySelector('label') });
            dispatchEvent(component.fileUpload().input!.nativeElement, event);
            fixture.detectChanges();

            expect(component.control.touched).toBeFalsy();
        });

        it('should leave the control pristine on a programmatic value', () => {
            component.control.setValue([{ file: createMockFile(FILE_NAME) }]);

            expect(component.control.pristine).toBe(true);
        });

        // Writing `files` is the model→view direction, the same as `writeValue()`. A template binding is
        // not a user edit, so it must not reach `cvaOnChange` and dirty the control.
        it('should leave the control pristine when files are written as an input', () => {
            component.fileUpload().files = [{ file: createMockFile(FILE_NAME) }];
            fixture.detectChanges();

            expect(component.fileUpload().files).toHaveLength(1);
            expect(component.control.pristine).toBe(true);
            expect(component.control.value).toBeNull();
        });

        it('should emit valueChanges once per programmatic value', () => {
            const valueChangesSpy = vi.fn();
            const subscription = component.control.valueChanges.subscribe(valueChangesSpy);

            component.control.setValue([{ file: createMockFile(FILE_NAME) }]);
            subscription.unsubscribe();

            expect(valueChangesSpy).toHaveBeenCalledTimes(1);
        });

        it('should leave the control pristine after reset', () => {
            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            expect(component.control.dirty).toBe(true);

            component.control.reset();

            expect(component.control.pristine).toBe(true);
        });

        it('should NOT emit filesChange for a programmatic value', () => {
            const filesChangeSpy = vi.fn();
            const subscription = component.fileUpload().filesChange.subscribe(filesChangeSpy);

            component.control.setValue([{ file: createMockFile(FILE_NAME) }]);
            component.control.reset();
            subscription.unsubscribe();

            expect(filesChangeSpy).not.toHaveBeenCalled();
        });
    });

    describe('with upload progress', () => {
        let fixture: ComponentFixture<ControlValueAccessorMultipleFileUpload>;

        const getSpinners = () =>
            fixture.debugElement
                .queryAll(By.directive(KbqProgressSpinner))
                .map(({ componentInstance }) => componentInstance);

        beforeEach(() => {
            fixture = TestBed.createComponent(ControlValueAccessorMultipleFileUpload);
            fixture.detectChanges();
        });

        it('should show the progress of each item while it is loading', () => {
            const [first, second] = [createLoadingItem('first.txt'), createLoadingItem('second.txt')];

            fixture.componentInstance.control.setValue([first, second]);
            fixture.detectChanges();

            expect(getSpinners()).toHaveLength(0);

            second.loading!.next(true);
            second.progress!.next(40);
            fixture.detectChanges();

            expect(getSpinners().map((spinner) => spinner.value())).toEqual([40]);

            second.loading!.next(false);
            fixture.detectChanges();

            expect(getSpinners()).toHaveLength(0);
        });

        it('should stop following the subjects of a removed item', () => {
            const item = createLoadingItem();

            fixture.componentInstance.control.setValue([item]);
            fixture.detectChanges();

            expect(item.loading!.observed).toBe(true);

            fixture.componentInstance.control.setValue([]);
            fixture.detectChanges();

            expect(item.loading!.observed).toBe(false);
            expect(item.progress!.observed).toBe(false);
        });

        it('should keep the subscriptions of the items that stay listed', () => {
            const kept = createLoadingItem('kept.txt');
            const subscribe = vi.spyOn(kept.loading!, 'subscribe');

            fixture.componentInstance.control.setValue([kept]);
            fixture.detectChanges();
            fixture.componentInstance.control.setValue([kept, createLoadingItem('added.txt')]);
            fixture.detectChanges();

            expect(subscribe).toHaveBeenCalledTimes(1);
        });

        it('should follow the subjects that replace those of a listed item', () => {
            const item = createLoadingItem();
            const replaced = item.loading!;

            fixture.componentInstance.control.setValue([item]);
            fixture.detectChanges();

            item.loading = new BehaviorSubject<boolean>(true);
            fixture.componentInstance.control.setValue([item]);
            fixture.detectChanges();

            expect(replaced.observed).toBe(false);
            expect(getSpinners()).toHaveLength(1);
        });

        it('should stop following the subjects once destroyed', () => {
            const item = createLoadingItem();

            fixture.componentInstance.control.setValue([item]);
            fixture.detectChanges();
            fixture.destroy();

            expect(item.loading!.observed).toBe(false);
            expect(item.progress!.observed).toBe(false);
        });
    });

    describe('with async validation', () => {
        describe('using timer-based validator', () => {
            let asyncFixture: ComponentFixture<MultipleFileUploadWithAsyncValidator>;
            let asyncComponent: MultipleFileUploadWithAsyncValidator;

            beforeEach(() => {
                asyncFixture = TestBed.createComponent(MultipleFileUploadWithAsyncValidator);
                asyncComponent = asyncFixture.componentInstance;
                asyncFixture.detectChanges();
            });

            it('should have PENDING status immediately after files are added', async () => {
                vi.useFakeTimers();

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                expect(asyncComponent.control.status).toBe('PENDING');

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);
            });

            it('should have VALID status after async validator resolves', async () => {
                vi.useFakeTimers();

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

                expect(asyncComponent.control.status).toBe('VALID');
            });

            it('should emit PENDING then VALID via statusChanges', async () => {
                vi.useFakeTimers();

                const statuses: FormControlStatus[] = [];
                const subscription = asyncComponent.control.statusChanges.subscribe((status) => statuses.push(status));

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                expect(statuses).toEqual(['PENDING']);

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

                expect(statuses).toEqual(['PENDING', 'VALID']);

                subscription.unsubscribe();
            });
        });

        describe('using invalid timer-based validator', () => {
            let asyncFixture: ComponentFixture<MultipleFileUploadWithInvalidAsyncValidator>;
            let asyncComponent: MultipleFileUploadWithInvalidAsyncValidator;

            beforeEach(() => {
                asyncFixture = TestBed.createComponent(MultipleFileUploadWithInvalidAsyncValidator);
                asyncComponent = asyncFixture.componentInstance;
                asyncFixture.detectChanges();
            });

            it('should have INVALID status after async validator resolves with errors', async () => {
                vi.useFakeTimers();

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

                expect(asyncComponent.control.status).toBe('INVALID');
                expect(asyncComponent.control.errors).toEqual({ asyncError: { actual: false } });
            });

            it('should emit PENDING then INVALID via statusChanges', async () => {
                vi.useFakeTimers();

                const statuses: FormControlStatus[] = [];
                const subscription = asyncComponent.control.statusChanges.subscribe((status) => statuses.push(status));

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                expect(statuses).toEqual(['PENDING']);

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

                expect(statuses).toEqual(['PENDING', 'INVALID']);

                subscription.unsubscribe();
            });
        });
    });

    describe('with file-drop', () => {
        // NOTE: KbqFileDropDirective handles drops via Promise.all + then chains, so tests await a
        // macrotask, by which every hop of the chain has run — the same pattern
        // primitives/file-drop.spec.ts uses for this directive.
        it('should add files via drag-n-drop', async () => {
            expect(component.files).toBeUndefined();

            component.disabled = false;
            fixture.detectChanges();

            dispatchDropEventWithEntry(fixture);

            await new Promise<void>((resolve) => setTimeout(resolve));

            fixture.detectChanges();
            expect(component.onChange).toHaveBeenCalledTimes(1);
            expect(component.files.length).toEqual(1);
            expect(component.files[0].file.name).toBe(FILE_NAME);
        });

        it('should NOT add files via drag-n-drop if disabled', async () => {
            component.disabled = true;
            component.fileUpload().setDisabledState(true);
            fixture.detectChanges();

            dispatchDropEventWithEntry(fixture);

            await new Promise<void>((resolve) => setTimeout(resolve));

            expect(component.onChange).toHaveBeenCalledTimes(0);
        });

        describe('with ControlValueAccessor', () => {
            let cvaFixture: ComponentFixture<ControlValueAccessorMultipleFileUpload>;
            let cvaComponent: ControlValueAccessorMultipleFileUpload;

            beforeEach(() => {
                cvaFixture = TestBed.createComponent(ControlValueAccessorMultipleFileUpload);
                cvaComponent = cvaFixture.componentInstance;
                cvaFixture.detectChanges();
            });

            it('should update form control touched on file dropped', async () => {
                expect(cvaComponent.control.touched).toBeFalsy();

                dispatchDropEventWithEntry(cvaFixture);

                await new Promise<void>((resolve) => setTimeout(resolve));

                cvaFixture.detectChanges();
                expect(cvaComponent.control.touched).toBeTruthy();
            });
        });
    });

    describe('with fullscreen dropzone', () => {
        let dropzoneService: KbqFullScreenDropzoneService;

        beforeEach(() => {
            dropzoneService = fixture.debugElement
                .query(By.directive(KbqMultipleFileUploadComponent))
                .injector.get(KbqFullScreenDropzoneService);
        });

        it('should disable fileDrop directive', async () => {
            component.fullScreenDropZone.set(true);
            fixture.detectChanges();
            await fixture.whenStable();

            dispatchDropEventWithEntry(fixture);

            expect(component.onChange).not.toHaveBeenCalled();
        });

        it('should init dropzone service with provided config', async () => {
            vi.spyOn(dropzoneService, 'init');

            const config: KbqDropzoneData = {
                title: 'TITLE',
                caption: 'CAPTION',
                size: 'compact'
            };

            component.fullScreenDropZone.set(config);
            fixture.detectChanges();
            await fixture.whenStable();

            expect(dropzoneService.init).toHaveBeenCalledWith(config);
        });

        it('should init dropzone service with empty config when boolean true is provided', async () => {
            vi.spyOn(dropzoneService, 'init');

            component.fullScreenDropZone.set(true);
            fixture.detectChanges();
            await fixture.whenStable();

            expect(dropzoneService.init).toHaveBeenCalledWith({});
        });

        it('should stop dropzone service if fullScreen dropzone input changed to false', async () => {
            const stopSpy = vi.spyOn(dropzoneService, 'stop');

            component.fullScreenDropZone.set(true);
            fixture.detectChanges();
            await fixture.whenStable();

            stopSpy.mockClear();

            component.fullScreenDropZone.set(false);
            fixture.detectChanges();

            expect(dropzoneService.stop).toHaveBeenCalled();
        });

        it('should listen to filesDropped via dropzoneService', () => {
            const mockFiles = [
                { ...createMockFile('test1.txt', { type: 'text/plain' }), fullPath: 'test1.txt' },
                { ...createMockFile('test2.txt', { type: 'text/plain' }), fullPath: 'test2.txt' }
            ];

            dropzoneService.filesDropped.emit(mockFiles);

            expect(component.files.length).toEqual(mockFiles.length);
        });

        it('should stop listening to the document once the component is destroyed', async () => {
            component.fullScreenDropZone.set(true);
            fixture.detectChanges();
            await fixture.whenStable();

            const openSpy = vi.spyOn(dropzoneService, 'open');

            fixture.destroy();
            dispatchDragEvent('dragenter', { target: document.body });

            expect(openSpy).not.toHaveBeenCalled();
        });

        it('should keep a single listener set when the config changes', async () => {
            component.fullScreenDropZone.set({ title: 'FIRST' });
            fixture.detectChanges();
            await fixture.whenStable();

            component.fullScreenDropZone.set({ title: 'SECOND' });
            fixture.detectChanges();
            await fixture.whenStable();

            const onDropSpy = vi.spyOn(dropzoneService, 'onDrop');

            dispatchDragEvent('drop', { target: document.body });

            expect(onDropSpy).toHaveBeenCalledTimes(1);
        });
    });

    describe('with two-way binding', () => {
        let twoWayFixture: ComponentFixture<TwoWayBindingMultipleFileUpload>;
        let twoWayComponent: TwoWayBindingMultipleFileUpload;

        beforeEach(() => {
            twoWayFixture = TestBed.createComponent(TwoWayBindingMultipleFileUpload);
            twoWayComponent = twoWayFixture.componentInstance;
            twoWayFixture.detectChanges();
        });

        it('should update bound variable when files are added via input click', () => {
            expect(twoWayComponent.files).toEqual([]);

            dispatchEvent(twoWayComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            twoWayFixture.detectChanges();

            expect(twoWayComponent.files).toHaveLength(1);
            expect(twoWayComponent.files[0].file.name).toBe(FILE_NAME);
        });

        it('should update bound variable when file is removed', () => {
            dispatchEvent(twoWayComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            twoWayFixture.detectChanges();

            twoWayFixture.debugElement.query(By.css(`.${fileItemActionCssClass}`)).nativeElement.click();
            twoWayFixture.detectChanges();

            expect(twoWayComponent.files).toHaveLength(0);
        });

        it('should emit filesChange with updated list when file is added', () => {
            const filesChangeSpy = vi.fn();
            const subscription = twoWayComponent.fileUpload().filesChange.subscribe(filesChangeSpy);

            dispatchEvent(twoWayComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            twoWayFixture.detectChanges();

            subscription.unsubscribe();

            expect(filesChangeSpy).toHaveBeenCalledTimes(1);
            expect(filesChangeSpy.mock.calls[0][0]).toHaveLength(1);
            expect(filesChangeSpy.mock.calls[0][0][0].file.name).toBe(FILE_NAME);
        });

        it('should emit filesChange with updated list when file is removed', () => {
            dispatchEvent(twoWayComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            twoWayFixture.detectChanges();

            const filesChangeSpy = vi.fn();
            const subscription = twoWayComponent.fileUpload().filesChange.subscribe(filesChangeSpy);

            twoWayFixture.debugElement.query(By.css(`.${fileItemActionCssClass}`)).nativeElement.click();
            twoWayFixture.detectChanges();

            subscription.unsubscribe();

            expect(filesChangeSpy).toHaveBeenCalledTimes(1);
            expect(filesChangeSpy.mock.calls[0][0]).toHaveLength(0);
        });
    });

    describe('with bindings that turn undefined', () => {
        it('should clear the files', () => {
            const filesFixture = TestBed.createComponent(MultipleFileUploadWithBoundFiles);

            filesFixture.componentInstance.files = [createLoadingItem()];
            filesFixture.detectChanges();

            expect(filesFixture.componentInstance.fileUpload().files).toHaveLength(1);

            filesFixture.componentInstance.files = undefined;
            filesFixture.detectChanges();

            expect(filesFixture.componentInstance.fileUpload().files).toEqual([]);
            expect(filesFixture.nativeElement.querySelectorAll(`.${fileItemRowCssClass}`)).toHaveLength(0);
        });

        it('should fall back to the default error state matcher', () => {
            const matcherFixture = TestBed.createComponent(MultipleFileUploadWithErrorStateMatcher);

            matcherFixture.detectChanges();

            const fileUpload: HTMLElement = matcherFixture.nativeElement.querySelector('.kbq-file-upload');

            expect(fileUpload.classList).toContain('kbq-error');

            matcherFixture.componentInstance.errorStateMatcher = undefined;
            matcherFixture.detectChanges();

            expect(fileUpload.classList).not.toContain('kbq-error');
        });
    });
});

describe(KbqSingleFileUploadComponent.name, () => {
    let component: BasicSingleFileUpload;
    let fixture: ComponentFixture<BasicSingleFileUpload>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                KbqFileUploadModule,
                FormsModule,
                ReactiveFormsModule,
                BasicSingleFileUpload,
                ControlValueAccessorSingleFileUpload,
                SingleFileUploadWithAsyncValidator,
                SingleFileUploadWithInvalidAsyncValidator,
                SingleFileUploadWithFileReaderValidator,
                SingleFileUploadWithHint,
                SingleFileUploadWithHintAndError,
                SingleFileUploadWithLabel,
                TwoWayBindingSingleFileUpload,
                SingleFileUploadWithErrorStateMatcher
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(BasicSingleFileUpload);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('with focus and keyboard', () => {
        it('should toggle label focus state on input focused/blurred', async () => {
            vi.useFakeTimers();

            const fileInput: HTMLInputElement = component.fileUpload().input!.nativeElement;

            // Simulate focus via keyboard.
            dispatchKeyboardEvent(fixture.nativeElement, 'keydown', TAB);
            fileInput.focus();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const label: HTMLLabelElement = fixture.nativeElement.querySelector('label');

            expect(label.classList.contains('cdk-keyboard-focused')).toBeTruthy();

            dispatchKeyboardEvent(fixture.nativeElement, 'keydown', TAB);
            fileInput.blur();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(label.classList.contains('cdk-keyboard-focused')).toBeFalsy();
        });

        it('should NOT toggle label focus state on input focus if disabled', async () => {
            vi.useFakeTimers();

            const fileInput: HTMLInputElement = component.fileUpload().input!.nativeElement;

            component.disabled = true;
            fixture.detectChanges();

            // Simulate focus via keyboard.
            dispatchKeyboardEvent(fixture.nativeElement, 'keydown', TAB);
            dispatchFakeEvent(fileInput, 'focusin');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const label: HTMLLabelElement = fixture.nativeElement.querySelector('label');

            expect(label.classList.contains('cdk-keyboard-focused')).toBeFalsy();
        });

        it('should remove file via button keydown.delete', () => {
            component.disabled = false;
            fixture.detectChanges();
            const fileUpload = component.fileUpload();

            dispatchEvent(fileUpload.input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            const fileChangeSpy = vi.fn();
            const subscription = fileUpload.fileChange.subscribe(fileChangeSpy);

            component.elementRef.nativeElement
                .querySelector(`.${fileItemActionCssClass}`)
                .dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', keyCode: DELETE, bubbles: true }));
            fixture.detectChanges();

            subscription.unsubscribe();

            expect(fileChangeSpy).toHaveBeenCalledTimes(1);
            expect(fileChangeSpy.mock.calls[0][0]).toBeNull();
            expect(component.file).toBeNull();
        });
    });

    describe('with accessibility', () => {
        it('should render a single-selection file input', () => {
            // A `multiple` dialog for a field that keeps `files[0]` discards the rest without a word.
            expect(component.fileUpload().input!.nativeElement.multiple).toBe(false);
        });

        it('should stay single-selection even when multiple is set on the host', () => {
            // The host directive used to forward `multiple`, which put the dialog back into
            // multi-select on a component that keeps one file.
            const multipleFixture = TestBed.createComponent(SingleFileUploadMarkedMultiple);

            multipleFixture.detectChanges();

            expect(multipleFixture.componentInstance.fileUpload().input!.nativeElement.multiple).toBe(false);
        });

        it('should link projected hints through aria-describedby', () => {
            const hintFixture = TestBed.createComponent(SingleFileUploadWithHint);

            hintFixture.detectChanges();
            // The hint is projected into an `@if (hasHint)` whose condition reads the content query, so
            // it renders on the pass after the query resolves.
            hintFixture.detectChanges();

            const input: HTMLInputElement = hintFixture.componentInstance.fileUpload().input!.nativeElement;
            const hint: HTMLElement = hintFixture.nativeElement.querySelector('kbq-hint');

            expect(input.getAttribute('aria-describedby')).toBe(hint.getAttribute('id'));
        });

        it('should project kbq-error and update aria-describedby with the control error state', () => {
            const hintFixture = TestBed.createComponent(SingleFileUploadWithHintAndError);

            hintFixture.detectChanges();
            hintFixture.detectChanges();

            const input: HTMLInputElement = hintFixture.componentInstance.fileUpload().input!.nativeElement;
            const hint: HTMLElement = hintFixture.nativeElement.querySelector('kbq-hint');

            expect(hintFixture.nativeElement.querySelector('kbq-error')).toBeNull();
            expect(input.getAttribute('aria-describedby')).toBe(hint.getAttribute('id'));

            hintFixture.componentInstance.control.markAsTouched();
            hintFixture.detectChanges();

            const error: HTMLElement = hintFixture.nativeElement.querySelector('kbq-error');

            expect(error).toBeTruthy();
            expect(input.getAttribute('aria-describedby')).toBe(
                `${error.getAttribute('id')} ${hint.getAttribute('id')}`
            );

            hintFixture.componentInstance.control.removeValidators(Validators.required);
            hintFixture.componentInstance.control.updateValueAndValidity();
            hintFixture.detectChanges();

            expect(hintFixture.nativeElement.querySelector('kbq-error')).toBeNull();
            expect(
                hintFixture.componentInstance.fileUpload().input!.nativeElement.getAttribute('aria-describedby')
            ).toBe(hint.getAttribute('id'));
        });

        it('should associate a projected kbq-label with the file input', () => {
            const labelFixture = TestBed.createComponent(SingleFileUploadWithLabel);

            labelFixture.detectChanges();
            labelFixture.detectChanges();

            const input: HTMLInputElement = labelFixture.componentInstance.fileUpload().input!.nativeElement;
            const label: HTMLLabelElement = labelFixture.nativeElement.querySelector('label.kbq-file-upload__label');

            expect(label.textContent).toContain('Attachment');
            expect(label.htmlFor).toBe(input.id);
            expect(label.id).toBe(`${input.id}-label`);
            expect(input.getAttribute('aria-labelledby')).toBe(`${label.id} ${input.id}-browse`);
        });

        it('should mark an upload with Validators.required and show the marker when asked', () => {
            const requiredFixture = TestBed.createComponent(SingleFileUploadWithRequiredLabel);

            requiredFixture.detectChanges();
            requiredFixture.detectChanges();

            const upload = requiredFixture.componentInstance.fileUpload();
            const input: HTMLInputElement = upload.input!.nativeElement;
            const label: HTMLLabelElement = requiredFixture.nativeElement.querySelector('label.kbq-file-upload__label');

            expect(upload.showRequiredMarker).toBeInstanceOf(Function);
            expect(upload.showRequiredMarker()).toBe(false);
            expect(input.hasAttribute('aria-required')).toBe(false);
            expect(label.classList.contains('kbq-file-upload__label_required')).toBe(false);

            requiredFixture.componentInstance.control.addValidators(Validators.required);
            requiredFixture.componentInstance.control.updateValueAndValidity();
            requiredFixture.componentInstance.showRequiredMarker = true;
            requiredFixture.detectChanges();

            expect(upload.showRequiredMarker()).toBe(true);
            expect(input.getAttribute('aria-required')).toBe('true');
            expect(label.classList.contains('kbq-file-upload__label_required')).toBe(true);
        });

        it('should take the required marker from KBQ_FORM_FIELD_DEFAULT_OPTIONS', () => {
            const requiredFixture = TestBed.createComponent(SingleFileUploadWithDefaultRequiredMarker);

            requiredFixture.detectChanges();
            requiredFixture.detectChanges();

            const label: HTMLLabelElement = requiredFixture.nativeElement.querySelector('label.kbq-file-upload__label');

            expect(label.classList.contains('kbq-file-upload__label_required')).toBe(true);
        });

        it('should point the projected label at the file input when the host has an id', () => {
            const labelFixture = TestBed.createComponent(SingleFileUploadWithHostId);

            labelFixture.detectChanges();
            labelFixture.detectChanges();

            const host: HTMLElement = labelFixture.nativeElement.querySelector('kbq-single-file-upload');
            const input: HTMLInputElement = labelFixture.componentInstance.fileUpload().input!.nativeElement;
            const label: HTMLLabelElement = labelFixture.nativeElement.querySelector('label.kbq-file-upload__label');

            expect(host.id).toBe('attachments');
            expect(input.id).not.toBe(host.id);
            expect(label.htmlFor).toBe(input.id);
            expect(document.getElementById(input.id)).toBe(input);
        });

        it('should point the projected label at the file input when the multiple host has an id', () => {
            const labelFixture = TestBed.createComponent(MultipleFileUploadWithHostId);

            labelFixture.detectChanges();
            labelFixture.detectChanges();

            const host: HTMLElement = labelFixture.nativeElement.querySelector('kbq-multiple-file-upload');
            const input: HTMLInputElement = labelFixture.componentInstance.fileUpload().input!.nativeElement;
            const label: HTMLLabelElement = labelFixture.nativeElement.querySelector('label.kbq-file-upload__label');

            expect(host.id).toBe('attachments');
            expect(input.id).not.toBe(host.id);
            expect(label.htmlFor).toBe(input.id);
            expect(document.getElementById(input.id)).toBe(input);
        });

        it('should keep the file input id distinct when host id and inputId match', () => {
            const labelFixture = TestBed.createComponent(SingleFileUploadWithCollidingIds);

            labelFixture.detectChanges();
            labelFixture.detectChanges();

            const host: HTMLElement = labelFixture.nativeElement.querySelector('kbq-single-file-upload');
            const input: HTMLInputElement = labelFixture.componentInstance.fileUpload().input!.nativeElement;

            expect(input.id).toBe('attachments-file');
            expect(host.id).toBe('attachments');
            expect(document.getElementById(input.id)).toBe(input);
        });

        it('should give every browse input an id other than the host id in mixed mode', () => {
            const mixedFixture = TestBed.createComponent(SingleFileUploadMixedWithHostId);

            mixedFixture.detectChanges();
            mixedFixture.detectChanges();

            const host: HTMLElement = mixedFixture.nativeElement.querySelector('kbq-single-file-upload');
            const inputs = Array.from(host.querySelectorAll<HTMLInputElement>('input[type="file"]'));

            expect(inputs.length).toBe(2);
            inputs.forEach((input) => {
                expect(input.id).not.toBe(host.id);
                expect(document.getElementById(input.id)).toBe(input);
            });
        });

        it('should treat ngModel with the required attribute like Validators.required', () => {
            const requiredFixture = TestBed.createComponent(SingleFileUploadWithNgModelRequired);

            requiredFixture.detectChanges();
            requiredFixture.detectChanges();

            const input: HTMLInputElement = requiredFixture.componentInstance.fileUpload().input!.nativeElement;
            const label: HTMLLabelElement = requiredFixture.nativeElement.querySelector('label.kbq-file-upload__label');

            expect(input.getAttribute('aria-required')).toBe('true');
            expect(label.classList.contains('kbq-file-upload__label_required')).toBe(true);
        });

        it('should treat the required attribute like Validators.required for marker and aria-required', () => {
            const requiredFixture = TestBed.createComponent(SingleFileUploadWithRequiredAttribute);

            requiredFixture.detectChanges();
            requiredFixture.detectChanges();

            const input: HTMLInputElement = requiredFixture.componentInstance.fileUpload().input!.nativeElement;
            const label: HTMLLabelElement = requiredFixture.nativeElement.querySelector('label.kbq-file-upload__label');

            expect(input.getAttribute('aria-required')).toBe('true');
            expect(label.classList.contains('kbq-file-upload__label_required')).toBe(true);
        });

        it('should not project kbq-error when only the selected file has hasError', () => {
            const hintFixture = TestBed.createComponent(SingleFileUploadWithHintAndError);

            hintFixture.componentInstance.control.setValue({ file: createMockFile(FILE_NAME), hasError: true });
            hintFixture.componentInstance.control.updateValueAndValidity();
            hintFixture.detectChanges();

            expect(hintFixture.nativeElement.querySelector('kbq-error')).toBeNull();
        });

        it('should mark the file input invalid while the control is in an error state', () => {
            const hintFixture = TestBed.createComponent(SingleFileUploadWithHint);

            hintFixture.detectChanges();

            const input: HTMLInputElement = hintFixture.componentInstance.fileUpload().input!.nativeElement;

            expect(input.hasAttribute('aria-invalid')).toBe(false);

            hintFixture.componentInstance.control.markAsTouched();
            hintFixture.detectChanges();

            expect(input.getAttribute('aria-invalid')).toBe('true');
        });

        it('should announce an added file', async () => {
            vi.useFakeTimers();

            component.disabled = false;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getLiveRegionText(fixture)).toBe(announcementFor(A11Y_LOCALE.fileAdded, FILE_NAME));
        });

        it('should announce a removed file', async () => {
            vi.useFakeTimers();

            component.disabled = false;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            component.elementRef.nativeElement.querySelector(`.${fileItemActionCssClass}`).click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getLiveRegionText(fixture)).toBe(announcementFor(A11Y_LOCALE.fileRemoved, FILE_NAME));
        });

        it('should report the files a drop discarded through rejected', async () => {
            component.disabled = false;
            fixture.detectChanges();

            const rejectedSpy = vi.fn();
            const subscription = component.fileUpload().rejected.subscribe(rejectedSpy);
            const dropped = [createDroppedFile('kept.file'), createDroppedFile('dropped.file')];

            component.fileUpload().onFileDropped(dropped);
            fixture.detectChanges();

            await new Promise<void>((resolve) => setTimeout(resolve));

            subscription.unsubscribe();

            expect(component.fileUpload().file?.file.name).toBe('kept.file');
            expect(rejectedSpy).toHaveBeenCalledTimes(1);
            expect(rejectedSpy.mock.calls[0][0]).toEqual([dropped[1]]);
        });

        it('should have no violations while empty', async () => {
            await expect(fixture.nativeElement).toHaveNoViolations();
        });

        it('should have no violations with a file selected', async () => {
            component.disabled = false;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            await expect(fixture.nativeElement).toHaveNoViolations();
        });

        it('should have no violations while invalid', async () => {
            const hintFixture = TestBed.createComponent(SingleFileUploadWithHint);

            hintFixture.detectChanges();
            hintFixture.componentInstance.control.markAsTouched();
            hintFixture.detectChanges();

            await expect(hintFixture.nativeElement).toHaveNoViolations();
        });
    });

    describe('with accepted file types', () => {
        // `accept` is forwarded to the native input and nothing else: it filters the OS dialog, and a
        // dropped file never meets it. Rejection is a validator's job — see `FileValidators`.
        it('should join accept into the native input attribute', () => {
            component.accept = ['.pdf', '.png'];
            fixture.detectChanges();

            expect(component.fileUpload().input!.nativeElement.accept).toBe('.pdf,.png');
        });

        it('should fall back to any file type when accept is empty', () => {
            expect(component.fileUpload().input!.nativeElement.accept).toBe('*/*');
        });

        it('should still add a dropped file that accept does not cover', async () => {
            component.disabled = false;
            component.accept = ['.pdf'];
            fixture.detectChanges();

            dispatchDropEventWithEntry(fixture, 'test.test');

            await new Promise<void>((resolve) => setTimeout(resolve));

            fixture.detectChanges();

            expect(component.fileUpload().file?.file.name).toBe('test.test');
        });
    });

    describe('with file queue change', () => {
        const emitRemoveEvent = () => {
            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            component.elementRef.nativeElement.querySelector(`.${fileItemActionCssClass}`).click();
            fixture.detectChanges();
        };

        it('should add file via input click', () => {
            component.disabled = false;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            expect(component.onChange).toHaveBeenCalledTimes(1);
            expect(component.onChange.mock.calls[0][0].file.name).toBe(FILE_NAME);
        });

        it('should NOT add file via input click if disabled', () => {
            expect(component.file).toBeUndefined();

            component.disabled = true;
            fixture.detectChanges();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));

            expect(component.onChange).toHaveBeenCalledTimes(0);
            expect(component.file).toBeUndefined();
        });

        it('should remove file via button click', () => {
            expect(component.file).toBeUndefined();

            component.disabled = false;
            fixture.detectChanges();

            emitRemoveEvent();

            expect(component.onChange).toHaveBeenCalledTimes(2);
            expect(component.file).toBeNull();
        });

        it('should focus the file input after the last file is removed', async () => {
            vi.useFakeTimers();

            component.disabled = false;
            fixture.detectChanges();

            emitRemoveEvent();

            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(component.fileUpload().input!.nativeElement);
        });
    });

    describe('remove button tooltip', () => {
        it('should expose localized tooltip text on the remove button', () => {
            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            const removeButton = fixture.debugElement.query(By.css(`.kbq-file-upload__action`));

            expect(removeButton.injector.get(KbqTooltipTrigger).content).toBe(ruRULocaleData.fileUpload.single.remove);
            expect(removeButton.nativeElement.getAttribute('aria-label')).toBe(ruRULocaleData.a11y.remove);
        });
    });

    describe('with ellipsis in the center', () => {
        afterEach(() => vi.restoreAllMocks());

        it('should add tooltip and ellipsis in the center for a file with a long name', async () => {
            vi.useFakeTimers();

            component.disabled = false;
            fixture.detectChanges();

            // jsdom lays nothing out, so `KbqEllipsisCenterDirective` would measure the name as fitting and
            // suppress its hint. Both sides of its fit test have to be stubbed for the name to count as long
            // — which also means this case says nothing about the layout itself; that is covered by
            // `KbqSingleFileUploadComponent truncates a long file name without horizontal scroll` in
            // `e2e.playwright-spec.ts`, at the same 320px the multiple variant is pinned to.
            vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(100);
            vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(400);

            const fakeFile = new File(['test'], 'very very very very very very very very very long file name.txt');

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(fakeFile));
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            dispatchMouseEvent(
                fixture.debugElement.query(By.css(`.${fileItemTextCssClass}`)).nativeElement,
                'mouseenter'
            );
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const tooltipInstance = document.querySelector('.kbq-tooltip');

            expect(tooltipInstance).toBeTruthy();
        });
    });

    describe('with ControlValueAccessor', () => {
        let fixture: ComponentFixture<ControlValueAccessorSingleFileUpload>;
        let component: ControlValueAccessorSingleFileUpload;

        beforeEach(() => {
            fixture = TestBed.createComponent(ControlValueAccessorSingleFileUpload);
            component = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should toggle the disabled state', () => {
            expect(component.fileUpload().disabled).toBe(false);

            component.control.disable();
            fixture.detectChanges();

            expect(component.fileUpload().disabled).toBe(true);

            component.control.enable();
            fixture.detectChanges();

            expect(component.fileUpload().disabled).toBe(false);
        });

        it('should update file value with setValue', () => {
            expect(component.fileUpload().file).toBeFalsy();

            const fakeFile = createMockFile(FILE_NAME);

            component.control.setValue(fakeFile);

            expect(component.fileUpload().file).toBeTruthy();
        });

        it('should update form control touched on file added via click', () => {
            expect(component.control.touched).toBeFalsy();

            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            expect(component.control.touched).toBeTruthy();
        });

        it('should update form control touched on blur alone', () => {
            expect(component.control.touched).toBeFalsy();

            dispatchFakeEvent(component.fileUpload().input!.nativeElement, 'focusout', true);
            fixture.detectChanges();

            expect(component.control.touched).toBeTruthy();
        });

        it('should NOT mark the control touched while focus stays inside the uploader', () => {
            const host: HTMLElement = fixture.debugElement.query(
                By.directive(KbqSingleFileUploadComponent)
            ).nativeElement;
            const event = createFakeEvent('focusout', true);

            Object.defineProperty(event, 'relatedTarget', { get: () => host.querySelector('label') });
            dispatchEvent(component.fileUpload().input!.nativeElement, event);
            fixture.detectChanges();

            expect(component.control.touched).toBeFalsy();
        });

        it('should leave the control pristine on a programmatic value', () => {
            component.control.setValue({ file: createMockFile(FILE_NAME) });

            expect(component.control.pristine).toBe(true);
        });

        // Writing `file` is the model→view direction, the same as `writeValue()`. A template binding is
        // not a user edit, so it must not reach `cvaOnChange` and dirty the control.
        it('should leave the control pristine when file is written as an input', () => {
            component.fileUpload().file = { file: createMockFile(FILE_NAME) };
            fixture.detectChanges();

            expect(component.fileUpload().file).toBeTruthy();
            expect(component.control.pristine).toBe(true);
            expect(component.control.value).toBeNull();
        });

        it('should emit valueChanges once per programmatic value', () => {
            const valueChangesSpy = vi.fn();
            const subscription = component.control.valueChanges.subscribe(valueChangesSpy);

            component.control.setValue({ file: createMockFile(FILE_NAME) });
            subscription.unsubscribe();

            expect(valueChangesSpy).toHaveBeenCalledTimes(1);
        });

        it('should leave the control pristine after reset', () => {
            dispatchEvent(component.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            fixture.detectChanges();

            expect(component.control.dirty).toBe(true);

            component.control.reset();

            expect(component.control.pristine).toBe(true);
        });

        it('should NOT emit fileChange for a programmatic value', () => {
            const fileChangeSpy = vi.fn();
            const subscription = component.fileUpload().fileChange.subscribe(fileChangeSpy);

            component.control.setValue({ file: createMockFile(FILE_NAME) });
            component.control.reset();
            subscription.unsubscribe();

            expect(fileChangeSpy).not.toHaveBeenCalled();
        });
    });

    describe('with upload progress', () => {
        let fixture: ComponentFixture<ControlValueAccessorSingleFileUpload>;

        const getSpinner = () => fixture.debugElement.query(By.directive(KbqProgressSpinner));

        beforeEach(() => {
            fixture = TestBed.createComponent(ControlValueAccessorSingleFileUpload);
            fixture.detectChanges();
        });

        it('should show the progress the item reports while it is loading', () => {
            const item = createLoadingItem();

            fixture.componentInstance.control.setValue(item);
            fixture.detectChanges();

            expect(getSpinner()).toBeNull();

            item.loading!.next(true);
            item.progress!.next(40);
            fixture.detectChanges();

            expect(getSpinner().componentInstance.value()).toBe(40);

            item.loading!.next(false);
            fixture.detectChanges();

            expect(getSpinner()).toBeNull();
        });

        it('should follow an item without subjects as not loading', () => {
            fixture.componentInstance.control.setValue({ file: createMockFile() });
            fixture.detectChanges();

            expect(fixture.debugElement.query(By.css('.kbq-file-item'))).not.toBeNull();
            expect(getSpinner()).toBeNull();
        });
    });

    describe('with async validation', () => {
        describe('using timer-based validator', () => {
            let asyncFixture: ComponentFixture<SingleFileUploadWithAsyncValidator>;
            let asyncComponent: SingleFileUploadWithAsyncValidator;

            beforeEach(() => {
                asyncFixture = TestBed.createComponent(SingleFileUploadWithAsyncValidator);
                asyncComponent = asyncFixture.componentInstance;
                asyncFixture.detectChanges();
            });

            it('should have PENDING status immediately after file is selected', async () => {
                vi.useFakeTimers();

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                expect(asyncComponent.control.status).toBe('PENDING');

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);
            });

            it('should have VALID status after async validator resolves', async () => {
                vi.useFakeTimers();

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

                expect(asyncComponent.control.status).toBe('VALID');
            });

            it('should emit PENDING then VALID via statusChanges', async () => {
                vi.useFakeTimers();

                const statuses: FormControlStatus[] = [];
                const subscription = asyncComponent.control.statusChanges.subscribe((status) => statuses.push(status));

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                expect(statuses).toEqual(['PENDING']);

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

                expect(statuses).toEqual(['PENDING', 'VALID']);

                subscription.unsubscribe();
            });
        });

        describe('using invalid timer-based validator', () => {
            let asyncFixture: ComponentFixture<SingleFileUploadWithInvalidAsyncValidator>;
            let asyncComponent: SingleFileUploadWithInvalidAsyncValidator;

            beforeEach(() => {
                asyncFixture = TestBed.createComponent(SingleFileUploadWithInvalidAsyncValidator);
                asyncComponent = asyncFixture.componentInstance;
                asyncFixture.detectChanges();
            });

            it('should have INVALID status after async validator resolves with errors', async () => {
                vi.useFakeTimers();

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

                expect(asyncComponent.control.status).toBe('INVALID');
                expect(asyncComponent.control.errors).toEqual({ asyncError: { actual: false } });
            });

            it('should emit PENDING then INVALID via statusChanges', async () => {
                vi.useFakeTimers();

                const statuses: FormControlStatus[] = [];
                const subscription = asyncComponent.control.statusChanges.subscribe((status) => statuses.push(status));

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                expect(statuses).toEqual(['PENDING']);

                await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

                expect(statuses).toEqual(['PENDING', 'INVALID']);

                subscription.unsubscribe();
            });
        });

        describe('using FileReader-based validator', () => {
            let asyncFixture: ComponentFixture<SingleFileUploadWithFileReaderValidator>;
            let asyncComponent: SingleFileUploadWithFileReaderValidator;
            let originalFileReader: typeof FileReader;

            const setupFileReaderMock = (content: string, shouldError = false) => {
                // A `function`, not an arrow: the mock is called with `new`.
                (global as any).FileReader = vi.fn().mockImplementation(function () {
                    const reader: any = { result: null, onload: null, onerror: null };

                    reader.readAsText = function () {
                        setTimeout(() => {
                            if (shouldError) {
                                reader.onerror?.(new Event('error'));
                            } else {
                                reader.result = content;
                                reader.onload?.(new Event('load'));
                            }
                        }, 0);
                    };

                    return reader;
                });
            };

            beforeEach(() => {
                originalFileReader = global.FileReader;
                asyncFixture = TestBed.createComponent(SingleFileUploadWithFileReaderValidator);
                asyncComponent = asyncFixture.componentInstance;
                asyncFixture.detectChanges();
            });

            afterEach(() => {
                global.FileReader = originalFileReader;
            });

            it('should have VALID status when file content is within line limit', async () => {
                vi.useFakeTimers();

                // 2 lines — below MAX_FILE_LINES_FOR_TEST (3)
                const content = Array.from({ length: 2 }, (_, i) => `line${i}`).join('\n');

                setupFileReaderMock(content);

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                expect(asyncComponent.control.status).toBe('PENDING');

                await vi.advanceTimersByTimeAsync(0);

                expect(asyncComponent.control.status).toBe('VALID');
                expect(asyncComponent.control.errors).toBeNull();
            });

            it('should have INVALID status when file content exceeds line limit', async () => {
                vi.useFakeTimers();

                // 4 lines — exceeds MAX_FILE_LINES_FOR_TEST (3)
                const content = Array.from({ length: 4 }, (_, i) => `line${i}`).join('\n');

                setupFileReaderMock(content);

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                expect(asyncComponent.control.status).toBe('PENDING');

                await vi.advanceTimersByTimeAsync(0);

                expect(asyncComponent.control.status).toBe('INVALID');
                expect(asyncComponent.control.errors).toEqual({
                    maxLines: { max: MAX_FILE_LINES_FOR_TEST, actual: 4 }
                });
            });

            it('should have INVALID status with fileReadError when FileReader fails', async () => {
                vi.useFakeTimers();

                setupFileReaderMock('', true);

                dispatchEvent(asyncComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
                asyncFixture.detectChanges();

                await vi.advanceTimersByTimeAsync(0);

                expect(asyncComponent.control.status).toBe('INVALID');
                expect(asyncComponent.control.errors).toEqual({ fileReadError: true });
            });
        });
    });

    describe('with file-drop', () => {
        // see note in the multi-component `with file-drop` block — same constraint applies here.
        it('should add file via drag-n-drop', async () => {
            expect(component.file).toBeUndefined();

            component.disabled = false;
            fixture.detectChanges();

            dispatchDropEventWithEntry(fixture);

            await new Promise<void>((resolve) => setTimeout(resolve));

            fixture.detectChanges();
            expect(component.onChange).toHaveBeenCalledTimes(1);
            expect(component.file?.file.name).toBe(FILE_NAME);
        });

        it('should NOT add file via drag-n-drop if disabled', async () => {
            component.disabled = true;
            component.fileUpload().setDisabledState(true);
            fixture.detectChanges();

            dispatchDropEventWithEntry(fixture);

            await new Promise<void>((resolve) => setTimeout(resolve));

            expect(component.onChange).toHaveBeenCalledTimes(0);
            expect(component.file).toBeUndefined();
        });

        describe('with ControlValueAccessor', () => {
            let cvaFixture: ComponentFixture<ControlValueAccessorSingleFileUpload>;
            let cvaComponent: ControlValueAccessorSingleFileUpload;

            beforeEach(() => {
                cvaFixture = TestBed.createComponent(ControlValueAccessorSingleFileUpload);
                cvaComponent = cvaFixture.componentInstance;
                cvaFixture.detectChanges();
            });

            it('should update form control touched on file dropped', async () => {
                expect(cvaComponent.control.touched).toBeFalsy();

                dispatchDropEventWithEntry(cvaFixture);

                await new Promise<void>((resolve) => setTimeout(resolve));

                cvaFixture.detectChanges();
                expect(cvaComponent.control.touched).toBeTruthy();
            });
        });
    });

    describe('with fullscreen dropzone', () => {
        let dropzoneService: KbqFullScreenDropzoneService;

        beforeEach(() => {
            dropzoneService = fixture.debugElement
                .query(By.directive(KbqSingleFileUploadComponent))
                .injector.get(KbqFullScreenDropzoneService);
        });

        it('should disable fileDrop directive', async () => {
            component.fullScreenDropZone.set(true);
            fixture.detectChanges();
            await fixture.whenStable();

            dispatchDropEventWithEntry(fixture);

            expect(component.onChange).not.toHaveBeenCalled();
        });

        it('should init dropzone service with provided config', async () => {
            vi.spyOn(dropzoneService, 'init');

            const config: KbqDropzoneData = {
                title: 'TITLE',
                caption: 'CAPTION',
                size: 'compact'
            };

            component.fullScreenDropZone.set(config);
            fixture.detectChanges();
            await fixture.whenStable();

            expect(dropzoneService.init).toHaveBeenCalledWith(config);
        });

        it('should init dropzone service with empty config when boolean true is provided', async () => {
            vi.spyOn(dropzoneService, 'init');

            component.fullScreenDropZone.set(true);
            fixture.detectChanges();
            await fixture.whenStable();

            expect(dropzoneService.init).toHaveBeenCalledWith({});
        });

        it('should stop dropzone service if fullScreen dropzone input changed to false', async () => {
            const stopSpy = vi.spyOn(dropzoneService, 'stop');

            component.fullScreenDropZone.set(true);
            fixture.detectChanges();
            await fixture.whenStable();

            stopSpy.mockClear();

            component.fullScreenDropZone.set(false);
            fixture.detectChanges();

            expect(dropzoneService.stop).toHaveBeenCalled();
        });

        it('should listen to filesDropped via dropzoneService', () => {
            const mockFiles = [{ ...createMockFile('test1.txt', { type: 'text/plain' }), fullPath: 'test1.txt' }];

            dropzoneService.filesDropped.emit(mockFiles);

            expect(component.file?.file).toEqual(mockFiles[0]);
        });

        it('should handle a dropped file once after the config changes', async () => {
            vi.useFakeTimers();

            component.fullScreenDropZone.set({ title: 'FIRST' });
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            component.fullScreenDropZone.set({ title: 'SECOND' });
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            const onFileDroppedSpy = vi.spyOn(component.fileUpload(), 'onFileDropped');

            dropzoneService.filesDropped.emit([createDroppedFile('test1.txt')]);

            expect(onFileDroppedSpy).toHaveBeenCalledTimes(1);
            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('with two-way binding', () => {
        let twoWayFixture: ComponentFixture<TwoWayBindingSingleFileUpload>;
        let twoWayComponent: TwoWayBindingSingleFileUpload;

        beforeEach(() => {
            twoWayFixture = TestBed.createComponent(TwoWayBindingSingleFileUpload);
            twoWayComponent = twoWayFixture.componentInstance;
            twoWayFixture.detectChanges();
        });

        it('should update bound variable when a file is selected via input click', () => {
            expect(twoWayComponent.file).toBeNull();

            dispatchEvent(twoWayComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            twoWayFixture.detectChanges();

            expect(twoWayComponent.file?.file.name).toBe(FILE_NAME);
        });

        it('should update bound variable to null when file is removed', () => {
            dispatchEvent(twoWayComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            twoWayFixture.detectChanges();

            twoWayComponent.elementRef.nativeElement.querySelector(`.${fileItemActionCssClass}`).click();
            twoWayFixture.detectChanges();

            expect(twoWayComponent.file).toBeNull();
        });

        it('should emit fileChange with the selected file', () => {
            const fileChangeSpy = vi.fn();
            const subscription = twoWayComponent.fileUpload().fileChange.subscribe(fileChangeSpy);

            dispatchEvent(twoWayComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            twoWayFixture.detectChanges();

            subscription.unsubscribe();

            expect(fileChangeSpy).toHaveBeenCalledTimes(1);
            expect(fileChangeSpy.mock.calls[0][0]?.file.name).toBe(FILE_NAME);
        });

        it('should emit fileChange with null when file is removed', () => {
            dispatchEvent(twoWayComponent.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
            twoWayFixture.detectChanges();

            const fileChangeSpy = vi.fn();
            const subscription = twoWayComponent.fileUpload().fileChange.subscribe(fileChangeSpy);

            twoWayComponent.elementRef.nativeElement.querySelector(`.${fileItemActionCssClass}`).click();
            twoWayFixture.detectChanges();

            subscription.unsubscribe();

            expect(fileChangeSpy).toHaveBeenCalledTimes(1);
            expect(fileChangeSpy.mock.calls[0][0]).toBeNull();
        });

        it('should clear the file once the bound file turns undefined', () => {
            twoWayComponent.file = createLoadingItem();
            twoWayFixture.detectChanges();

            expect(twoWayComponent.fileUpload().file).not.toBeNull();

            twoWayComponent.file = undefined;
            twoWayFixture.detectChanges();

            expect(twoWayComponent.fileUpload().file).toBeNull();
            expect(
                twoWayComponent.elementRef.nativeElement.querySelector('.kbq-single-file-upload_selected')
            ).toBeNull();
        });
    });

    describe('with errorStateMatcher', () => {
        it('should fall back to the default matcher once the bound one turns undefined', () => {
            const matcherFixture = TestBed.createComponent(SingleFileUploadWithErrorStateMatcher);

            matcherFixture.detectChanges();

            const fileUpload: HTMLElement = matcherFixture.nativeElement.querySelector('.kbq-file-upload');

            expect(fileUpload.classList).toContain('kbq-error');

            matcherFixture.componentInstance.errorStateMatcher = undefined;
            matcherFixture.detectChanges();

            expect(fileUpload.classList).not.toContain('kbq-error');
        });
    });
});

describe('KbqFileUpload called from an effect', () => {
    beforeEach(() => vi.useFakeTimers());

    afterEach(() => vi.useRealTimers());

    it('should not make an effect that deletes a file of a multiple upload run again', async () => {
        const fixture = TestBed.createComponent(MultipleFileUploadDrivenByEffect);
        const host = fixture.componentInstance;

        fixture.detectChanges();
        host.remove.set(true);
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        expect(host.fileUpload().files.map(({ file }) => file.name)).toEqual(['second.txt', 'third.txt']);

        dispatchEvent(host.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        expect(host.fileUpload().files.map(({ file }) => file.name)).toEqual(['second.txt', 'third.txt', FILE_NAME]);
        expect(host.runs).toBe(1);
    });

    it('should not make an effect that deletes the file of a single upload re-run when a file is added', async () => {
        const fixture = TestBed.createComponent(SingleFileUploadDrivenByEffect);
        const host = fixture.componentInstance;

        fixture.detectChanges();
        host.remove.set(true);
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        dispatchEvent(host.fileUpload().input!.nativeElement, getMockedChangeEvent(FILE_NAME));
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        expect(host.fileUpload().file?.file.name).toBe(FILE_NAME);
        expect(host.runs).toBe(1);
    });
});

describe('KbqFullScreenDropzoneService', () => {
    let service: KbqFullScreenDropzoneService;
    let overlay: Overlay;
    let document: Document;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [KbqFullScreenDropzoneService]
        });

        service = TestBed.inject(KbqFullScreenDropzoneService);
        overlay = TestBed.inject(Overlay);
        document = TestBed.inject(DOCUMENT);
    });

    afterEach(() => {
        service.stop();
    });

    it('should create overlay if not already attached', () => {
        const create = vi.spyOn(overlay, 'create');

        service.open();

        expect(create).toHaveBeenCalledWith({
            hasBackdrop: false,
            panelClass: ['kbq-dropzone-overlay', 'kbq-fullscreen-dropzone'],
            width: '100%',
            height: '100%',
            positionStrategy: expect.any(Object)
        });
    });

    it('should handle close when overlay is not open', () => {
        expect(() => service.close()).not.toThrow();
    });

    it('should create overlay with correct configuration', () => {
        vi.spyOn(overlay, 'create');

        service.open();

        expect(overlay.create).toHaveBeenCalledWith({
            hasBackdrop: false,
            panelClass: ['kbq-dropzone-overlay', 'kbq-fullscreen-dropzone'],
            width: '100%',
            height: '100%',
            positionStrategy: expect.any(Object)
        });
    });

    describe('init', () => {
        it('should set up dragenter event listener', () => {
            const config: KbqDropzoneData = { title: 'Drop files' };

            vi.spyOn(service, 'open');

            service.init(config);

            dispatchDragEvent('dragenter', { target: document.body });

            expect(service.open).toHaveBeenCalledWith(config);
        });

        it('should set up dragleave event listener and close overlay', () => {
            vi.spyOn(service, 'close');

            service.init();

            const dragleaveEvent = new DragEvent('dragleave', {
                relatedTarget: null
            });

            document.body.dispatchEvent(dragleaveEvent);

            expect(service.close).toHaveBeenCalled();
        });

        it('should not close overlay on dragleave if related target is inside current target', () => {
            vi.spyOn(service, 'close');

            service.init();

            const childElement = document.createElement('div');

            document.body.appendChild(childElement);

            const dragleaveEvent = new DragEvent('dragleave', {
                relatedTarget: childElement
            });

            Object.defineProperty(dragleaveEvent, 'currentTarget', {
                value: document.body,
                writable: true
            });

            document.body.dispatchEvent(dragleaveEvent);

            expect(service.close).not.toHaveBeenCalled();
        });

        it('should set up drop event listener', () => {
            vi.spyOn(service, 'onDrop');
            vi.spyOn(service, 'close');

            service.init();

            const dropEvent = dispatchDragEvent('drop', { target: document.body });

            expect(service.onDrop).toHaveBeenCalledWith(dropEvent);
            expect(service.close).toHaveBeenCalled();
        });

        it('should pass config to open method', () => {
            const config: KbqDropzoneData = {
                title: 'TEST',
                caption: 'CAPTION',
                size: 'normal'
            };

            vi.spyOn(service, 'open');

            service.init(config);

            dispatchDragEvent('dragenter', { target: document.body });

            expect(service.open).toHaveBeenCalledWith(config);
        });
    });

    describe('stop', () => {
        it('should replace the previous listener set when init runs again', () => {
            const openSpy = vi.spyOn(service, 'open');

            service.init({ title: 'FIRST' });
            service.init({ title: 'SECOND' });

            dispatchDragEvent('dragenter', { target: document.body });

            expect(openSpy).toHaveBeenCalledTimes(1);
            expect(openSpy).toHaveBeenCalledWith({ title: 'SECOND' });
        });

        it('should stop listening once destroyed', () => {
            vi.spyOn(service, 'open');

            service.init();
            service.ngOnDestroy();

            dispatchDragEvent('dragenter', { target: document.body });

            expect(service.open).not.toHaveBeenCalled();
        });

        it('should unsubscribe from all event listeners', () => {
            vi.spyOn(service, 'open');

            service.init();
            service.stop();

            dispatchDragEvent('dragenter', { target: document.body });

            expect(service.open).not.toHaveBeenCalled();
        });

        it('should prevent future events after stop is called', () => {
            vi.spyOn(service, 'close');

            service.init();
            service.stop();

            dispatchDragEvent('dragleave', { target: document.body });

            expect(service.close).not.toHaveBeenCalled();
        });
    });
});

describe('KbqLocalDropzone', () => {
    let component: TestLocalDropzone;
    let fixture: ComponentFixture<TestLocalDropzone>;
    let directive: KbqLocalDropzone;
    let directiveElement: HTMLElement;
    let overlay: Overlay;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [TestLocalDropzone]
        });

        fixture = TestBed.createComponent(TestLocalDropzone);
        component = fixture.componentInstance;
        overlay = TestBed.inject(Overlay);

        fixture.detectChanges();

        const directiveDebugElement = fixture.debugElement.query(
            (de) => de.injector.get(KbqLocalDropzone, null) !== null
        );

        directive = directiveDebugElement.injector.get(KbqLocalDropzone);
        directiveElement = directiveDebugElement.nativeElement;
    });

    afterEach(() => {
        directive.close();
    });

    it('should set up dragenter listener on host element', () => {
        vi.spyOn(directive, 'open');

        dispatchDragEvent('dragenter', { target: directiveElement });

        expect(directive.open).toHaveBeenCalled();
    });

    describe('connectedTo', () => {
        it('should connect filesDropped to single file upload component', () => {
            const connectedComponent = component.singleFileUpload();

            vi.spyOn(connectedComponent, 'onFileDropped');
            component.connectedComponent = connectedComponent;
            fixture.detectChanges();

            const files = [{ ...createMockFile('test.txt'), fullPath: 'test.txt' }];

            directive.filesDropped.emit(files);

            expect(connectedComponent.onFileDropped).toHaveBeenCalledWith(files);
        });

        it('should connect filesDropped to multiple file upload component', () => {
            const connectedComponent = component.multipleFileUpload();

            vi.spyOn(connectedComponent, 'onFileDropped');
            component.connectedComponent = connectedComponent;
            fixture.detectChanges();

            const mockFiles = [
                { ...createMockFile('test1.txt', { type: 'text/plain' }), fullPath: 'test1.txt' },
                { ...createMockFile('test2.txt', { type: 'text/plain' }), fullPath: 'test2.txt' }
            ];

            directive.filesDropped.emit(mockFiles);

            expect(connectedComponent.onFileDropped).toHaveBeenCalledWith(mockFiles);
        });

        it('should handle connectedTo being undefined', () => {
            component.connectedComponent = undefined;
            fixture.detectChanges();

            const mockFiles = [
                { ...createMockFile('test1.txt', { type: 'text/plain' }), fullPath: 'test1.txt' }
            ];

            expect(() => directive.filesDropped.emit(mockFiles)).not.toThrow();
        });
    });

    describe('open', () => {
        it('should create overlay with correct configuration', () => {
            vi.spyOn(overlay, 'create');
            directive.open();

            expect(overlay.create).toHaveBeenCalledWith({
                hasBackdrop: false,
                panelClass: ['kbq-dropzone-overlay', 'kbq-local-dropzone'],
                width: directiveElement.offsetWidth,
                height: directiveElement.offsetHeight,
                positionStrategy: expect.any(Object)
            });
        });

        it('should call init after attaching overlay', () => {
            vi.spyOn<any, any>(directive, 'init');

            directive.open();

            expect((directive as any).init).toHaveBeenCalled();
        });
    });

    describe('close', () => {
        it('should handle close when overlay is not open', () => {
            expect(() => directive.close()).not.toThrow();
        });
    });

    describe('init', () => {
        beforeEach(() => {
            directive.open();
        });

        it('should close overlay on dragleave when leaving overlay bounds', () => {
            const overlayRef: OverlayRef = (directive as any).overlayRef;

            vi.spyOn(directive, 'close');

            const dragleaveEvent = new DragEvent('dragleave', {
                relatedTarget: null
            });

            overlayRef.overlayElement.dispatchEvent(dragleaveEvent);

            expect(directive.close).toHaveBeenCalled();
        });

        it('should not close overlay on dragleave if related target is inside overlay', () => {
            const overlayRef: OverlayRef = (directive as any).overlayRef;

            vi.spyOn(directive, 'close');

            const childElement = document.createElement('div');

            overlayRef.overlayElement.appendChild(childElement);

            const dragleaveEvent = new DragEvent('dragleave', {
                relatedTarget: childElement
            });

            Object.defineProperty(dragleaveEvent, 'currentTarget', {
                value: overlayRef.overlayElement,
                writable: true
            });

            overlayRef.overlayElement.dispatchEvent(dragleaveEvent);

            expect(directive.close).not.toHaveBeenCalled();
        });

        it('should handle drop event and close overlay', () => {
            const overlayRef: OverlayRef = (directive as any).overlayRef;

            vi.spyOn(directive, 'onDrop');
            vi.spyOn(directive, 'close');

            const dropEvent = dispatchDragEvent('drop', { target: overlayRef.overlayElement });

            expect(directive.onDrop).toHaveBeenCalledWith(dropEvent);
            expect(directive.close).toHaveBeenCalled();
        });

        it('should not initialize if overlayRef is undefined', () => {
            directive.close();
            (directive as any).overlayRef = undefined;

            expect(() => (directive as any).init()).not.toThrow();
        });

        it('should not keep listeners on a disposed overlay element', () => {
            const disposed: HTMLElement = ((directive as any).overlayRef as OverlayRef).overlayElement;

            vi.spyOn(directive, 'onDrop');

            directive.close();
            dispatchDragEvent('drop', { target: disposed });

            expect(directive.onDrop).not.toHaveBeenCalled();
        });
    });

    describe('createOverlay', () => {
        it('should create overlay positioned relative to host element', () => {
            const positionStrategy = overlay.position();

            vi.spyOn(overlay, 'position').mockImplementation(() => positionStrategy);
            const flexibleConnectedToSpy = vi.spyOn(positionStrategy, 'flexibleConnectedTo');

            directive.open();

            expect(flexibleConnectedToSpy).toHaveBeenCalledWith(directiveElement);
        });

        it('should use element dimensions for overlay size', () => {
            vi.spyOn(overlay, 'create');

            // Set specific dimensions
            directiveElement.style.width = '300px';
            directiveElement.style.height = '250px';

            directive.open();

            expect(overlay.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    width: directiveElement.offsetWidth,
                    height: directiveElement.offsetHeight
                })
            );
        });
    });
});

describe(KbqFileUploadEmptyState.name, () => {
    const classListOf = (fixture: ComponentFixture<unknown>): DOMTokenList =>
        fixture.debugElement.query(By.directive(KbqFileUploadEmptyState)).nativeElement.classList;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [FileUploadEmptyStateWithSize] }).compileComponents();
    });

    // `size` was a plain @Input the constructor could assign, and this subclass assigned 'big' to it
    // right after super(). An input() cannot be written, so the subclass redeclares the input with
    // its own default instead — the size it renders at without a binding has to stay 'big'.
    it('should default to the big size', () => {
        const fixture = TestBed.createComponent(FileUploadEmptyStateWithSize);

        fixture.detectChanges();

        expect(classListOf(fixture)).toContain('kbq-empty-state_big');
    });

    it('should let a bound size override the default', () => {
        const fixture = TestBed.createComponent(FileUploadEmptyStateWithSize);

        fixture.componentInstance.size.set('compact');
        fixture.detectChanges();

        expect(classListOf(fixture)).toContain('kbq-empty-state_compact');
        expect(classListOf(fixture)).not.toContain('kbq-empty-state_big');
    });
});

@Component({
    selector: 'file-upload-empty-state-with-size',
    imports: [KbqFileUploadEmptyState],
    template: `
        @if (size(); as size) {
            <kbq-file-upload-empty-state [size]="size" [title]="'Title'" />
        } @else {
            <kbq-file-upload-empty-state [title]="'Title'" />
        }
    `
})
class FileUploadEmptyStateWithSize {
    readonly size = signal<KbqDefaultSizes | null>(null);
}

@Component({
    selector: 'basic-single-file-upload',
    imports: [KbqFileUploadModule, FormsModule, ReactiveFormsModule],
    template: `
        <div style="max-width: 350px;">
            <kbq-single-file-upload
                #fileUpload
                [accept]="accept"
                [disabled]="disabled"
                [fullScreenDropZone]="fullScreenDropZone()"
                (fileChange)="onChange($event)"
            />
        </div>
    `
})
class BasicSingleFileUpload {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    elementRef = inject_1(ElementRef);
    disabled: boolean;
    file: KbqFileItem | null;
    accept: string[] = [];
    readonly fullScreenDropZone = signal<KbqDropzoneData | boolean | undefined>(undefined);
    onChange = vi.fn().mockImplementation((file: KbqFileItem) => {
        this.file = file;
    });
}

@Component({
    selector: 'control-value-accessor-single-file-upload',
    imports: [KbqFileUploadModule, FormsModule, ReactiveFormsModule],
    template: `
        <div style="max-width: 350px;">
            <kbq-file-upload #fileUpload [formControl]="control" [accept]="accept" (fileChange)="onChange($event)" />
        </div>
    `
})
class ControlValueAccessorSingleFileUpload {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    elementRef = inject_1(ElementRef);
    file: KbqFileItem | null;
    accept: string[] = [];
    control = new FormControl();
    onChange = vi.fn().mockImplementation((file: KbqFileItem) => {
        this.file = file;
    });
}

@Component({
    selector: 'control-value-accessor-multiple-file-upload',
    imports: [KbqFileUploadModule, FormsModule, ReactiveFormsModule],
    template: `
        <div style="max-width: 350px;">
            <kbq-multiple-file-upload
                #fileUpload
                [disabled]="disabled"
                [fullScreenDropZone]="fullScreenDropZone()"
                [addStrategy]="addStrategy()"
                (filesChange)="onChange($event)"
            />
        </div>
    `
})
class BasicMultipleFileUpload {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');

    elementRef = inject_1(ElementRef);
    cdr = inject_1(ChangeDetectorRef);
    disabled: boolean;
    files: KbqFileItem[];
    readonly fullScreenDropZone = signal<KbqDropzoneData | boolean | undefined>(undefined);
    readonly addStrategy = signal<KbqFileUploadAddStrategyValues>(KbqFileUploadAddStrategy.Concat);
    onChange = vi.fn().mockImplementation((files: KbqFileItem[]) => {
        this.files = files;
    });
}

@Component({
    selector: 'control-value-accessor-multiple-file-upload',
    imports: [KbqFileUploadModule, FormsModule, ReactiveFormsModule],
    template: `
        <div style="max-width: 350px;">
            <kbq-multiple-file-upload
                #fileUpload
                [formControl]="control"
                [accept]="accept"
                (filesChange)="onChange($event)"
            />
        </div>
    `
})
class ControlValueAccessorMultipleFileUpload {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');

    elementRef = inject_1(ElementRef);
    files: KbqFileItem[];
    accept: string[] = [];
    control = new FormControl();
    onChange = vi.fn().mockImplementation((files: KbqFileItem[]) => {
        this.files = files;
    });
}

@Component({
    selector: 'single-file-upload-with-async-validator',
    imports: [KbqFileUploadModule, ReactiveFormsModule],
    template: `
        <kbq-file-upload #fileUpload [formControl]="control" />
    `
})
class SingleFileUploadWithAsyncValidator {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    elementRef = inject_1(ElementRef);
    readonly control = new FormControl<KbqFileItem | null>(null, {
        asyncValidators: [getAsyncValidator()]
    });
}

@Component({
    selector: 'single-file-upload-with-invalid-async-validator',
    imports: [KbqFileUploadModule, ReactiveFormsModule],
    template: `
        <kbq-file-upload #fileUpload [formControl]="control" />
    `
})
class SingleFileUploadWithInvalidAsyncValidator {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    elementRef = inject_1(ElementRef);
    readonly control = new FormControl<KbqFileItem | null>(null, {
        asyncValidators: [getAsyncValidator(false)]
    });
}

@Component({
    selector: 'single-file-upload-with-file-reader-validator',
    imports: [KbqFileUploadModule, ReactiveFormsModule],
    template: `
        <kbq-file-upload #fileUpload [formControl]="control" />
    `
})
class SingleFileUploadWithFileReaderValidator {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    elementRef = inject_1(ElementRef);
    readonly control = new FormControl<KbqFileItem | null>(null, {
        asyncValidators: [fileContentLinesValidator(MAX_FILE_LINES_FOR_TEST)]
    });
}

@Component({
    selector: 'multiple-file-upload-with-async-validator',
    imports: [KbqFileUploadModule, ReactiveFormsModule],
    template: `
        <kbq-multiple-file-upload #fileUpload [formControl]="control" />
    `
})
class MultipleFileUploadWithAsyncValidator {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');

    elementRef = inject_1(ElementRef);
    readonly control = new FormControl<KbqFileItem[] | null>(null, {
        asyncValidators: [getAsyncValidator()]
    });
}

@Component({
    selector: 'multiple-file-upload-with-invalid-async-validator',
    imports: [KbqFileUploadModule, ReactiveFormsModule],
    template: `
        <kbq-multiple-file-upload #fileUpload [formControl]="control" />
    `
})
class MultipleFileUploadWithInvalidAsyncValidator {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');

    elementRef = inject_1(ElementRef);
    readonly control = new FormControl<KbqFileItem[] | null>(null, {
        asyncValidators: [getAsyncValidator(false)]
    });
}

@Component({
    selector: 'multiple-file-upload-with-hint',
    imports: [KbqFileUploadModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-multiple-file-upload #fileUpload [formControl]="control">
            <kbq-hint>Up to 5 MB</kbq-hint>
        </kbq-multiple-file-upload>
    `
})
class MultipleFileUploadWithHint {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');

    readonly control = new FormControl<KbqFileItem[] | null>(null, { validators: [Validators.required] });
}

@Component({
    selector: 'multiple-file-upload-with-hint-and-error',
    imports: [KbqFileUploadModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-multiple-file-upload #fileUpload [formControl]="control">
            <kbq-error>File required</kbq-error>
            <kbq-hint>Up to 5 MB</kbq-hint>
        </kbq-multiple-file-upload>
    `
})
class MultipleFileUploadWithHintAndError {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');

    readonly control = new FormControl<KbqFileItem[] | null>(null, { validators: [Validators.required] });
}

@Component({
    selector: 'single-file-upload-with-hint',
    imports: [KbqFileUploadModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-single-file-upload #fileUpload [formControl]="control">
            <kbq-hint>Up to 5 MB</kbq-hint>
        </kbq-single-file-upload>
    `
})
class SingleFileUploadWithHint {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    readonly control = new FormControl<KbqFileItem | null>(null, { validators: [Validators.required] });
}

@Component({
    selector: 'multiple-file-upload-with-label',
    imports: [KbqFileUploadModule, KbqFormFieldModule],
    template: `
        <kbq-multiple-file-upload #fileUpload>
            <kbq-label>Attachments</kbq-label>
        </kbq-multiple-file-upload>
    `
})
class MultipleFileUploadWithLabel {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');
}

@Component({
    selector: 'single-file-upload-with-label',
    imports: [KbqFileUploadModule, KbqFormFieldModule],
    template: `
        <kbq-single-file-upload #fileUpload>
            <kbq-label>Attachment</kbq-label>
        </kbq-single-file-upload>
    `
})
class SingleFileUploadWithLabel {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');
}

@Component({
    selector: 'single-file-upload-with-host-id',
    imports: [KbqFileUploadModule, KbqFormFieldModule],
    template: `
        <kbq-single-file-upload #fileUpload id="attachments">
            <kbq-label>Attachment</kbq-label>
        </kbq-single-file-upload>
    `
})
class SingleFileUploadWithHostId {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');
}

@Component({
    selector: 'multiple-file-upload-with-host-id',
    imports: [KbqFileUploadModule, KbqFormFieldModule],
    template: `
        <kbq-multiple-file-upload #fileUpload id="attachments">
            <kbq-label>Attachments</kbq-label>
        </kbq-multiple-file-upload>
    `
})
class MultipleFileUploadWithHostId {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');
}

@Component({
    selector: 'single-file-upload-with-colliding-ids',
    imports: [KbqFileUploadModule, KbqFormFieldModule],
    template: `
        <kbq-single-file-upload #fileUpload id="attachments" inputId="attachments">
            <kbq-label>Attachment</kbq-label>
        </kbq-single-file-upload>
    `
})
class SingleFileUploadWithCollidingIds {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');
}

@Component({
    selector: 'single-file-upload-mixed-with-host-id',
    imports: [KbqFileUploadModule, KbqFormFieldModule],
    template: `
        <kbq-single-file-upload #fileUpload id="attachments" allowed="mixed">
            <kbq-label>Attachment</kbq-label>
        </kbq-single-file-upload>
    `
})
class SingleFileUploadMixedWithHostId {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');
}

@Component({
    selector: 'single-file-upload-with-required-attribute',
    imports: [KbqFileUploadModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-single-file-upload #fileUpload required showRequiredMarker [formControl]="control">
            <kbq-label>Attachment</kbq-label>
        </kbq-single-file-upload>
    `
})
class SingleFileUploadWithRequiredAttribute {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    readonly control = new FormControl<KbqFileItem | null>(null);
}

@Component({
    selector: 'single-file-upload-with-ngmodel-required',
    imports: [KbqFileUploadModule, KbqFormFieldModule, FormsModule],
    template: `
        <kbq-single-file-upload #fileUpload required showRequiredMarker [(ngModel)]="model">
            <kbq-label>Attachment</kbq-label>
        </kbq-single-file-upload>
    `
})
class SingleFileUploadWithNgModelRequired {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    model: KbqFileItem | null = null;
}

@Component({
    selector: 'single-file-upload-with-required-label',
    imports: [KbqFileUploadModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-single-file-upload #fileUpload [formControl]="control" [showRequiredMarker]="showRequiredMarker">
            <kbq-label>Attachment</kbq-label>
        </kbq-single-file-upload>
    `
})
class SingleFileUploadWithRequiredLabel {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    readonly control = new FormControl<KbqFileItem | null>(null);
    showRequiredMarker = false;
}

@Component({
    selector: 'single-file-upload-with-default-required-marker',
    imports: [KbqFileUploadModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-single-file-upload #fileUpload [formControl]="control">
            <kbq-label>Attachment</kbq-label>
        </kbq-single-file-upload>
    `,
    providers: [kbqFormFieldDefaultOptionsProvider({ showRequiredMarker: true })]
})
class SingleFileUploadWithDefaultRequiredMarker {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    readonly control = new FormControl<KbqFileItem | null>(null, { validators: [Validators.required] });
}

@Component({
    selector: 'multiple-file-upload-with-required-label',
    imports: [KbqFileUploadModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-multiple-file-upload #fileUpload [formControl]="control" [showRequiredMarker]="showRequiredMarker">
            <kbq-label>Attachments</kbq-label>
        </kbq-multiple-file-upload>
    `
})
class MultipleFileUploadWithRequiredLabel {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');

    readonly control = new FormControl<KbqFileItem[] | null>(null, { validators: [Validators.required] });
    showRequiredMarker = false;
}

@Component({
    selector: 'single-file-upload-with-hint-and-error',
    imports: [KbqFileUploadModule, KbqFormFieldModule, ReactiveFormsModule],
    template: `
        <kbq-single-file-upload #fileUpload [formControl]="control">
            <kbq-error>File required</kbq-error>
            <kbq-hint>Up to 5 MB</kbq-hint>
        </kbq-single-file-upload>
    `
})
class SingleFileUploadWithHintAndError {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    readonly control = new FormControl<KbqFileItem | null>(null, { validators: [Validators.required] });
}

@Component({
    selector: 'single-file-upload-marked-multiple',
    imports: [KbqFileUploadModule],
    template: `
        <kbq-single-file-upload #fileUpload multiple />
    `
})
class SingleFileUploadMarkedMultiple {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');
}

@Component({
    selector: 'two-way-binding-multiple-file-upload',
    imports: [KbqFileUploadModule],
    template: `
        <kbq-multiple-file-upload #fileUpload [(files)]="files" />
    `
})
class TwoWayBindingMultipleFileUpload {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');

    files: KbqFileItem[] = [];
}

@Component({
    selector: 'two-way-binding-single-file-upload',
    imports: [KbqFileUploadModule],
    template: `
        <kbq-single-file-upload #fileUpload [(file)]="file" />
    `
})
class TwoWayBindingSingleFileUpload {
    readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

    elementRef = inject_1(ElementRef);
    file: KbqFileItem | null | undefined = null;
}

@Component({
    selector: 'multiple-file-upload-with-bound-files',
    imports: [KbqFileUploadModule],
    template: `
        <kbq-multiple-file-upload #fileUpload [files]="files" />
    `
})
class MultipleFileUploadWithBoundFiles {
    readonly fileUpload = viewChild.required<KbqMultipleFileUploadComponent>('fileUpload');

    files: KbqFileItem[] | undefined = [];
}

const alwaysErrorStateMatcher: ErrorStateMatcher = { isErrorState: () => true };

@Component({
    selector: 'multiple-file-upload-with-error-state-matcher',
    imports: [KbqFileUploadModule, ReactiveFormsModule],
    template: `
        <kbq-multiple-file-upload [formControl]="control" [errorStateMatcher]="errorStateMatcher" />
    `
})
class MultipleFileUploadWithErrorStateMatcher {
    readonly control = new FormControl<KbqFileItem[] | null>(null);
    errorStateMatcher: ErrorStateMatcher | undefined = alwaysErrorStateMatcher;
}

@Component({
    selector: 'single-file-upload-with-error-state-matcher',
    imports: [KbqFileUploadModule, ReactiveFormsModule],
    template: `
        <kbq-single-file-upload [formControl]="control" [errorStateMatcher]="errorStateMatcher" />
    `
})
class SingleFileUploadWithErrorStateMatcher {
    readonly control = new FormControl<KbqFileItem | null>(null);
    errorStateMatcher: ErrorStateMatcher | undefined = alwaysErrorStateMatcher;
}

// Test host component
@Component({
    selector: 'test-local-dropzone',
    imports: [KbqLocalDropzone, KbqMultipleFileUploadComponent, KbqSingleFileUploadComponent],
    template: `
        <div kbqLocalDropzone style="width: 200px; height: 150px;" [kbqConnectedTo]="connectedComponent">Drop zone</div>

        <kbq-multiple-file-upload />
        <kbq-single-file-upload />
    `
})
class TestLocalDropzone {
    readonly multipleFileUpload = viewChild.required(KbqMultipleFileUploadComponent);
    readonly singleFileUpload = viewChild.required(KbqSingleFileUploadComponent);

    connectedComponent?: KbqSingleFileUploadComponent | KbqMultipleFileUploadComponent;
}

describe('file upload localization', () => {
    @Component({
        imports: [KbqSingleFileUploadComponent],
        template: `
            <kbq-single-file-upload #fileUpload [localeOverrides]="configuration" />
        `
    })
    class TestApp {
        readonly fileUpload = viewChild.required<KbqSingleFileUploadComponent>('fileUpload');

        configuration: KbqPartialLocaleData | undefined;
    }

    const createComponent = (providers: Provider[] = []): ComponentFixture<TestApp> => {
        TestBed.configureTestingModule({ providers });

        const fixture = TestBed.createComponent(TestApp);

        fixture.detectChanges();

        return fixture;
    };

    const browseLink = (fixture: ComponentFixture<TestApp>): string =>
        fixture.componentInstance.fileUpload().localeConfiguration().single.browseLink;

    it('should follow the active locale', () => {
        const fixture = createComponent([kbqLocaleServiceProvider()]);

        expect(browseLink(fixture)).toBe(ruRULocaleData.fileUpload.single.browseLink);

        TestBed.inject(KBQ_LOCALE_SERVICE).setLocale('en-US');
        fixture.detectChanges();

        expect(browseLink(fixture)).toBe(enUSLocaleData.fileUpload.single.browseLink);
    });

    // The inversion this migration ships: the labels used to be frozen by whoever provided them.
    it('should keep an override pinned across a locale switch', () => {
        const fixture = createComponent([
            kbqLocaleServiceProvider(),
            kbqFileUploadLocaleConfigurationProvider({ single: { browseLink: 'Pick one' } })
        ]);

        TestBed.inject(KBQ_LOCALE_SERVICE).setLocale('en-US');
        fixture.detectChanges();

        expect(browseLink(fixture)).toBe('Pick one');
        expect(fixture.componentInstance.fileUpload().localeConfiguration().single.captionText).toBe(
            enUSLocaleData.fileUpload.single.captionText
        );
    });

    it('should let a per-instance binding win over the provider', () => {
        const fixture = createComponent([
            kbqFileUploadLocaleConfigurationProvider({ single: { browseLink: 'Provided' } })
        ]);

        fixture.componentInstance.configuration = { fileUpload: { single: { browseLink: 'Bound' } } };
        fixture.detectChanges();

        expect(browseLink(fixture)).toBe('Bound');
    });
});

describe('file upload caption without the browse link', () => {
    @Component({
        imports: [KbqMultipleFileUploadComponent, KbqSingleFileUploadComponent],
        template: `
            <kbq-multiple-file-upload allowed="mixed" />
            <kbq-single-file-upload allowed="mixed" />
        `
    })
    class TestApp {}

    // A locale text without the `{{ browseLink }}` placeholder has no link to split the caption around
    it('should show the whole text as the caption in the mixed mode', () => {
        TestBed.configureTestingModule({
            providers: [
                kbqFileUploadLocaleConfigurationProvider({
                    multiple: { captionTextWithFolder: 'Drop the files here' },
                    single: { captionTextWithFolder: 'Drop a file here' }
                })
            ]
        });

        const fixture = TestBed.createComponent(TestApp);

        fixture.detectChanges();

        expect(fixture.nativeElement.textContent).toContain('Drop the files here');
        expect(fixture.nativeElement.textContent).toContain('Drop a file here');
    });
});

describe('kbqFileUploadCaptionContext', () => {
    const single = ruRULocaleData.fileUpload.single;
    const multiple = ruRULocaleData.fileUpload.multiple;

    it('should split the File-mode caption around the browse link', () => {
        expect(
            kbqFileUploadCaptionContext(single, KbqFileUploadAllowedType.File, single.captionTextWithFolder)
        ).toEqual({
            captionText: 'Перетащите сюда или ',
            browseLink: single.browseLink
        });
    });

    it('should keep Mixed and Folder independent of the File-mode caption string', () => {
        expect(kbqFileUploadCaptionContext(single, KbqFileUploadAllowedType.Mixed, 'unused')).toEqual({
            captionText: 'Перетащите сюда или ',
            browseLink: single.browseLink,
            captionTextSeparator: ' или ',
            browseLinkFolder: single.browseLinkFolderMixed
        });
        expect(kbqFileUploadCaptionContext(single, KbqFileUploadAllowedType.Folder, 'unused')).toEqual({
            captionText: 'Перетащите сюда или ',
            browseLinkFolder: single.browseLinkFolder
        });
    });

    it('should take the File-mode caption that the caller chose', () => {
        expect(kbqFileUploadCaptionContext(multiple, KbqFileUploadAllowedType.File, multiple.captionText)).toEqual({
            captionText: 'или ',
            browseLink: multiple.browseLink
        });
        expect(
            kbqFileUploadCaptionContext(multiple, KbqFileUploadAllowedType.File, multiple.captionTextForCompactSize)
        ).toEqual({
            captionText: 'Перетащите сюда или ',
            browseLink: multiple.browseLink
        });
    });
});

describe('file upload caption', () => {
    it('should render the shared caption in both uploaders', () => {
        const fixture = TestBed.createComponent(CaptionInBothUploaders);

        fixture.detectChanges();

        expect(fixture.debugElement.queryAll(By.directive(KbqFileUploadCaption))).toHaveLength(2);
        expect(fixture.nativeElement.textContent).toContain(ruRULocaleData.fileUpload.single.browseLink);
        expect(fixture.nativeElement.textContent).toContain(ruRULocaleData.fileUpload.multiple.browseLink);
    });

    it('should keep the file browse input of the multiple uploader in multi-select', () => {
        const fixture = TestBed.createComponent(CaptionInBothUploaders);

        fixture.detectChanges();

        const [multiple, single] = fixture.debugElement.queryAll(By.directive(KbqFileUploadCaption));

        expect(multiple.componentInstance.fileLoader()?.input().nativeElement.multiple).toBe(true);
        expect(single.componentInstance.fileLoader()?.input().nativeElement.multiple).toBe(false);
    });

    it('should show the selected caption of the multiple uploader once files are listed', () => {
        const fixture = TestBed.createComponent(BasicMultipleFileUpload);
        const fileUpload = fixture.componentInstance.fileUpload();

        fixture.detectChanges();
        addFiles(fixture, fileUpload, [FILE_NAME]);

        expect(fixture.nativeElement.textContent).toContain(
            ruRULocaleData.fileUpload.multiple.captionTextWhenSelected.split('{{ browseLink }}')[0]
        );
        expect(fixture.debugElement.query(By.directive(KbqFileUploadCaption))).toBeTruthy();
    });

    it('should use the compact caption of the multiple uploader', () => {
        const fixture = TestBed.createComponent(CompactMultipleFileUpload);

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('kbq-file-upload-empty-state')).toBeNull();
        expect(fixture.nativeElement.textContent).toContain(
            ruRULocaleData.fileUpload.multiple.captionTextForCompactSize.split('{{ browseLink }}')[0]
        );
    });

    it('should render both browse links in mixed mode', () => {
        const fixture = TestBed.createComponent(MixedSingleFileUpload);

        fixture.detectChanges();

        expect(fixture.nativeElement.textContent).toContain(ruRULocaleData.fileUpload.single.browseLink);
        expect(fixture.nativeElement.textContent).toContain(ruRULocaleData.fileUpload.single.browseLinkFolderMixed);
        expect(fixture.debugElement.queryAll(By.css('label'))).toHaveLength(2);
    });

    it('should render only the folder browse link in folder mode', () => {
        const fixture = TestBed.createComponent(FolderSingleFileUpload);

        fixture.detectChanges();

        expect(fixture.nativeElement.textContent).toContain(ruRULocaleData.fileUpload.single.browseLinkFolder);
        expect(fixture.nativeElement.textContent).not.toContain(ruRULocaleData.fileUpload.single.browseLink);
        expect(fixture.debugElement.queryAll(By.css('label'))).toHaveLength(1);
    });
});

/** Caps the runs of an effect that would otherwise loop, so that a regression fails instead of hanging. */
const EFFECT_RUN_LIMIT = 10;

@Component({
    imports: [KbqFileUploadModule],
    template: `
        <kbq-multiple-file-upload [files]="files" />
    `
})
class MultipleFileUploadDrivenByEffect {
    readonly fileUpload = viewChild.required(KbqMultipleFileUploadComponent);

    readonly files = [createLoadingItem('first.txt'), createLoadingItem('second.txt'), createLoadingItem('third.txt')];
    readonly remove = signal(false);
    runs = 0;

    constructor() {
        effect(() => {
            if (!this.remove() || this.runs === EFFECT_RUN_LIMIT) return;

            this.runs++;
            this.fileUpload().deleteFile(0);
        });
    }
}

@Component({
    imports: [KbqFileUploadModule],
    template: `
        <kbq-single-file-upload [file]="file" />
    `
})
class SingleFileUploadDrivenByEffect {
    readonly fileUpload = viewChild.required(KbqSingleFileUploadComponent);

    readonly file = createLoadingItem('initial.txt');
    readonly remove = signal(false);
    runs = 0;

    constructor() {
        effect(() => {
            if (!this.remove() || this.runs === EFFECT_RUN_LIMIT) return;

            this.runs++;
            this.fileUpload().deleteItem();
        });
    }
}

@Component({
    imports: [KbqMultipleFileUploadComponent, KbqSingleFileUploadComponent],
    template: `
        <kbq-multiple-file-upload />
        <kbq-single-file-upload />
    `
})
class CaptionInBothUploaders {}

@Component({
    imports: [KbqMultipleFileUploadComponent],
    template: `
        <kbq-multiple-file-upload size="compact" />
    `
})
class CompactMultipleFileUpload {}

@Component({
    imports: [KbqSingleFileUploadComponent],
    template: `
        <kbq-single-file-upload allowed="mixed" />
    `
})
class MixedSingleFileUpload {}

@Component({
    imports: [KbqSingleFileUploadComponent],
    template: `
        <kbq-single-file-upload allowed="folder" />
    `
})
class FolderSingleFileUpload {}
