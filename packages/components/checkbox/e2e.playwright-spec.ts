import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme } from '../../e2e/utils';

test.describe('KbqCheckboxModule', () => {
    test.describe('E2eCheckboxStateAndStyle', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eCheckboxStateAndStyle');

        test('states', async ({ page }) => {
            await page.goto('/E2eCheckboxStateAndStyle');

            const component = getComponent(page);

            // The focus ring is put on the native inputs after the first render.
            await expect(component.locator('.e2e-focused input.cdk-keyboard-focused')).toHaveCount(6);
            await expect(component).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(component).toHaveScreenshot('01-dark.png');
        });
    });

    test.describe('E2eCheckboxWithLabel', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eCheckboxWithLabel');

        test('states', async ({ page }) => {
            await page.goto('/E2eCheckboxWithLabel');

            const screenshotTarget = getComponent(page).getByTestId('e2eScreenshotTarget');

            await expect(screenshotTarget).toHaveScreenshot('02-label-light.png');
            await e2eEnableDarkTheme(page);
            await expect(screenshotTarget).toHaveScreenshot('02-label-dark.png');
        });

        test('cursor is pointer only on the clickable label, not the host dead zone', async ({ page }) => {
            await page.goto('/E2eCheckboxWithLabel');

            const checkbox = getComponent(page).locator('kbq-checkbox').first();
            const label = checkbox.locator('.kbq-checkbox__layout');

            await expect(checkbox).toBeVisible();
            await expect(label).toBeVisible();

            await expect(checkbox).not.toHaveCSS('cursor', 'pointer');
            await expect(label).toHaveCSS('cursor', 'pointer');
        });

        test('cursor is default on disabled checkbox host and label', async ({ page }) => {
            await page.goto('/E2eCheckboxWithLabel');

            const disabledCheckbox = getComponent(page).locator('kbq-checkbox.kbq-disabled').first();
            const label = disabledCheckbox.locator('.kbq-checkbox__layout');

            await expect(disabledCheckbox).toBeVisible();
            await expect(label).toBeVisible();

            await expect(disabledCheckbox).toHaveCSS('cursor', 'default');
            await expect(label).toHaveCSS('cursor', 'default');
        });
    });

    test.describe('E2eCheckboxValidation', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eCheckboxValidation');

        test('states', async ({ page }) => {
            await page.goto('/E2eCheckboxValidation');

            const component = getComponent(page);
            const screenshotTarget = component.getByTestId('e2eScreenshotTarget');

            // The focus ring is put on the native inputs after the first render.
            await expect(component.locator('.e2e-focused input.cdk-keyboard-focused')).toHaveCount(3);
            await expect(screenshotTarget).toHaveScreenshot('03-validation-light.png');
            await e2eEnableDarkTheme(page);
            await expect(screenshotTarget).toHaveScreenshot('03-validation-dark.png');
        });

        test('should take the same space in the error state without kbq-error', async ({ page }) => {
            await page.goto('/E2eCheckboxValidation');

            const component = getComponent(page);

            for (const variant of ['WithLabel', 'WithoutLabel']) {
                const invalid = component.getByTestId(`e2eCheckboxInvalid${variant}`);

                await expect(invalid).toHaveClass(/kbq-invalid/);

                const validBox = await component.getByTestId(`e2eCheckboxValid${variant}`).boundingBox();
                const invalidBox = await invalid.boundingBox();

                expect({ width: invalidBox?.width, height: invalidBox?.height }).toEqual({
                    width: validBox?.width,
                    height: validBox?.height
                });
            }
        });
    });

    test.describe('E2eCheckboxWithHint', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eCheckboxWithHint');

        test('states', async ({ page }) => {
            await page.goto('/E2eCheckboxWithHint');

            const screenshotTarget = getComponent(page).getByTestId('e2eScreenshotTarget');

            await expect(screenshotTarget).toHaveScreenshot('04-hint-light.png');
            await e2eEnableDarkTheme(page);
            await expect(screenshotTarget).toHaveScreenshot('04-hint-dark.png');
        });
    });

    test.describe('E2eCheckboxHeight', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eCheckboxHeight');
        const getBigToggle = (locator: Locator): Locator => locator.getByTestId('e2eBigToggle');

        // The component is measured alongside its wrapper: collapsed to zero height it would still
        // leave the wrapper at the line height inherited from the page and hide the defect.
        const getTargets = (locator: Locator): Locator[] =>
            ['e2eCheckboxWithoutLabel', 'e2eCheckboxWithLabel']
                .map((testId) => locator.getByTestId(testId))
                .flatMap((wrapper) => [wrapper, wrapper.locator('kbq-checkbox')]);

        test('should take one line of text in both sizes, with and without a label', async ({ page }) => {
            await page.goto('/E2eCheckboxHeight');

            const component = getComponent(page);

            for (const target of getTargets(component)) {
                await expect(target).toHaveCSS('height', '20px');
            }

            await getBigToggle(component).click();

            for (const target of getTargets(component)) {
                await expect(target).toHaveCSS('height', '24px');
            }
        });
    });
});
