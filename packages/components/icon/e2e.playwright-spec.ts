import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme } from '../../e2e/utils';

test.describe('KbqIconModule', () => {
    test.describe('E2eIconStateAndStyle', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eIconStateAndStyle');
        const getTestTable = (locator: Locator) => locator.getByTestId('e2eIconTable');
        const getTokenOverrideTable = (locator: Locator) => locator.getByTestId('e2eIconTokenOverrideTable');

        test('states', async ({ page }) => {
            await page.goto('/E2eIconStateAndStyle');
            const locator = getComponent(page);
            const screenshotTarget = getTestTable(locator);

            await expect(screenshotTarget).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(screenshotTarget).toHaveScreenshot('01-dark.png');
        });

        test('takes the icon color tokens from an ancestor', async ({ page }) => {
            await page.goto('/E2eIconStateAndStyle');
            const screenshotTarget = getTokenOverrideTable(getComponent(page));

            await expect(screenshotTarget).toHaveScreenshot('03-light.png');
            await e2eEnableDarkTheme(page);
            await expect(screenshotTarget).toHaveScreenshot('03-dark.png');
        });
    });

    test.describe('E2eIconSvg', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eIconSvg');

        test('svg icons', async ({ page }) => {
            await page.goto('/E2eIconSvg');
            const component = getComponent(page);

            await expect(component).toHaveScreenshot('02-light.png');
            await e2eEnableDarkTheme(page);
            await expect(component).toHaveScreenshot('02-dark.png');
        });
    });

    test.describe('E2eIconUnresolvedName', () => {
        // ICN-BUG-03: an unresolved name removed whatever svg the host held, projected content included.
        test('keeps projected svg content when the name does not resolve', async ({ page }) => {
            await page.goto('/E2eIconUnresolvedName');

            // Not `toBeVisible`: the literal svg has no size of its own, so presence is what matters.
            await expect(page.getByTestId('e2eIconProjectedSvg')).toBeAttached();
            await expect(page.getByTestId('e2eIconUnresolvedName').locator('svg')).toHaveCount(1);
        });
    });

    test.describe('E2eIconSvgDropdown', () => {
        test('svg icons in a dropdown panel', async ({ page }) => {
            await page.goto('/E2eIconSvgDropdown');
            await page.getByTestId('e2eIconSvgDropdownTrigger').click();

            const pane = page.locator('.cdk-overlay-pane');

            // The panel is attached asynchronously; the pane is the screenshot target because the
            // fixture host does not contain the overlay and its geometry was what made the original
            // assertion unstable.
            await expect(pane).toHaveCount(1);

            await expect(pane).toHaveScreenshot('04-light.png');
            await e2eEnableDarkTheme(page);
            await expect(pane).toHaveScreenshot('04-dark.png');
        });
    });

    test.describe('E2eIconButtonNativeActivation', () => {
        test('activates once from click, Enter and Space', async ({ page }) => {
            await page.goto('/E2eIconButtonNativeActivation');

            const button = page.getByRole('button', { name: 'Add' });
            const count = page.getByTestId('e2eIconButtonClicks');

            await expect(button).toHaveAttribute('type', 'button');
            await page.getByRole('link', { name: 'Next' }).focus();
            await page.keyboard.press('Tab');
            await expect(button).toBeFocused();

            await page.keyboard.press('Enter');
            await expect(count).toHaveText('1');

            await page.keyboard.press('Space');
            await expect(count).toHaveText('2');

            await button.click();
            await expect(count).toHaveText('3');
        });
    });

    test.describe('E2eIconButtonSize', () => {
        test('normal is 24×24 with 4px padding, compact is 16×16 with no padding', async ({ page }) => {
            await page.goto('/E2eIconButtonSize');

            const cases = [
                ['e2eIconButtonNormalButton', '4px', 24],
                ['e2eIconButtonNormalIcon', '4px', 24],
                ['e2eIconButtonCompactButton', '0px', 16],
                ['e2eIconButtonCompactIcon', '0px', 16]
            ] as const;

            for (const [testId, padding, size] of cases) {
                const host = page.getByTestId(testId);

                await expect(host).toHaveCSS('padding-top', padding);
                await expect(host).toHaveCSS('padding-right', padding);
                await expect(host).toHaveCSS('padding-bottom', padding);
                await expect(host).toHaveCSS('padding-left', padding);
                await expect(host).toHaveCSS('box-sizing', 'border-box');

                const box = await host.boundingBox();

                expect(box).not.toBeNull();
                // `boundingBox` returns fractional CSS pixels under non-integer display scaling;
                // the contract is the integer geometry.
                expect(Math.round(box!.width)).toBe(size);
                expect(Math.round(box!.height)).toBe(size);
            }

            const wideIcon = page.getByTestId('e2eIconButtonWideIcon');

            await expect(wideIcon).toHaveCSS('font-size', '24px');
            await expect(wideIcon).toHaveCSS('padding-top', '4px');

            const wideBox = await wideIcon.boundingBox();

            expect(wideBox).not.toBeNull();
            expect(Math.round(wideBox!.width)).toBe(32);
            expect(Math.round(wideBox!.height)).toBe(32);
        });
    });
});
