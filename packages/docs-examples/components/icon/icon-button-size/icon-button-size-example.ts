import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIconButton } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Icon-button size
 */
@Component({
    selector: 'icon-button-size-example',
    imports: [KbqIconButton],
    template: `
        <div>
            <div class="kbq-text-compact kbq-layout-margin-bottom-m icon-button-style-example__style-label">Normal</div>

            <button
                type="button"
                kbq-icon-button="kbq-magnifying-glass_24"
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-gap-3xl'
    }
})
export class IconButtonSizeExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    colors = KbqComponentColors;
}
