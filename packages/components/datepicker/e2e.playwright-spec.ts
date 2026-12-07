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
            await expect.poll(readSelection).toBe('3,5');
            await page.keyboard.type('01');
            await expect.poll(readSelection).toBe('6,10');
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
});
