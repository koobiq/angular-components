import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqCleaner } from '@koobiq/components/form-field';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqSelectModule } from '@koobiq/components/select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit overview
 */
@Component({
    selector: 'inline-edit-overview-example',
    imports: [
        FormsModule,
        KbqInlineEditModule,
        KbqSelectModule,
        KbqCleaner
    ],
    template: `
        <kbq-inline-edit showActions>
            <kbq-label>{{ t().label }}</kbq-label>

            <kbq-form-field>
                <kbq-select kbqInlineEditSelect multiple [placeholder]="placeholder" [(ngModel)]="value">
                    @for (option of options; track option) {
                        <kbq-option [value]="option">{{ option }}</kbq-option>
                    }
                    <kbq-cleaner />
                </kbq-select>
            </kbq-form-field>
        </kbq-inline-edit>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditOverviewExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly options = Array.from({ length: 10 }, (_, i) => 'Option #' + i);
    protected value: string[] = this.options.slice(0, 1);

    protected get placeholder(): string {
        return this.t().placeholder;
    }
}
