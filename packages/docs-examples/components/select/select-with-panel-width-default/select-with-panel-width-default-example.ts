import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { KbqSelectModule } from '@koobiq/components/select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Select with panelWidth default
 */
@Component({
    selector: 'select-with-panel-width-default-example',
    imports: [
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select [placeholder]="t().placeholder" [(value)]="valueFirst">
                @for (option of options; track option) {
                    <kbq-option [value]="option">{{ option }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>

        <kbq-form-field>
            <kbq-select [placeholder]="t().placeholder" [(value)]="valueSecond">
                @for (option of options; track option) {
                    <kbq-option [value]="option">{{ option }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `,
    styles: `
        .kbq-form-field:first-of-type {
            min-width: 68%;
            max-width: 68%;
        }

        .kbq-form-field:last-of-type {
            min-width: 32%;
            max-width: 32%;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-l kbq-layout-align-center-center kbq-layout-row kbq-layout-gap-l'
    }
})
export class SelectWithPanelWidthDefaultExample {
    readonly options = [
        'Use of Alternate Authentication Data',
        'Use of Command-Line Interpreters and Scripts',
        'Use of XSL Scripts',
        'System Owner or User Discovery',
        'Permission Group Discovery'
    ];

    protected readonly valueFirst = model(this.options[0]);
    protected readonly valueSecond = model(this.options[1]);

    protected readonly t = injectTranslation(TRANSLATIONS);
}
