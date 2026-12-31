import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { KbqDd, KbqDl, KbqDt } from '@koobiq/components/dl';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit horizontal list
 */
@Component({
    selector: 'inline-edit-horizontal-list-example',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqDl,
        KbqDt,
        KbqDd,
        KbqInputModule
    ],
    template: `
        <form [formGroup]="form">
            <kbq-dl wide [vertical]="false">
                <kbq-dt>{{ t().country }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <input
                                kbqInput
                                kbqInlineEditText
                                [placeholder]="placeholder"
                                [formControl]="form.controls.country"
                            />
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().capital }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <input
                                kbqInput
                                kbqInlineEditText
                                [placeholder]="placeholder"
                                [formControl]="form.controls.capital"
                            />
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().currency }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <input
                                kbqInput
                                kbqInlineEditText
                                [placeholder]="placeholder"
                                [formControl]="form.controls.currency"
                            />
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>
            </kbq-dl>
        </form>
    `,
    styles: `
        form {
            width: 100%;
        }

        :host .kbq-dl {
            grid-template-columns: max-content minmax(0, 1fr);
            --kbq-description-list-size-horizontal-gap-vertical: 0;
        }

        .kbq-dt {
            display: inline-flex;
            align-items: center;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditHorizontalListExample {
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
