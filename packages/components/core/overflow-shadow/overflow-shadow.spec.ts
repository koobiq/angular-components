import { MutationObserverFactory } from '@angular/cdk/observers';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import { ChangeDetectionStrategy, Component, Directive, type Provider, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type Observable, Subject } from 'rxjs';
import { KBQ_WINDOW } from '../tokens/window';
import {
    KBQ_OVERFLOW_SHADOW_SOURCE,
    KbqOverflowShadowBottom,
    KbqOverflowShadowContainer,
    type KbqOverflowShadowSource,
    KbqOverflowShadowTop
} from './overflow-shadow';

const createComponent = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component],
        providers
    });
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

const setScrollMetrics = (
    el: HTMLElement,
    metrics: { scrollTop?: number; clientHeight?: number; scrollHeight?: number }
): void => {
    if (metrics.scrollTop !== undefined) {
        Object.defineProperty(el, 'scrollTop', { configurable: true, value: metrics.scrollTop });
    }

    if (metrics.clientHeight !== undefined) {
        Object.defineProperty(el, 'clientHeight', { configurable: true, value: metrics.clientHeight });
    }

    if (metrics.scrollHeight !== undefined) {
        Object.defineProperty(el, 'scrollHeight', { configurable: true, value: metrics.scrollHeight });
    }
};

const defineMetrics = (el: HTMLElement, getScrollHeight: () => number): void => {
    Object.defineProperty(el, 'scrollTop', { configurable: true, value: 0 });
    Object.defineProperty(el, 'clientHeight', { configurable: true, value: 100 });
    Object.defineProperty(el, 'scrollHeight', { configurable: true, get: getScrollHeight });
};

/**
 * Minimal `SharedResizeObserver` stand-in: records observed elements and lets a test emit a
 * resize for a specific element to trigger the directive's `checkOverflow()`.
 */
class MockSharedResizeObserver {
    private readonly subjects = new Map<Element, Subject<ResizeObserverEntry[]>>();

    readonly observed: Element[] = [];

    observe(target: Element): Observable<ResizeObserverEntry[]> {
        this.observed.push(target);

        let subject = this.subjects.get(target);

        if (!subject) {
            subject = new Subject<ResizeObserverEntry[]>();
            this.subjects.set(target, subject);
        }

        return subject.asObservable();
    }

    emit(target: Element): void {
        this.subjects.get(target)?.next([]);
    }
}

@Component({
    selector: 'test-overflow-shadow-host',
    imports: [KbqOverflowShadowContainer, KbqOverflowShadowTop, KbqOverflowShadowBottom],
    template: `
        <header data-testid="header" [kbqOverflowShadowTop]="container">header</header>
        <div #container="kbqOverflowShadowContainer" data-testid="body" kbqOverflowShadowContainer>body</div>
        <footer data-testid="footer" [kbqOverflowShadowBottom]="container">footer</footer>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestHostComponent {
    readonly container = viewChild.required(KbqOverflowShadowContainer);
}

@Component({
    selector: 'test-overflow-shadow-custom-shadow-host',
    imports: [KbqOverflowShadowContainer, KbqOverflowShadowTop, KbqOverflowShadowBottom],
    template: `
        <header data-testid="header" shadow="10px 10px red" [kbqOverflowShadowTop]="container">header</header>
        <div #container="kbqOverflowShadowContainer" data-testid="body" kbqOverflowShadowContainer>body</div>
        <footer data-testid="footer" shadow="20px 20px blue" [kbqOverflowShadowBottom]="container">footer</footer>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestHostCustomShadowComponent {
    readonly container = viewChild.required(KbqOverflowShadowContainer);
}

@Component({
    selector: 'test-overflow-shadow-shrink-host',
    imports: [KbqOverflowShadowContainer],
    template: `
        <div #container="kbqOverflowShadowContainer" data-testid="body" kbqOverflowShadowContainer>
            <div data-testid="extra">extra</div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestHostShrinkComponent {
    readonly container = viewChild.required(KbqOverflowShadowContainer);
}

@Component({
    selector: 'test-overflow-shadow-debounce-host',
    imports: [KbqOverflowShadowContainer],
    template: `
        <div #container="kbqOverflowShadowContainer" data-testid="body" kbqOverflowShadowContainer [debounce]="50">
            body
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestHostDebounceComponent {
    readonly container = viewChild.required(KbqOverflowShadowContainer);
}

@Component({
    selector: 'test-overflow-shadow-undefined-ref-host',
    imports: [KbqOverflowShadowContainer, KbqOverflowShadowTop],
    template: `
        <header data-testid="bound" [kbqOverflowShadowTop]="container">bound</header>
        <header data-testid="unbound" [kbqOverflowShadowTop]="undefined">unbound</header>
        <div #container="kbqOverflowShadowContainer" data-testid="body" kbqOverflowShadowContainer>body</div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestHostUndefinedRefComponent {
    readonly container = viewChild.required(KbqOverflowShadowContainer);
}

class MockOverflowShadowSource implements KbqOverflowShadowSource {
    readonly onScroll = new Subject<unknown>();
    readonly element: HTMLDivElement = document.createElement('div');

    getScrollElement(): HTMLElement {
        return this.element;
    }
}

const externalSource = new MockOverflowShadowSource();

@Directive({
    selector: '[testProvideExternalSource]',
    providers: [{ provide: KBQ_OVERFLOW_SHADOW_SOURCE, useFactory: () => externalSource }]
})
class TestProvideExternalSourceDirective {}

@Component({
    selector: 'test-overflow-shadow-external-source-host',
    imports: [KbqOverflowShadowContainer, TestProvideExternalSourceDirective],
    template: `
        <div testProvideExternalSource kbqOverflowShadowContainer>body</div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestHostExternalSourceComponent {
    readonly container = viewChild.required(KbqOverflowShadowContainer);
}

class MockNullSource implements KbqOverflowShadowSource {
    readonly onScroll = new Subject<unknown>();
    element: HTMLElement | null = null;

    getScrollElement(): HTMLElement | null {
        return this.element;
    }
}

const nullSource = new MockNullSource();

@Directive({
    selector: '[testProvideNullSource]',
    providers: [{ provide: KBQ_OVERFLOW_SHADOW_SOURCE, useFactory: () => nullSource }]
})
class TestProvideNullSourceDirective {}

@Component({
    selector: 'test-overflow-shadow-null-source-host',
    imports: [KbqOverflowShadowContainer, TestProvideNullSourceDirective],
    template: `
        <div testProvideNullSource kbqOverflowShadowContainer>body</div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestHostNullSourceComponent {
    readonly container = viewChild.required(KbqOverflowShadowContainer);
}

describe(KbqOverflowShadowContainer.name, () => {
    describe('native scroll source', () => {
        it('should set top=true when scrollTop > 0', () => {
            const fixture = createComponent(TestHostComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;

            setScrollMetrics(body, { scrollTop: 10, clientHeight: 100, scrollHeight: 500 });
            body.dispatchEvent(new Event('scroll'));
            fixture.detectChanges();

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: true, bottom: true });
        });

        it('should set bottom=false when scrolled to the very bottom', () => {
            const fixture = createComponent(TestHostComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;

            setScrollMetrics(body, { scrollTop: 400, clientHeight: 100, scrollHeight: 500 });
            body.dispatchEvent(new Event('scroll'));
            fixture.detectChanges();

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: true, bottom: false });
        });

        it('should set both false when content fits without overflow', () => {
            const fixture = createComponent(TestHostComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;

            setScrollMetrics(body, { scrollTop: 0, clientHeight: 500, scrollHeight: 500 });
            body.dispatchEvent(new Event('scroll'));
            fixture.detectChanges();

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: false });
        });

        it('should not set bottom=true for a sub-pixel gap at the very bottom (rounded)', () => {
            const fixture = createComponent(TestHostComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;

            // Fractional scroll metrics (HiDPI / browser zoom) at the very bottom: scrollTop + clientHeight
            // is a hair below scrollHeight. Without rounding the bottom shadow would stay stuck on.
            setScrollMetrics(body, { scrollTop: 399.6, clientHeight: 100, scrollHeight: 500 });
            body.dispatchEvent(new Event('scroll'));
            fixture.detectChanges();

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: true, bottom: false });
        });
    });

    describe('debounce', () => {
        beforeEach(() => vi.useFakeTimers());

        afterEach(() => vi.useRealTimers());

        it('should delay overflow updates by the [debounce] window', async () => {
            TestBed.configureTestingModule({ imports: [TestHostDebounceComponent] });
            const fixture = TestBed.createComponent(TestHostDebounceComponent);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const container = fixture.componentInstance.container();
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;

            // Settle a known baseline (content overflows below, not scrolled yet).
            setScrollMetrics(body, { scrollTop: 0, clientHeight: 100, scrollHeight: 500 });
            body.dispatchEvent(new Event('scroll'));
            await vi.advanceTimersByTimeAsync(50);
            expect(container.overflow()).toEqual({ top: false, bottom: true });

            // Scroll down: the change must not be visible before the debounce window elapses.
            setScrollMetrics(body, { scrollTop: 10, clientHeight: 100, scrollHeight: 500 });
            body.dispatchEvent(new Event('scroll'));
            await vi.advanceTimersByTimeAsync(20);
            expect(container.overflow()).toEqual({ top: false, bottom: true });

            await vi.advanceTimersByTimeAsync(40);
            expect(container.overflow()).toEqual({ top: true, bottom: true });
        });
    });

    describe('checkOverflow()', () => {
        it('should be callable without a scroll event', () => {
            const fixture = createComponent(TestHostComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;

            setScrollMetrics(body, { scrollTop: 50, clientHeight: 100, scrollHeight: 500 });
            fixture.componentInstance.container().checkOverflow();
            fixture.detectChanges();

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: true, bottom: true });
        });

        // A state that only looks new would re-render the shadows and run another round of change detection.
        it('should keep the state when a check finds the same edges', () => {
            const fixture = createComponent(TestHostComponent);
            const { container } = fixture.componentInstance;
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;

            setScrollMetrics(body, { scrollTop: 50, clientHeight: 100, scrollHeight: 500 });
            container().checkOverflow();

            const state = container().overflow();

            container().checkOverflow();

            expect(container().overflow()).toBe(state);
        });
    });

    describe('SharedResizeObserver', () => {
        it('should re-check overflow when the scroll source is resized', () => {
            const resizeObserver = new MockSharedResizeObserver();
            const fixture = createComponent(TestHostComponent, [
                { provide: SharedResizeObserver, useValue: resizeObserver }
            ]);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;

            expect(resizeObserver.observed).toContain(body);

            setScrollMetrics(body, { scrollTop: 0, clientHeight: 100, scrollHeight: 500 });
            resizeObserver.emit(body);
            fixture.detectChanges();

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });
        });

        it('should drop the bottom shadow on the frame after a resize that still saw the leaving content', async () => {
            const resizeObserver = new MockSharedResizeObserver();
            let frame: FrameRequestCallback | undefined;
            const requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
                frame = callback;

                return 1;
            });
            const fixture = createComponent(TestHostComponent, [
                { provide: SharedResizeObserver, useValue: resizeObserver },
                {
                    provide: KBQ_WINDOW,
                    useValue: { requestAnimationFrame, cancelAnimationFrame: vi.fn() }
                }
            ]);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;
            let scrollHeight = 500;

            defineMetrics(body, () => scrollHeight);

            resizeObserver.emit(body);

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });

            // The box has settled; `scrollHeight` no longer counts the content that was leaving.
            // No second resize and no scroll — only the follow-up frame, not a microtask.
            await Promise.resolve();
            scrollHeight = 100;
            frame?.(0);

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: false });
        });
    });

    describe('external KBQ_OVERFLOW_SHADOW_SOURCE', () => {
        beforeEach(() => {
            setScrollMetrics(externalSource.element, { scrollTop: 0, clientHeight: 0, scrollHeight: 0 });
        });

        it('should use the external source instead of native scroll', () => {
            const fixture = createComponent(TestHostExternalSourceComponent);

            setScrollMetrics(externalSource.element, { scrollTop: 25, clientHeight: 100, scrollHeight: 500 });
            externalSource.onScroll.next(undefined);
            fixture.detectChanges();

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: true, bottom: true });
        });

        it('should observe the external source element for resize', () => {
            const resizeObserver = new MockSharedResizeObserver();

            createComponent(TestHostExternalSourceComponent, [
                { provide: SharedResizeObserver, useValue: resizeObserver }
            ]);

            expect(resizeObserver.observed).toContain(externalSource.element);
        });
    });

    describe('content shrink', () => {
        it('should clear the bottom shadow when content shrinks without a resize or a scroll', async () => {
            const fixture = createComponent(TestHostShrinkComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;
            const extra = body.querySelector('[data-testid="extra"]') as HTMLElement;
            let scrollHeight = 500;

            defineMetrics(body, () => scrollHeight);
            fixture.componentInstance.container().checkOverflow();

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });

            scrollHeight = 100;
            extra.remove();
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: false });
        });
    });

    describe('content observation', () => {
        it('should ignore comment-only mutations', async () => {
            const fixture = createComponent(TestHostShrinkComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;
            let scrollHeight = 500;

            defineMetrics(body, () => scrollHeight);
            fixture.componentInstance.container().checkOverflow();
            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });

            scrollHeight = 100;
            body.appendChild(document.createComment('anchor'));
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });
        });

        it('should ignore mutations inside the scrollbar track', async () => {
            const fixture = createComponent(TestHostShrinkComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;
            let scrollHeight = 500;

            defineMetrics(body, () => scrollHeight);
            fixture.componentInstance.container().checkOverflow();

            scrollHeight = 100;
            const track = document.createElement('kbq-scrollbar-track');

            body.appendChild(track);
            track.appendChild(document.createElement('div'));
            track.setAttribute('style', 'top: 0');
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });
        });

        it('should re-check on attribute and text mutations', async () => {
            const fixture = createComponent(TestHostShrinkComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;
            const extra = body.querySelector('[data-testid="extra"]') as HTMLElement;
            let scrollHeight = 500;

            defineMetrics(body, () => scrollHeight);
            fixture.componentInstance.container().checkOverflow();

            scrollHeight = 100;
            extra.setAttribute('data-changed', 'true');
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: false });

            scrollHeight = 500;
            (extra.firstChild as Text).data = 'changed';
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });
        });

        it('should re-check when a node is added', async () => {
            const fixture = createComponent(TestHostShrinkComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;
            let scrollHeight = 100;

            defineMetrics(body, () => scrollHeight);
            fixture.componentInstance.container().checkOverflow();
            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: false });

            scrollHeight = 500;
            body.appendChild(document.createElement('div'));
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });
        });

        it.each(['transitionend', 'animationend'])('should re-check on the frame after %s', async (eventName) => {
            const fixture = createComponent(TestHostShrinkComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;
            let scrollHeight = 500;

            defineMetrics(body, () => scrollHeight);
            fixture.componentInstance.container().checkOverflow();
            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });

            scrollHeight = 100;
            body.dispatchEvent(new Event(eventName));
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: false });
        });

        it('should ignore motion events inside the scrollbar track', async () => {
            const fixture = createComponent(TestHostShrinkComponent);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;
            let scrollHeight = 500;

            defineMetrics(body, () => scrollHeight);
            fixture.componentInstance.container().checkOverflow();

            const track = document.createElement('kbq-scrollbar-track');

            body.appendChild(track);
            scrollHeight = 100;
            track.dispatchEvent(new Event('transitionend', { bubbles: true }));
            track.dispatchEvent(new Event('animationend', { bubbles: true }));
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });
        });

        it('should coalesce follow-up checks into one frame', () => {
            const resizeObserver = new MockSharedResizeObserver();
            const requestAnimationFrame = vi.fn(() => 1);
            const cancelAnimationFrame = vi.fn();
            const fixture = createComponent(TestHostComponent, [
                { provide: SharedResizeObserver, useValue: resizeObserver },
                { provide: KBQ_WINDOW, useValue: { requestAnimationFrame, cancelAnimationFrame } }
            ]);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;

            setScrollMetrics(body, { scrollTop: 0, clientHeight: 100, scrollHeight: 500 });
            resizeObserver.emit(body);
            resizeObserver.emit(body);
            body.dispatchEvent(new Event('transitionend'));
            body.dispatchEvent(new Event('animationend'));

            expect(requestAnimationFrame).toHaveBeenCalledTimes(1);

            fixture.destroy();
        });

        it('should coalesce mutation checks into one frame', async () => {
            const requestAnimationFrame = vi.fn(() => 1);
            const cancelAnimationFrame = vi.fn();
            const fixture = createComponent(TestHostShrinkComponent, [
                { provide: KBQ_WINDOW, useValue: { requestAnimationFrame, cancelAnimationFrame } }
            ]);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;
            const extra = body.querySelector('[data-testid="extra"]') as HTMLElement;

            extra.setAttribute('data-first', 'true');
            await Promise.resolve();
            extra.setAttribute('data-second', 'true');
            await Promise.resolve();

            expect(requestAnimationFrame).toHaveBeenCalledTimes(1);

            fixture.destroy();
        });

        it('should keep working when MutationObserver is unavailable', async () => {
            const create = vi.fn(() => null);
            const fixture = createComponent(TestHostShrinkComponent, [
                { provide: MutationObserverFactory, useValue: { create } }
            ]);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;
            let scrollHeight = 500;

            defineMetrics(body, () => scrollHeight);
            expect(create).toHaveBeenCalledTimes(1);
            fixture.componentInstance.container().checkOverflow();
            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });

            scrollHeight = 100;
            body.dispatchEvent(new Event('transitionend'));
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: false });

            const removeSpy = vi.spyOn(body, 'removeEventListener');

            expect(() => fixture.destroy()).not.toThrow();
            expect(removeSpy).toHaveBeenCalledWith('transitionend', expect.any(Function), { capture: true });
            expect(removeSpy).toHaveBeenCalledWith('animationend', expect.any(Function), { capture: true });
        });

        it('should disconnect observers, remove motion listeners and cancel the follow-up frame on destroy', () => {
            const resizeObserver = new MockSharedResizeObserver();
            const observe = vi.fn();
            const disconnect = vi.fn();
            const create = vi.fn(() => ({ observe, disconnect }) as unknown as MutationObserver);
            const requestAnimationFrame = vi.fn(() => 42);
            const cancelAnimationFrame = vi.fn();
            const fixture = createComponent(TestHostComponent, [
                { provide: SharedResizeObserver, useValue: resizeObserver },
                { provide: MutationObserverFactory, useValue: { create } },
                { provide: KBQ_WINDOW, useValue: { requestAnimationFrame, cancelAnimationFrame } }
            ]);
            const body = fixture.debugElement.nativeElement.querySelector('[data-testid="body"]') as HTMLElement;

            expect(create).toHaveBeenCalledTimes(1);
            expect(observe).toHaveBeenCalledWith(body, {
                attributes: true,
                characterData: true,
                childList: true,
                subtree: true
            });

            const removeSpy = vi.spyOn(body, 'removeEventListener');

            resizeObserver.emit(body);
            expect(requestAnimationFrame).toHaveBeenCalledTimes(1);

            fixture.destroy();

            expect(disconnect).toHaveBeenCalledTimes(1);
            expect(removeSpy).toHaveBeenCalledWith('transitionend', expect.any(Function), { capture: true });
            expect(removeSpy).toHaveBeenCalledWith('animationend', expect.any(Function), { capture: true });
            expect(cancelAnimationFrame).toHaveBeenCalledWith(42);
        });
    });

    describe('source without a scroll element', () => {
        afterEach(() => {
            nullSource.element = null;
        });

        it('should leave overflow untouched when getScrollElement() returns null', () => {
            const fixture = createComponent(TestHostNullSourceComponent);
            const container = fixture.componentInstance.container();

            expect(() => container.checkOverflow()).not.toThrow();
            expect(container.overflow()).toEqual({ top: false, bottom: false });
        });

        it('should attach observers once the scroll element becomes available', async () => {
            const resizeObserver = new MockSharedResizeObserver();
            const fixture = createComponent(TestHostNullSourceComponent, [
                { provide: SharedResizeObserver, useValue: resizeObserver }
            ]);
            const element = document.createElement('div');
            let scrollHeight = 500;

            defineMetrics(element, () => scrollHeight);
            nullSource.element = element;
            fixture.detectChanges();

            expect(resizeObserver.observed).toContain(element);
            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: true });

            scrollHeight = 100;
            element.setAttribute('data-changed', 'true');
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

            expect(fixture.componentInstance.container().overflow()).toEqual({ top: false, bottom: false });
        });
    });
});

describe(KbqOverflowShadowTop.name, () => {
    it('should set box-shadow to the default token when top=true', () => {
        const fixture = createComponent(TestHostComponent);
        const header = fixture.debugElement.nativeElement.querySelector('[data-testid="header"]') as HTMLElement;

        fixture.componentInstance.container().overflow.set({ top: true, bottom: false });
        fixture.detectChanges();

        expect(header.style.boxShadow).toBe('var(--kbq-shadow-overflow-normal-bottom)');
    });

    it('should clear box-shadow when top=false', () => {
        const fixture = createComponent(TestHostComponent);
        const header = fixture.debugElement.nativeElement.querySelector('[data-testid="header"]') as HTMLElement;

        fixture.componentInstance.container().overflow.set({ top: true, bottom: false });
        fixture.detectChanges();
        fixture.componentInstance.container().overflow.set({ top: false, bottom: false });
        fixture.detectChanges();

        expect(header.style.boxShadow).toBe('');
    });

    it('should use a custom [shadow] value', () => {
        const fixture = createComponent(TestHostCustomShadowComponent);
        const header = fixture.debugElement.nativeElement.querySelector('[data-testid="header"]') as HTMLElement;

        fixture.componentInstance.container().overflow.set({ top: true, bottom: false });
        fixture.detectChanges();

        expect(header.style.boxShadow).toBe('10px 10px red');
    });

    it('should not set box-shadow when the container ref is undefined', () => {
        // Mirrors the notification-center case where only the first sub-header passes the container
        // ref (`$first ? nc : undefined`); the rest must stay shadowless even when top=true.
        const fixture = createComponent(TestHostUndefinedRefComponent);
        const bound = fixture.debugElement.nativeElement.querySelector('[data-testid="bound"]') as HTMLElement;
        const unbound = fixture.debugElement.nativeElement.querySelector('[data-testid="unbound"]') as HTMLElement;

        fixture.componentInstance.container().overflow.set({ top: true, bottom: false });
        fixture.detectChanges();

        expect(bound.style.boxShadow).toBe('var(--kbq-shadow-overflow-normal-bottom)');
        expect(unbound.style.boxShadow).toBe('');
    });
});

describe(KbqOverflowShadowBottom.name, () => {
    it('should set box-shadow to the default token when bottom=true', () => {
        const fixture = createComponent(TestHostComponent);
        const footer = fixture.debugElement.nativeElement.querySelector('[data-testid="footer"]') as HTMLElement;

        fixture.componentInstance.container().overflow.set({ top: false, bottom: true });
        fixture.detectChanges();

        expect(footer.style.boxShadow).toBe('var(--kbq-shadow-overflow-normal-top)');
    });

    it('should use a custom [shadow] value', () => {
        const fixture = createComponent(TestHostCustomShadowComponent);
        const footer = fixture.debugElement.nativeElement.querySelector('[data-testid="footer"]') as HTMLElement;

        fixture.componentInstance.container().overflow.set({ top: false, bottom: true });
        fixture.detectChanges();

        expect(footer.style.boxShadow).toBe('20px 20px blue');
    });
});
