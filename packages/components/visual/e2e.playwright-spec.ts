import { expect, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme } from '../../e2e/utils';

test.describe('KbqVisual', () => {
    test.describe('E2eVisualColorScheme', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eVisualColorScheme');

        test('color schemes', async ({ page }) => {
            await page.goto('/E2eVisualColorScheme');
            const locator = getComponent(page);
            const image = locator.locator('img');

            await expect(image).not.toHaveJSProperty('naturalWidth', 0);
            await expect(locator).toHaveScreenshot('01-light.png');

            await e2eEnableDarkTheme(page);
            await page.emulateMedia({ colorScheme: 'dark' });
            await expect(image).toHaveAttribute('src', /\/dark\//);
            await expect(image).not.toHaveJSProperty('naturalWidth', 0);
            await expect(locator).toHaveScreenshot('01-dark.png');
        });
    });

    test.describe('E2eVisualFallback', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eVisualFallback');

        test('missing picture', async ({ page }) => {
            await page.goto('/E2eVisualFallback');
            const locator = getComponent(page);

            await expect(locator.locator('img')).toHaveCount(0);
            await expect(locator.getByTestId('e2eVisualFallbackSlot')).toHaveText(
                'The image failed to load, fallback content instead'
            );
            await expect(locator).toHaveScreenshot('02.png');
        });
    });

    test.describe('E2eVisualDarkOverride', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eVisualDarkOverride');

        test('keeps a pinned dark picture on a light page', async ({ page }) => {
            await page.goto('/E2eVisualDarkOverride');
            const locator = getComponent(page);
            const image = locator.locator('img');

            await expect(image).toHaveAttribute('src', /\/dark\//);
            await expect(image).not.toHaveJSProperty('naturalWidth', 0);
            await expect(locator).toHaveScreenshot('03-light-override.png');
        });
    });

    test.describe('E2eVisualLightOverride', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eVisualLightOverride');

        test('keeps a pinned light picture on a dark page', async ({ page }) => {
            await page.goto('/E2eVisualLightOverride');
            await e2eEnableDarkTheme(page);
            await page.emulateMedia({ colorScheme: 'dark' });

            const locator = getComponent(page);
            const image = locator.locator('img');

            await expect(image).toHaveAttribute('src', /\/light\//);
            await expect(image).not.toHaveJSProperty('naturalWidth', 0);
            await expect(locator).toHaveScreenshot('03-dark-override.png');
        });
    });
});
