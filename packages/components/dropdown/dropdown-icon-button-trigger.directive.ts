import { Directive, inject } from '@angular/core';
import { KbqDropdownTrigger } from './dropdown-trigger.directive';

/**
 * Enhances `kbq-icon-button` elements acting as dropdown triggers,
 * visually indicating the active state with the `kbq-active` class.
 *
 * The directive relies on a separate `KbqDropdownTrigger` directive to get dropdown's state.
 */
@Directive({
    selector: `[kbq-icon-button][kbqDropdownTriggerFor]`,
    host: {
        '[class.kbq-active]': 'dropdownTrigger.opened'
    }
})
export class KbqDropdownIconButtonTrigger {
    /** The dropdown trigger whose opened state drives the active class. */
    protected readonly dropdownTrigger = inject(KbqDropdownTrigger);
}
