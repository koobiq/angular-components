import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme } from '../../e2e/utils';

test.describe('KbqNavbarModule', () => {
    test.describe('E2eHorizontalNavbarStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eNavbarStates');
        const getScreenshotTarget = (locator: Locator) => locator.getByTestId('e2eScreenshotTarget');

        test('states', async ({ page }) => {
            await page.goto('/E2eHorizontalNavbarStates');
            const locator = getComponent(page);

            await expect(getScreenshotTarget(locator)).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getScreenshotTarget(locator)).toHaveScreenshot('01-dark.png');
        });
    });

    test.describe('E2eVerticalNavbarStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eVerticalNavbarStates');
        const getScreenshotTarget = (locator: Locator) => locator.getByTestId('e2eScreenshotTarget');

        test('states', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarStates');
            const locator = getComponent(page);

            await expect(getScreenshotTarget(locator)).toHaveScreenshot('02-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getScreenshotTarget(locator)).toHaveScreenshot('02-dark.png');
        });
    });

    test.describe('E2eVerticalNavbarBrandAutoLongTitle', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eVerticalNavbarBrandAutoLongTitle');
        const getScreenshotTarget = (locator: Locator) => locator.getByTestId('e2eScreenshotTarget');
        const getTitle = (page: Page, testId: string) => page.getByTestId(testId);

        test('states', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarBrandAutoLongTitle');
            const locator = getComponent(page);

            await expect(getScreenshotTarget(locator)).toHaveScreenshot('03-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getScreenshotTarget(locator)).toHaveScreenshot('03-dark.png');
        });

        test('should keep the default presentation for a title that fits', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarBrandAutoLongTitle');

            await expect(getTitle(page, 'short')).toHaveCSS('font-size', '18px');
        });

        test('should switch to the compact presentation for a title that does not fit', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarBrandAutoLongTitle');

            await expect(getTitle(page, 'wraps')).toHaveCSS('font-size', '14px');
        });

        /**
         * `-webkit-line-clamp` does nothing without `display: -webkit-box`, and the per-orientation rules set
         * `display` on the title at the same specificity. Asserting the type alone would not notice: the font
         * stays 14px while the title silently wraps to an unbounded number of lines with no ellipsis.
         */
        test('should clamp an over-long title to exactly two lines', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarBrandAutoLongTitle');

            for (const testId of ['clamped', 'horizontal-long']) {
                const title = getTitle(page, testId);

                await expect(title).toHaveCSS('-webkit-line-clamp', '2');

                const { lines, clipped } = await title.evaluate((el) => ({
                    lines: Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)),
                    clipped: el.scrollHeight > el.clientHeight
                }));

                expect(lines, `${testId} must render two lines`).toBe(2);
                expect(clipped, `${testId} must be clipped, which is what shows the tooltip`).toBe(true);
            }
        });

        test('should switch to the compact presentation in a horizontal navbar too', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarBrandAutoLongTitle');

            await expect(getTitle(page, 'horizontal-long')).toHaveCSS('font-size', '14px');
            await expect(getTitle(page, 'horizontal-short')).toHaveCSS('font-size', '18px');
        });

        /** Two lines of the 18px default would stretch the navbar; the compact type is what prevents that. */
        test('should not stretch the horizontal navbar when the title wraps', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarBrandAutoLongTitle');

            const navbarOf = (testId: string) => page.locator('.kbq-navbar').filter({ has: page.getByTestId(testId) });

            const long = await navbarOf('horizontal-long').boundingBox();
            const short = await navbarOf('horizontal-short').boundingBox();

            expect(long!.height).toBe(short!.height);
        });

        /**
         * The mode changes the font, so measuring in the applied state would flip the predicate back and the
         * title would toggle forever. This length sits exactly in that band.
         */
        test('should settle on a stable presentation for a title in the oscillation band', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarBrandAutoLongTitle');

            const title = getTitle(page, 'band');

            await expect(title).toHaveCSS('font-size', '14px');

            const sample = async () => {
                const sizes: string[] = [];

                for (let i = 0; i < 5; i++) {
                    sizes.push(await title.evaluate((el) => getComputedStyle(el).fontSize));
                    // eslint-disable-next-line playwright/no-wait-for-timeout -- samples the size on a fixed cadence across the debounce window
                    await page.waitForTimeout(120); // longer than the brand's 100ms debounce
                }

                return sizes;
            };

            // Read once: the samples already span the debounce window, and a retry would pass on any quiet stretch.
            const sizes = await sample();

            expect(new Set(sizes).size).toBe(1);
        });
    });

    /**
     * The states above are all static. Dropdowns, the toggle and roving keyboard navigation are wired into the
     * fixtures but were never opened or pressed, so nothing covered what the user actually sees while using
     * the navbar.
     */
    test.describe('E2eNavbarInteractions', () => {
        const getScreenshotTarget = (page: Page) =>
            page.getByTestId('e2eNavbarInteractions').getByTestId('e2eScreenshotTarget');

        test('should open a dropdown from a navbar item', async ({ page }) => {
            await page.goto('/E2eNavbarInteractions');

            const trigger = page.getByTestId('horizontal-dropdown-trigger');

            await expect(trigger).toHaveAttribute('aria-expanded', 'false');

            await trigger.click();

            await expect(page.locator('.kbq-dropdown__panel')).toBeVisible();
            await expect(trigger).toHaveAttribute('aria-expanded', 'true');

            await expect(page).toHaveScreenshot('04-dropdown-open-light.png');
            await e2eEnableDarkTheme(page);
            await expect(page).toHaveScreenshot('04-dropdown-open-dark.png');
        });

        test('the toggle should expand and collapse the vertical navbar', async ({ page }) => {
            await page.goto('/E2eNavbarInteractions');

            const navbar = page.getByTestId('vertical');
            const toggle = page.getByTestId('vertical-toggle');
            const container = navbar.locator('.kbq-vertical-navbar__container');

            // The toggle is `display: none` until the navbar is hovered.
            await navbar.hover();

            await expect(toggle).toHaveAttribute('aria-expanded', 'false');
            await expect(container).toHaveClass(/kbq-collapsed/);
            await expect(getScreenshotTarget(page)).toHaveScreenshot('05-collapsed-light.png');

            await toggle.click();

            await expect(toggle).toHaveAttribute('aria-expanded', 'true');
            await expect(container).toHaveClass(/kbq-expanded/);
            await expect(getScreenshotTarget(page)).toHaveScreenshot('05-expanded-light.png');

            await toggle.click();

            await expect(container).toHaveClass(/kbq-collapsed/);
        });

        test('arrow keys should move the roving focus between items', async ({ page }) => {
            await page.goto('/E2eNavbarInteractions');

            // A scripted `.focus()` carries no keyboard origin, and an item shows its `cdk-keyboard-focused`
            // class only for a focus event CDK attributes to the keyboard. A real Tab press is what the
            // roving-tabindex container actually reacts to.
            await page.keyboard.press('Tab');

            await expect(page.getByTestId('horizontal-dropdown-trigger')).toHaveClass(/cdk-keyboard-focused/);

            await page.keyboard.press('ArrowRight');

            await expect(page.getByTestId('horizontal-first')).toHaveClass(/cdk-keyboard-focused/);

            await expect(getScreenshotTarget(page)).toHaveScreenshot('06-focused-light.png');
        });

        /**
         * A collapsed item shows nothing but its icon. The tooltip is what lets a sighted keyboard user read
         * the title; the accessible name is published separately, as `aria-label`.
         */
        test('keyboard focus on a collapsed item should surface its title', async ({ page }) => {
            await page.goto('/E2eNavbarInteractions');

            const item = page.getByTestId('vertical-first');

            await expect(item).toHaveAttribute('aria-label', 'Tasks');

            // Same keyboard-origin requirement as the roving-focus test above: a real Tab press, not
            // `.focus()`. The first Tab lands on the horizontal navbar before it in the DOM; the second
            // reaches the vertical one.
            await page.keyboard.press('Tab');
            await page.keyboard.press('Tab');

            await expect(page.locator('.kbq-tooltip')).toContainText('Tasks');
            await expect(page).toHaveScreenshot('07-collapsed-tooltip-light.png');
        });
    });

    test.describe('E2eNavbarBentoTooltip', () => {
        /**
         * The bento item keeps its tooltip out while its dropdown is open (#DS-5423): the tooltip would cover
         * the very panel it anchors right next to. While the dropdown is closed the tooltip still works, so
         * both halves of the behavior are pinned here.
         */
        test('should not show the bento tooltip while the app list dropdown is open', async ({ page }) => {
            await page.goto('/E2eNavbarBentoTooltip');

            const trigger = page.getByTestId('vertical-bento-trigger');
            const panel = page.locator('.kbq-dropdown__panel');
            const tooltip = page.locator('.kbq-tooltip_visible');

            await expect(trigger).toHaveClass(/kbq-navbar-item_collapsed/);
            await trigger.hover();
            await expect(tooltip).toContainText('All apps');
            await trigger.click();
            await expect(panel).toBeVisible();
            await expect(tooltip).toHaveCount(0);

            await panel.hover();
            // Record even a transient re-open: a retrying assertion alone would wait for it to disappear.
            const didReopen = await trigger.evaluateHandle((el) => {
                let opened = false;
                const observer = new MutationObserver(() => {
                    opened ||= el.classList.contains('kbq-tooltip_open');
                });

                observer.observe(el, { attributes: true, attributeFilter: ['class'] });

                return () => {
                    observer.disconnect();

                    return opened;
                };
            });

            await trigger.hover();
            // eslint-disable-next-line playwright/no-wait-for-timeout -- observe the full 400 ms tooltip enter delay
            await page.waitForTimeout(450);
            await expect(panel).toBeVisible();
            const reopened = await didReopen.evaluate((read) => read());

            expect(reopened).toBe(false);

            await page.keyboard.press('Escape');
            await expect(panel).toHaveCount(0);

            const viewport = page.viewportSize()!;

            await page.mouse.move(viewport.width - 1, viewport.height - 1);
            await trigger.hover();
            await expect(tooltip).toContainText('All apps');
        });
    });

    test.describe('E2eNavbarItemSuffix', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eNavbarItemSuffix');
        const getScreenshotTarget = (locator: Locator) => locator.getByTestId('e2eScreenshotTarget');
        const getSuffix = (item: Locator) => item.locator('.kbq-navbar-item-suffix');

        test('states', async ({ page }) => {
            await page.goto('/E2eNavbarItemSuffix');
            const locator = getComponent(page);
            const viewport = page.viewportSize()!;

            // The pointer starts at the page origin, over the first item; only the kbq-hovered item may look hovered.
            await page.mouse.move(viewport.width - 1, viewport.height - 1);

            await expect(getScreenshotTarget(locator)).toHaveScreenshot('08-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getScreenshotTarget(locator)).toHaveScreenshot('08-dark.png');
        });

        test('should place the suffix after the title', async ({ page }) => {
            await page.goto('/E2eNavbarItemSuffix');

            const horizontalItem = page.getByTestId('horizontal-suffix');
            const title = await horizontalItem.locator('.kbq-navbar-title').boundingBox();
            const suffix = await getSuffix(horizontalItem).boundingBox();

            expect(suffix!.x).toBeGreaterThanOrEqual(title!.x + title!.width);

            // An expanded vertical navbar pins the suffix to the right edge, in the dropdown chevron's column.
            const verticalNavbar = page.getByTestId('vertical-expanded');
            const verticalSuffix = await getSuffix(verticalNavbar.getByTestId('vertical-suffix')).boundingBox();
            const chevron = await verticalNavbar.locator('.kbq-navbar-item__arrow-icon').boundingBox();

            expect(verticalSuffix!.x + verticalSuffix!.width).toBe(chevron!.x + chevron!.width);
        });

        test('should hide the suffix while the vertical navbar is collapsed', async ({ page }) => {
            await page.goto('/E2eNavbarItemSuffix');

            const item = page.getByTestId('vertical-collapsed').getByTestId('vertical-suffix');

            await expect(item).toBeVisible();
            await expect(getSuffix(item)).toBeHidden();
        });
    });

    test.describe('E2eNavbarMore', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eNavbarMore');
        const getScreenshotTarget = (locator: Locator) => locator.getByTestId('e2eScreenshotTarget');
        const getTrigger = (page: Page) => page.getByTestId('e2eNavbarMore').locator('.kbq-navbar__more-trigger');
        const getPanelContent = (page: Page) => page.locator('.kbq-navbar__more-content');

        /**
         * Queued after the navbar's resize debounce, then a frame more — and the debounce restarts once more: the
         * navbar's own resize observer reports its new width a frame after the window resize, which is a trigger
         * like any other, so the recompute lands ~a debounce past that.
         */
        const waitForNavbarSettled = (page: Page) =>
            page.evaluate(
                () =>
                    new Promise<void>((resolve) =>
                        setTimeout(() => requestAnimationFrame(() => setTimeout(resolve, 130)), 100)
                    )
            );

        test('should hide items under the «Ещё» trigger without overflowing', async ({ page }) => {
            await page.goto('/E2eNavbarMore');

            await expect(getTrigger(page)).toHaveAttribute('aria-label', 'Ещё');
            await expect(getTrigger(page)).not.toHaveAttribute('inert');

            const overflow = await page.getByTestId('e2eNavbarMoreFrame').evaluate((frame) => {
                const navbar = frame.querySelector('.kbq-navbar')!;

                const contentRight = Math.max(
                    ...Array.from(navbar.children, (container) => container.getBoundingClientRect().right)
                );

                return contentRight - navbar.getBoundingClientRect().right;
            });

            expect(overflow).toBeLessThanOrEqual(0.5);
        });

        test('should move the hidden items into the panel and open a submenu of its own from there', async ({
            page
        }) => {
            await page.goto('/E2eNavbarMore');
            await waitForNavbarSettled(page);

            await getTrigger(page).click();

            // The original elements, not copies: the panel carries their titles and the collapsedText of an
            // icon-only item.
            await expect(getPanelContent(page).locator('kbq-navbar-item')).not.toHaveCount(0);
            await expect(getPanelContent(page).getByText('Помощь')).toBeVisible();
            await expect(getPanelContent(page).getByText('Уведомления')).toBeVisible();

            // A click on an item that owns a submenu opens it without closing the panel.
            await getPanelContent(page).getByText('Помощь').click();

            await expect(page.locator('.kbq-dropdown__panel').getByText('Nested link')).toBeVisible();
            await expect(getPanelContent(page).getByText('Интеграции')).toBeVisible();

            await page.keyboard.press('Escape');
            await page.keyboard.press('Escape');

            // Closed: the items are back in their containers, hidden again.
            await expect(getPanelContent(page)).toHaveCount(0);
            await expect(getTrigger(page)).not.toHaveAttribute('inert');
        });

        test('should give the hidden items back once the navbar has room', async ({ page }) => {
            await page.goto('/E2eNavbarMore');
            await waitForNavbarSettled(page);

            await expect(getTrigger(page)).not.toHaveAttribute('inert');

            await page.getByTestId('e2eNavbarMoreFrame').evaluate(async (frame) => {
                (frame as HTMLElement).style.width = '1200px';
                window.dispatchEvent(new Event('resize'));

                await new Promise((resolve) => setTimeout(resolve, 100));
                await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 130)));
            });

            await expect(getTrigger(page)).toHaveAttribute('inert');
            await expect(getComponent(page).locator('.kbq-navbar-title')).toHaveCount(8);
        });

        test('states', async ({ page }) => {
            await page.goto('/E2eNavbarMore');
            await waitForNavbarSettled(page);
            const locator = getComponent(page);

            // The shot's whole content is the outcome of the debounced fit: assert it landed before shooting.
            await expect(getTrigger(page)).not.toHaveAttribute('inert');

            await page.mouse.move(1200, 10);
            await expect(getScreenshotTarget(locator)).toHaveScreenshot('navbar-more-01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getScreenshotTarget(locator)).toHaveScreenshot('navbar-more-01-dark.png');
        });

        test('panel states', async ({ page }) => {
            await page.goto('/E2eNavbarMore');
            await waitForNavbarSettled(page);

            await getTrigger(page).click();
            await expect(getPanelContent(page).getByText('Помощь')).toBeVisible();

            // The panel renders in the overlay, below the navbar and inside the frame's box: the frame is the
            // target, not the whole 2400px page.
            await page.mouse.move(1200, 10);
            await expect(page.getByTestId('e2eNavbarMoreFrame')).toHaveScreenshot('navbar-more-02-light.png');
            await e2eEnableDarkTheme(page);
            await expect(page.getByTestId('e2eNavbarMoreFrame')).toHaveScreenshot('navbar-more-02-dark.png');
        });
    });

    test.describe('E2eNavbarCollapse', () => {
        type CollapseStep = { width: number; overflow: number; collapsed: number };

        /**
         * Narrows the navbar and widens it back in steps finer than the room any item frees, so every collapse and
         * expand threshold is crossed, and reads the layout after the navbar's own resize handling at each step.
         */
        test('should collapse and expand items without the content overflowing', async ({ page }) => {
            await page.goto('/E2eNavbarCollapse');

            // The navbar observes its own element with a resize observer besides the window resize: a report of
            // the new width arrives a frame after the event and restarts the 100ms debounce, so a step settles
            // ~a debounce past that frame, and the loop needs the room of twice the per-step settle.
            test.setTimeout(30_000);

            const steps = await page.getByTestId('e2eNavbarCollapseFrame').evaluate(async (frame) => {
                const navbar = frame.querySelector('.kbq-navbar')!;
                const widths: number[] = [];

                for (let width = 760; width >= 340; width -= 16) widths.push(width);

                const result: CollapseStep[] = [];

                for (const width of [...widths, ...[...widths].reverse()]) {
                    (frame as HTMLElement).style.width = `${width}px`;
                    window.dispatchEvent(new Event('resize'));

                    // Queued after the navbar's 100ms resize debounce, then a frame more: the update it makes is
                    // rendered by the change detection it schedules, not synchronously.
                    await new Promise((resolve) => setTimeout(resolve, 100));
                    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 130)));

                    const contentRight = Math.max(
                        ...Array.from(navbar.children, (container) => container.getBoundingClientRect().right)
                    );

                    result.push({
                        width,
                        overflow: contentRight - navbar.getBoundingClientRect().right,
                        collapsed: navbar.querySelectorAll('.kbq-navbar-item_collapsed').length
                    });
                }

                return result;
            });

            expect(Math.max(...steps.map(({ collapsed }) => collapsed)), 'every item must collapse at the end').toBe(4);
            expect(steps.filter(({ overflow }) => overflow > 0.5)).toEqual([]);
        });
    });

    test.describe('E2eVerticalNavbarBrandFirstExpand', () => {
        type BrandFrame = { expanded: boolean; compact: boolean; fontSize: string };

        /**
         * A collapsed title is `display: none` and cannot be measured, so the first expand is the first chance
         * to measure at all - and the only chance to get it right before the user sees it. Routing that event
         * through the brand's debounce painted the default 18px single line for the whole window and only then
         * snapped to the compact two-line one (#DS-4477).
         *
         * Asserting the settled state cannot catch this: the flicker *is* an intermediate state, and every
         * assertion Playwright offers auto-retries, i.e. waits the wrong frame out. So record the class changes
         * instead and require that no observed state ever had the navbar expanded in the default presentation.
         */
        test('should not paint the default presentation on the first expand', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarBrandFirstExpand');

            const brand = page.locator('.kbq-navbar-brand');

            await brand.evaluate((el) => {
                const title = el.querySelector('.kbq-navbar-title')!;
                const frames: BrandFrame[] = [];

                Object.assign(window, { kbqBrandFrames: frames });

                new MutationObserver(() =>
                    frames.push({
                        expanded: el.classList.contains('kbq-expanded'),
                        compact: el.classList.contains('kbq-navbar-brand_long-title'),
                        fontSize: getComputedStyle(title).fontSize
                    })
                ).observe(el, { attributes: true, attributeFilter: ['class'] });
            });

            // The toggle is `display: none` until the navbar is hovered.
            await page.locator('.kbq-vertical-navbar').hover();
            await page.getByTestId('first-expand-toggle').click();

            // Lets the expansion settle, so a regression gets to record its corrective second frame too.
            await expect(page.getByTestId('first-expand')).toHaveCSS('font-size', '14px');

            const frames = await page.evaluate(
                () => (window as typeof window & { kbqBrandFrames: BrandFrame[] }).kbqBrandFrames
            );

            expect(frames.length, 'the observer must have recorded the expand at all').toBeGreaterThan(0);

            const flickered = frames.filter(({ expanded, compact }) => expanded && !compact);

            expect(flickered, `expanded in the default presentation: ${JSON.stringify(flickered)}`).toEqual([]);
        });
    });

    test.describe('E2eNavbarDisabledBrand', () => {
        const getBrand = (page: Page, orientation: string, brand: string) =>
            page.getByTestId('e2eNavbarDisabledBrand').getByTestId(orientation).getByTestId(brand);

        test('a disabled brand should show the default cursor', async ({ page }) => {
            await page.goto('/E2eNavbarDisabledBrand');

            for (const orientation of ['horizontal', 'vertical']) {
                await expect(getBrand(page, orientation, 'brand').getByTestId('title')).toHaveCSS('cursor', 'pointer');

                // With and without `href`: only a link with one gets the browser's own pointer.
                for (const brand of ['disabled-brand', 'disabled-link-brand']) {
                    await expect(getBrand(page, orientation, brand)).toHaveCSS('cursor', 'default');
                    await expect(getBrand(page, orientation, brand).getByTestId('title')).toHaveCSS(
                        'cursor',
                        'default'
                    );
                }
            }
        });

        test('a decorative brand should not be styled as disabled', async ({ page }) => {
            await page.goto('/E2eNavbarDisabledBrand');

            const brand = getBrand(page, 'horizontal', 'decorative-brand');

            await expect(brand).not.toHaveClass(/kbq-disabled/);
            await expect(brand.getByTestId('title')).toHaveCSS('cursor', 'pointer');
        });

        test('clicking a disabled brand should not follow its link', async ({ page }) => {
            await page.goto('/E2eNavbarDisabledBrand');

            // eslint-disable-next-line playwright/no-force-option -- Playwright waits for a link with `aria-disabled` to become enabled
            await getBrand(page, 'horizontal', 'disabled-link-brand').click({ force: true });

            await expect(page).not.toHaveURL(/#disabled-link-brand$/);
        });

        test('hovering a disabled brand should leave its logo as it is', async ({ page }) => {
            await page.goto('/E2eNavbarDisabledBrand');

            const getLogo = (orientation: string, brand: string) =>
                getBrand(page, orientation, brand).getByTestId('logo');

            await getBrand(page, 'vertical', 'brand').hover();
            await expect(getLogo('vertical', 'brand')).toHaveCSS('transform', 'matrix(1.06, 0, 0, 1.06, 0, 0)');

            await getBrand(page, 'vertical', 'disabled-brand').hover();
            await expect(getLogo('vertical', 'disabled-brand')).toHaveCSS('transform', 'none');

            await getBrand(page, 'horizontal', 'brand').hover();
            await expect(getLogo('horizontal', 'brand')).toHaveCSS('z-index', '1');

            await getBrand(page, 'horizontal', 'disabled-brand').hover();
            await expect(getLogo('horizontal', 'disabled-brand')).toHaveCSS('z-index', 'auto');
        });
    });

    test.describe('E2eVerticalNavbarItemClippedTitle', () => {
        const getTooltip = (page: Page) =>
            page.locator('.kbq-tooltip', { hasText: 'User Management, Access Control and Audit' });

        test('should show the tooltip of a clipped title in a navbar that starts expanded', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarItemClippedTitle');

            await page.getByTestId('starts-expanded-item').hover();

            await expect(getTooltip(page)).toBeVisible();
        });

        test('should show the tooltip of a clipped title once the navbar is expanded', async ({ page }) => {
            await page.goto('/E2eVerticalNavbarItemClippedTitle');

            const toggle = page.getByTestId('starts-collapsed-toggle');

            // The toggle is `display: none` until the navbar is hovered.
            await page.getByTestId('starts-collapsed').hover();
            await toggle.click();

            // A collapsed item shows the same tooltip, so only an expanded one proves anything.
            await expect(toggle).toHaveAttribute('aria-expanded', 'true');

            await page.getByTestId('starts-collapsed-item').hover();

            await expect(getTooltip(page)).toBeVisible();
        });
    });

    test.describe('E2eNavbarTooltipOffset', () => {
        /**
         * Both tooltips inherit `offset: 0` and the navbar panel class from the navbar root, so the panel
         * class's margin renders the same gap for the item's own tooltip and a `kbqTooltip` nested inside it.
         * Without the inheritance the nested tooltip keeps the stylesheet's own arrowless gap, which this
         * would measure.
         */
        test('should render the same gap for a navbar-owned tooltip and a nested tooltip', async ({ page }) => {
            await page.goto('/E2eNavbarTooltipOffset');

            const readGapAfterHover = async (testId: string) => {
                const trigger = page.getByTestId(testId);

                await trigger.hover();

                const tooltip = page.locator('.kbq-tooltip');

                await expect(tooltip).toBeVisible();

                const triggerBox = (await trigger.boundingBox())!;
                const tooltipBox = (await tooltip.boundingBox())!;
                const gap = tooltipBox.x - (triggerBox.x + triggerBox.width);

                // Park the pointer off the navbar and let the overlay detach, so the two tooltips never
                // share the DOM and the strict locator stays unambiguous.
                const viewport = page.viewportSize()!;

                await page.mouse.move(viewport.width - 1, viewport.height - 1);
                await expect(tooltip).toBeHidden();

                return gap;
            };

            const ownedGap = await readGapAfterHover('owned-tooltip-trigger');
            const nestedGap = await readGapAfterHover('nested-tooltip-trigger');

            expect(Math.abs(ownedGap - nestedGap)).toBeLessThanOrEqual(1);
        });
    });

    test.describe('E2eNavbarPopupArrowCentering', () => {
        type PopupKind = 'popover' | 'tooltip';

        type Direction = 'ltr' | 'rtl';

        const assertPopupGeometry = async (page: Page, kind: PopupKind, direction: Direction) => {
            const panel = page.locator(`.kbq-${kind}`);
            const trigger = page.getByTestId(`${kind}-trigger`);
            const arrow = panel.locator(`.kbq-${kind}__arrow`);

            await expect(panel).toBeVisible();
            await expect(arrow).toBeVisible();

            const getArrowDelta = async () => {
                const triggerBox = (await trigger.boundingBox())!;
                const arrowBox = (await arrow.boundingBox())!;

                return Math.abs(arrowBox.x + arrowBox.width / 2 - (triggerBox.x + triggerBox.width / 2));
            };
            const getAlignmentDelta = async () => {
                const triggerBox = (await trigger.boundingBox())!;
                const panelBox = (await panel.boundingBox())!;

                return direction === 'ltr'
                    ? Math.abs(panelBox.x + panelBox.width - (triggerBox.x + triggerBox.width))
                    : Math.abs(panelBox.x - triggerBox.x);
            };

            await expect.poll(getArrowDelta).toBeLessThanOrEqual(1);
            await expect.poll(getAlignmentDelta).toBeLessThanOrEqual(1);
        };

        for (const direction of ['ltr', 'rtl'] as const) {
            test(`popup arrow centering preserves ${direction} logical end alignment after scroll and resize`, async ({
                page
            }) => {
                await page.route('**/E2eNavbarPopupArrowCentering', async (route) => {
                    const response = await route.fetch();
                    const body = (await response.text()).replace(
                        '<html lang="en">',
                        `<html lang="en" dir="${direction}">`
                    );

                    await route.fulfill({ response, body });
                });
                await page.goto('/E2eNavbarPopupArrowCentering');
                await expect(page.locator('html')).toHaveAttribute('dir', direction);

                const scrollTo = async (y: number) => {
                    await page.evaluate((top) => window.scrollTo(0, top), y);
                    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
                };
                const assertAfterScrollAndResize = async (kind: PopupKind) => {
                    await assertPopupGeometry(page, kind, direction);

                    await scrollTo(120);
                    await assertPopupGeometry(page, kind, direction);

                    await page.setViewportSize({ width: 900, height: 600 });
                    await assertPopupGeometry(page, kind, direction);

                    await page.setViewportSize({ width: 1000, height: 600 });
                    await scrollTo(0);
                };

                await page.getByTestId('popover-trigger').click();
                await assertAfterScrollAndResize('popover');
                await page.keyboard.press('Escape');
                await expect(page.locator('.kbq-popover')).toBeHidden();

                await page.getByTestId('tooltip-trigger').click();
                await assertAfterScrollAndResize('tooltip');
            });
        }
    });

    test.describe('E2eNavbarItemCustomContent', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eNavbarItemCustomContent');
        const getContent = (item: Locator) => item.locator('.kbq-navbar-item-content');

        test('states', async ({ page }) => {
            await page.goto('/E2eNavbarItemCustomContent');
            const locator = getComponent(page);
            const viewport = page.viewportSize()!;

            // The pointer starts at the page origin, over the first item; only the kbq-active item may look active.
            await page.mouse.move(viewport.width - 1, viewport.height - 1);

            await expect(locator.getByTestId('e2eScreenshotTarget')).toHaveScreenshot('09-light.png');
            await e2eEnableDarkTheme(page);
            await expect(locator.getByTestId('e2eScreenshotTarget')).toHaveScreenshot('09-dark.png');
        });

        test('should reserve a 40px square for the content', async ({ page }) => {
            await page.goto('/E2eNavbarItemCustomContent');

            for (const testId of ['padded', 'full-bleed']) {
                const content = getContent(getComponent(page).getByTestId('vertical-expanded').getByTestId(testId));

                await expect(content).toHaveCSS('width', '40px');
                await expect(content).toHaveCSS('height', '40px');
            }
        });

        test('should keep the content visible while the vertical navbar is collapsed', async ({ page }) => {
            await page.goto('/E2eNavbarItemCustomContent');

            const item = getComponent(page).getByTestId('vertical-collapsed').getByTestId('padded');

            await expect(getContent(item)).toBeVisible();
            await expect(item.locator('.kbq-navbar-item__container')).toBeHidden();
        });
    });

    test.describe('E2eNavbarItemCustomComponent', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eNavbarItemCustomComponent');

        test('states', async ({ page }) => {
            await page.goto('/E2eNavbarItemCustomComponent');
            const locator = getComponent(page);
            const viewport = page.viewportSize()!;

            await page.mouse.move(viewport.width - 1, viewport.height - 1);

            await expect(locator.getByTestId('e2eScreenshotTarget')).toHaveScreenshot('10-light.png');
            await e2eEnableDarkTheme(page);
            await expect(locator.getByTestId('e2eScreenshotTarget')).toHaveScreenshot('10-dark.png');
        });

        /**
         * Tab hands focus to the navbar, and ArrowDown roves it onto the custom item, which forwards it into
         * the component's button. The activation key then reaches the button natively — a synthetic item click
         * on top would toggle the popover a second time and close it right away.
         */
        for (const key of ['Enter', 'Space']) {
            test(`should open the component popover with ${key}`, async ({ page }) => {
                await page.goto('/E2eNavbarItemCustomComponent');

                await page.keyboard.press('Tab');
                await page.keyboard.press('ArrowDown');

                await expect(
                    getComponent(page).getByTestId('custom-item').locator('e2e-notifications-trigger')
                ).toBeFocused();

                await page.keyboard.press(key);

                await expect(page.locator('.kbq-popover')).toBeVisible();

                await page.keyboard.press('Escape');

                await expect(page.locator('.kbq-popover')).toBeHidden();
            });
        }

        test('should align the custom component with a plain item', async ({ page }) => {
            await page.goto('/E2eNavbarItemCustomComponent');

            const component = getComponent(page);
            const customItem = component.getByTestId('custom-item');
            const plainItem = component.getByTestId('plain-item');
            const customHost = customItem.locator(':scope > *').first();
            const toggle = component.locator('[kbq-navbar-toggle]');

            const measureIconCenters = () =>
                page.evaluate(() => {
                    const center = (element: Element, container: Element) => {
                        const rect = element.getBoundingClientRect();
                        const containerRect = container.getBoundingClientRect();

                        return {
                            x: rect.x + rect.width / 2 - containerRect.x,
                            y: rect.y + rect.height / 2 - containerRect.y
                        };
                    };

                    const custom = document.querySelector('[data-testid="custom-item"]')!;
                    const plain = document.querySelector('[data-testid="plain-item"]')!;

                    return {
                        customIcon: center(custom.querySelector('.kbq-icon')!, custom),
                        plainIcon: center(plain.querySelector('.kbq-icon')!, plain)
                    };
                });

            const expectIconsAligned = async () => {
                const centers = await measureIconCenters();

                expect(Math.abs(centers.customIcon.x - centers.plainIcon.x)).toBeLessThanOrEqual(3.5);
                expect(Math.abs(centers.customIcon.y - centers.plainIcon.y)).toBeLessThanOrEqual(3.5);
            };

            await expect(plainItem).toBeVisible();

            const paddingLeft = await plainItem.evaluate((element) => getComputedStyle(element).paddingLeft);
            const paddingRight = await plainItem.evaluate((element) => getComputedStyle(element).paddingRight);

            await expect(customItem).toHaveCSS('padding-left', paddingLeft);
            await expect(customItem).toHaveCSS('padding-right', paddingRight);
            // A titled item sizes the leading area like an icon; the collapsed presentation keeps the square.
            await expect(customHost).toHaveCSS('width', '16px');
            await expect(customHost).toHaveCSS('height', '16px');
            await expectIconsAligned();

            await toggle.click();
            await expect(customItem).toHaveClass(/kbq-collapsed/);

            await expect(customHost).toHaveCSS('width', '40px');
            await expect(customHost).toHaveCSS('height', '40px');
            await expectIconsAligned();
        });

        /**
         * The custom component and a plain item with the same content must be indistinguishable: the same
         * leading 40×40 square, the same title and the same badge, in every state and in both presentations.
         * A plain item reaches that by marking its leading content with `kbqNavbarItemContent`; the item paints
         * hover, pressed, selected and keyboard focus for a custom trigger itself, because the trigger host
         * has no styles of its own.
         */
        test('should match a plain item in geometry and every state', async ({ page }) => {
            await page.goto('/E2eNavbarItemCustomComponent');

            const component = getComponent(page);
            const customItem = component.getByTestId('custom-item');
            const plainItem = component.getByTestId('plain-notifications');
            const customHost = customItem.locator('e2e-notifications-trigger');
            const toggle = component.locator('[kbq-navbar-toggle]');
            const viewport = page.viewportSize()!;

            const itemState = (item: Locator) =>
                item.evaluate((element) => {
                    const itemRect = element.getBoundingClientRect();
                    const box = (child: Element | null) => {
                        // A collapsed item hides its title: `display: none` leaves no client rect.
                        if (!child?.getClientRects().length) return null;

                        const rect = child.getBoundingClientRect();

                        return {
                            x: +(rect.x - itemRect.x).toFixed(2),
                            y: +(rect.y - itemRect.y).toFixed(2),
                            width: +rect.width.toFixed(2),
                            height: +rect.height.toFixed(2)
                        };
                    };
                    const color = (child: Element | null) => (child ? getComputedStyle(child).color : null);
                    const after = getComputedStyle(element, '::after');
                    const icon = element.querySelector('.kbq-icon');
                    const title = element.querySelector('.kbq-navbar-title');
                    const badge = element.querySelector('.kbq-badge');

                    return {
                        paint: { display: after.display, background: after.backgroundColor, ring: after.boxShadow },
                        colors: {
                            icon: color(icon),
                            title: color(title),
                            badge: color(badge)
                        },
                        boxes: { icon: box(icon), title: box(title), badge: box(badge) }
                    };
                });

            const compare = async (state: string) => {
                const custom = await itemState(customItem);
                const plain = await itemState(plainItem);

                expect(custom, state).toEqual(plain);
            };

            const resetPointer = () => page.mouse.move(viewport.width - 1, viewport.height - 1);
            const setClass = (className: string, add: boolean) =>
                page.evaluate(
                    ([name, on]) => {
                        for (const testId of ['custom-item', 'plain-notifications']) {
                            document.querySelector(`[data-testid="${testId}"]`)?.classList.toggle(name, on);
                        }
                    },
                    [className, add] as [string, boolean]
                );

            const checkStates = async () => {
                await resetPointer();
                await compare('default');

                await customHost.hover();

                const customHover = await itemState(customItem);

                await plainItem.hover();

                const plainHover = await itemState(plainItem);

                expect(customHover, 'hover').toEqual(plainHover);

                await resetPointer();
                await page.keyboard.press('Tab');
                await page.keyboard.press('ArrowDown');
                await expect(customHost).toBeFocused();

                const customFocus = await itemState(customItem);

                await expect(customItem).toHaveClass(/kbq-navbar-item_keyboard-focused/);

                await page.keyboard.press('ArrowDown');
                await expect(plainItem).toHaveClass(/cdk-keyboard-focused/);

                const plainFocus = await itemState(plainItem);

                expect(customFocus, 'keyboard focus').toEqual(plainFocus);

                await resetPointer();
                await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());

                const customBox = (await customHost.boundingBox())!;

                await page.mouse.move(customBox.x + customBox.width / 2, customBox.y + customBox.height / 2);
                await page.mouse.down();

                const customPressed = await itemState(customItem);

                // Release away from the trigger: a release on it would count as a click and open the popover.
                await resetPointer();
                await page.mouse.up();

                const plainBox = (await plainItem.boundingBox())!;

                await page.mouse.move(plainBox.x + plainBox.width / 2, plainBox.y + plainBox.height / 2);
                await page.mouse.down();

                const plainPressed = await itemState(plainItem);

                expect(customPressed, 'pressed').toEqual(plainPressed);

                await resetPointer();
                await page.mouse.up();

                await setClass('kbq-active', true);
                await compare('selected');
                await setClass('kbq-active', false);

                await setClass('kbq-disabled', true);
                await compare('disabled');
                await setClass('kbq-disabled', false);
            };

            await checkStates();

            // The toggle is hidden until the navbar is hovered; a click on a hidden element cannot bring it up.
            const navbarBox = (await component.locator('.kbq-vertical-navbar').boundingBox())!;

            await page.mouse.move(navbarBox.x + 10, navbarBox.y + 10);
            await toggle.click();
            await expect(customItem).toHaveClass(/kbq-collapsed/);

            await checkStates();
        });

        test('arrow keys should move roving focus past the custom item', async ({ page }) => {
            await page.goto('/E2eNavbarItemCustomComponent');

            await page.keyboard.press('Tab');
            await page.keyboard.press('ArrowDown');

            await expect(
                getComponent(page).getByTestId('custom-item').locator('e2e-notifications-trigger')
            ).toBeFocused();
        });

        test('should keep the custom component out of the tab order', async ({ page }) => {
            await page.goto('/E2eNavbarItemCustomComponent');

            await page.keyboard.press('Tab');

            await expect(getComponent(page).getByTestId('plain-item')).toHaveClass(/cdk-keyboard-focused/);

            await page.keyboard.press('Tab');

            await expect(getComponent(page).locator('[kbq-navbar-toggle]')).toBeFocused();
        });
    });
});
