import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit without label
 */
@Component({
    selector: 'inline-edit-without-label-example',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqInputModule
    ],
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <input kbqInput kbqInlineEditText [placeholder]="placeholder" [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditWithoutLabelExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly control = new FormControl('Spain');

    protected get placeholder(): string {
        return this.t().country;
    }
}
