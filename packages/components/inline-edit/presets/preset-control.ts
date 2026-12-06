import { DestroyRef, inject, signal, type WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { FormControl } from '@angular/forms';

/**
 * Mirrors a preset's form control into a signal the inline edit can read while it is idle.
 *
 * Call it from an injection context: it resolves `DestroyRef` there and unsubscribes with that injector.
 * `writeValue` has to update the control with `{ emitEvent: true }`, or this mirror stays on the
 * previous value and view mode does not follow the control.
 */
export function bindPresetControl<T>(control: FormControl<T>): {
    current: WritableSignal<T>;
    readValue: () => T;
} {
    const current = signal(control.value) as WritableSignal<T>;
    const destroyRef = inject(DestroyRef);

    control.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe((value) => current.set(value));

    return { current, readValue: () => current() };
}
