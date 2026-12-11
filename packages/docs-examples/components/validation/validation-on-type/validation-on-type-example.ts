import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { KbqComponentColors, PopUpPlacements } from '@koobiq/components/core';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqToolTipModule, KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const restSymbolsRegex = /[^0-9a-zA-Zа-яА-ЯйЙёЁ]+/g;

/**
 * @title Validation on type
 */
@Component({
    selector: 'validation-on-type-example',
    imports: [
        ReactiveFormsModule,
        KbqToolTipModule,
        KbqInputModule
    ],
    template: `
        <form novalidate [formGroup]="checkOnFlyForm">
            <kbq-form-field>
                <kbq-label>{{ t().folderName }}</kbq-label>
                <input
                    formControlName="folderName"
                    kbqInput
                    kbqTrigger="manual"
                    [kbqEnterDelay]="10"
                    [kbqPlacement]="popUpPlacements.Top"
                    [kbqRelativeToCaret]="true"
                    [kbqTooltip]="t().lettersAndNumbers"
                    [kbqTooltipColor]="colors.Error"
                    (blur)="onBlur()"
                    (input)="onInput($event)"
                />

                <kbq-cleaner />

                <kbq-hint>{{ t().onlyLettersAndNumbers }}</kbq-hint>
            </kbq-form-field>
        </form>
    `,
    styles: `
        form {
            width: 320px;
            padding: 1px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-row'
    }
})
export class ValidationOnTypeExample {
    protected readonly tooltip = viewChild(KbqTooltipTrigger);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly popUpPlacements = PopUpPlacements;
    protected readonly colors = KbqComponentColors;
    protected readonly checkOnFlyForm = new FormGroup({
        folderName: new FormControl('')
    });

    protected onInput(event: Event): void {
        if (!(event.target instanceof HTMLInputElement)) return;

        const { value } = event.target;
        const allowedValue = value.replace(restSymbolsRegex, '');

        // A valid character leaves nothing to filter out, so the hint goes as soon as one is typed.
        if (allowedValue === value) {
            this.tooltip()?.hide();

            return;
        }

        this.checkOnFlyForm.controls.folderName.setValue(allowedValue);
        this.tooltip()?.show();
    }

    protected onBlur(): void {
        this.tooltip()?.hide();
    }
}
