import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type AbstractControl, FormControl, ReactiveFormsModule } from '@angular/forms';
import { delay, map, of } from 'rxjs';
import { KbqLabel } from '@koobiq/components/form-field';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit preset async validation
 */
@Component({
    selector: 'inline-edit-preset-async-example',
    imports: [ReactiveFormsModule, KbqInlineEditModule, KbqLabel],
    template: `
        <kbq-inline-edit-input [formControl]="control" [validationTooltip]="t().taken">
            <kbq-label>{{ t().label }}</kbq-label>
        </kbq-inline-edit-input>
        <p class="example-preset-async__status">{{ t().status }}: {{ control.status }}</p>
    `,
    styles: `
        :host {
            display: block;
            width: 280px;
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
