import { expect, type Locator, type Page, test } from '@playwright/test';
import {
    e2eDisableResizeObserver,
    e2eEnableDarkTheme,
    e2eExpectNoScrollbarAfterFlash,
    e2eExpectPanelSearchSurface
} from '../../e2e/utils';

// Mirrors NESTED_PANEL_LEFT_PADDING / NESTED_PANEL_TOP_PADDING from dropdown-trigger.directive.ts.
// Inlined because the playwright runner is Node-only and cannot load the Angular bundle.
const NESTED_PANEL_LEFT_PADDING = 8;
const NESTED_PANEL_TOP_PADDING = 4;

test.describe('KbqDropdownModule', () => {
    test.describe('E2eDropdownStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eDropdownStates');
        const getDropdownTrigger = (page: Page) => page.getByTestId('e2eDropdownTrigger');
        const getSubmenuTrigger = (page: Page) => page.getByTestId('e2eSubmenuTrigger');
        const getSubmenu2ItemWithIcon = (page: Page) => page.getByTestId('e2eSubmenu2ItemWithIcon');

        test('animates the root entrance but opens nested panels without motion', async ({ page }) => {
            await page.emulateMedia({ reducedMotion: 'no-preference' });
            await page.addInitScript(() => {
                document.addEventListener('transitionrun', (event) => {
                    const panel = event.target;

                    if (
                        panel instanceof HTMLElement &&
                        panel.classList.contains('kbq-dropdown__panel') &&
                        (event.propertyName === 'opacity' || event.propertyName === 'transform')
                    ) {
                        panel.setAttribute('data-e2e-transition', 'true');
                    }
                });
            });
            await page.goto('/E2eDropdownMotion');
            await getDropdownTrigger(page).click();
            await expect(page.locator('.kbq-dropdown__panel:not(.kbq-dropdown__panel_nested)')).toHaveAttribute(
                'data-e2e-transition',
                'true'
            );

            await getSubmenuTrigger(page).hover();
            const nestedPanels = page.locator('.kbq-dropdown__panel_nested');

            await expect(nestedPanels).toHaveCount(1);
            await page.getByTestId('e2eSubmenu2Trigger').hover();
            await expect(nestedPanels).toHaveCount(2);

            for (const panel of await nestedPanels.all()) {
                // A transition created on attachment starts by the next frame.
                await panel.evaluate(() =>
                    new Promise(requestAnimationFrame).then(() => new Promise(requestAnimationFrame))
                );
                await expect(panel).not.toHaveAttribute('data-e2e-transition', 'true');
                await expect(panel).toHaveCSS('opacity', '1');
            }
        });

        test('states', async ({ page }) => {
            await page.goto('/E2eDropdownStates');
            const component = getComponent(page);

            await component.scrollIntoViewIfNeeded();
            await getDropdownTrigger(page).click();
            await getSubmenuTrigger(page).hover();

            // The submenu opens through `delay(0, asapScheduler)` plus a change-detection pass and an
            // overlay attach. Without this the keys below can land while the root panel still owns the
            // key manager, which drives the wrong list and leaves the following hover with nothing to
            // resolve. Serial mode used to hide that by keeping the machine idle.
            await expect(page.locator('.cdk-overlay-pane')).toHaveCount(2);

            // Opening by mouse/hover no longer highlights the first item, so the submenu starts with
            // no active item. The first ArrowDown highlights its first item; two more reach the nested
            // trigger ("Item with icon"), which ArrowRight then opens.
            await page.keyboard.press('ArrowDown');
            await page.keyboard.press('ArrowDown');
            await page.keyboard.press('ArrowDown');
            await page.keyboard.press('ArrowRight');
            await getSubmenu2ItemWithIcon(page).hover();
            await expect(component).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(component).toHaveScreenshot('01-dark.png');
        });
    });

    test.describe('E2eDropdownItemAction', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eDropdownItemActionStates');
        const getTrigger = (page: Page) => page.getByTestId('e2eDropdownItemActionTrigger');

        test('states', async ({ page }) => {
            await page.goto('/E2eDropdownItemAction');
            const component = getComponent(page);

            await component.scrollIntoViewIfNeeded();
            await getTrigger(page).click();
            await expect(component).toHaveScreenshot('02-light.png');
            await e2eEnableDarkTheme(page);
            await expect(component).toHaveScreenshot('02-dark.png');
        });

        test('should display tooltip for a truncated item that also has an action', async ({ page }) => {
            await page.goto('/E2eDropdownItemAction');
            await getTrigger(page).click();
            await page.getByTestId('e2eDropdownItemActionTruncated').hover();

            await expect(page.locator('.kbq-tooltip')).toBeVisible();
        });
    });

    test.describe('E2eDropdownSearch', () => {
        const getTrigger = (page: Page) => page.getByTestId('e2eDropdownSearchTrigger');
        const getPanel = (page: Page) => page.locator('.kbq-dropdown__panel');

        test('states', async ({ page }) => {
            await page.goto('/E2eDropdownSearch');

            await getTrigger(page).click();
            // The caret stays in the borderless field while the highlight walks the items: first the
            // plain one, then the selected variant, with the disabled one skipped.
            await page.keyboard.press('ArrowDown');
            await page.keyboard.press('ArrowDown');
            await expect(page.locator('.kbq-dropdown-item_active')).toHaveText('Selected item');
            await expect(getPanel(page)).toHaveScreenshot('04-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getPanel(page)).toHaveScreenshot('04-dark.png');
        });

        test('panel search extends edge-to-edge and edge click focuses input without closing', async ({ page }) => {
            await page.goto('/E2eDropdownSearch');

            await getTrigger(page).click();
            const panel = getPanel(page);
            const formField = panel.locator('.kbq-form-field');
            const container = formField.locator('.kbq-form-field__container');
            const input = formField.locator('input.kbq-input');

            await expect(panel).toBeVisible();
            await e2eExpectPanelSearchSurface(formField);
            await expect(formField).toHaveCSS('margin-left', '-4px');
            await expect(formField).toHaveCSS('margin-right', '-4px');
            await expect(formField).toHaveCSS('margin-top', '-4px');
            await expect(container).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
            await expect(container).toHaveCSS('padding-left', '9px');
            await expect(container).toHaveCSS('padding-right', '9px');
            await expect(container).toHaveCSS('padding-top', '4px');

            const panelBox = (await panel.boundingBox())!;
            const containerBox = (await container.boundingBox())!;

            expect(Math.abs(containerBox.x - panelBox.x)).toBeLessThanOrEqual(1);
            expect(Math.abs(containerBox.x + containerBox.width - (panelBox.x + panelBox.width))).toBeLessThanOrEqual(
                1
            );
            expect(Math.abs(containerBox.y - panelBox.y)).toBeLessThanOrEqual(1);

            await input.blur();
            await expect(input).not.toBeFocused();
            await container.click({ position: { x: 1, y: 1 } });

            await expect(panel).toBeVisible();
            await expect(input).toBeFocused();
        });
    });

    test.describe('E2eDropdownSearchScoping', () => {
        const getPanel = (page: Page) => page.locator('.kbq-dropdown__panel');

        test('panel search does not expand borderless fields nested inside items or wrappers', async ({ page }) => {
            await page.goto('/E2eDropdownSearchScoping');
            await page.getByTestId('e2eDropdownNestedTrigger').click();
            await expect(getPanel(page)).toBeVisible();

            for (const testId of ['e2eNestedInItem', 'e2eNestedInWrapper']) {
                const formField = getPanel(page).getByTestId(testId);
                const container = formField.locator('.kbq-form-field__container');

                await expect(formField).toHaveCSS('margin-left', '0px');
                await expect(formField).toHaveCSS('margin-right', '0px');
                await expect(formField).toHaveCSS('margin-top', '0px');
                await expect(container).toHaveCSS('padding-top', '0px');
                await expect(container).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
            }
        });

        test('panel search extends a top-level field with legacy kbq-form-field_without-borders', async ({ page }) => {
            await page.goto('/E2eDropdownSearchScoping');
            await page.getByTestId('e2eDropdownLegacyTrigger').click();

            const panel = getPanel(page);
            const formField = panel.getByTestId('e2eLegacySearch');
            const container = formField.locator('.kbq-form-field__container');

            await expect(panel).toBeVisible();
            await expect(formField).toHaveClass(/kbq-form-field_without-borders/);
            await expect(formField).not.toHaveClass(/kbq-form-field_no-borders/);
            await e2eExpectPanelSearchSurface(formField);
            await expect(formField).toHaveCSS('margin-left', '-4px');
            await expect(formField).toHaveCSS('margin-right', '-4px');
            await expect(formField).toHaveCSS('margin-top', '-4px');
            await expect(container).toHaveCSS('padding-left', '9px');
            await expect(container).toHaveCSS('padding-right', '9px');
            await expect(container).toHaveCSS('padding-top', '4px');
        });

        test('panel search does not apply negative margin-top or absorbed padding-top to a non-first field', async ({
            page
        }) => {
            await page.goto('/E2eDropdownSearchScoping');
            await page.getByTestId('e2eDropdownNonFirstTrigger').click();

            const panel = getPanel(page);
            const formField = panel.getByTestId('e2eNonFirstSearch');
            const container = formField.locator('.kbq-form-field__container');

            await expect(panel).toBeVisible();
            await expect(formField).toHaveCSS('margin-top', '0px');
            await expect(container).toHaveCSS('padding-top', '0px');
        });
    });

    test.describe('nested dropdown', () => {
        const openNestedScenario = async (page: Page, scenarioId: string) => {
            await page.locator(`#${scenarioId}-trigger`).click();
            const levelOneTrigger = page.locator(`#${scenarioId}-level-one`);

            await expect(levelOneTrigger).toBeVisible();
            await levelOneTrigger.click();
            await expect(page.locator('.cdk-overlay-pane').nth(1).locator('.kbq-dropdown__panel')).toBeVisible();

            return levelOneTrigger;
        };
        const getLevelOnePanel = (page: Page): Locator => page.locator('.cdk-overlay-pane').nth(1);

        test('should position the nested dropdown to the right edge of the trigger in ltr', async ({ page }) => {
            await page.goto('/E2eDropdownNestedLtr');
            const trigger = await openNestedScenario(page, 'dropdown_nested_ltr_default');

            const triggerBox = (await trigger.boundingBox())!;
            const panelBox = (await getLevelOnePanel(page).boundingBox())!;

            expect(Math.round(triggerBox.x + triggerBox.width)).toBe(
                Math.round(panelBox.x) + NESTED_PANEL_LEFT_PADDING
            );
            expect(Math.round(triggerBox.y)).toBe(Math.round(panelBox.y) + NESTED_PANEL_TOP_PADDING);
        });

        test('should fall back to aligning to the left edge of the trigger in ltr', async ({ page }) => {
            await page.goto('/E2eDropdownNestedLtr');
            const trigger = await openNestedScenario(page, 'dropdown_nested_ltr_fallback');

            const triggerBox = (await trigger.boundingBox())!;
            const panelBox = (await getLevelOnePanel(page).boundingBox())!;

            expect(Math.round(triggerBox.x)).toBe(Math.round(panelBox.x + panelBox.width) - NESTED_PANEL_LEFT_PADDING);
            expect(Math.round(triggerBox.y)).toBe(Math.round(panelBox.y) + NESTED_PANEL_TOP_PADDING);
        });

        test('should position the nested dropdown to the left edge of the trigger in rtl', async ({ page }) => {
            await page.goto('/E2eDropdownNestedRtl');
            const trigger = await openNestedScenario(page, 'dropdown_nested_rtl_default');

            const triggerBox = (await trigger.boundingBox())!;
            const panelBox = (await getLevelOnePanel(page).boundingBox())!;

            // Math.floor (not round) preserved from the karma original — the half-pixel boundary lands here.
            expect(Math.floor(triggerBox.x)).toBe(Math.floor(panelBox.x + panelBox.width) + NESTED_PANEL_LEFT_PADDING);
            expect(Math.floor(triggerBox.y)).toBe(Math.floor(panelBox.y) + NESTED_PANEL_TOP_PADDING);
        });

        test('should fall back to aligning to the right edge of the trigger in rtl', async ({ page }) => {
            await page.goto('/E2eDropdownNestedRtl');
            const trigger = await openNestedScenario(page, 'dropdown_nested_rtl_fallback');

            const triggerBox = (await trigger.boundingBox())!;
            const panelBox = (await getLevelOnePanel(page).boundingBox())!;

            expect(Math.round(triggerBox.x + triggerBox.width)).toBe(
                Math.round(panelBox.x) - NESTED_PANEL_LEFT_PADDING
            );
            expect(Math.round(triggerBox.y)).toBe(Math.round(panelBox.y) + NESTED_PANEL_TOP_PADDING);
        });
    });

    test.describe('with KbqTitle directive', () => {
        test('should display tooltip on the right of an overflown item', async ({ page }) => {
            await page.goto('/E2eDropdownTitleOverflow');
            await page.getByTestId('dropdown_title_overflow_trigger').click();
            await page.getByTestId('dropdown_title_overflow_plain').hover();

            const tooltip = page.locator('.kbq-tooltip');

            await expect(tooltip).toBeVisible();
            await expect(tooltip).toHaveClass(/kbq-tooltip_placement-right/);
        });

        test('should display tooltip on the right of a complex overflown item', async ({ page }) => {
            await page.goto('/E2eDropdownTitleOverflow');
            await page.getByTestId('dropdown_title_overflow_trigger').click();
            await page.getByTestId('dropdown_title_overflow_complex').hover();

            const tooltip = page.locator('.kbq-tooltip');

            await expect(tooltip).toBeVisible();
            await expect(tooltip).toHaveClass(/kbq-tooltip_placement-right/);
        });

        test('should keep an explicit kbqPlacement on the item', async ({ page }) => {
            await page.goto('/E2eDropdownTitleOverflow');
            await page.getByTestId('dropdown_title_overflow_trigger').click();
            await page.getByTestId('dropdown_title_overflow_explicit').hover();

            const tooltip = page.locator('.kbq-tooltip');

            await expect(tooltip).toBeVisible();
            await expect(tooltip).toHaveClass(/kbq-tooltip_placement-top/);
        });

        test('should open the tooltip on the left when the item sits at the right viewport edge', async ({ page }) => {
            await page.goto('/E2eDropdownTitleOverflowRightEdge');
            await page.getByTestId('dropdown_title_right_edge_trigger').click();
            await page.getByTestId('dropdown_title_right_edge_item').hover();

            const tooltip = page.locator('.kbq-tooltip');

            await expect(tooltip).toBeVisible();
            await expect(tooltip).toHaveClass(/kbq-tooltip_placement-left/);
        });
    });

    test.describe('E2eDropdownScrollbar', () => {
        const getTrigger = (page: Page) => page.getByTestId('e2eDropdownScrollbarTrigger');
        const getPanel = (page: Page) => page.locator('.kbq-dropdown__panel');
        const getTrack = (page: Page) => getPanel(page).locator('kbq-scrollbar-track');
        const getVerticalThumb = (page: Page) =>
            getPanel(page).locator('.kbq-scrollbar-track__bar_vertical .kbq-scrollbar-track__thumb');

        test.beforeEach(async ({ page }) => {
            await page.goto('/E2eDropdownScrollbar');
            await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 });
            await getTrigger(page).click();
            await expect(getPanel(page)).toBeVisible();
        });

        test('flashes the track on open, then fades it', async ({ page }) => {
            const track = getTrack(page);

            await expect(track).toHaveCSS('opacity', '1');
            await expect(track).toHaveCSS('opacity', '0');
        });

        test('hides the native scrollbar and reveals the custom track on hover', async ({ page }) => {
            await expect(getPanel(page)).toHaveClass(/kbq-scrollbar-viewport_native-scrollbar-hidden/);

            const track = getTrack(page);

            await expect(track).toBeAttached();
            await expect(track).toHaveCSS('opacity', '0');

            await getPanel(page).hover();
            await expect(track).toHaveCSS('opacity', '1');
        });

        test('clicking the scrollbar thumb does not close the dropdown', async ({ page }) => {
            await getPanel(page).hover();
            await getVerticalThumb(page).click();

            await expect(getPanel(page)).toBeVisible();
        });

        test('dragging the scrollbar thumb and releasing over an item does not close the dropdown', async ({
            page
        }) => {
            await getPanel(page).hover();

            const thumb = getVerticalThumb(page);

            await expect(thumb).toBeVisible();

            const box = (await thumb.boundingBox())!;

            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            await page.mouse.down();
            await page.mouse.move(box.x - 40, box.y + 120, { steps: 10 });
            await page.mouse.up();

            await expect(getPanel(page)).toBeVisible();
        });

        test('renders the custom scrollbar', async ({ page }) => {
            const track = getTrack(page);

            await getPanel(page).hover();
            await expect(track).toHaveCSS('opacity', '1');
            await expect(getPanel(page)).toHaveScreenshot('03-light.png');
        });

        test('scrolling the panel content does not reposition the overlay', async ({ page }) => {
            const triggerMeasured = await page.evaluate(() => {
                const trigger = document.querySelector('[data-testid="e2eDropdownScrollbarTrigger"]')!;
                const panel = document.querySelector('.kbq-dropdown__panel') as HTMLElement;
                const original = Element.prototype.getBoundingClientRect;
                let count = 0;

                Element.prototype.getBoundingClientRect = function (this: Element) {
                    if (this === trigger) {
                        count++;
                    }

                    return original.apply(this);
                };

                try {
                    panel.scrollTop = 50;
                    panel.dispatchEvent(new Event('scroll'));
                } finally {
                    Element.prototype.getBoundingClientRect = original;
                }

                return count;
            });

            expect(triggerMeasured).toBe(0);
        });
    });

    test.describe('E2eDropdownSafeArea', () => {
        test('keeps a sibling crossed en route to the submenu at its default background', async ({ page }) => {
            await page.goto('/E2eDropdownSafeArea');
            await page.getByTestId('e2eDropdownSafeAreaTrigger').click();

            const nested = page.getByTestId('e2eDropdownSafeAreaNested');
            const crossed = page.getByTestId('e2eDropdownSafeAreaCrossed');
            const neutral = page.getByTestId('e2eDropdownSafeAreaNeutral');

            await nested.hover();
            await expect(page.locator('.cdk-overlay-pane')).toHaveCount(2);

            const nestedBox = (await nested.boundingBox())!;
            const crossedBox = (await crossed.boundingBox())!;

            // Leaves the trigger diagonally, staying inside the safe triangle that reaches the submenu,
            // and lands on the sibling row on the way.
            await page.mouse.move(nestedBox.x + 10, nestedBox.y + nestedBox.height / 2);
            await page.mouse.move(nestedBox.x + nestedBox.width - 10, crossedBox.y + crossedBox.height / 2, {
                steps: 8
            });

            // The safe area is holding the submenu open, and the crossed row is DOM-focused.
            await expect(page.locator('.cdk-overlay-pane')).toHaveCount(2);
            await expect(crossed).toHaveClass(/cdk-focused/);

            // The suppression rule lives on the panel, so it has to win over the focused row's hover paint.
            const crossedBackground = await crossed.evaluate((el) => getComputedStyle(el).backgroundColor);
            const neutralBackground = await neutral.evaluate((el) => getComputedStyle(el).backgroundColor);

            expect(crossedBackground).toBe(neutralBackground);
        });
    });

    test.describe('E2eDropdownPanelWidth', () => {
        test('keeps a panel narrower than panelMinWidth inside its own pane', async ({ page }) => {
            await page.goto('/E2eDropdownPanelWidth');
            await page.getByTestId('e2eDropdownPanelWidthTrigger').click();

            const pane = page.locator('.cdk-overlay-pane');
            const panel = page.locator('.kbq-dropdown__panel');

            await expect(panel).toBeVisible();

            const paneBox = (await pane.boundingBox())!;
            const panelBox = (await panel.boundingBox())!;

            expect(Math.round(paneBox.width)).toBe(150);
            expect(Math.round(panelBox.width)).toBe(Math.round(paneBox.width));
        });
    });

    test.describe('E2eDropdownScrollbarNoOverflow', () => {
        const getPanel = (page: Page) => page.locator('.kbq-dropdown__panel');

        test('a short dropdown with a footer stays uncollapsed and shows no scrollbar', async ({ page }) => {
            await e2eDisableResizeObserver(page);
            await page.goto('/E2eDropdownScrollbarNoOverflow');
            await page.getByTestId('e2eDropdownNoOverflowTrigger').click();

            const panel = getPanel(page);

            await e2eExpectNoScrollbarAfterFlash(panel);
        });
    });

    test.describe('E2eDropdownIconButtonTrigger', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eDropdownIconButtonTriggerStates');
        const getTrigger = (page: Page) => page.getByTestId('e2eDropdownIconButtonTrigger');
        const getDisabledTrigger = (page: Page) => page.getByTestId('e2eDropdownIconButtonDisabledTrigger');

        test('states', async ({ page }) => {
            await page.goto('/E2eDropdownIconButtonTrigger');
            const component = getComponent(page);
            const trigger = getTrigger(page);
            const disabledTrigger = getDisabledTrigger(page);

            await component.scrollIntoViewIfNeeded();

            await expect(trigger).not.toHaveClass(/kbq-active/);
            await expect(disabledTrigger).toHaveClass(/kbq-disabled/);
            await expect(disabledTrigger).not.toHaveClass(/kbq-active/);

            await trigger.click();
            await expect(page.locator('.kbq-dropdown__panel')).toBeVisible();
            await expect(trigger).toHaveClass(/kbq-active/);
            await expect(disabledTrigger).not.toHaveClass(/kbq-active/);

            const viewport = page.viewportSize()!;

            await page.mouse.move(viewport.width - 1, viewport.height - 1);

            await expect(component).toHaveScreenshot('05-light.png');
            await e2eEnableDarkTheme(page);
            await expect(component).toHaveScreenshot('05-dark.png');

            await page.keyboard.press('Escape');
            await expect(page.locator('.kbq-dropdown__panel')).toBeHidden();
            await expect(trigger).not.toHaveClass(/kbq-active/);
        });
    });
});
