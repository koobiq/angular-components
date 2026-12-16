import { expect, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme } from '../../e2e/utils';

test.describe('KbqVisual', () => {
    test.describe('E2eVisualColorScheme', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eVisualColorScheme');

        test('color schemes', async ({ page }) => {
            await page.goto('/E2eVisualColorScheme');
            const locator = getComponent(page);
            const images = locator.locator('img');

            await expect(images).toHaveCount(2);
            await expect(images.first()).not.toHaveJSProperty('naturalWidth', 0);
            await expect(images.last()).not.toHaveJSProperty('naturalWidth', 0);

            await expect(locator).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(locator).toHaveScreenshot('01-dark.png');
        });
    });
});
