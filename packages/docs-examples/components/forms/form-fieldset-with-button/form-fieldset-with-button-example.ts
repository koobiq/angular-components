import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Form fieldset with button
 */
@Component({
    selector: 'form-fieldset-with-button-example',
    imports: [
        KbqInputModule,
        KbqButtonModule,
        KbqIconModule
    ],
    template: `
        <kbq-fieldset>
            <legend kbqLegend>
                {{ t().longLegend }}
            </legend>

            <kbq-form-field kbqFieldsetItem>
                <input kbqInput />
            </kbq-form-field>

            <button kbq-button kbqFieldsetItem type="button" kbqStyle="outline">
                <i kbq-icon="kbq-floppy-disk_16"></i>
                {{ t().save }}
            </button>

            <kbq-hint>
                {{ t().longHintButton }}
            </kbq-hint>
        </kbq-fieldset>
    `,
    styles: `
        :host {
            margin: var(--kbq-size-m) auto;
            width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row'
    }
})
export class FormFieldsetWithButtonExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
