import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit overview
 */
@Component({
    selector: 'inline-edit-overview-example',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqInputModule
    ],
    template: `
        <kbq-inline-edit>
            <kbq-label>{{ t().label }}</kbq-label>

            <kbq-form-field>
                <input kbqInput kbqInlineEditText [placeholder]="t().placeholder" [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditOverviewExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly control = new FormControl('Spain');
}
