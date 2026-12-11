import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme } from '../../e2e/utils';

test.describe('KbqTimepickerModule', () => {
    test.describe('E2eTimepickerStates', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eTimepickerStates');

        test('states', async ({ page }) => {
            await page.goto('/E2eTimepickerStates');
            await expect(getComponent(page)).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('01-dark.png');
        });

        test('should not let digits grow beyond the mask on incomplete value', async ({ page }) => {
            await page.goto('/E2eTimepickerStates');

            const input = page.getByTestId('e2eTimepickerShort');

            // an incomplete value: the minutes part has a single digit, so it never parses as time
            await input.fill('11:1');
            // place the caret at the very beginning, as a mouse click would
            await input.evaluate((element: HTMLInputElement) => element.setSelectionRange(0, 0));

            for (let index = 0; index < 10; index++) {
                await input.press('9');
            }

            // The incomplete value keeps the localized minute placeholder; it must not grow past the mask.
            await expect(input).toHaveValue(/^([\dч]){2}:([\dм]){2}$/);
        });
    });

    test.describe('E2eTimepickerReadonly', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eTimepickerReadonly');

        test('readonly', async ({ page }) => {
            await page.goto('/E2eTimepickerReadonly');

            const input = page.getByTestId('e2eTimepickerReadonlyInput');

            // Typing must not change the value of a readonly field.
            await input.click();
            await page.keyboard.type('2359');
            await expect(input).toHaveValue('14:30');

            // The click above focused the input: blur it so the shot shows the unfocused readonly state.
            await input.evaluate((element: HTMLInputElement) => element.blur());

            // The pointer rests over the input after the click: park it off the scenario before the shot.
            await page.mouse.move(page.viewportSize()!.width - 1, page.viewportSize()!.height - 1);

            const screenshotTarget = getComponent(page).getByTestId('e2eScreenshotTarget');

            await expect(screenshotTarget).toHaveScreenshot('02-light.png');
            await e2eEnableDarkTheme(page);
            await expect(screenshotTarget).toHaveScreenshot('02-dark.png');
        });
    });
});
