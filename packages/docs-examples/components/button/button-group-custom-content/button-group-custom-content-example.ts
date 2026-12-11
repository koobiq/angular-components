import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { KbqButtonModule, KbqButtonStyles } from '@koobiq/components/button';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIcon } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Button group custom content
 */
@Component({
    selector: 'button-group-custom-content-example',
    imports: [
        KbqButtonModule,
        KbqIcon
    ],
    template: `
        <div kbq-button-group>
            <button kbq-button type="button">
                <i kbqButtonPrefix kbq-icon="kbq-diamond_16"></i>
                {{ data()[0] }}
            </button>

            <button kbq-button class="kbq-dropdown-trigger" type="button">
                {{ data()[1] }}
                <i kbqButtonSuffix kbq-icon="kbq-chevron-down-s_16"></i>
            </button>

            <button kbq-button type="button">
                {{ data()[2] }}
            </button>

            <button kbq-button type="button" [attr.aria-label]="t().more">
                <i kbq-icon="kbq-ellipsis-vertical_16"></i>
            </button>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-l'
    }
})
export class ButtonGroupCustomContentExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly data = computed(() => [this.t().archive, this.t().report, this.t().snooze]);
    protected readonly color = KbqComponentColors.ContrastFade;
    protected readonly style = KbqButtonStyles.Filled;
}
