import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqProgressSpinnerModule } from '@koobiq/components/progress-spinner';

/**
 * @title Progress spinner indeterminate
 */
@Component({
    selector: 'progress-spinner-indeterminate-example',
    imports: [KbqProgressSpinnerModule],
    template: `
        <kbq-progress-spinner class="kbq-layout-margin-right-s" size="big" mode="indeterminate" />
        <kbq-progress-spinner class="kbq-layout-margin-right-s" size="big" color="contrast" mode="indeterminate" />
        <kbq-progress-spinner size="big" color="contrast-fade" mode="indeterminate" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-row'
    }
})
export class ProgressSpinnerIndeterminateExample {}
