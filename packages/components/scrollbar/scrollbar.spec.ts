import { Dir } from '@angular/cdk/bidi';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import { CdkScrollable, ScrollDispatcher, ScrollingModule } from '@angular/cdk/scrolling';
import { Component, ElementRef, type Provider, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import {
    createMouseEvent,
    dispatchFakeEvent,
    dispatchMouseEvent,
    KBQ_ANIMATIONS_CONFIG,
    KbqOverflowShadowContainer
} from '@koobiq/components/core';
import {
    KBQ_NATIVE_SCROLLBAR_OPTIONS,
    KbqNativeScrollbar,
    kbqNativeScrollbarOptionsProvider,
    KbqScrollbar,
    type KbqScrollbarMode,
    kbqScrollbarOptionsProvider,
    KbqScrollbarViewport
} from './scrollbar';

// The scrollbar measures on the next animation frame, which fake timers run every 16 ms.
const tickFrame = async (): Promise<void> => {
    await vi.advanceTimersByTimeAsync(16);
};

const createComponent = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({ imports: [component], providers });
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

type ElementMetrics = Partial<
    Record<
        | 'clientHeight'
        | 'scrollHeight'
        | 'clientWidth'
        | 'scrollWidth'
        | 'offsetHeight'
        | 'offsetWidth'
        | 'scrollTop'
        | 'scrollLeft',
        number
    >
>;

const setMetrics = (el: HTMLElement, metrics: ElementMetrics): void => {
    for (const [key, value] of Object.entries(metrics)) {
        Object.defineProperty(el, key, { configurable: true, value });
    }
};

/** `CdkScrollable` lives on `<kbq-scrollbar>`'s own element injector (via `KbqScrollbarViewport`'s hostDirectives), not the test host root. */
const getScrollable = (fixture: ComponentFixture<unknown>): CdkScrollable =>
    fixture.debugElement.query(By.directive(KbqScrollbar)).injector.get(CdkScrollable);

// Replaces jsdom's inactive `ResizeObserver` with a controllable stream. A resize resolves once the microtask the track
// writes its geometry in has run.
const createResizeTrigger = (): { provider: Provider; triggerResize: () => Promise<void> } => {
    const resizes = new Subject<ResizeObserverEntry[]>();

    return {
        provider: { provide: SharedResizeObserver, useValue: { observe: () => resizes } },
        triggerResize: async () => {
            resizes.next([]);
            await Promise.resolve();
        }
    };
};

const setRect = (el: HTMLElement, rect: Partial<DOMRect>): void => {
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: 0,
        height: 0,
        x: 0,
        y: 0,
        toJSON: () => ({}),
        ...rect
    } as DOMRect);
};

describe(KbqNativeScrollbar.name, () => {
    @Component({
        selector: 'test-native-scrollbar',
        imports: [KbqNativeScrollbar],
        template: `
            <div kbqNativeScrollbar [kbqNativeScrollbarDescendants]="includeDescendants"></div>
        `
    })
    class TestNativeScrollbar {
        readonly directive = viewChild.required(KbqNativeScrollbar);
        readonly host = viewChild.required(KbqNativeScrollbar, { read: ElementRef<HTMLElement> });

        includeDescendants: unknown = false;
    }

    it('customizes only its host by default', () => {
        const fixture = createComponent(TestNativeScrollbar);
        const host = fixture.componentInstance.host().nativeElement;

        expect(fixture.componentInstance.directive().descendants()).toBe(false);
        expect(host.classList).toContain('kbq-native-scrollbar');
        expect(host.classList).not.toContain('kbq-native-scrollbar_descendants');
        expect(host.querySelector('kbq-scrollbar-track')).toBeNull();
    });

    it('coerces kbqNativeScrollbarDescendants and updates the descendants modifier', () => {
        const fixture = createComponent(TestNativeScrollbar);
        const host = fixture.componentInstance.host().nativeElement;

        fixture.componentInstance.includeDescendants = '';
        fixture.detectChanges();

        expect(fixture.componentInstance.directive().descendants()).toBe(true);
        expect(host.classList).toContain('kbq-native-scrollbar_descendants');

        fixture.componentInstance.includeDescendants = 'false';
        fixture.detectChanges();

        expect(fixture.componentInstance.directive().descendants()).toBe(false);
        expect(host.classList).not.toContain('kbq-native-scrollbar_descendants');
    });

    it('honors kbqNativeScrollbarOptionsProvider at the injector level', () => {
        @Component({
            selector: 'test-native-scrollbar-default-options',
            imports: [KbqNativeScrollbar],
            template: `
                <div kbqNativeScrollbar></div>
            `
        })
        class TestNativeScrollbarDefaultOptions {
            readonly directive = viewChild.required(KbqNativeScrollbar);
            readonly host = viewChild.required(KbqNativeScrollbar, { read: ElementRef<HTMLElement> });
        }

        const fixture = createComponent(TestNativeScrollbarDefaultOptions, [
            kbqNativeScrollbarOptionsProvider({ descendants: true })
        ]);

        expect(fixture.componentInstance.directive().descendants()).toBe(true);
        expect(fixture.componentInstance.host().nativeElement.classList).toContain('kbq-native-scrollbar_descendants');
    });

    it('lets a per-instance [kbqNativeScrollbarDescendants] override the injected default', () => {
        const fixture = createComponent(TestNativeScrollbar, [
            kbqNativeScrollbarOptionsProvider({ descendants: true })
        ]);

        expect(TestBed.inject(KBQ_NATIVE_SCROLLBAR_OPTIONS).descendants).toBe(true);
        expect(fixture.componentInstance.directive().descendants()).toBe(false);
        expect(fixture.componentInstance.host().nativeElement.classList).not.toContain(
            'kbq-native-scrollbar_descendants'
        );
    });

    it('takes the default from the providers of a component that uses it as a host directive', () => {
        @Component({
            selector: 'test-native-scrollbar-host',
            template: '',
            providers: [kbqNativeScrollbarOptionsProvider({ descendants: true })],
            hostDirectives: [KbqNativeScrollbar]
        })
        class TestNativeScrollbarHost {}

        @Component({
            selector: 'test-native-scrollbar-host-app',
            imports: [TestNativeScrollbarHost],
            template: `
                <test-native-scrollbar-host />
            `
        })
        class TestNativeScrollbarHostApp {
            readonly host = viewChild.required(TestNativeScrollbarHost, { read: ElementRef<HTMLElement> });
        }

        const fixture = createComponent(TestNativeScrollbarHostApp);
        const { classList } = fixture.componentInstance.host().nativeElement;

        expect(classList).toContain('kbq-native-scrollbar');
        expect(classList).toContain('kbq-native-scrollbar_descendants');
    });

    it('customizes the browser scrollbar when combined with KbqScrollbar in native mode', () => {
        @Component({
            selector: 'test-native-scrollbar-with-viewport',
            imports: [KbqNativeScrollbar, KbqScrollbar],
            template: `
                <kbq-scrollbar kbqNativeScrollbar kbqScrollbarMode="native">content</kbq-scrollbar>
            `
        })
        class TestNativeScrollbarWithViewport {}

        const fixture = createComponent(TestNativeScrollbarWithViewport);
        const host: HTMLElement = fixture.nativeElement.querySelector('kbq-scrollbar');

        expect(host.classList).toContain('kbq-native-scrollbar');
        expect(host.classList).toContain('kbq-scrollbar-viewport');
        expect(host.classList).not.toContain('kbq-scrollbar-viewport_native-scrollbar-hidden');
        expect(host.querySelector('kbq-scrollbar-track')).toBeNull();
    });
});

describe(KbqScrollbar.name, () => {
    describe('options', () => {
        @Component({
            selector: 'test-scrollbar-default-options',
            imports: [KbqScrollbar],
            template: `
                <kbq-scrollbar>content</kbq-scrollbar>
            `
        })
        class TestScrollbarDefaultOptions {
            readonly scrollbar = viewChild.required(KbqScrollbar);
        }

        it('defaults mode to "hover"', () => {
            const fixture = createComponent(TestScrollbarDefaultOptions);

            expect(fixture.componentInstance.scrollbar().mode()).toBe('hover');
        });

        it('honors kbqScrollbarOptionsProvider at the injector level', () => {
            const fixture = createComponent(TestScrollbarDefaultOptions, [
                kbqScrollbarOptionsProvider({ mode: 'always' })
            ]);

            expect(fixture.componentInstance.scrollbar().mode()).toBe('always');
        });

        it('lets a per-instance [kbqScrollbarMode] override the injected default', () => {
            @Component({
                selector: 'test-scrollbar-mode-override',
                imports: [KbqScrollbar],
                template: `
                    <kbq-scrollbar kbqScrollbarMode="native">content</kbq-scrollbar>
                `
            })
            class TestScrollbarModeOverride {
                readonly scrollbar = viewChild.required(KbqScrollbar);
            }

            const fixture = createComponent(TestScrollbarModeOverride, [
                kbqScrollbarOptionsProvider({ mode: 'always' })
            ]);

            expect(fixture.componentInstance.scrollbar().mode()).toBe('native');
        });
    });

    describe('mode-driven rendering', () => {
        @Component({
            selector: 'test-scrollbar-mode',
            imports: [KbqScrollbar],
            template: `
                <kbq-scrollbar [kbqScrollbarMode]="mode">content</kbq-scrollbar>
            `
        })
        class TestScrollbarMode {
            mode: KbqScrollbarMode = 'hover';
        }

        const getHost = (fixture: ComponentFixture<TestScrollbarMode>) =>
            fixture.nativeElement.querySelector('kbq-scrollbar');
        const getTrack = (fixture: ComponentFixture<TestScrollbarMode>) =>
            fixture.nativeElement.querySelector('kbq-scrollbar-track');

        it.each<[KbqScrollbarMode, boolean]>([
            ['hover', true],
            ['always', true],
            ['native', false],
            ['hidden', false]
        ])('renders the custom track for mode="%s": %s', (mode, expected) => {
            const fixture = createComponent(TestScrollbarMode);

            fixture.componentInstance.mode = mode;
            fixture.detectChanges();

            expect(!!getTrack(fixture)).toBe(expected);
        });

        it.each<[KbqScrollbarMode, boolean]>([
            ['hover', true],
            ['always', true],
            ['native', false],
            ['hidden', true]
        ])('sets kbq-scrollbar-viewport_native-scrollbar-hidden for mode="%s": %s', (mode, expected) => {
            const fixture = createComponent(TestScrollbarMode);

            fixture.componentInstance.mode = mode;
            fixture.detectChanges();

            expect(getHost(fixture).classList.contains('kbq-scrollbar-viewport_native-scrollbar-hidden')).toBe(
                expected
            );
        });

        it('reacts to mode changing at runtime, creating the track once it starts being needed', () => {
            const fixture = createComponent(TestScrollbarMode);

            fixture.componentInstance.mode = 'native';
            fixture.detectChanges();

            expect(getTrack(fixture)).toBeNull();

            fixture.componentInstance.mode = 'always';
            fixture.detectChanges();

            expect(getTrack(fixture)).not.toBeNull();
        });

        it('updates mode on the same track instance rather than recreating it when switching between hover and always', () => {
            const fixture = createComponent(TestScrollbarMode);

            fixture.componentInstance.mode = 'hover';
            fixture.detectChanges();

            const trackBeforeSwitch = getTrack(fixture);

            fixture.componentInstance.mode = 'always';
            fixture.detectChanges();

            expect(getTrack(fixture)).toBe(trackBeforeSwitch);
        });

        it('destroys and recreates the track when mode leaves and re-enters native/hidden', () => {
            const fixture = createComponent(TestScrollbarMode);

            fixture.componentInstance.mode = 'hover';
            fixture.detectChanges();

            const trackBeforeSwitch = getTrack(fixture);

            fixture.componentInstance.mode = 'hidden';
            fixture.detectChanges();

            expect(getTrack(fixture)).toBeNull();

            fixture.componentInstance.mode = 'always';
            fixture.detectChanges();

            expect(getTrack(fixture)).not.toBeNull();
            expect(getTrack(fixture)).not.toBe(trackBeforeSwitch);
        });
    });

    describe('KbqScrollbarTrack visibility', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        // The `overflow: auto` that `scrollbar.scss` gives the host, which specs run without. In longhands: jsdom does
        // not expand the shorthand into the computed style. Left at the initial `visible`, the viewport is no scroll
        // container and paints no bar whatever its metrics.
        @Component({
            selector: 'test-scrollbar-track-visibility',
            imports: [KbqScrollbar],
            template: `
                <kbq-scrollbar kbqScrollbarMode="always" style="overflow-x: auto; overflow-y: auto">
                    content
                </kbq-scrollbar>
            `
        })
        class TestScrollbarTrackVisibility {
            readonly scrollbar = viewChild.required(KbqScrollbar, { read: ElementRef });
        }

        @Component({
            selector: 'test-scrollbar-tracks',
            imports: [KbqScrollbar],
            template: `
                <kbq-scrollbar kbqScrollbarMode="always">first</kbq-scrollbar>
                <kbq-scrollbar kbqScrollbarMode="always">second</kbq-scrollbar>
            `
        })
        class TestScrollbarTracks {}

        const getViewportEl = (fixture: ComponentFixture<TestScrollbarTrackVisibility>): HTMLElement =>
            fixture.componentInstance.scrollbar().nativeElement;

        // `runAllTimersAsync` fails once timers keep scheduling timers. A scrollbar that kept polling would leave
        // a frame queued for as long as it lived, so this would never settle; `whenStable()` alone would not
        // notice, since it does not track pending animation frames.
        it('lets the fixture settle once it has measured', async () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);

            await vi.runAllTimersAsync();
            await fixture.whenStable();

            expect(fixture.nativeElement.querySelector('kbq-scrollbar-track')).not.toBeNull();
        });

        it('shows only the vertical bar when content overflows vertically only', async () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);

            setMetrics(getViewportEl(fixture), {
                clientHeight: 100,
                scrollHeight: 500,
                clientWidth: 100,
                scrollWidth: 100
            });

            await tickFrame();
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_vertical')).not.toBeNull();
            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_horizontal')).toBeNull();
        });

        it('shows only the horizontal bar when content overflows horizontally only', async () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);

            setMetrics(getViewportEl(fixture), {
                clientHeight: 100,
                scrollHeight: 100,
                clientWidth: 100,
                scrollWidth: 500
            });

            await tickFrame();
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_vertical')).toBeNull();
            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_horizontal')).not.toBeNull();
        });

        it('marks both bars _has-horizontal/_has-vertical when both axes overflow', async () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);

            setMetrics(getViewportEl(fixture), {
                clientHeight: 100,
                scrollHeight: 500,
                clientWidth: 100,
                scrollWidth: 500
            });

            await tickFrame();
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_has-horizontal')).not.toBeNull();
            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_has-vertical')).not.toBeNull();
        });

        it('shows no bars when content does not overflow, even in "always" mode', async () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);

            setMetrics(getViewportEl(fixture), {
                clientHeight: 100,
                scrollHeight: 100,
                clientWidth: 100,
                scrollWidth: 100
            });

            await tickFrame();
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar')).toBeNull();
            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__thumb')).toBeNull();
        });

        it('paints no bar for an axis the browser refuses to scroll, however much it overflows', async () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);
            const viewportEl = getViewportEl(fixture);

            // `overflow: hidden` keeps the element scrollable from script, so the size ratio on its own
            // would paint a bar over a viewport the browser gives no scrollbar to — and hand the user a
            // thumb to drag it with.
            // Longhands, not the `overflow` shorthand: jsdom does not expand it into the computed
            // per-axis values this reads.
            viewportEl.style.overflowX = 'hidden';
            viewportEl.style.overflowY = 'hidden';

            setMetrics(viewportEl, {
                clientHeight: 100,
                scrollHeight: 200,
                clientWidth: 100,
                scrollWidth: 200
            });

            await tickFrame();
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_vertical')).toBeNull();
            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_horizontal')).toBeNull();
        });

        it('paints no bar for a box left at the initial overflow, which is not a scroll container', async () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);
            const viewportEl = getViewportEl(fixture);

            // `visible` on both axes is the one combination that stays `visible` — the box overflows but
            // cannot be scrolled by the user at all, so a bar over it would offer what does not exist.
            viewportEl.style.overflowX = 'visible';
            viewportEl.style.overflowY = 'visible';

            setMetrics(viewportEl, {
                clientHeight: 100,
                scrollHeight: 200,
                clientWidth: 100,
                scrollWidth: 200
            });

            await tickFrame();
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar')).toBeNull();
        });

        it('keeps the bar on the axis that is still scrollable when only the other one is hidden', async () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);
            const viewportEl = getViewportEl(fixture);

            viewportEl.style.overflowX = 'hidden';
            viewportEl.style.overflowY = 'auto';

            setMetrics(viewportEl, {
                clientHeight: 100,
                scrollHeight: 200,
                clientWidth: 100,
                scrollWidth: 200
            });

            await tickFrame();
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_vertical')).not.toBeNull();
            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_horizontal')).toBeNull();
        });

        it('flashScrollIndicators paints no bar when the content cannot overflow', async () => {
            @Component({
                selector: 'test-flash-no-overflow',
                imports: [KbqScrollbar],
                template: `
                    <kbq-scrollbar style="overflow-x: auto; overflow-y: auto">content</kbq-scrollbar>
                `
            })
            class TestFlashNoOverflow {
                readonly scrollbar = viewChild.required(KbqScrollbar);
                readonly scrollbarEl = viewChild.required(KbqScrollbar, { read: ElementRef<HTMLElement> });
            }

            const fixture = createComponent(TestFlashNoOverflow);

            setMetrics(fixture.componentInstance.scrollbarEl().nativeElement, {
                clientHeight: 100,
                scrollHeight: 100,
                clientWidth: 100,
                scrollWidth: 100
            });

            await tickFrame();
            fixture.detectChanges();

            fixture.componentInstance.scrollbar().flashScrollIndicators();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar')).toBeNull();
            expect(fixture.nativeElement.querySelector('.kbq-scrollbar-track__thumb')).toBeNull();
        });

        it('mirrors the viewport clientHeight into block-size/margin-block-end, one pixel short', async () => {
            const { provider, triggerResize } = createResizeTrigger();
            const fixture = createComponent(TestScrollbarTrackVisibility, [provider]);
            const trackEl: HTMLElement = fixture.nativeElement.querySelector('kbq-scrollbar-track');

            setMetrics(getViewportEl(fixture), { clientHeight: 50 });

            await triggerResize();
            fixture.detectChanges();

            expect(trackEl.style.blockSize).toBe('49px');
            expect(trackEl.style.marginBlockEnd).toBe('-49px');
        });

        it('keeps the track layout-neutral on a zero-sized viewport instead of leaving a positive end margin', async () => {
            const { provider, triggerResize } = createResizeTrigger();
            const fixture = createComponent(TestScrollbarTrackVisibility, [provider]);
            const trackEl: HTMLElement = fixture.nativeElement.querySelector('kbq-scrollbar-track');

            setMetrics(getViewportEl(fixture), { clientHeight: 0, clientWidth: 0 });

            await triggerResize();
            fixture.detectChanges();

            // A negative size is dropped by CSSOM while the margin paired with it is not, so an
            // unclamped `size - 1` would leave the track a pixel tall inside a scrollport with no room
            // for it — which changes clientHeight and re-enters this write through the resize observer.
            expect(trackEl.style.blockSize).toBe('0px');
            expect(trackEl.style.marginBlockEnd).toBe('0px');
            expect(trackEl.style.minInlineSize).toBe('0px');
            expect(trackEl.style.maxInlineSize).toBe('0px');
            expect(trackEl.style.marginInlineEnd).toBe('0px');
        });

        it('writes no inline geometry until the ResizeObserver emits', async () => {
            const { provider } = createResizeTrigger();
            const fixture = createComponent(TestScrollbarTrackVisibility, [provider]);
            const trackEl: HTMLElement = fixture.nativeElement.querySelector('kbq-scrollbar-track');

            setMetrics(getViewportEl(fixture), { clientHeight: 50 });

            fixture.detectChanges();

            expect(trackEl.style.blockSize).toBe('');
            expect(trackEl.style.minInlineSize).toBe('');
            expect(trackEl.style.maxInlineSize).toBe('');
            expect(trackEl.style.marginBlockEnd).toBe('');
            expect(trackEl.style.marginInlineEnd).toBe('');
        });

        it('lifts the track over the viewport start padding on both axes so it spans the padding box, flush and without shifting content', async () => {
            const { provider, triggerResize } = createResizeTrigger();
            const fixture = createComponent(TestScrollbarTrackVisibility, [provider]);
            const viewportEl = getViewportEl(fixture);
            const trackEl: HTMLElement = fixture.nativeElement.querySelector('kbq-scrollbar-track');

            setMetrics(viewportEl, { clientHeight: 50, clientWidth: 30 });
            const realGetComputedStyle = window.getComputedStyle.bind(window);

            vi.spyOn(window, 'getComputedStyle').mockImplementation((el) =>
                el === viewportEl
                    ? ({ paddingBlockStart: '8px', paddingInlineStart: '6px' } as CSSStyleDeclaration)
                    : realGetComputedStyle(el)
            );

            await triggerResize();
            fixture.detectChanges();

            expect(trackEl.style.blockSize).toBe('49px');
            expect(trackEl.style.marginBlockStart).toBe('-8px');
            expect(trackEl.style.insetBlockStart).toBe('-8px');
            expect(trackEl.style.marginBlockEnd).toBe('-41px');

            expect(trackEl.style.minInlineSize).toBe('29px');
            expect(trackEl.style.maxInlineSize).toBe('29px');
            expect(trackEl.style.marginInlineStart).toBe('-6px');
            expect(trackEl.style.insetInlineStart).toBe('-6px');
            expect(trackEl.style.marginInlineEnd).toBe('-23px');
        });

        // A write between two reads of one batch forces the second read to lay the page out again.
        it('reads every viewport of a resize batch before writing the geometry of any track', async () => {
            const { provider, triggerResize } = createResizeTrigger();
            const fixture = createComponent(TestScrollbarTracks, [provider]);
            const viewports: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('kbq-scrollbar'));
            const tracks: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('kbq-scrollbar-track'));
            let readAfterWrite = false;

            viewports.forEach((viewport) =>
                Object.defineProperty(viewport, 'clientHeight', {
                    configurable: true,
                    get: () => {
                        readAfterWrite ||= tracks.some(({ style }) => style.blockSize !== '');

                        return 50;
                    }
                })
            );

            await triggerResize();

            expect(readAfterWrite).toBe(false);
            expect(tracks.map(({ style }) => style.blockSize)).toEqual(['49px', '49px']);
        });

        it('toggles kbq-scrollbar-track_revealed while scrolling and clears it after scrolling stops', async () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);
            const trackEl: HTMLElement = fixture.nativeElement.querySelector('kbq-scrollbar-track');

            expect(trackEl.classList).not.toContain('kbq-scrollbar-track_revealed');

            getViewportEl(fixture).dispatchEvent(new Event('scroll'));
            fixture.detectChanges();
            expect(trackEl.classList).toContain('kbq-scrollbar-track_revealed');

            await vi.advanceTimersByTimeAsync(1000);
            fixture.detectChanges();
            expect(trackEl.classList).not.toContain('kbq-scrollbar-track_revealed');
        });

        it('flashScrollIndicators() reveals the track and clears it after hideDelay, without any scroll', async () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);
            const trackEl: HTMLElement = fixture.nativeElement.querySelector('kbq-scrollbar-track');
            const scrollbar: KbqScrollbar = fixture.debugElement.query(By.directive(KbqScrollbar)).componentInstance;

            expect(trackEl.classList).not.toContain('kbq-scrollbar-track_revealed');

            scrollbar.flashScrollIndicators();
            fixture.detectChanges();
            expect(trackEl.classList).toContain('kbq-scrollbar-track_revealed');

            await vi.advanceTimersByTimeAsync(1000);
            fixture.detectChanges();
            expect(trackEl.classList).not.toContain('kbq-scrollbar-track_revealed');
        });

        it('is inserted as the first child of the scrollable element', () => {
            const fixture = createComponent(TestScrollbarTrackVisibility);

            expect(getViewportEl(fixture).firstChild).toBe(fixture.nativeElement.querySelector('kbq-scrollbar-track'));
        });

        describe('motion', () => {
            // The track, both bars and both thumbs.
            const getAnimated = async (
                fixture: ComponentFixture<TestScrollbarTrackVisibility>
            ): Promise<HTMLElement[]> => {
                setMetrics(getViewportEl(fixture), {
                    clientHeight: 100,
                    scrollHeight: 500,
                    clientWidth: 100,
                    scrollWidth: 500
                });

                await tickFrame();
                fixture.detectChanges();

                return Array.from(
                    fixture.nativeElement.querySelectorAll(
                        'kbq-scrollbar-track, .kbq-scrollbar-track__bar, .kbq-scrollbar-track__thumb'
                    )
                );
            };

            it('animates the track by default', async () => {
                const animated = await getAnimated(createComponent(TestScrollbarTrackVisibility));

                expect(animated.length).toBe(5);
                animated.forEach((element) => expect(element.classList).not.toContain('kbq-animations-disabled'));
            });

            it('shows the bars and the thumbs without motion when animations are disabled', async () => {
                const animated = await getAnimated(
                    createComponent(TestScrollbarTrackVisibility, [
                        { provide: KBQ_ANIMATIONS_CONFIG, useValue: { animationsDisabled: true } }
                    ])
                );

                expect(animated.length).toBe(5);
                animated.forEach((element) => expect(element.classList).toContain('kbq-animations-disabled'));
            });
        });
    });

    describe('gesture click suppression', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        // A scroll container, as in the visibility tests: specs run without the component stylesheets.
        @Component({
            selector: 'test-scrollbar-click-suppression',
            imports: [KbqScrollbar],
            template: `
                <div (click)="hostClick()">
                    <kbq-scrollbar style="overflow-x: auto; overflow-y: auto" [kbqScrollbarMode]="mode">
                        <button type="button" class="item">item</button>
                    </kbq-scrollbar>
                </div>
            `
        })
        class TestScrollbarClickSuppression {
            readonly scrollbar = viewChild.required(KbqScrollbar, { read: ElementRef<HTMLElement> });

            mode: KbqScrollbarMode = 'always';
            readonly hostClick = vi.fn();
        }

        const setup = async (fixture: ComponentFixture<TestScrollbarClickSuppression>) => {
            setMetrics(fixture.componentInstance.scrollbar().nativeElement, {
                clientHeight: 100,
                scrollHeight: 500,
                clientWidth: 100,
                scrollWidth: 100
            });

            await tickFrame();
            fixture.detectChanges();

            return {
                bar: fixture.nativeElement.querySelector('.kbq-scrollbar-track__bar_vertical') as HTMLElement,
                item: fixture.nativeElement.querySelector('.item') as HTMLElement,
                hostClick: fixture.componentInstance.hostClick
            };
        };

        it('swallows the click a press+release on the bar produces, so it never reaches the host', async () => {
            const fixture = createComponent(TestScrollbarClickSuppression);
            const { bar, item, hostClick } = await setup(fixture);

            dispatchMouseEvent(bar, 'mousedown');
            dispatchFakeEvent(window, 'mouseup');
            dispatchFakeEvent(item, 'click', true);

            expect(hostClick).not.toHaveBeenCalled();
        });

        it('leaves a click untouched when no gesture started on the bar', async () => {
            const fixture = createComponent(TestScrollbarClickSuppression);
            const { item, hostClick } = await setup(fixture);

            dispatchFakeEvent(item, 'click', true);

            expect(hostClick).toHaveBeenCalledTimes(1);
        });

        it('swallows only the gesture’s own click; a later unrelated click reaches the host', async () => {
            const fixture = createComponent(TestScrollbarClickSuppression);
            const { bar, item, hostClick } = await setup(fixture);

            dispatchMouseEvent(bar, 'mousedown');
            dispatchFakeEvent(window, 'mouseup');
            dispatchFakeEvent(item, 'click', true);
            dispatchFakeEvent(item, 'click', true);

            expect(hostClick).toHaveBeenCalledTimes(1);
        });

        it('arms on the gesture mouseup no matter how long the drag lasts', async () => {
            const fixture = createComponent(TestScrollbarClickSuppression);
            const { bar, item, hostClick } = await setup(fixture);

            dispatchMouseEvent(bar, 'mousedown');
            await vi.advanceTimersByTimeAsync(5000);
            dispatchFakeEvent(window, 'mouseup');
            dispatchFakeEvent(item, 'click', true);

            expect(hostClick).not.toHaveBeenCalled();
        });

        it('does not swallow a click when the gesture produced no mouseup (released off-window)', async () => {
            const fixture = createComponent(TestScrollbarClickSuppression);
            const { bar, item, hostClick } = await setup(fixture);

            dispatchMouseEvent(bar, 'mousedown');
            dispatchFakeEvent(item, 'click', true);

            expect(hostClick).toHaveBeenCalledTimes(1);
        });

        it('drops the suppressor after mouseup when no click follows it', async () => {
            const fixture = createComponent(TestScrollbarClickSuppression);
            const { bar, item, hostClick } = await setup(fixture);

            dispatchMouseEvent(bar, 'mousedown');
            dispatchFakeEvent(window, 'mouseup');
            await vi.advanceTimersByTimeAsync(0);

            dispatchFakeEvent(item, 'click', true);

            expect(hostClick).toHaveBeenCalledTimes(1);
        });

        it('drops the armed suppressor when the track is destroyed mid-gesture', async () => {
            const fixture = createComponent(TestScrollbarClickSuppression);
            const { bar, item, hostClick } = await setup(fixture);

            dispatchMouseEvent(bar, 'mousedown');
            dispatchFakeEvent(window, 'mouseup');
            fixture.componentInstance.mode = 'native';
            fixture.detectChanges();

            dispatchFakeEvent(item, 'click', true);

            expect(hostClick).toHaveBeenCalledTimes(1);
        });
    });

    describe('KbqScrollbarThumb', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        // A scroll container, as in the visibility tests: specs run without the component stylesheets.
        @Component({
            selector: 'test-scrollbar-thumb',
            imports: [KbqScrollbarViewport],
            template: `
                <div
                    #viewport
                    kbqScrollbarViewport
                    kbqScrollbarMode="always"
                    style="overflow-x: auto; overflow-y: auto"
                ></div>
            `
        })
        class TestScrollbarThumb {
            readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
        }

        type ThumbOrientation = 'vertical' | 'horizontal';

        const getThumbElements = async (
            fixture: ComponentFixture<TestScrollbarThumb>,
            orientation: ThumbOrientation
        ): Promise<{ viewport: HTMLElement; bar: HTMLElement; thumb: HTMLElement }> => {
            const viewport = fixture.componentInstance.viewport().nativeElement;

            setMetrics(viewport, {
                clientHeight: 100,
                scrollHeight: 300,
                clientWidth: 100,
                scrollWidth: 300
            });

            await tickFrame();
            fixture.detectChanges();

            const bar = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
                `.kbq-scrollbar-track__bar_${orientation}`
            );
            const thumb = bar?.querySelector<HTMLElement>('.kbq-scrollbar-track__thumb');

            if (!bar || !thumb) {
                throw new Error(`Expected the ${orientation} scrollbar thumb to be rendered`);
            }

            return { viewport, bar, thumb };
        };

        it('applies top/height to a vertical thumb, not insetInlineStart/width', async () => {
            const fixture = createComponent(TestScrollbarThumb);
            const { viewport, thumb } = await getThumbElements(fixture, 'vertical');

            setMetrics(viewport, { scrollTop: 50, scrollHeight: 200, clientHeight: 100 });
            viewport.dispatchEvent(new Event('scroll'));

            expect(thumb.style.top).not.toBe('');
            expect(thumb.style.height).not.toBe('');
            expect(thumb.style.insetInlineStart).toBe('');
        });

        it('applies insetInlineStart/width to a horizontal thumb, not top/height (orientation forwarding)', async () => {
            const fixture = createComponent(TestScrollbarThumb);
            const { viewport, thumb } = await getThumbElements(fixture, 'horizontal');

            setMetrics(viewport, { scrollLeft: 50, scrollWidth: 200, clientWidth: 100 });
            viewport.dispatchEvent(new Event('scroll'));

            expect(thumb.style.insetInlineStart).not.toBe('');
            expect(thumb.style.width).not.toBe('');
            expect(thumb.style.top).toBe('');
        });

        // A thumb that reads after another one has written forces a layout per thumb created in the render.
        it('reads the viewport for every thumb created in a render before positioning any of them', async () => {
            const fixture = createComponent(TestScrollbarThumb);
            const viewport = fixture.componentInstance.viewport().nativeElement;
            const getThumbs = () =>
                Array.from(
                    (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.kbq-scrollbar-track__thumb')
                );
            let readAfterWrite = false;

            setMetrics(viewport, { clientHeight: 100, scrollHeight: 300, clientWidth: 100, scrollWidth: 300 });
            Object.defineProperty(viewport, 'scrollTop', {
                configurable: true,
                get: () => {
                    readAfterWrite ||= getThumbs().some(
                        ({ style }) => style.top !== '' || style.insetInlineStart !== ''
                    );

                    return 0;
                }
            });

            await tickFrame();
            fixture.detectChanges();

            expect(getThumbs().length).toBe(2);
            expect(readAfterWrite).toBe(false);
        });

        it('drags the vertical thumb to update the viewport scrollTop, not scrollLeft', async () => {
            const fixture = createComponent(TestScrollbarThumb);
            const { viewport, bar, thumb } = await getThumbElements(fixture, 'vertical');

            setMetrics(thumb, { offsetHeight: 0, offsetWidth: 0 });
            setRect(thumb, { top: 0, left: 0, height: 1, width: 1 });
            setRect(bar, { top: 0, left: 0, height: 100, width: 100, right: 100, bottom: 100 });

            dispatchMouseEvent(thumb, 'mousedown', 0, 0);
            await vi.advanceTimersByTimeAsync(0);
            dispatchMouseEvent(document, 'mousemove', 50, 50);
            await vi.advanceTimersByTimeAsync(0);
            dispatchMouseEvent(document, 'mouseup');
            await vi.advanceTimersByTimeAsync(0);

            expect(viewport.scrollTop).toBe(100);
            expect(viewport.scrollLeft).toBe(0);
        });

        it('drags the thumb with an instant scroll without toggling inline scrollBehavior', async () => {
            const fixture = createComponent(TestScrollbarThumb);
            const { viewport, bar, thumb } = await getThumbElements(fixture, 'vertical');

            setMetrics(thumb, { offsetHeight: 0, offsetWidth: 0 });
            setRect(thumb, { top: 0, left: 0, height: 1, width: 1 });
            setRect(bar, { top: 0, left: 0, height: 100, width: 100, right: 100, bottom: 100 });
            viewport.style.scrollBehavior = 'smooth';
            const scrollToSpy = vi.spyOn(viewport, 'scrollTo');

            dispatchMouseEvent(thumb, 'mousedown', 0, 0);
            await vi.advanceTimersByTimeAsync(0);
            dispatchMouseEvent(document, 'mousemove', 50, 50);
            await vi.advanceTimersByTimeAsync(0);
            dispatchMouseEvent(document, 'mouseup');
            await vi.advanceTimersByTimeAsync(0);

            expect(scrollToSpy).toHaveBeenCalledWith({ top: 100, behavior: 'instant' });
            expect(viewport.style.scrollBehavior).toBe('smooth');
        });

        it('jumps to the click position when clicking the track, not the thumb', async () => {
            const fixture = createComponent(TestScrollbarThumb);
            const { viewport, bar, thumb } = await getThumbElements(fixture, 'vertical');

            setMetrics(thumb, { offsetHeight: 0, offsetWidth: 0 });
            setRect(bar, { top: 0, left: 0, height: 100, width: 100, right: 100, bottom: 100 });

            dispatchMouseEvent(bar, 'mousedown', 50, 50);
            await vi.advanceTimersByTimeAsync(0);

            expect(viewport.scrollTop).toBe(100);
        });

        // Clicking the middle of the track lands in the middle of the scroll range whatever the thumb
        // measures — anchoring the thumb by its edge instead would make the result thumb-size dependent.
        it.each([20, 40])(
            'centers a %ipx thumb under the pointer when clicking the track',
            async (thumbSize: number) => {
                const fixture = createComponent(TestScrollbarThumb);
                const { viewport, bar, thumb } = await getThumbElements(fixture, 'vertical');

                setMetrics(thumb, { offsetHeight: thumbSize, offsetWidth: thumbSize });
                setRect(bar, { top: 0, left: 0, height: 100, width: 100, right: 100, bottom: 100 });

                dispatchMouseEvent(bar, 'mousedown', 50, 50);
                await vi.advanceTimersByTimeAsync(0);

                expect(viewport.scrollTop).toBe(100);
            }
        );

        // Documents the current behavior: unlike native scrollbars, the track answers to every button.
        it.each<[string, number]>([
            ['left', 0],
            ['middle', 1],
            ['right', 2]
        ])('scrolls on a track click made with the %s button', async (_: string, button: number) => {
            const fixture = createComponent(TestScrollbarThumb);
            const { viewport, bar, thumb } = await getThumbElements(fixture, 'vertical');

            setMetrics(thumb, { offsetHeight: 0, offsetWidth: 0 });
            setRect(bar, { top: 0, left: 0, height: 100, width: 100, right: 100, bottom: 100 });

            dispatchMouseEvent(bar, 'mousedown', 50, 50, createMouseEvent('mousedown', 50, 50, button));
            await vi.advanceTimersByTimeAsync(0);

            expect(viewport.scrollTop).toBe(100);
        });

        it('drags the horizontal thumb to update the viewport scrollLeft, not scrollTop', async () => {
            const fixture = createComponent(TestScrollbarThumb);
            const { viewport, bar, thumb } = await getThumbElements(fixture, 'horizontal');

            setMetrics(thumb, { offsetHeight: 0, offsetWidth: 0 });
            setRect(thumb, { top: 0, left: 0, height: 1, width: 1 });
            setRect(bar, { top: 0, left: 0, height: 100, width: 100, right: 100, bottom: 100 });

            dispatchMouseEvent(thumb, 'mousedown', 0, 0);
            await vi.advanceTimersByTimeAsync(0);
            dispatchMouseEvent(document, 'mousemove', 50, 50);
            await vi.advanceTimersByTimeAsync(0);
            dispatchMouseEvent(document, 'mouseup');
            await vi.advanceTimersByTimeAsync(0);

            expect(viewport.scrollLeft).toBe(100);
            expect(viewport.scrollTop).toBe(0);
        });

        it('negates the horizontal offset in RTL when clicking the track', async () => {
            @Component({
                selector: 'test-scrollbar-thumb-rtl',
                imports: [Dir, KbqScrollbarViewport],
                template: `
                    <div
                        #viewport
                        kbqScrollbarViewport
                        kbqScrollbarMode="always"
                        dir="rtl"
                        style="overflow-x: auto; overflow-y: auto"
                    ></div>
                `
            })
            class TestScrollbarThumbRtl extends TestScrollbarThumb {}

            const fixture = createComponent(TestScrollbarThumbRtl);
            const { viewport, bar, thumb } = await getThumbElements(fixture, 'horizontal');

            setMetrics(thumb, { offsetHeight: 0, offsetWidth: 0 });
            setRect(bar, { top: 0, left: 0, height: 100, width: 100, right: 100, bottom: 100 });

            dispatchMouseEvent(bar, 'mousedown', 50, 50);
            await vi.advanceTimersByTimeAsync(0);

            // Mirrors the LTR "jumps to the click position" test's +100, negated: RTL measures the
            // click offset from the track's right edge instead of its left.
            expect(viewport.scrollLeft).toBe(-100);
        });

        it('centers the thumb under the pointer when clicking the horizontal track', async () => {
            const fixture = createComponent(TestScrollbarThumb);
            const { viewport, bar, thumb } = await getThumbElements(fixture, 'horizontal');

            setMetrics(thumb, { offsetHeight: 20, offsetWidth: 20 });
            setRect(bar, { top: 0, left: 0, height: 100, width: 100, right: 100, bottom: 100 });

            dispatchMouseEvent(bar, 'mousedown', 50, 50);
            await vi.advanceTimersByTimeAsync(0);

            expect(viewport.scrollLeft).toBe(100);
        });

        it('centers the thumb under the pointer when clicking the horizontal track in RTL', async () => {
            @Component({
                selector: 'test-scrollbar-thumb-rtl-centering',
                imports: [Dir, KbqScrollbarViewport],
                template: `
                    <div
                        #viewport
                        kbqScrollbarViewport
                        kbqScrollbarMode="always"
                        dir="rtl"
                        style="overflow-x: auto; overflow-y: auto"
                    ></div>
                `
            })
            class TestScrollbarThumbRtlCentering extends TestScrollbarThumb {}

            const fixture = createComponent(TestScrollbarThumbRtlCentering);
            const { viewport, bar, thumb } = await getThumbElements(fixture, 'horizontal');

            setMetrics(thumb, { offsetHeight: 20, offsetWidth: 20 });
            setRect(bar, { top: 0, left: 0, height: 100, width: 100, right: 100, bottom: 100 });

            dispatchMouseEvent(bar, 'mousedown', 50, 50);
            await vi.advanceTimersByTimeAsync(0);

            // Half the thumb is added back towards the track's right edge, mirroring the LTR case:
            // subtracting it instead would overshoot to -150.
            expect(viewport.scrollLeft).toBe(-100);
        });

        it('detects RTL from a bare dir="rtl" ancestor without CDK Dir/BidiModule', async () => {
            @Component({
                selector: 'test-scrollbar-thumb-rtl-bare',
                imports: [KbqScrollbarViewport],
                template: `
                    <div dir="rtl">
                        <div
                            #viewport
                            kbqScrollbarViewport
                            kbqScrollbarMode="always"
                            style="overflow-x: auto; overflow-y: auto"
                        ></div>
                    </div>
                `
            })
            class TestScrollbarThumbRtlBare extends TestScrollbarThumb {}

            const fixture = createComponent(TestScrollbarThumbRtlBare);
            const { bar, thumb, viewport } = await getThumbElements(fixture, 'horizontal');

            setMetrics(thumb, { offsetHeight: 0, offsetWidth: 0 });
            setRect(bar, { top: 0, left: 0, height: 100, width: 100, right: 100, bottom: 100 });

            dispatchMouseEvent(bar, 'mousedown', 50, 50);
            await vi.advanceTimersByTimeAsync(0);

            expect(viewport.scrollLeft).toBe(-100);
        });

        it('reserves top-offset room for the CSS-enforced min thumb size on very long content', async () => {
            const fixture = createComponent(TestScrollbarThumb);
            const { viewport, thumb } = await getThumbElements(fixture, 'vertical');

            // Content is long enough that the natural view fraction (1%) is far below what the
            // CSS-enforced min thumb box size (32px min-size + 3px gap on each side = 38px) would
            // need — the compensation formula should reserve 38% of top-offset room so the
            // min-size thumb still reaches the track's bottom edge instead of overhanging it.
            setMetrics(viewport, { scrollTop: 9900, scrollHeight: 10000, clientHeight: 100 });
            viewport.dispatchEvent(new Event('scroll'));

            expect(parseFloat(thumb.style.top)).toBeCloseTo(62, 5);
        });

        describe('ARIA', () => {
            it('marks the thumb with role="scrollbar"', async () => {
                const fixture = createComponent(TestScrollbarThumb);
                const { thumb } = await getThumbElements(fixture, 'vertical');

                expect(thumb.getAttribute('role')).toBe('scrollbar');
            });

            it.each<['vertical' | 'horizontal']>([['vertical'], ['horizontal']])(
                'sets aria-orientation to the current orientation: %s',
                async (orientation) => {
                    const fixture = createComponent(TestScrollbarThumb);
                    const { thumb } = await getThumbElements(fixture, orientation);

                    expect(thumb.getAttribute('aria-orientation')).toBe(orientation);
                }
            );

            it('points aria-controls at the viewport element', async () => {
                const fixture = createComponent(TestScrollbarThumb);
                const { viewport, thumb } = await getThumbElements(fixture, 'vertical');

                expect(viewport.id).not.toBe('');
                expect(thumb.getAttribute('aria-controls')).toBe(viewport.id);
            });

            it('sets a fixed 0/100 aria-valuemin/aria-valuemax percentage range', async () => {
                const fixture = createComponent(TestScrollbarThumb);
                const { thumb } = await getThumbElements(fixture, 'vertical');

                expect(thumb.getAttribute('aria-valuemin')).toBe('0');
                expect(thumb.getAttribute('aria-valuemax')).toBe('100');
            });

            it('sets aria-valuenow when the thumb is created', async () => {
                const fixture = createComponent(TestScrollbarThumb);
                const { thumb } = await getThumbElements(fixture, 'vertical');

                expect(thumb.getAttribute('aria-valuenow')).not.toBeNull();
            });

            it('reflects the scrolled percentage in aria-valuenow', async () => {
                const fixture = createComponent(TestScrollbarThumb);
                const { viewport, thumb } = await getThumbElements(fixture, 'vertical');

                setMetrics(viewport, { scrollTop: 0, scrollHeight: 300, clientHeight: 100 });
                viewport.dispatchEvent(new Event('scroll'));
                expect(thumb.getAttribute('aria-valuenow')).toBe('0');

                setMetrics(viewport, { scrollTop: 100, scrollHeight: 300, clientHeight: 100 });
                viewport.dispatchEvent(new Event('scroll'));
                expect(thumb.getAttribute('aria-valuenow')).toBe('50');

                setMetrics(viewport, { scrollTop: 200, scrollHeight: 300, clientHeight: 100 });
                viewport.dispatchEvent(new Event('scroll'));
                expect(thumb.getAttribute('aria-valuenow')).toBe('100');
            });

            it('defaults aria-valuenow to 0 rather than NaN when there is nothing to scroll', async () => {
                const fixture = createComponent(TestScrollbarThumb);
                const { viewport, thumb } = await getThumbElements(fixture, 'vertical');

                setMetrics(viewport, { scrollTop: 0, scrollHeight: 100, clientHeight: 100 });
                viewport.dispatchEvent(new Event('scroll'));

                expect(thumb.getAttribute('aria-valuenow')).toBe('0');
            });
        });
    });

    describe('scroll-to API', () => {
        @Component({
            selector: 'test-scrollbar-scroll-to',
            imports: [KbqScrollbar],
            template: `
                <kbq-scrollbar kbqScrollbarMode="always" style="height: 100px">
                    <div #target style="margin-top: 40px">target</div>
                </kbq-scrollbar>
            `
        })
        class TestScrollbarScrollTo {
            readonly scrollbar = viewChild.required(KbqScrollbar);
            readonly scrollbarEl = viewChild.required(KbqScrollbar, { read: ElementRef<HTMLElement> });
            readonly target = viewChild.required<ElementRef<HTMLElement>>('target');
        }

        const spyOnScrollTo = (fixture: ComponentFixture<TestScrollbarScrollTo>) =>
            vi.spyOn(getScrollable(fixture), 'scrollTo').mockImplementation(() => {});

        it('scrollTo delegates to CdkScrollable.scrollTo', () => {
            const fixture = createComponent(TestScrollbarScrollTo);
            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.scrollbar().scrollTo({ top: 10, left: 20, behavior: 'smooth' });

            expect(scrollToSpy).toHaveBeenCalledWith({ top: 10, left: 20, behavior: 'smooth' });
        });

        it('scrollToTop scrolls to top: 0', () => {
            const fixture = createComponent(TestScrollbarScrollTo);
            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.scrollbar().scrollToTop('smooth');

            expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
        });

        it('scrollToBottom scrolls to top: scrollHeight', () => {
            const fixture = createComponent(TestScrollbarScrollTo);

            setMetrics(fixture.componentInstance.scrollbarEl().nativeElement, { scrollHeight: 999 });
            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.scrollbar().scrollToBottom();

            expect(scrollToSpy).toHaveBeenCalledWith({ top: 999, behavior: undefined });
        });

        it('scrollStart scrolls to start: 0', () => {
            const fixture = createComponent(TestScrollbarScrollTo);
            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.scrollbar().scrollStart();

            expect(scrollToSpy).toHaveBeenCalledWith({ start: 0, behavior: undefined });
        });

        it('scrollEnd scrolls to end: 0', () => {
            const fixture = createComponent(TestScrollbarScrollTo);
            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.scrollbar().scrollEnd();

            expect(scrollToSpy).toHaveBeenCalledWith({ end: 0, behavior: undefined });
        });

        it('scrollToElement accepts an HTMLElement target', () => {
            const fixture = createComponent(TestScrollbarScrollTo);
            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.scrollbar().scrollToElement(fixture.componentInstance.target().nativeElement);

            expect(scrollToSpy).toHaveBeenCalled();
        });

        it('scrollToElement accepts a selector string resolved against the scrollbar', () => {
            const fixture = createComponent(TestScrollbarScrollTo);
            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.scrollbar().scrollToElement('div');

            expect(scrollToSpy).toHaveBeenCalled();
        });

        it('scrollToElement no-ops for an unmatched selector', () => {
            const fixture = createComponent(TestScrollbarScrollTo);
            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.scrollbar().scrollToElement('.does-not-exist');

            expect(scrollToSpy).not.toHaveBeenCalled();
        });

        it('scrollToElement applies top/left gap options', () => {
            const fixture = createComponent(TestScrollbarScrollTo);
            const target = fixture.componentInstance.target().nativeElement;

            Object.defineProperty(target, 'offsetTop', { configurable: true, value: 100 });
            Object.defineProperty(target, 'offsetLeft', { configurable: true, value: 100 });
            Object.defineProperty(target, 'offsetParent', { configurable: true, value: null });

            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.scrollbar().scrollToElement(target, { top: 16, left: 16 });

            expect(scrollToSpy).toHaveBeenCalledWith({ top: 84, left: 84, behavior: undefined });
        });

        it('scrollIntoView centers the target within the viewport', () => {
            const fixture = createComponent(TestScrollbarScrollTo);
            const scrollbarEl = fixture.componentInstance.scrollbarEl().nativeElement;
            const target = fixture.componentInstance.target().nativeElement;

            setMetrics(scrollbarEl, { clientHeight: 100, clientWidth: 100 });
            Object.defineProperty(target, 'offsetTop', { configurable: true, value: 200 });
            Object.defineProperty(target, 'offsetLeft', { configurable: true, value: 200 });
            Object.defineProperty(target, 'offsetParent', { configurable: true, value: null });
            Object.defineProperty(target, 'offsetHeight', { configurable: true, value: 50 });
            Object.defineProperty(target, 'offsetWidth', { configurable: true, value: 50 });

            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.scrollbar().scrollIntoView(target);

            expect(scrollToSpy).toHaveBeenCalledWith({ top: 175, left: 175 });
        });
    });

    describe('scrollChanges', () => {
        @Component({
            selector: 'test-scrollbar-scroll-changes',
            imports: [KbqScrollbar],
            template: `
                <kbq-scrollbar kbqScrollbarMode="always">content</kbq-scrollbar>
            `
        })
        class TestScrollbarScrollChanges {
            readonly scrollbar = viewChild.required(KbqScrollbar);
        }

        it('emits on the native scroll event', () => {
            const fixture = createComponent(TestScrollbarScrollChanges);
            const scrollbar = fixture.componentInstance.scrollbar();
            const handler = vi.fn();

            scrollbar.scrollChanges.subscribe(handler);
            scrollbar.getNativeElement().dispatchEvent(new Event('scroll'));

            expect(handler).toHaveBeenCalledTimes(1);
        });
    });

    describe('kbqOverflowShadowContainer integration', () => {
        it('a co-located kbqOverflowShadowContainer tracks scroll via the native fallback (no KBQ_OVERFLOW_SHADOW_SOURCE wiring needed — the scrollbar host is the scroll element itself)', () => {
            @Component({
                selector: 'test-scrollbar-overflow-shadow-container',
                imports: [KbqScrollbar, KbqOverflowShadowContainer],
                template: `
                    <kbq-scrollbar
                        #container="kbqOverflowShadowContainer"
                        kbqOverflowShadowContainer
                        kbqScrollbarMode="always"
                    >
                        content
                    </kbq-scrollbar>
                `
            })
            class TestScrollbarOverflowShadowContainer {
                readonly scrollbar = viewChild.required(KbqScrollbar);
                readonly container = viewChild.required(KbqOverflowShadowContainer);
            }

            const fixture = createComponent(TestScrollbarOverflowShadowContainer);
            const { scrollbar, container } = fixture.componentInstance;

            setMetrics(scrollbar().getNativeElement(), { scrollTop: 0, clientHeight: 100, scrollHeight: 300 });
            container().checkOverflow();

            expect(container().overflow()).toEqual({ top: false, bottom: true });

            setMetrics(scrollbar().getNativeElement(), { scrollTop: 50, clientHeight: 100, scrollHeight: 300 });
            scrollbar().getNativeElement().dispatchEvent(new Event('scroll'));

            expect(container().overflow()).toEqual({ top: true, bottom: true });
        });
    });

    describe(KbqScrollbarViewport.name, () => {
        @Component({
            selector: 'test-standalone-viewport',
            imports: [KbqScrollbarViewport],
            template: `
                <div kbqScrollbarViewport style="height: 100px" [kbqScrollbarMode]="mode">
                    <div #target style="margin-top: 40px">target</div>
                </div>
            `
        })
        class TestStandaloneViewport {
            readonly viewport = viewChild.required(KbqScrollbarViewport);
            readonly viewportEl = viewChild.required(KbqScrollbarViewport, { read: ElementRef<HTMLElement> });
            readonly scrollable = viewChild.required(CdkScrollable);
            readonly target = viewChild.required<ElementRef<HTMLElement>>('target');

            mode: KbqScrollbarMode | undefined;
        }

        const spyOnScrollTo = (fixture: ComponentFixture<TestStandaloneViewport>) =>
            vi
                .spyOn(
                    fixture.debugElement.query(By.directive(KbqScrollbarViewport)).injector.get(CdkScrollable),
                    'scrollTo'
                )
                .mockImplementation(() => {});

        describe('ScrollDispatcher registration', () => {
            @Component({
                selector: 'test-virtual-viewport-registration',
                imports: [ScrollingModule, KbqScrollbarViewport],
                template: `
                    <cdk-virtual-scroll-viewport kbqScrollbarViewport itemSize="20" style="height: 100px">
                        <div *cdkVirtualFor="let item of items" style="height: 20px">{{ item }}</div>
                    </cdk-virtual-scroll-viewport>
                `
            })
            class TestVirtualViewportRegistration {
                readonly viewport = viewChild.required(KbqScrollbarViewport);
                readonly viewportEl = viewChild.required(KbqScrollbarViewport, { read: ElementRef<HTMLElement> });

                readonly items = Array.from({ length: 50 }, (_, i) => i);
            }

            const registrationsFor = (el: HTMLElement): CdkScrollable[] =>
                [...TestBed.inject(ScrollDispatcher).scrollContainers.keys()].filter(
                    (scrollable) => scrollable.getElementRef().nativeElement === el
                );

            it('keeps a single registration for a virtual-scroll viewport, and it is the one the directive uses', () => {
                const fixture = createComponent(TestVirtualViewportRegistration);
                const el = fixture.componentInstance.viewportEl().nativeElement;
                const injected = fixture.debugElement
                    .query(By.directive(KbqScrollbarViewport))
                    .injector.get(CdkScrollable);

                const registered = registrationsFor(el);

                expect(registered).toEqual([injected]);
            });

            it('emits once per scroll for a virtual-scroll viewport', () => {
                const fixture = createComponent(TestVirtualViewportRegistration);
                const el = fixture.componentInstance.viewportEl().nativeElement;
                const scrolled = vi.fn();
                const subscription = TestBed.inject(ScrollDispatcher).scrolled(0).subscribe(scrolled);

                dispatchFakeEvent(el, 'scroll');

                expect(scrolled).toHaveBeenCalledTimes(1);

                subscription.unsubscribe();
            });

            it('leaves the sole registration of a plain viewport untouched', () => {
                @Component({
                    selector: 'test-plain-viewport-registration',
                    imports: [KbqScrollbarViewport],
                    template: `
                        <div kbqScrollbarViewport style="height: 100px"></div>
                    `
                })
                class TestPlainViewportRegistration {
                    readonly viewportEl = viewChild.required(KbqScrollbarViewport, { read: ElementRef<HTMLElement> });
                }

                const fixture = createComponent(TestPlainViewportRegistration);
                const el = fixture.componentInstance.viewportEl().nativeElement;

                expect(registrationsFor(el).length).toBe(1);
            });
        });

        it('exposes CdkScrollable on the same host element when used standalone', () => {
            const fixture = createComponent(TestStandaloneViewport);

            expect(fixture.componentInstance.scrollable().getElementRef().nativeElement).toBe(
                fixture.componentInstance.viewportEl().nativeElement
            );
        });

        describe('id', () => {
            it('generates an id when the host element does not already have one', () => {
                const fixture = createComponent(TestStandaloneViewport);

                expect(fixture.componentInstance.viewportEl().nativeElement.id).not.toBe('');
            });

            it('preserves an id the consumer already set instead of overwriting it', () => {
                @Component({
                    selector: 'test-standalone-viewport-existing-id',
                    imports: [KbqScrollbarViewport],
                    template: `
                        <div kbqScrollbarViewport id="consumer-id"></div>
                    `
                })
                class TestStandaloneViewportExistingId {
                    readonly viewportEl = viewChild.required(KbqScrollbarViewport, { read: ElementRef<HTMLElement> });
                }

                const fixture = createComponent(TestStandaloneViewportExistingId);

                expect(fixture.componentInstance.viewportEl().nativeElement.id).toBe('consumer-id');
            });

            it('preserves an id the consumer binds via [id] instead of overwriting it', () => {
                @Component({
                    selector: 'test-standalone-viewport-bound-id',
                    imports: [KbqScrollbarViewport],
                    template: `
                        <div kbqScrollbarViewport [id]="boundId"></div>
                    `
                })
                class TestStandaloneViewportBoundId {
                    readonly viewportEl = viewChild.required(KbqScrollbarViewport, { read: ElementRef<HTMLElement> });

                    boundId = 'bound-consumer-id';
                }

                const fixture = createComponent(TestStandaloneViewportBoundId);

                expect(fixture.componentInstance.viewportEl().nativeElement.id).toBe('bound-consumer-id');
            });

            it('generates different ids for different instances', () => {
                @Component({
                    selector: 'test-standalone-viewport-pair',
                    imports: [KbqScrollbarViewport],
                    template: `
                        <div kbqScrollbarViewport></div>
                        <div kbqScrollbarViewport></div>
                    `
                })
                class TestStandaloneViewportPair {}

                const fixture = createComponent(TestStandaloneViewportPair);
                const ids = fixture.debugElement
                    .queryAll(By.directive(KbqScrollbarViewport))
                    .map((debugEl) => debugEl.nativeElement.id);

                expect(ids[0]).not.toBe(ids[1]);
            });
        });

        it('defaults mode from KBQ_SCROLLBAR_OPTIONS when used standalone', () => {
            // No [kbqScrollbarMode] binding at all here — even binding to `undefined` counts as "a value was
            // provided" and would bypass input()'s default-value fallback.
            @Component({
                selector: 'test-standalone-viewport-default-mode',
                imports: [KbqScrollbarViewport],
                template: `
                    <div kbqScrollbarViewport></div>
                `
            })
            class TestStandaloneViewportDefaultMode {
                readonly viewport = viewChild.required(KbqScrollbarViewport);
            }

            const fixture = createComponent(TestStandaloneViewportDefaultMode, [
                kbqScrollbarOptionsProvider({ mode: 'always' })
            ]);

            expect(fixture.componentInstance.viewport().mode()).toBe('always');
        });

        it.each<[KbqScrollbarMode, boolean]>([
            ['hover', true],
            ['always', true],
            ['native', false],
            ['hidden', true]
        ])('sets kbq-scrollbar-viewport_native-scrollbar-hidden for mode="%s": %s', (mode, expected) => {
            const fixture = createComponent(TestStandaloneViewport);

            fixture.componentInstance.mode = mode;
            fixture.detectChanges();

            expect(
                fixture.componentInstance
                    .viewportEl()
                    .nativeElement.classList.contains('kbq-scrollbar-viewport_native-scrollbar-hidden')
            ).toBe(expected);
        });

        it.each<[KbqScrollbarMode, boolean]>([
            ['hover', true],
            ['always', true],
            ['native', false],
            ['hidden', false]
        ])('creates the track for the standalone viewport too, for mode="%s": %s', (mode, expected) => {
            const fixture = createComponent(TestStandaloneViewport);

            fixture.componentInstance.mode = mode;
            fixture.detectChanges();

            const trackEl = fixture.nativeElement.querySelector('kbq-scrollbar-track');

            expect(!!trackEl).toBe(expected);
            // The track, when there is one, leads the viewport.
            expect(fixture.componentInstance.viewportEl().nativeElement.firstChild === trackEl).toBe(expected);
        });

        it('scrollTo delegates to CdkScrollable.scrollTo', () => {
            const fixture = createComponent(TestStandaloneViewport);
            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.viewport().scrollTo({ top: 10, left: 20, behavior: 'smooth' });

            expect(scrollToSpy).toHaveBeenCalledWith({ top: 10, left: 20, behavior: 'smooth' });
        });

        it('scrollToBottom scrolls to top: scrollHeight', () => {
            const fixture = createComponent(TestStandaloneViewport);

            setMetrics(fixture.componentInstance.viewportEl().nativeElement, { scrollHeight: 999 });
            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.viewport().scrollToBottom();

            expect(scrollToSpy).toHaveBeenCalledWith({ top: 999, behavior: undefined });
        });

        it('scrollToElement accepts an HTMLElement target and applies top/left gap options', () => {
            const fixture = createComponent(TestStandaloneViewport);
            const target = fixture.componentInstance.target().nativeElement;

            Object.defineProperty(target, 'offsetTop', { configurable: true, value: 100 });
            Object.defineProperty(target, 'offsetLeft', { configurable: true, value: 100 });
            Object.defineProperty(target, 'offsetParent', { configurable: true, value: null });

            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.viewport().scrollToElement(target, { top: 16, left: 16 });

            expect(scrollToSpy).toHaveBeenCalledWith({ top: 84, left: 84, behavior: undefined });
        });

        it('scrollIntoView centers the target within the viewport', () => {
            const fixture = createComponent(TestStandaloneViewport);
            const viewportEl = fixture.componentInstance.viewportEl().nativeElement;
            const target = fixture.componentInstance.target().nativeElement;

            setMetrics(viewportEl, { clientHeight: 100, clientWidth: 100 });
            Object.defineProperty(target, 'offsetTop', { configurable: true, value: 200 });
            Object.defineProperty(target, 'offsetLeft', { configurable: true, value: 200 });
            Object.defineProperty(target, 'offsetParent', { configurable: true, value: null });
            Object.defineProperty(target, 'offsetHeight', { configurable: true, value: 50 });
            Object.defineProperty(target, 'offsetWidth', { configurable: true, value: 50 });

            const scrollToSpy = spyOnScrollTo(fixture);

            fixture.componentInstance.viewport().scrollIntoView(target);

            // top/left = offset + size/2 - viewportSize/2 = 200 + 25 - 50 = 175
            expect(scrollToSpy).toHaveBeenCalledWith({ top: 175, left: 175 });
        });
    });
});
