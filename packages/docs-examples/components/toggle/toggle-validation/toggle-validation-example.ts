import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { KbqError, KbqHint } from '@koobiq/components/form-field';
import { KbqToggleModule } from '@koobiq/components/toggle';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Toggle validation
 */
@Component({
    selector: 'toggle-validation-example',
    imports: [ReactiveFormsModule, KbqToggleModule, KbqHint, KbqError],
    template: `
        <kbq-toggle class="example-toggle-validation" [formControl]="backup">
            {{ t().automaticBackup }}
            <kbq-hint>{{ t().turnOffHint }}</kbq-hint>
            <kbq-error>{{ t().backupRequired }}</kbq-error>
        </kbq-toggle>
    `,
    // A fixed width keeps the centered example in place when the error, wider than the label, appears.
    styles: `
        .example-toggle-validation {
            width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-align-center-center kbq-layout-row kbq-layout-padding-l'
    }
})
export class ToggleValidationExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly backup = new FormControl(true, { nonNullable: true, validators: Validators.requiredTrue });
}
