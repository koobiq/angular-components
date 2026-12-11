import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import type { KbqDefaultSizes } from '@koobiq/components/core';
import { KbqLink } from '@koobiq/components/link';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Link size
 */
@Component({
    selector: 'link-size-example',
    imports: [KbqLink, KbqButtonToggleModule, FormsModule],
    template: `
        <kbq-button-toggle-group [(ngModel)]="size">
            <kbq-button-toggle value="compact">Compact</kbq-button-toggle>
            <kbq-button-toggle value="normal">Normal</kbq-button-toggle>
            <kbq-button-toggle value="big">Big</kbq-button-toggle>
        </kbq-button-toggle-group>

        <div class="example-stage kbq-layout-row kbq-layout-align-center-center">
            <a kbqLink href="https://koobiq.io/en/components/link" target="_blank" [size]="size()">
                {{ t().scanReport }}
            </a>
        </div>
    `,
    styles: `
        .example-stage {
            min-height: 160px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'kbq-layout-column kbq-layout-align-center-center' }
})
export class LinkSizeExample {
    readonly size = model<KbqDefaultSizes>('normal');

    protected readonly t = injectTranslation(TRANSLATIONS);
}
