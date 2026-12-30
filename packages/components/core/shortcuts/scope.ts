import { DestroyRef, inject, Injectable, InjectionToken, type Provider, type Signal, signal } from '@angular/core';

/**
 * An isolation layer on the hotkey scope stack.
 *
 * Shortcuts bound to a scope only fire while that scope sits at the top of the stack, which lets
 * modals, sidepanels, and custom overlays silence background shortcuts automatically.
 */
export interface KbqHotkeyScope {
    /** Whether this scope is currently active on the stack. */
    readonly active: Signal<boolean>;

    /** Places this scope at the top of the active scope stack. */
    activate(): void;

    /** Removes this scope from the active scope stack. */
    deactivate(): void;
}

/**
 * Options for {@link kbqHotkeyScopeProvider}.
 */
export interface KbqHotkeyScopeOptions {
    /**
     * Whether the scope activates immediately when created. Set to `false` for hosts that stay mounted
     * while hidden and call `activate()`/`deactivate()` manually. Defaults to `true`.
     */
    readonly active?: boolean;
}

/**
 * Root stack tracking active {@link KbqHotkeyScope} layers.
 *
 * @docs-private
 */
@Injectable({ providedIn: 'root' })
export class KbqHotkeyScopeStack {
    private readonly stack: KbqHotkeyScope[] = [];

    /** The topmost active scope, or `null` when the root (page) layer is active. */
    get top(): KbqHotkeyScope | null {
        return this.stack.at(-1) ?? null;
    }

    /** Creates a new scope registered against this stack. */
    createScope(active = true): KbqHotkeyScope {
        const activeSignal = signal(false);

        const scope: KbqHotkeyScope = {
            active: activeSignal.asReadonly(),
            activate: () => {
                const index = this.stack.indexOf(scope);

                if (index !== -1) {
                    if (index === this.stack.length - 1) return;

                    this.stack.splice(index, 1);
                }

                this.stack.push(scope);
                activeSignal.set(true);
            },
            deactivate: () => {
                const index = this.stack.indexOf(scope);

                if (index !== -1) {
                    this.stack.splice(index, 1);
                }

                activeSignal.set(false);
            }
        };

        if (active) {
            scope.activate();
        }

        return scope;
    }

    /**
     * Whether shortcuts belonging to `scope` (or `null` for the root layer) are allowed to fire.
     */
    isActive(scope: KbqHotkeyScope | null): boolean {
        return this.top === scope;
    }
}

/**
 * Hierarchical DI token providing the current {@link KbqHotkeyScope} to descendant components and
 * {@link kbqInjectShortcut} calls.
 */
export const KBQ_HOTKEY_SCOPE = new InjectionToken<KbqHotkeyScope>('[KBQ_HOTKEY_SCOPE]');

/**
 * Creates a provider for {@link KBQ_HOTKEY_SCOPE} tied to the declaring injector's `DestroyRef`.
 */
export function kbqHotkeyScopeProvider(options?: KbqHotkeyScopeOptions): Provider {
    return {
        provide: KBQ_HOTKEY_SCOPE,
        useFactory: (): KbqHotkeyScope => {
            const stack = inject(KbqHotkeyScopeStack);
            const destroyRef = inject(DestroyRef);
            const scope = stack.createScope(options?.active ?? true);

            destroyRef.onDestroy(() => scope.deactivate());

            return scope;
        }
    };
}
