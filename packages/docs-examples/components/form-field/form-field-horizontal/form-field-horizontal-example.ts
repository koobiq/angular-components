import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqInputModule } from '@koobiq/components/input';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Form field horizontal */
@Component({
    selector: 'form-field-horizontal-example',
    imports: [KbqInputModule],
    template: `
        <kbq-form-field horizontal labelClass="kbq-flex-15" contentClass="kbq-flex-85">
            <kbq-label>{{ t().fieldName }}</kbq-label>
            <input kbqInput />
            <kbq-hint>{{ t().hintBelowField }}</kbq-hint>
        </kbq-form-field>

        <kbq-form-field horizontal>
            <kbq-label>{{ t().fieldName }}</kbq-label>
            <input kbqInput />
            <kbq-hint>{{ t().hintBelowField }}</kbq-hint>
        </kbq-form-field>

        <kbq-form-field horizontal labelClass="kbq-flex-35" contentClass="kbq-flex-65">
            <kbq-label>{{ t().fieldName }}</kbq-label>
            <input kbqInput />
            <kbq-hint>{{ t().hintBelowField }}</kbq-hint>
        </kbq-form-field>

        <kbq-form-field horizontal labelClass="kbq-flex-60" contentClass="kbq-flex-40">
            <kbq-label>{{ t().fieldName }}</kbq-label>
            <input kbqInput />
            <kbq-hint>{{ t().hintBelowField }}</kbq-hint>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: var(--kbq-size-xl);
        }

        .kbq-form-field {
            width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FormFieldHorizontalExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
