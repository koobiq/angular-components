import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqClampedText } from '@koobiq/components/clamped-text';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Clamped-text overview
 */
@Component({
    selector: 'clamped-text-overview-example',
    imports: [KbqClampedText],
    template: `
        <div class="kbq-layout-margin-bottom-l">
            <kbq-clamped-text>
                {{ t().ddosText }}
            </kbq-clamped-text>
        </div>
    `,
    styles: `
        :host > div {
            box-sizing: border-box;
            overflow: auto;
            resize: horizontal;
            max-width: 100%;
            min-width: 150px;
            min-height: 152px;
            padding: var(--kbq-size-xxs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ClampedTextOverviewExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
