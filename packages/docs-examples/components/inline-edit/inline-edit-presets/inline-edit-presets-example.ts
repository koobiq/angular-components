import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import type { DateTime } from 'luxon';
import { LuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { DateAdapter, DateFormatter, KBQ_DATE_LOCALE, KbqOption } from '@koobiq/components/core';
import { KbqDatepickerModule } from '@koobiq/components/datepicker';
import { KbqDd, KbqDl, KbqDt } from '@koobiq/components/dl';
import { KbqFormField, KbqSuffix } from '@koobiq/components/form-field';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInput } from '@koobiq/components/input';
import { KbqSelect } from '@koobiq/components/select';
import { KbqTextarea } from '@koobiq/components/textarea';
import { KbqTimepicker } from '@koobiq/components/timepicker';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit presets
 */
@Component({
    selector: 'inline-edit-presets-example',
    imports: [
        ReactiveFormsModule,
        LuxonDateModule,
        KbqInlineEditModule,
        KbqFormField,
        KbqSuffix,
        KbqInput,
        KbqTextarea,
        KbqSelect,
        KbqOption,
        KbqDatepickerModule,
        KbqTimepicker,
        KbqDl,
        KbqDt,
        KbqDd
    ],
    template: `
        <form [formGroup]="form">
            <kbq-dl>
                <kbq-dt>{{ t().text }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <input kbqInput kbqInlineEditText [formControl]="form.controls.text" />
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt class="example-presets__textarea-label">{{ t().textarea }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <textarea
                                kbqTextarea
                                kbqInlineEditTextarea
                                [formControl]="form.controls.textarea"
                            ></textarea>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().select }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <kbq-select kbqInlineEditSelect [formControl]="form.controls.select">
                                <kbq-option value="editor">{{ t().editor }}</kbq-option>
                                <kbq-option value="reader">{{ t().reader }}</kbq-option>
                            </kbq-select>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().multiple }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <kbq-select kbqInlineEditSelect multiple [formControl]="form.controls.multiple">
                                <kbq-option value="editor">{{ t().editor }}</kbq-option>
                                <kbq-option value="reader">{{ t().reader }}</kbq-option>
                            </kbq-select>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().date }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <input kbqInlineEditDate [formControl]="form.controls.date" [kbqDatepicker]="dayPicker" />
                            <kbq-datepicker-toggle-icon kbqSuffix [for]="dayPicker" />
                            <kbq-datepicker #dayPicker />
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().dateTime }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <ng-container kbqInlineEditDateTime>
                            <div class="kbq-inline-edit-datetime__fields">
                                <kbq-form-field class="kbq-inline-edit-datetime__date">
                                    <input [formControl]="form.controls.whenDate" [kbqDatepicker]="whenPicker" />
                                    <kbq-datepicker-toggle-icon kbqSuffix [for]="whenPicker" />
                                    <kbq-datepicker #whenPicker />
                                </kbq-form-field>
                                <kbq-form-field class="kbq-inline-edit-datetime__time">
                                    <input kbqTimepicker [formControl]="form.controls.whenTime" />
                                </kbq-form-field>
                            </div>
                        </ng-container>
                    </kbq-inline-edit>
                </kbq-dd>
            </kbq-dl>
        </form>
    `,
    styles: `
        .kbq-dt {
            width: 104px;
            display: inline-flex;
            align-items: center;
        }

        .kbq-dl {
            grid-template-columns: 104px minmax(0, 1fr);
            --kbq-description-list-size-horizontal-gap-vertical: var(--kbq-size-3xs);
        }

        .example-presets__textarea-label {
            padding-top: var(--kbq-size-xs);
            align-items: flex-start;
        }
    `,
    providers: [
        { provide: DateFormatter, deps: [DateAdapter, KBQ_DATE_LOCALE] }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditPresetsExample {
    private readonly adapter = inject<DateAdapter<DateTime>>(DateAdapter);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly form = new FormGroup({
        text: new FormControl('Spain'),
        textarea: new FormControl(''),
        select: new FormControl('editor'),
        multiple: new FormControl<string[]>(['reader']),
        date: new FormControl<DateTime | null>(null),
        whenDate: new FormControl<DateTime | null>(null),
        whenTime: new FormControl<DateTime | null>(null)
    });

    constructor() {
        const when = this.adapter.createDateTime(2026, 5, 15, 14, 30, 0, 0);

        this.form.controls.textarea.setValue(this.t().textareaValue);
        this.form.controls.date.setValue(this.adapter.createDate(2026, 5, 15));
        this.form.controls.whenDate.setValue(when);
        this.form.controls.whenTime.setValue(when);
    }
}
