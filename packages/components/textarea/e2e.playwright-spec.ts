import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme } from '../../e2e/utils';

const getHeight = async (locator: Locator): Promise<number> => {
    await expect(locator).toBeVisible();
    const box = await locator.boundingBox();

    expect(box).not.toBeNull();

    return box!.height;
};

const pasteFromClipboard = async (page: Page, textarea: Locator, text: string) => {
    await page.evaluate((t) => navigator.clipboard.writeText(t), text);
    await textarea.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('ControlOrMeta+v');
};

/** The height once it holds across two frames, or `null` while it is still changing. */
const heldHeight = (textarea: Locator): Promise<number | null> =>
    textarea.evaluate(
        (el) =>
            new Promise<number | null>((resolve) => {
                const first = el.getBoundingClientRect().height;

                requestAnimationFrame(() =>
                    requestAnimationFrame(() => {
                        const second = el.getBoundingClientRect().height;

                        resolve(second === first ? second : null);
                    })
                );
            })
    );

// The height is set by `grow()`, a task or more after the value changes, so a read straight after a paste can
// still return the height of the previous text. Waiting for it to hold rather than to change also measures a
// paste that leaves it as it was.
const pasteAndMeasure = async (page: Page, textarea: Locator, text: string): Promise<number> => {
    await pasteFromClipboard(page, textarea, text);
    await expect(textarea).toHaveValue(text);
    await expect.poll(() => heldHeight(textarea)).not.toBeNull();

    return getHeight(textarea);
};

// The initial value overflows the two rows of a bare textarea until `grow()` has measured it.
const expectInitialValueGrown = (textarea: Locator) =>
    expect
        .poll(() =>
            textarea.evaluate((el: HTMLTextAreaElement) => el.value !== '' && el.scrollHeight <= el.clientHeight)
        )
        .toBe(true);

/** How many rows fit between the top and the bottom padding. */
const visibleRows = (textarea: Locator): Promise<number> =>
    textarea.evaluate((el: HTMLTextAreaElement) => {
        const { lineHeight, paddingTop, paddingBottom } = getComputedStyle(el);

        return (el.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)) / parseFloat(lineHeight);
    });

const MAX_ROW_LIMIT_REACHED = 'kbq-textarea_max-row-limit-reached';

test.describe('KbqTextareaModule', () => {
    test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

    test.describe('states', () => {
        const states = [
            { name: '01-default', scenario: 'E2eTextareaDefault', testId: 'e2eTextareaDefault' },
            { name: '02-validation', scenario: 'E2eTextareaValidation', testId: 'e2eTextareaValidation' },
            { name: '03-disabled', scenario: 'E2eTextareaDisabled', testId: 'e2eTextareaDisabled' },
            { name: '04-readonly', scenario: 'E2eTextareaReadonly', testId: 'e2eTextareaReadonly' },
            { name: '05-height', scenario: 'E2eTextareaHeight', testId: 'e2eTextareaHeight' }
        ];

        for (const { name, scenario, testId } of states) {
            test(name, async ({ page }) => {
                await page.goto(`/${scenario}`);
                const component = page.getByTestId(testId);

                await expect(component).toHaveScreenshot(`${name}-light.png`);
                await e2eEnableDarkTheme(page);
                await expect(component).toHaveScreenshot(`${name}-dark.png`);
            });
        }
    });

    test.describe('E2eTextareaDefault', () => {
        test('should fit three rows in a resizable textarea', async ({ page }) => {
            await page.goto('/E2eTextareaDefault');
            const textarea = page.getByTestId('resizable_textarea');

            await expect(textarea).toBeVisible();
            // Read once: the height comes from the stylesheet and does not change after the first render.
            const rows = await visibleRows(textarea);

            expect(rows).toBe(3);
        });

        test('should keep the default arrow cursor on scrollbar parts instead of inheriting the textarea text cursor', async ({
            page
        }) => {
            await page.goto('/E2eTextareaDefault');
            const textarea = page.getByTestId('resizable_textarea');

            await textarea.fill('line1\nline2\nline3\nline4\nline5\nline6\nline7\nline8');
            await expect
                .poll(() =>
                    textarea.evaluate((el: HTMLTextAreaElement) => ({
                        overflowsY: el.scrollHeight > el.clientHeight,
                        overflowY: getComputedStyle(el).overflowY,
                        scrollbarWidth: getComputedStyle(el, '::-webkit-scrollbar').width
                    }))
                )
                .toEqual({ overflowsY: true, overflowY: 'auto', scrollbarWidth: '14px' });

            const readCursors = () =>
                textarea.evaluate((el) => ({
                    host: getComputedStyle(el).cursor,
                    scrollbar: getComputedStyle(el, '::-webkit-scrollbar').cursor,
                    track: getComputedStyle(el, '::-webkit-scrollbar-track').cursor,
                    thumb: getComputedStyle(el, '::-webkit-scrollbar-thumb').cursor,
                    corner: getComputedStyle(el, '::-webkit-scrollbar-corner').cursor
                }));

            const expected = {
                host: 'text',
                scrollbar: 'default',
                track: 'default',
                thumb: 'default',
                corner: 'default'
            };

            const box = (await textarea.boundingBox())!;
            const scrollbarX = box.x + box.width - 7;
            const scrollbarY = box.y + box.height / 2;

            await page.mouse.move(scrollbarX, scrollbarY);
            const hoveredCursors = await readCursors();

            expect(hoveredCursors).toEqual(expected);

            await page.mouse.down();

            try {
                const activeCursors = await readCursors();

                expect(activeCursors).toEqual(expected);
            } finally {
                await page.mouse.up();
            }
        });
    });

    test.describe('E2eTextareaGrowBehavior', () => {
        const getTextarea = (page: Page): Locator => page.getByTestId('grow_textarea');

        test('should grow initially when ngModel has multiple lines', async ({ page }) => {
            await page.goto('/E2eTextareaGrowBehavior');

            await expect.poll(() => getHeight(getTextarea(page))).toBeGreaterThan(50);
        });

        test('should grow when content gets longer', async ({ page }) => {
            await page.goto('/E2eTextareaGrowBehavior');
            const textarea = getTextarea(page);

            await expectInitialValueGrown(textarea);
            const shortHeight = await pasteAndMeasure(page, textarea, 'test\ntest');
            const longHeight = await pasteAndMeasure(page, textarea, 'test\ntest\ntest\ntest\ntest\ntest');

            expect(longHeight).toBeGreaterThan(shortHeight);
        });

        test('should shrink when content gets shorter', async ({ page }) => {
            await page.goto('/E2eTextareaGrowBehavior');
            const textarea = getTextarea(page);

            await expectInitialValueGrown(textarea);
            const longHeight = await pasteAndMeasure(page, textarea, 'test\ntest\ntest\ntest\ntest\ntest');
            const shortHeight = await pasteAndMeasure(page, textarea, 'test\ntest');

            expect(shortHeight).toBeLessThan(longHeight);
        });
    });

    test.describe('E2eTextareaGrowMaxRows', () => {
        const getTextarea = (page: Page): Locator => page.getByTestId('grow-max-rows_textarea');

        test('should grow initially when ngModel has multiple lines', async ({ page }) => {
            await page.goto('/E2eTextareaGrowMaxRows');

            await expect.poll(() => getHeight(getTextarea(page))).toBeGreaterThan(50);
        });

        test('should grow to maxRows height when pasting text exceeding maxRows', async ({ page }) => {
            await page.goto('/E2eTextareaGrowMaxRows');
            const textarea = getTextarea(page);

            await expectInitialValueGrown(textarea);
            const shortHeight = await getHeight(textarea);

            await pasteFromClipboard(
                page,
                textarea,
                'line1\nline2\nline3\nline4\nline5\nline6\nline7\nline8\nline9\nline10'
            );
            await expect(textarea).toContainClass(MAX_ROW_LIMIT_REACHED);
            await expect.poll(() => getHeight(textarea)).toBeGreaterThan(shortHeight);
        });

        test('should not grow beyond maxRows height', async ({ page }) => {
            await page.goto('/E2eTextareaGrowMaxRows');
            const textarea = getTextarea(page);

            await pasteFromClipboard(page, textarea, 'line1\nline2\nline3\nline4\nline5');
            await expect(textarea).toContainClass(MAX_ROW_LIMIT_REACHED);
            const atMaxRowsHeight = await getHeight(textarea);

            // Below the limit and back: the class returning is what proves the longer text has been measured, since
            // the height it is expected to keep is the one it already has.
            await pasteFromClipboard(page, textarea, 'line1\nline2\nline3');
            await expect(textarea).not.toContainClass(MAX_ROW_LIMIT_REACHED);

            await pasteFromClipboard(
                page,
                textarea,
                'line1\nline2\nline3\nline4\nline5\nline6\nline7\nline8\nline9\nline10'
            );
            await expect(textarea).toContainClass(MAX_ROW_LIMIT_REACHED);
            await expect.poll(() => getHeight(textarea)).toBe(atMaxRowsHeight);
        });

        test('should show whole rows once maxRows is reached', async ({ page }) => {
            await page.goto('/E2eTextareaGrowMaxRows');
            const textarea = getTextarea(page);

            await pasteFromClipboard(
                page,
                textarea,
                'line1\nline2\nline3\nline4\nline5\nline6\nline7\nline8\nline9\nline10'
            );
            await expect(textarea).toContainClass(MAX_ROW_LIMIT_REACHED);
            await expect.poll(() => visibleRows(textarea)).toBe(5);
        });
    });

    test.describe('E2eTextareaScrollOnFocus', () => {
        test('should not scroll the page when focusing a kbqTextarea', async ({ page }) => {
            await page.goto('/E2eTextareaScrollOnFocus');
            const textarea = page.getByTestId('scroll_textarea');

            // Bring the textarea into view first — natural focus on an off-screen
            // element legitimately scrolls via the browser's scroll-to-element behavior.
            // The assertions below target component-induced scroll, not that.
            await textarea.scrollIntoViewIfNeeded();
            await expect(textarea).toBeVisible();

            const scrollYBefore = await page.evaluate(() => window.scrollY);

            // Trigger focus the way a user does.
            await textarea.click();
            await expect(textarea).toBeFocused();

            // Sampled two frames later, once whatever the component does in response to the focus has rendered.
            const scrollPositions = (): Promise<{ page: number; textarea: number }> =>
                textarea.evaluate(
                    (el: HTMLTextAreaElement) =>
                        new Promise<{ page: number; textarea: number }>((resolve) =>
                            requestAnimationFrame(() =>
                                requestAnimationFrame(() => resolve({ page: window.scrollY, textarea: el.scrollTop }))
                            )
                        )
                );

            // Read once: the positions are meant not to change, so a poll would pass on its first sample.
            const scrolled = await scrollPositions();

            expect(scrolled).toEqual({ page: scrollYBefore, textarea: 0 });
        });
    });
});
