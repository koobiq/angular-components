import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme, e2eHasOverflowShadow, e2eWaitForSettledScrollbars } from '../../e2e/utils';

const getPanelContentWidth = (component: Locator): Promise<number> =>
    component.locator('.kbq-content-panel-container__panel').evaluate((element) => {
        const { paddingLeft, paddingRight } = getComputedStyle(element);

        return element.getBoundingClientRect().width - parseFloat(paddingLeft) - parseFloat(paddingRight);
    });

const expectDockedLayout = async (page: Page, width: number) => {
    const container = page.getByTestId('e2eScreenshotTarget');
    const panel = container.locator('.kbq-content-panel');

    await expect(panel).toHaveCSS('width', `${width}px`);
    const bounds = (await container.boundingBox())!;
    const card = (await panel.boundingBox())!;

    expect(card.x + card.width).toBe(bounds.x + bounds.width);
    expect(card.y).toBe(bounds.y);
    expect(card.height).toBe(bounds.height);
    await expect
        .poll(async () => {
            const main = (await page.getByTestId('e2eMainContent').boundingBox())!;

            return card.x - (main.x + main.width);
        })
        .toBe(16);
};

test.describe('KbqContentPanelModule', () => {
    test.describe('E2eContentPanelState', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eContentPanelState');

        test('states', async ({ page }) => {
            await page.goto('/E2eContentPanelState');

            // The fixture scrolls the body on init, which reveals the track for `hideDelay`.
            await e2eWaitForSettledScrollbars(page, 2);

            await expect(getComponent(page)).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('01-dark.png');
        });
    });

    test('docked panel fills the container up to the right and bottom edges', async ({ page }) => {
        await page.goto('/E2eContentPanelDocked');

        const container = page.getByTestId('e2eScreenshotTarget');
        const panel = container.locator('.kbq-content-panel');

        await expectDockedLayout(page, 350);
        await expect(panel.locator('.kbq-content-panel-body__content')).toHaveCSS('padding-right', '24px');
        await expect(panel.locator('.kbq-content-panel-footer')).toHaveCSS('padding-right', '24px');

        await expect(panel).toHaveCSS('border-radius', '0px');
        await expect(container).toHaveScreenshot('02-docked-light.png');
        await e2eEnableDarkTheme(page);
        await expect(panel).toHaveCSS('border-radius', '0px');
        await expect(container).toHaveScreenshot('02-docked-dark.png');
    });

    test('resizes a docked panel from the left edge and restores its width on double-click', async ({ page }) => {
        await page.goto('/E2eContentPanelDocked');

        const panel = page.locator('.kbq-content-panel');
        const resizer = page.locator('.kbq-content-panel-container__panel-resizer');

        await expect(panel).toHaveCSS('width', '350px');
        const { x, y, height } = (await panel.boundingBox())!;

        await page.mouse.move(x, y + height / 2);
        await page.mouse.down();
        await page.mouse.move(x - 40, y + height / 2, { steps: 5 });
        await page.mouse.up();
        await expectDockedLayout(page, 390);

        await resizer.dblclick();
        await expectDockedLayout(page, 350);
    });

    test.describe('E2eContentPanelMinimalContent', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eContentPanelMinimalContent');

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eContentPanelMinimalContent');
            await expect(getComponent(page).locator('.kbq-content-panel-header__close-button')).toBeVisible();
        });

        test('keeps the close button at the end of the header', async ({ page }) => {
            const component = getComponent(page);
            const headerRow = (await component.locator('.kbq-content-panel-header__wrapper').boundingBox())!;
            const closeButton = (await component.locator('.kbq-content-panel-header__close-button').boundingBox())!;

            expect(closeButton.x + closeButton.width).toBeCloseTo(headerRow.x + headerRow.width, 1);
        });

        test('fills the width of the panel with a short body', async ({ page }) => {
            const component = getComponent(page);
            const panelContentWidth = await getPanelContentWidth(component);
            const card = (await component.locator('.kbq-content-panel').boundingBox())!;

            expect(card.width).toBeCloseTo(panelContentWidth, 1);
        });
    });

    test.describe('E2eContentPanelBodyPadding', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eContentPanelBodyPadding');

        const getRoomAfterScrollingToEnd = (page: Page): Promise<number> =>
            getComponent(page)
                .getByTestId('e2eContentPanelBody')
                .locator('.kbq-scrollbar-viewport')
                .evaluate((viewport) => {
                    viewport.scrollTop = viewport.scrollHeight;

                    const lastItem = viewport.querySelector('.kbq-content-panel-body__content > :last-child')!;

                    return viewport.getBoundingClientRect().bottom - lastItem.getBoundingClientRect().bottom;
                });

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eContentPanelBodyPadding');
            await expect(getComponent(page)).toBeVisible();
        });

        test('leaves room under the content when there is no footer', async ({ page }) => {
            const room = await getRoomAfterScrollingToEnd(page);

            expect(room).toBeCloseTo(80, 0);
        });

        test('ends the content at the footer once it is shown', async ({ page }) => {
            await getComponent(page).getByTestId('e2eContentPanelToggleFooter').click();
            await expect(getComponent(page).getByTestId('e2eContentPanelFooter')).toBeVisible();

            const room = await getRoomAfterScrollingToEnd(page);

            expect(room).toBeCloseTo(0, 0);
        });
    });

    test.describe('E2eContentPanelWideContent', () => {
        test('stays inside the panel with a wide body', async ({ page }) => {
            await page.goto('/E2eContentPanelWideContent');

            const component = page.getByTestId('e2eContentPanelWideContent');
            const closeButton = component.locator('.kbq-content-panel-header__close-button');

            await expect(closeButton).toBeVisible();

            const panelContentWidth = await getPanelContentWidth(component);
            const card = (await component.locator('.kbq-content-panel').boundingBox())!;
            const closeButtonBox = (await closeButton.boundingBox())!;

            expect(card.width).toBeCloseTo(panelContentWidth, 1);
            expect(closeButtonBox.x + closeButtonBox.width).toBeLessThan(card.x + card.width);
        });
    });

    test.describe('overflow shadow', () => {
        test('should show footer shadow on init when body content overflows', async ({ page }) => {
            await page.goto('/E2eContentPanelScrollOverflow');

            await expect.poll(() => e2eHasOverflowShadow(page.locator('.kbq-content-panel-footer'))).toBeTruthy();
        });

        test('should show header shadow after scrolling down', async ({ page }) => {
            await page.goto('/E2eContentPanelScrollOverflow');

            await page.locator('.kbq-content-panel-body .kbq-scrollbar-viewport').evaluate((el) => {
                el.scrollTop = 50;
            });

            await expect.poll(() => e2eHasOverflowShadow(page.locator('.kbq-content-panel-header'))).toBeTruthy();
        });

        test('should show both shadows when scrolled to the middle', async ({ page }) => {
            await page.goto('/E2eContentPanelScrollOverflow');

            await page.locator('.kbq-content-panel-body .kbq-scrollbar-viewport').evaluate((el) => {
                el.scrollTop = Math.floor((el.scrollHeight - el.clientHeight) / 2);
            });

            await expect.poll(() => e2eHasOverflowShadow(page.locator('.kbq-content-panel-header'))).toBeTruthy();
            await expect.poll(() => e2eHasOverflowShadow(page.locator('.kbq-content-panel-footer'))).toBeTruthy();
        });

        test('should stack header and footer above the isolated scrolling body', async ({ page }) => {
            await page.goto('/E2eContentPanelScrollOverflow');

            await expect(page.locator('.kbq-content-panel-header')).toHaveCSS('position', 'relative');
            await expect(page.locator('.kbq-content-panel-header')).toHaveCSS('z-index', '1');
            await expect(page.locator('.kbq-content-panel-footer')).toHaveCSS('position', 'relative');
            await expect(page.locator('.kbq-content-panel-footer')).toHaveCSS('z-index', '1');
            await expect(page.locator('.kbq-content-panel-body .kbq-scrollbar-viewport')).toHaveCSS(
                'isolation',
                'isolate'
            );
            await expect(page.locator('.kbq-content-panel-body .kbq-scrollbar-viewport')).toHaveCSS('z-index', 'auto');
        });
    });
});
