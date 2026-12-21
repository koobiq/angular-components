import { CdkPortal } from '@angular/cdk/portal';
import { Directive, InjectionToken } from '@angular/core';

export const KBQ_TAB_ACTION = new InjectionToken<KbqTabAction>('KbqTabAction');

/**
 * Action shown on a tab label: selected, hovered, pressed or focused.
 * Not used on an icon-only tab. Tab moves focus from the label to this control.
 */
@Directive({
    selector: '[kbq-tab-action], [kbqTabAction]',
    providers: [{ provide: KBQ_TAB_ACTION, useExisting: KbqTabAction }]
})
export class KbqTabAction extends CdkPortal {}
