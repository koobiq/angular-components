import { ChangeDetectionStrategy, Component, Injectable } from '@angular/core';
import {
    type AbstractControl,
    FormControl,
    type FormGroupDirective,
    type NgForm,
    ReactiveFormsModule,
    Validators
} from '@angular/forms';
import { type ErrorStateMatcher, kbqErrorStateMatcherProvider } from '@koobiq/components/core';
import { type KbqFileItem, KbqMultipleFileUploadComponent } from '@koobiq/components/file-upload';
import { KbqError, KbqLabel } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

@Injectable()
export class CustomErrorStateMatcher implements ErrorStateMatcher {
    isErrorState(control: AbstractControl | null, _form: FormGroupDirective | NgForm | null): boolean {
        return !!control?.invalid;
    }
}

/**
 * @title File-upload multiple error
 */
@Component({
    selector: 'file-upload-multiple-error-example',
    imports: [
        ReactiveFormsModule,
        KbqError,
        KbqLabel,
        KbqIconModule,
        KbqMultipleFileUploadComponent
    ],
    template: `
        <kbq-multiple-file-upload
            showRequiredMarker
            inputId="file-upload-multiple-error-overview"
            [formControl]="fileUpload"
        >
            <kbq-label>{{ t().label }}</kbq-label>
            <kbq-error>{{ t().fileRequired }}</kbq-error>
            <ng-template #kbqFileIcon let-file>
                @if (!file.hasError) {
                    <i kbq-icon="kbq-file-text-o_16"></i>
                } @else {
                    <i kbq-icon="kbq-triangle-exclamation_16"></i>
                }
            </ng-template>
        </kbq-multiple-file-upload>
    `,
    providers: [
        kbqErrorStateMatcherProvider(CustomErrorStateMatcher)
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FileUploadMultipleErrorExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly fileUpload = new FormControl<KbqFileItem | null>(null, Validators.required);
}
