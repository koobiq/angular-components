import { ENTER, SPACE, TAB } from '@angular/cdk/keycodes';

const TAB_CHROME_SELECTOR = '.kbq-tab-label, .kbq-tab-link';

/** Focusable control projected into a tab action. */
export const TAB_ACTION_FOCUSABLE = 'button, [href], input, select, textarea, [tabindex], [kbq-icon-button]';

export function tabActionFocusable(host: HTMLElement): HTMLElement | null {
    return host.matches(TAB_ACTION_FOCUSABLE) ? host : host.querySelector(TAB_ACTION_FOCUSABLE);
}

export function lockActionTabIndex(actionHost: HTMLElement): void {
    const focusable = tabActionFocusable(actionHost);

    if (focusable) {
        focusable.tabIndex = -1;
    }
}

/**
 * Tab from a focused tab moves onto that tab's action. Other visible actions are not tab stops.
 */
export function handleTabLabelActionKeydown(event: KeyboardEvent): void {
    if (event.keyCode !== TAB || event.shiftKey) {
        return;
    }

    const current = event.currentTarget as HTMLElement;
    const chrome = current.closest<HTMLElement>(TAB_CHROME_SELECTOR) ?? current;
    const actionHost = chrome.querySelector<HTMLElement>('.kbq-tab-label__action');

    if (!actionHost) {
        return;
    }

    const target = event.target as Node | null;

    if (target && actionHost.contains(target)) {
        return;
    }

    const focusable = tabActionFocusable(actionHost);

    if (!focusable) {
        return;
    }

    actionHost.removeAttribute('aria-hidden');
    focusable.tabIndex = -1;
    focusable.focus();

    if (actionHost.ownerDocument.activeElement === focusable) {
        event.preventDefault();
    }
}

/**
 * Enter/Space on the action must not select the tab. Shift+Tab returns focus to that tab.
 */
export function handleTabActionKeydown(event: KeyboardEvent): void {
    if ([ENTER, SPACE].includes(event.keyCode)) {
        event.stopPropagation();

        return;
    }

    if (event.keyCode !== TAB || !event.shiftKey) {
        return;
    }

    const chrome = (event.currentTarget as HTMLElement).closest<HTMLElement>(TAB_CHROME_SELECTOR);
    const tab =
        chrome?.querySelector<HTMLElement>('.kbq-tab-label__content') ??
        chrome?.querySelector<HTMLElement>(':scope > a');

    tab?.focus();

    if (tab && tab.ownerDocument.activeElement === tab) {
        event.preventDefault();
    }
}

export function handleTabActionFocusIn(event: FocusEvent): void {
    const chrome = (event.currentTarget as HTMLElement).closest<HTMLElement>(TAB_CHROME_SELECTOR);
    const tab = chrome?.querySelector('.kbq-tab-label__content') ?? chrome?.querySelector(':scope > a');

    tab?.classList.remove('cdk-keyboard-focused', 'cdk-focused', 'cdk-program-focused');
}
