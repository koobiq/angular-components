import {
    Component,
    type DebugElement,
    Directive,
    HostAttributeToken,
    inject,
    input,
    type OnDestroy,
    type Type
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import { dispatchFakeEvent, dispatchMouseEvent } from '../testing';
import { KbqActiveSafeArea, KbqSafeArea } from './safe-area.directive';
import { type KbqSafeAreaTrigger, kbqSafeAreaTriggerProvider } from './safe-area-trigger';

const rect = (x: number, y: number, width: number, height: number): DOMRect =>
    ({ x, y, width, height, left: x, top: y, right: x + width, bottom: y + height }) as DOMRect;

const EMPTY_RECT = rect(0, 0, 0, 0);

/** What every fake trigger did, in order: `A:open`, `B:close` and so on. */
const calls: string[] = [];

@Directive({
    selector: '[fakeTrigger]',
    providers: [kbqSafeAreaTriggerProvider(FakeSafeAreaTrigger)]
})
class FakeSafeAreaTrigger implements KbqSafeAreaTrigger, OnDestroy {
    private readonly declines = inject(new HostAttributeToken('declines'), { optional: true }) !== null;
    refuseClose = inject(new HostAttributeToken('preventClose'), { optional: true }) !== null;
    private readonly slowClose = inject(new HostAttributeToken('slowClose'), { optional: true }) !== null;
    private readonly popoverClose = inject(new HostAttributeToken('popoverClose'), { optional: true }) !== null;

    readonly name = input.required<string>({ alias: 'fakeTrigger' });

    /** Moved into the pop-up when it opens, to nest another trigger inside it. */
    readonly content = input<HTMLElement>();

    private popup: HTMLElement | null = null;

    readonly openedChange = new Subject<boolean>();
    popupRect = rect(0, 100, 200, 300);

    get isAttached(): boolean {
        return this.popup !== null;
    }

    ngOnDestroy(): void {
        this.popup?.remove();
    }

    setSafeAreaDriven(): boolean {
        return !this.declines;
    }

    openProtectedPopup(): void {
        calls.push(`${this.name()}:open`);
        this.attach();
    }

    closeProtectedPopup(): void {
        if (this.refuseClose) return;

        calls.push(`${this.name()}:close`);

        if (this.slowClose) {
            this.openedChange.next(false);

            return;
        }

        if (this.popoverClose) {
            this.openedChange.next(false);
            setTimeout(() => this.removePopupOnly(), 0);

            return;
        }

        this.detach();
    }

    getProtectedPopup(): HTMLElement | null {
        return this.popup;
    }

    isWithinProtectedPopup(target: Node): boolean {
        return !!this.popup?.contains(target);
    }

    /** Opens the pop-up the way a host does by itself, without the directive. */
    attach(): void {
        const popup = document.createElement('div');
        const content = this.content();

        popup.classList.add('popup');
        popup.getBoundingClientRect = () => (popup.isConnected ? this.popupRect : EMPTY_RECT);

        if (content) popup.append(content);

        document.body.append(popup);
        this.popup = popup;
        this.openedChange.next(true);
    }

    /** Closes the pop-up the way a host does by itself (Escape, outside click). */
    detach(): void {
        this.popup?.remove();
        this.popup = null;
        this.openedChange.next(false);
    }

    /** Drops the pop-up like `detach` but without a second `openedChange`, the way a popover does after hide starts. */
    private removePopupOnly(): void {
        this.popup?.remove();
        this.popup = null;
    }
}

@Directive({
    selector: '[otherFakeTrigger]',
    providers: [kbqSafeAreaTriggerProvider(OtherFakeSafeAreaTrigger)]
})
class OtherFakeSafeAreaTrigger extends FakeSafeAreaTrigger {}

@Component({
    imports: [KbqSafeArea, FakeSafeAreaTrigger],
    template: `
        <button fakeTrigger="A" kbqSafeArea>A</button>
        <button fakeTrigger="B" kbqSafeArea>B</button>
    `
})
class Neighbours {}

@Component({
    imports: [KbqSafeArea, FakeSafeAreaTrigger],
    template: `
        <button fakeTrigger="A" kbqSafeArea [content]="nested"></button>
        <div #nested>
            <button fakeTrigger="C" kbqSafeArea>C</button>
        </div>
    `
})
class Nested {}

@Component({
    imports: [KbqSafeArea, FakeSafeAreaTrigger, OtherFakeSafeAreaTrigger],
    template: `
        <button fakeTrigger="A" otherFakeTrigger kbqSafeArea>A</button>
    `
})
class TwoTriggersOnOneElement {}

@Component({
    imports: [KbqSafeArea, FakeSafeAreaTrigger],
    template: `
        <button fakeTrigger="A" declines kbqSafeArea>A</button>
    `
})
class DecliningTrigger {}

@Component({
    imports: [KbqSafeArea, FakeSafeAreaTrigger],
    template: `
        <button fakeTrigger="A" preventClose kbqSafeArea>A</button>
        <button fakeTrigger="B" kbqSafeArea>B</button>
    `
})
class PreventCloseNeighbours {}

@Component({
    imports: [KbqSafeArea, FakeSafeAreaTrigger],
    template: `
        <button fakeTrigger="A" slowClose kbqSafeArea>A</button>
        <button fakeTrigger="B" kbqSafeArea>B</button>
    `
})
class SlowCloseNeighbours {}

@Component({
    imports: [KbqSafeArea, FakeSafeAreaTrigger],
    template: `
        <button fakeTrigger="A" popoverClose kbqSafeArea>A</button>
        <button fakeTrigger="B" kbqSafeArea>B</button>
    `
})
class PopoverCloseNeighbours {}

/** Dispatches a mouse event that bubbles the way the browser's does, so that `document` listeners see it. */
const mouse = (target: Node, type: string, x = 0, y = 0, relatedTarget: EventTarget | null = null): void => {
    const bubbles = type !== 'mouseenter' && type !== 'mouseleave';

    dispatchMouseEvent(target, type, x, y, new MouseEvent(type, { bubbles, clientX: x, clientY: y, relatedTarget }));
};

describe(KbqSafeArea.name, () => {
    let fixture: ComponentFixture<unknown>;
    let activeSafeArea: KbqActiveSafeArea;

    const create = (host: Type<unknown>): void => {
        fixture = TestBed.createComponent(host);
        fixture.detectChanges();
        activeSafeArea = TestBed.inject(KbqActiveSafeArea);
    };

    const debugTrigger = (name: string): DebugElement => fixture.debugElement.query(By.css(`[fakeTrigger="${name}"]`));
    const triggerElement = (name: string): HTMLElement => debugTrigger(name).nativeElement;
    const fake = (name: string): FakeSafeAreaTrigger => debugTrigger(name).injector.get(FakeSafeAreaTrigger);
    const safeArea = (name: string): KbqSafeArea => debugTrigger(name).injector.get(KbqSafeArea);
    const popupOf = (name: string): HTMLElement => fake(name).getProtectedPopup()!;

    /** Opens A by hover and leaves its trigger towards the pop-up below, so that A owns the Active Safe Area. */
    const activateA = (): void => {
        mouse(triggerElement('A'), 'mouseenter', 100, 20);
        mouse(triggerElement('A'), 'mouseleave', 100, 40);
    };

    /** Moves the pointer from A's trigger into its pop-up. */
    const reachPopupOfA = (): void => {
        activateA();
        mouse(document, 'mousemove', 100, 150);
    };

    beforeEach(() => {
        calls.length = 0;
        vi.useFakeTimers();

        const rafCallbacks = new Map<number, ReturnType<typeof setTimeout>>();
        let rafId = 0;

        vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
            const id = ++rafId;

            rafCallbacks.set(
                id,
                setTimeout(() => {
                    rafCallbacks.delete(id);
                    callback(0);
                }, 0)
            );

            return id;
        });
        vi.stubGlobal('cancelAnimationFrame', (id: number) => {
            const handle = rafCallbacks.get(id);

            if (handle !== undefined) {
                clearTimeout(handle);
                rafCallbacks.delete(id);
            }
        });
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('should open on mouseenter', () => {
        create(Neighbours);

        mouse(triggerElement('A'), 'mouseenter', 100, 20);

        expect(calls).toEqual(['A:open']);
    });

    it('should not open after a touch', () => {
        create(Neighbours);

        dispatchFakeEvent(triggerElement('A'), 'touchstart');
        mouse(triggerElement('A'), 'mouseenter', 100, 20);

        expect(calls).toEqual([]);
    });

    it('should open on hover once the touch buffer has passed', async () => {
        create(Neighbours);

        dispatchFakeEvent(triggerElement('A'), 'touchstart');
        await vi.advanceTimersByTimeAsync(650);
        mouse(triggerElement('A'), 'mouseenter', 100, 20);

        expect(calls).toEqual(['A:open']);
    });

    it('should keep the pop-up open inside the safe triangle', async () => {
        create(Neighbours);

        activateA();
        mouse(document, 'mousemove', 100, 80);
        await vi.advanceTimersByTimeAsync(1000);

        expect(calls).toEqual(['A:open']);
        expect(activeSafeArea.owner()).toBe(safeArea('A'));
    });

    it('should close when the pointer leaves the safe triangle', () => {
        create(Neighbours);

        activateA();
        mouse(document, 'mousemove', 400, 60);

        expect(calls).toEqual(['A:open', 'A:close']);
        expect(activeSafeArea.owner()).toBeNull();
    });

    it('should start no safe area when the pointer goes straight into the pop-up', () => {
        create(Neighbours);

        mouse(triggerElement('A'), 'mouseenter', 100, 20);
        mouse(triggerElement('A'), 'mouseleave', 100, 100, popupOf('A'));
        mouse(document, 'mousemove', 900, 900);

        expect(activeSafeArea.owner()).toBeNull();
        expect(calls).toEqual(['A:open']);
    });

    it('should re-measure the pop-up on every move', () => {
        create(Neighbours);

        activateA();
        const measure = vi.spyOn(popupOf('A'), 'getBoundingClientRect');

        mouse(document, 'mousemove', 100, 80);
        expect(calls).toEqual(['A:open']);

        // The pop-up moved to the right: the same point is no longer between the trigger and the pop-up.
        fake('A').popupRect = rect(300, 100, 200, 300);
        mouse(document, 'mousemove', 100, 80);

        expect(measure).toHaveBeenCalledTimes(2);
        expect(calls).toEqual(['A:open', 'A:close']);
    });

    it('should close 500 ms after the pointer leaves the pop-up', async () => {
        create(Neighbours);

        reachPopupOfA();
        expect(activeSafeArea.owner()).toBeNull();

        mouse(document.body, 'mouseover', 600, 600);
        await vi.advanceTimersByTimeAsync(499);
        expect(calls).toEqual(['A:open']);

        await vi.advanceTimersByTimeAsync(1);
        expect(calls).toEqual(['A:open', 'A:close']);
    });

    it('should cancel the close when the pointer comes back', async () => {
        create(Neighbours);

        reachPopupOfA();
        mouse(document.body, 'mouseover', 600, 600);
        await vi.advanceTimersByTimeAsync(300);
        mouse(popupOf('A'), 'mouseover', 100, 150);
        await vi.advanceTimersByTimeAsync(500);

        expect(calls).toEqual(['A:open']);
    });

    it('should defer a neighbour until the safe area ends', () => {
        create(Neighbours);

        activateA();
        mouse(triggerElement('B'), 'mouseenter', 300, 20);
        expect(calls).toEqual(['A:open']);

        mouse(document, 'mousemove', 400, 60);

        expect(calls).toEqual(['A:open', 'A:close', 'B:open']);
    });

    it('should switch to a neighbour after 50 ms', async () => {
        create(Neighbours);

        activateA();
        mouse(document, 'mousemove', 100, 80);
        mouse(triggerElement('B'), 'mouseenter', 100, 80);

        await vi.advanceTimersByTimeAsync(49);
        expect(calls).toEqual(['A:open']);

        await vi.advanceTimersByTimeAsync(1);
        expect(calls).toEqual(['A:open', 'A:close', 'B:open']);
    });

    it('should keep A open when the pointer leaves B into A’s panel before the switch', async () => {
        create(Neighbours);

        activateA();
        mouse(document, 'mousemove', 100, 80);
        mouse(triggerElement('B'), 'mouseenter', 100, 80);

        await vi.advanceTimersByTimeAsync(49);
        expect(calls).toEqual(['A:open']);

        mouse(triggerElement('B'), 'mouseleave', 100, 80, popupOf('A'));
        await vi.advanceTimersByTimeAsync(51);

        expect(calls).toEqual(['A:open']);
    });

    it('should keep the pop-up open when coming back to its trigger', async () => {
        create(Neighbours);

        activateA();
        mouse(document, 'mousemove', 100, 80);
        mouse(triggerElement('A'), 'mouseenter', 100, 30);
        await vi.advanceTimersByTimeAsync(1000);

        expect(activeSafeArea.owner()).toBeNull();
        expect(calls).toEqual(['A:open']);
    });

    it('should close the previous pop-up when a neighbour opens', () => {
        create(Neighbours);

        reachPopupOfA();
        mouse(document.body, 'mouseover', 600, 600);
        mouse(triggerElement('B'), 'mouseenter', 300, 20);

        expect(calls).toEqual(['A:open', 'A:close', 'B:open']);
    });

    it('should leave a pop-up it did not open alone', async () => {
        create(Neighbours);

        fake('A').attach();
        activateA();
        mouse(document, 'mousemove', 900, 900);
        mouse(document.body, 'mouseover', 900, 900);
        await vi.advanceTimersByTimeAsync(1000);

        expect(calls).toEqual([]);
        expect(fake('A').isAttached).toBe(true);
        expect(activeSafeArea.owner()).toBeNull();
    });

    it('should not close an ancestor', async () => {
        create(Nested);

        activateA();
        mouse(triggerElement('C'), 'mouseenter', 100, 150);
        await vi.advanceTimersByTimeAsync(1000);

        expect(calls).toEqual(['A:open', 'C:open']);

        const insideC = document.createElement('span');

        popupOf('C').append(insideC);

        expect(safeArea('A').contains(insideC)).toBe(true);
        expect(safeArea('A').contains(document.body)).toBe(false);
    });

    it('should end the safe area when the pop-up closes elsewhere', () => {
        create(Neighbours);

        activateA();
        mouse(triggerElement('B'), 'mouseenter', 300, 20);
        fake('A').detach();

        expect(activeSafeArea.owner()).toBeNull();
        expect(calls).toEqual(['A:open', 'B:open']);
    });

    it('should clean up when destroyed while owning the safe area', () => {
        const added = vi.spyOn(document, 'addEventListener');
        const removed = vi.spyOn(document, 'removeEventListener');
        const listenersOf = (spy: typeof added, type: string): unknown[] =>
            spy.mock.calls.filter(([eventType]) => eventType === type).map(([, listener]) => listener);

        create(Neighbours);
        activateA();
        expect(activeSafeArea.owner()).toBe(safeArea('A'));

        fixture.destroy();

        expect(activeSafeArea.owner()).toBeNull();

        for (const type of ['mousemove', 'mouseover']) {
            expect(listenersOf(added, type)).not.toEqual([]);
            expect(listenersOf(removed, type)).toEqual(listenersOf(added, type));
        }
    });

    it('should throw for two triggers on one element', () => {
        expect(() => create(TwoTriggersOnOneElement)).toThrow(/kbqSafeArea/);
    });

    it('should stay inert when the trigger declines', () => {
        create(DecliningTrigger);

        mouse(triggerElement('A'), 'mouseenter', 100, 20);

        expect(calls).toEqual([]);
    });

    it('should stay registered while preventClose blocks a neighbor close', async () => {
        create(PreventCloseNeighbours);

        const safeAreaA = safeArea('A');

        mouse(triggerElement('A'), 'mouseenter', 100, 20);
        expect(calls).toEqual(['A:open']);
        expect(activeSafeArea.entries.has(safeAreaA)).toBe(true);

        mouse(triggerElement('B'), 'mouseenter', 100, 20);
        await vi.advanceTimersByTimeAsync(50);

        expect(calls).toEqual(['A:open']);
        expect(activeSafeArea.entries.has(safeAreaA)).toBe(true);

        fake('A').refuseClose = false;

        mouse(triggerElement('B'), 'mouseenter', 100, 20);
        await vi.advanceTimersByTimeAsync(50);

        expect(calls).toEqual(['A:open', 'A:close', 'B:open']);
        expect(activeSafeArea.entries.has(safeAreaA)).toBe(false);
    });

    it('should reopen on mouseenter while the pop-up is still attached and exiting', async () => {
        create(SlowCloseNeighbours);

        activateA();
        mouse(document, 'mousemove', 100, 80);
        mouse(triggerElement('B'), 'mouseenter', 100, 80);
        await vi.advanceTimersByTimeAsync(50);
        mouse(triggerElement('A'), 'mouseenter', 100, 20);

        expect(calls).toEqual(['A:open', 'A:close', 'A:open']);
        expect(fake('A').isAttached).toBe(true);
    });

    it('should reset after a popover-like close emits false while still attached', async () => {
        create(PopoverCloseNeighbours);

        const safeAreaA = safeArea('A');

        reachPopupOfA();
        mouse(document.body, 'mouseover', 600, 600);
        await vi.advanceTimersByTimeAsync(500);

        expect(calls).toEqual(['A:open', 'A:close']);
        expect(fake('A').isAttached).toBe(true);
        expect(activeSafeArea.entries.has(safeAreaA)).toBe(true);

        await vi.runAllTimersAsync();
        expect(fake('A').isAttached).toBe(false);
        expect(activeSafeArea.entries.has(safeAreaA)).toBe(false);

        mouse(triggerElement('A'), 'mouseenter', 100, 20);

        expect(calls).toEqual(['A:open', 'A:close', 'A:open']);
    });

    it('should let a neighbor open after a popover-like hover close', async () => {
        create(PopoverCloseNeighbours);

        const safeAreaA = safeArea('A');

        reachPopupOfA();
        mouse(document.body, 'mouseover', 600, 600);
        await vi.advanceTimersByTimeAsync(500);
        await vi.runAllTimersAsync();

        expect(fake('A').isAttached).toBe(false);
        expect(activeSafeArea.entries.has(safeAreaA)).toBe(false);

        mouse(triggerElement('B'), 'mouseenter', 300, 20);

        expect(calls).toEqual(['A:open', 'A:close', 'B:open']);
    });

    it('should not claim a programmatic open as hover-owned', async () => {
        create(Neighbours);

        const safeAreaA = safeArea('A');

        activateA();
        mouse(document, 'mousemove', 100, 80);
        mouse(triggerElement('B'), 'mouseenter', 100, 80);
        await vi.advanceTimersByTimeAsync(49);
        fake('B').attach();
        await vi.advanceTimersByTimeAsync(1);
        mouse(document.body, 'mouseover', 0, 0);
        await vi.advanceTimersByTimeAsync(500);

        expect(fake('B').isAttached).toBe(true);
        expect(activeSafeArea.entries.has(safeAreaA)).toBe(false);
    });
});
