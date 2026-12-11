import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqTextareaModule } from '@koobiq/components/textarea';
import { KbqToolTipModule } from '@koobiq/components/tooltip';

/**
 * @title Tooltip relative to caret
 */
@Component({
    selector: 'tooltip-relative-to-caret-example',
    imports: [
        KbqFormFieldModule,
        KbqInputModule,
        KbqTextareaModule,
        KbqToolTipModule
    ],
    template: `
        <kbq-form-field>
            <input
                #inputTooltip="kbqTooltip"
                kbqInput
                placeholder="Type here"
                kbqPlacement="top"
                kbqTooltip="Follows the caret"
                kbqTrigger="manual"
                [kbqRelativeToCaret]="true"
                (input)="inputTooltip.show()"
                (blur)="inputTooltip.hide()"
            />
        </kbq-form-field>

        <kbq-form-field>
            <textarea
                #textareaTooltip="kbqTooltip"
                kbqTextarea
                placeholder="Type here"
                kbqPlacement="top"
                kbqTooltip="Follows the caret"
                kbqTrigger="manual"
                [kbqRelativeToCaret]="true"
                (input)="textareaTooltip.show()"
                (blur)="textareaTooltip.hide()"
            ></textarea>
        </kbq-form-field>
    `,
    styles: `
        kbq-form-field {
            width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-l'
    }
})
export class TooltipRelativeToCaretExample {}
