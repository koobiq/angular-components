import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { KbqButtonModule } from '@koobiq/components/button';
import { FileValidators, type KbqFileTypeSpecifier, ShowOnFormSubmitErrorStateMatcher } from '@koobiq/components/core';
import { type KbqFileItem, KbqMultipleFileUploadComponent } from '@koobiq/components/file-upload';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title File upload multiple mixed validation example
 */
@Component({
    selector: 'file-upload-multiple-mixed-validation-example',
    imports: [
        ReactiveFormsModule,
        KbqFormFieldModule,
        KbqButtonModule,
        KbqIconModule,
        KbqMultipleFileUploadComponent
    ],
    template: `
        <form [formGroup]="formMultiple">
            <kbq-file-upload
                #kbqFileUpload
                class="kbq-layout-margin-bottom-s"
                multiple
                formControlName="fileUpload"
                progressMode="indeterminate"
                [errorStateMatcher]="customErrorStateMatcher"
                (fileRemoved)="onFileRemoved($event)"
                (filesAdded)="onFilesAdded($event)"
            >
                <ng-template #kbqFileIcon>
                    <i kbq-icon="kbq-file-o_16"></i>
                </ng-template>

                @if (kbqFileUpload.invalid && formMultiple.controls.fileUpload.hasError('required')) {
                    <kbq-hint color="error">{{ t().fileRequired }}</kbq-hint>
                }

                @for (control of fileList.controls; track $index) {
                    <kbq-hint color="error">
                        @if (control.hasError('fileExtensionMismatch')) {
                            {{ control.value?.file?.name }} - {{ fileExtensionMismatchErrorMessage }}
                        }
                    </kbq-hint>
                }

                <kbq-hint>{{ t().filesTxtAllowed }}</kbq-hint>
            </kbq-file-upload>
            <button class="kbq-layout-margin-top-m" kbq-button type="submit">Submit</button>
        </form>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FileUploadMultipleMixedValidationExample {
    protected readonly cdr = inject(ChangeDetectorRef);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly customErrorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
    protected readonly accept: KbqFileTypeSpecifier = ['.txt'];
    protected readonly formMultiple = new FormGroup({
        fileUpload: new FormControl<FileList | KbqFileItem[]>([], Validators.required),
        fileList: new FormArray<FormControl<KbqFileItem | null>>([], Validators.required)
    });

    protected get fileExtensionMismatchErrorMessage(): string {
        return this.t().provideValidExtension;
    }

    protected get fileList() {
        return this.formMultiple.controls.fileList;
    }

    constructor() {
        this.fileList.statusChanges.pipe(takeUntilDestroyed()).subscribe(() => {
            this.fileList.controls.forEach((control) => {
                if (control?.value && 'hasError' in control.value) {
                    control.value.hasError = control.invalid;
                }
            });
        });
    }

    onFileRemoved([
        _,
        index
    ]: [
        KbqFileItem,
        number
    ]): void {
        this.fileList.removeAt(index);
    }

    onFilesAdded($event: KbqFileItem[]): void {
        for (const fileItem of $event.slice()) {
            this.fileList.push(new FormControl(fileItem, FileValidators.isCorrectExtension(this.accept)));
        }
    }
}
