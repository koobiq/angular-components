import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIconButton } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Icon-button custom size
 */
@Component({
    selector: 'icon-button-custom-size-example',
    imports: [KbqIconButton],
    template: `
        <div>
            <div class="kbq-text-compact kbq-layout-margin-bottom-m icon-button-style-example__style-label">Normal</div>

            <button
                type="button"
                kbq-icon-button="kbq-magnifying-glass_24"
                class="custom-icon-button_normal"
                [attr.aria-label]="t().search"
                [color]="colors.Theme"
            ></button>
        </div>

        <div>
            <div class="kbq-text-compact kbq-layout-margin-bottom-m icon-button-style-example__style-label">
                Compact
            </div>

            <button
                type="button"
                kbq-icon-button="kbq-magnifying-glass_16"
                class="custom-icon-button_compact"
                size="compact"
                [attr.aria-label]="t().search"
                [color]="colors.Theme"
            ></button>
        </div>
    `,
    styles: `
        .icon-button-style-example__style-label {
            color: var(--kbq-foreground-contrast-secondary);
        }

        .custom-icon-button_compact {
            --kbq-icon-button-size-small-vertical-padding: var(--kbq-size-xs);
            --kbq-icon-button-size-small-horizontal-padding: var(--kbq-size-xs);
        }

        .custom-icon-button_normal {
            --kbq-icon-button-size-normal-vertical-padding: var(--kbq-size-xxs);
            --kbq-icon-button-size-normal-horizontal-padding: var(--kbq-size-xxs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-gap-3xl'
    }
})
export class IconButtonCustomSizeExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    colors = KbqComponentColors;
}
