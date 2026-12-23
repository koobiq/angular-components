import { expect, type Locator, type Page, test } from '@playwright/test';
import axe, { type AxeResults, type RunOptions } from 'axe-core';
import { e2eEnableDarkTheme } from '../../e2e/utils';

test.describe('KbqMarkdown', () => {
    const headingGap = (heading: Locator) =>
        heading.evaluate((element) => {
            const previous = element.previousElementSibling?.getBoundingClientRect();
            const article = element.closest('.kbq-markdown')!.getBoundingClientRect();

            return element.getBoundingClientRect().top - (previous?.bottom ?? article.top);
        });

    test('styles prepared HTML with the theme alone', async ({ page }) => {
        await page.goto('/E2eMarkdownPreparedHtml');

        const article = page.getByTestId('article');
        const scroll = article.locator('.kbq-markdown__table-scroll');

        await expect(article.locator('h1')).toHaveCSS('font-size', '24px');
        await expect(article.locator('h1')).toHaveCSS('margin-top', '0px');
        await expect(article.getByTestId('full-width')).toHaveCSS('width', '320px');
        await scroll.press('ArrowRight');
        await expect.poll(() => scroll.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
        await expect.poll(() => article.evaluate((element) => element.scrollWidth)).toBe(320);
    });

    test('removes the first heading gap in prepared HTML and keeps it after content', async ({ page }) => {
        await page.goto('/E2eMarkdownPreparedHtml');

        for (const [size, gap] of [
            ['normal', 20],
            ['big', 24]
        ] as const) {
            const article = page.getByTestId(size);

            await expect.poll(() => headingGap(article.locator('h1'))).toBe(0);
            await expect.poll(() => headingGap(article.locator('ol + h6'))).toBe(gap);
        }
    });

    test('keeps reversed and explicitly numbered list markers inside the article', async ({ page }) => {
        await page.goto('/E2eMarkdownPreparedHtml');
        await page.evaluate(() => document.fonts.ready);

        for (const size of ['normal', 'big']) {
            const article = page.getByTestId(size);
            const list = article.locator('ol[reversed]');
            const space = await list.evaluate((ol) => {
                // Native markers have no DOM rect. Measure their text in the same font as the list.
                const marker = document.createElement('span');

                marker.style.cssText = 'position: absolute; white-space: pre; font-variant-numeric: tabular-nums';
                marker.textContent = ol.getAttribute('start') + '. ';
                ol.appendChild(marker);
                const width = marker.getBoundingClientRect().width;

                marker.remove();

                return ol.querySelector('li')!.getBoundingClientRect().left - ol.getBoundingClientRect().left - width;
            });

            expect(space).toBeGreaterThanOrEqual(0);
            await expect(article.locator('li[value="123456"]')).toHaveCSS('list-style-position', 'inside');
        }
    });

    test('spaces images, code and quotes consistently next to paragraphs and article edges', async ({ page }) => {
        await page.goto('/E2eMarkdownBlockSpacing');

        for (const [size, imageGap, captionGap] of [
            ['normal', 16, 12],
            ['big', 20, 16]
        ] as const) {
            const articles = page.getByTestId(size).getByTestId('edges');

            await expect(articles).toHaveCount(6);
            await expect(page.getByTestId(size).getByTestId('inline').locator('img')).toHaveCSS('display', 'inline');

            for (const article of await articles.all()) {
                const hasImage = (await article.locator('img').count()) > 0;
                const hasCaption = (await article.locator('em, figcaption').count()) > 0;
                const spacing = await article.evaluate((host) => {
                    const [first, before, middle, after, last] = host.querySelector('.kbq-markdown__output')!.children;
                    const top = (block: Element) => (block.querySelector('img') ?? block).getBoundingClientRect().top;
                    const bottom = (block: Element) =>
                        (block.querySelector('em, figcaption, img:only-child') ?? block).getBoundingClientRect().bottom;

                    return {
                        edges: [
                            top(first) - host.getBoundingClientRect().top,
                            host.getBoundingClientRect().bottom - bottom(last)
                        ],
                        above: [
                            top(middle) - before.getBoundingClientRect().bottom,
                            top(last) - after.getBoundingClientRect().bottom
                        ],
                        below: [
                            before.getBoundingClientRect().top - bottom(first),
                            after.getBoundingClientRect().top - bottom(middle)
                        ]
                    };
                });

                expect.soft(spacing.edges).toEqual([0, 0]);
                expect.soft(spacing.above).toEqual(hasImage ? [imageGap, imageGap] : [16, 16]);
                expect.soft(spacing.below).toEqual(hasCaption ? [captionGap, captionGap] : [16, 16]);
            }
        }
    });

    test('spaces a group of blocks between paragraphs', async ({ page }) => {
        await page.goto('/E2eMarkdownBlockSpacing');

        for (const size of ['normal', 'big']) {
            const group = page.getByTestId(size).getByTestId('group');
            const gaps = await group
                .locator('.kbq-markdown__output > *')
                .evaluateAll((blocks) =>
                    blocks
                        .slice(1)
                        .map(
                            (block, index) =>
                                block.getBoundingClientRect().top - blocks[index].getBoundingClientRect().bottom
                        )
                );

            expect(gaps).toEqual(size === 'big' ? [20, 24, 20, 20] : [16, 20, 16, 16]);
        }
    });

    test('keeps the same gap before Markdown and HTML captions', async ({ page }) => {
        await page.goto('/E2eMarkdownBlockSpacing');

        for (const size of ['normal', 'big']) {
            const captions = page.getByTestId(size).getByTestId('code').locator('img + em, img + figcaption');

            await expect(captions).toHaveCount(2);
            const gaps = await captions.evaluateAll((elements) =>
                elements.map(
                    (caption) =>
                        caption.getBoundingClientRect().top -
                        caption.previousElementSibling!.getBoundingClientRect().bottom
                )
            );

            expect.soft(gaps).toEqual([8, 8]);
        }
    });

    test('matches the visual paragraph gap between code and images', async ({ page }) => {
        await page.goto('/E2eMarkdownBlockSpacing');

        for (const [size, gap, afterCaption] of [
            ['normal', 20, 16],
            ['big', 24, 20]
        ] as const) {
            const images = page.getByTestId(size).getByTestId('code').locator('img');

            await expect(images).toHaveCount(4);

            for (const image of await images.all()) {
                const spacing = await image.evaluate((img) => {
                    const block = img.parentElement!;
                    const caption = block.querySelector('em, figcaption');

                    return {
                        above:
                            img.getBoundingClientRect().top -
                            block.previousElementSibling!.getBoundingClientRect().bottom,
                        below:
                            block.nextElementSibling!.getBoundingClientRect().top -
                            (caption ?? img).getBoundingClientRect().bottom,
                        hasCaption: !!caption
                    };
                });

                expect.soft(spacing.above).toBe(gap);
                expect.soft(spacing.below).toBe(spacing.hasCaption ? afterCaption : gap);
            }
        }
    });

    test('isolates nested article spacing and visited link states', async ({ page }) => {
        await page.goto('/E2eMarkdownNestedArticles');
        await expect(page.getByTestId('nested-big').locator('a')).toHaveCount(2);

        // Browsers conceal :visited from getComputedStyle. Exercise the same rules using a class.
        await page.evaluate(() => {
            const replaceVisited = (rules: CSSRuleList) => {
                for (const rule of rules) {
                    if (rule instanceof CSSStyleRule && rule.selectorText.includes('.kbq-markdown__a:visited')) {
                        rule.selectorText = rule.selectorText.replaceAll(':visited', '.e2e-visited');
                    }

                    if (rule instanceof CSSGroupingRule) replaceVisited(rule.cssRules);
                }
            };

            for (const sheet of document.styleSheets) replaceVisited(sheet.cssRules);
            for (const link of document.querySelectorAll('a[href="#visited"]')) link.classList.add('e2e-visited');
        });

        for (const [id, gap, pair, visited] of [
            ['nested-normal', '20px', '4px', false],
            ['nested-big', '24px', '6px', true]
        ] as const) {
            const article = page.getByTestId(id);

            await expect(article.locator('pre + pre')).toHaveCSS('margin-top', gap);
            await expect.poll(() => headingGap(article.locator('h5'))).toBe(0);
            await expect(article.locator('h5')).toHaveCSS('margin-bottom', pair);
            await expect(article.locator('figure > img')).toHaveCSS('display', 'block');

            for (const state of ['', 'kbq-hovered', 'kbq-active', 'cdk-keyboard-focused']) {
                const [first, second] = await article.locator('a').evaluateAll(
                    (links, stateClass) =>
                        links.map((link) => {
                            if (stateClass) link.classList.add(stateClass);
                            const { color, textDecorationColor } = getComputedStyle(link);

                            if (stateClass) link.classList.remove(stateClass);

                            return { color, textDecorationColor };
                        }),
                    state
                );

                expect(first.color !== second.color).toBe(visited);
                expect(first.textDecorationColor !== second.textDecorationColor).toBe(visited);
            }
        }
    });

    test.describe('E2eMarkdownArticleBlocks', () => {
        test.use({ viewport: { width: 1200, height: 1700 } });

        test('lets articles override the quote radius independently of code', async ({ page }) => {
            await page.goto('/E2eMarkdownArticleBlocks');

            const article = page.getByTestId('normal');
            const quote = article.locator('blockquote').first();
            const code = article.locator('pre.kbq-markdown__pre').first();
            const radius = await code.evaluate((element) => getComputedStyle(element).borderTopRightRadius);

            expect(radius).not.toBe('0px');
            await expect(quote).toHaveCSS('border-top-right-radius', radius);
            await article.evaluate((host) =>
                host.style.setProperty('--kbq-markdown-blockquote-size-border-radius', '0px')
            );
            await expect(quote).toHaveCSS('border-top-right-radius', '0px');
            await expect(quote).toHaveCSS('border-bottom-right-radius', '0px');
            await expect(code).toHaveCSS('border-top-right-radius', radius);
        });

        test('keeps table and code overflow local and updates their content', async ({ page }) => {
            await page.goto('/E2eMarkdownArticleBlocks');

            await page.getByRole('button', { name: 'Narrow articles' }).click();

            for (const [size, heading, padding] of [
                ['normal', '18px', '8px'],
                ['big', '24px', '12px']
            ]) {
                const article = page.getByTestId(size);
                const table = article.locator('.kbq-markdown__table-scroll');

                await expect(table).toHaveCount(1);
                await expect(article.locator('h1')).toHaveCSS('font-size', heading);
                await expect(article.locator('blockquote').first()).toHaveCSS('padding-top', padding);
                await expect
                    .poll(() => article.evaluate((host) => host.scrollWidth - host.clientWidth))
                    .toBeLessThanOrEqual(1);

                await table.hover();
                await page.mouse.wheel(1500, 0);
                await expect.poll(() => table.evaluate((host) => host.scrollLeft)).toBeGreaterThan(0);
                await expect(article.getByRole('cell', { name: 'Reachable', exact: true })).toBeInViewport({
                    ratio: 0.99
                });
                await expect.poll(() => article.evaluate((host) => host.scrollLeft)).toBe(0);

                const code = article.locator('pre.kbq-markdown__pre').first();

                await code.focus();
                await code.press('ArrowRight');
                await expect.poll(() => code.evaluate((host) => host.scrollLeft)).toBeGreaterThan(0);
            }

            const normal = page.getByTestId('normal');

            await page.getByRole('button', { name: 'Replace article' }).click();
            await expect(normal.locator('.kbq-markdown__table-scroll')).toHaveCount(1);
            await expect(normal.locator('.kbq-markdown__table-scroll .kbq-markdown__table-scroll')).toHaveCount(0);
            await expect(normal.getByRole('cell', { name: 'Replaced', exact: true })).toBeVisible();
        });

        test('uses the selected article recipe for small type and adjacent blocks', async ({ page }) => {
            await page.goto('/E2eMarkdownArticleBlocks');

            for (const [size, padding, gap, pair, inlineHeight] of [
                ['normal', '4px', '20px', '4px', '16px'],
                ['big', '8px', '24px', '6px', '20px']
            ]) {
                const article = page.getByTestId(size);

                await expect(article.locator('tbody td').first()).toHaveCSS('padding-bottom', padding);
                await expect(article.locator('pre + blockquote')).toHaveCSS('margin-top', gap);
                await expect(article.locator('h5')).toHaveCSS('margin-bottom', pair);
                await expect(article.locator('p > code').first()).toHaveCSS('line-height', inlineHeight);
                await expect(article.locator('strong')).toHaveCSS('font-weight', '600');
                await expect(article.locator('h5')).toHaveCSS('font-feature-settings', /"zero" 0/);
                await expect(article.locator('figcaption')).toHaveCSS('font-feature-settings', /"ss02" 0/);
                const linkedCode = article.locator('a > code');
                const codeBackground = await article
                    .locator('pre')
                    .first()
                    .evaluate((code) => getComputedStyle(code).backgroundColor);

                await expect
                    .poll(() => linkedCode.evaluate((code) => getComputedStyle(code).backgroundColor))
                    .not.toBe(codeBackground);
            }
        });

        test('article blocks', async ({ page }) => {
            await page.goto('/E2eMarkdownArticleBlocks');

            const target = page.getByTestId('e2eScreenshotTarget');

            await expect(target.getByTestId('normal').locator('h1')).toHaveCSS('font-size', '18px');
            await expect(target.getByTestId('big').locator('h1')).toHaveCSS('font-size', '36px');
            await page.mouse.move(1199, 1699);
            await expect(target).toHaveScreenshot('03-article-blocks-light.png');
            await e2eEnableDarkTheme(page);
            await expect(target).toHaveScreenshot('03-article-blocks-dark.png');
        });

        test('article blocks meet WCAG AA', async ({ page }) => {
            await page.goto('/E2eMarkdownArticleBlocks');
            await page.addScriptTag({ content: axe.source });

            for (const theme of ['light', 'dark']) {
                const violations = await page.evaluate(async () => {
                    const browserAxe = (
                        window as unknown as {
                            axe: { run(context: string, options: RunOptions): Promise<AxeResults> };
                        }
                    ).axe;
                    const result = await browserAxe.run('[data-testid="e2eScreenshotTarget"]', {
                        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
                    });

                    return result.violations.map(({ id, nodes }) => ({
                        id,
                        targets: nodes.map(({ target }) => target)
                    }));
                });

                expect(violations, theme).toEqual([]);
                await e2eEnableDarkTheme(page);
            }
        });
    });

    test.describe('E2eMarkdownSizes', () => {
        test.use({ viewport: { width: 1440, height: 900 } });

        test('removes the first heading gap in Markdown and keeps it after content', async ({ page }) => {
            await page.goto('/E2eMarkdownSizes');

            for (const [id, gap] of [
                ['normal', 20],
                ['big', 24],
                ['nested', 20]
            ] as const) {
                const article = page.getByTestId(id);

                await expect.poll(() => headingGap(article.locator('h1'))).toBe(0);
                await expect.poll(() => headingGap(article.locator('p + h6'))).toBe(gap);
            }
        });

        test('makes Markdown emphasis heavier than its surrounding heading at every level', async ({ page }) => {
            await page.goto('/E2eMarkdownSizes');

            for (const size of ['normal', 'big']) {
                const article = page.getByTestId(size);
                const emphasis = article.locator(':is(h1, h2, h3, h4, h5, h6) strong');

                await expect(emphasis).toHaveCount(6);
                const weights = await emphasis.evaluateAll((elements) =>
                    elements.map((element) => ({
                        heading: Number(getComputedStyle(element.parentElement!).fontWeight),
                        strong: Number(getComputedStyle(element).fontWeight)
                    }))
                );

                for (const { heading, strong } of weights) {
                    expect(strong).toBeGreaterThan(heading);
                }

                await expect(article.locator('p strong')).toHaveCSS('font-weight', '600');
            }
        });

        test('adapts big headings to the article container independently of the viewport', async ({ page }) => {
            await page.goto('/E2eMarkdownSizes');

            const wide = { sizes: [36, 24, 20, 18, 16, 14], heights: [44, 32, 28, 26, 24, 20] };
            const narrow = { sizes: [24, 19, 18, 17, 16, 14], heights: [32, 27, 26, 25, 24, 20] };

            for (const { width, sizes, heights } of [
                { width: 650, ...wide },
                { width: 479, ...narrow },
                { width: 480, ...wide },
                { width: 320, ...narrow },
                { width: 481, ...wide },
                { width: 650, ...wide }
            ]) {
                await page.getByRole('button', { name: `${width} px`, exact: true }).click();

                for (const [index, size] of sizes.entries()) {
                    await expect(page.getByTestId('big').locator(`h${index + 1}`)).toHaveCSS('font-size', `${size}px`);
                    await expect(page.getByTestId('big').locator(`h${index + 1}`)).toHaveCSS(
                        'line-height',
                        `${heights[index]}px`
                    );
                }

                await expect(page.getByTestId('prepared').locator('h1')).toHaveCSS('font-size', `${sizes[0]}px`);
                await expect(page.getByTestId('normal').locator('p')).toHaveCSS('font-size', '14px');
                await expect(page.getByTestId('big').locator('p')).toHaveCSS('font-size', '16px');

                for (const [index, size] of [18, 16, 14, 14, 14, 14].entries()) {
                    await expect(page.getByTestId('normal').locator(`h${index + 1}`)).toHaveCSS(
                        'font-size',
                        `${size}px`
                    );
                }
            }
        });

        test('isolates nested normal typography and honors per-article heading overrides', async ({ page }) => {
            await page.goto('/E2eMarkdownSizes');

            await expect(page.getByTestId('nested').locator('h1')).toHaveCSS('font-size', '18px');
            await expect(page.getByTestId('nested').locator('p')).toHaveCSS('font-size', '14px');
            await expect(page.getByTestId('custom').locator('h1')).toHaveCSS('font-size', '31px');
            await expect(page.getByTestId('custom').locator('h1')).toHaveCSS('line-height', '39px');
            await page.getByRole('button', { name: '320 px', exact: true }).click();
            const prepared = page.getByTestId('prepared');
            const table = prepared.locator('.kbq-markdown__table-scroll');

            await expect(prepared).toHaveCSS('width', '320px');
            await expect.poll(() => table.evaluate((host) => host.scrollWidth - host.clientWidth)).toBeGreaterThan(0);
            await table.focus();
            await table.press('ArrowRight');
            await expect.poll(() => table.evaluate((host) => host.scrollLeft)).toBeGreaterThan(0);
            await expect
                .poll(() => prepared.evaluate((host) => host.scrollWidth - host.clientWidth))
                .toBeLessThanOrEqual(1);
            await expect(prepared.locator('table')).toHaveCSS('display', 'table');
        });

        test('honors author stylesheets and keeps a useful width as a flex child', async ({ page }) => {
            await page.goto('/E2eMarkdownSizes');

            await expect(page.getByTestId('author-css').locator('h1')).toHaveCSS('font-size', '20px');
            await expect(page.getByTestId('author-css').locator('h1')).toHaveCSS('line-height', '28px');

            for (const id of ['flex-normal', 'flex-big']) {
                await expect.poll(() => page.getByTestId(id).evaluate((host) => host.clientWidth)).toBeGreaterThan(100);
                await expect
                    .poll(() => page.getByTestId(id).evaluate((host) => host.scrollWidth - host.clientWidth))
                    .toBeLessThanOrEqual(1);
            }
        });
    });

    test.describe('E2eMarkdownListContent', () => {
        const getTarget = (page: Page) => page.getByTestId('e2eMarkdownListContent').getByTestId('e2eScreenshotTarget');

        test('renders mixed Markdown content inside ordered and unordered list items', async ({ page }) => {
            await page.goto('/E2eMarkdownListContent');
            const target = getTarget(page);

            await expect(target.locator('.kbq-markdown__output > ol[start="98"] > li')).toHaveCount(3);

            for (const tag of ['ol', 'ul']) {
                const items = target.locator(`.kbq-markdown__output > ${tag} > li`);
                const checks = items.filter({ has: page.getByRole('heading', { name: 'Release checks' }) });

                await expect(checks.locator(':scope > h3 + p + p')).toHaveCSS('display', 'block');
                await expect(checks.getByRole('link', { name: 'guide' })).toHaveAttribute('href', '#checks');
                await expect(checks.locator('p > del, p > strong, p > em')).toHaveText(['beta', 'stable', 'defaults']);
                await expect(checks.locator(':scope > blockquote > p')).toHaveText([
                    'Run both checks.',
                    'Save the results.'
                ]);
                await expect(checks.locator(':scope > p + pre')).toHaveCSS('display', 'block');
                await expect(items.locator(':scope > p + .kbq-markdown__table-scroll > table')).toHaveCSS(
                    'display',
                    'table'
                );
                await expect(items.locator(':scope > .kbq-markdown__table-scroll + hr')).toBeVisible();
                const checkbox = items.getByRole('checkbox', { name: 'Dependencies installed' });

                await expect(checkbox).toBeChecked();
                await expect(checkbox).toBeDisabled();
                await expect(items.locator(':scope > p + ul')).toHaveCSS('display', 'block');
                await expect(items.locator(':scope > ul > li')).toHaveText(['Run yarn why marked.', 'Keep the log.']);
                await expect(items.locator(':scope > ol > li')).toHaveText(['Run yarn test.', 'Review output.']);
                await expect(items.locator(':scope > ul > li > code')).toHaveCSS('display', 'inline');
                await expect(items.locator(':scope > ol > li > code')).toHaveCSS('display', 'inline');
            }

            await expect(target).toHaveScreenshot('02-nested-list-blocks-light.png');
            await e2eEnableDarkTheme(page);
            await expect(target).toHaveScreenshot('02-nested-list-blocks-dark.png');
        });

        test('gives nested and multiline task list checkboxes accessible names without axe label violations', async ({
            page
        }) => {
            await page.goto('/E2eMarkdownListContent');
            await page.addScriptTag({ content: axe.source });

            const taskList = page.getByTestId('task-list');

            await expect(taskList.getByRole('checkbox', { name: 'Parent task' })).toBeChecked();
            await expect(taskList.getByRole('checkbox', { name: 'Parent task' })).toBeDisabled();
            await expect(taskList.getByRole('checkbox', { name: 'Nested unchecked task' })).not.toBeChecked();
            await expect(taskList.getByRole('checkbox', { name: 'Nested unchecked task' })).toBeDisabled();
            await expect(taskList.getByRole('checkbox', { name: 'Nested checked task' })).toBeChecked();
            await expect(taskList.getByRole('checkbox', { name: 'Multiline task item' })).not.toBeChecked();

            const violations = await page.evaluate(async () => {
                const browserAxe = (
                    window as unknown as {
                        axe: { run(context: string, options: RunOptions): Promise<AxeResults> };
                    }
                ).axe;
                const result = await browserAxe.run('[data-testid="e2eMarkdownListContent"]', {
                    runOnly: { type: 'rule', values: ['label'] }
                });

                return result.violations.map(({ id, nodes }) => ({
                    id,
                    targets: nodes.map(({ target }) => target)
                }));
            });

            expect(violations).toEqual([]);
        });

        test('keeps the last column of a wide table reachable inside each list', async ({ page }) => {
            await page.setViewportSize({ width: 320, height: 720 });
            await page.goto('/E2eMarkdownListContent');

            for (const tag of ['ol', 'ul']) {
                const markdown = getTarget(page)
                    .locator('kbq-markdown')
                    .filter({ has: page.locator(`.kbq-markdown__output > ${tag}`) });
                const cell = markdown.getByRole('cell', { name: 'Ready' });
                const scroll = markdown.locator('.kbq-markdown__table-scroll');

                await markdown.getByRole('columnheader', { name: 'Package' }).hover();
                await expect(cell).not.toBeInViewport({ ratio: 1 });
                await page.mouse.wheel(320, 0);
                await expect(cell).toBeInViewport({ ratio: 0.99 });
                await expect.poll(() => scroll.evaluate((host) => host.scrollLeft)).toBeGreaterThan(0);
                await expect.poll(() => markdown.evaluate((host) => host.scrollLeft)).toBe(0);
            }
        });
    });

    test.describe('E2eMarkdownStates', () => {
        const getComponent = (page: Page) => page.getByTestId('e2eMarkdownStates');

        test('states', async ({ page }) => {
            await page.goto('/E2eMarkdownStates');
            await expect(getComponent(page)).toHaveScreenshot('01-light.png');
            await e2eEnableDarkTheme(page);
            await expect(getComponent(page)).toHaveScreenshot('01-dark.png');
        });

        test('shows the focus ring of a link focused from the keyboard only', async ({ page }) => {
            await page.goto('/E2eMarkdownStates');

            const link = getComponent(page).locator('.kbq-markdown__a').first();

            // A key press puts the browser into keyboard modality, as Tab does
            await page.keyboard.press('Shift');
            await link.focus();
            await expect(link).toHaveCSS('outline-style', 'solid');

            await link.blur();
            await link.click();
            await expect(link).toBeFocused();
            await expect(link).toHaveCSS('outline-style', 'none');
        });
    });
});
