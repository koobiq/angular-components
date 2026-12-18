import { expect, type Locator } from '@playwright/test';

const SURFACE_TOKENS = {
    '--kbq-form-field-size-border-radius': '0',
    '--kbq-form-field-default-background': 'transparent',
    '--kbq-form-field-states-focused-background': 'transparent',
    '--kbq-form-field-states-error-background': 'transparent',
    '--kbq-form-field-states-disabled-background': 'transparent'
};

/** Asserts all five surface tokens set by `kbq-panel-search-field-surface()`. */
export async function e2eExpectPanelSearchSurface(formField: Locator): Promise<void> {
    await expect
        .poll(() =>
            formField.evaluate((element) => {
                const style = getComputedStyle(element);

                return {
                    '--kbq-form-field-size-border-radius': style
                        .getPropertyValue('--kbq-form-field-size-border-radius')
                        .trim(),
                    '--kbq-form-field-default-background': style
                        .getPropertyValue('--kbq-form-field-default-background')
                        .trim(),
                    '--kbq-form-field-states-focused-background': style
                        .getPropertyValue('--kbq-form-field-states-focused-background')
                        .trim(),
                    '--kbq-form-field-states-error-background': style
                        .getPropertyValue('--kbq-form-field-states-error-background')
                        .trim(),
                    '--kbq-form-field-states-disabled-background': style
                        .getPropertyValue('--kbq-form-field-states-disabled-background')
                        .trim()
                };
            })
        )
        .toEqual(SURFACE_TOKENS);
}
