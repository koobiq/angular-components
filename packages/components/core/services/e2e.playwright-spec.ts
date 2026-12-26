import { expect, test } from '@playwright/test';

test('a custom theme sets the browser scheme without overriding nested themes', async ({ page }) => {
    await page.goto('/E2eCustomTheme');

    const body = page.locator('body');
    const control = page.getByTestId('control');

    await expect(body).toContainClass('kbq-midnight');
    await expect(body).not.toContainClass('kbq-dark');
    await expect(body).toHaveCSS('color-scheme', 'dark');
    await expect(control).toHaveCSS('color-scheme', 'dark');
    await expect(page.getByTestId('nestedControl')).toHaveCSS('color-scheme', 'light');

    await page.getByTestId('light').click();
    await expect(body).toContainClass('kbq-light');
    await expect(body).toHaveCSS('color-scheme', 'light');
    await expect(control).toHaveCSS('color-scheme', 'light');
});
