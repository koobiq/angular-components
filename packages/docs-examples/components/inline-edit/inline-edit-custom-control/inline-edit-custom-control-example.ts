import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { KbqFormFieldModule, KbqLabel } from '@koobiq/components/form-field';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit custom control
 */
@Component({
    selector: 'inline-edit-custom-control-example',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqFormFieldModule,
        KbqLabel,
        KbqInputModule
    ],
    templateUrl: './inline-edit-custom-control-example.html',
    styleUrl: './inline-edit-custom-control-example.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditCustomControlExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly control = new FormControl('1234', { nonNullable: true });
}
