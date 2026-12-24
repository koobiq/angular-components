import { expect, type Locator, type Page, test } from '@playwright/test';

const center = async (locator: Locator) => {
    const { x, y, width, height } = (await locator.boundingBox())!;

    return { x: x + width / 2, y: y + height / 2 };
};

const startDrag = async (page: Page, id: string) => {
    const start = await center(page.getByTestId(id));

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 12, start.y);
};

const crossButton = async (page: Page, cursor: string) => {
    const button = page.getByTestId('button');
    const { x, y } = await center(button);

    await page.mouse.move(x, y);
    await expect(button).toHaveCSS('cursor', cursor);
    await expect.poll(() => button.evaluate((element) => element.matches(':hover'))).toBe(false);
    await expect(page.locator('.kbq-tooltip-panel')).toHaveCount(0);
};

const checkRestored = async (page: Page) => {
    const button = page.getByTestId('button');

    await expect(button).toHaveCSS('cursor', 'pointer');
    await page.mouse.move(10, 350);
    await button.hover();
    await expect(page.locator('.kbq-tooltip_visible')).toBeVisible();
};

test.describe('Pointer interactions', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/E2ePointerInteraction');
        await expect(page.getByTestId('button')).toBeVisible();
    });

    test('keeps a hover popover open while dragging inside it and resumes hiding afterwards', async ({ page }) => {
        await page.clock.install();
        await page.getByTestId('popoverTrigger').hover();
        const list = page.getByTestId('popoverList');

        await expect(list).toBeVisible();
        const { x, y } = await center(page.getByTestId('popoverLast'));

        await startDrag(page, 'popoverFirst');
        await page.mouse.move(x, y + 5, { steps: 4 });
        // Cross the popover's leave delay while capture redirects pointer events to the body.
        await page.clock.runFor(200);
        await expect(list.locator('.kbq-list-selection__drop-indicator')).toBeVisible();
        await page.mouse.up();
        await expect(page.getByTestId('popoverIndex')).toHaveText('2');
        await page.clock.runFor(200);
        await expect(list).toBeVisible();
        await page.mouse.move(10, 350);
        await expect(list).toBeHidden();
    });

    test('keeps the popover mounted when the first move crosses its edge', async ({ page }) => {
        await page.clock.install();
        await page.getByTestId('popoverTrigger').hover();
        await page.getByTestId('popoverFirst').hover();
        await page.mouse.down();
        await page.mouse.move(10, 350);
        await page.clock.runFor(200);
        await expect(page.getByTestId('popoverList')).toBeVisible();
        await page.mouse.up();
        await expect(page.getByTestId('popoverList')).toBeHidden();
    });

    test('does not advertise a connected drop before CDK can accept it', async ({ page }) => {
        const { x, y } = await center(page.getByTestId('target'));

        await page.getByTestId('source').hover();
        await page.mouse.down();
        await page.mouse.move(x, y + 4);
        await expect(page.getByTestId('target')).toHaveCSS('cursor', 'no-drop');
        await expect(page.locator('.kbq-list-selection__drop-indicator')).toHaveCount(0);
        await page.mouse.up();
        await expect(page.locator('.kbq-list-drag-preview')).toHaveCount(0);
        await expect(page.getByTestId('transferred')).toHaveText('false');
    });

    test('keeps connected lists reachable while suppressing unrelated hover', async ({ page }) => {
        await page.evaluate(() => document.body.style.setProperty('cursor', 'pointer', 'important'));
        await startDrag(page, 'source');
        await crossButton(page, 'no-drop');

        const { x, y } = await center(page.getByTestId('target'));

        await page.mouse.move(x, y + 4, { steps: 5 });
        await expect(page.getByTestId('button')).toHaveCSS('cursor', 'grabbing');
        await page.mouse.up();
        await expect(page.getByTestId('transferred')).toHaveText('true');
        await expect(page.locator('body')).toHaveCSS('cursor', 'pointer');
        await expect
            .poll(() => page.evaluate(() => document.body.style.getPropertyPriority('cursor')))
            .toBe('important');
        await checkRestored(page);
    });

    test('preserves mixed sorting while dragging tags across a tooltip', async ({ page }) => {
        await page.evaluate(() => (document.body.style.cursor = 'pointer'));
        await startDrag(page, 'first');
        await crossButton(page, 'grabbing');

        const { x, y } = await center(page.getByTestId('last'));

        await page.mouse.move(x, y);
        await page.mouse.up();
        await expect(page.getByTestId('tagIndex')).toHaveText('2');
        await expect(page.locator('body')).toHaveCSS('cursor', 'pointer');
        await checkRestored(page);
    });

    test('keeps the resize cursor beyond the size limit and restores hover on release', async ({ page }) => {
        await startDrag(page, 'handle');
        await crossButton(page, 'ew-resize');
        await expect(page.getByTestId('panel')).toHaveCSS('width', '240px');
        await page.mouse.up();
        await checkRestored(page);
    });

    test('restores hit testing if the window loses focus before the next move', async ({ page }) => {
        await startDrag(page, 'source');
        const button = page.getByTestId('native');

        await expect(button).toHaveCSS('cursor', 'grabbing');
        await page.evaluate(() => window.dispatchEvent(new Event('blur')));
        await expect(page.locator('body')).not.toHaveClass(/kbq-pointer-capture-pending/);
        await expect(button).toHaveCSS('pointer-events', 'auto');
        await expect(button).toHaveCSS('cursor', 'pointer');
        await page.mouse.up();
        await expect(page.locator('.kbq-list-drag-preview')).toHaveCount(0);

        // A touch drag has no gotpointercapture on the body to clear a stale pending class.
        const hit = await page.getByTestId('first').evaluate(
            (tag, point) => {
                const { x, y } = tag.getBoundingClientRect();
                const touch = (type: string, pageX: number) => {
                    const changedTouches = [{ pageX, pageY: y + 5, target: tag }];
                    const touches = type === 'touchend' ? [] : changedTouches;

                    tag.dispatchEvent(
                        Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
                            touches,
                            targetTouches: touches,
                            changedTouches
                        })
                    );
                };

                touch('touchstart', x + 5);
                touch('touchmove', x + 25);
                const target = document.elementFromPoint(point.x, point.y);
                const cursor = target && getComputedStyle(target).cursor;

                touch('touchend', x + 25);

                return { id: target?.getAttribute('data-testid'), cursor };
            },
            await center(button)
        );

        expect(hit).toEqual({ id: 'native', cursor: 'grabbing' });
    });

    for (const { from, to, cursor } of [
        { from: 'source', to: 'button', cursor: 'no-drop' },
        { from: 'source', to: 'native', cursor: 'no-drop' },
        { from: 'first', to: 'native', cursor: 'grabbing' },
        { from: 'handle', to: 'native', cursor: 'ew-resize' },
        { from: 'source', to: 'first', cursor: 'no-drop' },
        { from: 'first', to: 'target', cursor: 'grabbing' }
    ]) {
        test(`suppresses hover when the first move goes from ${from} to ${to}`, async ({ page }) => {
            const target = page.getByTestId(to);
            const { x, y } = await center(target);
            const background = await target.evaluate((element) => getComputedStyle(element).backgroundColor);

            await page.getByTestId(from).hover();
            await page.mouse.down();
            await page.mouse.move(x, y);
            await expect(target).toHaveCSS('cursor', cursor);
            await expect.poll(() => target.evaluate((element) => element.matches(':hover'))).toBe(false);
            await expect(target).toHaveCSS('background-color', background);
            await expect(page.locator('.kbq-tooltip-panel')).toHaveCount(0);
            await page.mouse.up();
            await page.mouse.move(10, 350);
            await target.hover();
            await expect(target).not.toHaveCSS('background-color', background);
        });
    }
});
