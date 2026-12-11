import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqPseudoCheckboxModule } from '@koobiq/components/core';

/**
 * @title Pseudo checkbox
 */
@Component({
    selector: 'pseudo-checkbox-example',
    imports: [
        KbqPseudoCheckboxModule
    ],
    template: `
        <div class="kbq-layout-column">
            <kbq-pseudo-checkbox />
            <kbq-pseudo-checkbox class="kbq-layout-margin-top-l" state="indeterminate" />
            <kbq-pseudo-checkbox class="kbq-layout-margin-top-l" state="checked" />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PseudoCheckboxExample {}
