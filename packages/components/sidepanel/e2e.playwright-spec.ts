import { expect, type Locator, type Page, test } from '@playwright/test';
import {
    e2eDisableResizeObserver,
    e2eEnableDarkTheme,
    e2eExpectNoScrollbarAfterFlash,
    e2eHasOverflowShadow,
    e2eWaitForSettledScrollbars
} from '../../e2e/utils';

// The committed baselines are WebKit renderings: WebKit is the browser whose compositing of the panel's
// `transform` slide over the dim backdrop this suite was pinned to, and `scrollbar/deprecated` does the
// same. Regenerate them with `yarn run e2e:docker:update-snapshots`. `launchOptions` drops the project's
// Chromium switches, which WebKit refuses (see `e2eChromiumArgs`).
test.use({ browserName: 'webkit', launchOptions: {} });

test.describe('KbqSidepanel', () => {
    test.describe('E2eSidepanelStateAndStyle', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eSidepanelStateAndStyle');
        const getTestTable = (locator: Locator) => locator.getByTestId('e2eSidepanelTable');
        const getSidepanelContainer = (page: Page) => page.locator('.kbq-sidepanel-container').first();
        const clickButton = (locator: Locator, id: string) => locator.getByTestId(id).click();
        const expectSidepanelType = async (page: Page, type: string, screenshotName: string, tracks: number) => {
            await clickButton(getTestTable(getComponent(page)), type);
            await expect(getSidepanelContainer(page)).toBeVisible();
            // The body flashes its track on open, and `toBeVisible` resolves while that is still running.
            await e2eWaitForSettledScrollbars(page, tracks);

            return expect(page).toHaveScreenshot(screenshotName);
        };

        test.describe('sizes', () => {
            test('medium', async ({ page }) => {
                await page.setViewportSize({ width: 640, height: 300 });
                await page.goto('/E2eSidepanelStateAndStyle');
                await expectSidepanelType(page, 'e2eSidepanelMedium', '01-light.png', 1);
            });

            test('large', async ({ page }) => {
                await page.setViewportSize({ width: 960, height: 300 });
                await page.goto('/E2eSidepanelStateAndStyle');
                await expectSidepanelType(page, 'e2eSidepanelLarge', '02-light.png', 1);
            });
        });

        test.describe('positions', () => {
            test('right-left', async ({ page }) => {
                await page.setViewportSize({ width: 805, height: 400 });
                await page.goto('/E2eSidepanelStateAndStyle');
                await expectSidepanelType(page, 'e2eSidepanelRightLeft', '03-light.png', 2);
            });

            test('top-bottom', async ({ page }) => {
                await page.setViewportSize({ width: 805, height: 900 });
                await page.goto('/E2eSidepanelStateAndStyle');
                await expectSidepanelType(page, 'e2eSidepanelTopBottom', '06-light.png', 2);
            });
        });

        test('nested', async ({ page }) => {
            await page.setViewportSize({ width: 800, height: 300 });
            await page.goto('/E2eSidepanelStateAndStyle');
            const locator = getComponent(page);
            const screenshotTarget = getTestTable(locator);

            await clickButton(screenshotTarget, 'e2eSidepanelNested');

            const sidepanelContainer = page.locator('.kbq-sidepanel_nested');

            await expect(sidepanelContainer).toBeVisible();
            await e2eWaitForSettledScrollbars(page, 2);
            await expect(sidepanelContainer).toHaveScreenshot('04-light.png');
            await e2eEnableDarkTheme(page);
            await expect(sidepanelContainer).toHaveScreenshot('04-dark.png');
        });
    });

    test.describe('overflow shadow', () => {
        test('should show footer shadow on init when body content overflows', async ({ page }) => {
            await page.setViewportSize({ width: 640, height: 300 });
            await page.goto('/E2eSidepanelStateAndStyle');
            await page.getByTestId('e2eSidepanelMedium').click();
            await expect(page.locator('.kbq-sidepanel-container')).toBeVisible();

            await expect.poll(() => e2eHasOverflowShadow(page.locator('.kbq-sidepanel-footer'))).toBeTruthy();
        });

        test('should show header shadow after scrolling to bottom', async ({ page }) => {
            await page.setViewportSize({ width: 640, height: 300 });
            await page.goto('/E2eSidepanelStateAndStyle');
            await page.getByTestId('e2eSidepanelMedium').click();
            await expect(page.locator('.kbq-sidepanel-container')).toBeVisible();

            await page.locator('.kbq-sidepanel-body').evaluate((el) => {
                el.scrollTop = el.scrollHeight;
            });

            await expect.poll(() => e2eHasOverflowShadow(page.locator('.kbq-sidepanel-header'))).toBeTruthy();
        });

        test('should show both shadows when scrolled to the middle', async ({ page }) => {
            await page.setViewportSize({ width: 640, height: 300 });
            await page.goto('/E2eSidepanelStateAndStyle');
            await page.getByTestId('e2eSidepanelMedium').click();
            await expect(page.locator('.kbq-sidepanel-container')).toBeVisible();

            await page.locator('.kbq-sidepanel-body').evaluate((el) => {
                el.scrollTop = Math.floor((el.scrollHeight - el.clientHeight) / 2);
            });

            await expect.poll(() => e2eHasOverflowShadow(page.locator('.kbq-sidepanel-header'))).toBeTruthy();
            await expect.poll(() => e2eHasOverflowShadow(page.locator('.kbq-sidepanel-footer'))).toBeTruthy();
        });

        test('should stack header and footer above the isolated scrolling body', async ({ page }) => {
            await page.setViewportSize({ width: 640, height: 300 });
            await page.goto('/E2eSidepanelStateAndStyle');
            await page.getByTestId('e2eSidepanelMedium').click();
            await expect(page.locator('.kbq-sidepanel-container')).toBeVisible();

            await expect(page.locator('.kbq-sidepanel-header')).toHaveCSS('position', 'relative');
            await expect(page.locator('.kbq-sidepanel-header')).toHaveCSS('z-index', '1');
            await expect(page.locator('.kbq-sidepanel-footer')).toHaveCSS('position', 'relative');
            await expect(page.locator('.kbq-sidepanel-footer')).toHaveCSS('z-index', '1');
            await expect(page.locator('.kbq-sidepanel-body')).toHaveCSS('isolation', 'isolate');
            await expect(page.locator('.kbq-sidepanel-body')).toHaveCSS('z-index', 'auto');
        });
    });

    test.describe('E2eSidepanelComponentPortal', () => {
        test('lays out a component sidepanel so the body scrolls and the footer stays pinned', async ({ page }) => {
            await page.setViewportSize({ width: 640, height: 300 });
            await page.goto('/E2eSidepanelComponentPortal');
            await page.getByTestId('e2eOpenComponentSidepanel').click();
            await expect(page.locator('.kbq-sidepanel-container')).toBeVisible();

            const footer = page.locator('.kbq-sidepanel-footer');

            await expect.poll(() => e2eHasOverflowShadow(footer)).toBeTruthy();

            const [bodyBottom, footerTop] = await Promise.all([
                page.locator('.kbq-sidepanel-body').evaluate((el) => el.getBoundingClientRect().bottom),
                footer.evaluate((el) => el.getBoundingClientRect().top)
            ]);

            expect(Math.abs(bodyBottom - footerTop)).toBeLessThan(2);
        });
    });

    test.describe('focus', () => {
        test('keeps the tab order inside a modal sidepanel', async ({ page }) => {
            await page.setViewportSize({ width: 640, height: 300 });
            await page.goto('/E2eSidepanelStateAndStyle');
            await page.getByTestId('e2eSidepanelMedium').click();
            await expect(page.locator('.kbq-sidepanel-container')).toBeVisible();

            const focusIsInsidePanel = () =>
                page.evaluate(
                    () => !!document.querySelector('.kbq-sidepanel-content')?.contains(document.activeElement)
                );

            // The initial focus lands after the panel turns visible; start the loop from inside.
            await expect.poll(focusIsInsidePanel).toBe(true);

            for (let i = 0; i < 6; i++) {
                const focusedBefore = await page.evaluateHandle(() => document.activeElement);

                await page.keyboard.press('Tab');
                // Read once, after the focus has moved: it starts inside, so a retrying check would pass on
                // the element the Tab leaves.
                await expect
                    .poll(() => focusedBefore.evaluate((element) => element !== document.activeElement))
                    .toBe(true);
                await focusedBefore.dispose();
                const focusInside = await focusIsInsidePanel();

                expect(focusInside).toBe(true);
            }
        });
    });

    test.describe('E2eSidepanelScrollbar', () => {
        const getBody = (page: Page) => page.locator('.kbq-sidepanel-body');
        const getTrack = (page: Page) => getBody(page).locator('kbq-scrollbar-track');

        test.beforeEach(async ({ page }) => {
            await page.setViewportSize({ width: 640, height: 300 });
            await page.goto('/E2eSidepanelStateAndStyle');
            await page.getByTestId('e2eSidepanelMedium').click();
            await getBody(page).waitFor({ state: 'visible' });
        });

        test('flashes the track on open, then fades it', async ({ page }) => {
            const track = getTrack(page);

            await expect(track).toHaveCSS('opacity', '1');
            await expect(track).toHaveCSS('opacity', '0');
        });

        test('hides the native scrollbar and reveals the custom track on hover', async ({ page }) => {
            await expect(getBody(page)).toHaveClass(/kbq-scrollbar-viewport_native-scrollbar-hidden/);

            const track = getTrack(page);

            await expect(track).toBeAttached();
            await expect(track).toHaveCSS('opacity', '0');

            // eslint-disable-next-line playwright/no-force-option -- WebKit can report the continuously repainted track as unstable
            await getBody(page).hover({ force: true });
            await expect(track).toHaveCSS('opacity', '1');
        });

        test('renders the custom scrollbar', async ({ page }) => {
            const track = getTrack(page);

            // eslint-disable-next-line playwright/no-force-option -- WebKit can report the continuously repainted track as unstable
            await getBody(page).hover({ force: true });
            await expect(track).toHaveCSS('opacity', '1');
            await expect(getBody(page)).toHaveScreenshot('05-light.png');
        });
    });

    test.describe('E2eSidepanelScrollbarNoOverflow', () => {
        test('shows no scrollbar after the sidepanel opens', async ({ page }) => {
            await e2eDisableResizeObserver(page);
            await page.goto('/E2eSidepanelScrollbarNoOverflow');
            await page.getByTestId('e2eOpenSidepanel').click();

            await e2eExpectNoScrollbarAfterFlash(page.locator('.kbq-sidepanel-body'));
        });
    });
});
