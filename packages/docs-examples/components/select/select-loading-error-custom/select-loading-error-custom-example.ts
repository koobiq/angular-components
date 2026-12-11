import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqForm, KbqFormElement } from '@koobiq/components/core';
import { KbqEmptyStateModule } from '@koobiq/components/empty-state';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqSelectModule } from '@koobiq/components/select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const delayBeforeShowError = 3000;

/**
 * @title Select loading error (custom)
 */
@Component({
    selector: 'select-loading-error-custom-example',
    imports: [
        KbqSelectModule,
        FormsModule,
        KbqIconModule,
        KbqForm,
        KbqFormElement,
        KbqButtonModule,
        KbqEmptyStateModule
    ],
    template: `
        <form novalidate class="kbq-form-vertical">
            <div class="kbq-form__row">
                <label class="kbq-form__label">{{ t().customErrorState }}</label>
                <kbq-form-field>
                    <kbq-select (opened)="loadOptions()" (closed)="reset()">
                        @if (loading()) {
                            <kbq-select-loading />
                        }

                        @if (error()) {
                            <kbq-empty-state
                                class="kbq-layout-margin-top-l kbq-layout-margin-bottom-3xl"
                                [errorColor]="true"
                            >
                                <i
                                    kbq-empty-state-icon
                                    kbq-icon-item="kbq-triangle-exclamation_16"
                                    color="contrast"
                                    [big]="true"
                                    [fade]="true"
                                ></i>
                                <div kbq-empty-state-text>{{ t().failedToLoadLocations }}</div>
                                <div kbq-empty-state-actions>
                                    <button kbq-button type="button" color="theme" kbqStyle="transparent">
                                        {{ t().tryAgain }}
                                    </button>
                                </div>
                            </kbq-empty-state>
                        }
                    </kbq-select>
                </kbq-form-field>
            </div>
        </form>
    `,
    styles: `
        .kbq-form-field {
            width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-column kbq-layout-align-center-center'
    }
})
export class SelectLoadingErrorCustomExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly error = signal(false);
    readonly loading = signal(true);

    protected loadOptions() {
        setTimeout(() => {
            this.loading.set(false);
            this.error.set(true);
        }, delayBeforeShowError);
    }

    protected reset() {
        this.loading.set(true);
        this.error.set(false);
    }
}
