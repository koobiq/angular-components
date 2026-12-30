import { Component, effect, signal, type Type, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
    KBQ_PLATFORM_MAC,
    KBQ_STATE_STORE,
    KbqHotkeyScopeStack,
    KbqStateSavingService,
    type KbqStateStore
} from '@koobiq/components/core';
import { KbqSidebar, KbqSidebarModule, kbqSidebarShortcutsProvider, SidebarPositions } from './index';

/**
 * Gives `element` a width transition that runs until the returned function ends it. jsdom has no Web Animations
 * API, so without one every transition ends right after the render it starts in.
 */
const holdTransition = (element: HTMLElement): (() => void) => {
    let finish!: () => void;
    const finished = new Promise<void>((resolve) => (finish = resolve));

    element.getAnimations = () => [
        { finished, effect: { getComputedTiming: () => ({ endTime: 200 }) } } as unknown as Animation
    ];

    return () => {
        delete (element as Partial<HTMLElement>).getAnimations;
        finish();
    };
};

describe(KbqSidebarModule.name, () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                KbqSidebarModule,
                TestSidebar
            ]
        }).compileComponents();
    });

    describe('base', () => {
        let fixture: ComponentFixture<TestSidebar>;
        let testComponent: TestSidebar;
        let sidebarComponent: KbqSidebar;

        beforeEach(() => {
            fixture = TestBed.createComponent(TestSidebar);
            fixture.detectChanges();

            testComponent = fixture.debugElement.componentInstance;
            sidebarComponent = fixture.debugElement.componentInstance.sidebar();
        });

        it('should render with default parameters', () => {
            expect(sidebarComponent.opened).toBeTruthy();
            expect(sidebarComponent.position()).toBe(SidebarPositions.Left);
            expect(sidebarComponent.openedContent()).toBeDefined();
            expect(sidebarComponent.closedContent()).toBeDefined();
        });

        it('should change state by property', () => {
            expect(sidebarComponent.opened).toBeTruthy();

            testComponent.state = false;
            fixture.detectChanges();

            expect(sidebarComponent.opened).toBeFalsy();

            testComponent.state = true;
            fixture.detectChanges();

            expect(sidebarComponent.opened).toBeTruthy();
        });

        it('should close when the bound state turns undefined', async () => {
            const host: HTMLElement = fixture.nativeElement.querySelector('kbq-sidebar');

            testComponent.state = undefined;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(sidebarComponent.opened).toBe(false);
            expect(host.classList).not.toContain('kbq-sidebar_opened');
            expect(host.style.width).toBe('32px');
        });

        it('should change state by method', () => {
            expect(sidebarComponent.opened).toBeTruthy();

            sidebarComponent.toggle();
            fixture.detectChanges();

            expect(sidebarComponent.opened).toBeFalsy();

            sidebarComponent.toggle();
            fixture.detectChanges();

            expect(sidebarComponent.opened).toBeTruthy();
        });

        it('should render the opened state assigned in code', async () => {
            const host: HTMLElement = fixture.nativeElement.querySelector('kbq-sidebar');

            sidebarComponent.opened = false;
            await fixture.whenStable();

            expect(host.classList).not.toContain('kbq-sidebar_opened');
            expect(host.style.width).toBe('32px');
            expect(fixture.nativeElement.textContent).toContain('kbq-sidebar-closed');
            expect(fixture.nativeElement.textContent).not.toContain('kbq-sidebar-opened');
        });

        it('should change position', () => {
            expect(sidebarComponent.position()).toBe(SidebarPositions.Left);

            testComponent.position = SidebarPositions.Right;
            fixture.detectChanges();

            expect(sidebarComponent.position()).toBe(SidebarPositions.Right);
        });

        it('should fire change event', async () => {
            const changeSpy = vi.fn();

            sidebarComponent.stateChanged.subscribe(changeSpy);

            expect(sidebarComponent.opened).toBeTruthy();

            sidebarComponent.toggle();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(sidebarComponent.opened).toBeFalsy();
            expect(changeSpy).toHaveBeenCalledWith(false);
        });

        it('should transition the width only while it moves between the states', async () => {
            const host: HTMLElement = fixture.nativeElement.querySelector('kbq-sidebar');

            expect(host.classList).not.toContain('kbq-sidebar_toggling');

            const finish = holdTransition(host);

            sidebarComponent.toggle();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(host.classList).toContain('kbq-sidebar_toggling');

            finish();
            // The end of the transition reaches the sidebar through a chain of promises.
            await new Promise((resolve) => setTimeout(resolve));
            await fixture.whenStable();

            expect(host.classList).not.toContain('kbq-sidebar_toggling');
        });

        it('should toggle on `BracketLeft` keydown', () => {
            const toggleSpy = vi.spyOn(sidebarComponent, 'toggle');

            expect(testComponent.position).toBe(SidebarPositions.Left);

            document.dispatchEvent(new KeyboardEvent('keydown', { code: 'BracketLeft' }));

            expect(toggleSpy).toHaveBeenCalledTimes(1);
        });

        it('should NOT toggle on `BracketRight` keydown', () => {
            const toggleSpy = vi.spyOn(sidebarComponent, 'toggle');

            expect(testComponent.position).toBe(SidebarPositions.Left);

            document.dispatchEvent(new KeyboardEvent('keydown', { code: 'BracketRight' }));

            expect(toggleSpy).toHaveBeenCalledTimes(0);
        });

        it('should NOT toggle while typing in an input or when a hotkey scope is active', () => {
            const toggleSpy = vi.spyOn(sidebarComponent, 'toggle');
            const input = document.createElement('input');

            document.body.appendChild(input);
            input.focus();

            input.dispatchEvent(new KeyboardEvent('keydown', { code: 'BracketLeft', bubbles: true }));
            expect(toggleSpy).not.toHaveBeenCalled();

            input.blur();
            input.remove();

            const scope = TestBed.inject(KbqHotkeyScopeStack).createScope(true);

            document.dispatchEvent(new KeyboardEvent('keydown', { code: 'BracketLeft' }));
            expect(toggleSpy).not.toHaveBeenCalled();

            scope.deactivate();

            document.dispatchEvent(new KeyboardEvent('keydown', { code: 'BracketLeft' }));
            expect(toggleSpy).toHaveBeenCalledTimes(1);
        });
    });

    describe('shortcuts config', () => {
        it('should disable the shortcut when configured with null', () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({
                imports: [KbqSidebarModule, TestSidebar],
                providers: [kbqSidebarShortcutsProvider({ toggleLeft: null })]
            });

            const fixture = TestBed.createComponent(TestSidebar);

            fixture.detectChanges();

            const toggleSpy = vi.spyOn(fixture.componentInstance.sidebar(), 'toggle');

            document.dispatchEvent(new KeyboardEvent('keydown', { code: 'BracketLeft' }));
            expect(toggleSpy).not.toHaveBeenCalled();
        });

        it('should allow overriding the shortcut with mod modifier', () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({
                imports: [KbqSidebarModule, TestSidebar],
                providers: [
                    { provide: KBQ_PLATFORM_MAC, useValue: true },
                    kbqSidebarShortcutsProvider({ toggleLeft: 'mod+KeyB' })
                ]
            });

            const fixture = TestBed.createComponent(TestSidebar);

            fixture.detectChanges();

            const toggleSpy = vi.spyOn(fixture.componentInstance.sidebar(), 'toggle');

            document.dispatchEvent(new KeyboardEvent('keydown', { code: 'BracketLeft' }));
            expect(toggleSpy).not.toHaveBeenCalled();

            document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB', metaKey: true }));
            expect(toggleSpy).toHaveBeenCalledTimes(1);
        });
    });
});

@Component({
    imports: [KbqSidebarModule],
    template: `
        @if (showContainer) {
            <div>
                <kbq-sidebar
                    #sidebarRef="kbqSidebar"
                    [position]="position"
                    [opened]="state"
                    (stateChanged)="onStateChanged($event)"
                >
                    <div kbq-sidebar-opened>kbq-sidebar-opened</div>
                    <div kbq-sidebar-closed>kbq-sidebar-closed</div>
                </kbq-sidebar>
            </div>
        }
    `
})
class TestSidebar {
    readonly sidebar = viewChild.required(KbqSidebar);

    showContainer: boolean = true;
    position: SidebarPositions = SidebarPositions.Left;
    state: boolean | undefined = true;
    readonly onStateChanged = vi.fn();
}

/** In-memory `KbqStateStore` used to make state-saving tests deterministic. */
class InMemoryStateStore implements KbqStateStore {
    readonly store = new Map<string, unknown>();

    getState(key: string): unknown {
        return this.store.has(key) ? JSON.parse(JSON.stringify(this.store.get(key))) : null;
    }

    setState(key: string, state: unknown): void {
        this.store.set(key, JSON.parse(JSON.stringify(state)));
    }

    removeState(key: string): void {
        this.store.delete(key);
    }
}

/** A sidebar nobody drives — the case persistence targets. */
@Component({
    imports: [KbqSidebarModule],
    template: `
        <kbq-sidebar
            [stateSavingKey]="stateSavingKey"
            [position]="position"
            [useStateSaving]="useStateSaving"
            (stateChanged)="onStateChanged($event)"
        >
            <div kbq-sidebar-opened [width]="openedWidth">opened</div>
            <div kbq-sidebar-closed>closed</div>
        </kbq-sidebar>
    `
})
class UncontrolledSidebar {
    readonly sidebar = viewChild.required(KbqSidebar);

    position: SidebarPositions = SidebarPositions.Left;
    useStateSaving = true;

    /** Undefined leaves the sidebar on the `inherit` width, which is not worth persisting. */
    openedWidth: string | undefined = '200px';

    /** An empty key leaves the sidebar on the key derived from its position in the document. */
    stateSavingKey = 'sidebar-key';
    readonly onStateChanged = vi.fn();
}

describe(`${KbqSidebarModule.name} state saving`, () => {
    let store: InMemoryStateStore;

    /** Creates the sidebar against `store`. Seed the store first to model what the previous visit left. */
    const create = <T>(type: Type<T>): ComponentFixture<T> => {
        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const created = TestBed.createComponent(type);

        created.detectChanges();

        return created;
    };

    beforeEach(() => {
        store = new InMemoryStateStore();

        TestBed.configureTestingModule({
            imports: [KbqSidebarModule, UncontrolledSidebar, TestSidebar]
        }).compileComponents();
    });

    it('restores the state the previous visit left', () => {
        store.setState('sidebar-key', { opened: false });

        const fixture = create(UncontrolledSidebar);

        expect(fixture.componentInstance.sidebar().opened).toBe(false);
    });

    it('restores from the new key when the key changes', () => {
        store.setState('sidebar-key', { opened: false });
        store.setState('other-key', { opened: true });

        const fixture = create(UncontrolledSidebar);

        expect(fixture.componentInstance.sidebar().opened).toBe(false);

        fixture.componentInstance.stateSavingKey = 'other-key';
        fixture.detectChanges();

        expect(fixture.componentInstance.sidebar().opened).toBe(true);
    });

    it('reports the state restored from the new key', async () => {
        store.setState('sidebar-key', { opened: true });
        store.setState('other-key', { opened: false });

        const fixture = create(UncontrolledSidebar);
        const { onStateChanged } = fixture.componentInstance;

        await fixture.whenStable();
        onStateChanged.mockClear();

        fixture.componentInstance.stateSavingKey = 'other-key';
        fixture.detectChanges();
        await fixture.whenStable();

        expect(fixture.componentInstance.sidebar().opened).toBe(false);
        expect(onStateChanged).toHaveBeenCalledExactlyOnceWith(false);
    });

    it('restores the width alongside the opened state', () => {
        store.setState('sidebar-key', { opened: true, width: '333px' });

        const fixture = create(UncontrolledSidebar);

        expect(fixture.componentInstance.sidebar().params.openedStateWidth).toBe('333px');
    });

    it('renders the closed content straight away when it restores closed', () => {
        store.setState('sidebar-key', { opened: false });

        const fixture = create(UncontrolledSidebar);

        // `internalState` drives which slot is projected, and only catches up on animation end.
        expect(fixture.nativeElement.textContent).toContain('closed');
        expect(fixture.nativeElement.textContent).not.toContain('opened');
    });

    it.each([['nonsense'], [42], [[]], [{ opened: 'yes' }], [{ width: '10px' }]])(
        'ignores an unusable payload: %p',
        (payload) => {
            store.setState('sidebar-key', payload);

            const fixture = create(UncontrolledSidebar);

            expect(fixture.componentInstance.sidebar().opened).toBe(true);
        }
    );

    it('persists when the sidebar is toggled', () => {
        const fixture = create(UncontrolledSidebar);

        fixture.componentInstance.sidebar().toggle();
        fixture.detectChanges();

        // The width is captured on the way out, and jsdom reports no layout, so it lands as `0px`.
        expect(store.getState('sidebar-key')).toEqual({ opened: false, width: '0px' });
    });

    it('keeps the opened width when it closes while it still widens', async () => {
        const fixture = create(UncontrolledSidebar);
        const sidebar = fixture.componentInstance.sidebar();
        const host: HTMLElement = fixture.nativeElement.querySelector('kbq-sidebar');
        let offsetWidth = 200;

        Object.defineProperty(host, 'offsetWidth', { configurable: true, get: () => offsetWidth });
        await fixture.whenStable();

        sidebar.toggle();
        fixture.detectChanges();
        await fixture.whenStable();

        const finish = holdTransition(host);

        sidebar.toggle();
        fixture.detectChanges();
        await fixture.whenStable();

        // Halfway from the closed width to the opened one.
        offsetWidth = 116;
        sidebar.toggle();
        fixture.detectChanges();
        finish();
        await fixture.whenStable();

        expect(store.getState('sidebar-key')).toEqual({ opened: false, width: '200px' });

        sidebar.toggle();
        fixture.detectChanges();

        expect(host.style.width).toBe('200px');
    });

    it('persists the width the content declares', () => {
        const sidebar = create(UncontrolledSidebar).componentInstance.sidebar();

        // Straight to the state, so the setter does not capture a width on the way through.
        sidebar.saveState();

        expect(store.getState('sidebar-key')).toEqual({ opened: true, width: '200px' });
    });

    it('leaves the width out while the sidebar inherits it', () => {
        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const fixture = TestBed.createComponent(UncontrolledSidebar);

        fixture.componentInstance.openedWidth = undefined;
        fixture.detectChanges();

        fixture.componentInstance.sidebar().saveState();

        expect(store.getState('sidebar-key')).toEqual({ opened: true });
    });

    it('persists nothing while useStateSaving is unset', () => {
        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const fixture = TestBed.createComponent(UncontrolledSidebar);

        fixture.componentInstance.useStateSaving = false;
        fixture.detectChanges();

        fixture.componentInstance.sidebar().toggle();
        fixture.detectChanges();

        expect(store.store.size).toBe(0);
    });

    it('persists nothing while the application drives the opened state', () => {
        store.setState('sidebar-key', { opened: false });

        // `TestSidebar` binds `[opened]`, so the sidebar is controlled and must ignore what is stored.
        const fixture = create(TestSidebar);

        expect(fixture.componentInstance.sidebar().opened).toBe(true);

        fixture.componentInstance.sidebar().toggle();
        fixture.detectChanges();

        expect(store.getState('sidebar-key')).toEqual({ opened: false });
    });

    it('persists under a key derived from the document when none is given', () => {
        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const fixture = TestBed.createComponent(UncontrolledSidebar);

        fixture.componentInstance.stateSavingKey = '';
        fixture.detectChanges();

        fixture.componentInstance.sidebar().toggle();
        fixture.detectChanges();

        expect([...store.store.keys()]).toEqual([expect.stringMatching(/^#root\d+\/kbq-sidebar$/)]);
    });

    it('clears the persisted state on request and keeps persisting afterwards', () => {
        store.setState('sidebar-key', { opened: false });

        const sidebar = create(UncontrolledSidebar).componentInstance.sidebar();

        expect(sidebar.hasSavedState).toBe(true);

        sidebar.clearSavedState();

        expect(sidebar.hasSavedState).toBe(false);
        expect(store.getState('sidebar-key')).toBeNull();

        sidebar.toggle();

        expect(store.getState('sidebar-key')).not.toBeNull();
    });

    it('registers with the state saving service and leaves it on destroy', () => {
        const fixture = create(UncontrolledSidebar);
        const service = TestBed.inject(KbqStateSavingService);

        // Mapped to plain data on purpose: deep-comparing a live directive makes the runner serialize it,
        // which throws while building the diff and hides the real failure.
        expect(service.components().map(({ name, key, enabled }) => ({ name, key, enabled }))).toEqual([
            { name: 'kbq-sidebar', key: 'sidebar-key', enabled: true }
        ]);

        fixture.destroy();

        expect(service.components()).toEqual([]);
    });

    it('should not make an effect that clears the saved state re-run when saving is turned back on', () => {
        const fixture = create(UncontrolledSidebar);
        const sidebar = fixture.componentInstance.sidebar();
        const clear = signal(false);
        let runs = 0;

        TestBed.runInInjectionContext(() =>
            effect(() => {
                // Capped, so that a regression fails instead of hanging.
                if (!clear() || runs === 10) return;

                runs++;
                sidebar.clearSavedState();
            })
        );

        clear.set(true);
        TestBed.tick();
        sidebar.toggle();

        fixture.componentInstance.useStateSaving = false;
        fixture.detectChanges();
        TestBed.tick();
        fixture.componentInstance.useStateSaving = true;
        fixture.detectChanges();
        TestBed.tick();

        expect(store.getState('sidebar-key')).not.toBeNull();
        expect(runs).toBe(1);
    });

    it('persists nothing when the sidebar is not in the document as it initializes', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        store.setState('sidebar-key', { opened: false });

        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const fixture = TestBed.createComponent(UncontrolledSidebar);

        // What a sidebar projected into a closed overlay looks like.
        fixture.nativeElement.remove();
        fixture.detectChanges();

        expect(fixture.componentInstance.sidebar().opened).toBe(true);
        expect(warn).not.toHaveBeenCalled();

        warn.mockRestore();
    });
});
