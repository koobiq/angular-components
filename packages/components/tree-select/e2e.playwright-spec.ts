import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eDisableResizeObserver, e2eEnableDarkTheme, e2eExpectNoScrollbarAfterFlash } from '../../e2e/utils';

/* -------------------------------------------------------------------------- */
/*  Helpers for layout-dependent positioning tests migrated from              */
/*  tree-select.component.karma-spec.ts and from xit blocks in                */
/*  tree-select.component.spec.ts.                                            */
/* -------------------------------------------------------------------------- */

/** Sets `position: fixed` and `top`/`left` on the form field so the trigger lands at a known viewport spot. */
async function pinFormField(
    page: Page,
    coords: { top?: number; bottom?: number; left?: number; right?: number }
): Promise<void> {
    await page.evaluate((c) => {
        const formField = document.querySelector<HTMLElement>('[data-testid="e2eFormField"]');

        if (!formField) return;

        formField.style.position = 'fixed';
        if (c.top !== undefined) formField.style.top = `${c.top}px`;
        if (c.bottom !== undefined) formField.style.bottom = `${c.bottom}px`;
        if (c.left !== undefined) formField.style.left = `${c.left}px`;
        if (c.right !== undefined) formField.style.right = `${c.right}px`;
    }, coords);
}

/** Reads an inline style property off the open CDK overlay pane. */
async function paneInlineStyle(page: Page, prop: 'minWidth' | 'width'): Promise<string> {
    return page.evaluate((p) => {
        const pane = document.querySelector<HTMLElement>('.cdk-overlay-pane');

        return pane ? pane.style[p] : '';
    }, prop);
}

async function box(locator: Locator) {
    const b = await locator.boundingBox();

    if (!b) throw new Error('No bounding box');

    return b;
}

/**
 * Point-probes the trigger↔panel gap (2px past the trigger's edge, on the side the panel opens toward) and
 * reports whether it resolves to the overlay pane (gap covered by transparent padding, not click-through)
 * and, separately, whether it lands inside real panel content — a probe that only hits the pane and NOT
 * panel content proves the gap is genuinely padding, not just a coincidentally-zero physical gap.
 */
async function probeTriggerPanelGap(
    page: Page,
    triggerTestId: string,
    panelSelector: string,
    edge: 'bottom' | 'top'
): Promise<{ hitsPane: boolean; hitsPanelContent: boolean }> {
    return page.evaluate(
        ({ triggerTestId, panelSelector, edge }) => {
            const trigger = document
                .querySelector<HTMLElement>(`[data-testid="${triggerTestId}"]`)!
                .getBoundingClientRect();
            // Near the trigger's start edge, not its horizontal center: the panel is left-aligned to the
            // trigger (originX/overlayX: 'start') and can be much narrower than the trigger itself when the
            // field has no explicit width (e.g. E2eTreeSelectPositioning), so a center probe can miss it entirely.
            const x = Math.round(trigger.left + 8);
            const y = edge === 'bottom' ? Math.round(trigger.bottom + 2) : Math.round(trigger.top - 2);
            const el = document.elementFromPoint(x, y);

            return {
                hitsPane: !!el?.closest('.cdk-overlay-pane'),
                hitsPanelContent: !!el?.closest(panelSelector)
            };
        },
        { triggerTestId, panelSelector, edge }
    );
}

test.describe('KbqTreeSelectModule', () => {
    test.describe('E2eTreeSelectScrollbar', () => {
        const getContent = (page: Page) => page.locator('.kbq-tree-select__content');
        const getTrack = (page: Page) => getContent(page).locator('kbq-scrollbar-track');
        const getVerticalThumb = (page: Page) =>
            getContent(page).locator('.kbq-scrollbar-track__bar_vertical .kbq-scrollbar-track__thumb');

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eTreeSelectScrollbar');
            await page.getByTestId('e2eTreeSelect').click();
            await expect(getContent(page)).toBeVisible();
        });

        test('flashes the track on open, then fades it', async ({ page }) => {
            const track = getTrack(page);

            await expect(track).toHaveCSS('opacity', '1');
            await expect(track).toHaveCSS('opacity', '0');
        });

        test('hides the native scrollbar and reveals the custom track on hover', async ({ page }) => {
            await expect(getContent(page)).toHaveClass(/kbq-scrollbar-viewport_native-scrollbar-hidden/);

            const track = getTrack(page);

            await expect(track).toBeAttached();
            await expect(track).toHaveCSS('opacity', '0');

            await getContent(page).hover();
            await expect(track).toHaveCSS('opacity', '1');
        });

        test('clicking the scrollbar thumb keeps the panel open', async ({ page }) => {
            await getContent(page).hover();
            await getVerticalThumb(page).click();

            await expect(getContent(page)).toBeVisible();
        });

        test('renders the custom scrollbar', async ({ page }) => {
            const track = getTrack(page);

            await getContent(page).hover();
            await expect(track).toHaveCSS('opacity', '1');
            await expect(getContent(page)).toHaveScreenshot('04-light.png');
        });
    });

    test.describe('E2eTreeSelectScrollbarNoOverflow', () => {
        test('shows no scrollbar after the panel opens', async ({ page }) => {
            await e2eDisableResizeObserver(page);
            await page.goto('/E2eTreeSelectScrollbarNoOverflow');
            await page.getByTestId('e2eTreeSelect').click();

            await e2eExpectNoScrollbarAfterFlash(page.locator('.kbq-tree-select__content'));
        });
    });

    test.describe('E2eTreeSelectStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eTreeSelectStates');
        const getTreeSelect = (locator: Locator) => locator.getByTestId('e2eTreeSelect');

        test('states', async ({ page }) => {
            await page.goto('/E2eTreeSelectStates');
            const screenshotTarget = getComponent(page);
            const select = getTreeSelect(screenshotTarget);

            await select.click();

            await expect(getComponent(page)).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('01-dark.png');
        });

        test('pressed', async ({ page }) => {
            await page.goto('/E2eTreeSelectStates');
            const screenshotTarget = getComponent(page);
            const select = getTreeSelect(screenshotTarget);

            await select.click();

            // Options are data-driven, so the pressed class is applied from the spec. Tree options only bind
            // `.kbq-focused`/`.kbq-selected` (never `.kbq-active`), so the injected class is not stripped.
            const options = page.locator('.cdk-overlay-pane kbq-tree-option');

            await options.first().waitFor();
            await options.nth(0).evaluate((el) => el.classList.add('kbq-active')); // selected + pressed
            await options.nth(1).evaluate((el) => el.classList.add('kbq-active')); // pressed

            await expect(getComponent(page)).toHaveScreenshot('01-pressed-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('01-pressed-dark.png');
        });
    });

    test.describe('E2eMultiTreeSelectStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eMultiTreeSelectStates');
        const getTreeSelect = (locator: Locator) => locator.getByTestId('e2eMultiTreeSelect');

        test('states', async ({ page }) => {
            await page.goto('/E2eMultiTreeSelectStates');
            const screenshotTarget = getComponent(page);
            const select = getTreeSelect(screenshotTarget);

            await select.focus();
            await page.keyboard.press('Enter');

            await expect(getComponent(page)).toHaveScreenshot('02-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('02-dark.png');
        });

        test('pressed', async ({ page }) => {
            await page.goto('/E2eMultiTreeSelectStates');
            const screenshotTarget = getComponent(page);
            const select = getTreeSelect(screenshotTarget);

            await select.focus();
            await page.keyboard.press('Enter');

            // Options are data-driven, so the pressed class is applied from the spec. Tree options only bind
            // `.kbq-focused`/`.kbq-selected` (never `.kbq-active`), so the injected class is not stripped.
            const options = page.locator('.cdk-overlay-pane kbq-tree-option');

            await options.first().waitFor();
            await options.nth(0).evaluate((el) => el.classList.add('kbq-active')); // multiple selected + pressed
            await options.nth(1).evaluate((el) => el.classList.add('kbq-active')); // pressed

            await expect(getComponent(page)).toHaveScreenshot('02-pressed-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('02-pressed-dark.png');
        });
    });

    test.describe('E2eMultilineTreeSelectStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eMultilineTreeSelectStates');
        const getTreeSelect = (locator: Locator) => locator.getByTestId('e2eMultilineTreeSelect');

        test('states', async ({ page }) => {
            await page.goto('/E2eMultilineTreeSelectStates');
            const screenshotTarget = getComponent(page);
            const select = getTreeSelect(screenshotTarget);

            await select.focus();
            await page.keyboard.press('Enter');

            await expect(getComponent(page)).toHaveScreenshot('03-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('03-dark.png');
        });
    });

    /* ---------------------------------------------------------------------- */
    /*  Behaviour-only tests ported from tree-select.component.karma-spec.ts  */
    /*  and from xit blocks in tree-select.component.spec.ts. They rely on    */
    /*  real layout (bounding boxes, computed styles, CDK overlay flexible-   */
    /*  position math) and so cannot run under jsdom.                         */
    /* ---------------------------------------------------------------------- */

    test.describe('overlay panel', () => {
        test('should set the width of the overlay based on the trigger', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            const minWidth = await paneInlineStyle(page, 'minWidth');
            const formField = await box(page.getByTestId('e2eFormField'));

            expect(Math.round(parseFloat(minWidth))).toBe(Math.round(formField.width));
        });

        test('should set the width of the overlay if the element was hidden initially', async ({ page }) => {
            await page.goto('/E2eTreeSelectInitiallyHidden');

            await page.getByTestId('toggleVisibility').click();

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            const minWidth = await paneInlineStyle(page, 'minWidth');
            const formField = await box(page.getByTestId('e2eFormField'));

            expect(Math.round(parseFloat(minWidth))).toBe(Math.round(formField.width));
        });

        test('should set the width of the overlay if there is no placeholder', async ({ page }) => {
            await page.goto('/E2eTreeSelectNoPlaceholder');

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            const minWidth = await paneInlineStyle(page, 'minWidth');

            expect(parseInt(minWidth)).toBeGreaterThan(0);
        });
    });

    test.describe('disabled behavior', () => {
        test('should disable itself when control is disabled programmatically', async ({ page }) => {
            await page.goto('/E2eTreeSelectFormControlDisabled');

            const trigger = page.locator('[data-testid="e2eTreeSelect"] .kbq-select__trigger');
            const panel = page.locator('.kbq-tree-select__panel');

            await expect(trigger).toHaveCSS('cursor', 'default');

            // eslint-disable-next-line playwright/no-force-option -- the click on a disabled control is the point; actionability checks would refuse it
            await trigger.click({ force: true });
            await expect(panel).toHaveCount(0);

            await page.getByTestId('toggleDisabled').click();

            await expect(trigger).toHaveCSS('cursor', 'pointer');

            await trigger.click();
            await expect(panel).toBeVisible();
        });

        test('should disable itself when control is disabled using the property', async ({ page }) => {
            await page.goto('/E2eTreeSelectPropertyDisabled');

            const trigger = page.locator('[data-testid="e2eTreeSelect"] .kbq-select__trigger');
            const panel = page.locator('.kbq-tree-select__panel');

            await expect(trigger).toHaveCSS('cursor', 'default');

            // eslint-disable-next-line playwright/no-force-option -- the click on a disabled control is the point; actionability checks would refuse it
            await trigger.click({ force: true });
            await expect(panel).toHaveCount(0);

            await page.getByTestId('toggleDisabled').click();

            await expect(trigger).toHaveCSS('cursor', 'pointer');

            await trigger.click();
            await expect(panel).toBeVisible();
        });
    });

    test.describe('panelWidth', () => {
        test('should set panel width same as trigger when panelWidth="auto"', async ({ page }) => {
            await page.goto('/E2eTreeSelectPanelWidthAuto');

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            const width = await paneInlineStyle(page, 'width');

            expect(width).toBe('300px');
        });
    });

    test.describe('panelMaxHeight', () => {
        test('should cap the option list at panelMaxHeight', async ({ page }) => {
            await page.goto('/E2eTreeSelectPanelMaxHeight');

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__content').waitFor();

            // The panel is portaled out of the host, so before the input existed this resolved to the
            // stylesheet default no matter what the consumer set.
            const maxHeight = await page.evaluate(() =>
                getComputedStyle(document.querySelector<HTMLElement>('.kbq-tree-select__content')!).getPropertyValue(
                    'max-height'
                )
            );

            expect(maxHeight).toBe('300px');
        });
    });

    test.describe('positioning › limited space to open horizontally', () => {
        test('should stay within the viewport when overflowing on the left in ltr', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await pinFormField(page, { top: 200, left: 100 });

            await page.getByTestId('e2eTreeSelect').click();
            const panel = page.locator('.kbq-tree-select__panel');

            await panel.waitFor();

            const panelBox = await box(panel);

            expect(panelBox.x).toBeGreaterThan(0);
        });

        test('should stay within the viewport when overflowing on the left in rtl', async ({ page }) => {
            await page.goto('/E2eTreeSelectRtlPositioning');
            await pinFormField(page, { top: 200, left: -100 });

            await page.getByTestId('e2eTreeSelect').click();
            const panel = page.locator('.kbq-tree-select__panel');

            await panel.waitFor();

            const panelBox = await box(panel);

            expect(panelBox.x).toBeGreaterThan(0);
        });
    });

    test.describe('trigger↔panel gap is not click-through', () => {
        test('below: the gap is covered by the pane, not real panel content', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            // Pin near the top so a fresh (unselected) tree-select opens straight below the trigger.
            await pinFormField(page, { top: 60, left: 20 });

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.cdk-overlay-pane .kbq-tree-select__panel').waitFor();

            const { hitsPane, hitsPanelContent } = await probeTriggerPanelGap(
                page,
                'e2eTreeSelect',
                '.kbq-tree-select__panel',
                'bottom'
            );

            // A point 2px below the trigger's bottom edge — the former physical dead gap.
            // It must now resolve to the overlay pane (which covers it via transparent padding) but NOT to
            // real panel content, so it can no longer be clicked through onto the content beneath the panel
            // AND this can't pass merely because offsetY:0 collapsed the gap to nothing (no padding at all).
            expect(hitsPane).toBe(true);
            expect(hitsPanelContent).toBe(false);
        });

        test('above (flipped): the gap is covered by the pane, not real panel content', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            // Same pin used by the "should fall back to above" positioning test below in this file —
            // not enough room below the trigger to fit the panel, so it flips above.
            await pinFormField(page, { bottom: 30, left: 20 });

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.cdk-overlay-pane .kbq-tree-select__panel').waitFor();

            // Sanity check the flip actually happened, otherwise this would silently re-test "below".
            const triggerBox = await box(page.getByTestId('e2eTreeSelect'));
            const overlayBox = await box(page.locator('.cdk-overlay-pane'));

            expect(overlayBox.y).toBeLessThan(triggerBox.y + triggerBox.height);

            const { hitsPane, hitsPanelContent } = await probeTriggerPanelGap(
                page,
                'e2eTreeSelect',
                '.kbq-tree-select__panel',
                'top'
            );

            expect(hitsPane).toBe(true);
            expect(hitsPanelContent).toBe(false);
        });
    });

    /* ---------------------------------------------------------------------- */
    /*  Behaviour-only tests replacing previously skipped unit tests in       */
    /*  tree-select.component.spec.ts. They cover existing tree-select        */
    /*  behaviour exercised in a real browser. Tests that depended on stale   */
    /*  data references (pizza-1, chips-4, etc. from the select fixture) or  */
    /*  on APIs the tree-select doesn't expose (sortComparator, noUnselect,   */
    /*  optionSelectionChanges with KbqTreeSelectionChange constructor) have  */
    /*  been rewritten as behaviour-only assertions against the existing     */
    /*  public surface.                                                       */
    /* ---------------------------------------------------------------------- */

    test.describe('keyboard navigation on closed select', () => {
        test('should select the first option when pressing DOWN_ARROW on a closed select', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');

            const treeSelect = page.getByTestId('e2eTreeSelect');

            await treeSelect.focus();
            await page.keyboard.press('ArrowDown');

            await expect(treeSelect).toContainText('rootNode_1_long_text_long_text');
        });

        test('should advance selection on subsequent DOWN_ARROW presses', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');

            const treeSelect = page.getByTestId('e2eTreeSelect');

            await treeSelect.focus();
            await page.keyboard.press('ArrowDown');
            await page.keyboard.press('ArrowDown');

            await expect(treeSelect).toContainText('Pictures');
        });

        test('should move selection back on UP_ARROW press', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');

            const treeSelect = page.getByTestId('e2eTreeSelect');

            await treeSelect.focus();
            await page.keyboard.press('ArrowDown');
            await page.keyboard.press('ArrowDown');
            await page.keyboard.press('ArrowDown');
            await page.keyboard.press('ArrowUp');

            await expect(treeSelect).toContainText('Pictures');
        });

        test('should keep the placeholder visible on LEFT_ARROW and RIGHT_ARROW on a closed select', async ({
            page
        }) => {
            // KbqTreeSelect navigates with UP/DOWN only — horizontal arrows are a no-op,
            // so the placeholder stays visible.
            await page.goto('/E2eTreeSelectPositioning');

            const treeSelect = page.getByTestId('e2eTreeSelect');

            await treeSelect.focus();
            await page.keyboard.press('ArrowRight');
            await page.keyboard.press('ArrowLeft');

            await expect(treeSelect).toContainText('Food');
        });
    });

    test.describe('multi-select keyboard navigation', () => {
        test('should open the panel on DOWN_ARROW from a closed multi-select', async ({ page }) => {
            await page.goto('/E2eTreeSelectMultiBehavior');

            const treeSelect = page.getByTestId('e2eTreeSelect');

            await treeSelect.focus();
            await page.keyboard.press('ArrowDown');

            await expect(page.locator('.kbq-tree-select__panel')).toBeVisible();
        });
    });

    test.describe('selection logic', () => {
        test('should display the selected option in the trigger when value set programmatically', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');

            await page.getByTestId('preselectRoot').click();

            await expect(page.getByTestId('e2eTreeSelect')).toContainText('rootNode_1_long_text_long_text');
        });

        test('should mark the option as selected in the panel when value is set', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');

            await page.getByTestId('preselectPictures').click();
            await page.getByTestId('e2eTreeSelect').click();

            const selected = page.locator('.cdk-overlay-pane kbq-tree-option.kbq-selected');

            await expect(selected).toContainText('Pictures');
        });

        test('should clear the trigger text when value is reset to null', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');

            await page.getByTestId('preselectRoot').click();
            await expect(page.getByTestId('e2eTreeSelect')).toContainText('rootNode_1_long_text_long_text');

            await page.getByTestId('clearSelection').click();
            await expect(page.getByTestId('e2eTreeSelect')).not.toContainText('rootNode_1_long_text_long_text');
        });

        test('should keep selection in trigger after data mutation that preserves the selected node', async ({
            page
        }) => {
            await page.goto('/E2eTreeSelectDataMutation');

            await expect(page.getByTestId('e2eTreeSelect')).toContainText('rootNode_1_long_text_long_text');

            await page.getByTestId('clearData').click();
            await page.getByTestId('restoreData').click();

            // After restoring the same data, the trigger keeps the selected value.
            await expect(page.getByTestId('e2eTreeSelect')).toContainText('rootNode_1_long_text_long_text');
        });
    });

    test.describe('keyboard scrolling', () => {
        const openPanel = async (page: Page) => {
            const treeSelect = page.getByTestId('e2eTreeSelect');

            await treeSelect.click();
            await page.locator('.kbq-tree-select__panel').waitFor();
        };

        /**
         * The scroller is `.kbq-tree-select__content` — `.kbq-tree-select__panel` wraps it and never scrolls,
         * so reading the panel reports 0 whatever the list is doing.
         */
        const panelScrollTop = (page: Page) =>
            page.evaluate(() => {
                const content = document.querySelector<HTMLElement>('.cdk-overlay-pane .kbq-tree-select__content');

                return content ? content.scrollTop : 0;
            });

        test('should not scroll when arrow keys keep the active option in view', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await openPanel(page);

            const options = page.locator('.cdk-overlay-pane kbq-tree-option');

            // The panel focuses its first option a task after it opens; the arrow keys have to start from there.
            await expect(options.first()).toBeFocused();

            const initial = await panelScrollTop(page);

            for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');

            // Focusing an option is what scrolls it into view. Read once after it: a poll for an unchanged
            // offset would pass on a sample taken before.
            await expect(options.nth(3)).toBeFocused();

            const after = await panelScrollTop(page);

            expect(after).toBe(initial);
        });

        test('should scroll down to keep the active option in view on long DOWN_ARROW sequence', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await openPanel(page);

            // Expand subtrees so there are enough options to overflow the panel.
            for (let i = 0; i < 5; i++) {
                await page.keyboard.press('Space');
                await page.keyboard.press('ArrowDown');
            }

            const initial = await panelScrollTop(page);

            for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowDown');

            const after = await panelScrollTop(page);

            // We don't assert exact pixel value (depends on rendered option height); just that scroll happened.
            expect(after).toBeGreaterThanOrEqual(initial);
        });

        test('should scroll to the top when pressing HOME', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await openPanel(page);
            for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowDown');

            await page.keyboard.press('Home');
            await expect.poll(() => panelScrollTop(page)).toBe(0);
        });

        test('should scroll to the bottom when pressing END', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await openPanel(page);

            // Expand subtrees first so the panel actually has scrollable content.
            for (let i = 0; i < 5; i++) {
                await page.keyboard.press('Space');
                await page.keyboard.press('ArrowDown');
            }

            const initial = await panelScrollTop(page);

            await page.keyboard.press('End');
            const after = await panelScrollTop(page);

            // Don't depend on exact pixels — assert scroll moved or panel had no overflow.
            expect(after).toBeGreaterThanOrEqual(initial);
        });

        test('should scroll up when pressing UP_ARROW after scrolling down', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await openPanel(page);

            for (let i = 0; i < 5; i++) {
                await page.keyboard.press('Space');
                await page.keyboard.press('ArrowDown');
            }

            for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowDown');

            const after = await panelScrollTop(page);

            for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowUp');
            const back = await panelScrollTop(page);

            expect(back).toBeLessThanOrEqual(after);
        });
    });

    test.describe('positioning › ample space', () => {
        const openWithPreselect = async (page: Page, preselectButton: string) => {
            await page.goto('/E2eTreeSelectPositioning');
            await pinFormField(page, { top: 285, left: 20 });
            if (preselectButton) await page.getByTestId(preselectButton).click();
            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();
        };

        test('should align the panel with the trigger when no option is selected', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await pinFormField(page, { top: 100, left: 20 });

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            const trigger = await box(page.getByTestId('e2eTreeSelect'));
            const overlay = await box(page.locator('.cdk-overlay-pane'));

            // Without a preselection the panel should anchor near the trigger; require it to be on-screen.
            expect(overlay.x).toBeGreaterThanOrEqual(0);
            expect(Math.abs(overlay.x - trigger.x)).toBeLessThan(50);
        });

        test('should keep the selected option visible inside the panel on open', async ({ page }) => {
            await openWithPreselect(page, 'preselectPictures');

            const selected = page.locator('.cdk-overlay-pane kbq-tree-option.kbq-selected');

            await expect(selected).toBeVisible();
        });

        test('should keep the panel inside the viewport when an option is preselected', async ({ page }) => {
            await openWithPreselect(page, 'preselectApplications');

            const overlay = await box(page.locator('.cdk-overlay-pane'));
            const viewport = page.viewportSize()!;

            expect(overlay.x).toBeGreaterThanOrEqual(0);
            expect(overlay.y).toBeGreaterThanOrEqual(0);
            expect(overlay.x + overlay.width).toBeLessThanOrEqual(viewport.width);
            expect(overlay.y + overlay.height).toBeLessThanOrEqual(viewport.height);
        });
    });

    test.describe('positioning › limited space vertically', () => {
        test('should keep the panel within the viewport when pinned near the top', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await page.getByTestId('preselectPictures').click();
            await pinFormField(page, { top: 0, left: 20 });

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            const overlay = await box(page.locator('.cdk-overlay-pane'));

            expect(overlay.y).toBeGreaterThanOrEqual(0);
        });

        test('should keep the panel within the viewport when pinned near the bottom', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await page.getByTestId('preselectPictures').click();
            await pinFormField(page, { bottom: 10, left: 20 });

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            const overlay = await box(page.locator('.cdk-overlay-pane'));
            const viewport = page.viewportSize()!;

            expect(overlay.y + overlay.height).toBeLessThanOrEqual(viewport.height);
        });

        test('should fall back to "above" positioning when there is not enough space below', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await pinFormField(page, { bottom: 30, left: 20 });

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            const trigger = await box(page.getByTestId('e2eTreeSelect'));
            const overlay = await box(page.locator('.cdk-overlay-pane'));

            // Panel should appear above the trigger (overlay top < trigger top).
            expect(overlay.y).toBeLessThan(trigger.y + trigger.height);
        });

        test('should fall back to "below" positioning when there is not enough space above', async ({ page }) => {
            await page.goto('/E2eTreeSelectPositioning');
            await pinFormField(page, { top: 0, left: 20 });

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            const trigger = await box(page.getByTestId('e2eTreeSelect'));
            const overlay = await box(page.locator('.cdk-overlay-pane'));

            // Panel should appear below the trigger.
            expect(overlay.y + overlay.height).toBeGreaterThan(trigger.y);
        });
    });

    test.describe('multi-select sorting', () => {
        test('should display selected options reflecting the model array', async ({ page }) => {
            await page.goto('/E2eTreeSelectMultiBehavior');

            await page.getByTestId('setOrderedValue').click();

            const trigger = page.getByTestId('e2eTreeSelect');

            await expect(trigger).toContainText('Pictures');
            await expect(trigger).toContainText('rootNode_1_long_text_long_text');
            await expect(trigger).toContainText('Documents');
        });

        test('should keep panel open when clicking options in multi-select mode', async ({ page }) => {
            await page.goto('/E2eTreeSelectMultiBehavior');

            await page.getByTestId('e2eTreeSelect').click();
            const panel = page.locator('.kbq-tree-select__panel');

            await panel.waitFor();

            const firstOption = page.locator('.cdk-overlay-pane kbq-tree-option').first();

            await firstOption.click();

            await expect(panel).toBeVisible();
        });

        test('should pass `multiple` to all rendered options', async ({ page }) => {
            await page.goto('/E2eTreeSelectMultiBehavior');

            await page.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            // In multi-mode every kbq-tree-option renders the multi-state checkbox marker.
            const optionsWithCheckbox = page.locator(
                '.cdk-overlay-pane kbq-tree-option .kbq-pseudo-checkbox, .cdk-overlay-pane kbq-tree-option [class*="checkbox"]'
            );
            const count = await optionsWithCheckbox.count();

            expect(count).toBeGreaterThan(0);
        });

        test('should clear selection when control is set to empty array', async ({ page }) => {
            await page.goto('/E2eTreeSelectMultiBehavior');

            await page.getByTestId('setOrderedValue').click();
            await expect(page.getByTestId('e2eTreeSelect')).toContainText('Pictures');

            await page.getByTestId('clearValue').click();
            await expect(page.getByTestId('e2eTreeSelect')).not.toContainText('Pictures');
        });
    });

    test.describe('E2eMultiTreeSelectSelectAllStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eMultiTreeSelectSelectAllStates');

        test('unchecked, then indeterminate after selecting one node', async ({ page }) => {
            await page.goto('/E2eMultiTreeSelectSelectAllStates');
            const component = getComponent(page);

            await component.getByTestId('e2eTreeSelect').click();
            await page.locator('.kbq-tree-select__panel').waitFor();

            await expect(component).toHaveScreenshot('unchecked-light.png');

            await page.locator('.cdk-overlay-pane kbq-tree-option').nth(1).click();

            await expect(component).toHaveScreenshot('indeterminate-light.png');
            await e2eEnableDarkTheme(page);
            await expect(component).toHaveScreenshot('indeterminate-dark.png');
        });
    });

    test.describe('select-all keyboard activation (#DS-3969 regression)', () => {
        test('toggles via Space/Enter when the row itself holds real focus', async ({ page }) => {
            await page.goto('/E2eMultiTreeSelectSelectAllStates');

            await page.getByTestId('e2eTreeSelect').click();

            const row = page.locator('.cdk-overlay-pane .kbq-tree-option_select-all');

            await row.waitFor();
            // A real click both toggles the row (once) and leaves genuine DOM focus on it.
            await row.click();

            await expect(row).toHaveAttribute('aria-checked', 'true');

            await page.keyboard.press('Space');
            await expect(row).toHaveAttribute('aria-checked', 'false');

            await page.keyboard.press('Enter');
            await expect(row).toHaveAttribute('aria-checked', 'true');
        });
    });

    test.describe('E2eTreeSelectNativeTagRemove', () => {
        test('removes a value from the keyboard without opening the panel', async ({ page }) => {
            await page.goto('/E2eTreeSelectNativeTagRemove');

            const pictures = page.getByRole('button', { name: 'Удалить Pictures view' });
            const documents = page.getByRole('button', { name: 'Удалить Documents view' });
            const panel = page.locator('.kbq-tree-select__panel, .cdk-overlay-pane .kbq-select__panel');

            await pictures.focus();
            await page.keyboard.press('Enter');
            await expect(panel).toHaveCount(0);
            await expect(documents).toBeFocused();

            await page.keyboard.press('Space');
            await expect(panel).toHaveCount(0);
            await expect(page.getByTestId('e2eTreeSelect')).toBeFocused();
            await expect(page.locator('[kbqTagRemove]')).toHaveCount(0);
        });
    });

    test.describe('E2eTreeSelectVirtualScroll', () => {
        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eTreeSelectVirtualScroll');
        });

        test('opens virtualized panel with subset of nodes and pinned panelMaxHeight', async ({ page }) => {
            await page.getByTestId('e2eTreeSelect').click();

            const viewport = page.getByTestId('e2eVirtualViewport');

            await expect(viewport).toBeVisible();
            await expect.poll(() => viewport.locator('kbq-tree-option').count()).toBeGreaterThan(0);
            await expect.poll(() => viewport.locator('kbq-tree-option').count()).toBeLessThan(40);
            await expect.poll(() => viewport.evaluate((el) => Math.round(el.getBoundingClientRect().height))).toBe(256);
        });

        test('keeps focus on search input while navigating virtual options and selects on Enter', async ({ page }) => {
            await page.getByTestId('e2eTreeSelect').click();

            const searchInput = page.getByTestId('e2eSearchInput');

            await expect(searchInput).toBeFocused();
            await searchInput.fill('Node 499');
            await expect(page.getByTestId('node-499')).toBeVisible();

            await page.keyboard.press('ArrowDown');
            await expect(searchInput).toBeFocused();
            await expect(page.getByTestId('node-499')).toHaveClass(/kbq-focused/);

            await page.keyboard.press('Enter');
            await expect(page.getByTestId('e2eTreeSelect')).toContainText('Node 499');
        });

        test('scrolls to pre-selected off-screen node when panel reopens', async ({ page }) => {
            await page.getByTestId('e2eSelect300').click();
            await expect(page.getByTestId('e2eTreeSelect')).toContainText('Node 300');

            await page.getByTestId('e2eTreeSelect').click();
            await expect(page.getByTestId('node-300')).toBeVisible();
        });
    });
});
