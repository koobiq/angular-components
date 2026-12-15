import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme, e2eExpectNoScrollbarAfterFlash } from 'packages/e2e/utils';

test.describe('KbqScrollbar', () => {
    test.describe('E2eScrollbarStateAndStyle', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eScrollbarStateAndStyle');

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eScrollbarStateAndStyle');
        });

        test('renders scrollbar variants', async ({ page }) => {
            const component = getComponent(page);

            await expect(component).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(component).toHaveScreenshot('01-dark.png');
        });
    });

    test.describe('E2eScrollbarHover', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eScrollbarHover');
        const getScrollbar = (page: Page) => getComponent(page).locator('kbq-scrollbar');
        const getThumb = (page: Page) =>
            getComponent(page).locator('.kbq-scrollbar-track__bar_vertical .kbq-scrollbar-track__thumb');
        const getHorizontalThumb = (page: Page) =>
            getComponent(page).locator('.kbq-scrollbar-track__bar_horizontal .kbq-scrollbar-track__thumb');

        // Resolves a CSS custom property the same way the browser would resolve it as a `background-color`
        // (via a disposable probe element in the same cascade scope), rather than comparing against the
        // custom property's raw text — which isn't guaranteed to be formatted the same way `getComputedStyle`
        // normalizes an actual `background-color` (e.g. `rgba(0,0,0,.5)` vs `rgba(0, 0, 0, 0.5)`).
        const resolveBackgroundColorVar = (locator: Locator, variableName: string) =>
            locator.evaluate((el, name) => {
                const probe = document.createElement('div');

                probe.style.backgroundColor = `var(${name})`;
                el.appendChild(probe);

                const color = getComputedStyle(probe).backgroundColor;

                probe.remove();

                return color;
            }, variableName);

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eScrollbarHover');
        });

        test('hovering the thumb applies --kbq-scrollbar-thumb-hover-background', async ({ page }) => {
            const thumb = getThumb(page);

            await getScrollbar(page).hover(); // reveals the track — mode defaults to "hover"
            const expected = await resolveBackgroundColorVar(thumb, '--kbq-scrollbar-thumb-hover-background');

            await thumb.hover();

            await expect(thumb).toHaveCSS('background-color', expected);
        });

        test('vertical thumb is 14px wide and horizontal thumb is 14px tall', async ({ page }) => {
            await getScrollbar(page).hover();

            const verticalThumb = getThumb(page);
            const horizontalThumb = getHorizontalThumb(page);

            await expect(verticalThumb).toBeVisible();
            await expect(horizontalThumb).toBeVisible();

            await expect.poll(() => verticalThumb.evaluate((el) => el.getBoundingClientRect().width)).toBe(14);
            await expect.poll(() => horizontalThumb.evaluate((el) => el.getBoundingClientRect().height)).toBe(14);
        });

        test('pressing the thumb applies --kbq-scrollbar-thumb-active-background', async ({ page }) => {
            const thumb = getThumb(page);

            await getScrollbar(page).hover();
            const expected = await resolveBackgroundColorVar(thumb, '--kbq-scrollbar-thumb-active-background');

            await thumb.hover();
            await page.mouse.down();

            await expect(thumb).toHaveCSS('background-color', expected);

            await page.mouse.up();
        });

        test('reveals the track while scrolling and hides it again after scrolling stops', async ({ page }) => {
            const scrollbar = getScrollbar(page);
            const track = getComponent(page).locator('kbq-scrollbar-track');

            // Avoid masking scroll-triggered visibility with hover.
            await page.mouse.move(0, 0);
            await expect(track).toHaveCSS('opacity', '0');

            await scrollbar.evaluate((el) => {
                el.scrollTop = 100;
            });
            await expect(track).toHaveCSS('opacity', '1');

            await expect(track).toHaveCSS('opacity', '0');
        });
    });

    test.describe('E2eScrollbarTrack', () => {
        const getScrollbarY = (page: Page) => page.getByTestId('e2eScrollbarTrackY');
        const getScrollbarX = (page: Page) => page.getByTestId('e2eScrollbarTrackX');
        const getScrollbarXY = (page: Page) => page.getByTestId('e2eScrollbarTrackXY');
        const getVerticalBar = (scrollbar: Locator) => scrollbar.locator('.kbq-scrollbar-track__bar_vertical');
        const getHorizontalBar = (scrollbar: Locator) => scrollbar.locator('.kbq-scrollbar-track__bar_horizontal');

        // Insets of `bar` relative to `<kbq-scrollbar-track>` — the containing block its `position:
        // absolute` insets (`inset-block`/`inset-inline`) actually resolve against — not the outer
        // `<kbq-scrollbar>` host, which pads its content instead.
        const insetsOf = async (scrollbar: Locator, bar: Locator) => {
            const track = scrollbar.locator('kbq-scrollbar-track');
            const [trackRect, barRect] = await Promise.all([
                track.evaluate((el) => el.getBoundingClientRect()),
                bar.evaluate((el) => el.getBoundingClientRect())
            ]);

            return {
                top: barRect.top - trackRect.top,
                bottom: trackRect.bottom - barRect.bottom,
                left: barRect.left - trackRect.left,
                right: trackRect.right - barRect.right
            };
        };

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eScrollbarTrack');
        });

        test('a vertical-only track spans the full height, flush with the top and bottom edges', async ({ page }) => {
            const scrollbar = getScrollbarY(page);

            await scrollbar.hover();

            const inset = await insetsOf(scrollbar, getVerticalBar(scrollbar));

            expect(inset.top).toBe(0);
            expect(inset.bottom).toBe(0);
        });

        test('a horizontal-only track spans the full width, flush with the left and right edges', async ({ page }) => {
            const scrollbar = getScrollbarX(page);

            await scrollbar.hover();

            const inset = await insetsOf(scrollbar, getHorizontalBar(scrollbar));

            expect(inset.left).toBe(0);
            expect(inset.right).toBe(0);
        });

        test('the vertical and horizontal tracks meet at the corner without overlapping', async ({ page }) => {
            const scrollbar = getScrollbarXY(page);

            await scrollbar.hover();

            const vertical = await getVerticalBar(scrollbar).evaluate((el) => el.getBoundingClientRect());
            const horizontal = await getHorizontalBar(scrollbar).evaluate((el) => el.getBoundingClientRect());

            expect(vertical.bottom).toBeLessThanOrEqual(horizontal.top);
            expect(horizontal.right).toBeLessThanOrEqual(vertical.left);
        });

        test('when both tracks are visible, each reserves exactly the other track’s thickness at the corner', async ({
            page
        }) => {
            const scrollbar = getScrollbarXY(page);

            await scrollbar.hover();

            const vertical = await insetsOf(scrollbar, getVerticalBar(scrollbar));
            const horizontal = await insetsOf(scrollbar, getHorizontalBar(scrollbar));

            expect(vertical.top).toBe(0);
            expect(vertical.bottom).toBe(14);
            expect(horizontal.left).toBe(0);
            expect(horizontal.right).toBe(14);
        });
    });

    test.describe('E2eScrollbarNonScrollableOverflow', () => {
        const getAuto = (page: Page) => page.getByTestId('e2eScrollbarOverflowAuto');
        const getHidden = (page: Page) => page.getByTestId('e2eScrollbarOverflowHidden');
        const getHiddenX = (page: Page) => page.getByTestId('e2eScrollbarOverflowHiddenX');
        const getVerticalBar = (viewport: Locator) => viewport.locator('.kbq-scrollbar-track__bar_vertical');
        const getHorizontalBar = (viewport: Locator) => viewport.locator('.kbq-scrollbar-track__bar_horizontal');

        // Asserted before every expectation about a missing bar: a bar that is absent because there is
        // nothing to scroll would prove nothing about the overflow the track is supposed to be reading.
        const expectOverflowsBothAxes = async (viewport: Locator) =>
            expect
                .poll(() =>
                    viewport.evaluate((element) => ({
                        x: element.scrollWidth > element.clientWidth,
                        y: element.scrollHeight > element.clientHeight
                    }))
                )
                .toEqual({ x: true, y: true });

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eScrollbarNonScrollableOverflow');
        });

        test('paints both bars while the browser would scroll both axes', async ({ page }) => {
            const viewport = getAuto(page);

            await expectOverflowsBothAxes(viewport);

            await expect(getVerticalBar(viewport)).toBeVisible();
            await expect(getHorizontalBar(viewport)).toBeVisible();
        });

        test('paints no bar for a viewport the browser gives no scrollbar to', async ({ page }) => {
            const viewport = getHidden(page);

            await expectOverflowsBothAxes(viewport);

            // The track stays — `overflow` can change without the viewport being rebuilt — but with
            // nothing on it, which also leaves no thumb to drag a non-scrollable viewport by.
            await expect(viewport.locator('kbq-scrollbar-track')).toBeAttached();
            await expect(viewport.locator('.kbq-scrollbar-track__bar')).toHaveCount(0);
            await expect(viewport.locator('.kbq-scrollbar-track__thumb')).toHaveCount(0);
        });

        test('keeps the bar on the axis that stays scrollable when only the other one is hidden', async ({ page }) => {
            const viewport = getHiddenX(page);

            await expectOverflowsBothAxes(viewport);

            await expect(getVerticalBar(viewport)).toBeVisible();
            await expect(getHorizontalBar(viewport)).toHaveCount(0);
        });
    });

    test.describe('E2eScrollbarMode', () => {
        const getScrollbar = (page: Page) => page.getByTestId('e2eScrollbarModeTarget');
        const getTrack = (page: Page) => getScrollbar(page).locator('kbq-scrollbar-track');
        const setMode = (page: Page, mode: string) => page.getByTestId(`mode-${mode}`).click();

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eScrollbarMode');
            // Keep the pointer away from the scrollbar so :hover doesn't mask mode-driven visibility.
            await page.mouse.move(0, 0);
        });

        test('hover mode: track exists but stays hidden until hovered', async ({ page }) => {
            await setMode(page, 'hover');
            const track = getTrack(page);

            await expect(track).toBeAttached();
            await expect(track).toHaveCSS('opacity', '0');

            await getScrollbar(page).hover();
            await expect(track).toHaveCSS('opacity', '1');
        });

        test('always mode: track is visible without hovering', async ({ page }) => {
            await setMode(page, 'always');
            const track = getTrack(page);

            await expect(track).toBeAttached();
            await expect(track).toHaveCSS('opacity', '1');
        });

        test('native mode: no custom track is rendered', async ({ page }) => {
            await setMode(page, 'native');

            await expect(getTrack(page)).not.toBeAttached();
        });

        test('hidden mode: no custom track is rendered and the native scrollbar is hidden', async ({ page }) => {
            await setMode(page, 'hidden');

            await expect(getTrack(page)).not.toBeAttached();
            await expect(getScrollbar(page)).toHaveClass(/kbq-scrollbar-viewport_native-scrollbar-hidden/);
        });

        test('reacts to repeated mode switches on the same track instance, not just the first one', async ({
            page
        }) => {
            // `showTrack()` stays true across hover<->always, so <kbq-scrollbar-track> is never
            // destroyed/recreated here — this is what exposes a stale (non-reactive) mode input,
            // unlike switching through native/hidden, which recreates the component either way.
            const track = getTrack(page);

            await expect(track).toHaveCSS('opacity', '0'); // starts at the default 'hover' mode

            await setMode(page, 'always');
            await expect(track).toHaveCSS('opacity', '1');

            await setMode(page, 'hover');
            await expect(track).toHaveCSS('opacity', '0');

            await setMode(page, 'always');
            await expect(track).toHaveCSS('opacity', '1');
        });

        test('hover mode: focusing a descendant does not reveal the track', async ({ page }) => {
            await setMode(page, 'hover');
            const track = getTrack(page);

            // eslint-disable-next-line playwright/no-force-option -- the horizontal thumb overlaps the fixture's focus target
            await page.getByTestId('e2eScrollbarModeFocusable').click({ force: true });
            await page.mouse.move(0, 0);

            await expect(track).toHaveCSS('opacity', '0');
        });

        test('hover mode: keyboard-scrolling via a focused descendant shows the track', async ({ page }) => {
            // macOS-style expectation: the track should appear while the content is actively being
            // scrolled from the keyboard. Tabbing to (and, belt-and-suspenders, arrow-key-scrolling past)
            // a focused-but-non-scroll-handling element scrolls the nearest scrollable ancestor natively,
            // even though DOM focus itself never leaves that element.
            await setMode(page, 'hover');
            const track = getTrack(page);
            const viewport = getScrollbar(page);

            const before = await viewport.evaluate((el) => el.scrollTop);

            await page.getByTestId('mode-hidden').focus();
            await page.keyboard.press('Tab');
            await expect(page.getByTestId('e2eScrollbarModeFocusable')).toBeFocused();
            await page.keyboard.press('ArrowDown');

            await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(before);

            await expect(track).toHaveCSS('opacity', '1');
        });
    });

    test.describe('E2eScrollbarScrollTo', () => {
        const getScrollbar = (page: Page) => page.getByTestId('e2eScrollbarScrollToTarget');
        const scrollTop = (page: Page) => getScrollbar(page).evaluate((el) => el.scrollTop);
        const scrollLeft = (page: Page) => getScrollbar(page).evaluate((el) => el.scrollLeft);

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eScrollbarScrollTo');
        });

        test('scrollToBottom/scrollToTop scroll the vertical axis to the exact edges', async ({ page }) => {
            // 5 blocks * 150px = 750px content, 150px viewport => 600px of vertical scroll range.
            await expect.poll(() => scrollTop(page)).toBe(0);

            await page.getByTestId('scroll-bottom').click();
            await expect.poll(() => scrollTop(page)).toBe(600);

            await page.getByTestId('scroll-top').click();
            await expect.poll(() => scrollTop(page)).toBe(0);
        });

        test('scrollEnd/scrollStart scroll the horizontal axis to the exact edges', async ({ page }) => {
            // Each block is 300px wide inside a 150px viewport => 150px of horizontal scroll range.
            await expect.poll(() => scrollLeft(page)).toBe(0);

            await page.getByTestId('scroll-end').click();
            await expect.poll(() => scrollLeft(page)).toBe(150);

            await page.getByTestId('scroll-start').click();
            await expect.poll(() => scrollLeft(page)).toBe(0);
        });

        test('scrollToElement scrolls the target to the top of the viewport', async ({ page }) => {
            // The target is the 3rd of 5 equal 150px blocks, so its offsetTop is exactly 300px.
            await page.getByTestId('scroll-to-element').click();

            await expect.poll(() => scrollTop(page)).toBe(300);
        });
    });

    test.describe('E2eScrollbarVirtualScroll', () => {
        const getViewport = (page: Page) => page.getByTestId('e2eScrollbarVirtualScrollTarget');
        const getThumb = (page: Page) => getViewport(page).locator('.kbq-scrollbar-track__thumb');
        const thumbMetrics = (page: Page) =>
            getThumb(page).evaluate((el) => ({ top: parseFloat(el.style.top), height: parseFloat(el.style.height) }));

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eScrollbarVirtualScroll');
        });

        test('thumb shrinks and rises when items are appended while scrolled to the bottom', async ({ page }) => {
            const viewport = getViewport(page);

            // Scroll to the bottom of the initial 20 items (20 * 32px = 640px content, 200px viewport).
            await viewport.evaluate((el) => el.scrollTo({ top: el.scrollHeight }));

            // `scrollTo` fires its scroll event, and so moves the thumb, on a later frame rather than within
            // this task — wait for it to catch up before sampling, or `before` can be captured mid-flight
            // and make the assertions below flaky.
            await expect.poll(async () => (await thumbMetrics(page)).top).toBeGreaterThan(0);

            const before = await thumbMetrics(page);

            await page.getByTestId('add-items').click();

            // scrollTop stays put while scrollHeight grows, so both the thumb's proportional size and
            // its proportional offset shrink — the thumb visually rises and shrinks, exactly like macOS
            // when content is appended below the current scroll position.
            await expect.poll(async () => (await thumbMetrics(page)).height).toBeLessThan(before.height);
            await expect.poll(async () => (await thumbMetrics(page)).top).toBeLessThan(before.top);
        });

        test('adding items does not shrink the thumb below its minimum size', async ({ page }) => {
            await page.getByTestId('add-items').click();
            await page.getByTestId('add-items').click();
            await page.getByTestId('add-items').click();

            const thumb = getThumb(page);
            const boxHeight = () => thumb.evaluate((el) => el.getBoundingClientRect().height);

            // 32px visible min-size + 3px border on each side (--kbq-scrollbar-thumb-gap in scrollbar-viewport.scss).
            await expect.poll(boxHeight).toBeGreaterThanOrEqual(38);
        });

        test('the thumb does not overhang the track when its CSS-enforced min size kicks in at the end of the scroll range', async ({
            page
        }) => {
            // Enough items that the natural (proportional) thumb size falls well under the
            // CSS-enforced minimum, so `min-block-size` in scrollbar-track.scss clamps the rendered
            // thumb larger than the `top`/`height` percentages alone would produce.
            await page.getByTestId('add-items').click();
            await page.getByTestId('add-items').click();
            await page.getByTestId('add-items').click();

            const viewport = getViewport(page);

            await viewport.evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
            await expect.poll(async () => (await thumbMetrics(page)).top).toBeGreaterThan(0);

            const bar = viewport.locator('.kbq-scrollbar-track__bar_vertical');
            const [barRect, thumbRect] = await Promise.all([
                bar.evaluate((el) => el.getBoundingClientRect()),
                getThumb(page).evaluate((el) => el.getBoundingClientRect())
            ]);

            // Sub-pixel tolerance only, for the `height` percentage's own rounding (see
            // `getViewFraction`) — not the multi-pixel overhang a wrong compensation formula produces.
            expect(thumbRect.bottom).toBeLessThanOrEqual(barRect.bottom + 1);
        });
    });

    // Content that changes after the viewport was measured, with nothing scrolled or hovered: the bar has to
    // follow on its own. `always` mode and a pointer kept away mean no interaction can re-measure on the
    // viewport's behalf and hide a change nobody reported.
    test.describe('E2eScrollbarContentChanges', () => {
        const getBar = (page: Page, testId: string) =>
            page.getByTestId(testId).locator('.kbq-scrollbar-track__bar_vertical');
        const getThumbHeight = (page: Page, testId: string) =>
            getBar(page, testId)
                .locator('.kbq-scrollbar-track__thumb')
                .evaluate((el) => el.getBoundingClientRect().height);
        const trigger = (page: Page, action: string) => page.getByTestId(`e2eScrollbarContentChanges${action}`).click();

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eScrollbarContentChanges');
            await page.mouse.move(0, 0);
        });

        for (const [host, testId] of [
            ['kbq-scrollbar', 'e2eScrollbarContentChangesComponent'],
            ['kbqScrollbarViewport', 'e2eScrollbarContentChangesDirective']
        ]) {
            test.describe(host, () => {
                test.beforeEach(async ({ page }) => {
                    await e2eExpectNoScrollbarAfterFlash(page.getByTestId(testId));
                });

                test('shows a bar once content is inserted deep inside', async ({ page }) => {
                    await trigger(page, 'Add');
                    await expect(getBar(page, testId)).toHaveCount(1);
                });

                test('hides the bar once that content is destroyed', async ({ page }) => {
                    await trigger(page, 'Add');
                    await expect(getBar(page, testId)).toHaveCount(1);

                    await trigger(page, 'Remove');
                    await expect(getBar(page, testId)).toHaveCount(0);
                });

                test('shows a bar once an image inside finishes loading', async ({ page }) => {
                    await trigger(page, 'Image');
                    await expect(getBar(page, testId)).toHaveCount(1);
                });

                test('shows a bar once a style outside the viewport enlarges the content', async ({ page }) => {
                    await trigger(page, 'Enlarge');
                    await expect(getBar(page, testId)).toHaveCount(1);
                });

                test('shows a bar once a text node grows', async ({ page }) => {
                    await trigger(page, 'Text');
                    await expect(getBar(page, testId)).toHaveCount(1);
                });

                // Inserted after the first measurement, then grown by an attribute the mutation observer does
                // not watch: only a resize observer attached to the new box can notice.
                test('shows a bar once a box inserted after the first measurement grows on its own', async ({
                    page
                }) => {
                    await trigger(page, 'Block');
                    await expect(page.getByTestId(testId).locator('.e2e-block')).toHaveCount(1);
                    await expect(getBar(page, testId)).toHaveCount(0);

                    await trigger(page, 'BlockImage');
                    await expect(getBar(page, testId)).toHaveCount(1);
                });

                test('shows a bar once an image inside an inline element finishes loading', async ({ page }) => {
                    await trigger(page, 'InlineImage');
                    await expect(getBar(page, testId)).toHaveCount(1);
                });

                test('shows a bar once an attribute grows the content of an inline element', async ({ page }) => {
                    await trigger(page, 'InlineGrow');
                    await expect(getBar(page, testId)).toHaveCount(1);
                });

                test('shows a horizontal bar once a style widens the content', async ({ page }) => {
                    await trigger(page, 'Widen');
                    await expect(page.getByTestId(testId).locator('.kbq-scrollbar-track__bar_horizontal')).toHaveCount(
                        1
                    );
                });

                // A transform grows the scrollable size without resizing a box or touching the DOM inside, so
                // nothing reports it; scrolling, which only works once there is something to scroll, has to.
                test('shows a bar once the viewport is scrolled after a change nothing reported', async ({ page }) => {
                    const viewport = page.getByTestId(testId);

                    await trigger(page, 'Shift');
                    // The transform lands with the next change detection, and a scroll before it finds nothing to
                    // scroll: no scroll event fires and nothing measures the viewport again.
                    await expect(page.getByTestId('e2eScrollbarContentChanges')).toContainClass(
                        'e2e-scrollbar-content-changes_shifted'
                    );
                    await expect.poll(() => viewport.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);

                    await viewport.evaluate((el) => el.scrollTo({ top: 40 }));
                    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
                    await expect(getBar(page, testId)).toHaveCount(1);
                });

                test('shrinks the thumb as more content arrives', async ({ page }) => {
                    await trigger(page, 'Add');
                    await expect(getBar(page, testId)).toHaveCount(1);
                    // Two samples apart rather than one: the thumb may still be catching up with the first add.
                    await expect.poll(() => getThumbHeight(page, testId)).toBeGreaterThan(0);

                    const before = await getThumbHeight(page, testId);

                    await trigger(page, 'Add');
                    await expect.poll(() => getThumbHeight(page, testId)).toBeLessThan(before);
                });
            });
        }

        test('kbqScrollbarViewport: follows its own overflow being locked and unlocked', async ({ page }) => {
            const testId = 'e2eScrollbarContentChangesDirective';

            await trigger(page, 'Add');
            await expect(getBar(page, testId)).toHaveCount(1);

            await trigger(page, 'Lock');
            await expect(getBar(page, testId)).toHaveCount(0);

            await trigger(page, 'Unlock');
            await expect(getBar(page, testId)).toHaveCount(1);
        });

        for (const [host, testId] of [
            ['kbq-scrollbar', 'e2eScrollbarContentChangesComponentText'],
            ['kbqScrollbarViewport', 'e2eScrollbarContentChangesDirectiveText']
        ]) {
            test(`${host}: shows a bar once a bare text node grows`, async ({ page }) => {
                await e2eExpectNoScrollbarAfterFlash(page.getByTestId(testId));
                await trigger(page, 'Text');
                await expect(getBar(page, testId)).toHaveCount(1);
            });
        }
    });

    test.describe('E2eScrollbarNested', () => {
        const getOuter = (page: Page) => page.getByTestId('e2eScrollbarNestedOuter');
        const getInner = (page: Page) => page.getByTestId('e2eScrollbarNestedInner');
        const outerScrollTop = (page: Page) => getOuter(page).evaluate((el) => el.scrollTop);
        const innerScrollTop = (page: Page) => getInner(page).evaluate((el) => el.scrollTop);

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eScrollbarNested');
        });

        test('scrolling the outer scrollbar does not move the inner one', async ({ page }) => {
            // Outer content: 200px spacer + 150px inner + 200px spacer = 550px in a 200px viewport.
            await getOuter(page).evaluate((el) => el.scrollTo({ top: el.scrollHeight }));

            await expect.poll(() => outerScrollTop(page)).toBe(350);

            // Read once, past the outer scroll: a poll for an offset that stays 0 would pass on its first sample.
            const innerScrolled = await innerScrollTop(page);

            expect(innerScrolled).toBe(0);
        });

        test('scrolling the inner scrollbar does not move the outer one', async ({ page }) => {
            // Inner content: 5 * 150px blocks = 750px in a 150px viewport.
            await getInner(page).evaluate((el) => el.scrollTo({ top: el.scrollHeight }));

            await expect.poll(() => innerScrollTop(page)).toBe(600);

            // Read once, past the inner scroll: a poll for an offset that stays 0 would pass on its first sample.
            const outerScrolled = await outerScrollTop(page);

            expect(outerScrolled).toBe(0);
        });
    });

    test.describe('E2eNativeScrollbar', () => {
        type NativeScrollbarStyle = {
            scrollbarWidth: string;
            thumbColor: string;
        };

        const nativeScrollbarStyle = (locator: Locator): Promise<NativeScrollbarStyle> =>
            locator.evaluate((el) => ({
                scrollbarWidth: getComputedStyle(el, '::-webkit-scrollbar').width,
                thumbColor: getComputedStyle(el, '::-webkit-scrollbar-thumb').backgroundColor
            }));

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eNativeScrollbar');
        });

        test('customizes only the host scrollbar by default', async ({ page }) => {
            const hostStyle = await nativeScrollbarStyle(page.getByTestId('e2eNativeScrollbarSelf'));
            const nestedStyle = await nativeScrollbarStyle(page.getByTestId('e2eNativeScrollbarSelfNested'));

            expect(hostStyle.scrollbarWidth).toBe('14px');
            expect(nestedStyle.scrollbarWidth).not.toBe('14px');
            expect(nestedStyle.thumbColor).not.toBe(hostStyle.thumbColor);
        });

        test('customizes descendant scrollbars when explicitly enabled', async ({ page }) => {
            const hostStyle = await nativeScrollbarStyle(page.getByTestId('e2eNativeScrollbarDescendants'));
            const nestedStyle = await nativeScrollbarStyle(page.getByTestId('e2eNativeScrollbarDescendantsNested'));

            expect(hostStyle.scrollbarWidth).toBe('14px');
            expect(nestedStyle).toEqual(hostStyle);
        });

        test('customizes KbqScrollbarViewport in native mode without rendering a custom track', async ({ page }) => {
            const viewport = page.getByTestId('e2eNativeScrollbarViewport');

            await expect.poll(async () => (await nativeScrollbarStyle(viewport)).scrollbarWidth).toBe('14px');
            await expect(viewport.locator('kbq-scrollbar-track')).not.toBeAttached();
            await expect(viewport).not.toHaveClass(/kbq-scrollbar-viewport_native-scrollbar-hidden/);
        });

        test('keeps the default cursor on styled scrollbar parts even when the host uses a text cursor', async ({
            page
        }) => {
            const readScrollbarCursors = (locator: Locator) =>
                locator.evaluate((el) => {
                    el.style.cursor = 'text';

                    return {
                        scrollbar: getComputedStyle(el, '::-webkit-scrollbar').cursor,
                        track: getComputedStyle(el, '::-webkit-scrollbar-track').cursor,
                        thumb: getComputedStyle(el, '::-webkit-scrollbar-thumb').cursor,
                        corner: getComputedStyle(el, '::-webkit-scrollbar-corner').cursor
                    };
                });

            const expected = {
                scrollbar: 'default',
                track: 'default',
                thumb: 'default',
                corner: 'default'
            };

            const hostCursors = await readScrollbarCursors(page.getByTestId('e2eNativeScrollbarSelf'));
            const descendantCursors = await readScrollbarCursors(
                page.getByTestId('e2eNativeScrollbarDescendantsNested')
            );

            expect(hostCursors).toEqual(expected);
            expect(descendantCursors).toEqual(expected);
        });
    });

    test.describe('E2eScrollbarPadding', () => {
        const getViewport = (page: Page) => page.getByTestId('e2eScrollbarPaddingTarget');
        const getVerticalBar = (page: Page) => getViewport(page).locator('.kbq-scrollbar-track__bar_vertical');

        test('the track spans the scrollport flush at every scroll position when the viewport is padded', async ({
            page
        }) => {
            await page.goto('/E2eScrollbarPadding');

            const viewport = getViewport(page);
            const bar = getVerticalBar(page);

            await expect(bar).toBeVisible();

            const assertFlush = async () => {
                const vpBox = (await viewport.boundingBox())!;
                const barBox = (await bar.boundingBox())!;

                expect(barBox.height).toBeGreaterThanOrEqual(vpBox.height - 2);

                expect(Math.abs(barBox.y - vpBox.y)).toBeLessThanOrEqual(1);
                expect(barBox.y + barBox.height).toBeLessThanOrEqual(vpBox.y + vpBox.height + 1);
                expect(Math.abs(vpBox.x + vpBox.width - (barBox.x + barBox.width))).toBeLessThanOrEqual(1);
            };

            await assertFlush();

            await viewport.evaluate((el) => {
                el.scrollTop = el.scrollHeight;
            });
            await assertFlush();
        });
    });

    test.describe('E2eScrollbarViewportBoundId', () => {
        test('keeps a consumer-bound [id] instead of overwriting it with a generated one', async ({ page }) => {
            await page.goto('/E2eScrollbarViewportBoundId');

            const viewport = page.locator('[kbqScrollbarViewport]');

            await expect(viewport).toBeVisible();
            await expect(viewport).toHaveAttribute('id', 'consumer-bound-viewport-id');
        });
    });

    test.describe('E2eScrollbarStacking', () => {
        // `elementFromPoint` follows paint order, so these assertions cover both what is drawn on top and
        // what a click at that point would reach.
        const topmostAt = (page: Page, x: number, y: number) =>
            page.evaluate(
                ([px, py]) => {
                    const element = document.elementFromPoint(px, py);

                    if (!element) return null;

                    return element.closest('kbq-scrollbar-track')
                        ? 'track'
                        : (element.closest('[data-testid]')?.getAttribute('data-testid') ?? element.tagName);
                },
                [x, y]
            );

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eScrollbarStacking');
        });

        test('the track stays above content stacked inside the viewport', async ({ page }) => {
            const bar = page.locator('.kbq-scrollbar-track__bar_vertical');
            const header = page.getByTestId('e2eScrollbarStackingStickyHeader');

            const barBox = (await bar.boundingBox())!;
            const headerBox = (await header.boundingBox())!;

            // A point covered by both the vertical bar and the `z-index: 100` sticky header.
            const x = barBox.x + barBox.width / 2;
            const y = headerBox.y + headerBox.height / 2;

            await expect.poll(() => topmostAt(page, x, y)).toBe('track');
        });

        test('the track does not paint above page-level layers outside the viewport', async ({ page }) => {
            const sibling = page.getByTestId('e2eScrollbarStackingSibling');
            const bar = page.locator('.kbq-scrollbar-track__bar_vertical');

            const barBox = (await bar.boundingBox())!;
            const siblingBox = (await sibling.boundingBox())!;

            // A point covered by both the vertical bar and the `z-index: 1` sibling that follows the viewport.
            const x = barBox.x + barBox.width / 2;
            const y = siblingBox.y + siblingBox.height / 2;

            await expect.poll(() => topmostAt(page, x, y)).toBe('e2eScrollbarStackingSibling');
        });
    });
});
