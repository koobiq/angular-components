import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { DateTime } from 'luxon';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { DateAdapter } from '@koobiq/components/core';
import { KbqDatepickerModule } from './datepicker-module';

@Component({
    selector: 'e2e-datepicker-states',
    imports: [KbqDatepickerModule, FormsModule, KbqLuxonDateModule],
    template: `
        <div data-testid="e2eScreenshotTarget" style="width: 330px; height: 340px;">
            <kbq-form-field>
                <input [kbqDatepicker]="myDatepicker1" [(ngModel)]="date" />
                <kbq-datepicker-toggle-icon kbqSuffix data-testid="e2eDatepickerToggle" [for]="myDatepicker1" />
                <kbq-datepicker #myDatepicker1 [startAt]="date" />
            </kbq-form-field>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDatepickerStates'
    }
})
export class E2eDatepickerStates {
    adapter = inject(DateAdapter<DateTime>);

    date = this.adapter.createDate(2025, 10, 9);
}

@Component({
    selector: 'e2e-datepicker-positioning',
    imports: [KbqDatepickerModule, FormsModule, KbqLuxonDateModule],
    template: `
        <kbq-form-field data-testid="e2eFormField">
            <input [kbqDatepicker]="myDatepicker" [(ngModel)]="date" />
            <kbq-datepicker-toggle-icon kbqSuffix data-testid="e2eDatepickerToggle" [for]="myDatepicker" />
            <kbq-datepicker #myDatepicker [startAt]="date" />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDatepickerPositioning'
    }
})
export class E2eDatepickerPositioning {
    adapter = inject(DateAdapter<DateTime>);

    date = this.adapter.createDate(2025, 10, 9);
}

@Component({
    selector: 'e2e-datepicker-readonly',
    imports: [KbqDatepickerModule, FormsModule, KbqLuxonDateModule],
    template: `
        <div
            data-testid="e2eScreenshotTarget"
            style="display: flex; flex-direction: column; gap: var(--kbq-size-s); width: 330px;"
        >
            <kbq-form-field>
                <input data-testid="e2eDatepickerReadonlyInput" readonly [kbqDatepicker]="d" [(ngModel)]="date" />
                <kbq-cleaner />
                <kbq-datepicker-toggle-icon kbqSuffix data-testid="e2eDatepickerReadonlyToggle" [for]="d" />
                <kbq-datepicker #d [startAt]="date" />
            </kbq-form-field>
            <kbq-form-field class="cdk-keyboard-focused cdk-focused">
                <input readonly [kbqDatepicker]="d2" [(ngModel)]="date" />
                <kbq-datepicker-toggle-icon kbqSuffix [for]="d2" />
                <kbq-datepicker #d2 [startAt]="date" />
            </kbq-form-field>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eDatepickerReadonly'
    }
})
export class E2eDatepickerReadonly {
    adapter = inject(DateAdapter<DateTime>);

    date = this.adapter.createDate(2025, 10, 9);
}
