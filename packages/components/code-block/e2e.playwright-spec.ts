import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme, e2eExpectNoScrollbarAfterFlash, e2eWaitForSettledScrollbars } from 'packages/e2e/utils';

test.describe('KbqCodeBlockModule', () => {
    const getScreenshotTarget = (page: Page, testId: string) =>
        page.getByTestId(testId).getByTestId('e2eScreenshotTarget');

    // A block without overflow reveals no track to wait for. Wait for highlight.js itself instead.
    const expectHighlighted = (target: Locator, blocks: number) =>
        expect(target.locator('[data-highlighted-markup]')).toHaveCount(blocks);

    const forEachTheme = async (page: Page, check: (theme: 'light' | 'dark') => Promise<void>) => {
        await check('light');
        await e2eEnableDarkTheme(page);
        await check('dark');
    };

    test.describe('E2eCodeBlockNoTabs', () => {
        test('actionbar over the code', async ({ page }) => {
            await page.goto('/E2eCodeBlockNoTabs');

            const target = getScreenshotTarget(page, 'e2eCodeBlockNoTabs');

            // Once highlighted, every block whose code overflows reveals its track for `hideDelay`. One track
            // per block here and in the tests below.
            await e2eWaitForSettledScrollbars(target, 12);

            await forEachTheme(page, (theme) => expect(target).toHaveScreenshot(`01-no-tabs-${theme}.png`));
        });
    });

    test.describe('E2eCodeBlockTabs', () => {
        test('header', async ({ page }) => {
            await page.goto('/E2eCodeBlockTabs');

            const target = getScreenshotTarget(page, 'e2eCodeBlockTabs');

            await e2eWaitForSettledScrollbars(target, 9);

            await forEachTheme(page, (theme) => expect(target).toHaveScreenshot(`02-tabs-${theme}.png`));
        });
    });

    test.describe('E2eCodeBlockLineNumbers', () => {
        test('uses the light and dark theme colors for code inside a colored parent', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineNumbers');

            const target = getScreenshotTarget(page, 'e2eCodeBlockLineNumbers');
            const line = target.locator('.kbq-code-block__line').first();
            const expectCodeColors = async () => {
                const colors = await target.evaluate((parent) => {
                    parent.style.color = 'var(--kbq-foreground-contrast)';
                    const text = getComputedStyle(parent).color;

                    parent.style.color = 'var(--kbq-code-block-hljs-string-color)';
                    const string = getComputedStyle(parent).color;

                    parent.style.color = 'magenta';

                    return { text, string };
                });

                await expect(line).toHaveCSS('color', colors.text);
                await expect(line.locator('.hljs-string')).toHaveCSS('color', colors.string);
            };

            const body = page.locator('body');

            await expect(body).toContainClass('kbq-light');
            await expectCodeColors();

            await e2eEnableDarkTheme(page);
            await expect(body).toContainClass('kbq-dark');
            await expectCodeColors();
        });

        test('numbered rows', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineNumbers');

            const target = getScreenshotTarget(page, 'e2eCodeBlockLineNumbers');

            await expectHighlighted(target, 3);
            await e2eWaitForSettledScrollbars(target, 3);

            await forEachTheme(page, (theme) => expect(target).toHaveScreenshot(`03-line-numbers-${theme}.png`));
        });
    });

    test.describe('E2eCodeBlockMarks', () => {
        test('marked lines and text', async ({ page }) => {
            await page.goto('/E2eCodeBlockMarks');

            const target = getScreenshotTarget(page, 'e2eCodeBlockMarks');

            await expectHighlighted(target, 2);
            await e2eWaitForSettledScrollbars(target, 2);

            await target.locator('.kbq-code-block__line').first().hover();

            await forEachTheme(page, (theme) => expect(target).toHaveScreenshot(`07-marks-${theme}.png`));
        });
    });

    test.describe('E2eCodeBlockLineSelection', () => {
        // The numbers are drawn before the text of a line, which its first row is outdented back to.
        const clickLineNumber = async (line: Locator, modifiers?: 'Shift'[]): Promise<void> => {
            const x = await line.evaluate((element) => {
                const { paddingLeft, textIndent } = getComputedStyle(element);

                return parseFloat(paddingLeft) + parseFloat(textIndent) + 1;
            });

            await line.click({ position: { x, y: 1 }, modifiers });
        };

        test.describe('touch input', () => {
            test.use({ hasTouch: true });

            test('keeps the link available for a second tap without selecting code text', async ({ page, context }) => {
                await context.grantPermissions(['clipboard-read', 'clipboard-write']);
                await page.goto('/E2eCodeBlockLineSelection');
                const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();
                const link = block.locator('.kbq-code-block__line-link');

                await expectHighlighted(block, 1);
                await block.locator('.kbq-code-block__line').nth(1).tap();
                await expect(link).toBeVisible();
                await expect(block.locator('.kbq-code-block__line_selected')).toHaveCount(0);
                await expect.poll(() => page.evaluate(() => window.getSelection()?.isCollapsed)).toBe(true);
                await link.tap();
                await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('#L2-L2');
                await expect(block.locator('.kbq-code-block__line_selected')).toHaveText(/id: 1/);
            });

            test('copies the keyboard line when tapping the link directly', async ({ page, context }) => {
                await context.grantPermissions(['clipboard-read', 'clipboard-write']);
                await page.goto('/E2eCodeBlockLineSelection');
                const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();
                const code = block.locator('code');

                await expectHighlighted(block, 1);
                await code.focus();
                await code.press('ArrowDown');
                await expect(block.locator('.kbq-code-block__line_active')).toHaveText(/id: 1/);
                await block.locator('.kbq-code-block__line-link').tap();
                await expect(block.locator('.kbq-code-block__line_selected')).toHaveText(/id: 1/);
                await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('#L2-L2');
                await expect(code).toBeFocused();
                await page.keyboard.press('ArrowDown');
                await expect(block.locator('.kbq-code-block__line_active')).toHaveText(/John/);
            });

            test('copies the tapped line after keyboard navigation', async ({ page, context }) => {
                await context.grantPermissions(['clipboard-read', 'clipboard-write']);
                await page.goto('/E2eCodeBlockLineSelection');
                const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();

                await expectHighlighted(block, 1);
                await block.locator('.kbq-code-block__main').press('Enter');
                const lines = block.locator('.kbq-code-block__line');

                await expect(lines.first()).toHaveClass(/kbq-code-block__line_active/);
                await lines.nth(1).tap();
                await expect(lines.nth(1)).toHaveClass(/kbq-code-block__line_hovered/);
                await expect(block.locator('.kbq-code-block__line_active, .kbq-code-block__line_selected')).toHaveCount(
                    0
                );
                await block.locator('.kbq-code-block__line-link').tap();
                await expect(lines.nth(1)).toHaveClass(/kbq-code-block__line_selected/);
                await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('#L2-L2');
            });
        });

        test('keeps the same tooltip open when moving between line links', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const target = getScreenshotTarget(page, 'e2eCodeBlockLineSelection');
            const block = target.locator('kbq-code-block').first();
            const lines = block.locator('.kbq-code-block__line');
            const link = block.locator('.kbq-code-block__line-link');
            const tooltip = page.locator('.kbq-tooltip_visible');

            await expectHighlighted(block, 1);
            await target.evaluate((el) => (el.style.marginLeft = '240px'));
            await lines.first().hover();
            await link.hover();
            await expect(tooltip).toBeVisible();
            const original = await tooltip.evaluateHandle((el) => el);
            const { x, width } = (await link.boundingBox())!;

            for (const index of [1, 2, 3, 2]) {
                const row = (await lines.nth(index).boundingBox())!;
                const centerY = row.y + row.height / 2;

                await page.mouse.move(x + width / 2, centerY);
                await expect(lines.nth(index)).toHaveClass(/_hovered/);
                await expect.poll(() => tooltip.evaluate((el, first) => el === first, original)).toBe(true);
                await expect
                    .poll(async () => {
                        const tip = (await tooltip.boundingBox())!;

                        return tip.x + tip.width <= x && Math.abs(tip.y + tip.height / 2 - centerY) < 1;
                    })
                    .toBe(true);
            }

            await lines.nth(2).hover();
            await expect(tooltip).toBeHidden();
        });

        test('keeps the line link under the pointer at the tooltip edge', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();
            const lines = block.locator('.kbq-code-block__line');
            const link = block.locator('.kbq-code-block__line-link');

            await expectHighlighted(block, 1);
            await lines.nth(1).hover();
            await link.hover();
            await expect(page.locator('.kbq-tooltip_visible')).toBeVisible();

            // At a fractional coordinate Chromium can hit both the tooltip and its trigger.
            const { x, y, width } = (await link.boundingBox())!;
            const center = x + width / 2;
            const hitsLink = await link.evaluate(
                (button, point) => button.contains(document.elementFromPoint(point.x, point.y)),
                { x: center, y: y - 0.5 }
            );

            expect(hitsLink).toBe(true);
            await page.mouse.move(center, y - 1);
            await expect(lines.first()).toHaveClass(/kbq-code-block__line_hovered/);
        });

        test('keeps copy feedback on the hovered row when clipboard restores code focus', async ({ page, context }) => {
            await context.grantPermissions(['clipboard-read', 'clipboard-write']);
            await page.goto('/E2eCodeBlockLineSelection');
            const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();
            const code = block.locator('code');
            const row = code.locator('.kbq-code-block__line').nth(1);
            const link = block.locator('.kbq-code-block__line-link');

            await expectHighlighted(block, 1);
            await code.focus();
            await row.hover();
            await expect(row).toHaveClass(/_hovered/);
            // Preserve the code focus and let CDK restore it with a programmatic focus event.
            await link.evaluate((button: HTMLButtonElement) => button.click());
            await expect(code).toBeFocused();
            await expect(row).toHaveClass(/_hovered/);
            await expect(code.locator('.kbq-code-block__line_active')).toHaveCount(0);
            await expect(link.locator('.kbq-check_16')).toBeVisible();
            await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('#L2-L2');
        });

        test('restarts navigation at the first line after clicking a hovered line link', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();
            const viewport = block.locator('.kbq-code-block__main');

            await expectHighlighted(block, 1);
            await viewport.press('Enter');
            await block.locator('.kbq-code-block__line').nth(1).hover();
            await block.locator('.kbq-code-block__line-link').click();
            await expect(block.locator('.kbq-code-block__line_selected')).toHaveText(/id: 1/);
            await page.mouse.move(0, 0);
            await expect(viewport).toBeFocused();
            await page.keyboard.press('Enter');
            await expect(block.locator('.kbq-code-block__line_active')).toHaveText(/const user/);
            await expect(block.locator('.kbq-code-block__line_selected')).toHaveText(/id: 1/);
            await page.keyboard.press('ArrowDown');
            await expect(block.locator('.kbq-code-block__line_active')).toHaveText(/id: 1/);
        });

        test('keeps the scrolled line in view when copying after a button above the code had focus', async ({
            page
        }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const target = getScreenshotTarget(page, 'e2eCodeBlockLineSelection');
            const block = target.locator('kbq-code-block').last();
            const row = block.locator('.kbq-code-block__line').last();
            const link = block.locator('.kbq-code-block__line-link');

            await expectHighlighted(target, 2);
            await target.locator('.kbq-code-block__actionbar__copy-button').first().focus();
            await block.evaluate((element) => (element.style.marginTop = '150vh'));
            await row.scrollIntoViewIfNeeded();
            await row.hover();
            await link.click();
            await expect(row).toBeInViewport();
            await expect(link.locator('.kbq-check_16')).toBeVisible();
        });

        test('selects text inside the code without changing the selected rows', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const target = getScreenshotTarget(page, 'e2eCodeBlockLineSelection');
            const block = target.locator('kbq-code-block').first();
            const lines = block.locator('.kbq-code-block__line');

            await expectHighlighted(target, 2);
            await clickLineNumber(lines.nth(1));
            const word = lines.first().locator('mark');
            const box = (await word.boundingBox())!;
            const y = box.y + box.height / 2;

            await page.mouse.move(box.x + 1, y);
            await page.mouse.down();
            await page.mouse.move(box.x + box.width - 1, y, { steps: 6 });
            await page.mouse.up();
            await expect.poll(() => page.evaluate(() => window.getSelection()?.toString())).toBe('user');
            await expect(block.locator('.kbq-code-block__line_selected')).toHaveText(/id: 1/);
        });

        const checkContrast = async (row: Locator) => {
            // Sample the painted background so the test includes the translucent fills.
            const png = await row.screenshot();
            const ratios = await row.evaluate(async (line, data) => {
                const image = new Image();

                image.src = 'data:image/png;base64,' + data;
                await image.decode();
                const context = document.createElement('canvas').getContext('2d')!;
                const luminance = (x: number, ...colors: string[]) => {
                    context.drawImage(image, -x, -Math.floor(image.height / 2));

                    for (const color of colors) {
                        context.fillStyle = color;
                        context.fillRect(0, 0, 1, 1);
                    }

                    const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data, (value) => {
                        const channel = value / 255;

                        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
                    });

                    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
                };

                // These blocks have a header, so the right padding is clear of the floating action bar.
                const backgroundX = image.width - 5;
                const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
                const contrast = (color: string, fill = 'transparent') =>
                    ratio(luminance(backgroundX, fill), luminance(backgroundX, fill, color));

                // The row fill should start immediately after the stripe, even on high-DPI screens.
                const scale = image.width / line.getBoundingClientRect().width;
                const markWidth = parseFloat(
                    getComputedStyle(line).getPropertyValue('--kbq-code-block-size-marked-line-border-width')
                );
                const edge = Math.round(markWidth * scale);

                const token = getComputedStyle(
                    line.querySelector('.hljs-number, .hljs-string, .hljs-addition, .hljs-deletion')!
                );

                const icon = line.closest('kbq-code-block')!.querySelector('.kbq-code-block__line-link .kbq-icon');
                const active = line.classList.contains('kbq-code-block__line_active');
                const hovered = line.classList.contains('kbq-code-block__line_hovered');

                return {
                    gap: ratio(luminance(edge), luminance(backgroundX)),
                    icon: icon && (active || hovered) ? contrast(getComputedStyle(icon).color) : null,
                    focus: active ? contrast(getComputedStyle(line).outlineColor) : null,
                    syntax: contrast(token.color, token.backgroundColor),
                    gutter: contrast(getComputedStyle(line, '::before').color)
                };
            }, png.toString('base64'));

            expect.soft(ratios.gap).toBeCloseTo(1, 1);
            if (ratios.icon !== null) expect.soft(ratios.icon).toBeGreaterThanOrEqual(3);
            if (ratios.focus !== null) expect.soft(ratios.focus).toBeGreaterThanOrEqual(3);
            expect.soft(ratios.syntax).toBeGreaterThanOrEqual(4.5);
            expect(ratios.gutter).toBeGreaterThanOrEqual(4.5);
        };

        for (const [description, selector] of [
            ['numbers and strings in a filled block', '.kbq-code-block_filled'],
            ['additions and deletions on their diff backgrounds', 'kbq-code-block:has(.hljs-addition)']
        ]) {
            test(`keeps marked ${description} legible`, async ({ page }) => {
                await page.goto('/E2eCodeBlockLineSelection');
                const block = page.locator(selector);
                const rows = block.locator('.kbq-code-block__line_marked');

                await expectHighlighted(block, 1);
                await e2eWaitForSettledScrollbars(block);
                await expect(rows).toHaveCount(2);
                await checkContrast(rows.first());
                await checkContrast(rows.last());
                await e2eEnableDarkTheme(page);
                await checkContrast(rows.first());
                await checkContrast(rows.last());
            });
        }

        test('distinguishes selected and hovered marks in a filled block', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const block = page.locator('.kbq-code-block_filled');
            const rows = block.locator('.kbq-code-block__line_marked');

            await expectHighlighted(block, 1);
            await clickLineNumber(rows.first());
            await rows.last().hover();
            await expect(rows.first()).toHaveClass(/_selected/);

            await forEachTheme(page, async () => {
                const fills = await rows.evaluateAll(([selected, hovered]) => [
                    getComputedStyle(selected).getPropertyValue('--kbq-code-block-selection'),
                    getComputedStyle(hovered).getPropertyValue('--kbq-code-block-hover')
                ]);

                expect(fills[0]).toBeTruthy();
                expect(fills[1]).toBeTruthy();
                expect(fills[0]).not.toBe(fills[1]);
            });
        });

        test('keeps selected diff lines legible on hover and during keyboard navigation', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const block = page.locator('kbq-code-block:has(.hljs-addition)');
            const rows = block.locator('.kbq-code-block__line_marked');
            const viewport = block.locator('.kbq-code-block__main');

            await expectHighlighted(block, 1);
            await e2eWaitForSettledScrollbars(block);
            await clickLineNumber(rows.first());
            await clickLineNumber(rows.last(), ['Shift']);
            await expect(block.locator('.kbq-code-block__line_selected')).toHaveCount(2);

            const checkInteractions = async () => {
                for (const row of [rows.first(), rows.last()]) {
                    await row.hover();
                    await expect(row).toHaveClass(/_hovered/);
                    await checkContrast(row);
                }

                await viewport.press('Enter');
                await expect(rows.first()).toHaveClass(/_active/);
                await checkContrast(rows.first());
                await viewport.press('Escape');
                await expect(rows.first()).not.toHaveClass(/_active/);
            };

            await checkInteractions();
            await e2eEnableDarkTheme(page);
            await checkInteractions();
        });

        test('keeps syntax and line numbers legible on a hovered, selected author mark', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const target = getScreenshotTarget(page, 'e2eCodeBlockLineSelection');
            const row = target.locator('kbq-code-block').first().locator('.kbq-code-block__line_marked').first();

            await expectHighlighted(target, 2);
            await e2eWaitForSettledScrollbars(target, 2);
            await clickLineNumber(row);
            await expect(row).toHaveClass(/_selected/);
            await expect(row).toHaveClass(/_hovered/);

            await forEachTheme(page, () => checkContrast(row));
        });

        test('keeps both copy actions reachable without tabs in RTL', async ({ page }) => {
            await page.goto('/E2eCodeBlockRtlActions');
            const block = page.locator('kbq-code-block');

            await expectHighlighted(block, 1);
            await block.locator('.kbq-code-block__line').first().hover();
            const link = block.locator('.kbq-code-block__line-link');
            const copy = block.locator('.kbq-code-block__actionbar__copy-button');

            await expect(link).toBeVisible();
            await expect(copy).toBeVisible();
            const linkBox = (await link.boundingBox())!;
            const copyBox = (await copy.boundingBox())!;

            expect(copyBox.x + copyBox.width).toBeLessThan(linkBox.x);

            await block.locator('.kbq-code-block__main').press('Enter');
            const tooltip = page.locator('.kbq-tooltip_visible');
            const active = block.locator('.kbq-code-block__line_active');

            await expect(tooltip).toBeVisible();
            await expect
                .poll(async () => {
                    const tip = (await tooltip.boundingBox())!;
                    const row = (await active.boundingBox())!;

                    return tip.y + tip.height <= row.y || tip.y >= row.y + row.height || tip.x >= row.x + row.width;
                })
                .toBe(true);
        });

        test('tabs into interactive code without overflow', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').last();
            const viewport = block.locator('.kbq-code-block__main');

            await expectHighlighted(block, 1);
            await expect
                .poll(() =>
                    viewport.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)
                )
                .toBe(true);
            await block.locator('.kbq-code-block__actionbar__copy-button').press('Tab');
            await expect(block.locator('code')).toBeFocused();
            const active = block.locator('.kbq-code-block__line_active');

            await expect(active).toHaveText(/const user/);
            await forEachTheme(page, async () => {
                await expect(active).toHaveCSS('outline-style', 'solid');
                await expect(active).toHaveCSS('outline-width', '2px');
            });
        });

        test('tabs through file tabs, actions, scrolling and selection in both directions', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const block = page.getByTestId('lineSelectionFocusOrder');
            const viewport = block.locator('.kbq-code-block__main');
            const code = block.locator('code');
            const copy = block.locator('.kbq-code-block__actionbar__copy-button');
            const lines = code.locator('.kbq-code-block__line');

            await expectHighlighted(block, 1);
            await viewport.evaluate((el) => (el.style.width = '125px'));
            await expect(viewport).toHaveAttribute('tabindex', '0');
            const tab = block.getByRole('tab', { name: 'user.ts' });

            await tab.press('Tab');
            await expect(copy).toBeFocused();
            await page.keyboard.press('Tab');
            await expect(viewport).toBeFocused();
            await page.keyboard.press('Tab');
            await expect(code).toBeFocused();
            await expect(lines.first()).toHaveClass(/_active/);
            await expect(code.locator('.kbq-code-block__line_selected')).toHaveCount(0);
            await page.keyboard.press('ArrowDown');
            await page.keyboard.press('Space');
            await expect(lines.nth(1)).toHaveClass(/_selected/);
            await page.keyboard.press('Shift+Tab');
            await expect(viewport).toBeFocused();
            await expect(code.locator('.kbq-code-block__line_active')).toHaveCount(0);
            await page.keyboard.press('Shift+Tab');
            await expect(copy).toBeFocused();
            await page.keyboard.press('Shift+Tab');
            await expect(tab).toBeFocused();
        });

        test('moves from the clicked line with an arrow without pressing Enter', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();
            const lines = block.locator('.kbq-code-block__line');
            const active = block.locator('.kbq-code-block__line_active');

            await expectHighlighted(block, 1);
            await clickLineNumber(lines.nth(1));
            await page.keyboard.press('ArrowDown');
            await expect(active).toHaveText(/John/);
            await expect(block.locator('.kbq-code-block__line_selected')).toHaveText(/id: 1/);

            await page.keyboard.press('Escape');
            const viewport = block.locator('.kbq-code-block__main');

            await expect(viewport).toBeFocused();
            await expect(viewport).toHaveCSS('outline-style', 'solid');
            await page.keyboard.press('ArrowDown');
            await expect(active).toHaveCount(0);
        });

        test('leaves arrows to scrolling after tabbing away from a clicked line and back', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();
            const viewport = block.locator('.kbq-code-block__main');
            const row = block.locator('.kbq-code-block__line').nth(1);

            await expectHighlighted(block, 1);
            await viewport.evaluate((el) => (el.style.width = '125px'));
            await clickLineNumber(row);
            await page.keyboard.press('Shift+Tab');
            await expect(viewport).not.toBeFocused();
            await page.keyboard.press('Tab');
            await expect(viewport).toBeFocused();
            await page.keyboard.press('Shift+ArrowDown');
            await expect(block.locator('.kbq-code-block__line_selected')).toHaveText(/id: 1/);
            await expect(block.locator('.kbq-code-block__line_active')).toHaveCount(0);
        });

        test('starts at the first line on Enter and keeps the clicked line selected', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();
            const lines = block.locator('.kbq-code-block__line');

            await expectHighlighted(block, 1);
            await clickLineNumber(lines.nth(3));
            await expect(block.locator('.kbq-code-block__main')).toBeFocused();
            await page.keyboard.press('Enter');
            await expect(lines.first()).toHaveClass(/_active/);
            await expect(lines.nth(3)).toHaveClass(/_selected/);
        });

        test('moves focus from the line link to the code viewport and shows only the active row outline', async ({
            page,
            context
        }) => {
            await context.grantPermissions(['clipboard-read', 'clipboard-write']);
            await page.goto('/E2eCodeBlockLineSelection');
            const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();
            const viewport = block.locator('.kbq-code-block__main');
            const row = block.locator('.kbq-code-block__line').first();

            await expectHighlighted(block, 1);
            await row.hover();
            await block.locator('.kbq-code-block__line-link').click();
            await expect(viewport).toBeFocused();
            await page.keyboard.press('Enter');
            await expect(row).toHaveClass(/_active/);
            await expect(row).toHaveCSS('outline-style', 'solid');
            await expect(viewport).toHaveCSS('outline-style', 'none');
        });

        test('preserves horizontal scroll when moving to a shorter row', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');
            const block = getScreenshotTarget(page, 'e2eCodeBlockLineSelection').locator('kbq-code-block').first();
            const viewport = block.locator('.kbq-code-block__main');
            const row = block.locator('.kbq-code-block__line').nth(1);

            await expectHighlighted(block, 1);
            await viewport.evaluate((el) => (el.style.width = '125px'));
            await row.evaluate((el) => (el.style.width = '70px'));
            await viewport.press('Enter');
            await viewport.evaluate((el) => (el.scrollLeft = el.scrollWidth));
            const offset = await viewport.evaluate((el) => el.scrollLeft);

            expect(offset).toBeGreaterThan(70);
            await page.keyboard.press('ArrowDown');
            await expect(row).toHaveClass(/_active/);
            await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBe(offset);
        });

        test('keeps focus while extending a selection and copies the whole range', async ({ page, context }) => {
            await context.grantPermissions(['clipboard-read', 'clipboard-write']);
            await page.goto('/E2eCodeBlockLineSelection');
            const target = getScreenshotTarget(page, 'e2eCodeBlockLineSelection');
            const block = target.locator('kbq-code-block').last();
            const viewport = block.locator('.kbq-code-block__main');
            const selected = block.locator('.kbq-code-block__line_selected');
            const announcer = page.locator('.cdk-live-announcer-element');
            const link = block.locator('.kbq-code-block__line-link');

            await expectHighlighted(target, 2);
            await expect(link).toBeHidden();
            await viewport.evaluate((el) => {
                el.style.width = '149px';
                el.style.height = '70px';
                el.style.overflow = 'auto';
            });
            await viewport.hover();
            await viewport.focus();
            await page.keyboard.press('Enter');
            await page.keyboard.press('Shift+ArrowDown');
            await page.keyboard.press('Shift+ArrowDown');
            await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
            await expect(block.locator('.kbq-code-block__line_active')).toHaveText(/John/);
            await expect(viewport).toBeFocused();
            await expect(selected).toHaveCount(3);
            await expect(link).toBeVisible();
            await expect(link).toHaveAccessibleName('Copy link');
            await expect(announcer).toHaveText(/Line 3.*Marked by author.*John.*Lines selected 3/);
            await page.keyboard.press('Enter');
            await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('#L1-L3');
            await expect(block.locator('.kbq-code-block__line-link .kbq-check_16')).toBeVisible();
            await expect(announcer).toHaveText('Copied');
            await page.keyboard.press('Escape');
            await expect(block.locator('.kbq-code-block__line_active')).toHaveCount(0);
            await expect(link).toBeHidden();
            await expect(selected).toHaveCount(3);
        });

        test('selects without numbers and copies a new line outside a range', async ({ page, context }) => {
            await context.grantPermissions(['clipboard-read', 'clipboard-write']);
            await page.goto('/E2eCodeBlockLineSelection');
            const target = getScreenshotTarget(page, 'e2eCodeBlockLineSelection');
            const block = target.locator('kbq-code-block').last();
            const lines = block.locator('.kbq-code-block__line');
            const selected = block.locator('.kbq-code-block__line_selected');
            const link = block.locator('.kbq-code-block__line-link');

            await expectHighlighted(target, 2);
            const margin = { x: 34, y: 10 };

            await lines.nth(1).click({ position: margin });
            await lines.nth(3).click({ position: margin, modifiers: ['Shift'] });
            await expect(selected).toHaveCount(3);
            await lines.nth(2).hover();
            await link.click();
            await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('#L2-L4');
            await lines.nth(4).hover();
            await link.click();
            await expect(selected).toHaveText(['};']);
            await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('#L5-L5');
        });

        for (const direction of ['ltr', 'rtl']) {
            test(`keeps the line number and link visible after horizontal scrolling in ${direction}`, async ({
                page
            }) => {
                await page.goto('/E2eCodeBlockLineSelection');
                const target = getScreenshotTarget(page, 'e2eCodeBlockLineSelection');
                const block = target.locator('kbq-code-block').first();
                const viewport = block.locator('.kbq-code-block__main');
                const row = block.locator('.kbq-code-block__line').nth(1);

                await expectHighlighted(target, 2);
                await viewport.evaluate((el, dir) => {
                    el.setAttribute('dir', dir);
                    el.style.width = '160px';
                    el.scrollLeft = dir === 'rtl' ? -80 : 80;
                }, direction);
                await expect.poll(() => viewport.evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(0);
                const number = await row.evaluate((el) => {
                    const { x, y, width } = el.getBoundingClientRect();
                    const gutter = getComputedStyle(el, '::before');
                    const scroll = Math.abs(el.closest('.kbq-code-block__main')!.scrollLeft);
                    const offset = scroll + parseFloat(gutter.paddingInlineStart) + parseFloat(gutter.width) / 2;

                    return { x: x + (gutter.direction === 'rtl' ? width - offset : offset), y: y + 10 };
                });

                await page.mouse.click(number.x, number.y);
                await expect(row).toHaveClass(/_selected/);
                await expect(block.locator('.kbq-code-block__line-link')).toBeInViewport();
                await e2eWaitForSettledScrollbars(block);
                await expect(viewport).toHaveScreenshot(`09-line-scroll-${direction}.png`);
            });
        }

        test('lines selected by clicking their numbers, and the hover of a line', async ({ page }) => {
            await page.goto('/E2eCodeBlockLineSelection');

            const target = getScreenshotTarget(page, 'e2eCodeBlockLineSelection');
            const block = target.locator('kbq-code-block').first();
            const lines = block.locator('.kbq-code-block__line');
            const selected = block.locator('.kbq-code-block__line_selected');

            await expectHighlighted(target, 2);
            await e2eWaitForSettledScrollbars(target, 2);

            await lines.nth(0).hover();
            await expect(lines.nth(0)).toHaveCSS('background-image', /linear-gradient/);
            await expect(lines.nth(1)).toHaveCSS('background-image', 'none');

            await clickLineNumber(lines.nth(2));
            await clickLineNumber(lines.nth(4), ['Shift']);
            await expect(selected).toHaveText([/John/, /role/, /};/]);
            await expect(block.locator('.kbq-code-block__line_marked')).toHaveCount(2);
            await expect(block.locator('.kbq-code-block__line-link')).toBeVisible();

            // The stripe spans the two author marks, including the one inside the selection.
            await forEachTheme(page, (theme) => expect(target).toHaveScreenshot(`08-line-selection-${theme}.png`));
        });
    });

    test.describe('E2eCodeBlockSoftWrap', () => {
        test('wrapped lines', async ({ page }) => {
            await page.goto('/E2eCodeBlockSoftWrap');

            const target = getScreenshotTarget(page, 'e2eCodeBlockSoftWrap');

            await expectHighlighted(target, 1);
            await e2eWaitForSettledScrollbars(target, 1);

            await forEachTheme(page, (theme) => expect(target).toHaveScreenshot(`04-soft-wrap-${theme}.png`));
        });
    });

    test.describe('E2eCodeBlockViewAll', () => {
        test('collapsed and expanded', async ({ page }) => {
            await page.goto('/E2eCodeBlockViewAll');

            const target = getScreenshotTarget(page, 'e2eCodeBlockViewAll');

            await e2eWaitForSettledScrollbars(target, 7);

            await forEachTheme(page, (theme) => expect(target).toHaveScreenshot(`05-view-all-${theme}.png`));
        });
    });

    test.describe('E2eCodeBlockScroll', () => {
        test('scrolled content and the scrollbar', async ({ page }) => {
            await page.goto('/E2eCodeBlockScroll');

            const target = getScreenshotTarget(page, 'e2eCodeBlockScroll');
            const scrolledCodeArea = page.getByTestId('e2eCodeBlockWithTabs').locator('.kbq-code-block__main');

            // The scenario scrolls to the end itself, and the test scrolls once more. `KbqCodeBlock.scrollTo`
            // defers until highlighting reports itself done, but the range can still grow past that, so the
            // component's own scroll may rest one pixel short and nothing corrects it. One CSS pixel shifts the
            // whole code area, which at threshold: 0 fails.
            //
            // The remainder is compared with a tolerance, not to zero: `scrollHeight` and
            // `clientHeight` are CSSOM integers while `scrollTop` is a double, so at the true bottom
            // it lands anywhere in (-1, 1). See SCROLLED_TO_BOTTOM_TOLERANCE in notification-center.
            await expect
                .poll(async () =>
                    scrolledCodeArea.evaluate((el) => {
                        el.scrollTo({ top: el.scrollHeight });

                        const range = el.scrollHeight - el.clientHeight;

                        return range > 0 ? range - el.scrollTop : Number.NaN;
                    })
                )
                .toBeLessThanOrEqual(1);

            await e2eWaitForSettledScrollbars(target, 3);

            await forEachTheme(page, (theme) => expect(target).toHaveScreenshot(`06-scroll-${theme}.png`));
        });
    });

    test.describe('E2eCodeBlockActionbarFocus', () => {
        test('actionbar keyboard focus ring', async ({ page }) => {
            await page.goto('/E2eCodeBlockActionbarFocus');

            const target = getScreenshotTarget(page, 'e2eCodeBlockActionbarFocus');
            const plate = page.getByTestId('e2eCodeBlockFocusPlate');
            const plateMain = plate.locator('.kbq-code-block__main');

            await expectHighlighted(target, 1);
            await e2eWaitForSettledScrollbars(target, 1);

            // The copy button is the first tab stop; the code area is the second.
            await page.keyboard.press('Tab');
            await page.keyboard.press('Tab');
            await expect(plateMain).toHaveClass(/cdk-keyboard-focused/);
            await forEachTheme(page, (theme) =>
                expect(target).toHaveScreenshot(`07-actionbar-focus-plate-${theme}.png`)
            );
        });
    });

    test.describe('E2eCodeBlockScrollbarFlash', () => {
        // Scoped to the code content: the header's tab nav bar is a viewport too, but it runs in
        // `hidden` mode and builds no track at all.
        const getTrack = (page: Page, testId: string) =>
            page.getByTestId(testId).locator('.kbq-code-block__main > kbq-scrollbar-track');

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eCodeBlockScrollbarFlash');
        });

        test('reveals the scrollbar once highlighting settles, without the pointer going near it', async ({ page }) => {
            const track = getTrack(page, 'e2eCodeBlockFlashOverflowing');

            await expect(track).toHaveClass(/kbq-scrollbar-track_revealed/);
            await expect(track.locator('.kbq-scrollbar-track__bar')).not.toHaveCount(0);
        });

        test('reveals nothing for a code block that does not scroll', async ({ page }) => {
            await e2eExpectNoScrollbarAfterFlash(
                page.getByTestId('e2eCodeBlockFlashFitting').locator('.kbq-code-block__main'),
                page.getByTestId('e2eCodeBlockFlashOverflowing')
            );
        });
    });
});
