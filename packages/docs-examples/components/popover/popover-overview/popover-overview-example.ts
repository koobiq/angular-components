import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqPopoverModule } from '@koobiq/components/popover';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Popover common
 */
@Component({
    selector: 'popover-overview-example',
    imports: [KbqPopoverModule, KbqButtonModule, KbqInputModule],
    template: `
        <ng-template #customContent>
            <div class="kbq-layout-margin-bottom-s">{{ t().wonder }}</div>
            <kbq-form-field>
                <input kbqInput [placeholder]="t().placeholder" />
            </kbq-form-field>
        </ng-template>

        <ng-template #customFooter>
            <div class="kbq-layout-row kbq-layout-wrap" style="gap: 16px">
                <button kbq-button type="button" color="contrast" (click)="kbqPopover.hide(0)">
                    {{ t().save }}
                </button>
                <button kbq-button type="button" (click)="kbqPopover.hide(0)">{{ t().cancel }}</button>
            </div>
        </ng-template>

        <button
            #kbqPopover="kbqPopover"
            kbq-button
            kbqPopover
            type="button"
            kbqPopoverClass="popover-overview-example"
            [kbqPopoverContent]="customContent"
            [kbqPopoverFooter]="customFooter"
        >
            {{ t().open }}
        </button>
    `,
    styles: `
        ::ng-deep .kbq-popover.kbq-popover_medium.popover-overview-example {
            width: 400px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-align-center'
    }
})
export class PopoverOverviewExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
