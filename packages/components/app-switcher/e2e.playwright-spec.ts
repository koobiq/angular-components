import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme, e2eExpectPanelSearchSurface } from '../../e2e/utils';

test.describe('KbqAppSwitcherModule', () => {
    // The e2e host always renders one <kbq-app-switcher> inline (used by the screenshot tests);
    // clicking the trigger opens a second instance in the CDK overlay. Scope every locator to the
    // overlay panel so it never ambiguously matches the always-present inline instance.
    const overlay = (page: Page) => page.locator('.kbq-app-switcher__panel');
    const listItem = (page: Page) => overlay(page).locator('.kbq-app-switcher-list-item');
    // The selected site of E2eAppSwitcherWithSitesStates: two groups of four aliases under their headers, and one app.
    const WITH_SITES_FULL_LIST = 11;

    const openStates = async (page: Page) => {
        await page.goto('/E2eAppSwitcherStates');
        await page.getByTestId('e2eAppSwitcherStates').getByRole('button').click();
        await expect(overlay(page)).toBeVisible();
    };

    const openWithSites = async (page: Page) => {
        await page.goto('/E2eAppSwitcherWithSitesStates');
        await page.getByTestId('e2eAppSwitcherWithSitesStates').getByRole('button').click();
        await expect(overlay(page)).toBeVisible();
    };

    test.describe('E2eAppSwitcherStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eAppSwitcherStates');
        const getScreenshotTarget = (locator: Locator) => locator.getByTestId('e2eScreenshotTarget');

        test('states', async ({ page }) => {
            await page.goto('/E2eAppSwitcherStates');
            const locator = getComponent(page);

            await expect(getScreenshotTarget(locator)).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getScreenshotTarget(locator)).toHaveScreenshot('01-dark.png');
        });

        test('pressed', async ({ page }) => {
            await page.goto('/E2eAppSwitcherStates');
            const locator = getComponent(page);
            const items = page.locator('.kbq-app-switcher-list-item');

            await items.first().waitFor();
            // App rows are generated from data, so the pressed class is applied from the spec rather than the
            // fixture template (select/dropdown/tree fake `.kbq-active`/`.kbq-pressed` inline instead).
            // `.kbq-app-switcher-list-item` has no `.kbq-active` host binding, so the injected class survives.
            await items.nth(0).evaluate((el) => el.classList.add('kbq-active')); // selected + pressed
            await items.nth(1).evaluate((el) => el.classList.add('kbq-active')); // pressed

            await expect(getScreenshotTarget(locator)).toHaveScreenshot('01-pressed-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getScreenshotTarget(locator)).toHaveScreenshot('01-pressed-dark.png');
        });
    });

    test.describe('E2eAppSwitcherWithSitesStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eAppSwitcherWithSitesStates');
        const getScreenshotTarget = (locator: Locator) => locator.getByTestId('e2eScreenshotTarget');

        test('states', async ({ page }) => {
            await page.goto('/E2eAppSwitcherWithSitesStates');
            const locator = getComponent(page);

            await expect(getScreenshotTarget(locator)).toHaveScreenshot('02-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getScreenshotTarget(locator)).toHaveScreenshot('02-dark.png');
        });
    });

    test.describe('keyboard navigation', () => {
        const focusedItem = (page: Page) =>
            overlay(page).locator('.kbq-app-switcher-list-item.cdk-keyboard-focused').first();

        test('ArrowDown then ArrowUp returns focus to the same item', async ({ page }) => {
            await openStates(page);

            await page.keyboard.press('ArrowDown');
            const afterDown = (await focusedItem(page).textContent())!;

            await page.keyboard.press('ArrowDown');
            await page.keyboard.press('ArrowUp');

            await expect(focusedItem(page)).toHaveText(afterDown);
        });

        test('the keyboard-focused item looks like hover with no ring', async ({ page }) => {
            await openStates(page);

            await page.keyboard.press('ArrowDown');
            const focused = focusedItem(page);

            // Focus is a background fill only — no ring/border/box-shadow, like the dropdown.
            await expect(focused).toHaveCSS('box-shadow', 'none');

            // The focus background matches a hovered sibling's background.
            const focusBackground = await focused.evaluate((el) => getComputedStyle(el).backgroundColor);
            const sibling = listItem(page).nth(2);

            await sibling.hover();
            // Gated on `:hover` so that the comparison cannot pass on the sibling's background from before the hover.
            await expect.poll(() => sibling.evaluate((el) => el.matches(':hover'))).toBe(true);

            await expect(sibling).toHaveCSS('background-color', focusBackground);
        });

        test('End and Home move to the last and first item', async ({ page }) => {
            await openStates(page);

            await page.keyboard.press('End');
            const lastText = (await listItem(page).last().textContent())!;

            await expect(focusedItem(page)).toHaveText(lastText);

            await page.keyboard.press('Home');
            const firstText = (await listItem(page).first().textContent())!;

            await expect(focusedItem(page)).toHaveText(firstText);
        });

        test('Escape closes the switcher', async ({ page }) => {
            await openStates(page);

            await page.keyboard.press('Escape');

            await expect(overlay(page)).toBeHidden();
        });

        test('closes and returns focus to the trigger when focus leaves the menu', async ({ page }) => {
            await openStates(page);
            await page.keyboard.press('End'); // focus the last item
            await page.keyboard.press('Tab'); // Tab out of the menu

            await expect(overlay(page)).toBeHidden();
            await expect(page.getByTestId('e2eAppSwitcherStates').getByRole('button')).toBeFocused();
        });

        test('opening a site flyout keeps the menu open', async ({ page }) => {
            await openWithSites(page);

            await page.keyboard.press('ArrowDown'); // from the search field into the list
            await page.keyboard.press('End'); // the last menu item is an other-site row
            await page.keyboard.press('ArrowRight'); // open that site's flyout

            // The flyout opened and the main popup stayed open — focus into a flyout must not close it.
            await expect(page.locator('.kbq-app-switcher-dropdown-app').first()).toBeVisible();
            await expect(overlay(page)).toBeVisible();
        });

        test('ArrowLeft collapses an app group', async ({ page }) => {
            await openWithSites(page);

            // The search field is focused first; ArrowDown moves onto the first group header.
            await page.keyboard.press('ArrowDown');
            const header = overlay(page).locator('.kbq-app-switcher-list-item[aria-expanded]').first();

            await expect(header).toHaveAttribute('aria-expanded', 'true');

            await page.keyboard.press('ArrowLeft');
            await expect(header).toHaveAttribute('aria-expanded', 'false');
        });
    });

    test.describe('search and pointer interaction', () => {
        test('typing a query narrows the list to the matching apps', async ({ page }) => {
            await openWithSites(page);

            await page.keyboard.type('phantom');
            // Each keystroke renders its own results, and those of the first letters match more than the query.
            await expect(listItem(page).filter({ hasNotText: 'phantom' })).toHaveCount(0);
            await expect(listItem(page)).not.toHaveCount(0);
        });

        test('a query with no match shows an announced empty state', async ({ page }) => {
            await openWithSites(page);
            const empty = overlay(page).locator('.kbq-app-switcher__empty-search-result');

            // The live region is mounted for the whole search, but stays collapsed while there are results.
            await page.keyboard.type('phantom');
            await expect(listItem(page).first()).toBeVisible();
            await expect(empty).toBeHidden();

            await page.keyboard.type('-no-such-application');

            await expect(empty).toBeVisible();
            await expect(empty).toHaveAttribute('role', 'status');
            await expect(listItem(page)).toHaveCount(0);
        });

        test('the clear button restores the full list and is named for assistive technology', async ({ page }) => {
            await openWithSites(page);
            await expect(listItem(page)).toHaveCount(WITH_SITES_FULL_LIST);

            await page.keyboard.type('phantom');
            await expect(listItem(page).filter({ hasNotText: 'phantom' })).toHaveCount(0);
            await expect(listItem(page)).not.toHaveCount(0);

            const cleaner = overlay(page).locator('kbq-cleaner');

            await expect(cleaner).toHaveAttribute('aria-label', /.+/);
            await cleaner.click();

            await expect(listItem(page)).toHaveCount(WITH_SITES_FULL_LIST);
        });

        test('clicking a group header collapses and expands its aliases', async ({ page }) => {
            await openWithSites(page);
            const header = overlay(page).locator('.kbq-app-switcher-list-item[aria-expanded]').first();

            await expect(listItem(page)).toHaveCount(WITH_SITES_FULL_LIST);

            await header.click();
            await expect(header).toHaveAttribute('aria-expanded', 'false');
            await expect.poll(() => listItem(page).count()).toBeLessThan(WITH_SITES_FULL_LIST);

            await header.click();
            await expect(header).toHaveAttribute('aria-expanded', 'true');
            await expect(listItem(page)).toHaveCount(WITH_SITES_FULL_LIST);
        });

        test('the search field is named even though it only shows a placeholder', async ({ page }) => {
            await openWithSites(page);

            await expect(overlay(page).locator('input[kbqinput]')).toHaveAttribute('aria-label', /.+/);
        });

        test('panel search click area covers top inset and divider gap without corner artifacts', async ({ page }) => {
            await openWithSites(page);

            const searchContainer = overlay(page).locator('.kbq-app-switcher__search-container');
            const formField = searchContainer.locator('.kbq-form-field');
            const container = formField.locator('.kbq-form-field__container');
            const input = formField.locator('input.kbq-input');

            await expect(searchContainer).toHaveCSS('padding-top', '0px');
            await expect(searchContainer).toHaveCSS('margin-bottom', '-4px');
            await e2eExpectPanelSearchSurface(formField);
            await expect(container).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
            await expect(container).toHaveCSS('padding-top', '4px');
            await expect(container).toHaveCSS('padding-bottom', '4px');

            // Move focus into the menu list (blurring to body closes the switcher), then click the top edge.
            await page.keyboard.press('ArrowDown');
            await expect(input).not.toBeFocused();
            await container.click({ position: { x: 2, y: 1 } });

            await expect(overlay(page)).toBeVisible();
            await expect(input).toBeFocused();
        });
    });

    test.describe('reduced motion', () => {
        test('the switcher opens and stays usable with reduced motion requested', async ({ page }) => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await openStates(page);

            await expect(listItem(page).first()).toBeVisible();
        });
    });

    test.describe('E2eAppSwitcherIconlessGroup', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eAppSwitcherIconlessGroup');
        const getScreenshotTarget = (locator: Locator) => locator.getByTestId('e2eScreenshotTarget');

        test('states', async ({ page }) => {
            await page.goto('/E2eAppSwitcherIconlessGroup');
            const locator = getComponent(page);
            const target = getScreenshotTarget(locator);
            const groupHeader = target.locator('.kbq-app-switcher-list-item[aria-expanded]').first();

            await expect(groupHeader).toBeVisible();
            await groupHeader.evaluate((el) => el.classList.add('kbq-hover'));

            const viewport = page.viewportSize()!;

            await page.mouse.move(viewport.width - 1, viewport.height - 1);

            await expect(target).toHaveScreenshot('03-iconless-group-light.png');
            await e2eEnableDarkTheme(page);
            await expect(target).toHaveScreenshot('03-iconless-group-dark.png');
        });
    });
});
