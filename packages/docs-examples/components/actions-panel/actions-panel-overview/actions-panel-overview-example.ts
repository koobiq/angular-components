import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    inject,
    TemplateRef,
    viewChild
} from '@angular/core';
import { KbqActionsPanel, type KbqActionsPanelRef } from '@koobiq/components/actions-panel';
import { KbqButtonModule } from '@koobiq/components/button';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Actions panel overview
 */
@Component({
    selector: 'actions-panel-overview-example',
    imports: [KbqButtonModule],
    template: `
        <button kbq-button type="button" (click)="open()">{{ t().open }}</button>

        <ng-template>
            <button color="contrast" kbq-button type="button" (click)="action('Action1')">{{ t().action1 }}</button>
            <button
                color="contrast"
                kbq-button
                class="kbq-layout-margin-left-xxs"
                type="button"
                (click)="action('Action2')"
            >
                {{ t().action2 }}
            </button>
            <button
                color="contrast"
                kbq-button
                class="kbq-layout-margin-left-xxs"
                type="button"
                (click)="action('Action3')"
            >
                {{ t().action3 }}
            </button>
        </ng-template>
    `,
    styles: `
        :host {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 64px;
            overflow: hidden;
        }
    `,
    providers: [KbqActionsPanel],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ActionsPanelOverviewExample {
    private readonly actionsPanel = inject(KbqActionsPanel, { self: true });
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    private readonly templateRef = viewChild.required(TemplateRef);

    private actionsPanelRef?: KbqActionsPanelRef | null;

    protected readonly t = injectTranslation(TRANSLATIONS);

    constructor() {
        afterNextRender(() => this.open());
    }

    protected action(action: string): void {
        this.actionsPanelRef?.close(action);
    }

    protected open(): void {
        if (this.actionsPanelRef) return;

        this.actionsPanelRef = this.actionsPanel.open(this.templateRef(), {
            overlayContainer: this.elementRef
        });

        this.actionsPanelRef.beforeOpened.subscribe(() => {
            console.log('before actions-panel opened');
        });

        this.actionsPanelRef.afterOpened.subscribe(() => {
            console.log('after actions-panel opened');
        });

        this.actionsPanelRef.beforeClosed.subscribe((result) => {
            console.log('before actions-panel closed', result);
        });

        this.actionsPanelRef.afterClosed.subscribe((result) => {
            console.log('after actions-panel closed', result);
            this.actionsPanelRef = null;
        });
    }
}
