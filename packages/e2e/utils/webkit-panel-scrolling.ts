import { expect, type Locator, type Page, test } from '@playwright/test';
import {
    e2eIsFullyInView,
    e2eReadOptionFocusOptions,
    e2eRecordOptionFocusOptions,
    e2eScrollTopOf,
    e2eSettleFrames,
    e2eWaitForScrollEnd
} from './focus-scroll';

/** What one pop-up panel has to name for the shared WebKit scrolling suite to drive it. */
export interface E2eWebkitPanelScrollingConfig {
    /** Component whose panel is under test, used in the suite title. */
    name: string;
    /** Route the panel lives on. */
    route: string;
    /** Opens the panel on that route. */
    open: (page: Page) => Promise<void>;
    /** The scrolling element inside the panel. */
    port: string;
    /** One row inside the scrollport. */
    item: string;
    /** The row the keyboard has moved to. */
    activeItem: string;
}

/**
 * WebKit-only guard for panel scrolling (DS-3299), shared by every component that opens one.
 *
 * Focus scrolls its target into view implicitly. Blink does that synchronously; WebKit defers it to a
 * later rendering update, where it lands after — and undoes — whatever the reader scrolled in between.
 * Components therefore focus with `preventScroll` and reveal the row themselves.
 *
 * These assert on scroll offsets rather than screenshots, so they need no baselines and no Docker.
 * Call it at the top level of a spec: it switches the whole file to WebKit.
 */
export function e2eDescribeWebkitPanelScrolling(config: E2eWebkitPanelScrollingConfig): void {
    const { name, route, open, port: portSelector, item, activeItem } = config;

    // `launchOptions` drops the project's Chromium switches, which WebKit refuses (see `e2eChromiumArgs`).
    test.use({ browserName: 'webkit', launchOptions: {} });

    test.describe(`${name} panel scrolling`, () => {
        const getPort = (page: Page): Locator => page.locator(portSelector);

        test.beforeEach(async ({ page }) => {
            // Installed before navigation so the focus calls the panel makes while opening are recorded too.
            await e2eRecordOptionFocusOptions(page, item);
            await page.goto(route);
            await open(page);
            // The routes fit the viewport, so without this the page-scroll assertion below could never fail.
            await page.addStyleTag({ content: 'body { min-height: 3000px; }' });
            await expect(getPort(page)).toBeVisible();
            await expect(getPort(page).locator(item).first()).toBeVisible();
        });

        test('has a panel that actually overflows', async ({ page }) => {
            // Guards the premise of the other tests: without overflow they would all pass vacuously.
            await expect.poll(() => getPort(page).evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
        });

        test('never asks the browser to scroll on focus, including while opening', async ({ page }) => {
            for (let i = 0; i < 5; i++) {
                await page.keyboard.press('ArrowDown');
            }

            const preventScrollFlags = await e2eReadOptionFocusOptions(page);

            // A non-empty recording proves focus was exercised, so the assertion cannot pass vacuously.
            expect(preventScrollFlags.length).toBeGreaterThan(0);
            expect(preventScrollFlags).not.toContain(false);
        });

        test('scrolls with the wheel and stays where the reader left it', async ({ page }) => {
            const port = getPort(page);

            const start = await e2eScrollTopOf(port);

            await port.hover();
            await page.mouse.wheel(0, 200);

            // The gesture is applied over several frames; wait for the offset to move and then settle.
            const scrolled = await e2eWaitForScrollEnd(port, start);

            expect(scrolled).toBeGreaterThan(0);

            // Nothing may move the panel afterwards — a deferred focus scroll used to land right here.
            await e2eSettleFrames(page);

            // Read once, past the frames a deferred scroll lands in: a poll for "unmoved" passes on its first sample.
            const settled = await e2eScrollTopOf(port);

            // A deferred focus scroll moves the panel by at least a row; a pixel of settling is not movement.
            expect(Math.abs(settled - scrolled)).toBeLessThanOrEqual(1);
        });

        test('keeps wheel scrolling inside the panel at its bottom boundary', async ({ page }) => {
            const port = getPort(page);

            await port.hover();
            const bottom = await port.evaluate((element) => {
                element.scrollTop = element.scrollHeight;

                return element.scrollTop;
            });

            expect(bottom).toBeGreaterThan(0);
            await e2eSettleFrames(page);

            const pageScrollY = await page.evaluate(() => window.scrollY);

            await page.mouse.wheel(0, 200);
            await e2eSettleFrames(page);

            const settledPageScrollY = await page.evaluate(() => window.scrollY);

            expect(settledPageScrollY).toBe(pageScrollY);
        });

        test('does not move the list when the pointer lands on a partially clipped row', async ({ page }) => {
            const port = getPort(page);

            const offsets = await port.evaluate(async (element, sel) => {
                // Land on a fractional offset so a row straddles the top edge of the scrollport.
                element.scrollTop = 50;
                await new Promise((resolve) => requestAnimationFrame(resolve));

                const before = element.scrollTop;
                const portBox = element.getBoundingClientRect();
                const clipped = [...element.querySelectorAll<HTMLElement>(sel)].find((row) => {
                    const box = row.getBoundingClientRect();

                    return box.top < portBox.top && box.bottom > portBox.top;
                });

                if (!clipped) return null;

                clipped.dispatchEvent(new MouseEvent('mouseenter'));
                await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

                return { before, after: element.scrollTop };
            }, item);

            expect(offsets).not.toBeNull();
            expect(offsets!.after).toBe(offsets!.before);
        });

        test('brings the active row into view on keyboard navigation without scrolling the page', async ({ page }) => {
            const port = getPort(page);
            const itemCount = await port.locator(item).count();

            for (let i = 0; i < itemCount; i++) {
                await page.keyboard.press('ArrowDown');
            }

            await e2eSettleFrames(page);

            await expect.poll(() => e2eScrollTopOf(port)).toBeGreaterThan(0);
            await expect.poll(() => e2eIsFullyInView(port, activeItem)).toBe(true);

            // Read once, past the reveal above: a poll for 0 would pass on a sample taken before a page scroll.
            const pageScrollY = await page.evaluate(() => window.scrollY);

            // The page is deliberately made scrollable in beforeEach, so this can actually fail.
            expect(pageScrollY).toBe(0);
        });
    });
}
