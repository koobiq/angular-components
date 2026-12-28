import { ENTER, SPACE } from '@angular/cdk/keycodes';
import { ChangeDetectorRef, Component, type DebugElement, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { createKeyboardEvent, dispatchEvent } from '@koobiq/components/core';
import {
    KBQ_FILTER_BAR_NAME_RESOLVER,
    type KbqFilter,
    KbqFilterBar,
    KbqFilterBarModule,
    type KbqFilterBarNameResolver,
    type KbqPipe,
    KbqPipeAdd,
    type KbqPipeTemplate,
    KbqPipeTypes
} from '@koobiq/components/filter-bar';

const PIPE_TEMPLATE_ID_1 = 'TestPipeA';
const PIPE_TEMPLATE_ID_2 = 'TestPipeB';

const createPipe = (overrides: Partial<KbqPipe> = {}): KbqPipe => ({
    name: 'Test',
    id: PIPE_TEMPLATE_ID_1,
    type: KbqPipeTypes.Text,
    value: null,
    search: false,
    cleanable: false,
    removable: false,
    disabled: false,
    ...overrides
});

const createFilter = (pipes: KbqPipe[], overrides: Partial<KbqFilter> = {}): KbqFilter => ({
    name: 'TestFilter',
    readonly: false,
    disabled: false,
    changed: false,
    saved: false,
    pipes,
    ...overrides
});

@Component({
    selector: 'test-app',
    imports: [KbqFilterBarModule],
    template: `
        <kbq-filter-bar [pipeTemplates]="pipeTemplates" [(filter)]="activeFilter">
            <kbq-pipe-add [filterTemplate]="filterTemplate" />
        </kbq-filter-bar>
    `
})
class TestComponent {
    readonly changeDetectorRef = inject(ChangeDetectorRef);

    activeFilter: KbqFilter | null = null;
    filterTemplate: KbqFilter = {
        name: 'DefaultFilter',
        readonly: false,
        disabled: false,
        changed: false,
        saved: false,
        pipes: []
    };
    pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'PipeA',
            id: PIPE_TEMPLATE_ID_1,
            type: KbqPipeTypes.Text,
            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'PipeB',
            id: PIPE_TEMPLATE_ID_2,
            type: KbqPipeTypes.Text,
            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
}

describe('KbqPipeAdd', () => {
    let fixture: ComponentFixture<TestComponent>;
    let filterBarDebugElement: DebugElement;

    const originalStructuredClone = window.structuredClone;

    beforeAll(() => {
        window.structuredClone = (value) => JSON.parse(JSON.stringify(value));
    });

    afterAll(() => {
        window.structuredClone = originalStructuredClone;
    });

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqFilterBarModule, TestComponent]
        }).compileComponents();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    const getPipeAdd = (): KbqPipeAdd => {
        return fixture.debugElement.query(By.directive(KbqPipeAdd)).componentInstance;
    };

    const getFilterBar = (): KbqFilterBar => {
        return filterBarDebugElement.componentInstance;
    };

    describe('UI integration', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.detectChanges();
        });

        it('should have kbq-pipe-add class on the host', () => {
            const pipeAddDebug = fixture.debugElement.query(By.directive(KbqPipeAdd));

            expect(pipeAddDebug.nativeElement.classList).toContain('kbq-pipe-add');
        });

        it('should keep the dynamic add-button name and pass axe', async () => {
            const pipeAddDebug = fixture.debugElement.query(By.directive(KbqPipeAdd));
            const button = pipeAddDebug.nativeElement.querySelector('[kbq-select-matcher]') as HTMLButtonElement;
            const name = getFilterBar().localeConfiguration().add.tooltip;

            expect(button.getAttribute('role')).toBe('combobox');
            expect(button.getAttribute('aria-label')).toBe(name);
            await expect(pipeAddDebug.nativeElement).toHaveNoViolations();
        }, 15000);

        it('should open the template select on trigger click', () => {
            const pipeAdd = getPipeAdd();
            const pipeAddDebug = fixture.debugElement.query(By.directive(KbqPipeAdd));

            expect(pipeAdd.select().panelOpen).toBe(false);

            pipeAddDebug.query(By.css('.kbq-select')).nativeElement.click();
            fixture.detectChanges();

            expect(pipeAdd.select().panelOpen).toBe(true);
        });

        it('should render one option per pipeTemplate', async () => {
            vi.useFakeTimers();
            getPipeAdd().select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            expect(options.length).toBe(fixture.componentInstance.pipeTemplates.length);
            fixture.componentInstance.pipeTemplates.forEach((template, index) => {
                expect(options[index].textContent).toContain(template.name);
            });
        });

        it('should not warn NG0956 when the pipe templates are replaced with new objects', async () => {
            vi.useFakeTimers();

            getPipeAdd().select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                fixture.componentInstance.pipeTemplates = fixture.componentInstance.pipeTemplates.map((template) => ({
                    ...template
                }));
                fixture.detectChanges();

                expect(warn.mock.calls.some(([message]) => String(message).startsWith('NG0956'))).toBe(false);

                const options = Array.from(document.querySelectorAll<HTMLElement>('.kbq-option'), (option) =>
                    option.textContent?.trim()
                );

                expect(options).toEqual(fixture.componentInstance.pipeTemplates.map((template) => template.name));
            } finally {
                warn.mockRestore();
            }
        });
    });

    describe('addedPipes', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.detectChanges();
        });

        it('should be empty initially when no filter is set', () => {
            expect(getPipeAdd().addedPipes()).toEqual([]);
        });

        it('should update addedPipes when filter with pipes is set', () => {
            const filterBar = getFilterBar();

            filterBar.filter.set(
                createFilter([
                    createPipe({ id: PIPE_TEMPLATE_ID_1 }),
                    createPipe({ id: PIPE_TEMPLATE_ID_2 })
                ])
            );
            fixture.detectChanges();

            expect(getPipeAdd().addedPipes()).toEqual([PIPE_TEMPLATE_ID_1, PIPE_TEMPLATE_ID_2]);
        });

        it('should not update addedPipes when filter is null', () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();

            filterBar.filter.set(null);
            fixture.detectChanges();

            expect(pipeAdd.addedPipes()).toEqual([]);
        });
    });

    describe('addPipeFromTemplate', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.detectChanges();
            vi.useFakeTimers();
        });

        it('should create filter from filterTemplate when no filter exists', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();

            expect(filterBar.filter()).toBeNull();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(filterBar.filter()).not.toBeNull();
            expect(filterBar.filter()!.name).toBe('DefaultFilter');
        });

        it('should push pipe into filter.pipes', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(filterBar.filter()!.pipes.length).toBe(1);
            expect(filterBar.filter()!.pipes[0].id).toBe(PIPE_TEMPLATE_ID_1);
        });

        it('should set filter.changed to true', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(filterBar.filter()!.changed).toBe(true);
        });

        it('should strip values and valueTemplate from added pipe', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const addedPipe = filterBar.filter()!.pipes[0];

            expect((addedPipe as any).values).toBeUndefined();
            expect((addedPipe as any).valueTemplate).toBeUndefined();
        });

        it('should set openOnAdd: true on added pipe', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(filterBar.filter()!.pipes[0].openOnAdd).toBe(true);
        });

        it('should emit onAddPipe event with the template value', async () => {
            const pipeAdd = getPipeAdd();
            const spy = vi.fn();

            pipeAdd.onAddPipe.subscribe(spy);

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(spy).toHaveBeenCalledWith(expect.objectContaining({ id: PIPE_TEMPLATE_ID_1 }));
        });

        it('should emit filterBar.filterChange', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();
            const spy = vi.fn();

            filterBar.filter.subscribe(spy);

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(spy).toHaveBeenCalled();
        });

        it('should close the select after adding a pipe', async () => {
            const pipeAdd = getPipeAdd();
            const closeSpy = vi.spyOn(pipeAdd.select(), 'close');

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(closeSpy).toHaveBeenCalled();
        });

        it('should derive from the existing filter when one is already set', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();
            const existingFilter = createFilter([]);

            filterBar.filter.set(existingFilter);
            fixture.detectChanges();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Immutable add: a new filter reference derived from the existing one — its data is reused
            // (name kept, not the empty pipe-add default template) with the new pipe appended.
            expect(filterBar.filter()).not.toBe(existingFilter);
            expect(filterBar.filter()!.name).toBe(existingFilter.name);
            expect(filterBar.filter()!.pipes.length).toBe(1);
        });

        it('should announce the added pipe in the visually-hidden live region (WCAG 4.1.3)', async () => {
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const liveRegion = fixture.debugElement
                .query(By.directive(KbqPipeAdd))
                .query(By.css('[aria-live="polite"]'));

            // Default (ru-RU) locale message with the added template's name interpolated.
            expect(liveRegion.nativeElement.textContent.trim()).toBe('Фильтр «PipeA» добавлен');
        });

        it('should clear the live region before re-announcing so identical messages re-trigger AT', async () => {
            const pipeAdd = getPipeAdd();
            const liveText = () =>
                fixture.debugElement
                    .query(By.directive(KbqPipeAdd))
                    .query(By.css('[aria-live="polite"]'))
                    .nativeElement.textContent.trim();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            (document.querySelectorAll('.kbq-option')[0] as HTMLElement).click();

            // The region is cleared synchronously on add ...
            fixture.detectChanges();
            expect(liveText()).toBe('');

            // ... then re-filled on the next macrotask, so even an identical consecutive message changes the
            // text node and is re-announced (a plain same-string signal `set` would be a no-op AT never sees).
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
            expect(liveText()).toBe('Фильтр «PipeA» добавлен');
        });

        it('should call filterBar.openPipe.next when option is already selected', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();
            const openPipeSpy = vi.spyOn(filterBar.openPipe, 'next');

            // First click — add the pipe
            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            let options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Second click — option is now selected, should trigger openPipe
            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            options = document.querySelectorAll('.kbq-option');
            openPipeSpy.mockClear();

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(openPipeSpy).toHaveBeenCalledWith(PIPE_TEMPLATE_ID_1);
            expect(filterBar.openPipe.value).toBeNull();
        });

        it('should NOT add a duplicate pipe when option is already selected', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();

            // First click — add the pipe
            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            let options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(filterBar.filter()!.pipes.length).toBe(1);

            // Second click — should NOT add another pipe
            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(filterBar.filter()!.pipes.length).toBe(1);
        });

        it('should keep the added template marked when a template update reorders the templates', async () => {
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            (document.querySelectorAll('.kbq-option')[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[1] },
                { ...fixture.componentInstance.pipeTemplates[0] }
            ];
            fixture.detectChanges();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll<HTMLElement>('.kbq-option');

            expect(options[0].classList).not.toContain('kbq-selected');
            expect(options[1].classList).toContain('kbq-selected');
        });
    });

    describe('keyboard (Enter/Space)', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.detectChanges();
            vi.useFakeTimers();
        });

        const pressEnterOnFirstOption = () => {
            const option = document.querySelectorAll('.kbq-option')[0] as HTMLElement;

            dispatchEvent(option, createKeyboardEvent('keydown', ENTER, undefined, 'Enter'));
        };

        const pressSpaceOnFirstOption = () => {
            const option = document.querySelectorAll('.kbq-option')[0] as HTMLElement;

            dispatchEvent(option, createKeyboardEvent('keydown', SPACE, undefined, ' '));
        };

        it('should add a pipe when Enter is pressed on a template option', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            pressEnterOnFirstOption();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(filterBar.filter()!.pipes.length).toBe(1);
            expect(filterBar.filter()!.pipes[0].id).toBe(PIPE_TEMPLATE_ID_1);
        });

        it('should add a pipe when Space is pressed on a template option', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            pressSpaceOnFirstOption();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(filterBar.filter()!.pipes.length).toBe(1);
            expect(filterBar.filter()!.pipes[0].id).toBe(PIPE_TEMPLATE_ID_1);
        });

        it('should emit onAddPipe when Enter is pressed on a template option', async () => {
            const pipeAdd = getPipeAdd();
            const spy = vi.fn();

            pipeAdd.onAddPipe.subscribe(spy);

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            pressEnterOnFirstOption();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(spy).toHaveBeenCalledWith(expect.objectContaining({ id: PIPE_TEMPLATE_ID_1 }));
        });

        it('should call filterBar.openPipe.next when Enter is pressed on an already-added option', async () => {
            const filterBar = getFilterBar();
            const pipeAdd = getPipeAdd();
            const openPipeSpy = vi.spyOn(filterBar.openPipe, 'next');

            // First Enter — add the pipe
            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            pressEnterOnFirstOption();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Second Enter — option is now selected, should trigger openPipe
            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            openPipeSpy.mockClear();

            pressEnterOnFirstOption();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(openPipeSpy).toHaveBeenCalledWith(PIPE_TEMPLATE_ID_1);
        });
    });

    describe('compareWith', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.detectChanges();
        });

        it('should return true when getId(o1) equals o2', () => {
            const pipeAdd = getPipeAdd();

            expect(pipeAdd.compareWith({ id: PIPE_TEMPLATE_ID_1 } as KbqPipe, PIPE_TEMPLATE_ID_1)).toBe(true);
        });

        it('should return false when ids differ', () => {
            const pipeAdd = getPipeAdd();

            expect(pipeAdd.compareWith({ id: PIPE_TEMPLATE_ID_1 } as KbqPipe, PIPE_TEMPLATE_ID_2)).toBe(false);
        });
    });

    describe('name resolution', () => {
        let translations: ReturnType<typeof signal<Record<string, string>>>;
        let resolver: ReturnType<typeof vi.fn<KbqFilterBarNameResolver>>;

        beforeEach(() => {
            translations = signal({ 'filters.pipeA': 'Translated PipeA', 'filters.pipeB': 'PipeB label' });
            resolver = vi.fn(({ key, fallback }: { key: string; fallback: string }) => translations()[key] ?? fallback);

            TestBed.overrideProvider(KBQ_FILTER_BAR_NAME_RESOLVER, { useValue: resolver });
            TestBed.compileComponents();

            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));

            // Give templates nameKey
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'PipeA',
                    nameKey: 'filters.pipeA',
                    id: PIPE_TEMPLATE_ID_1,
                    type: KbqPipeTypes.Text,
                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'PipeB',
                    nameKey: 'filters.pipeB',
                    id: PIPE_TEMPLATE_ID_2,
                    type: KbqPipeTypes.Text,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.detectChanges();
            vi.useFakeTimers();
        });

        it('should use kind pipe-template for menu options', async () => {
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            expect(options[0].textContent).toContain('Translated PipeA');
            expect(options[1].textContent).toContain('PipeB label');

            // Verify the context has kind 'pipe-template' with pipe === source === template
            expect(resolver).toHaveBeenCalledWith(
                expect.objectContaining({ kind: 'pipe-template', key: 'filters.pipeA' })
            );
        });

        it('should capture resolved name at click time in the live announcement', async () => {
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const liveRegion = fixture.debugElement
                .query(By.directive(KbqPipeAdd))
                .query(By.css('[aria-live="polite"]'));

            expect(liveRegion.nativeElement.textContent.trim()).toBe('Фильтр «Translated PipeA» добавлен');
        });

        it('should not re-announce on a later locale change alone', async () => {
            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            (document.querySelectorAll('.kbq-option')[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Clear spies after the initial add
            const liveRegion = fixture.debugElement
                .query(By.directive(KbqPipeAdd))
                .query(By.css('[aria-live="polite"]'));
            const textAfterAdd = liveRegion.nativeElement.textContent.trim();

            // Now change translation only
            translations.set({ 'filters.pipeA': 'Новый PipeA', 'filters.pipeB': 'PipeB label' });
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // The announcement should NOT change because locale changes alone produce no announcement
            expect(liveRegion.nativeElement.textContent.trim()).toBe(textAfterAdd);
        });

        it('should fall back to the template name when it has no nameKey', async () => {
            resolver.mockImplementation(() => 'TRANSLATED');

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Plain pipe',
                    id: PIPE_TEMPLATE_ID_1,
                    type: KbqPipeTypes.Text,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.detectChanges();

            const pipeAdd = getPipeAdd();

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            expect(options[0].textContent).toContain('Plain pipe');
        });
    });
});
