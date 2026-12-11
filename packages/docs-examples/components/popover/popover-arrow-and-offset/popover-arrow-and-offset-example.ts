import { type AfterViewInit, ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    type KbqButtonToggleChange,
    KbqButtonToggleGroup,
    KbqButtonToggleModule
} from '@koobiq/components/button-toggle';
import { PopUpSizes } from '@koobiq/components/core';
import { KbqDd, KbqDl, KbqDt } from '@koobiq/components/dl';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqPopoverModule } from '@koobiq/components/popover';
import { type KbqToggleChange, KbqToggleModule } from '@koobiq/components/toggle';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Popover arrow and offset example
 */
@Component({
    selector: 'popover-arrow-and-offset-example',
    imports: [
        KbqButtonModule,
        KbqPopoverModule,
        KbqDl,
        KbqDt,
        KbqDd,
        KbqToggleModule,
        KbqButtonToggleModule,
        KbqInputModule
    ],
    template: `
        <div class="kbq-layout-row kbq-layout-align-space-around-center">
            <div class="kbq-layout-row kbq-layout-align-center-center">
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
                        <button color="contrast" kbq-button type="button" (click)="kbqPopover.hide(0)">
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
                    kbqPopoverPlacement="bottomRight"
                    [kbqPopoverContent]="customContent"
                    [kbqPopoverFooter]="customFooter"
                    [kbqPopoverArrow]="arrow"
                    [kbqPopoverArrowCentered]="arrowCentered"
                    [kbqPopoverOffset]="offset"
                    [kbqPopoverSize]="popoverSize"
                >
                    Open popover
                </button>
            </div>

            <kbq-dl [vertical]="true">
                <kbq-dt>{{ t().arrow }}</kbq-dt>
                <kbq-dd>
                    <kbq-toggle [checked]="arrow" (change)="onArrowChange($event)" />
                </kbq-dd>

                <kbq-dt>{{ t().arrowCentered }}</kbq-dt>
                <kbq-dd>
                    <kbq-toggle [checked]="arrowCentered" (change)="arrowCentered = $event.checked" />
                </kbq-dd>

                <kbq-dt>{{ t().offset }}</kbq-dt>
                <kbq-dd>
                    <kbq-button-toggle-group [value]="offset" (change)="onOffsetChange($event)">
                        <kbq-button-toggle [value]="-4">-4px</kbq-button-toggle>
                        <kbq-button-toggle [value]="0">0px</kbq-button-toggle>
                        <kbq-button-toggle [value]="4">4px</kbq-button-toggle>
                        <kbq-button-toggle [value]="8">8px</kbq-button-toggle>
                    </kbq-button-toggle-group>
                </kbq-dd>
            </kbq-dl>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PopoverArrowAndOffsetExample implements AfterViewInit {
    protected readonly toggleGroup = viewChild.required(KbqButtonToggleGroup);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected arrow = true;
    protected arrowCentered = false;
    protected offset: number | null = null;
    protected offsetChanged = false;
    protected readonly popoverSize = PopUpSizes.Large;

    ngAfterViewInit() {
        void Promise.resolve().then(() => {
            this.toggleGroup().buttonToggles().at(3)!.checked = true;
        });
    }

    onArrowChange({ checked }: KbqToggleChange) {
        if (!this.offsetChanged) {
            if (checked) {
                this.toggleGroup().buttonToggles().at(3)!.checked = true;
            } else {
                this.toggleGroup().buttonToggles().at(2)!.checked = true;
            }
        }

        this.arrow = checked;
    }

    onOffsetChange({ value }: KbqButtonToggleChange) {
        this.offsetChanged = true;
        this.offset = value;
    }
}
