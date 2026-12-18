import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { KbqDd, KbqDl, KbqDt } from '@koobiq/components/dl';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit unfilled
 */
@Component({
    selector: 'inline-edit-unfilled-example',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqInputModule,
        KbqDl,
        KbqDt,
        KbqDd
    ],
    template: `
        <div class="kbq-flex">
            <form [formGroup]="form">
                <kbq-dl>
                    <kbq-dt>Country</kbq-dt>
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

                    <kbq-dt>Capital</kbq-dt>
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

                    <kbq-dt>Currency</kbq-dt>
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
        </div>
    `,
    styles: `
        .kbq-dl {
            --kbq-description-list-size-horizontal-gap-vertical: 0;
        }

        .kbq-dt {
            display: inline-flex;
            align-items: center;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditUnfilledExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly form = new FormGroup({
        country: new FormControl('Spain'),
        capital: new FormControl(''),
        currency: new FormControl('Euro')
    });

    protected get placeholder(): string {
        return this.t().empty;
    }
}
