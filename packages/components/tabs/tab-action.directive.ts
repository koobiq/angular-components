import { CdkPortal } from '@angular/cdk/portal';
import { Directive, InjectionToken } from '@angular/core';

/** Injection token for the tab action template. */

export const KBQ_TAB_ACTION = new InjectionToken<KbqTabAction>('KbqTabAction');

/**
 * Action shown on a tab label: visible on the selected tab, on hover, and on focus.
 * Not used on an icon-only tab. Tab moves focus from the label to this control.
 */
@Directive({
    selector: '[kbq-tab-action], [kbqTabAction]',
    providers: [{ provide: KBQ_TAB_ACTION, useExisting: KbqTabAction }]
})
export class KbqTabAction extends CdkPortal {}
