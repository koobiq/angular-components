import { ChangeDetectionStrategy, Component, inject, type TemplateRef } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqLink } from '@koobiq/components/link';
import { KbqToastService, KbqToastStyle } from '@koobiq/components/toast';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Toast report
 */
@Component({
    selector: 'toast-report-overview-example',
    imports: [
        KbqLink,
        KbqButtonModule
    ],
    template: `
        <ng-template #toastContentTemplate>
            {{ t().report }}&nbsp;
            <span class="kbq-text-normal-strong">{{ t().perimeterProtection }}</span>
            &nbsp;{{ t().deleted }}
        </ng-template>

        <ng-template #toastActionsTemplate let-toast>
            <button kbqLink type="button" (click)="toast.close()">{{ t().restore }}</button>
        </ng-template>

        <button kbq-button type="button" (click)="showToast(toastContentTemplate, toastActionsTemplate)">
            {{ t().report }}
        </button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToastReportOverviewExample {
    readonly toastService = inject(KbqToastService);

    protected readonly t = injectTranslation(TRANSLATIONS);

    showToast(caption: TemplateRef<any>, actions: TemplateRef<any>) {
        this.toastService.show({ style: KbqToastStyle.Success, caption, actions }, 0);
    }
}
