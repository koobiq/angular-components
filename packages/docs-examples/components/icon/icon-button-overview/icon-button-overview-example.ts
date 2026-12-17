import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqCheckbox } from '@koobiq/components/checkbox';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIconButton } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Icon-button
 */
@Component({
    selector: 'icon-button-overview-example',
    imports: [KbqIconButton, KbqCheckbox, FormsModule],
    template: `
        <div class="kbq-layout-margin-bottom-l">
            <button
                type="button"
                kbq-icon-button="kbq-magnifying-glass_16"
                [attr.aria-label]="t().search"
                [color]="colors.Theme"
                [disabled]="disabled()"
            ></button>
        </div>

        <kbq-checkbox [(ngModel)]="disabled">disabled</kbq-checkbox>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IconButtonOverviewExample {
    readonly disabled = model(false);

    protected readonly t = injectTranslation(TRANSLATIONS);
    colors = KbqComponentColors;
}
