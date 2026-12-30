import { Directive, inject } from '@angular/core';
import { KbqDropdownIconButtonTrigger, KbqDropdownTrigger } from '@koobiq/components/dropdown';

/**
 * This directive enhances `kbq-button` elements acting as dropdown triggers,
 * visually indicating the active state with the `kbq-active` class,
 * following Koobiq Design System.
 *
 * The directive relies on a separate `KbqDropdownTrigger` directive to get dropdown's state.
 */
@Directive({
    selector: `[kbq-button][kbqDropdownTriggerFor]`
})
export class KbqButtonDropdownTrigger extends KbqDropdownIconButtonTrigger {
    override dropdownTrigger = inject(KbqDropdownTrigger);
}
