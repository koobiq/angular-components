import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { KbqButtonModule, KbqButtonStyles } from '@koobiq/components/button';
import { KbqComponentColors } from '@koobiq/components/core';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Button group overview
 */
@Component({
    selector: 'button-group-overview-example',
    imports: [KbqButtonModule],
    template: `
        <div kbq-button-group>
            @for (item of data(); track item) {
                <button kbq-button type="button">
                    {{ item }}
                </button>
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-xl'
    }
})
export class ButtonGroupOverviewExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly data = computed(() => [this.t().archive, this.t().report, this.t().snooze]);
    protected readonly color = KbqComponentColors.ContrastFade;
    protected readonly style = KbqButtonStyles.Filled;
}
