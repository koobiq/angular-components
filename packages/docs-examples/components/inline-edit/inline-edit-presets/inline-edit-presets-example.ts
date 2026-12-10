import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import type { DateTime } from 'luxon';
import { LuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { DateAdapter, DateFormatter, KBQ_DATE_LOCALE } from '@koobiq/components/core';
import { KbqDd, KbqDl, KbqDt } from '@koobiq/components/dl';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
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
        KbqDl,
        KbqDt,
        KbqDd
    ],
    template: `
        <form [formGroup]="form">
            <kbq-dl>
                <kbq-dt>{{ t().text }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit-input [formControl]="form.controls.text" />
                </kbq-dd>

                <kbq-dt class="example-presets__textarea-label">{{ t().textarea }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit-textarea [formControl]="form.controls.textarea" />
                </kbq-dd>

                <kbq-dt>{{ t().select }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit-select [formControl]="form.controls.select" [options]="singleOptions" />
                </kbq-dd>

                <kbq-dt>{{ t().multiple }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit-select
                        multiple
                        [formControl]="form.controls.multiple"
                        [options]="multipleOptions"
                    />
                </kbq-dd>

                <kbq-dt>{{ t().date }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit-date [formControl]="form.controls.date" />
                </kbq-dd>

                <kbq-dt>{{ t().dateTime }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit-datetime [formControl]="form.controls.dateTime" />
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
        dateTime: new FormControl<DateTime | null>(null)
    });

    protected get singleOptions(): { value: string; label: string }[] {
        return [
            { value: 'editor', label: this.t().editor },
            { value: 'reader', label: this.t().reader }
        ];
    }

    protected get multipleOptions(): { value: string; label: string }[] {
        return this.singleOptions;
    }

    constructor() {
        this.form.controls.textarea.setValue(this.t().textareaValue);
        this.form.controls.date.setValue(this.adapter.createDate(2026, 5, 15));
        this.form.controls.dateTime.setValue(this.adapter.createDateTime(2026, 5, 15, 14, 30, 0, 0));
    }
}
