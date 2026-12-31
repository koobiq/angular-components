import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit vertical list
 */
@Component({
    selector: 'inline-edit-vertical-list-example',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqInputModule
    ],
    template: `
        <form [formGroup]="form">
            <kbq-inline-edit>
                <kbq-label>{{ t().country }}</kbq-label>

                <kbq-form-field>
                    <input
                        kbqInput
                        kbqInlineEditText
                        [placeholder]="placeholder"
                        [formControl]="form.controls.country"
                    />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit>
                <kbq-label>{{ t().capital }}</kbq-label>

                <kbq-form-field>
                    <input
                        kbqInput
                        kbqInlineEditText
                        [placeholder]="placeholder"
                        [formControl]="form.controls.capital"
                    />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit>
                <kbq-label>{{ t().currency }}</kbq-label>

                <kbq-form-field>
                    <input
                        kbqInput
                        kbqInlineEditText
                        [placeholder]="placeholder"
                        [formControl]="form.controls.currency"
                    />
                </kbq-form-field>
            </kbq-inline-edit>
        </form>
    `,
    styles: `
        form {
            width: 100%;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditVerticalListExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly form = new FormGroup({
        country: new FormControl('Spain'),
        capital: new FormControl('Madrid'),
        currency: new FormControl('Euro')
    });

    protected get placeholder(): string {
        return this.t().placeholder;
    }
}
