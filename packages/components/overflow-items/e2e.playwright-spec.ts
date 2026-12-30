import { expect, type Locator, type Page, test } from '@playwright/test';

const visibleItems = (block: Locator) => block.locator('.kbq-overflow-item:not(.kbq-overflow-item-hidden)');
const hiddenItems = (block: Locator) => block.locator('.kbq-overflow-item.kbq-overflow-item-hidden');
const result = (block: Locator) => block.locator('.kbq-overflow-items-result');

const blockOnPage = (page: Page, route: string, testid: string) => {
    return {
        navigate: () => page.goto(route),
        block: page.getByTestId(testid)
    };
};

const horizontal = (page: Page, testid: string) => blockOnPage(page, '/E2eOverflowItemsHorizontal', testid);
const vertical = (page: Page, testid: string) => blockOnPage(page, '/E2eOverflowItemsVertical', testid);
const ordered = (page: Page, testid: string) => blockOnPage(page, '/E2eOverflowItemsOrdered', testid);
const additionalTargets = (page: Page, testid: string) =>
    blockOnPage(page, '/E2eOverflowItemsAdditionalTargets', testid);
const dynamic = (page: Page, testid: string) => blockOnPage(page, '/E2eOverflowItemsDynamic', testid);
const collapsible = (page: Page, testid: string) => blockOnPage(page, '/E2eOverflowItemsCollapsible', testid);

test.describe('KbqOverflowItems', () => {
    test('should hide overflown items', async ({ page }) => {
        // hidden = 20 - floor((500 - 100) / 50) = 12
        const { navigate, block } = horizontal(page, 'overflowItems_default');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(12);
    });

    test('should hide overflown items with container padding', async ({ page }) => {
        // hidden = 20 - floor((500 - 50 - 100) / 50) = 13 (50px total horizontal padding)
        const { navigate, block } = horizontal(page, 'overflowItems_padding');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(13);
    });

    test('should hide overflown items with right margin', async ({ page }) => {
        // hidden = 20 - floor((500 - 100) / (50 + 10)) = 14
        const { navigate, block } = horizontal(page, 'overflowItems_marginRight');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(14);
    });

    test.describe('wrap', () => {
        test('should render all items if fit in cross axis', async ({ page }) => {
            const { navigate, block } = horizontal(page, 'overflowItems_wrapFit');

            await navigate();

            await expect(hiddenItems(block)).toHaveCount(0);
        });

        test('should hide items if not fit in cross axis', async ({ page }) => {
            // 2 rows of 30px fit in max-height=70; row 3 (items 14..19) overflows → 6 hidden
            const { navigate, block } = horizontal(page, 'overflowItems_wrapNotFit');

            await navigate();

            await expect(hiddenItems(block)).toHaveCount(6);
        });
    });

    test('should hide overflown items (vertical orientation)', async ({ page }) => {
        // hidden = 20 - floor((500 - 50) / 50) = 11
        const { navigate, block } = vertical(page, 'overflowItemsVertical_default');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(11);
    });

    test('should hide overflown items with container padding (vertical orientation)', async ({ page }) => {
        // hidden = 20 - floor((500 - 50 - 50) / 50) = 12 (50px total vertical padding)
        const { navigate, block } = vertical(page, 'overflowItemsVertical_padding');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(12);
    });

    test('should hide overflown items with bottom margin (vertical orientation)', async ({ page }) => {
        // hidden = 20 - floor((500 - 50) / (50 + 10)) = 13
        const { navigate, block } = vertical(page, 'overflowItemsVertical_marginBottom');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(13);
    });

    test.describe('wrap (vertical orientation)', () => {
        test('should render all items if fit in cross axis', async ({ page }) => {
            const { navigate, block } = vertical(page, 'overflowItemsVertical_wrapFit');

            await navigate();

            await expect(hiddenItems(block)).toHaveCount(0);
        });

        test('should hide items if not fit in cross axis', async ({ page }) => {
            // itemWidth(50) + resultWidth(50) = 100 fits in max-width=122; 2 columns of 8 slots
            // accommodate 15 items + result → 5 hidden
            const { navigate, block } = vertical(page, 'overflowItemsVertical_wrapNotFit');

            await navigate();

            await expect(hiddenItems(block)).toHaveCount(5);
        });
    });

    test('should hide overflown items with justify-content end', async ({ page }) => {
        // hidden = 20 - floor((500 - 100) / 50) = 12
        const { navigate, block } = horizontal(page, 'overflowItems_justifyEnd');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(12);
    });

    test('should hide overflown items at custom container width', async ({ page }) => {
        // hidden = 20 - floor((600 - 100) / 50) = 10
        const { navigate, block } = horizontal(page, 'overflowItems_widthChanged');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(10);
    });

    test('should hide overflown items at custom container height (vertical orientation)', async ({ page }) => {
        // hidden = 20 - floor((600 - 50) / 50) = 9
        const { navigate, block } = vertical(page, 'overflowItemsVertical_heightChanged');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(9);
    });

    test('should hide overflown items at custom container width with justify-content end', async ({ page }) => {
        // hidden = 20 - floor((600 - 100) / 50) = 10
        const { navigate, block } = horizontal(page, 'overflowItems_widthChangedJustifyEnd');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(10);
    });

    test('should keep last items visible when reverseOverflowOrder is enabled', async ({ page }) => {
        // reverseOverflowOrder hides items from the start, so Item19 stays as the last visible
        const { navigate, block } = horizontal(page, 'overflowItems_reverseOrder');

        await navigate();

        await expect(visibleItems(block).last()).toHaveText('Item19');
    });

    test('should keep last items visible when reverseOverflowOrder is enabled (vertical orientation)', async ({
        page
    }) => {
        // Karma version had a copy-paste bug — used the horizontal fixture. Fixed here to use the vertical one.
        const { navigate, block } = vertical(page, 'overflowItemsVertical_reverseOrder');

        await navigate();

        await expect(visibleItems(block).last()).toHaveText('Item19');
    });

    test('should keep last items visible when reverseOverflowOrder is enabled with justify-content end', async ({
        page
    }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_reverseOrderJustifyEnd');

        await navigate();

        await expect(visibleItems(block).last()).toHaveText('Item19');
    });

    test('should display result', async ({ page }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_default');

        await navigate();

        await expect(result(block)).not.toHaveClass(/(?:^|\s)kbq-overflow-item-hidden(?:\s|$)/);
    });

    test('should display result (vertical orientation)', async ({ page }) => {
        const { navigate, block } = vertical(page, 'overflowItemsVertical_default');

        await navigate();

        await expect(result(block)).not.toHaveClass(/(?:^|\s)kbq-overflow-item-hidden(?:\s|$)/);
    });

    test('should hide result', async ({ page }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_resultHidden');

        await navigate();

        await expect(result(block)).toHaveClass(/(?:^|\s)kbq-overflow-item-hidden(?:\s|$)/);
    });

    test('should hide result with justify-content end', async ({ page }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_resultHiddenJustifyEnd');

        await navigate();

        await expect(result(block)).toHaveClass(/(?:^|\s)kbq-overflow-item-hidden(?:\s|$)/);
    });

    test('should display result score', async ({ page }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_default');

        await navigate();

        await expect(result(block)).toHaveText('and 12 more');
    });

    test('should display result score with justify-content end', async ({ page }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_justifyEnd');

        await navigate();

        await expect(result(block)).toHaveText('and 12 more');
    });

    test('should hide items by order', async ({ page }) => {
        const { navigate, block } = ordered(page, 'overflowItemsOrdered_byOrder');

        await navigate();

        await expect(visibleItems(block)).toHaveCount(2);
        await expect(visibleItems(block).nth(1)).toHaveText('Item5');
    });

    test('should hide items by order when reverseOverflowOrder is enabled', async ({ page }) => {
        const { navigate, block } = ordered(page, 'overflowItemsOrdered_byOrderReverse');

        await navigate();

        await expect(visibleItems(block)).toHaveCount(2);
        await expect(visibleItems(block).first()).toHaveText('Item5');
    });

    test('should hide every item including the lowest-order one when no space is available', async ({ page }) => {
        // containerWidth=49 < itemWidth=50, so even Item5 (forced to lowest order) cannot fit
        const { navigate, block } = ordered(page, 'overflowItemsOrdered_noSpace');

        await navigate();

        await expect(visibleItems(block)).toHaveCount(0);
    });

    test('should prevent hiding item with alwaysVisible attribute', async ({ page }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_alwaysVisible');

        await navigate();

        await expect(visibleItems(block)).toHaveCount(3);
        await expect(visibleItems(block).last()).toHaveText('Item7');
    });

    test('should prevent hiding item with alwaysVisible attribute (vertical orientation)', async ({ page }) => {
        const { navigate, block } = vertical(page, 'overflowItemsVertical_alwaysVisible');

        await navigate();

        await expect(visibleItems(block)).toHaveCount(3);
        await expect(visibleItems(block).last()).toHaveText('Item7');
    });

    test('should prevent hiding item with alwaysVisible when no space is available', async ({ page }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_alwaysVisibleNoSpace');

        await navigate();

        await expect(visibleItems(block)).toHaveCount(1);
        await expect(visibleItems(block).first()).toHaveText('Item7');
    });

    test('should prevent hiding item with alwaysVisible attribute when reverseOverflowOrder is enabled', async ({
        page
    }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_alwaysVisibleReverse');

        await navigate();

        await expect(visibleItems(block)).toHaveCount(2);
        await expect(visibleItems(block).first()).toHaveText('Item7');
    });

    test('should recalculate hidden items on live container resize', async ({ page }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_default');
        const container = block.locator('.kbq-overflow-items');

        await navigate();
        await expect(hiddenItems(block)).toHaveCount(12);

        await container.evaluate((element) => {
            (element as HTMLElement).style.width = '600px';
        });
        await expect(hiddenItems(block)).toHaveCount(10);

        await container.evaluate((element) => {
            (element as HTMLElement).style.width = '400px';
        });
        await expect(hiddenItems(block)).toHaveCount(14);
    });

    test('should recalculate hidden items on resize when debounceTime is configured', async ({ page }) => {
        const { navigate, block } = horizontal(page, 'overflowItems_debounceResize');
        const container = block.locator('.kbq-overflow-items');

        await navigate();
        await expect(hiddenItems(block)).toHaveCount(12);

        await container.evaluate((element) => {
            (element as HTMLElement).style.width = '600px';
        });
        await expect(hiddenItems(block)).toHaveCount(10);
    });

    test('should recalculate on additionalResizeObserverTargets resize', async ({ page }) => {
        const { navigate, block } = additionalTargets(page, 'overflowItemsAdditionalTargets_block');
        const toggle = page.getByTestId('overflowItemsAdditionalTargets_toggle');

        await navigate();
        await expect(hiddenItems(block)).toHaveCount(11);

        await toggle.click();

        await expect(hiddenItems(block)).toHaveCount(14);
    });

    test('should hide overflown items with left margin', async ({ page }) => {
        // hidden = 20 - floor((500 - 100) / (50 + 10)) = 14
        const { navigate, block } = horizontal(page, 'overflowItems_marginLeft');

        await navigate();

        await expect(hiddenItems(block)).toHaveCount(14);
    });

    test('should display result score (vertical orientation)', async ({ page }) => {
        // hidden = 20 - floor((500 - 50) / 50) = 11
        const { navigate, block } = vertical(page, 'overflowItemsVertical_default');

        await navigate();

        await expect(result(block)).toHaveText('and 11 more');
    });

    test('should prevent hiding item with alwaysVisible when no space is available (vertical orientation)', async ({
        page
    }) => {
        // containerHeight=49 < itemHeight=50, so every item except Item7 (alwaysVisible) is hidden
        const { navigate, block } = vertical(page, 'overflowItemsVertical_alwaysVisibleNoSpace');

        await navigate();

        await expect(visibleItems(block)).toHaveCount(1);
        await expect(visibleItems(block).first()).toHaveText('Item7');
    });

    test('should prevent hiding item with alwaysVisible attribute when reverseOverflowOrder is enabled (vertical orientation)', async ({
        page
    }) => {
        const { navigate, block } = vertical(page, 'overflowItemsVertical_alwaysVisibleReverse');

        await navigate();

        await expect(visibleItems(block).first()).toHaveText('Item7');
    });

    test('should recalculate hidden items when items list changes dynamically', async ({ page }) => {
        // containerWidth=100, resultWidth=50, itemWidth=50
        // 4 items: 4*50=200 > 100 → 3 hidden (1 visible + result)
        // 3 items: 3*50=150 > 100 → 2 hidden
        // 1 item:  1*50=50 ≤ 100 → 0 hidden
        const { navigate, block } = dynamic(page, 'overflowItemsDynamic_block');
        const removeButton = page.getByTestId('overflowItemsDynamic_removeItem');

        await navigate();
        await expect(hiddenItems(block)).toHaveCount(3);

        await removeButton.click();
        await expect(hiddenItems(block)).toHaveCount(2);

        await removeButton.click();
        await removeButton.click();
        await expect(hiddenItems(block)).toHaveCount(0);
    });

    test('should collapse button labels to square icon buttons before hiding and re-expand on grow', async ({
        page
    }) => {
        const { navigate, block } = collapsible(page, 'overflowItemsCollapsible_block');
        const first = page.getByTestId('overflowItemsCollapsible_first');
        const second = page.getByTestId('overflowItemsCollapsible_second');
        const third = page.getByTestId('overflowItemsCollapsible_third');

        await navigate();

        // Full width (420px): every button stays expanded, result hidden.
        await expect(hiddenItems(block)).toHaveCount(0);
        await expect(first).toHaveClass(/(?:^|\s)kbq-button(?:\s|$)/);
        await expect(second).toHaveClass(/(?:^|\s)kbq-button(?:\s|$)/);
        await expect(third).toHaveClass(/(?:^|\s)kbq-button(?:\s|$)/);
        await expect(result(block)).toHaveClass(/(?:^|\s)kbq-overflow-item-hidden(?:\s|$)/);

        // Shrink so all 3 buttons fit only as 32x32 icon buttons (32 + 36 + 36 = 104 <= 112).
        await block.evaluate((element) => {
            (element as HTMLElement).style.width = '112px';
        });

        await expect(hiddenItems(block)).toHaveCount(0);
        await expect(first).toHaveClass(/(?:^|\s)kbq-button-icon(?:\s|$)/);
        await expect(second).toHaveClass(/(?:^|\s)kbq-button-icon(?:\s|$)/);
        await expect(third).toHaveClass(/(?:^|\s)kbq-button-icon(?:\s|$)/);
        await expect(result(block)).toHaveClass(/(?:^|\s)kbq-overflow-item-hidden(?:\s|$)/);

        await expect(first).toHaveAccessibleName('Responsible');
        await expect(second).toHaveAccessibleName('Protection');
        await expect(third).toHaveAccessibleName('Archive');

        // Every collapsed button (including the 2-icon button whose chevron is hidden) renders as a 32x32 square.
        for (const button of [first, second, third]) {
            await expect
                .poll(() =>
                    button.evaluate((el) => {
                        const box = el.getBoundingClientRect();

                        return { width: Math.round(box.width), height: Math.round(box.height) };
                    })
                )
                .toEqual({ width: 32, height: 32 });
        }

        // Shrink further so only one icon button + result fits (32 + 36 = 68 <= 80): two buttons hide behind result.
        await block.evaluate((element) => {
            (element as HTMLElement).style.width = '80px';
        });

        await expect(hiddenItems(block)).toHaveCount(2);
        await expect(first).toHaveClass(/(?:^|\s)kbq-overflow-item_collapsed(?:\s|$)/);
        await expect(second).not.toHaveClass(/(?:^|\s)kbq-overflow-item_collapsed(?:\s|$)/);
        await expect(third).not.toHaveClass(/(?:^|\s)kbq-overflow-item_collapsed(?:\s|$)/);
        await expect(result(block)).not.toHaveClass(/(?:^|\s)kbq-overflow-item-hidden(?:\s|$)/);

        // Grow back to 420px: all buttons expand and show again.
        await block.evaluate((element) => {
            (element as HTMLElement).style.width = '420px';
        });

        await expect(hiddenItems(block)).toHaveCount(0);
        await expect(first).toHaveClass(/(?:^|\s)kbq-button(?:\s|$)/);
        await expect(second).toHaveClass(/(?:^|\s)kbq-button(?:\s|$)/);
        await expect(third).toHaveClass(/(?:^|\s)kbq-button(?:\s|$)/);
    });
});
