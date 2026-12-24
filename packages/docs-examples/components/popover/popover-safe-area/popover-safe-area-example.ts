import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqSafeArea } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqPopoverModule } from '@koobiq/components/popover';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Popover with Safe Area
 */
@Component({
    selector: 'popover-safe-area-example',
    imports: [KbqPopoverModule, KbqButtonModule, KbqIconModule, KbqSafeArea],
    template: `
        <div class="layout-row layout-align-center-center layout-gap-s">
            @for (item of t().items; track item.label) {
                <button
                    kbq-button
                    kbqPopover
                    kbqSafeArea
                    type="button"
                    [attr.aria-label]="item.label"
                    [kbqPopoverAriaLabel]="item.label"
                    [kbqPopoverContent]="item.text"
                >
                    <i [kbq-icon]="icons[$index]"></i>
                </button>
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PopoverSafeAreaExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly icons = ['kbq-bell_16', 'kbq-gear_16', 'kbq-user_16'];
}
