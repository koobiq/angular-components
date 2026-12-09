import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { delay, distinctUntilChanged } from 'rxjs';
import {
    KBQ_LOCALE_SERVICE,
    KbqFormattersModule,
    type KbqLocaleService,
    KbqNormalizeWhitespace
} from '@koobiq/components/core';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqTableModule } from '@koobiq/components/table';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Number-formatter
 */
@Component({
    selector: 'number-formatter-overview-example',
    imports: [
        FormsModule,
        KbqFormattersModule,
        KbqInputModule,
        KbqNormalizeWhitespace,
        KbqTableModule
    ],
    template: `
        <kbq-form-field style="margin-bottom: 16px; max-width: 200px">
            <input kbqNormalizeWhitespace kbqNumberInput [placeholder]="t().number" [(ngModel)]="value" />
        </kbq-form-field>

        <table kbq-table disableHover>
            <thead>
                <tr>
                    <th>digitsInfo</th>
                    <th>kbqNumber</th>
                    <th>kbqTableNumber</th>
                </tr>
            </thead>
            <tbody>
                @for (digitsInfo of digitsInfoList; track digitsInfo) {
                    <tr>
                        <td>{{ digitsInfo || '—' }}</td>
                        <td>{{ value | kbqNumber: digitsInfo }}</td>
                        <td>{{ value | kbqTableNumber: digitsInfo }}</td>
                    </tr>
                }
            </tbody>
        </table>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NumberFormatterOverviewExample {
    protected localeService = inject<KbqLocaleService>(KBQ_LOCALE_SERVICE);
    protected changeDetectorRef = inject(ChangeDetectorRef);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected value = 1000.123;
    protected readonly digitsInfoList = ['', '5.5-5', '4.5-5', '4.0-2', '4.0-2-false', '4.0-0'];

    constructor() {
        this.localeService.changes
            .pipe(distinctUntilChanged(), delay(0), takeUntilDestroyed())
            .subscribe(() => this.changeDetectorRef.markForCheck());
    }
}
