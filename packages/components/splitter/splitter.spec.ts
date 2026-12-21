import { type Direction, Directionality } from '@angular/cdk/bidi';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import { ViewportRuler } from '@angular/cdk/scrolling';
import { Component, Injectable, type Provider, signal, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BehaviorSubject, EMPTY, type Observable, Subject } from 'rxjs';
import { KBQ_WINDOW } from '@koobiq/components/core';
import {
    fitSplitterSizes,
    KbqSplitter,
    type KbqSplitterAppearance,
    kbqSplitterOptionsProvider,
    type KbqSplitterOrientation,
    KbqSplitterPanel,
    type KbqSplitterSize,
    resizeSplitterSizesAt,
    resolveSplitterSize,
    snapSplitterSize
} from './splitter';

/** Size the splitter measures itself as; every expectation below is expressed against it. */
const CONTAINER_SIZE = 600;

/** Viewport the `vw` and `vh` sizes resolve against until a test resizes it. */
const VIEWPORT = { width: 1000, height: 500 };

/** `SharedResizeObserver` stand-in: the real one never emits in jsdom, where `ResizeObserver` is a no-op stub. */
@Injectable()
class MockResizeObserver extends SharedResizeObserver {
    changes = new BehaviorSubject<ResizeObserverEntry[]>([]);

    override observe(_target: Element, _options?: ResizeObserverOptions): Observable<ResizeObserverEntry[]> {
        return this.changes.asObservable();
    }
}

/** `ViewportRuler` stand-in: jsdom's window never resizes, and the real one audits its events on a timer. */
@Injectable()
class MockViewportRuler {
    private readonly changes = new Subject<Event>();
    private size = VIEWPORT;

    change(): Observable<Event> {
        return this.changes;
    }

    getViewportSize(): { width: number; height: number } {
        return this.size;
    }

    resize(width: number, height: number): void {
        this.size = { width, height };
        this.changes.next(new Event('resize'));
    }
}

/** jsdom computes no layout, so the padding the splitter subtracts has to be supplied. */
const windowStub: Provider = {
    provide: KBQ_WINDOW,
    useValue: {
        addEventListener: window.addEventListener.bind(window),
        removeEventListener: window.removeEventListener.bind(window),
        getComputedStyle: () => ({ paddingLeft: '0px', paddingRight: '0px', paddingTop: '0px', paddingBottom: '0px' })
    }
};

type TestPanel = {
    id: string;
    size?: KbqSplitterSize;
    minSize?: KbqSplitterSize;
    maxSize?: KbqSplitterSize;
    snapSizes?: KbqSplitterSize[];
    snapTolerance?: number;
    collapsible?: boolean;
    collapsedSize?: KbqSplitterSize;
};

@Component({
    selector: 'test-splitter',
    imports: [KbqSplitter, KbqSplitterPanel],
    template: `
        <kbq-splitter
            [appearance]="appearance()"
            [disabled]="disabled()"
            [orientation]="orientation()"
            [(layout)]="layout"
        >
            @for (panel of panels(); track panel.id) {
                <kbq-splitter-panel
                    [collapsedSize]="panel.collapsedSize ?? 0"
                    [collapsible]="panel.collapsible ?? false"
                    [maxSize]="panel.maxSize"
                    [minSize]="panel.minSize"
                    [size]="panel.size"
                    [snapSizes]="panel.snapSizes ?? []"
                    [snapTolerance]="panel.snapTolerance ?? 32"
                >
                    {{ panel.id }}
                </kbq-splitter-panel>
            }
        </kbq-splitter>
    `
})
class TestSplitter {
    readonly panels = signal<TestPanel[]>([{ id: 'first' }, { id: 'second' }]);
    readonly orientation = signal<KbqSplitterOrientation>('horizontal');
    readonly appearance = signal<KbqSplitterAppearance>('divider');
    readonly disabled = signal(false);
    readonly layout = signal<number[] | null>(null);
}

/** Binds neither `appearance` nor `snapTolerance`, so the options token is what decides both. */
@Component({
    selector: 'test-splitter-options',
    imports: [KbqSplitter, KbqSplitterPanel],
    template: `
        <kbq-splitter>
            <kbq-splitter-panel>first</kbq-splitter-panel>
            <kbq-splitter-panel [snapSizes]="[200]">second</kbq-splitter-panel>
        </kbq-splitter>
    `
})
class TestSplitterOptions {}

/** Declares its size in the template, so the very first render already holds a size in viewport units. */
@Component({
    selector: 'test-splitter-viewport-size',
    imports: [KbqSplitter, KbqSplitterPanel],
    template: `
        <kbq-splitter>
            <kbq-splitter-panel size="25vw">first</kbq-splitter-panel>
            <kbq-splitter-panel>second</kbq-splitter-panel>
        </kbq-splitter>
    `
})
class TestSplitterViewportSize {}

/** Writable, so a test can flip the direction the way `Dir` does at runtime. */
const directionalityStub = (value: Direction) => {
    const valueSignal = signal<Direction>(value);

    return {
        valueSignal,
        provider: { provide: Directionality, useValue: { value, valueSignal, change: EMPTY } } as Provider
    };
};

const createComponent = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component],
        providers: [
            { provide: SharedResizeObserver, useClass: MockResizeObserver },
            MockViewportRuler,
            { provide: ViewportRuler, useExisting: MockViewportRuler },
            windowStub,
            ...providers
        ]
    });

    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

const getSplitter = ({ nativeElement }: ComponentFixture<unknown>): HTMLElement =>
    nativeElement.querySelector('kbq-splitter');

const getPanels = ({ nativeElement }: ComponentFixture<unknown>): HTMLElement[] => [
    ...nativeElement.querySelectorAll('kbq-splitter-panel')
];

const getSeparators = ({ nativeElement }: ComponentFixture<unknown>): HTMLElement[] => [
    ...nativeElement.querySelectorAll('.kbq-splitter-panel__separator')
];

/**
 * Sizes the splitter resolved, in pixels, read back out of the percentage track list it writes: columns resolve
 * against its width, the rows of a vertical splitter against its height.
 */
const getSizes = (fixture: ComponentFixture<unknown>): number[] => {
    const splitter = getSplitter(fixture);
    const [template, total] = splitter.style.gridTemplateRows
        ? [splitter.style.gridTemplateRows, splitter.clientHeight]
        : [splitter.style.gridTemplateColumns, splitter.clientWidth];

    return template.split(' ').map((track) => Math.round((parseFloat(track) / 100) * total));
};

/**
 * Gives the splitter a size to resolve against and lets it measure.
 *
 * jsdom leaves every element at zero, and a splitter with no size deliberately declines to lay anything out.
 */
const measure = (fixture: ComponentFixture<unknown>, width = CONTAINER_SIZE, height = width): void => {
    const splitter = getSplitter(fixture);

    Object.defineProperty(splitter, 'clientWidth', { configurable: true, value: width });
    Object.defineProperty(splitter, 'clientHeight', { configurable: true, value: height });

    (TestBed.inject(SharedResizeObserver) as MockResizeObserver).changes.next([]);
    fixture.detectChanges();
};

const pressKey = (separator: HTMLElement, key: string, shiftKey = false): void => {
    separator.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }));
};

describe('splitter layout', () => {
    describe(resolveSplitterSize.name, () => {
        it.each<{ size: KbqSplitterSize | undefined | null; expected: number | null }>([
            { size: 240, expected: 240 },
            { size: '240', expected: 240 },
            { size: '240px', expected: 240 },
            { size: '30%', expected: 180 },
            { size: ' 30% ', expected: 180 },
            { size: '30vw', expected: 300 },
            { size: '30vh', expected: 150 },
            { size: '12.5VW', expected: 125 },
            { size: undefined, expected: null },
            { size: null, expected: null },
            { size: 'auto', expected: null },
            { size: '12.5PX', expected: 12.5 },
            { size: '10rem', expected: null },
            { size: '2em', expected: null },
            { size: '50dvh', expected: null },
            { size: '10 px', expected: null },
            { size: Number.NaN, expected: null }
        ])('should resolve $size against a 600px splitter as $expected', ({ size, expected }) => {
            expect(resolveSplitterSize(size, 600, () => VIEWPORT)).toBe(expected);
        });
    });

    describe(fitSplitterSizes.name, () => {
        it('should leave sizes that already fit and respect their limits untouched', () => {
            expect(fitSplitterSizes([200, 400], [0, 0], [Infinity, Infinity], 600)).toEqual([200, 400]);
        });

        it('should clamp to the limits and hand the residual to the panels that still have room', () => {
            expect(fitSplitterSizes([500, 100], [0, 0], [300, Infinity], 600)).toEqual([300, 300]);
        });

        it('should stop redistributing once every panel sits at a limit', () => {
            // Both panels are pinned to 100, so 400px of the splitter cannot be spent anywhere.
            expect(fitSplitterSizes([300, 300], [100, 100], [100, 100], 600)).toEqual([100, 100]);
        });

        it('should spread the residual across several passes when a panel fills up mid-way', () => {
            // The first pass offers 100 to each; the second panel can only take 50 and the rest goes to the third.
            expect(fitSplitterSizes([100, 100, 100], [0, 0, 0], [Infinity, 150, Infinity], 600)).toEqual([
                225,
                150,
                225
            ]);
        });
    });

    describe(resizeSplitterSizesAt.name, () => {
        it('should move the boundary between the two panels it sits on', () => {
            expect(resizeSplitterSizesAt([300, 300], 0, 50, [0, 0], [Infinity, Infinity])).toEqual([350, 250]);
        });

        it('should stop the leading panel at its own maximum', () => {
            expect(resizeSplitterSizesAt([300, 300], 0, 200, [0, 0], [400, Infinity])).toEqual([400, 200]);
        });

        it('should stop at what the trailing panel can give up', () => {
            expect(resizeSplitterSizesAt([300, 300], 0, 250, [0, 100], [Infinity, Infinity])).toEqual([500, 100]);
        });

        it('should cascade onto the next panel once the neighbour reaches its minimum', () => {
            // The neighbour can only give up 100 of the 250 asked for; the panel after it gives up the other 150.
            expect(
                resizeSplitterSizesAt([200, 200, 200], 0, 250, [0, 100, 50], [Infinity, Infinity, Infinity])
            ).toEqual([450, 100, 50]);
        });

        it('should stop once every trailing panel sits at its minimum', () => {
            expect(
                resizeSplitterSizesAt([200, 200, 200], 0, 250, [0, 100, 100], [Infinity, Infinity, Infinity])
            ).toEqual([400, 100, 100]);
        });

        it('should hand the delta to the panels further out when the neighbour is at its maximum', () => {
            // The panel beside the boundary is pinned at 200, so the one before it takes the delta instead and
            // the boundary still moves. Without this the drag would do nothing at all.
            expect(resizeSplitterSizesAt([243, 200, 243], 1, 60, [0, 125, 125], [Infinity, 200, Infinity])).toEqual([
                303,
                200,
                183
            ]);
        });

        it('should stop when the far side runs out even though the near side has room', () => {
            expect(resizeSplitterSizesAt([243, 200, 243], 1, 400, [0, 125, 125], [Infinity, 200, Infinity])).toEqual([
                361,
                200,
                125
            ]);
        });

        it('should not move the panels before the boundary while the neighbour still has room', () => {
            expect(resizeSplitterSizesAt([100, 200, 300], 1, 100, [0, 0, 0], [Infinity, Infinity, Infinity])).toEqual([
                100,
                300,
                200
            ]);
        });

        it('should ignore a boundary that has no trailing panel', () => {
            expect(resizeSplitterSizesAt([300, 300], 1, 50, [0, 0], [Infinity, Infinity])).toEqual([300, 300]);
        });
    });

    describe(snapSplitterSize.name, () => {
        /** Snap points all pulling from the same distance, which is the common case. */
        const points = (sizes: number[], tolerance = 32) => sizes.map((size) => ({ size, tolerance }));

        it('should pull the target onto a snap point within its tolerance', () => {
            expect(snapSplitterSize(310, points([300]))).toBe(300);
        });

        it('should leave a target that no snap point is close enough to', () => {
            expect(snapSplitterSize(400, points([300]))).toBe(400);
        });

        it('should choose the nearest of several snap points', () => {
            expect(snapSplitterSize(310, points([300, 318, 500]))).toBe(318);
        });

        it('should ignore snap points that resolve to infinity', () => {
            expect(snapSplitterSize(310, points([Infinity]))).toBe(310);
        });

        it("should honour each snap point's own tolerance", () => {
            // The nearer point pulls from 8px only, so the further one — which reaches 60px — wins.
            expect(
                snapSplitterSize(310, [
                    { size: 290, tolerance: 8 },
                    { size: 360, tolerance: 60 }
                ])
            ).toBe(360);
        });

        it('should settle a tie by declaration order', () => {
            expect(snapSplitterSize(300, points([200, 400], 150))).toBe(200);
            expect(snapSplitterSize(300, points([400, 200], 150))).toBe(400);
        });

        it('should let a wide tolerance reach a snap point the default would not', () => {
            expect(snapSplitterSize(310, points([400]))).toBe(310);
            expect(snapSplitterSize(310, points([400], 120))).toBe(400);
        });
    });
});

describe(KbqSplitter.name, () => {
    it('should give panels an equal share when none declares a size', () => {
        const fixture = createComponent(TestSplitter);

        measure(fixture);

        expect(getSizes(fixture)).toEqual([300, 300]);
    });

    it('should render a separator after every panel but the last', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first' }, { id: 'second' }, { id: 'third' }]);
        measure(fixture);

        expect(getSeparators(fixture)).toHaveLength(2);
        expect(getPanels(fixture).at(-1)!.querySelector('.kbq-splitter-panel__separator')).toBeNull();
    });

    it('should honour declared sizes and let the rest share what is left', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: 200 }, { id: 'second' }, { id: 'third' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([200, 200, 200]);
    });

    it('should resolve a percentage size against the splitter', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: '25%' }, { id: 'second' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([150, 450]);
    });

    it('should resolve a size given as a px string', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: '150px' }, { id: 'second' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([150, 450]);
    });

    it('should resolve a percentage minimum', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: 100, minSize: '50%' }, { id: 'second' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([300, 300]);
    });

    it('should resolve a percentage maximum', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: 500, maxSize: '25%' }, { id: 'second' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([150, 450]);
    });

    it('should resolve a percentage collapsed size', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([
            { id: 'first', size: 200, minSize: 100, collapsible: true, collapsedSize: '10%' },
            { id: 'second' }
        ]);
        measure(fixture);
        pressKey(getSeparators(fixture)[0], 'Enter');
        fixture.detectChanges();

        expect(getSizes(fixture)).toEqual([60, 540]);
    });

    it('should resolve a percentage snap size', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: 190, snapSizes: ['35%'] }, { id: 'second' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([210, 390]);
    });

    it('should warn once in dev mode about a size in a unit it does not support, and ignore that size', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', minSize: '10rem' }, { id: 'second' }]);
        measure(fixture);
        // Another input of the same panel changes, so the check runs again over the value it already reported.
        fixture.componentInstance.panels.set([{ id: 'first', minSize: '10rem', maxSize: 500 }, { id: 'second' }]);
        fixture.detectChanges();

        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('"10rem"'));
        expect(getSizes(fixture)).toEqual([300, 300]);
    });

    it('should mix units across the panels of one splitter', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([
            { id: 'first', size: '25%' },
            { id: 'second', size: '150px' },
            { id: 'third' }
        ]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([150, 150, 300]);
    });

    it('should re-resolve percentages when the splitter is resized', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: '25%', minSize: '20%' }, { id: 'second' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([150, 450]);

        // A percentage is a share of the splitter as it is now, not a pixel count frozen at the first measurement.
        measure(fixture, 800);

        expect(getSizes(fixture)).toEqual([200, 600]);
    });

    it('should keep the proportions of a resized layout when the splitter is resized', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([
            { id: 'first', size: '40%' },
            { id: 'second', size: '60%' }
        ]);
        measure(fixture);
        pressKey(getSeparators(fixture)[0], 'ArrowRight');
        fixture.detectChanges();

        expect(getSizes(fixture)).toEqual([248, 352]);

        measure(fixture, 1200);

        expect(getSizes(fixture)).toEqual([496, 704]);
    });

    it('should resolve a size in viewport units', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([
            { id: 'first', size: '20vw' },
            { id: 'second', size: '20vh' },
            { id: 'third' }
        ]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([200, 100, 300]);
    });

    it('should read `vw` as the viewport width in a vertical splitter too', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.orientation.set('vertical');
        fixture.componentInstance.panels.set([{ id: 'first', size: '20vw' }, { id: 'second' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([200, 400]);
    });

    it.each<{ name: string; panel: TestPanel; expected: number[] }>([
        { name: 'minimum', panel: { id: 'first', size: 100, minSize: '30vw' }, expected: [300, 300] },
        { name: 'maximum', panel: { id: 'first', size: 500, maxSize: '30vh' }, expected: [150, 450] },
        { name: 'snap size', panel: { id: 'first', size: 190, snapSizes: ['20vw'] }, expected: [200, 400] }
    ])('should resolve a $name in viewport units', ({ panel, expected }) => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([panel, { id: 'second' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual(expected);
    });

    it('should resolve a collapsed size in viewport units', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([
            { id: 'first', size: 200, minSize: 100, collapsible: true, collapsedSize: '10vw' },
            { id: 'second' }
        ]);
        measure(fixture);
        pressKey(getSeparators(fixture)[0], 'Enter');
        fixture.detectChanges();

        expect(getSizes(fixture)).toEqual([100, 500]);
    });

    it('should leave a sized neighbour alone beside a panel collapsed to a strip in viewport units', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([
            { id: 'first', size: 200, minSize: 100, collapsible: true, collapsedSize: '10vw' },
            { id: 'second', size: 200 },
            { id: 'third' }
        ]);
        measure(fixture);
        pressKey(getSeparators(fixture)[0], 'Enter');
        fixture.detectChanges();

        expect(getSizes(fixture)).toEqual([100, 200, 300]);
    });

    it('should re-resolve viewport units when only the viewport changes', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: '20vw' }, { id: 'second' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([200, 400]);

        TestBed.inject(MockViewportRuler).resize(500, 500);
        fixture.detectChanges();

        expect(getSizes(fixture)).toEqual([100, 500]);
    });

    it('should schedule no render on a viewport change when no panel uses viewport units', async () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: '40%', minSize: 100 }, { id: 'second' }]);
        measure(fixture);
        await fixture.whenStable();

        TestBed.inject(MockViewportRuler).resize(500, 500);

        expect(fixture.isStable()).toBe(true);
    });

    it('should schedule a render on a viewport change when a panel uses viewport units', async () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: '20vw' }, { id: 'second' }]);
        measure(fixture);
        await fixture.whenStable();

        TestBed.inject(MockViewportRuler).resize(500, 500);

        expect(fixture.isStable()).toBe(false);
    });

    it('should never measure itself over tracks resolved against an unread viewport', () => {
        const tracks: string[] = [];
        const clientWidth = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (
            this: HTMLElement
        ) {
            if (this.tagName === 'KBQ-SPLITTER') tracks.push(this.style.gridTemplateColumns);

            return CONTAINER_SIZE;
        });

        try {
            createComponent(TestSplitterViewportSize);

            expect(tracks).toContain('41.6667% 58.3333%');
            expect(tracks).not.toContain('0.0000% 100.0000%');
        } finally {
            clientWidth.mockRestore();
        }
    });

    it('should mix a minimum in pixels, a size in percent and a maximum in viewport units on one panel', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([
            { id: 'first', size: '40%', minSize: 100, maxSize: '30vw' },
            { id: 'second' }
        ]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([240, 360]);

        measure(fixture, 1000);

        expect(getSizes(fixture)).toEqual([300, 700]);

        measure(fixture, 200);

        expect(getSizes(fixture)).toEqual([100, 100]);
    });

    it('should clamp a declared size to the panel constraints', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: 500, maxSize: 200 }, { id: 'second' }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([200, 400]);
    });

    it('should settle the seeded layout onto a snap size', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([
            { id: 'first' },
            { id: 'second', minSize: 100, maxSize: 500, snapSizes: [200, 350], snapTolerance: 100 }
        ]);
        measure(fixture);

        // An equal share would put the second panel at 300, which is no size it declared.
        expect(getSizes(fixture)).toEqual([250, 350]);
    });

    it('should leave the seeded layout where no snap size is close enough', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first' }, { id: 'second', snapSizes: [200] }]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([300, 300]);
    });

    it('should leave a layout it was handed unsnapped', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first' }, { id: 'second', snapSizes: [350] }]);
        fixture.componentInstance.layout.set([45, 55]);
        measure(fixture);

        // 330 is within the default tolerance of the declared 350, and stays put all the same: settling a
        // layout the host owns would overwrite a restored one and pull the boundary onto snap points mid-drag.
        expect(getSizes(fixture)).toEqual([270, 330]);
    });

    it('should keep a track below the container when the minimums cannot fit', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([
            { id: 'first', minSize: 250 },
            { id: 'second', minSize: 250 },
            { id: 'third', minSize: 250 }
        ]);
        measure(fixture);

        // 750px of minimums in a 600px splitter cannot be satisfied. The tracks must still say 250 each and
        // overflow: rendered as ratios they would be rescaled to 200 apiece, silently breaking every minimum
        // while the layout, the drag arithmetic and `aria-valuenow` all went on believing 250.
        expect(getSizes(fixture)).toEqual([250, 250, 250]);
    });

    it('should leave the container unfilled when every panel is capped below it', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([
            { id: 'first', maxSize: 100 },
            { id: 'second', maxSize: 100 }
        ]);
        measure(fixture);

        expect(getSizes(fixture)).toEqual([100, 100]);
    });

    it('should lay panels out along the block axis, against the height, when vertical', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.orientation.set('vertical');
        // Equal panels come out as halves whichever side they are resolved against; a size in pixels does not.
        fixture.componentInstance.panels.set([{ id: 'first', size: 200 }, { id: 'second' }]);
        measure(fixture, 800, 600);

        expect(getSplitter(fixture).style.gridTemplateColumns).toBe('');
        expect(getSplitter(fixture).style.gridTemplateRows).not.toBe('');
        expect(getSizes(fixture)).toEqual([200, 400]);
    });

    it('should fall back to equal tracks until it has been measured', () => {
        const fixture = createComponent(TestSplitter);

        expect(getSplitter(fixture).style.gridTemplateColumns).toBe('repeat(2, minmax(0, 1fr))');
    });

    describe('layout', () => {
        it('should lay panels out from a layout supplied by the host', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.layout.set([25, 75]);
            measure(fixture);

            expect(getSizes(fixture)).toEqual([150, 450]);
        });

        it('should refit a supplied layout to the panel constraints', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([{ id: 'first', minSize: 250 }, { id: 'second' }]);
            fixture.componentInstance.layout.set([10, 90]);
            measure(fixture);

            expect(getSizes(fixture)).toEqual([250, 350]);
        });

        it('should return to the declared sizes when the layout is cleared', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([{ id: 'first', size: 200 }, { id: 'second' }]);
            fixture.componentInstance.layout.set([50, 50]);
            measure(fixture);

            expect(getSizes(fixture)).toEqual([300, 300]);

            fixture.componentInstance.layout.set(null);
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([200, 400]);
        });

        it('should ignore a layout whose length does not match the panels', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.layout.set([20, 30, 50]);
            measure(fixture);

            expect(getSizes(fixture)).toEqual([300, 300]);
        });
    });

    describe('accessibility', () => {
        it('should mark the separator up as a window splitter', () => {
            const fixture = createComponent(TestSplitter);

            measure(fixture);

            const [separator] = getSeparators(fixture);

            expect(separator.getAttribute('role')).toBe('separator');
            expect(separator.getAttribute('tabindex')).toBe('0');
            expect(separator.getAttribute('aria-controls')).toBe(getPanels(fixture)[0].id);
            expect(separator.getAttribute('aria-valuenow')).toBe('50');
        });

        it('should orient the separator across the axis the panels are laid out along', () => {
            const fixture = createComponent(TestSplitter);

            measure(fixture);

            expect(getSeparators(fixture)[0].getAttribute('aria-orientation')).toBe('vertical');

            fixture.componentInstance.orientation.set('vertical');
            fixture.detectChanges();

            expect(getSeparators(fixture)[0].getAttribute('aria-orientation')).toBe('horizontal');
        });

        it('should report the room the boundary still has as the separator value range', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([
                { id: 'first', minSize: 100, maxSize: 400 },
                { id: 'second', minSize: 200 }
            ]);
            measure(fixture);

            const [separator] = getSeparators(fixture);

            expect(separator.getAttribute('aria-valuenow')).toBe('50');
            expect(separator.getAttribute('aria-valuemin')).toBe('17');
            expect(separator.getAttribute('aria-valuemax')).toBe('67');
        });

        it('should report the pane it controls, not the boundary, when the delta walks past that pane', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([
                { id: 'first' },
                { id: 'second', minSize: 125, maxSize: 200 },
                { id: 'third', minSize: 125 }
            ]);
            measure(fixture);

            const separator = getSeparators(fixture)[1];

            // The boundary can still travel, but the pane this separator controls is pinned at its maximum.
            expect(separator.getAttribute('aria-valuenow')).toBe('33');
            expect(separator.getAttribute('aria-valuemax')).toBe('33');
            expect(separator.getAttribute('aria-valuemin')).toBe('21');
        });

        it('should name the separator from the locale', () => {
            const fixture = createComponent(TestSplitter);

            measure(fixture);

            expect(getSeparators(fixture)[0].getAttribute('aria-label')).toBe('Изменить размер панелей');
        });

        it('should take the separator out of the tab order and mark it disabled when the splitter is', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.disabled.set(true);
            measure(fixture);

            const [separator] = getSeparators(fixture);

            expect(separator.getAttribute('tabindex')).toBe('-1');
            expect(separator.getAttribute('aria-disabled')).toBe('true');
        });
    });

    describe('cursor', () => {
        it('should advertise the axis the boundary moves along', () => {
            const fixture = createComponent(TestSplitter);

            measure(fixture);

            expect(getSeparators(fixture)[0].style.cursor).toBe('col-resize');

            fixture.componentInstance.orientation.set('vertical');
            fixture.detectChanges();

            expect(getSeparators(fixture)[0].style.cursor).toBe('row-resize');
        });

        it('should point at the only direction left once a panel sits at a limit', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([{ id: 'first', size: 200, maxSize: 200 }, { id: 'second' }]);
            measure(fixture);

            expect(getSeparators(fixture)[0].style.cursor).toBe('w-resize');
        });

        it('should still offer both directions when the neighbour is pinned but the boundary can move', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([
                { id: 'first' },
                { id: 'second', minSize: 125, maxSize: 200 },
                { id: 'third', minSize: 125 }
            ]);
            measure(fixture);

            // The second panel sits at its maximum, so only the outward walk keeps this boundary movable.
            expect(getSizes(fixture)).toEqual([200, 200, 200]);
            expect(getSeparators(fixture)[1].style.cursor).toBe('col-resize');
        });

        it('should fall back to the default cursor when the splitter is disabled', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.disabled.set(true);
            measure(fixture);

            expect(getSeparators(fixture)[0].style.cursor).toBe('default');
        });
    });

    describe('collapsing by drag', () => {
        /** 600px splitter, first panel collapsible to a 40px strip below its 200px minimum - the midpoint is 100px. */
        const setUp = (collapsible = true) => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([
                { id: 'first', minSize: 200, collapsible, collapsedSize: 40 },
                { id: 'second' }
            ]);
            measure(fixture);

            const splitter = fixture.debugElement.query(By.directive(KbqSplitter)).componentInstance as KbqSplitter;
            const [first] = fixture.debugElement
                .queryAll(By.directive(KbqSplitterPanel))
                .map((panel) => panel.componentInstance as KbqSplitterPanel);

            return { fixture, splitter, first };
        };

        it('should collapse the panel while the drag is still in progress', () => {
            const { fixture, splitter, first } = setUp();

            splitter.handleResizeStart(0);
            // The pointer asks for 90px - past the 100px midpoint - and the drag has not been released.
            splitter.handleResizeTo(0, 90);
            fixture.detectChanges();

            expect(first.collapsed()).toBe(true);
            expect(getSizes(fixture)).toEqual([40, 560]);

            splitter.handleResizeEnd();
        });

        it('should reopen the panel when the pointer comes back across the midpoint in the same drag', () => {
            const { fixture, splitter, first } = setUp();

            splitter.handleResizeStart(0);
            splitter.handleResizeTo(0, 90);

            // Collapsed first, so that reopening below is a reversal and not a panel that never closed.
            expect(first.collapsed()).toBe(true);

            splitter.handleResizeTo(0, 110);
            fixture.detectChanges();

            expect(first.collapsed()).toBe(false);
            expect(getSizes(fixture)).toEqual([200, 400]);

            splitter.handleResizeEnd();
        });

        it('should report collapsedChange once per crossing rather than on every move', () => {
            const { splitter, first } = setUp();
            const changes: boolean[] = [];

            first.collapsed.subscribe((collapsed) => changes.push(collapsed));

            splitter.handleResizeStart(0);
            [90, 80, 70, 110, 120].forEach((size) => splitter.handleResizeTo(0, size));
            splitter.handleResizeEnd();

            expect(changes).toEqual([true, false]);
        });

        it('should keep the state the drag ended on once it is released', () => {
            const { fixture, splitter, first } = setUp();

            splitter.handleResizeStart(0);
            splitter.handleResizeTo(0, 90);
            splitter.handleResizeEnd();
            fixture.detectChanges();

            expect(first.collapsed()).toBe(true);
            expect(getSizes(fixture)).toEqual([40, 560]);
        });

        it('should never collapse a panel that is not collapsible', () => {
            const { fixture, splitter, first } = setUp(false);

            splitter.handleResizeStart(0);
            splitter.handleResizeTo(0, 90);
            fixture.detectChanges();

            expect(first.collapsed()).toBe(false);
            expect(getSizes(fixture)).toEqual([200, 400]);

            splitter.handleResizeEnd();
        });

        it('should give a drag-collapsed panel its size back when the host expands it', () => {
            const { fixture, splitter, first } = setUp();

            splitter.handleResizeStart(0);
            splitter.handleResizeTo(0, 90);
            splitter.handleResizeEnd();
            first.collapsed.set(false);
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([300, 300]);
        });

        it('should give a drag-collapsed panel its size back when Enter expands it', () => {
            const { fixture, splitter } = setUp();

            splitter.handleResizeStart(0);
            splitter.handleResizeTo(0, 90);
            splitter.handleResizeEnd();
            pressKey(getSeparators(fixture)[0], 'Enter');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([300, 300]);
        });

        it('should leave more than two panels where the drag put them and still give the collapsed one its size back', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([
                { id: 'first', size: 300, minSize: 200, collapsible: true, collapsedSize: 40 },
                { id: 'second' },
                { id: 'third' }
            ]);
            measure(fixture, 900);

            const splitter = fixture.debugElement.query(By.directive(KbqSplitter)).componentInstance as KbqSplitter;
            const first = fixture.debugElement.query(By.directive(KbqSplitterPanel))
                .componentInstance as KbqSplitterPanel;

            splitter.handleResizeStart(0);
            splitter.handleResizeTo(0, 90);
            fixture.detectChanges();

            const held = getSizes(fixture);

            splitter.handleResizeEnd();
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual(held);

            first.collapsed.set(false);
            fixture.detectChanges();

            const [restored, ...others] = getSizes(fixture);

            expect(restored).toBe(300);
            expect(others.reduce((sum, size) => sum + size, restored)).toBe(900);
        });
    });

    describe('keyboard', () => {
        it('should move the boundary by one step per arrow press', () => {
            const fixture = createComponent(TestSplitter);

            measure(fixture);
            pressKey(getSeparators(fixture)[0], 'ArrowRight');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([308, 292]);

            pressKey(getSeparators(fixture)[0], 'ArrowLeft');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([300, 300]);
        });

        it('should ignore the arrows of the other axis', () => {
            const fixture = createComponent(TestSplitter);

            measure(fixture);
            pressKey(getSeparators(fixture)[0], 'ArrowDown');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([300, 300]);
        });

        it('should keep the size a collapsed panel returns to while another boundary moves', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([
                { id: 'first', minSize: 200, collapsible: true, collapsedSize: 40 },
                { id: 'second' },
                { id: 'third' }
            ]);
            fixture.componentInstance.layout.set([40, 30, 30]);
            measure(fixture, 900);

            pressKey(getSeparators(fixture)[0], 'Enter');
            pressKey(getSeparators(fixture)[1], 'ArrowRight');
            pressKey(getSeparators(fixture)[0], 'Enter');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([360, 278, 262]);
        });

        it('should take the panel to its minimum on Home and to its maximum on End', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([
                { id: 'first', minSize: 100, maxSize: 400 },
                { id: 'second', minSize: 150 }
            ]);
            measure(fixture);

            pressKey(getSeparators(fixture)[0], 'Home');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([100, 500]);

            pressKey(getSeparators(fixture)[0], 'End');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([400, 200]);
        });

        it('should collapse a collapsible panel that Home finds already at its minimum', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([
                { id: 'first', minSize: 100, collapsible: true, collapsedSize: 40 },
                { id: 'second' }
            ]);
            measure(fixture);

            pressKey(getSeparators(fixture)[0], 'Home');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([100, 500]);

            pressKey(getSeparators(fixture)[0], 'Home');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([40, 560]);
        });

        it('should toggle a collapsible panel on Enter and restore the size it had', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([
                { id: 'first', size: 200, minSize: 100, collapsible: true, collapsedSize: 40 },
                { id: 'second' }
            ]);
            measure(fixture);

            pressKey(getSeparators(fixture)[0], 'Enter');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([40, 560]);

            pressKey(getSeparators(fixture)[0], 'Enter');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([200, 400]);
        });

        it('should leave a panel that cannot collapse alone on End', () => {
            const fixture = createComponent(TestSplitter);

            // `collapsed` without `collapsible` is the host-driven pattern: only the host may collapse it.
            fixture.componentInstance.panels.set([
                { id: 'first', minSize: 100, collapsedSize: 40 },
                { id: 'second' }
            ]);
            measure(fixture);

            const panel = fixture.debugElement.queryAll(By.directive(KbqSplitterPanel))[0]
                .componentInstance as KbqSplitterPanel;

            panel.collapsed.set(true);
            fixture.detectChanges();
            pressKey(getSeparators(fixture)[0], 'End');

            expect(panel.collapsed()).toBe(true);
        });

        it('should leave a panel that cannot collapse alone on Enter', () => {
            const fixture = createComponent(TestSplitter);

            measure(fixture);
            pressKey(getSeparators(fixture)[0], 'Enter');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([300, 300]);
        });

        it('should move focus between panels on F6', () => {
            const fixture = createComponent(TestSplitter);

            measure(fixture);
            pressKey(getSeparators(fixture)[0], 'F6');

            expect(document.activeElement).toBe(getPanels(fixture)[1]);

            pressKey(getSeparators(fixture)[0], 'F6', true);

            expect(document.activeElement).toBe(getPanels(fixture)[0]);
        });

        it('should mirror the arrows in RTL, where the leading panel grows towards the west', () => {
            const fixture = createComponent(TestSplitter, [directionalityStub('rtl').provider]);

            measure(fixture);
            pressKey(getSeparators(fixture)[0], 'ArrowRight');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([292, 308]);
        });

        it('should follow a direction that flips after the first render', () => {
            const { valueSignal, provider } = directionalityStub('ltr');
            const fixture = createComponent(TestSplitter, [provider]);

            measure(fixture);
            pressKey(getSeparators(fixture)[0], 'ArrowRight');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([308, 292]);

            // What a locale switcher does: `Dir` writes the new direction into the signal, and every computed
            // that reads it has to follow.
            valueSignal.set('rtl');
            fixture.detectChanges();
            pressKey(getSeparators(fixture)[0], 'ArrowRight');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([300, 300]);
        });

        it('should not resize while the splitter is disabled', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.disabled.set(true);
            measure(fixture);
            pressKey(getSeparators(fixture)[0], 'ArrowRight');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([300, 300]);
        });
    });

    describe('double click', () => {
        it('should reset to the declared sizes and then take the panel to its minimum', () => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([{ id: 'first', size: 200, minSize: 100 }, { id: 'second' }]);
            measure(fixture);

            pressKey(getSeparators(fixture)[0], 'ArrowRight');
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([208, 392]);

            getSeparators(fixture)[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([200, 400]);

            getSeparators(fixture)[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
            fixture.detectChanges();

            expect(getSizes(fixture)).toEqual([100, 500]);
        });
    });

    describe('appearance', () => {
        it.each<{ appearance: KbqSplitterAppearance; className: string }>([
            { appearance: 'transparent', className: 'kbq-splitter_transparent' },
            { appearance: 'handle', className: 'kbq-splitter_handle' }
        ])('should mark the $appearance appearance on the host', ({ appearance, className }) => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.appearance.set(appearance);
            measure(fixture);

            expect(getSplitter(fixture).classList).toContain(className);
        });

        it('should leave the default appearance unmarked', () => {
            const fixture = createComponent(TestSplitter);

            measure(fixture);

            expect(getSplitter(fixture).className).toBe('kbq-splitter');
        });
    });

    it('should keep following its declared sizes after a press that moved nothing', () => {
        const fixture = createComponent(TestSplitter);

        fixture.componentInstance.panels.set([{ id: 'first', size: 200 }, { id: 'second' }]);
        measure(fixture);
        // A press with no travel: `handleResizeStart` must not turn the derived layout into an owned one.
        getSeparators(fixture)[0].dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
        fixture.detectChanges();

        expect(fixture.componentInstance.layout()).toBeNull();

        fixture.componentInstance.panels.set([{ id: 'first', size: 400 }, { id: 'second' }]);
        fixture.detectChanges();

        expect(getSizes(fixture)).toEqual([400, 200]);
    });

    it('should measure a drag from the size the resizer started at rather than from the panel track', () => {
        const fixture = createComponent(TestSplitter);
        const splitter = fixture.debugElement.query(By.directive(KbqSplitter)).componentInstance as KbqSplitter;

        fixture.componentInstance.panels.set([{ id: 'first', size: 200 }, { id: 'second' }]);
        measure(fixture);

        // A panel with 8px of padding on either side reports a 184px content box for its 200px track.
        splitter.handleResizeStart(0, 184);
        splitter.handleResizeTo(0, 184);
        fixture.detectChanges();

        expect(getSizes(fixture)).toEqual([200, 400]);

        splitter.handleResizeTo(0, 154);
        fixture.detectChanges();

        expect(getSizes(fixture)).toEqual([170, 430]);

        splitter.handleResizeEnd();
    });

    describe('a press on the separator that never moves', () => {
        /** What a click sends when the pointer does not travel: the press, the release and the lost capture. */
        const click = (separator: HTMLElement): void => {
            separator.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
            document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }));
            separator.dispatchEvent(new MouseEvent('lostpointercapture'));
        };

        /** 600px splitter whose middle panel starts collapsed to a 40px strip right after the first separator. */
        const setUp = (layout: number[] | null = null) => {
            const fixture = createComponent(TestSplitter);

            fixture.componentInstance.panels.set([
                { id: 'first', minSize: 100 },
                { id: 'second', minSize: 150, collapsible: true, collapsedSize: 40 },
                { id: 'third' }
            ]);
            fixture.componentInstance.layout.set(layout);
            fixture.detectChanges();
            (
                fixture.debugElement.queryAll(By.directive(KbqSplitterPanel))[1].componentInstance as KbqSplitterPanel
            ).collapsed.set(true);
            measure(fixture);

            return fixture;
        };

        it('should leave a derived layout derived beside a collapsed panel', () => {
            const fixture = setUp();

            click(getSeparators(fixture)[0]);
            fixture.detectChanges();

            expect(fixture.componentInstance.layout()).toBeNull();
            expect(getSizes(fixture)).toEqual([280, 40, 280]);
        });

        it('should leave an owned layout as it was without reporting a change', () => {
            const fixture = setUp([30, 40, 30]);
            const splitter = fixture.debugElement.query(By.directive(KbqSplitter)).componentInstance as KbqSplitter;
            const changes: (number[] | null)[] = [];

            splitter.layout.subscribe((layout) => changes.push(layout));
            click(getSeparators(fixture)[0]);
            fixture.detectChanges();

            expect(changes).toEqual([]);
            expect(fixture.componentInstance.layout()).toEqual([30, 40, 30]);
        });

        it('should keep the double-click the presses belong to', () => {
            const fixture = setUp();

            click(getSeparators(fixture)[0]);
            click(getSeparators(fixture)[0]);
            getSeparators(fixture)[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
            fixture.detectChanges();

            // Nothing had taken the layout over, so the double-click goes straight to its second step.
            expect(getSizes(fixture)).toEqual([100, 40, 460]);
        });
    });

    describe(kbqSplitterOptionsProvider.name, () => {
        it('should fall back to the built-in defaults with no provider', () => {
            const fixture = createComponent(TestSplitterOptions);

            measure(fixture);

            expect(getSplitter(fixture).className).toBe('kbq-splitter');
            // An equal share leaves the second panel 100px from its only snap size, out of reach of the 32px
            // tolerance the defaults carry.
            expect(getSizes(fixture)).toEqual([300, 300]);
        });

        it('should take the appearance from the provider', () => {
            const fixture = createComponent(TestSplitterOptions, [
                kbqSplitterOptionsProvider({ appearance: 'handle' })
            ]);

            measure(fixture);

            expect(getSplitter(fixture).classList).toContain('kbq-splitter_handle');
        });

        it('should take the snap tolerance from the provider', () => {
            const fixture = createComponent(TestSplitterOptions, [
                kbqSplitterOptionsProvider({ snapTolerance: 120 })
            ]);

            measure(fixture);

            // Now the 100px reach to the snap size is within the tolerance, so the seeded layout settles on it.
            expect(getSizes(fixture)).toEqual([400, 200]);
        });

        it('should leave the options it was not given at their defaults', () => {
            const fixture = createComponent(TestSplitterOptions, [
                kbqSplitterOptionsProvider({ snapTolerance: 120 })
            ]);

            measure(fixture);

            expect(getSplitter(fixture).className).toBe('kbq-splitter');
        });

        it('should let an explicit binding win over the provider', () => {
            // `TestSplitter` binds both inputs, so it stands for a host that has made up its own mind.
            const fixture = createComponent(TestSplitter, [
                kbqSplitterOptionsProvider({ appearance: 'handle', snapTolerance: 120 })
            ]);

            fixture.componentInstance.panels.set([{ id: 'first' }, { id: 'second', snapSizes: [200] }]);
            measure(fixture);

            expect(getSplitter(fixture).className).toBe('kbq-splitter');
            expect(getSizes(fixture)).toEqual([300, 300]);
        });
    });
});
