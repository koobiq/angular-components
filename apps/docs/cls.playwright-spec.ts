import { readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type Browser, type BrowserContextOptions, expect, type Page, test, type TestInfo } from '@playwright/test';
import type { CLSMetricWithAttribution, FCPMetricWithAttribution, onCLS, onFCP } from 'web-vitals/attribution';

interface ShiftSample {
    startTime: number;
    value: number;
    sources: Array<{
        element?: string;
        id?: string;
        classes?: string | null;
        example?: string;
        from: number[];
        to: number[];
    }>;
}

interface ClsAttributionSummary {
    largestShiftTarget?: string;
    largestShiftTime?: number;
    largestShiftValue?: number;
    loadState?: string;
}

type WebVitalsWindow = Window & {
    webVitals?: {
        onCLS: typeof onCLS;
        onFCP: typeof onFCP;
    };
    readDocsWebVitals?: () => {
        cls: CLSMetricWithAttribution | null;
        fcp: FCPMetricWithAttribution | null;
    };
};

function observeWebVitals(): void {
    if (window !== window.top) return;

    const targetWindow = window as WebVitalsWindow;

    if (!targetWindow.webVitals) throw new Error('web-vitals attribution bundle did not initialize.');

    let cls: CLSMetricWithAttribution | null = null;
    let fcp: FCPMetricWithAttribution | null = null;

    targetWindow.webVitals.onCLS((metric) => (cls = metric), { reportAllChanges: true });
    targetWindow.webVitals.onFCP((metric) => (fcp = metric), { reportAllChanges: true });

    targetWindow.readDocsWebVitals = () => ({ cls, fcp });
}

const webVitalsInitScript = `${readFileSync(require.resolve('web-vitals/attribution'), 'utf8')}\n;(${observeWebVitals.toString()})();`;

const DOCS_ASSET_ORIGIN = 'https://koobiq.io';
const CRITICAL_RESOURCE_TYPES = new Set(['document', 'script', 'stylesheet', 'font', 'image']);
// `visual-fallback-example` deliberately points at `/assets/missing` to demonstrate image error fallback.
const INTENTIONAL_MISSING_ASSET_PREFIX = '/assets/missing/';

function isDocsAssetUrl(url: URL) {
    return url.origin === DOCS_ASSET_ORIGIN && url.pathname.startsWith('/assets/');
}

async function measure(page: Page, path: string, origin: string) {
    const pageErrors: string[] = [];
    const failedResources: string[] = [];

    // Mirror `collectErrors` in `e2e.playwright-spec.ts`: Angular routes hydration and template errors
    // through `ErrorHandler` (`console.error`) rather than throwing an uncaught `pageerror`.
    page.on('console', (message) => {
        if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
            pageErrors.push(message.text());
        }
    });
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('response', (response) => {
        const request = response.request();
        const responseUrl = new URL(response.url());

        if (
            response.status() >= 400 &&
            (responseUrl.origin === origin || isDocsAssetUrl(responseUrl)) &&
            CRITICAL_RESOURCE_TYPES.has(request.resourceType()) &&
            !responseUrl.pathname.startsWith(INTENTIONAL_MISSING_ASSET_PREFIX)
        ) {
            failedResources.push(`${response.status()} ${request.resourceType()} ${response.url()}`);
        }
    });

    await page.addInitScript({ content: webVitalsInitScript });
    const response = await page.goto(path);

    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe(path === '/' ? '/ru' : path);
    await expect(page.locator('.docs-app-container > router-outlet + :not(.docs-overlay)').first()).toBeVisible();
    // eslint-disable-next-line playwright/no-networkidle -- hydration and lazy route chunks announce nothing of their own; sampleOnce keeps the network to the build's host, so idle does arrive
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.docs-live-example__example[aria-busy="true"]')).toHaveCount(0);

    // Wait for fonts, two paint frames and a short settle tail so late observer-driven shifts still count.
    const result = await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        await new Promise<void>((resolve) => setTimeout(resolve, 500));

        const readVitals = (window as WebVitalsWindow).readDocsWebVitals;

        if (!readVitals) throw new Error('The web-vitals observer did not start.');

        const { cls, fcp } = readVitals();
        const rect = ({ x, y, width, height }: DOMRectReadOnly) => [x, y, width, height];
        const shifts: ShiftSample[] = (cls?.entries ?? []).map(({ startTime, value, sources }) => ({
            startTime,
            value,
            sources: sources.map(({ node, previousRect, currentRect }) => {
                const element = node instanceof Element ? node : node?.parentElement;

                return {
                    element: element?.localName,
                    id: element?.id,
                    classes: element?.getAttribute('class'),
                    example: element?.closest('docs-live-example-viewer')?.querySelector('.docs-live-example__example')
                        ?.className,
                    from: rect(previousRect),
                    to: rect(currentRect)
                };
            })
        }));
        const attribution: ClsAttributionSummary | null = cls
            ? {
                  largestShiftTarget: cls.attribution.largestShiftTarget,
                  largestShiftTime: cls.attribution.largestShiftTime,
                  largestShiftValue: cls.attribution.largestShiftValue,
                  loadState: cls.attribution.loadState
              }
            : null;

        return {
            visible: document.visibilityState === 'visible',
            fonts: document.fonts.status,
            firstContentfulPaint: fcp?.value,
            pendingExamples: document.querySelectorAll('.docs-live-example__example[aria-busy="true"]').length,
            emptyExamples: Array.from(document.querySelectorAll('.docs-live-example__example')).filter(
                (el) => el.childElementCount === 0
            ).length,
            cls: cls?.value,
            rating: cls?.rating,
            attribution,
            shifts
        };
    });

    expect(pageErrors).toEqual([]);
    expect(failedResources).toEqual([]);
    expect(result.visible).toBe(true);
    expect(result.firstContentfulPaint).toBeDefined();
    expect(result.cls).toBeDefined();
    expect(result.fonts).toBe('loaded');
    expect(result.pendingExamples).toBe(0);
    expect(result.emptyExamples).toBe(0);

    return { ...result, cls: result.cls! };
}

async function sampleOnce(browser: Browser, baseURL: string, path: string, profileOptions: BrowserContextOptions) {
    const origin = new URL(baseURL).origin;
    const context = await browser.newContext({
        ...profileOptions,
        baseURL,
        locale: path.startsWith('/en') ? 'en' : 'ru',
        reducedMotion: 'reduce'
    });

    try {
        await context.route(
            (url) => url.origin !== origin,
            async (route) => {
                const url = new URL(route.request().url());

                // Examples reference koobiq.io/assets/* so StackBlitz can load them; in production that is
                // same-origin, so serve those assets from the local docs server instead of triggering fallback
                // collapse.
                if (isDocsAssetUrl(url)) {
                    const response = await context.request.get(`${origin}${url.pathname}${url.search}`);

                    return route.fulfill({ response });
                }

                return route.abort();
            }
        );
        await context.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }));
        const page = await context.newPage();

        return await measure(page, path, origin);
    } finally {
        await context.close();
    }
}

const profiles = {
    desktop: { viewport: { width: 1280, height: 900 } },
    mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
} satisfies Record<string, BrowserContextOptions>;

// 10x stricter than the 0.1 "good" threshold, with room for horizontal overflow in breadcrumbs (~0.002) and OS variance.
const CLS_BUDGET = 0.01;
const RETRY_RUNS = 5;

// `KbqDl` auto-switches to vertical layout from JS width measurement (`verticalBreakpoint`), which CSS
// container size queries cannot read from a custom property yet (crbug.com/378421865). Keep the adaptive
// lead example intact under a 0.05 budget (half of the 0.1 "good" threshold) on narrow mobile viewports.
const CLS_BUDGET_EXCEPTIONS: ReadonlyMap<string, number> = new Map([
    ['mobile /en/components/dl/overview', 0.05],
    ['mobile /ru/components/dl/overview', 0.05]
]);

const paths = readFileSync(join(__dirname, 'src/prerender-routes.txt'), 'utf8').split(/\r?\n/).filter(Boolean);

async function measureRouteCls(
    browser: Browser,
    baseURL: string,
    path: string,
    profile: keyof typeof profiles,
    budget: number,
    hasCustomBudget: boolean,
    testInfo: TestInfo
): Promise<number> {
    const samples: Awaited<ReturnType<typeof sampleOnce>>[] = [];
    let p75 = 0;

    try {
        samples.push(await sampleOnce(browser, baseURL, path, profiles[profile]));

        // Fast path: keeps 848 tests fast by running one cold load when it passes, and confirms
        // any exceedance (or custom-budget route) over 5 cold loads (`p75`) so timing noise does not flake CI.
        if (hasCustomBudget || samples[0].cls > budget) {
            for (let run = 1; run < RETRY_RUNS; run++) {
                samples.push(await sampleOnce(browser, baseURL, path, profiles[profile]));
            }
        }

        const scores = samples.map(({ cls }) => cls).sort((a, b) => a - b);

        p75 = scores[Math.ceil(scores.length * 0.75) - 1] ?? 0;

        return p75;
    } finally {
        if (samples.some(({ cls }) => cls > budget)) {
            const resultPath = testInfo.outputPath('layout-shifts.json');

            await writeFile(resultPath, JSON.stringify({ path, profile, p75, budget, samples }, null, 2));
            await testInfo.attach('layout-shifts', { contentType: 'application/json', path: resultPath });
        }
    }
}

// Keep trace recording out of the measured window. Failures attach the shift samples directly.
test.use({ trace: 'off' });

for (const path of paths) {
    for (const profile of ['desktop', 'mobile'] as const) {
        const key = `${profile} ${path}`;
        const customBudget = CLS_BUDGET_EXCEPTIONS.get(key);
        const budget = customBudget ?? CLS_BUDGET;

        test(`load CLS ${key}`, async ({ browser, baseURL }, testInfo) => {
            // Up to 5 sequential cold navigations run on exceedance; triple the 30s docs budget.
            test.slow();

            const p75 = await measureRouteCls(
                browser,
                baseURL!,
                path,
                profile,
                budget,
                customBudget !== undefined,
                testInfo
            );

            expect(p75).toBeLessThanOrEqual(budget);
        });
    }
}
