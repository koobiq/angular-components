import { expect, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme } from '../../e2e/utils';

test.describe('KbqTreeModule', () => {
    test.describe('E2eTreeStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eTreeStates');

        test('states', async ({ page }) => {
            await page.goto('/E2eTreeStates');

            await expect(getComponent(page)).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('01-dark.png');
        });
    });

    test.describe('E2eTreeTwoLineNode', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eTreeTwoLineNode');

        test('states', async ({ page }) => {
            await page.goto('/E2eTreeTwoLineNode');

            await expect(getComponent(page)).toHaveScreenshot('02-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('02-dark.png');
        });
    });

    test.describe('E2eTreeOptionActionVisibility', () => {
        const getOptionAction = (page: Page, option: string) =>
            page.getByTestId(option).locator('.kbq-action-container');

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eTreeOptionActionVisibility');
        });

        test('reveals the action on hover only', async ({ page }) => {
            await expect(getOptionAction(page, 'node-1')).toBeHidden();

            await page.getByTestId('node-1').hover();
            await expect(getOptionAction(page, 'node-1')).toBeVisible();

            await page.mouse.move(0, 0);
            await expect(getOptionAction(page, 'node-1')).toBeHidden();
        });

        test('hides the action of a mouse-focused option once the pointer leaves', async ({ page }) => {
            await page.getByTestId('node-1').click();
            await page.mouse.move(0, 0);

            await expect(page.getByTestId('e2eTree')).not.toHaveClass(/cdk-keyboard-focused/);
            await expect(getOptionAction(page, 'node-1')).toBeHidden();
        });

        test('reveals the action of the keyboard-focused option', async ({ page }) => {
            // Tab focuses the tree, which hands the roving focus to its first option, as the list does.
            await page.keyboard.press('Tab');
            await expect(page.getByTestId('e2eTree')).toHaveClass(/cdk-keyboard-focused/);
            await expect(page.getByTestId('node-1')).toHaveClass(/kbq-focused/);
            await expect(getOptionAction(page, 'node-1')).toBeVisible();

            await page.keyboard.press('ArrowDown');

            await expect(getOptionAction(page, 'node-2')).toBeVisible();
            // node-1 lost the roving focus, so its action goes away with it.
            await expect(page.getByTestId('node-1')).not.toHaveClass(/kbq-focused/);
            await expect(getOptionAction(page, 'node-1')).toBeHidden();
        });

        test('does not pin the action when Tab cannot reach it', async ({ page }) => {
            await page.getByTestId('node-1').click();
            await page.mouse.move(0, 0);

            // Before the fix `hasFocus` was set even though the hidden action never took focus,
            // latching `kbq-action-button-focused` on the option permanently.
            await page.keyboard.press('Tab');

            await expect(getOptionAction(page, 'node-1')).toBeHidden();
            await expect(page.getByTestId('node-1')).not.toHaveClass(/kbq-action-button-focused/);
        });

        test('opens the action dropdown with the keyboard alone', async ({ page }) => {
            await page.keyboard.press('Tab');
            // The action shows once the option is rendered as keyboard-focused, a frame after the focus moves.
            await expect(page.getByTestId('node-1')).toHaveClass(/kbq-focused/);
            // Second Tab moves focus from the option onto its now-visible action.
            await page.keyboard.press('Tab');

            await expect(page.getByTestId('node-1').locator('kbq-option-action')).toBeFocused();

            await page.keyboard.press('Enter');

            await expect(page.getByTestId('dropdownItem')).toBeVisible();
        });

        test('keeps the action visible while its dropdown is open and after it closes', async ({ page }) => {
            await page.getByTestId('node-1').hover();
            await page.getByTestId('node-1').locator('kbq-option-action').click();
            await expect(page.getByTestId('dropdownItem')).toBeVisible();

            // The pointer is off the option, so only the `kbq-action-button-focused` latch keeps it up.
            await page.mouse.move(0, 0);
            await expect(getOptionAction(page, 'node-1')).toBeVisible();

            // On close the action is re-focused, so it must stay visible — otherwise focus would
            // land on an invisible control (WCAG 2.4.7).
            await page.getByTestId('dropdownItem').click();
            await expect(page.getByTestId('dropdownItem')).toBeHidden();
            await expect(page.getByTestId('node-1')).toHaveClass(/kbq-action-button-focused/);
            await expect(getOptionAction(page, 'node-1')).toBeVisible();
        });
    });
});

const expectCodeCollapseToRestoreFocus = async (page: Page) => {
    await page.goto('/E2eTreeCodeCollapse');

    const keycodes = page.getByTestId('keycodes');

    await keycodes.focus();
    await expect(keycodes).toBeFocused();

    await page.getByTestId('collapseCdk').click();

    await expect(page.getByTestId('e2eTreeCodeCollapseTree')).toBeFocused();

    await page.keyboard.press('ArrowLeft');
};

test.describe('E2eTreeCodeCollapse', () => {
    test('restores keyboard focus in Chromium', async ({ page }) => {
        await expectCodeCollapseToRestoreFocus(page);

        await expect(page.getByTestId('cdk')).toBeFocused();
    });

    for (const browserName of ['firefox', 'webkit'] as const) {
        test(`restores keyboard focus in ${browserName}`, async ({ baseURL, playwright }) => {
            // Clear the Chrome project's font-rendering switch: Linux WebKit rejects it while starting.
            const browser = await playwright[browserName].launch({ args: [] });

            try {
                const page = await browser.newPage({ baseURL });

                await expectCodeCollapseToRestoreFocus(page);

                await expect(page.getByTestId('cdk')).toBeFocused();
            } finally {
                await browser.close();
            }
        });
    }
});

test.describe('E2eTreeVirtualScroll', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/E2eTreeVirtualScroll');
        await expect(page.getByTestId('node-0')).toBeVisible();
    });

    test('clears previous selection after scrolling away, scrolling back, and selecting another item (DS-5144)', async ({
        page
    }) => {
        const viewport = page.getByTestId('e2eSingleViewport');

        await page.getByTestId('node-0').click();
        await expect(page.getByTestId('node-0')).toHaveClass(/kbq-selected/);

        await viewport.evaluate((el) => {
            el.scrollTop = 32 * 100;
            el.dispatchEvent(new Event('scroll'));
        });
        await expect(page.getByTestId('node-100')).toBeVisible();

        await viewport.evaluate((el) => {
            el.scrollTop = 0;
            el.dispatchEvent(new Event('scroll'));
        });
        await expect(page.getByTestId('node-1')).toBeVisible();

        await page.getByTestId('node-1').click();
        await expect(page.getByTestId('node-0')).not.toHaveClass(/kbq-selected/);
        await expect(page.getByTestId('node-1')).toHaveClass(/kbq-selected/);
    });

    test('navigates End, Home, and PageDown across virtualized rows with keyboard', async ({ page }) => {
        const tree = page.getByTestId('e2eSingleTree');

        await expect(tree).toHaveAttribute('tabindex', '0');
        await page.getByTestId('e2eToggleContainer').focus();
        await page.keyboard.press('Tab');
        await expect(page.getByTestId('node-0')).toHaveClass(/kbq-focused/);

        await page.keyboard.press('End');
        await expect(page.getByTestId('node-499')).toBeVisible();
        await expect(page.getByTestId('node-499')).toHaveClass(/kbq-focused/);

        await page.keyboard.press('Home');
        await expect(page.getByTestId('node-0')).toBeVisible();
        await expect(page.getByTestId('node-0')).toHaveClass(/kbq-focused/);

        await page.keyboard.press('PageDown');
        await expect(page.getByTestId('node-7')).toHaveClass(/kbq-focused/);
    });

    test('selects full range with Shift+Click across virtual scroll window', async ({ page }) => {
        const multiViewport = page.getByTestId('e2eMultiViewport');

        await page.getByTestId('multi-node-2').click();
        await expect(page.getByTestId('e2eSelectedCount')).toHaveText('1');

        await multiViewport.evaluate((el) => {
            el.scrollTop = 32 * 80;
            el.dispatchEvent(new Event('scroll'));
        });
        await expect(page.getByTestId('multi-node-80')).toBeVisible();

        await page.getByTestId('multi-node-80').click({ modifiers: ['Shift'] });
        await expect(page.getByTestId('e2eSelectedCount')).toHaveText('79');
    });

    test('recovers rendered rows when hidden container becomes visible again (DS-5144)', async ({ page }) => {
        const viewport = page.getByTestId('e2eSingleViewport');

        await viewport.evaluate((el) => {
            el.scrollTop = 32 * 50;
            el.dispatchEvent(new Event('scroll'));
        });
        await expect(page.getByTestId('node-50')).toBeVisible();

        await page.getByTestId('e2eToggleContainer').click();
        await expect(viewport).toBeHidden();

        await page.getByTestId('e2eToggleContainer').click();
        await expect(viewport).toBeVisible();
        await expect(page.getByTestId('e2eSingleTree').locator('kbq-tree-option').first()).toBeVisible();
    });
});
