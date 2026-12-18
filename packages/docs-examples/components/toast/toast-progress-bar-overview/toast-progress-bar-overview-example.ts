import { ChangeDetectionStrategy, Component, inject, type TemplateRef } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqLink } from '@koobiq/components/link';
import { KbqProgressBarModule } from '@koobiq/components/progress-bar';
import { KbqToastService } from '@koobiq/components/toast';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Toast progress bar
 */
@Component({
    selector: 'toast-progress-bar-overview-example',
    imports: [
        KbqProgressBarModule,
        KbqLink,
        KbqButtonModule
    ],
    template: `
        <ng-template #toastStickyContentTemplate let-toast>
            <kbq-progress-bar class="kbq-layout-margin-top-m kbq-layout-margin-bottom-m" mode="indeterminate" />
        </ng-template>

        <ng-template #toastStickyActionsTemplate let-toast>
            <button kbqLink type="button" (click)="toast.close()">{{ t().cancel }}</button>
        </ng-template>

        <button
            kbq-button
            type="button"
            (click)="showStickyToast(toastStickyContentTemplate, toastStickyActionsTemplate)"
        >
            {{ t().toastWithProgress }}
        </button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToastProgressBarOverviewExample {
    readonly toastService = inject(KbqToastService);

    protected readonly t = injectTranslation(TRANSLATIONS);

    showStickyToast(content: TemplateRef<any>, actions: TemplateRef<any>) {
        this.toastService.show(
            {
                title: this.t().importFiles,
                caption: this.t().importProgress,
                closeButton: false,
                content,
                actions
            },
            0
        );
    }
}
