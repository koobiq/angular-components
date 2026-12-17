import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqToggleModule } from '@koobiq/components/toggle';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Toggle Label Left
 */
@Component({
    selector: 'toggle-label-left-example',
    imports: [KbqToggleModule],
    template: `
        <div
            class="example-toggle-label-left__container kbq-layout-align-center-start kbq-layout-column kbq-layout-gap-s"
        >
            <kbq-toggle labelPosition="left" [checked]="true">{{ t().tapToWake }}</kbq-toggle>
            <kbq-toggle labelPosition="left">{{ t().shakeToUndo }}</kbq-toggle>
            <kbq-toggle labelPosition="left">{{ t().vibration }}</kbq-toggle>
        </div>
    `,
    styles: `
        .example-toggle-label-left__container {
            margin-bottom: 28px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-align-center-center kbq-layout-row kbq-layout-gap-s kbq-layout-margin-top-xxl'
    }
})
export class ToggleLabelLeftExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
