import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { KbqSelectModule } from '@koobiq/components/select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title select two line option
 */
@Component({
    selector: 'select-two-line-option-example',
    imports: [KbqSelectModule],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().defaultLabel }}</kbq-label>
            <kbq-select multiple [value]="selected">
                @for (option of options(); track option.id) {
                    <kbq-option [value]="option.id" [viewValue]="option.label">
                        <div class="kbq-truncate-line">{{ option.label }}</div>
                        <div class="kbq-option-caption kbq-truncate-line">{{ option.caption }}</div>
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>

        <kbq-form-field>
            <kbq-label>multilineOptions</kbq-label>
            <kbq-select multiple multilineOptions [value]="selected">
                @for (option of options(); track option.id) {
                    <kbq-option [value]="option.id" [viewValue]="option.label">
                        <div>{{ option.label }}</div>
                        <div class="kbq-option-caption">{{ option.caption }}</div>
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: var(--kbq-size-l);
            padding: var(--kbq-size-l);
        }

        .kbq-form-field {
            width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SelectTwoLineOptionExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly options = computed(() => this.t().options);
    protected readonly selected = ['active-scanning'];
}
