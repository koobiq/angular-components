import { ChangeDetectionStrategy, Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { KbqAutocompleteModule } from '@koobiq/components/autocomplete';
import { KbqHighlightBackgroundPipe } from '@koobiq/components/core';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqLink } from '@koobiq/components/link';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Autocomplete with footer
 */
@Component({
    selector: 'autocomplete-with-footer-example',
    imports: [
        KbqAutocompleteModule,
        KbqInputModule,
        ReactiveFormsModule,
        KbqLink,
        KbqHighlightBackgroundPipe
    ],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().label }}</kbq-label>
            <kbq-hint>{{ t().withFooterHint }}</kbq-hint>
            <input
                #trigger="kbqAutocompleteTrigger"
                kbqInput
                [formControl]="control"
                [kbqAutocomplete]="autocomplete"
            />
            <kbq-autocomplete #autocomplete="kbqAutocomplete">
                @for (option of filteredOptions(); track option) {
                    <kbq-option [value]="option">
                        <span [innerHTML]="option | kbqHighlightBackground: control.value"></span>
                    </kbq-option>
                }
                <kbq-autocomplete-footer>
                    <button kbqLink type="button" (click)="trigger.closePanel()">{{ t().link }}</button>
                </kbq-autocomplete-footer>
            </kbq-autocomplete>
            <kbq-cleaner />
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .kbq-form-field {
            width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AutocompleteWithFooterExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly options = Array.from({ length: 100 }, (_, i) => 'Option #' + (i + 1));
    readonly control = new FormControl('');
    readonly filteredOptions = toSignal(
        this.control.valueChanges.pipe(
            debounceTime(300),
            distinctUntilChanged(),
            map((value) => this.options.filter((option) => option.toLowerCase().includes((value ?? '').toLowerCase())))
        ),
        { initialValue: this.options }
    );
}
