import { TAB } from '@angular/cdk/keycodes';
import { CdkPortal } from '@angular/cdk/portal';
import { Directive, InjectionToken } from '@angular/core';

/** Injection token for the tab action portal. */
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

const FOCUSABLE_SELECTOR = 'button, [href], input, select, textarea, [tabindex], [kbq-icon-button]';

/**
 * Tab from a focused tab moves onto that tab's action. Other visible actions are not tab stops.
 *
 * @internal
 */
export function handleTabLabelActionKeydown(event: KeyboardEvent): void {
    if (event.keyCode !== TAB || event.shiftKey) {
        return;
    }

    const tabHost = (event.currentTarget as HTMLElement).closest<HTMLElement>('.kbq-tab-label, .kbq-tab-link');
    const actionHost = tabHost?.querySelector<HTMLElement>('.kbq-tab-label__action');
    const focusable = actionHost?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);

    if (!actionHost || !focusable) {
        return;
    }

    actionHost.removeAttribute('aria-hidden');
    focusable.focus();

    if (actionHost.ownerDocument.activeElement === focusable) {
        event.preventDefault();
    }
}
