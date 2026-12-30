import { effect, untracked } from '@angular/core';

/**
 * Tracks option values across passes so a component can react to an option view rebound in place: a loop
 * tracked by index or a virtual scroll puts another item behind the same option instance without
 * `options.changes` emitting.
 */
function trackOptionValues<T, V>(
    previousValues: ReadonlyMap<T, V> | undefined,
    options: readonly T[],
    readValue: (option: T) => V
): { values: Map<T, V>; changed: boolean } {
    const values = new Map<T, V>();
    let changed = false;

    for (const option of options) {
        const value = readValue(option);

        if (previousValues?.has(option) && !Object.is(previousValues.get(option), value)) {
            changed = true;
        }

        values.set(option, value);
    }

    return { values, changed };
}

/**
 * Runs `onChanged` after a pass in which an option view that survived from the previous pass now holds
 * another value. `options` and `readValue` are tracked; `onChanged` runs untracked.
 *
 * @docs-private
 */
export function kbqOnOptionValueChanges<T, V>(
    options: () => readonly T[],
    readValue: (option: T) => V,
    onChanged: (options: readonly T[]) => void
): void {
    let previousValues: Map<T, V> | undefined;

    effect(() => {
        const current = options();
        const { values, changed } = trackOptionValues(previousValues, current, readValue);

        previousValues = values;

        untracked(() => {
            if (changed) onChanged(current);
        });
    });
}

/**
 * Whether every selected option matches one of `values`.
 *
 * @docs-private
 */
export function kbqSelectedOptionsMatchValues<O, V>(
    selected: readonly O[],
    values: readonly V[],
    matches: (option: O, value: V) => boolean
): boolean {
    return selected.every((option) => values.some((value) => matches(option, value)));
}

/**
 * Whether every value that has a rendered option is selected, so re-applying `values` would not change
 * the rendered selection.
 *
 * @docs-private
 */
export function kbqSelectionCoversValues<O, V>(
    options: readonly O[],
    selected: readonly O[],
    values: readonly V[],
    matches: (option: O, value: V) => boolean
): boolean {
    return values.every(
        (value) =>
            !options.some((option) => matches(option, value)) || selected.some((option) => matches(option, value))
    );
}
