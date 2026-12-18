import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqSelectModule } from '@koobiq/components/select';
import { KbqSidepanelModule, KbqSidepanelPosition, KbqSidepanelService } from '@koobiq/components/sidepanel';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

@Component({
    selector: 'example-sidepanel-resizable-content',
    imports: [KbqSidepanelModule],
    template: `
        <kbq-sidepanel-header [closeable]="true">{{ t().sidepanel }}</kbq-sidepanel-header>
        <kbq-sidepanel-body class="layout-padding">{{ t().body }}</kbq-sidepanel-body>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExampleSidepanelResizableContent {
    protected readonly t = injectTranslation(TRANSLATIONS);
}

/**
 * @title Sidepanel resizing
 */
@Component({
    selector: 'sidepanel-resizable-example',
    imports: [KbqSelectModule, KbqButtonModule],
    template: `
        <kbq-form-field style="max-width: 120px" class="layout-margin-bottom-s" horizontal>
            <kbq-label>{{ t().position }}</kbq-label>
            <kbq-select [(value)]="position">
                <kbq-option value="right">Right</kbq-option>
                <kbq-option value="left">Left</kbq-option>
                <kbq-option value="top">top</kbq-option>
                <kbq-option value="bottom">bottom</kbq-option>
            </kbq-select>
        </kbq-form-field>

        <br />

        <button kbq-button type="button" color="contrast" (click)="open()">
            <span>{{ t().open }}</span>
        </button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidepanelResizableExample {
    private readonly sidepanelService = inject(KbqSidepanelService);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected position = KbqSidepanelPosition.Right;

    open() {
        this.sidepanelService.open(ExampleSidepanelResizableContent, {
            resizable: true,
            position: this.position
        });
    }
}
