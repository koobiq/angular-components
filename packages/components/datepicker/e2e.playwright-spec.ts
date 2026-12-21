import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme } from '../../e2e/utils';

/** Sets `position: fixed` and `top`/`bottom`/`left` on the form field so the trigger lands at a known viewport spot. */
async function pinFormField(page: Page, coords: { top?: number; bottom?: number; left?: number }): Promise<void> {
    await page.evaluate((c) => {
        const formField = document.querySelector<HTMLElement>('[data-testid="e2eFormField"]');

        if (!formField) return;

        formField.style.position = 'fixed';
        if (c.top !== undefined) formField.style.top = `${c.top}px`;
        if (c.bottom !== undefined) formField.style.bottom = `${c.bottom}px`;
        if (c.left !== undefined) formField.style.left = `${c.left}px`;
    }, coords);
}

/**
 * Point-probes the trigger↔panel gap (2px past the trigger's edge, on the side the panel opens toward) and
 * reports whether it resolves to the overlay pane (gap covered by transparent padding, not click-through)
 * and, separately, whether it lands inside real panel content — a probe that only hits the pane and NOT
 * panel content proves the gap is genuinely padding, not just a coincidentally-zero physical gap.
 */
async function probeTriggerPanelGap(
    page: Page,
    triggerSelector: string,
    panelSelector: string,
    edge: 'bottom' | 'top'
): Promise<{ hitsPane: boolean; hitsPanelContent: boolean }> {
    return page.evaluate(
        ({ triggerSelector, panelSelector, edge }) => {
            const trigger = document.querySelector<HTMLElement>(triggerSelector)!.getBoundingClientRect();
            // Near the trigger's start edge, not its horizontal center: the panel is left-aligned to the
            // trigger (originX/overlayX: 'start') and can be much narrower than the trigger itself when the
            // field has no explicit width, so a center probe can miss it entirely.
            const x = Math.round(trigger.left + 8);
            const y = edge === 'bottom' ? Math.round(trigger.bottom + 2) : Math.round(trigger.top - 2);
            const el = document.elementFromPoint(x, y);

            return {
                hitsPane: !!el?.closest('.cdk-overlay-pane'),
                hitsPanelContent: !!el?.closest(panelSelector)
            };
        },
        { triggerSelector, panelSelector, edge }
    );
}

test.describe('KbqDatepickerModule', () => {
    test.describe('E2eDatepickerStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eDatepickerStates');
        const getScreenshotTarget = (locator: Locator) => locator.getByTestId('e2eScreenshotTarget');

        test('states', async ({ page }) => {
            await page.goto('/E2eDatepickerStates');
            await page.getByTestId('e2eDatepickerToggle').click();
            const locator = getComponent(page);

            await expect(getScreenshotTarget(locator)).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getScreenshotTarget(locator)).toHaveScreenshot('01-dark.png');
        });
    });

    test.describe('E2eDatepickerReadonly', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eDatepickerReadonly');

        test('readonly', async ({ page }) => {
            await page.goto('/E2eDatepickerReadonly');

            const input = page.getByTestId('e2eDatepickerReadonlyInput');

            // Typing and the toggle must not change the value or open the calendar.
            await input.click();
            await page.keyboard.type('11122024');
            await expect(input).toHaveValue('09.11.2025');

            await page.getByTestId('e2eDatepickerReadonlyToggle').click();
            await expect(page.locator('.kbq-datepicker__content')).toHaveCount(0);
            await expect(input).toHaveValue('09.11.2025');

            // The click above focused the input: blur it so the shot shows the unfocused readonly state.
            await input.evaluate((element: HTMLInputElement) => element.blur());

            // The pointer rests over the toggle after the click: park it off the scenario before the shot.
            await page.mouse.move(page.viewportSize()!.width - 1, page.viewportSize()!.height - 1);

            const screenshotTarget = getComponent(page).getByTestId('e2eScreenshotTarget');

            await expect(screenshotTarget).toHaveScreenshot('02-light.png');
            await e2eEnableDarkTheme(page);
            await expect(screenshotTarget).toHaveScreenshot('02-dark.png');
        });
    });

    test.describe('a value wider than the field', () => {
        const readState = (input: Locator) =>
            input.evaluate((element: HTMLInputElement) => ({
                value: element.value,
                selection: [element.selectionStart, element.selectionEnd].join(','),
                scrollLeft: element.scrollLeft,
                overflowing: element.scrollWidth > element.clientWidth
            }));

        test('scrolls back to the part the caret returns to', async ({ page }) => {
            await page.goto('/E2eDatepickerPositioning');

            // Squeezed until `dd.MM.yyyy` no longer fits, the state a narrower system font or an extra
            // suffix in the field puts it in. Only then does the field have an offset to get stuck at.
            await page.getByTestId('e2eFormField').evaluate((formField: HTMLElement) => {
                formField.style.width = '96px';
            });

            const input = page.locator('input.kbq-datepicker');
            const readSelection = async () => (await readState(input)).selection;

            await input.click();
            await page.keyboard.press('Control+a');
            // Typing is what scrolls the field: the browser follows the caret to the end of the value. Each
            // part goes in once the input has parsed the previous one and selected the next, since keys that
            // outrun those timers are the unit specs' concern, not this test's.
            await page.keyboard.type('24');
            await expect.poll(readSelection).toBe('2,2');
            await page.keyboard.type('01');
            await expect.poll(readSelection).toBe('5,5');
            await page.keyboard.type('2024');

            // Without an overflow, and without the field actually being scrolled away from the start,
            // the assertion below would hold for a field that never moved.
            await expect
                .poll(async () => {
                    const { value, selection, overflowing, scrollLeft } = await readState(input);

                    return { value, selection, overflowing, scrolled: scrollLeft > 0 };
                })
                .toEqual({ value: '24.01.2024', selection: '6,10', overflowing: true, scrolled: true });

            // Back through the month and onto the day, which the field is currently scrolled past.
            await page.keyboard.press('ArrowLeft');
            await expect.poll(readSelection).toBe('3,5');
            await page.keyboard.press('ArrowLeft');

            await expect
                .poll(async () => {
                    const { selection, scrollLeft } = await readState(input);

                    return { selection, scrollLeft };
                })
                .toEqual({ selection: '0,2', scrollLeft: 0 });
        });
    });

    test.describe('input mask focusedOnly and caret guard', () => {
        test('shows template only while focused, clamps clicks in the placeholder tail, and normalizes cut/paste', async ({
            page
        }) => {
            await page.goto('/E2eDatepickerPositioning');

            const input = page.locator('input.kbq-datepicker');

            await input.click();
            await page.keyboard.press('Control+a');
            await page.keyboard.press('Backspace');

            await expect(input).toHaveValue('дд.мм.гггг');

            // Clicking past the placeholder tail clamps the caret back to 0.
            const box = await input.boundingBox();

            expect(box).not.toBeNull();
            await page.mouse.click(box!.x + box!.width - 6, box!.y + box!.height / 2);

            await expect
                .poll(() => input.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]))
                .toEqual([0, 0]);

            // Typing partial date shows clean prefix + template tail; clicking into the tail clamps to cleanLength.
            await page.keyboard.type('240', { delay: 30 });
            await expect(input).toHaveValue('24.0м.гггг');

            await page.mouse.click(box!.x + box!.width - 6, box!.y + box!.height / 2);
            await expect
                .poll(() => input.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]))
                .toEqual([4, 4]);

            // Blurring strips the placeholder tail; refocusing restores it.
            await input.blur();
            await expect(input).toHaveValue('24.0');

            await input.focus();
            await expect(input).toHaveValue('24.0м.гггг');

            // Complete the date, then select all and clear to empty unfocused value.
            await page.keyboard.press('Control+a');
            await page.keyboard.press('Backspace');
            await input.blur();
            await expect(input).toHaveValue('');
        });
    });

    test.describe('trigger↔panel gap is not click-through', () => {
        // The overlay's origin is the form-field's connection container (KbqFormField.getConnectedOverlayOrigin()),
        // not the raw <input>, so that's what "trigger" means for the gap probe here.
        const triggerSelector = '[data-testid="e2eFormField"] .kbq-form-field__container';
        const panelSelector = '.kbq-datepicker__content';

        test('below: the gap is covered by the pane, not real panel content', async ({ page }) => {
            await page.goto('/E2eDatepickerPositioning');
            // Pin near the top so the datepicker opens straight below the trigger.
            await pinFormField(page, { top: 60, left: 20 });

            await page.getByTestId('e2eDatepickerToggle').click();
            await page.locator(panelSelector).waitFor();

            // A point 2px below the trigger's bottom edge — the former physical dead gap.
            // It must now resolve to the overlay pane (which covers it via transparent padding) but NOT to
            // real panel content, so it can no longer be clicked through onto the content beneath the panel
            // AND this can't pass merely because offsetY:0 collapsed the gap to nothing (no padding at all).
            await expect
                .poll(() => probeTriggerPanelGap(page, triggerSelector, panelSelector, 'bottom'))
                .toEqual({ hitsPane: true, hitsPanelContent: false });
        });

        test('above (flipped): the gap is covered by the pane, not real panel content', async ({ page }) => {
            await page.goto('/E2eDatepickerPositioning');
            // Not enough room below the trigger to fit the calendar, so it flips above.
            await pinFormField(page, { bottom: 40, left: 20 });

            await page.getByTestId('e2eDatepickerToggle').click();
            await page.locator(panelSelector).waitFor();

            // Polled first: it holds only once the pane is in place, while the boxes below would also pass for a
            // pane not positioned yet.
            await expect
                .poll(() => probeTriggerPanelGap(page, triggerSelector, panelSelector, 'top'))
                .toEqual({ hitsPane: true, hitsPanelContent: false });

            // Sanity check the flip actually happened, otherwise this would silently re-test "below".
            const triggerBox = await page.locator(triggerSelector).boundingBox();
            const panelBox = await page.locator('.cdk-overlay-pane').boundingBox();

            expect(triggerBox).not.toBeNull();
            expect(panelBox).not.toBeNull();
            expect(panelBox!.y + panelBox!.height).toBeLessThanOrEqual(triggerBox!.y + 2);
        });
    });

    test.describe('month select stays reachable when the viewport is short', () => {
        const monthButton = (page: Page) =>
            page.locator('.kbq-calendar-header__select-group kbq-select button').first();
        const monthContent = (page: Page) => page.locator('.kbq-calendar-select-panel .kbq-select__content');
        const monthPane = (page: Page) =>
            page.locator('.cdk-overlay-pane').filter({ has: page.locator('.kbq-calendar-select-panel') });
        const monthOptions = (page: Page) => page.locator('.kbq-calendar-select-panel kbq-option');

        /** The stylesheet cap is twelve 32px rows. The viewport cap must not replace it with an inline value. */
        const monthListCap = 12 * 32;

        async function openMonthSelect(page: Page): Promise<void> {
            await page.getByTestId('e2eDatepickerToggle').click();
            await page.locator('.kbq-datepicker__content').waitFor();
            await monthButton(page).click();
            await monthContent(page).waitFor();
        }

        async function expectInsideViewport(locator: Locator, viewportHeight: number): Promise<void> {
            await expect
                .poll(async () => {
                    const box = await locator.boundingBox();

                    if (!box) return false;

                    return box.y >= -1 && box.y + box.height <= viewportHeight + 1;
                })
                .toBe(true);
        }

        async function selectLastMonth(page: Page): Promise<void> {
            const lastMonth = monthOptions(page).last();

            await lastMonth.scrollIntoViewIfNeeded();
            await expectInsideViewport(lastMonth, page.viewportSize()!.height);
            await lastMonth.click();
            await expect(page.locator('.kbq-calendar-select-panel')).toHaveCount(0);

            await monthButton(page).click();
            await expect(monthOptions(page).last()).toHaveClass(/kbq-selected/);
        }

        test('scrolls the months that do not fit beside the trigger and selects the last one', async ({ page }) => {
            // Shorter than the suite viewport, with the field near the middle, so the month button has
            // less than the 12×32px cap on both sides, as on a zoomed screen.
            await page.setViewportSize({ width: 900, height: 560 });
            await page.goto('/E2eDatepickerPositioning');
            await pinFormField(page, { top: 200, left: 20 });
            await openMonthSelect(page);

            const content = monthContent(page);

            await expectInsideViewport(monthPane(page), page.viewportSize()!.height);
            await expect
                .poll(() => content.evaluate((element) => parseFloat(getComputedStyle(element).maxHeight)))
                .toBe(monthListCap);
            await expect
                .poll(() => content.evaluate((element) => element.scrollHeight > element.clientHeight + 1))
                .toBe(true);

            await selectLastMonth(page);
        });

        test('selects the last month from the keyboard', async ({ page }) => {
            await page.setViewportSize({ width: 900, height: 560 });
            await page.goto('/E2eDatepickerPositioning');
            await pinFormField(page, { top: 200, left: 20 });
            await openMonthSelect(page);

            await page.keyboard.press('End');
            await page.keyboard.press('Enter');
            await expect(page.locator('.kbq-calendar-select-panel')).toHaveCount(0);

            await monthButton(page).click();
            await expect(monthOptions(page).last()).toHaveClass(/kbq-selected/);
        });

        test('scrolls when the viewport is shorter than the list cap', async ({ page }) => {
            // The viewport is shorter than the 12×32px list cap, so the pane has to shrink the list.
            await page.setViewportSize({ width: 900, height: 340 });
            await page.goto('/E2eDatepickerPositioning');
            await pinFormField(page, { top: 8, left: 20 });
            await openMonthSelect(page);

            const content = monthContent(page);

            await expectInsideViewport(monthPane(page), 340);
            await expect
                .poll(() => content.evaluate((element) => parseFloat(getComputedStyle(element).maxHeight)))
                .toBe(monthListCap);
            await expect
                .poll(() => content.evaluate((element) => element.scrollHeight > element.clientHeight + 1))
                .toBe(true);

            await selectLastMonth(page);
        });

        test('opens upward near the bottom edge and still reaches the last month', async ({ page }) => {
            // The month button sits at the top of the calendar, so pinning the field does not put it
            // on the bottom edge. Park the select there after the calendar is open.
            await page.setViewportSize({ width: 900, height: 380 });
            await page.goto('/E2eDatepickerPositioning');
            await pinFormField(page, { top: 20, left: 20 });
            await page.getByTestId('e2eDatepickerToggle').click();
            await page.locator('.kbq-datepicker__content').waitFor();
            await page.evaluate(() => {
                const select = document.querySelector<HTMLElement>('.kbq-calendar-header__select-group kbq-select');

                if (!select) return;

                // A transformed overlay ancestor would make `fixed` relative to itself.
                let ancestor = select.parentElement;

                while (ancestor && ancestor !== document.body) {
                    ancestor.style.transform = 'none';
                    ancestor = ancestor.parentElement;
                }

                select.style.position = 'fixed';
                select.style.top = 'auto';
                select.style.bottom = '4px';
                select.style.left = '20px';
            });
            await monthButton(page).click();
            await monthContent(page).waitFor();

            await expect
                .poll(async () => {
                    const trigger = await monthButton(page).boundingBox();
                    const pane = await monthPane(page).boundingBox();

                    if (!trigger || !pane) return false;

                    return pane.y + pane.height <= trigger.y + 2 && trigger.y > 200;
                })
                .toBe(true);
            await expectInsideViewport(monthPane(page), 380);
            await expect
                .poll(() => monthContent(page).evaluate((element) => parseFloat(getComputedStyle(element).maxHeight)))
                .toBe(monthListCap);
            await expect
                .poll(() => monthContent(page).evaluate((element) => element.scrollHeight > element.clientHeight + 1))
                .toBe(true);

            await selectLastMonth(page);
        });

        test('grows the list back when the viewport gets taller', async ({ page }) => {
            await page.setViewportSize({ width: 900, height: 560 });
            await page.goto('/E2eDatepickerPositioning');
            await pinFormField(page, { top: 200, left: 20 });
            await openMonthSelect(page);

            const content = monthContent(page);

            await expect
                .poll(() => content.evaluate((element) => element.scrollHeight > element.clientHeight + 1))
                .toBe(true);

            await page.setViewportSize({ width: 900, height: 900 });

            await expect
                .poll(() => content.evaluate((element) => parseFloat(getComputedStyle(element).maxHeight)))
                .toBe(monthListCap);
            await expect
                .poll(() => content.evaluate((element) => element.scrollHeight > element.clientHeight + 1))
                .toBe(false);
        });

        test('recomputes the cap when the page scrolls the open month list', async ({ page }) => {
            // The field stays in normal flow. A fixed field would not move, and the cap would have no
            // reason to change. It sits low enough that the open list is shorter than twelve rows.
            await page.setViewportSize({ width: 900, height: 560 });
            await page.goto('/E2eDatepickerPositioning');
            await page.evaluate(() => {
                document.body.style.minHeight = '2400px';

                const field = document.querySelector<HTMLElement>('[data-testid="e2eFormField"]');

                if (!field) return;

                field.style.marginTop = '200px';
            });
            await openMonthSelect(page);

            const pane = monthPane(page);

            await expect.poll(() => pane.evaluate((element) => element.style.maxHeight)).not.toBe('');

            const capped = await pane.evaluate((element) => element.style.maxHeight);

            await expectInsideViewport(pane, 560);
            await page.evaluate(() => window.scrollBy(0, 160));

            await expect.poll(() => pane.evaluate((element) => element.style.maxHeight)).not.toBe(capped);
            await expectInsideViewport(pane, 560);
            await monthOptions(page).first().scrollIntoViewIfNeeded();
            await expectInsideViewport(monthOptions(page).first(), 560);
        });

        test('shows every month without scrolling when the cap fits', async ({ page }) => {
            await page.setViewportSize({ width: 900, height: 900 });
            await page.goto('/E2eDatepickerPositioning');
            await pinFormField(page, { top: 20, left: 20 });
            await openMonthSelect(page);

            const content = monthContent(page);

            await expect
                .poll(() => content.evaluate((element) => parseFloat(getComputedStyle(element).maxHeight)))
                .toBe(monthListCap);
            await expect(monthOptions(page)).toHaveCount(12);
            await expect
                .poll(() => content.evaluate((element) => element.scrollHeight > element.clientHeight + 1))
                .toBe(false);
        });
    });
});
