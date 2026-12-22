import { ESCAPE } from '@angular/cdk/keycodes';
import { OverlayContainer } from '@angular/cdk/overlay';
import {
    Component,
    type DebugElement,
    effect,
    ErrorHandler,
    model,
    type Provider,
    signal,
    type Type,
    viewChild
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { EMPTY, of, Subject } from 'rxjs';
import { KbqAutocompleteModule } from '@koobiq/components/autocomplete';
import {
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    KBQ_STATE_STORE,
    KbqStateSavingService,
    type KbqStateStore
} from '@koobiq/components/core';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { type KbqContentPanelBeforeClose, KbqContentPanelContainer } from './content-panel';
import { KbqContentPanelModule } from './module';

const createComponent = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({ imports: [component], providers });
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

const getCloseButtonElement = (debugElement: DebugElement): HTMLButtonElement => {
    return debugElement.nativeElement.querySelector('.kbq-content-panel-header__close-button');
};

const getContentPanelContainerElement = (debugElement: DebugElement): HTMLElement => {
    return debugElement.nativeElement.querySelector('.kbq-content-panel-container')!;
};

const getContentPanelContainerPanelElement = (debugElement: DebugElement): HTMLElement => {
    return debugElement.nativeElement.querySelector('.kbq-content-panel-container__panel')!;
};

const ESCAPE_KEY_EVENT = new KeyboardEvent('keydown', { key: 'Escape' });

@Component({
    selector: 'test-content-panel',
    imports: [KbqContentPanelModule],
    template: `
        <kbq-content-panel-container
            [width]="width()"
            [maxWidth]="maxWidth()"
            [minWidth]="minWidth()"
            [beforeClose]="beforeClose()"
            [disableClose]="disableClose()"
            [disableCloseByEscape]="disableCloseByEscape()"
            [(opened)]="opened"
        >
            <div>test</div>

            <kbq-content-panel>
                <kbq-content-panel-header>
                    <div kbqContentPanelHeaderTitle>Test</div>
                    <div kbqContentPanelHeaderActions>
                        <button>test</button>
                    </div>
                </kbq-content-panel-header>

                <kbq-content-panel-body>
                    @for (_i of paragraphs; track $index) {
                        <p>test</p>
                    }
                </kbq-content-panel-body>

                <kbq-content-panel-footer>
                    <button>test</button>
                </kbq-content-panel-footer>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `
})
export class TestContentPanel {
    readonly opened = model(false);

    readonly container = viewChild.required(KbqContentPanelContainer);

    readonly minWidth = signal(300);
    readonly width = signal(400);
    readonly maxWidth = signal(500);
    readonly disableClose = signal(false);
    readonly disableCloseByEscape = signal(false);
    readonly beforeClose = signal<KbqContentPanelBeforeClose | undefined>(undefined);
    readonly paragraphs = Array.from({ length: 100 });
}

@Component({
    selector: 'test-content-panel-with-autocomplete',
    imports: [KbqContentPanelModule, KbqInputModule, KbqAutocompleteModule],
    template: `
        <kbq-content-panel-container [(opened)]="opened">
            <kbq-form-field>
                <input kbqInput placeholder="State" [kbqAutocomplete]="auto" />
            </kbq-form-field>

            <kbq-autocomplete #auto="kbqAutocomplete">
                <kbq-option value="Alabama">Alabama</kbq-option>
            </kbq-autocomplete>

            <kbq-content-panel>
                <kbq-content-panel-body>body</kbq-content-panel-body>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `
})
class ContentPanelWithAutocomplete {
    readonly opened = model(true);
}

describe(KbqContentPanelModule.name, () => {
    it('can dock and undock an open panel without closing it', () => {
        const fixture = createComponent(KbqContentPanelContainer);
        const classes = fixture.nativeElement.classList;

        fixture.componentRef.setInput('opened', true);
        fixture.detectChanges();
        expect(classes.contains('kbq-content-panel-container_docked')).toBe(false);

        fixture.componentRef.setInput('docked', '');
        fixture.detectChanges();
        expect(classes.contains('kbq-content-panel-container_docked')).toBe(true);
        expect(fixture.componentInstance.isOpened()).toBe(true);

        fixture.componentRef.setInput('docked', false);
        fixture.detectChanges();
        expect(classes.contains('kbq-content-panel-container_docked')).toBe(false);
        expect(fixture.componentInstance.isOpened()).toBe(true);
    });

    it('should toggle panel by KbqContentPanelContainer instance', () => {
        const { componentInstance } = createComponent(TestContentPanel);

        expect(componentInstance.opened()).toBe(false);

        componentInstance.container().toggle();
        expect(componentInstance.opened()).toBe(true);

        componentInstance.container().toggle();
        expect(componentInstance.opened()).toBe(false);
    });

    it('should open/close panel by KbqContentPanelContainer instance', () => {
        const { componentInstance } = createComponent(TestContentPanel);

        expect(componentInstance.opened()).toBe(false);

        componentInstance.container().close();
        expect(componentInstance.opened()).toBe(false);

        componentInstance.container().open();
        expect(componentInstance.opened()).toBe(true);
    });

    it('should open panel by KbqContentPanelContainer instance', () => {
        const { componentInstance } = createComponent(TestContentPanel);

        expect(componentInstance.opened()).toBe(false);

        componentInstance.container().open();
        expect(componentInstance.opened()).toBe(true);
    });

    it('should open/close panel by two-way binding', () => {
        const { componentInstance } = createComponent(TestContentPanel);

        expect(componentInstance.opened()).toBe(false);

        componentInstance.opened.set(true);
        expect(componentInstance.opened()).toBe(true);

        componentInstance.opened.set(false);
        expect(componentInstance.opened()).toBe(false);
    });

    it('should close panel by close button', () => {
        const fixture = createComponent(TestContentPanel);
        const { componentInstance, debugElement } = fixture;

        componentInstance.container().open();
        fixture.detectChanges();
        expect(componentInstance.opened()).toBe(true);

        getCloseButtonElement(debugElement).click();

        expect(componentInstance.opened()).toBe(false);
    });

    it('should hide close button by disableClose attribute', async () => {
        const fixture = createComponent(TestContentPanel);
        const { componentInstance, debugElement } = fixture;

        componentInstance.disableClose.set(true);
        componentInstance.container().open();
        await fixture.whenStable();
        expect(componentInstance.opened()).toBe(true);

        expect(getCloseButtonElement(debugElement)).toBeNull();
    });

    it('should close panel by pressing ESCAPE key', async () => {
        const fixture = createComponent(TestContentPanel);
        const { componentInstance, debugElement } = fixture;

        componentInstance.container().open();
        await fixture.whenStable();
        expect(componentInstance.opened()).toBe(true);

        getContentPanelContainerElement(debugElement).dispatchEvent(ESCAPE_KEY_EVENT);
        expect(componentInstance.opened()).toBe(false);
    });

    it('should NOT close panel by pressing ESCAPE key when disableClose attribute is provided', async () => {
        const fixture = createComponent(TestContentPanel);
        const { componentInstance, debugElement } = fixture;

        componentInstance.disableClose.set(true);
        componentInstance.container().open();
        await fixture.whenStable();
        expect(componentInstance.opened()).toBe(true);

        getContentPanelContainerElement(debugElement).dispatchEvent(ESCAPE_KEY_EVENT);
        expect(componentInstance.opened()).toBe(true);
    });

    it('should NOT close panel by pressing ESCAPE key when disableCloseByEscape attribute is provided', async () => {
        const fixture = createComponent(TestContentPanel);
        const { componentInstance, debugElement } = fixture;

        componentInstance.disableClose.set(false);
        componentInstance.disableCloseByEscape.set(true);
        componentInstance.container().open();
        await fixture.whenStable();
        expect(componentInstance.opened()).toBe(true);

        getContentPanelContainerElement(debugElement).dispatchEvent(ESCAPE_KEY_EVENT);
        expect(componentInstance.opened()).toBe(true);
    });

    // A press on text inside the container focuses it instead of `body`, so the key reaches its ESCAPE listener.
    it('should be focusable outside the tab order', async () => {
        const fixture = createComponent(TestContentPanel);
        const container = getContentPanelContainerElement(fixture.debugElement);

        await fixture.whenStable();

        expect(container.getAttribute('tabindex')).toBe('-1');

        container.focus();

        expect(document.activeElement).toBe(container);
    });

    it('should name the close button with a tooltip', async () => {
        const fixture = createComponent(TestContentPanel);

        fixture.componentInstance.opened.set(true);
        await fixture.whenStable();

        const button = fixture.debugElement.query(By.css('.kbq-content-panel-header__close-button'));

        expect(button.injector.get(KbqTooltipTrigger).content).toBe('Закрыть');
        expect(button.nativeElement.getAttribute('aria-label')).toBe('Закрыть');
    });

    it('should close an autocomplete panel in the content on ESCAPE, and the panel once it is closed', async () => {
        const fixture = createComponent(ContentPanelWithAutocomplete);
        const { componentInstance, debugElement } = fixture;
        const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
        const input: HTMLInputElement = debugElement.nativeElement.querySelector('input');
        const pressEscape = async () => {
            dispatchKeyboardEvent(input, 'keydown', ESCAPE, undefined, 'Escape');
            await fixture.whenStable();
        };

        await fixture.whenStable();
        dispatchFakeEvent(input, 'focusin');
        await fixture.whenStable();

        expect(overlayContainerElement.querySelector('.kbq-autocomplete-panel')).not.toBeNull();

        await pressEscape();

        expect(overlayContainerElement.querySelector('.kbq-autocomplete-panel')).toBeNull();
        expect(componentInstance.opened()).toBe(true);

        await pressEscape();

        expect(componentInstance.opened()).toBe(false);
    });

    it('should setup width/minWidth/maxWidth', async () => {
        const fixture = createComponent(TestContentPanel);
        const { componentInstance, debugElement } = fixture;

        componentInstance.minWidth.set(222);
        componentInstance.width.set(333);
        componentInstance.maxWidth.set(444);
        componentInstance.container().open();
        await fixture.whenStable();

        const { style } = getContentPanelContainerPanelElement(debugElement);

        expect(style.minWidth).toBe('222px');
        expect(style.width).toBe('333px');
        expect(style.maxWidth).toBe('444px');
    });

    describe('called from an effect', () => {
        it('should not make an effect that opens it re-run when it closes', async () => {
            const fixture = createComponent(ContentPanelDrivenByEffect);
            const host = fixture.componentInstance;

            host.action.set('open');
            await fixture.whenStable();

            expect(host.container().isOpened()).toBe(true);

            host.container().close();
            await fixture.whenStable();

            expect(host.container().isOpened()).toBe(false);
            expect(host.runs).toBe(1);
        });

        it('should not make an effect that toggles it re-run when it closes', async () => {
            const fixture = createComponent(ContentPanelDrivenByEffect);
            const host = fixture.componentInstance;

            host.action.set('toggle');
            await fixture.whenStable();

            expect(host.container().isOpened()).toBe(true);

            host.container().close();
            await fixture.whenStable();

            expect(host.container().isOpened()).toBe(false);
            expect(host.runs).toBe(1);
        });
    });
});

/** Caps the runs of an effect that would otherwise loop, so that a regression fails instead of hanging. */
const EFFECT_RUN_LIMIT = 10;

@Component({
    selector: 'content-panel-driven-by-effect',
    imports: [KbqContentPanelModule],
    template: `
        <kbq-content-panel-container [useStateSaving]="false">
            <div>test</div>

            <kbq-content-panel>
                <kbq-content-panel-body>body</kbq-content-panel-body>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `
})
class ContentPanelDrivenByEffect {
    readonly container = viewChild.required(KbqContentPanelContainer);

    readonly action = signal<'open' | 'toggle' | null>(null);
    runs = 0;

    constructor() {
        effect(() => {
            const action = this.action();

            if (!action || this.runs === EFFECT_RUN_LIMIT) return;

            this.runs++;

            if (action === 'open') {
                this.container().open();
            } else {
                this.container().toggle();
            }
        });
    }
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

/** A panel nobody drives — the case persistence targets. `opened` is deliberately left unbound. */
@Component({
    selector: 'uncontrolled-content-panel',
    imports: [KbqContentPanelModule],
    template: `
        <kbq-content-panel-container
            [docked]="docked()"
            [minWidth]="minWidth()"
            [maxWidth]="maxWidth()"
            [stateSavingKey]="stateSavingKey()"
            [useStateSaving]="useStateSaving()"
        >
            <div>test</div>

            <kbq-content-panel>
                <kbq-content-panel-body>body</kbq-content-panel-body>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `
})
class UncontrolledContentPanel {
    readonly container = viewChild.required(KbqContentPanelContainer);

    readonly docked = signal(false);
    readonly minWidth = signal(300);
    readonly maxWidth = signal(500);
    readonly useStateSaving = signal(true);

    /** An empty key leaves the panel on the key derived from its position in the document. */
    readonly stateSavingKey = signal('content-panel-key');
}

/** The same, with no `stateSavingKey` at all, so the key is derived from the document. */
@Component({
    selector: 'unkeyed-content-panel',
    imports: [KbqContentPanelModule],
    template: `
        <kbq-content-panel-container>
            <div>test</div>

            <kbq-content-panel>
                <kbq-content-panel-body>body</kbq-content-panel-body>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `
})
class UnkeyedContentPanel {
    readonly container = viewChild.required(KbqContentPanelContainer);
}

describe('KbqContentPanelContainer state saving', () => {
    let store: InMemoryStateStore;

    /** Creates the panel against `store`. Seed the store first to model what the previous visit left. */
    const create = <T>(component: Type<T>): ComponentFixture<T> =>
        createComponent(component, [{ provide: KBQ_STATE_STORE, useValue: store }]);

    beforeEach(() => {
        store = new InMemoryStateStore();
    });

    it('restores the state the previous visit left', () => {
        store.setState('content-panel-key', { opened: true, width: 420 });

        const fixture = create(UncontrolledContentPanel);

        expect(fixture.componentInstance.container().isOpened()).toBe(true);
        expect(getContentPanelContainerPanelElement(fixture.debugElement)).toBeTruthy();
    });

    it('keeps the restored width and open panel when docking and undocking', () => {
        const saved = { opened: true, width: 420 };

        store.setState('content-panel-key', saved);

        const fixture = create(UncontrolledContentPanel);
        const panel = getContentPanelContainerPanelElement(fixture.debugElement);
        const openedChange = vi.fn();

        fixture.componentInstance.container().openedChange.subscribe(openedChange);
        expect(panel.style.width).toBe('420px');

        for (const docked of [true, false]) {
            fixture.componentInstance.docked.set(docked);
            fixture.detectChanges();

            expect(fixture.componentInstance.container().docked()).toBe(docked);
            expect(getContentPanelContainerPanelElement(fixture.debugElement)).toBe(panel);
            expect(panel.style.width).toBe('420px');
            expect(store.getState('content-panel-key')).toEqual(saved);
            expect(openedChange).not.toHaveBeenCalled();
        }
    });

    it('holds a restored width inside the bounds the panel is configured with now', () => {
        store.setState('content-panel-key', { opened: true, width: 5000 });

        const fixture = create(UncontrolledContentPanel);

        expect(getContentPanelContainerPanelElement(fixture.debugElement).style.width).toBe('500px');
    });

    it.each([['nonsense'], [42], [[]], [{ opened: true }], [{ opened: true, width: 'wide' }]])(
        'ignores an unusable payload: %p',
        (payload) => {
            store.setState('content-panel-key', payload);

            const container = create(UncontrolledContentPanel).componentInstance.container();

            expect(container.isOpened()).toBe(false);
        }
    );

    it('persists when the panel is opened and closed', () => {
        const container = create(UncontrolledContentPanel).componentInstance.container();

        container.open();

        expect(store.getState('content-panel-key')).toEqual({ opened: true, width: 640 });

        container.close();

        expect(store.getState('content-panel-key')).toEqual({ opened: false, width: 640 });
    });

    it('persists nothing while useStateSaving is unset', () => {
        const fixture = create(UncontrolledContentPanel);

        fixture.componentInstance.useStateSaving.set(false);
        fixture.detectChanges();

        fixture.componentInstance.container().toggle();

        expect(store.store.size).toBe(0);
    });

    it('restores the width but not the opened state while the application drives it', () => {
        store.setState('content-panel-key', { opened: true, width: 420 });

        // `TestContentPanel` binds `[(opened)]="opened"`, which starts `false`.
        const fixture = createComponent(TestContentPanel, [{ provide: KBQ_STATE_STORE, useValue: store }]);

        expect(fixture.componentInstance.container().isOpened()).toBe(false);
    });

    it('persists under a key derived from the document when none is given', () => {
        // A host of its own rather than clearing the key on this one: the key is resolved while reading,
        // and anything set afterwards arrives too late to be the key the state is stored under.
        const fixture = create(UnkeyedContentPanel);

        fixture.componentInstance.container().toggle();

        expect([...store.store.keys()]).toEqual([
            // The TestBed root element carries an `id` and is the host component's own element, so it
            // anchors the path — the same way an application's `id` on a container does.
            expect.stringMatching(/^#root\d+\/kbq-content-panel-container$/)
        ]);
    });

    it('clears the persisted state on request and keeps persisting afterwards', () => {
        store.setState('content-panel-key', { opened: true, width: 420 });

        const container = create(UncontrolledContentPanel).componentInstance.container();

        expect(container.hasSavedState).toBe(true);

        container.clearSavedState();

        expect(container.hasSavedState).toBe(false);
        expect(store.getState('content-panel-key')).toBeNull();

        container.close();

        expect(store.getState('content-panel-key')).toEqual({ opened: false, width: 420 });
    });

    it('registers with the state saving service and leaves it on destroy', () => {
        const fixture = create(UncontrolledContentPanel);
        const service = TestBed.inject(KbqStateSavingService);

        // Mapped to plain data on purpose: deep-comparing a live directive makes the runner serialize it,
        // which throws while building the diff and hides the real failure.
        expect(service.components().map(({ name, key, enabled }) => ({ name, key, enabled }))).toEqual([
            { name: 'kbq-content-panel-container', key: 'content-panel-key', enabled: true }
        ]);

        fixture.destroy();

        expect(service.components()).toEqual([]);
    });
});

describe(`${KbqContentPanelModule.name} beforeClose`, () => {
    const setup = async (beforeClose?: KbqContentPanelBeforeClose, providers: Provider[] = []) => {
        const fixture = createComponent(TestContentPanel, providers);
        const { componentInstance } = fixture;

        componentInstance.beforeClose.set(beforeClose);
        componentInstance.opened.set(true);
        await fixture.whenStable();

        return fixture;
    };

    /** Lets an asynchronous answer arrive and the view follow it. */
    const settle = async (fixture: ComponentFixture<unknown>): Promise<void> => {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };

    const pressEscape = (target: Element) =>
        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));

    const requests: [string, (fixture: ComponentFixture<TestContentPanel>) => void][] = [
        ['the close button', ({ debugElement }) => getCloseButtonElement(debugElement).click()],
        ['ESCAPE', ({ debugElement }) => pressEscape(getContentPanelContainerElement(debugElement))],
        ['close()', ({ componentInstance }) => componentInstance.container().close()],
        ['toggle()', ({ componentInstance }) => componentInstance.container().toggle()]
    ];

    it.each(requests)('should keep the panel open when it vetoes %s', async (_name, request) => {
        const beforeClose = vi.fn(() => false);
        const fixture = await setup(beforeClose);

        request(fixture);
        await fixture.whenStable();

        expect(beforeClose).toHaveBeenCalledTimes(1);
        expect(fixture.componentInstance.opened()).toBe(true);
    });

    it.each(requests)('should close the panel when it allows %s', async (_name, request) => {
        const fixture = await setup(() => true);

        request(fixture);
        await fixture.whenStable();

        expect(fixture.componentInstance.opened()).toBe(false);
    });

    it('should close at once without it', async () => {
        const { componentInstance, debugElement } = await setup();

        getCloseButtonElement(debugElement).click();

        expect(componentInstance.opened()).toBe(false);
    });

    it.each<[string, KbqContentPanelBeforeClose, boolean]>([
        ['true', () => true, true],
        ['false', () => false, false],
        ['undefined', () => undefined as unknown as boolean, false],
        ['null', () => null as unknown as boolean, false],
        ['a promise of true', () => Promise.resolve(true), true],
        ['a promise of false', () => Promise.resolve(false), false],
        ['a promise of undefined', () => Promise.resolve(undefined as unknown as boolean), false],
        ['an observable of true', () => of(true), true],
        ['an observable of false', () => of(false), false],
        ['an observable of undefined', () => of(undefined as unknown as boolean), false],
        ['an empty observable', () => EMPTY, false]
    ])('should close only on an answer of true, given %s', async (_name, beforeClose, closed) => {
        const fixture = await setup(beforeClose);

        fixture.componentInstance.container().close();
        await settle(fixture);

        expect(fixture.componentInstance.opened()).toBe(!closed);
    });

    it('should report through openedChange a close that an asynchronous answer allows', async () => {
        const answer = new Subject<boolean>();
        const fixture = await setup(() => answer);
        const container = fixture.componentInstance.container();
        const openedChange = vi.fn();

        container.openedChange.subscribe(openedChange);
        container.close();

        expect(openedChange).not.toHaveBeenCalled();

        answer.next(true);
        await settle(fixture);

        expect(openedChange).toHaveBeenCalledTimes(1);
        expect(openedChange).toHaveBeenCalledWith(false);
    });

    it('should take a close that a listener of a close allowed asynchronously requests', async () => {
        const beforeClose = vi
            .fn<KbqContentPanelBeforeClose>()
            .mockReturnValueOnce(Promise.resolve(true))
            .mockReturnValue(true);
        const fixture = await setup(beforeClose);
        const container = fixture.componentInstance.container();
        let reopened = false;

        container.openedChange.subscribe((opened) => {
            if (opened || reopened) return;

            reopened = true;
            container.open();
            container.close();
        });
        container.close();
        await settle(fixture);

        expect(beforeClose).toHaveBeenCalledTimes(2);
        expect(fixture.componentInstance.opened()).toBe(false);
    });

    it('should open the panel by toggle() without asking', async () => {
        const beforeClose = vi.fn(() => false);
        const fixture = await setup(beforeClose);
        const { componentInstance } = fixture;

        componentInstance.opened.set(false);
        await fixture.whenStable();
        componentInstance.container().toggle();
        await fixture.whenStable();

        expect(beforeClose).not.toHaveBeenCalled();
        expect(componentInstance.opened()).toBe(true);
    });

    it.each<[string, KbqContentPanelBeforeClose, boolean]>([
        ['allows', () => true, true],
        ['vetoes', () => false, false],
        ['answers asynchronously', () => new Subject<boolean>(), true]
    ])('should spend ESCAPE only on a close or a question, when it %s', async (_name, beforeClose, spent) => {
        const fixture = await setup(beforeClose);
        const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        const page = vi.fn();

        document.addEventListener('keydown', page);
        getContentPanelContainerElement(fixture.debugElement).dispatchEvent(escape);
        document.removeEventListener('keydown', page);

        expect(escape.defaultPrevented).toBe(spent);
        expect(page).toHaveBeenCalledTimes(spent ? 0 : 1);
    });

    it('should not ask about a closed panel', async () => {
        const beforeClose = vi.fn(() => false);
        const fixture = await setup(beforeClose);
        const { componentInstance } = fixture;

        componentInstance.opened.set(false);
        await fixture.whenStable();
        componentInstance.container().close();

        expect(beforeClose).not.toHaveBeenCalled();
    });

    it('should not be consulted by the opened input', async () => {
        const beforeClose = vi.fn(() => false);
        const fixture = await setup(beforeClose);
        const { componentInstance } = fixture;

        componentInstance.opened.set(false);
        await fixture.whenStable();

        expect(beforeClose).not.toHaveBeenCalled();
        expect(componentInstance.container().isOpened()).toBe(false);
    });

    it('should ask once while the answer is awaited', async () => {
        const answer = new Subject<boolean>();
        const beforeClose = vi.fn(() => answer);
        const fixture = await setup(beforeClose);
        const { componentInstance, debugElement } = fixture;

        componentInstance.container().close();
        pressEscape(getContentPanelContainerElement(debugElement));
        getCloseButtonElement(debugElement).click();
        componentInstance.container().toggle();

        expect(beforeClose).toHaveBeenCalledTimes(1);
        expect(componentInstance.opened()).toBe(true);

        answer.next(true);
        await settle(fixture);

        expect(componentInstance.opened()).toBe(false);
    });

    it.each([true, false])('should not ask again when it calls close() itself and answers %s', async (allowed) => {
        const fixture = await setup();
        const { componentInstance } = fixture;
        const container = componentInstance.container();
        const beforeClose = vi.fn(() => {
            container.close();

            return allowed;
        });

        componentInstance.beforeClose.set(beforeClose);
        await fixture.whenStable();
        container.close();

        expect(beforeClose).toHaveBeenCalledTimes(1);
        expect(componentInstance.opened()).toBe(!allowed);
    });

    it('should not close again a panel closed while the answer is awaited', async () => {
        const answer = new Subject<boolean>();
        const fixture = await setup(() => answer);
        const { componentInstance } = fixture;
        const openedChange = vi.fn();

        componentInstance.container().openedChange.subscribe(openedChange);
        componentInstance.container().close();
        componentInstance.opened.set(false);
        await fixture.whenStable();
        answer.next(true);
        await settle(fixture);

        expect(openedChange).not.toHaveBeenCalled();
    });

    it('should not close a panel closed and opened again while the answer is awaited', async () => {
        const answer = new Subject<boolean>();
        const fixture = await setup(() => answer);
        const { componentInstance } = fixture;

        componentInstance.container().close();
        componentInstance.opened.set(false);
        await fixture.whenStable();
        componentInstance.opened.set(true);
        await fixture.whenStable();
        answer.next(true);
        await settle(fixture);

        expect(componentInstance.opened()).toBe(true);
    });

    it('should let an error it throws reach the caller, leaving the panel open', async () => {
        const beforeClose = vi.fn((): boolean => {
            throw new Error('failed');
        });
        const { componentInstance } = await setup(beforeClose);

        expect(() => componentInstance.container().close()).toThrow('failed');
        expect(() => componentInstance.container().close()).toThrow('failed');

        expect(beforeClose).toHaveBeenCalledTimes(2);
        expect(componentInstance.opened()).toBe(true);
    });

    it('should ask again after a veto', async () => {
        const beforeClose = vi.fn(() => Promise.resolve(false));
        const fixture = await setup(beforeClose);

        fixture.componentInstance.container().close();
        await settle(fixture);
        fixture.componentInstance.container().close();
        await settle(fixture);

        expect(beforeClose).toHaveBeenCalledTimes(2);
    });

    it('should hand a rejected answer to the ErrorHandler, leaving the panel open and asking again', async () => {
        const error = new Error('failed');
        const handleError = vi.fn();
        const beforeClose = vi.fn(() => Promise.reject(error));
        const fixture = await setup(beforeClose, [{ provide: ErrorHandler, useValue: { handleError } }]);
        const { componentInstance } = fixture;

        componentInstance.container().close();
        await settle(fixture);
        componentInstance.container().close();
        await settle(fixture);

        expect(handleError).toHaveBeenCalledTimes(2);
        expect(handleError).toHaveBeenCalledWith(error);
        expect(beforeClose).toHaveBeenCalledTimes(2);
        expect(componentInstance.opened()).toBe(true);
    });

    it('should drop an answer that comes after the panel is destroyed', async () => {
        const answer = new Subject<boolean>();
        const fixture = await setup(() => answer);

        fixture.componentInstance.container().close();
        fixture.destroy();

        expect(answer.observed).toBe(false);

        answer.next(true);
        await new Promise((resolve) => setTimeout(resolve));
    });

    it('should not track what it reads in an effect of the caller', async () => {
        const opened = signal(true);
        const fixture = await setup(() => opened());
        const { componentInstance } = fixture;
        const run = vi.fn(() => componentInstance.container().close());

        TestBed.runInInjectionContext(() => effect(run));
        await fixture.whenStable();

        opened.set(false);
        await fixture.whenStable();

        expect(run).toHaveBeenCalledTimes(1);
    });
});
