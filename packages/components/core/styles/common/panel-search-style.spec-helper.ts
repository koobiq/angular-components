import { compile } from 'sass';

const EXPECTED_HORIZONTAL_PADDING = 'calc(var(--kbq-size-xs) - var(--kbq-size-border-width) + var(--kbq-size-xxs))';

/**
 * Compiles a component SCSS file, injects the resulting CSS into `document.head` for the duration of `fn`,
 * and removes the `<style>` element afterwards.
 */
export function withCompiledScss(scssPath: string, fn: (compiledCss: string) => void): void {
    const compiledCss = compile(scssPath).css;
    const style = document.createElement('style');

    style.textContent = compiledCss;
    document.head.appendChild(style);

    try {
        fn(compiledCss);
    } finally {
        style.remove();
    }
}

/** Asserts all five surface tokens set by `kbq-panel-search-field-surface()`. */
export function expectPanelSearchFieldSurface(formField: HTMLElement): void {
    const fieldStyle = getComputedStyle(formField);

    expect(fieldStyle.getPropertyValue('--kbq-form-field-size-border-radius').trim()).toBe('0');
    expect(fieldStyle.getPropertyValue('--kbq-form-field-default-background').trim()).toBe('transparent');
    expect(fieldStyle.getPropertyValue('--kbq-form-field-states-focused-background').trim()).toBe('transparent');
    expect(fieldStyle.getPropertyValue('--kbq-form-field-states-error-background').trim()).toBe('transparent');
    expect(fieldStyle.getPropertyValue('--kbq-form-field-states-disabled-background').trim()).toBe('transparent');
}

/** Asserts surface and horizontal container-padding tokens set by `kbq-panel-search-field-padding()`. */
export function expectPanelSearchFieldPadding(formField: HTMLElement): void {
    expectPanelSearchFieldSurface(formField);

    const fieldStyle = getComputedStyle(formField);

    expect(fieldStyle.getPropertyValue('--kbq-form-field-size-container-left-padding').trim()).toBe(
        EXPECTED_HORIZONTAL_PADDING
    );
    expect(fieldStyle.getPropertyValue('--kbq-form-field-size-container-right-padding').trim()).toBe(
        EXPECTED_HORIZONTAL_PADDING
    );
}

/** Asserts that clicking `container` after blurring `input` restores focus to `input`. */
export function expectContainerClickFocusesInput(
    container: HTMLElement,
    input: HTMLInputElement,
    detectChanges: () => void
): void {
    input.blur();
    container.click();
    detectChanges();

    expect(document.activeElement).toBe(input);
}
