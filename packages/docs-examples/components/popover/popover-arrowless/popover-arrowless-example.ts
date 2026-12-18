import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqComponentColors, PopUpSizes } from '@koobiq/components/core';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqPopoverModule } from '@koobiq/components/popover';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Popover arrowless
 */
@Component({
    selector: 'popover-arrowless-example',
    imports: [
        KbqButtonModule,
        KbqInputModule,
        KbqPopoverModule
    ],
    template: `
        <ng-template #customContent>
            <div [style.width.px]="400">
                <div class="kbq-layout-margin-bottom-s">{{ t().wonder }}</div>
                <kbq-form-field>
                    <input kbqInput placeholder="Interesting thought" />
                </kbq-form-field>
            </div>
        </ng-template>

        <ng-template #customFooter>
            <div class="kbq-layout-row kbq-layout-wrap kbq-layout-gap-l">
                <button color="contrast" kbq-button type="button" (click)="kbqPopover.hide(0)">{{ t().save }}</button>
                <button kbq-button type="button" (click)="kbqPopover.hide(0)">{{ t().cancel }}</button>
            </div>
        </ng-template>

        <button
            #kbqPopover="kbqPopover"
            kbq-button
            kbqPopover
            type="button"
            [kbqPopoverContent]="customContent"
            [kbqPopoverFooter]="customFooter"
            [kbqPopoverSize]="popoverSize"
            [kbqPopoverArrow]="false"
        >
            Open popover
        </button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-row'
    }
})
export class PopoverArrowlessExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    colors = KbqComponentColors;
    protected readonly popoverSize = PopUpSizes.Large;
}
