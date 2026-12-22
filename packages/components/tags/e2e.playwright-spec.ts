import { expect, type Locator, type Page, test } from '@playwright/test';
import { e2eEnableDarkTheme, e2eResolveCssValue } from '../../e2e/utils';

test.describe('KbqTagModule', () => {
    test.describe('E2eTagStateAndStyle', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eTagStateAndStyle');
        const getScreenshotTarget = (locator: Locator): Locator => locator.getByTestId('e2eScreenshotTarget');

        test('states', async ({ page }) => {
            await page.goto('/E2eTagStateAndStyle');
            await expect(getScreenshotTarget(getComponent(page))).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getScreenshotTarget(getComponent(page))).toHaveScreenshot('01-dark.png');
        });
    });

    test.describe('E2eTagEditable', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eTagEditable');
        const getLastTag = (locator: Locator): Locator => locator.locator('kbq-tag').last();

        test('editable', async ({ page }) => {
            await page.goto('/E2eTagEditable');
            const component = getComponent(page);

            await getLastTag(component).dblclick();

            await expect(component).toHaveScreenshot('02-light.png');
            await e2eEnableDarkTheme(page);
            await expect(component).toHaveScreenshot('02-dark.png');
        });
    });

    test.describe('E2eTagAutocompleteStates', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eTagAutocompleteStates');
        const getAutocompleteInput = (page: Page): Locator => page.getByTestId('e2eTagAutocompleteInput');

        test('states', async ({ page }) => {
            await page.goto('/E2eTagAutocompleteStates');
            await getAutocompleteInput(page).focus();
            await page.keyboard.press('ArrowDown');
            await expect(getComponent(page)).toHaveScreenshot('03-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('03-dark.png');
        });
    });

    test.describe('E2eTagInputStates', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eTagInputStates');
        const getTagInput = (page: Page): Locator => page.getByTestId('e2eTagInput');

        test('states', async ({ page }) => {
            await page.goto('/E2eTagInputStates');
            await getTagInput(page).focus();
            await expect(getComponent(page)).toHaveScreenshot('04-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('04-dark.png');
        });
    });

    for (const [theme, switchTheme] of [
        ['light', async () => {}],
        ['dark', e2eEnableDarkTheme]
    ] as const) {
        test(`keeps each tag remove icon color in an invalid field (${theme})`, async ({ page }) => {
            await page.goto('/E2eTagInputValidationColors');
            await switchTheme(page);

            const field = page.getByTestId('e2eTagInputValidationColors').locator('kbq-form-field');
            const icons = field.locator('.kbq-tag-remove');
            const input = field.getByRole('textbox');
            const prefix = field.locator('.kbq-prefix');

            await expect(icons).toHaveCount(3);
            await expect(field).not.toHaveClass(/kbq-form-field_invalid/);
            const readColors = () =>
                icons.evaluateAll((elements) =>
                    elements.map((element) => getComputedStyle(element).webkitTextFillColor)
                );
            const colors = await readColors();

            expect(new Set(colors).size).toBe(3);

            await input.focus();
            await input.blur();
            await expect(field).toHaveClass(/kbq-form-field_invalid/);
            await expect(prefix).toHaveCSS(
                '-webkit-text-fill-color',
                await e2eResolveCssValue(field, 'color', 'var(--kbq-form-field-states-error-text)')
            );
            await expect.poll(readColors).toEqual(colors);
        });
    }

    test.describe('E2eTagListStates', () => {
        const getComponent = (page: Page): Locator => page.getByTestId('e2eTagListStates');

        test('states', async ({ page }) => {
            await page.goto('/E2eTagListStates');
            await expect(getComponent(page)).toHaveScreenshot('05-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('05-dark.png');
        });
    });

    test.describe('copying tags', () => {
        test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

        const copy = async (page: Page) => {
            await page.keyboard.press('ControlOrMeta+c');

            return page.evaluate(() => navigator.clipboard.readText());
        };

        test('copies the focused tag or the selection in display order without moving focus', async ({ page }) => {
            await page.goto('/E2eTagInputValidationColors');
            const field = page.getByTestId('e2eTagInputValidationColors');
            const tags = field.locator('kbq-tag');

            await field.getByRole('textbox').press('ArrowLeft');
            await expect(tags.last()).toBeFocused();
            const focused = await copy(page);

            expect(focused).toBe('error');

            await page.keyboard.press('Space');
            await page.keyboard.press('Home');
            await page.keyboard.press('Space');
            await page.keyboard.press('ArrowRight');

            const selected = await copy(page);

            expect(selected).toBe('contrast-fade\nerror');
            await expect(tags.nth(1)).toBeFocused();
            await expect(field.locator('.kbq-selected')).toHaveText(['contrast-fade', 'error']);
            await expect(tags).toHaveCount(3);
        });

        test('copies all tags in autocomplete and preserves native copying in the search input', async ({ page }) => {
            await page.goto('/E2eTagAutocompleteStates');
            const input = page.getByTestId('e2eTagAutocompleteInput');
            const list = page.locator('kbq-tag-list').filter({ has: input });

            // Activating the first suggestion returns focus to the input and clears any tag selection.
            await input.focus();
            await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
            await input.press('ControlOrMeta+a');
            await expect(list.locator('kbq-tag').last()).toBeFocused();
            const all = await copy(page);

            expect(all).toBe('Tag\nTag\nTag\nTag\nTag');
            await expect(list.locator('.kbq-selected')).toHaveCount(5);

            await input.fill('Option');
            await input.press('ArrowDown');
            await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
            await input.evaluate((element: HTMLInputElement) => element.setSelectionRange(1, 4));
            const text = await copy(page);

            expect(text).toBe('pti');
            await expect(input).toBeFocused();
            await expect(input).toHaveValue('Option');
            await expect(input).toHaveAttribute('aria-expanded', 'true');
        });
    });

    test.describe('E2eTagInputSeparators', () => {
        test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

        const getComponent = (page: Page): Locator => page.getByTestId('e2eTagInputSeparators');
        const getInput = (page: Page): Locator => page.getByTestId('e2eTagInputSeparatorsInput');
        const getTags = (component: Locator): Locator => component.locator('kbq-tag');

        const pasteFromClipboard = async (page: Page, target: Locator, text: string) => {
            await page.evaluate((value) => navigator.clipboard.writeText(value), text);
            await target.click();
            await page.keyboard.press('ControlOrMeta+v');
        };

        test('creates a tag on Enter while typing', async ({ page }) => {
            await page.goto('/E2eTagInputSeparators');
            const input = getInput(page);

            await input.fill('typed-tag');
            await input.press('Enter');

            await expect(getTags(getComponent(page))).toHaveText(['typed-tag']);
        });

        test('does not end the tag on Space while typing, since it is a paste-only separator', async ({ page }) => {
            await page.goto('/E2eTagInputSeparators');
            const input = getInput(page);

            await input.pressSequentially('two words');

            await expect(getTags(getComponent(page))).toHaveCount(0);
            await expect(input).toHaveValue('two words');
        });

        test('splits pasted text on whitespace, via the keyless `appliesTo: paste` separator', async ({ page }) => {
            await page.goto('/E2eTagInputSeparators');
            const input = getInput(page);

            await pasteFromClipboard(page, input, 'alpha beta\tgamma\ndelta');

            await expect(getTags(getComponent(page))).toHaveText(['alpha', 'beta', 'gamma', 'delta']);
        });

        test('splits pasted text on Enter, a separator shared by both contexts', async ({ page }) => {
            await page.goto('/E2eTagInputSeparators');
            const input = getInput(page);

            await pasteFromClipboard(page, input, 'first\nsecond');

            await expect(getTags(getComponent(page))).toHaveText(['first', 'second']);
        });
    });

    test.describe('E2eTagAutocompleteRelativeToCaret', () => {
        const getInput = (page: Page) => page.getByTestId('e2eTagAutocompleteInput');
        const getPanel = (page: Page) => page.locator('.kbq-autocomplete-panel');

        test('opens the panel from the caret of the input, as wide as its options', async ({ page }) => {
            await page.goto('/E2eTagAutocompleteRelativeToCaret');

            const input = getInput(page);

            await input.click();
            await input.pressSequentially('a');
            await expect(getPanel(page)).toBeVisible();

            // The caret of a single-line input: its padding box plus the width of the typed text.
            const caretX = await input.evaluate((element: HTMLInputElement) => {
                const style = getComputedStyle(element);
                const context = document.createElement('canvas').getContext('2d')!;

                context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

                const { left } = element.getBoundingClientRect();

                return (
                    left +
                    parseFloat(style.borderLeftWidth) +
                    parseFloat(style.paddingLeft) +
                    context.measureText(element.value).width -
                    element.scrollLeft
                );
            });
            const panel = (await getPanel(page).boundingBox())!;
            const field = (await page.getByTestId('e2eTagAutocompleteField').boundingBox())!;

            expect(Math.abs(panel.x - caretX)).toBeLessThanOrEqual(2);
            expect(panel.width).toBeLessThan(field.width);
        });

        test('states', async ({ page }) => {
            await page.goto('/E2eTagAutocompleteRelativeToCaret');

            const input = getInput(page);

            await input.click();
            await input.pressSequentially('a');
            await expect(getPanel(page)).toBeVisible();

            const target = page.getByTestId('e2eTagAutocompleteRelativeToCaret').getByTestId('e2eScreenshotTarget');

            await expect(target).toHaveScreenshot('06-light.png');
            await e2eEnableDarkTheme(page);
            await expect(target).toHaveScreenshot('06-dark.png');
        });
    });

    test.describe('E2eTagRemoveNative', () => {
        test('removes the tag once and does not edit or select it', async ({ page }) => {
            await page.goto('/E2eTagRemoveNative');

            const remove = page.getByRole('button', { name: 'Удалить' });

            await expect(remove).toHaveAttribute('type', 'button');
            await page.getByTestId('e2eTagRemoveBefore').focus();
            // The selectable tag is a tab stop of its own, ahead of the remove button inside it.
            await page.keyboard.press('Tab');
            await page.keyboard.press('Tab');
            await expect(remove).toBeFocused();
            // A standalone selectable tag selects itself when it takes keyboard focus. The remove
            // control must leave that selection alone and must not start editing.
            await expect(page.getByTestId('e2eTagRemoveSelections')).toHaveText('1');
            await expect(page.locator('kbq-tag.kbq-selected')).toHaveCount(1);

            await page.keyboard.press('Enter');
            await expect(page.getByTestId('e2eTagRemoveClicks')).toHaveText('1');
            await expect(page.getByTestId('e2eTagRemoveRemoved')).toHaveText('1');

            await page.keyboard.press('Space');
            await expect(page.getByTestId('e2eTagRemoveClicks')).toHaveText('2');
            await expect(page.getByTestId('e2eTagRemoveRemoved')).toHaveText('2');

            await remove.click();
            await expect(page.getByTestId('e2eTagRemoveClicks')).toHaveText('3');
            await expect(page.getByTestId('e2eTagRemoveRemoved')).toHaveText('3');
            await expect(page.getByTestId('e2eTagRemoveEdits')).toHaveText('0');
            await expect(page.getByTestId('e2eTagRemoveSelections')).toHaveText('1');
            await expect(page.locator('kbq-tag.kbq-tag_editing')).toHaveCount(0);
            await expect(page.locator('kbq-tag.kbq-selected')).toHaveCount(1);
        });
    });
});
