import { END, ENTER, ESCAPE, HOME, LEFT_ARROW, RIGHT_ARROW, TAB, UP_ARROW } from '@angular/cdk/keycodes';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme } from '../../e2e/utils';

// Playwright sends native keyboard input by key name.
const keyName = {
    [TAB]: 'Tab',
    [RIGHT_ARROW]: 'ArrowRight',
    [LEFT_ARROW]: 'ArrowLeft',
    [UP_ARROW]: 'ArrowUp',
    [END]: 'End',
    [HOME]: 'Home',
    [ENTER]: 'Enter',
    [ESCAPE]: 'Escape'
};

const cursorAt = (page: Page, point: { x: number; y: number }) =>
    page.evaluate(({ x, y }) => {
        let target = document.elementFromPoint(x, y);

        while (target?.shadowRoot) {
            const inner = target.shadowRoot.elementFromPoint(x, y);

            if (!inner || inner === target) break;
            target = inner;
        }

        return target && getComputedStyle(target).cursor;
    }, point);

test.describe('Slider appearance', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/E2eSliderStateAndStyle');
        await page.mouse.move(1100, 700);
    });

    const capture = async (page: Page, target: Locator, name: string) => {
        await expect(target).toHaveScreenshot(`${name}-light.png`);
        await e2eEnableDarkTheme(page);
        await expect(target).toHaveScreenshot(`${name}-dark.png`);
    };

    for (const [number, group] of [
        ['01', 'states'],
        ['02', 'input'],
        ['03', 'fill'],
        ['04', 'marks-and-thumbs'],
        ['07', 'form-fields']
    ] as const) {
        test(group, async ({ page }) => {
            const target = page.getByTestId(group).getByTestId('e2eScreenshotTarget');

            await expect(target).toHaveCSS('display', 'inline-grid');
            await capture(page, target, `${number}-${group}`);
        });
    }

    test('direction', async ({ page }) => {
        const target = page.getByTestId('direction').getByTestId('e2eScreenshotTarget');
        const rtlThumb = target.locator('[dir="rtl"] .kbq-slider__thumb');

        await expect(rtlThumb).toHaveCSS('--kbq-slider-position', '70%');
        await capture(page, target, '05-direction');
    });

    test('focus-and-tooltip', async ({ page }) => {
        const target = page.getByTestId('focus-and-tooltip').getByTestId('e2eScreenshotTarget');
        const thumbs = target.getByRole('slider');

        await target.scrollIntoViewIfNeeded();
        await thumbs.first().focus();
        await page.keyboard.press(keyName[TAB]);
        await expect(thumbs.last()).toBeFocused();
        await expect(page.locator('.kbq-slider__tooltip')).toBeVisible();
        await capture(page, target, '06-focus-and-tooltip');
    });

    test('mark-layouts', async ({ page }) => {
        const target = page.getByTestId('mark-layouts').getByTestId('e2eScreenshotTarget');
        const fields = target.locator('kbq-input-slider .kbq-form-field__container');

        await expect(fields).toHaveCount(3);
        const [single, start, end] = await fields.evaluateAll((elements) =>
            elements.map((element) => {
                const { borderTopLeftRadius, borderTopRightRadius, borderBottomRightRadius, borderBottomLeftRadius } =
                    getComputedStyle(element);

                return [borderTopLeftRadius, borderTopRightRadius, borderBottomRightRadius, borderBottomLeftRadius];
            })
        );

        expect(start).toEqual(['0px', single[1], single[2], '0px']);
        expect(end).toEqual([single[0], '0px', '0px', single[3]]);
        await capture(page, target, '08-mark-layouts');
    });

    test('hovered thumb', async ({ page }) => {
        const target = page.getByTestId('pointer-states').getByTestId('e2eScreenshotTarget');

        await target.scrollIntoViewIfNeeded();
        await target.getByRole('slider').hover();
        await expect(page.locator('.kbq-slider__tooltip')).toBeVisible();
        await capture(page, target, '09-hovered-thumb');
    });

    test('dragged thumb', async ({ page }) => {
        const target = page.getByTestId('pointer-states').getByTestId('e2eScreenshotTarget');
        const slider = target.locator('kbq-slider');
        const thumb = slider.getByRole('slider');

        await target.scrollIntoViewIfNeeded();
        await thumb.hover();
        const area = (await thumb.boundingBox())!;

        await page.mouse.down();

        try {
            await page.mouse.move(area.x + area.width / 2 + 40, area.y + area.height / 2);
            await expect(slider).toHaveClass(/\bkbq-slider_dragging\b/);
            await expect(thumb).not.toHaveAttribute('aria-valuenow', '30');
            await expect(page.locator('.kbq-slider__tooltip')).toBeVisible();
            await capture(page, target, '10-dragged-thumb');
        } finally {
            await page.mouse.up();
        }
    });
});

test.describe('Slider interactions', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/E2eSliderInteraction');
    });

    test('shows the tooltip when hovering the thumb', async ({ page }) => {
        await page.getByTestId('single').getByRole('slider').hover();
        await expect(page.locator('.kbq-slider__tooltip')).toBeVisible();
    });

    test('keeps the tooltip visible while the pointer is over it', async ({ page }) => {
        const thumb = page.getByTestId('single').getByRole('slider');
        const tooltip = page.locator('.kbq-slider__tooltip');

        await thumb.hover();
        await expect(tooltip).toBeVisible();
        await page.clock.install();
        const box = (await tooltip.boundingBox())!;

        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.clock.runFor(200);
        await expect(tooltip).toBeVisible();
        await page.mouse.move(1100, 700);
        await expect(tooltip).toBeHidden();
    });

    test('dismisses the hovered tooltip before its modal when focus is elsewhere', async ({ page }) => {
        await page.getByRole('button', { name: 'Open slider dialog' }).click();
        const dialog = page.getByRole('dialog');
        const field = dialog.getByRole('textbox', { name: 'Other field' });
        const thumb = page.getByTestId('modal-slider').getByRole('slider');
        const tooltip = page.locator('.kbq-slider__tooltip');

        await field.focus();
        await thumb.hover();
        await expect(tooltip).toBeVisible();
        await page.keyboard.press(keyName[ESCAPE]);
        await expect(tooltip).toBeHidden();
        await expect(dialog).toBeVisible();
        await expect(field).toBeFocused();
        await page.keyboard.press(keyName[ESCAPE]);
        await expect(dialog).toBeHidden();
    });

    test('disables pointer transitions before Tab focuses the thumb', async ({ page }) => {
        const slider = page.getByTestId('coincident');

        await page.getByRole('button', { name: 'Swap', exact: true }).click();
        await expect(slider).toHaveClass(/kbq-slider_pointer-motion/);
        await slider.evaluate((host) => {
            host.addEventListener(
                'focusin',
                () => {
                    host.dataset['pointerMotionAtFocus'] = String(host.classList.contains('kbq-slider_pointer-motion'));
                },
                { once: true }
            );
        });
        await page.keyboard.press(keyName[TAB]);

        await expect(slider.getByRole('slider').first()).toBeFocused();
        await expect(slider).toHaveAttribute('data-pointer-motion-at-focus', 'false');
    });

    test('keeps a focused range tooltip when hovering the other thumb', async ({ page }) => {
        const range = page.getByTestId('range-tooltip');
        const lower = range.getByRole('slider').first();
        const upper = range.getByRole('slider').last();
        const tooltip = page.locator('.kbq-slider__tooltip:visible');

        await lower.focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press(keyName[TAB]);
        await expect(lower).toBeFocused();
        await expect(tooltip).toHaveText('25');
        await upper.hover();
        await page.mouse.move(0, 0);
        await expect(tooltip).toHaveText('25');
        await upper.hover();
        await expect(tooltip).toHaveText('75');
        await page.mouse.move(0, 0);
        await expect(tooltip).toHaveText('25');
        await expect(lower).toBeFocused();
    });

    test('skips repeated pointer-motion class writes for unrelated keyboard input', async ({ page }) => {
        const button = page.getByRole('button', { name: 'Swap', exact: true });
        const slider = page.getByTestId('coincident');

        await button.click();
        await button.press('a');
        await expect(slider).not.toHaveClass(/kbq-slider_pointer-motion/);
        await slider.evaluate((host) => {
            new MutationObserver((records) => {
                host.dataset['classWrites'] = String(records.length);
            }).observe(host, { attributes: true, attributeFilter: ['class'] });
        });
        await button.press('b');
        await button.press('c');
        await expect(slider).not.toHaveAttribute('data-class-writes', /.+/);
    });

    test('supports track clicks and one commit for keyboard repeat', async ({ page }) => {
        const slider = page.getByTestId('single');
        const input = slider.getByRole('slider');

        await slider.click({ position: { x: 300, y: 16 } });
        await expect(input).toHaveAttribute('aria-valuenow', '77');
        await expect(page.getByTestId('commits')).toHaveText('1');
        await input.focus();
        await page.keyboard.down(keyName[RIGHT_ARROW]);
        await page.keyboard.down(keyName[RIGHT_ARROW]);
        await page.keyboard.down(keyName[RIGHT_ARROW]);
        await expect(input).toHaveAttribute('aria-valuenow', '80');
        await expect(page.getByTestId('commits')).toHaveText('1');
        await page.keyboard.up(keyName[RIGHT_ARROW]);
        await expect(page.getByTestId('commits')).toHaveText('2');
    });

    for (const [id, limit] of [
        ['stepped-marks', '100'],
        ['range', '65']
    ]) {
        test(`keeps the grabbing cursor outside the ${id} slider thumb`, async ({ page }) => {
            const slider = page.getByTestId(id);
            const input = slider.getByRole('slider').first();

            await input.scrollIntoViewIfNeeded();
            const thumb = await input.boundingBox();
            const surface = await slider.locator('.kbq-slider__surface').boundingBox();
            const y = thumb!.y + thumb!.height / 2;
            const onTrack = { x: surface!.x + surface!.width - 31, y };
            const beyondEnd = { x: surface!.x + surface!.width + 40, y };
            const belowTrack = { x: onTrack.x, y: y + 40 };
            const outsideCursor = await cursorAt(page, belowTrack);

            await page.mouse.move(thumb!.x + thumb!.width / 2, y);
            await page.mouse.down();
            await page.mouse.move(onTrack.x, onTrack.y);
            await expect(input).toHaveAttribute('aria-valuenow', limit);
            const movedThumb = (await input.boundingBox())!;

            expect(Math.abs(onTrack.x - (movedThumb.x + movedThumb.width / 2))).toBeGreaterThan(movedThumb.width / 2);
            await expect.poll(() => cursorAt(page, onTrack)).toBe('grabbing');
            await page.mouse.move(beyondEnd.x, beyondEnd.y);
            await expect(input).toHaveAttribute('aria-valuenow', limit);
            await expect.poll(() => cursorAt(page, beyondEnd)).toBe('grabbing');
            await page.mouse.move(belowTrack.x, belowTrack.y);
            await expect.poll(() => cursorAt(page, belowTrack)).toBe('grabbing');
            await page.mouse.up();
            await expect.poll(() => cursorAt(page, belowTrack)).toBe(outsideCursor);
            await expect(input).toHaveCSS('cursor', 'grab');
        });
    }

    test('keeps the grabbing cursor without the Popover API', async ({ page }) => {
        const slider = page.getByTestId('stepped-marks');

        await slider.scrollIntoViewIfNeeded();
        const thumb = (await slider.getByRole('slider').boundingBox())!;
        const surface = (await slider.locator('.kbq-slider__surface').boundingBox())!;
        const y = thumb.y + thumb.height / 2;
        const beyondEnd = { x: surface.x + surface.width + 40, y };

        await page.evaluate(() => Reflect.deleteProperty(HTMLElement.prototype, 'showPopover'));
        await page.mouse.move(thumb.x + thumb.width / 2, y);
        await page.mouse.down();
        await page.mouse.move(beyondEnd.x, beyondEnd.y);
        await expect.poll(() => cursorAt(page, beyondEnd)).toBe('grabbing');
        await page.mouse.up();
        await expect(page.locator('.kbq-slider__drag-cursor')).toHaveCount(0);
        await expect.poll(() => cursorAt(page, beyondEnd)).not.toBe('grabbing');
    });

    test('keeps the cursor over Shadow DOM and preserves pointer capture over an iframe', async ({ page }) => {
        await page.setViewportSize({ width: 1200, height: 3000 });
        const input = page.getByTestId('single').getByRole('slider');
        const box = await input.boundingBox();
        const shadowThumb = page.getByTestId('shadow-range').getByRole('slider').first();
        const frameButton = page.locator('iframe').contentFrame().getByRole('button');
        const shadow = await shadowThumb.boundingBox();
        const frame = await frameButton.boundingBox();
        const acrossShadow = { x: shadow!.x + shadow!.width / 2, y: shadow!.y + shadow!.height / 2 };
        const acrossFrame = { x: frame!.x + frame!.width / 2, y: frame!.y + frame!.height / 2 };
        const frameCursor = await cursorAt(page, acrossFrame);

        await expect.poll(() => cursorAt(page, acrossShadow)).toBe('grab');
        await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
        await page.mouse.down();
        await page.mouse.move(acrossShadow.x, acrossShadow.y);
        await expect.poll(() => cursorAt(page, acrossShadow)).toBe('grabbing');
        await page.mouse.move(acrossFrame.x, acrossFrame.y);
        await expect.poll(() => cursorAt(page, acrossFrame)).toBe('grabbing');
        await expect
            .poll(() =>
                page
                    .getByTestId('single')
                    .locator('.kbq-slider__surface')
                    .evaluate((el) => el.hasPointerCapture(1))
            )
            .toBe(true);
        await page.mouse.up();
        await expect.poll(() => cursorAt(page, acrossFrame)).toBe(frameCursor);
        await expect(page.getByTestId('commits')).toHaveText('1');
        const value = await input.getAttribute('aria-valuenow');

        await page.mouse.move(400, 60);
        await expect(input).toHaveAttribute('aria-valuenow', value!);
    });

    for (const { captureState, move, value } of [
        { captureState: 'active', move: (page: Page, x: number, y: number) => page.mouse.move(x + 60, y), value: '46' },
        { captureState: 'pending', move: () => Promise.resolve(), value: '30' }
    ]) {
        test(`cleans up a detached slider with ${captureState} pointer capture`, async ({ page }) => {
            const slider = page.getByTestId('single');
            const input = slider.getByRole('slider');
            const thumb = await input.boundingBox();
            const x = thumb!.x + thumb!.width / 2;
            const y = thumb!.y + thumb!.height / 2;

            await page.mouse.move(x, y);
            await page.mouse.down();
            await move(page, x, y);
            await expect(input).toHaveAttribute('aria-valuenow', value);
            await expect(slider).toHaveClass(/kbq-slider_dragging/);
            await slider.evaluate((element) => {
                const anchor = document.createComment('slider');

                element.before(anchor);
                element.remove();
                document.addEventListener('reattach-slider', () => anchor.replaceWith(element), { once: true });
            });
            await page.mouse.up();
            await page.locator('html').dispatchEvent('reattach-slider', { bubbles: true });
            await expect(slider).not.toHaveClass(/kbq-slider_dragging/);
            await expect(page.locator('.kbq-slider__drag-cursor')).toHaveCount(0);
            await expect(input).toHaveAttribute('aria-valuenow', '30');
            await expect(page.getByTestId('commits')).toHaveText('0');
        });
    }

    test('restores the cursor when the primary mouse button is released first', async ({ page }) => {
        const slider = page.getByTestId('single');
        const surface = slider.locator('.kbq-slider__surface');
        const thumb = (await slider.getByRole('slider').boundingBox())!;
        const pointer = {
            pointerId: 1,
            pointerType: 'mouse',
            isPrimary: true,
            button: 0,
            buttons: 1,
            clientX: thumb.x + thumb.width / 2,
            clientY: thumb.y + thumb.height / 2
        };

        // A native middle press may start autoscroll and blur the slider before the primary release.
        await surface.evaluate((element) => {
            element.setPointerCapture = () => {};
        });
        await surface.dispatchEvent('pointerdown', pointer);
        await surface.dispatchEvent('pointermove', { ...pointer, button: -1, clientX: pointer.clientX + 60 });
        await expect(slider).toHaveClass(/kbq-slider_dragging/);
        await surface.dispatchEvent('pointermove', {
            ...pointer,
            button: 1,
            buttons: 5,
            clientX: pointer.clientX + 60
        });
        await expect(slider).toHaveClass(/kbq-slider_dragging/);
        await expect(page.getByTestId('commits')).toHaveText('0');
        await surface.dispatchEvent('pointermove', { ...pointer, buttons: 4, clientX: pointer.clientX + 60 });
        await expect(slider).not.toHaveClass(/kbq-slider_dragging/);
        await expect(page.locator('.kbq-slider__drag-cursor')).toHaveCount(0);
        await surface.dispatchEvent('pointerup', { ...pointer, button: 1, buttons: 0 });
        await expect(page.getByTestId('commits')).toHaveText('1');
    });

    test('rolls back pointercancel and filters a second pointer', async ({ page }) => {
        const surface = page.getByTestId('single').locator('.kbq-slider__surface');
        const input = page.getByTestId('single').getByRole('slider');
        const cursor = page.locator('.kbq-slider__drag-cursor');

        await surface.evaluate((element) => {
            const rect = element.getBoundingClientRect();

            element.setPointerCapture = () => {};

            const send = (type: string, pointerId: number, x: number): void => {
                element.dispatchEvent(
                    new PointerEvent(type, {
                        bubbles: true,
                        button: 0,
                        isPrimary: true,
                        pointerId,
                        pointerType: 'mouse',
                        buttons: type === 'pointerup' ? 0 : 1,
                        clientX: rect.left + x,
                        clientY: rect.top + 16
                    })
                );
            };

            send('pointerdown', 1, 300);
            send('pointermove', 2, 0);
            send('pointerup', 2, 0);
        });
        await expect(input).toHaveAttribute('aria-valuenow', '77');
        await expect(cursor).toHaveCSS('cursor', 'grabbing');
        await surface.dispatchEvent('pointercancel', { pointerId: 1 });
        await expect(input).toHaveAttribute('aria-valuenow', '30');
        await expect(cursor).toHaveCount(0);
        await expect(page.getByTestId('commits')).toHaveText('0');
    });

    test('applies none, push and swap and retains keyboard focus', async ({ page }) => {
        const thumbs = page.getByTestId('range').getByRole('slider');

        await thumbs.nth(0).press(keyName[END]);
        await expect(thumbs.nth(0)).toHaveAttribute('aria-valuenow', '65');
        await page.getByRole('button', { name: 'Push', exact: true }).click();
        await expect(thumbs.nth(0)).toHaveAttribute('max', '90');
        await thumbs.nth(0).press(keyName[END]);
        await expect(thumbs.nth(0)).toHaveAttribute('aria-valuenow', '90');
        await expect(thumbs.nth(1)).toHaveAttribute('aria-valuenow', '100');
        await page.getByRole('button', { name: 'Swap', exact: true }).click();
        await expect(page.getByTestId('range')).toHaveAttribute('data-collision', 'swap');
        await thumbs.nth(1).press(keyName[HOME]);
        await expect(thumbs.nth(0)).toHaveAttribute('aria-valuenow', '0');
        await expect(thumbs.nth(0)).toBeFocused();
    });

    test('supports vertical input and read-only and disabled states', async ({ page }) => {
        const vertical = page.getByTestId('vertical');

        await vertical.click({ position: { x: 16, y: 10 } });
        await expect(vertical.getByRole('slider')).toHaveAttribute('aria-valuenow', '100');
        const readonly = page.getByTestId('readonly').getByRole('slider');

        await readonly.press(keyName[END]);
        await expect(readonly).toBeFocused();
        await expect(readonly).toHaveAttribute('aria-valuenow', '30');
        await expect(page.getByTestId('disabled').getByRole('slider')).toBeDisabled();
    });

    for (const direction of ['ltr', 'rtl']) {
        test(`fits vertical mark labels without overlapping adjacent sliders in ${direction}`, async ({ page }) => {
            const row = page.getByTestId(`vertical-labels-${direction}`);

            const [short, long, unlabelled] = await row.evaluate((element) =>
                Array.from(element.querySelectorAll('kbq-slider'), (slider) => {
                    const host = slider.getBoundingClientRect();
                    const surface = slider.querySelector('.kbq-slider__surface')!.getBoundingClientRect();
                    const positionOfMark = [...slider.querySelectorAll('.kbq-slider__mark')].map((mark) => {
                        const { y, height } = mark.getBoundingClientRect();

                        return y + height / 2;
                    });
                    const labels = [...slider.querySelectorAll('.kbq-slider__mark-label')].map((label, index) => {
                        const { left, right, y, height } = label.getBoundingClientRect();

                        return {
                            fitsHost: left >= host.left - 1 && right <= host.right + 1,
                            besideTrack:
                                element.getAttribute('dir') === 'rtl' ? right <= surface.left : left >= surface.right,
                            alignedToMark: Math.abs(y + height / 2 - positionOfMark[index]) < 1
                        };
                    });

                    return { width: host.width, trackWidth: surface.width, labels };
                })
            );

            expect(long.width).toBeGreaterThan(short.width);
            expect(short.width).toBeGreaterThan(unlabelled.width);
            expect(short.trackWidth).toBe(unlabelled.width);
            expect(long.trackWidth).toBe(unlabelled.width);

            for (const { labels } of [short, long]) {
                expect(labels).toHaveLength(4);
                expect(
                    labels.every(({ fitsHost, besideTrack, alignedToMark }) => fitsHost && besideTrack && alignedToMark)
                ).toBe(true);
            }

            await row.getByText('700000 ₽', { exact: true }).click();
            await expect(row.getByRole('slider', { name: 'Long labels' })).toHaveAttribute('aria-valuenow', '70');
        });
    }

    test('allows clicking a mark label and uses discrete keyboard steps', async ({ page }) => {
        const slider = page.getByTestId('marks');

        await slider.getByText('70', { exact: true }).click();
        await expect(slider.getByRole('slider')).toHaveAttribute('aria-valuenow', '70');
        await slider.getByRole('slider').press(keyName[LEFT_ARROW]);
        await expect(slider.getByRole('slider')).toHaveAttribute('aria-valuenow', '15');
    });

    test('only highlights and selects mark labels that are on the step grid', async ({ page }) => {
        const slider = page.getByTestId('stepped-marks');
        const thumb = slider.getByRole('slider');
        const offGrid = slider.getByText('33', { exact: true });
        const onGrid = slider.getByText('60', { exact: true });
        const track = slider.locator('.kbq-slider__track');
        const idleColor = await offGrid.evaluate((element) => getComputedStyle(element).color);
        const idleTrack = await track.evaluate((element) => getComputedStyle(element).backgroundColor);

        await offGrid.hover();
        await expect(offGrid).toHaveCSS('color', idleColor);
        await expect(offGrid).toHaveCSS('cursor', 'default');
        await expect(track).toHaveCSS('background-color', idleTrack);
        await offGrid.click();
        await expect(thumb).toHaveAttribute('aria-valuenow', '10');
        await expect(page.getByTestId('commits')).toHaveText('0');

        await onGrid.hover();
        await expect(onGrid).not.toHaveCSS('color', idleColor);
        await expect(onGrid).toHaveCSS('cursor', 'pointer');
        await onGrid.click();
        await expect(thumb).toHaveAttribute('aria-valuenow', '60');
        await expect(page.getByTestId('commits')).toHaveText('1');
    });

    test('finishes the keyboard change before committing a click on a mark', async ({ page }) => {
        const slider = page.getByTestId('marks');
        const thumb = slider.getByRole('slider');
        const commits = page.getByTestId('commits');

        await thumb.focus();
        await page.keyboard.down(keyName[LEFT_ARROW]);
        await expect(thumb).toHaveValue('0');
        await slider.getByText('70', { exact: true }).click();
        await expect(thumb).toHaveValue('70');
        await expect(commits).toHaveText('2');
        await page.keyboard.press(keyName[ESCAPE]);
        await page.keyboard.up(keyName[LEFT_ARROW]);
        await expect(thumb).toHaveValue('70');
        await expect(commits).toHaveText('2');
    });

    test('applies a track click to the range just committed by the numeric editor', async ({ page }) => {
        const slider = page.getByTestId('hybrid-swap');
        const thumbs = slider.getByRole('slider');
        const track = slider.locator('.kbq-slider__surface');

        await slider.getByRole('spinbutton').first().fill('90');
        await track.click({ position: { x: 1, y: 17 } });
        await expect(thumbs.first()).toHaveValue('0');
        await expect(thumbs.last()).toHaveValue('90');
    });

    test('continues a thumb drag after the numeric editor commits a crossing value', async ({ page }) => {
        const slider = page.getByTestId('hybrid-swap');
        const thumbs = slider.getByRole('slider');
        const lower = thumbs.first();

        await slider.getByRole('spinbutton').first().fill('90');
        await lower.scrollIntoViewIfNeeded();
        const box = (await lower.boundingBox())!;
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;

        await page.mouse.move(x, y);
        await page.mouse.down();
        await expect(lower).toHaveValue('80');
        await expect(slider.locator('kbq-slider')).toHaveClass(/kbq-slider_dragging/);
        await page.mouse.move(x - 30, y);
        await page.mouse.up();
        await expect(lower).not.toHaveValue('80');
        await expect(thumbs.last()).toHaveValue('90');
    });

    test('opens a coincident range towards the clicked side', async ({ page }) => {
        const slider = page.getByTestId('coincident');
        const thumbs = slider.getByRole('slider');

        await slider.click({ position: { x: 300, y: 16 } });
        await expect(thumbs.nth(0)).toHaveAttribute('aria-valuenow', '50');
        await expect(thumbs.nth(1)).toHaveAttribute('aria-valuenow', '77');
    });

    test('selects a coincident thumb by the first drag movement', async ({ page }) => {
        const thumbs = page.getByTestId('coincident').getByRole('slider');
        const box = await thumbs.first().boundingBox();
        const x = box!.x + box!.width / 2;
        const y = box!.y + box!.height / 2;

        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x - 55, y, { steps: 4 });
        await page.mouse.up();
        await expect(thumbs.first()).toHaveAttribute('aria-valuenow', '35');
        await expect(thumbs.last()).toHaveAttribute('aria-valuenow', '50');
    });

    test('centers compact slider thumbs on the track endpoints with and without marks', async ({ page }) => {
        for (const id of ['hybrid', 'hybrid-range', 'hybrid-marks']) {
            const slider = page.getByTestId(id);
            const thumbs = slider.getByRole('slider');
            const shapes = slider.locator('.kbq-slider__thumb-shape');
            const track = await slider.locator('.kbq-slider__track').boundingBox();
            const center = async (shape: Locator) => {
                const box = await shape.boundingBox();

                return box!.x + box!.width / 2;
            };

            await thumbs.first().press(keyName[HOME]);
            await expect.poll(() => center(shapes.first())).toBeCloseTo(track!.x);
            await thumbs.last().press(keyName[END]);
            await expect.poll(() => center(shapes.last())).toBeCloseTo(track!.x + track!.width);
        }
    });

    test('keeps each numeric editor clickable even directly above its thumb', async ({ page }) => {
        const hybrid = page.getByTestId('hybrid-range');
        const upper = hybrid.getByRole('spinbutton').last();

        await upper.click();
        await expect(upper).toBeFocused();
        await upper.fill('82');
        await upper.press(keyName[ENTER]);
        await expect(hybrid.getByRole('slider').last()).toHaveAttribute('aria-valuenow', '82');
    });

    test('updates pointer and keyboard direction after switching to RTL', async ({ page }) => {
        const slider = page.getByTestId('direction');
        const input = slider.getByRole('slider');

        await page.getByRole('button', { name: 'RTL', exact: true }).click();
        await expect(slider.locator('.kbq-slider__thumb')).toHaveAttribute('style', /70%/);
        await input.press(keyName[RIGHT_ARROW]);
        await expect(input).toHaveAttribute('aria-valuenow', '29');
        await slider.click({ position: { x: 14, y: 16 } });
        await expect(input).toHaveAttribute('aria-valuenow', '100');
    });

    test('synchronizes numeric input, slider, range and Angular reset', async ({ page }) => {
        const hybrid = page.getByTestId('hybrid');
        const input = hybrid.getByRole('spinbutton');

        await input.fill('42');
        await expect(hybrid.getByRole('slider')).toHaveAttribute('aria-valuenow', '42');
        await input.fill('');
        await input.press(keyName[TAB]);
        await expect(input).toHaveValue('42');
        await hybrid.getByRole('slider').press(keyName[END]);
        await expect(input).toHaveValue('100');
        const range = page.getByTestId('hybrid-range');

        await range.getByRole('spinbutton').nth(0).fill('99');
        await range.getByRole('spinbutton').nth(0).press(keyName[TAB]);
        await expect(range.getByRole('spinbutton').nth(0)).toHaveValue('75');
        const reactive = page.getByTestId('reactive').getByRole('slider');

        await reactive.press(keyName[END]);
        await page.getByRole('button', { name: 'Reset', exact: true }).click();
        await expect(reactive).toHaveAttribute('aria-valuenow', '35');
    });

    test('submits the current single value and both range bounds under their names', async ({ page }) => {
        const form = page.getByTestId('native-form');

        await form.getByRole('slider', { name: 'Amount', exact: true }).press(keyName[RIGHT_ARROW]);
        await form.getByRole('spinbutton', { name: 'Lower limit', exact: true }).fill('35');
        await form.getByRole('slider', { name: 'Upper limit', exact: true }).press(keyName[LEFT_ARROW]);

        const submittedUrl = new URL(page.url());

        submittedUrl.search = new URLSearchParams({ amount: '71', 'limit[0]': '35', 'limit[1]': '79' }).toString();
        await form.getByRole('button', { name: 'Submit', exact: true }).click();
        await expect(page).toHaveURL(submittedUrl.href);
    });

    for (const [buttonName, expected] of [
        ['Write 42', '42'],
        ['Reset current', '71']
    ] as const) {
        test(`keeps the form value after ${buttonName} cancels a thumb gesture`, async ({ page }) => {
            const hybrid = page.getByTestId('hybrid-reactive');
            const thumb = hybrid.getByRole('slider');

            await thumb.focus();
            await page.keyboard.down(keyName[RIGHT_ARROW]);
            await expect(thumb).toHaveValue('71');

            await page
                .getByRole('button', { name: buttonName, exact: true })
                .evaluate((button) => (button as HTMLButtonElement).click());
            await expect(thumb).toHaveValue(expected);
            await page.keyboard.press(keyName[ESCAPE]);
            await page.keyboard.up(keyName[RIGHT_ARROW]);
            await expect(thumb).toHaveValue(expected);
            await expect(hybrid.getByRole('spinbutton')).toHaveValue(expected);
        });
    }

    test('releases pointer capture when the slider value is written by its form', async ({ page }) => {
        const hybrid = page.getByTestId('hybrid-reactive');
        const thumb = hybrid.getByRole('slider');
        const editor = hybrid.getByRole('spinbutton');

        await editor.focus();
        await thumb.scrollIntoViewIfNeeded();
        const area = await thumb.boundingBox();
        const x = area!.x + area!.width / 2;
        const y = area!.y + area!.height / 2;

        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x - 30, y);
        await expect(hybrid.locator('kbq-slider')).toHaveClass(/kbq-slider_dragging/);
        await expect(hybrid.locator('.kbq-slider__thumb-shape')).toHaveCSS('opacity', '1', { pseudo: 'after' });
        await expect(editor).not.toBeFocused();
        await page
            .getByRole('button', { name: 'Write 42', exact: true })
            .evaluate((button) => (button as HTMLButtonElement).click());
        await expect(hybrid.locator('kbq-slider')).not.toHaveClass(/kbq-slider_dragging/);
        await page.mouse.move(x - 60, y);
        await page.mouse.up();
        await expect(thumb).toHaveValue('42');
        await expect(editor).toHaveValue('42');
    });

    test('uses the same stops in the numeric editor and clickable marks', async ({ page }) => {
        const hybrid = page.getByTestId('hybrid-marks');
        const editor = hybrid.getByRole('spinbutton');

        await editor.press(keyName[UP_ARROW]);
        await expect(editor).toHaveValue('15');
        await expect(hybrid.getByRole('slider')).toHaveValue('15');
        await hybrid.getByText('70', { exact: true }).click();
        await expect(editor).toHaveValue('70');
        await expect(hybrid.getByRole('slider')).toHaveValue('70');
    });

    test('shows a focus ring when clicking the form-field label', async ({ page }) => {
        const range = page.getByTestId('range-tooltip');
        const thumb = range.getByRole('slider').first();
        const shape = range.locator('.kbq-slider__thumb-shape').first();
        const focusRingOpacity = () => shape.evaluate((element) => getComputedStyle(element, '::after').opacity);

        await page.locator('kbq-label').filter({ hasText: 'Price range' }).click();
        await expect(thumb).toBeFocused();
        await expect.poll(focusRingOpacity).toBe('1');
        await expect(page.locator('.kbq-slider__tooltip')).toBeHidden();

        await thumb.click();
        await expect(thumb).toBeFocused();
        await expect.poll(focusRingOpacity).toBe('0');
    });

    for (const id of ['range-tooltip', 'shadow-range']) {
        test(`switches the focus ring between keyboard and mouse on the same thumb in ${id}`, async ({ page }) => {
            const range = page.getByTestId(id);
            const thumbs = range.getByRole('slider');
            const thumb = thumbs.last();
            const shape = range.locator('.kbq-slider__thumb-shape').last();
            const focusRingOpacity = () => shape.evaluate((element) => getComputedStyle(element, '::after').opacity);

            await thumbs.first().focus();
            await page.keyboard.press(keyName[TAB]);
            await expect(thumb).toBeFocused();
            await expect.poll(focusRingOpacity).toBe('1');

            const area = await thumb.boundingBox();
            const point = { x: area!.x + area!.width / 2 - 25, y: area!.y + area!.height / 2 };

            await page.mouse.move(area!.x + area!.width / 2, area!.y + area!.height / 2);
            await page.mouse.down();
            await page.mouse.move(point.x, point.y);
            await expect.poll(() => cursorAt(page, point)).toBe('grabbing');
            await expect.poll(focusRingOpacity).toBe('1');
            await page.mouse.up();

            await expect(thumb).toBeFocused();
            await expect.poll(focusRingOpacity).toBe('0');
            await page.keyboard.press(keyName[RIGHT_ARROW]);
            await expect.poll(focusRingOpacity).toBe('1');
        });
    }

    test('keeps the tooltip 4 px from the thumb during drag and hides it after release', async ({ page }) => {
        const range = page.getByTestId('range-tooltip');
        const thumb = range.getByRole('slider').first();
        const shape = range.locator('.kbq-slider__thumb-shape').first();

        await shape.scrollIntoViewIfNeeded();
        const area = await thumb.boundingBox();

        await page.mouse.move(area!.x + area!.width / 2, area!.y + area!.height / 2);
        await page.mouse.down();
        await page.mouse.move(area!.x + area!.width / 2 - 25, area!.y + area!.height / 2);
        const tooltip = page.locator('.kbq-slider__tooltip');

        try {
            await expect(tooltip).toBeVisible();
            await expect
                .poll(async () => {
                    const [body, label] = await Promise.all([shape.boundingBox(), tooltip.boundingBox()]);

                    return Math.round(body!.y - label!.y - label!.height);
                })
                .toBe(4);
        } finally {
            await page.mouse.up();
        }

        await expect(thumb).toBeFocused();
        await expect(tooltip).toBeHidden();
    });
});
