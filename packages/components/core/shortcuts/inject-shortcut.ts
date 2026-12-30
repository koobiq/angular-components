import { DestroyRef, ElementRef, inject, isSignal, NgZone, type Signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { KBQ_ACTIVE_ELEMENT, KBQ_DOCUMENT_KEYDOWN_EVENTS, KBQ_PLATFORM_MAC } from '../tokens/index';
import { kbqMatchShortcut } from './matcher';
import { KBQ_HOTKEY_SCOPE, KbqHotkeyScopeStack } from './scope';
import type { KbqShortcutBinding, KbqShortcutOptions } from './types';

const NON_TYPING_INPUT_TYPES = new Set([
    'button',
    'checkbox',
    'color',
    'file',
    'hidden',
    'image',
    'radio',
    'range',
    'reset',
    'submit'
]);

/** Whether `target` is an editable text-input element where shortcuts should normally be suppressed. */
const isTypingTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) {
        return false;
    }

    const tagName = target.tagName;

    if (tagName === 'TEXTAREA') {
        return true;
    }

    if (tagName === 'INPUT') {
        const type = ((target as HTMLInputElement).type || 'text').toLowerCase();

        return !NON_TYPING_INPUT_TYPES.has(type);
    }

    if ((target as HTMLElement).isContentEditable) {
        return true;
    }

    // Some DOM implementations omit isContentEditable. Invalid values inherit from the parent.
    for (let element: Element | null = target; element; element = element.parentElement) {
        const value = element.getAttribute('contenteditable')?.toLowerCase();

        if (value === 'false') return false;
        if (value === '' || value === 'true' || value === 'plaintext-only') return true;
    }

    return false;
};

/** Whether `node` is `ancestor` or inside it, walking across Shadow DOM boundaries. */
const isComposedDescendant = (ancestor: Element, node: Node): boolean => {
    let current: Node | null = node;

    while (current) {
        if (current === ancestor) return true;

        current = current.parentNode ?? (current as ShadowRoot).host ?? null;
    }

    return false;
};

/**
 * Registers a keyboard shortcut in the current injection context and cleans it up automatically
 * when the injector is destroyed.
 *
 * Built on `KBQ_DOCUMENT_KEYDOWN_EVENTS`, `KBQ_PLATFORM_MAC`, `KBQ_ACTIVE_ELEMENT`, and
 * `KBQ_HOTKEY_SCOPE`. Matches physical `KeyboardEvent.code` values, ignores editable targets and
 * IME composition by default, respects the active hotkey scope stack, and runs `handler` inside
 * `NgZone` only when the shortcut actually triggers.
 */
export function kbqInjectShortcut(
    shortcut: KbqShortcutBinding | Signal<KbqShortcutBinding>,
    handler: (event: KeyboardEvent) => void,
    options?: KbqShortcutOptions
): void {
    const keydown$ = inject(KBQ_DOCUMENT_KEYDOWN_EVENTS);
    const activeElement$ = inject(KBQ_ACTIVE_ELEMENT);
    const isMac = inject(KBQ_PLATFORM_MAC);
    const ngZone = inject(NgZone);
    const destroyRef = inject(DestroyRef);
    const scopeStack = inject(KbqHotkeyScopeStack);

    const preventDefault = options?.preventDefault ?? true;
    const allowInInput = options?.allowInInput ?? false;
    const ignorePrevented = options?.ignorePrevented ?? true;
    const enabled = options?.enabled;

    const resolvedScope = options?.scope ?? inject(KBQ_HOTKEY_SCOPE, { optional: true });

    const targetOption = options?.target ?? 'document';
    const hostElement = targetOption === 'host' ? inject<ElementRef<Element>>(ElementRef).nativeElement : null;
    const hasTargetConstraint = targetOption !== 'document';

    const resolveTargetElement = (): Element | null => {
        if (targetOption === 'document') return null;
        if (targetOption === 'host') return hostElement;
        if (isSignal(targetOption)) return untracked(targetOption)?.nativeElement ?? null;

        return targetOption.nativeElement;
    };

    let currentActiveElement: Element | null = null;

    if (hasTargetConstraint || !allowInInput) {
        activeElement$.pipe(takeUntilDestroyed(destroyRef)).subscribe((element) => {
            currentActiveElement = element;
        });
    }

    keydown$.pipe(takeUntilDestroyed(destroyRef)).subscribe((event) => {
        if (ignorePrevented && event.defaultPrevented) return;
        if (enabled && !untracked(enabled)) return;

        const binding = isSignal(shortcut) ? untracked(shortcut) : shortcut;

        if (!binding) return;

        if (resolvedScope !== 'global' && !scopeStack.isActive(resolvedScope)) return;

        if (hasTargetConstraint) {
            const targetElement = resolveTargetElement();
            const focusNode = currentActiveElement ?? (event.target instanceof Node ? event.target : null);

            if (!targetElement || !focusNode || !isComposedDescendant(targetElement, focusNode)) return;
        }

        if (!allowInInput) {
            const eventTarget = event.composedPath?.()[0] ?? event.target;

            if (isTypingTarget(eventTarget) || (currentActiveElement && isTypingTarget(currentActiveElement))) {
                return;
            }
        }

        if (!kbqMatchShortcut(event, binding, isMac)) return;

        if (preventDefault) {
            event.preventDefault();
        }

        ngZone.run(() => handler(event));
    });
}
