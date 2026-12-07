import { ChangeDetectionStrategy, Component, inject, model } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import type { DateTime } from 'luxon';
import { LuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { DateAdapter } from '@koobiq/components/core';
import { KbqDatepickerModule } from '@koobiq/components/datepicker';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqToggleModule } from '@koobiq/components/toggle';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Datepicker readonly
 */
@Component({
    selector: 'datepicker-readonly-example',
    imports: [
        FormsModule,
        ReactiveFormsModule,
        LuxonDateModule,
        KbqDatepickerModule,
        KbqFormFieldModule,
        KbqIconModule,
        KbqToggleModule
    ],
    template: `
        <kbq-toggle class="layout-margin-bottom-m" [(ngModel)]="readonly">{{ t().readonly }}</kbq-toggle>

        <kbq-form-field style="width: 320px" class="layout-margin-bottom-m">
            <kbq-label>{{ t().templateDriven }}</kbq-label>
            <input [kbqDatepicker]="datepicker" [readonly]="readonly()" [(ngModel)]="date" />
            <kbq-cleaner />
            <kbq-datepicker-toggle-icon kbqSuffix [for]="datepicker" />
            <kbq-datepicker #datepicker />
        </kbq-form-field>

        <kbq-form-field style="width: 320px">
            <kbq-label>{{ t().reactive }}</kbq-label>
            <input [kbqDatepicker]="reactiveDatepicker" [readonly]="readonly()" [formControl]="control" />
            <kbq-cleaner />
            <kbq-datepicker-toggle-icon kbqSuffix [for]="reactiveDatepicker" />
            <kbq-datepicker #reactiveDatepicker />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'layout-margin-5xl layout-column layout-align-center-center'
    }
})
export class DatepickerReadonlyExample {
    private readonly adapter = inject<DateAdapter<DateTime>>(DateAdapter);

    protected readonly readonly = model(true);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly control = new FormControl<DateTime | null>(this.adapter.createDate(1989, 11, 13));
    protected date: DateTime = this.adapter.createDate(1989, 11, 13);
}
