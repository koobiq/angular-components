import { ChangeDetectionStrategy, Component, inject, model } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import type { DateTime } from 'luxon';
import { LuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { DateAdapter } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqTimepickerModule } from '@koobiq/components/timepicker';
import { KbqToggleModule } from '@koobiq/components/toggle';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Timepicker readonly
 */
@Component({
    selector: 'timepicker-readonly-example',
    imports: [
        FormsModule,
        ReactiveFormsModule,
        LuxonDateModule,
        KbqFormFieldModule,
        KbqIconModule,
        KbqTimepickerModule,
        KbqToggleModule
    ],
    template: `
        <kbq-toggle class="kbq-layout-margin-bottom-m" [(ngModel)]="readonly">{{ t().readonly }}</kbq-toggle>

        <kbq-form-field style="width: 320px" class="kbq-layout-margin-bottom-m">
            <kbq-label>{{ t().templateDriven }}</kbq-label>
            <i kbq-icon="kbq-clock_16" kbqPrefix></i>
            <input kbqTimepicker [readonly]="readonly()" [(ngModel)]="time" />
            <kbq-cleaner />
        </kbq-form-field>

        <kbq-form-field style="width: 320px">
            <kbq-label>{{ t().reactive }}</kbq-label>
            <i kbq-icon="kbq-clock_16" kbqPrefix></i>
            <input kbqTimepicker [readonly]="readonly()" [formControl]="control" />
            <kbq-cleaner />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-column kbq-layout-align-center-center'
    }
})
export class TimepickerReadonlyExample {
    private readonly adapter = inject<DateAdapter<DateTime>>(DateAdapter);

    protected readonly readonly = model(true);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly control = new FormControl<DateTime | null>(
        this.adapter.createDateTime(1989, 11, 13, 12, 30, 0, 0)
    );
    protected time: DateTime = this.adapter.createDateTime(1989, 11, 13, 12, 30, 0, 0);
}
