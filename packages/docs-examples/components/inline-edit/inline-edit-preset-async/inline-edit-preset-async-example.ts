import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type AbstractControl, FormControl, ReactiveFormsModule } from '@angular/forms';
import { delay, map, of } from 'rxjs';
import { KbqFormField, KbqLabel } from '@koobiq/components/form-field';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInput } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit preset async validation
 */
@Component({
    selector: 'inline-edit-preset-async-example',
    imports: [ReactiveFormsModule, KbqInlineEditModule, KbqFormField, KbqLabel, KbqInput],
    template: `
        <kbq-inline-edit [validationTooltip]="t().taken">
            <kbq-label>{{ t().label }}</kbq-label>
            <kbq-form-field>
                <input kbqInput kbqInlineEditText [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
        <p class="example-preset-async__status">{{ t().status }}: {{ control.status }}</p>
    `,
    styles: `
        :host {
            display: block;
            width: 280px;
        }

        kbq-inline-edit {
            width: calc(100% + 2 * var(--kbq-size-m));
            margin-left: calc(-1 * var(--kbq-size-m));
        }

        .example-preset-async__status {
            margin: var(--kbq-size-xs) 0 0;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditPresetAsyncExample {
    protected readonly t = injectTranslation(TRANSLATIONS);

    /** Rejects the value "taken" after a second, so the pending status stays visible. */
    protected readonly control = new FormControl('ready', {
        asyncValidators: (control: AbstractControl<string | null>) =>
            of(control.value).pipe(
                delay(1000),
                map((value) => (value === 'taken' ? { taken: true } : null))
            )
    });
}
