import { FocusMonitor } from '@angular/cdk/a11y';
import {
    ChangeDetectorRef,
    Component,
    type DebugElement,
    inject,
    signal,
    type TemplateRef,
    viewChild
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
    type KbqFilter,
    KbqFilterBar,
    KbqFilterBarModule,
    type KbqFilterBarNameResolver,
    kbqFilterBarNameResolverProvider,
    type KbqPipe,
    type KbqPipeTemplate,
    KbqPipeTypes,
    type KbqSelectValue
} from '@koobiq/components/filter-bar';
import { KbqBasePipe } from './base-pipe';
import { KbqPipeMultiSelectComponent } from './pipe-multi-select';
import { registerNoOptionsTests } from './pipe-no-options.spec-helper';
import { registerPipeStatesTests } from './pipe-states.spec-helper';

const SELECT_VALUES = [
    { id: 1, name: 'Option 1', value: 'value1' },
    { id: 2, name: 'Option 2', value: 'value2' },
    { id: 3, name: 'Option 3', value: 'value3' },
    { id: 4, name: 'Option 4', value: 'value4' },
    { id: 5, name: 'Option 5', value: 'value5' }
];

const ALL_VALUES = [...SELECT_VALUES];

const PIPE_TEMPLATE_ID = 'TestMultiSelect';

const createPipe = (overrides: Partial<KbqPipe>): KbqPipe => ({
    name: 'test',
    id: PIPE_TEMPLATE_ID,
    type: KbqPipeTypes.MultiSelect,
    value: null,
    search: true,
    cleanable: false,
    removable: false,
    disabled: false,
    ...overrides
});

const createFilter = (pipes: KbqPipe[]): KbqFilter => ({
    name: 'TestFilter',
    readonly: false,
    disabled: false,
    changed: false,
    saved: false,
    pipes
});

@Component({
    selector: 'test-app',
    imports: [KbqFilterBarModule],
    template: `
        <kbq-filter-bar
            [pipeTemplates]="pipeTemplates"
            [selectedAllEqualsSelectedNothing]="selectedAllEqualsSelectedNothing"
            [(filter)]="activeFilter"
        >
            @for (pipe of activeFilter?.pipes; track pipe) {
                <ng-container *kbqPipe="pipe" />
            }
            <kbq-pipe-add />
            <kbq-filter-reset />
        </kbq-filter-bar>

        <ng-template #optionTemplate let-option="option">custom {{ option.name }}</ng-template>
    `
})
class TestComponent {
    readonly changeDetectorRef = inject(ChangeDetectorRef);

    readonly optionTemplate = viewChild.required<TemplateRef<any>>('optionTemplate');

    selectedAllEqualsSelectedNothing = true;
    activeFilter: KbqFilter | null = null;
    pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'MultiSelect',
            id: PIPE_TEMPLATE_ID,
            type: KbqPipeTypes.MultiSelect,
            values: SELECT_VALUES,
            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
}

describe('KbqPipeMultiSelectComponent', () => {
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
        })
            .overrideComponent(KbqPipeMultiSelectComponent, {
                set: {
                    providers: [{ provide: KbqBasePipe, useExisting: KbqPipeMultiSelectComponent }]
                }
            })
            .compileComponents();
    });

    afterEach(() => vi.useRealTimers());

    const getPipeComponent = (index: number = 0): KbqPipeMultiSelectComponent => {
        const pipes = fixture.debugElement.queryAll(By.css('kbq-pipe-multi-select'));

        return pipes[index].componentInstance;
    };

    const getFilterBar = (): KbqFilterBar => {
        return filterBarDebugElement.componentInstance;
    };

    const openSelect = (index: number = 0) => {
        const pipe = getPipeComponent(index);

        pipe.select().open();
        fixture.detectChanges();
    };

    registerPipeStatesTests({
        label: 'MultiSelect',
        pipeClass: 'kbq-pipe__multiselect',
        createPipe,
        createFilter,
        nonEmptyValue: () => [SELECT_VALUES[0]],
        createContext: () => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));

            return { fixture, filterBar: filterBarDebugElement };
        }
    });

    registerNoOptionsTests({
        pipeSelector: 'kbq-pipe-multi-select',
        createPipe,
        createFilter,
        createTemplate: (overrides) => ({
            name: 'MultiSelect',
            id: PIPE_TEMPLATE_ID,
            type: KbqPipeTypes.MultiSelect,
            values: SELECT_VALUES,
            cleanable: false,
            removable: false,
            disabled: false,
            ...overrides
        }),
        values: SELECT_VALUES,
        createFixture: () => TestBed.createComponent(TestComponent)
    });

    describe('isEmpty', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should be empty when value is null', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: null })
            ]);
            fixture.detectChanges();

            expect(getPipeComponent().isEmpty).toBe(true);
        });

        it('should be empty when value is empty array', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [] })
            ]);
            fixture.detectChanges();

            expect(getPipeComponent().isEmpty).toBe(true);
        });

        it('should not be empty when value has items', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0]] })
            ]);
            fixture.detectChanges();

            expect(getPipeComponent().isEmpty).toBe(false);
        });

        it('should be empty when selectedAllEqualsSelectedNothing and all options selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.selectedAllEqualsSelectedNothing = true;
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ALL_VALUES, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.allOptionsSelected).toBe(true);
            expect(component.isEmpty).toBe(true);
        });
    });

    describe('selected getter', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should return internalSelected when selectedAllEqualsSelectedNothing is true', () => {
            fixture.componentInstance.selectedAllEqualsSelectedNothing = true;
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0], SELECT_VALUES[1]] })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.selected).toEqual([SELECT_VALUES[0], SELECT_VALUES[1]]);
        });

        it('should return data.value when selectedAllEqualsSelectedNothing is false', () => {
            fixture.componentInstance.selectedAllEqualsSelectedNothing = false;
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0]], selectedAllEqualsSelectedNothing: false })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.selected).toEqual([SELECT_VALUES[0]]);
        });
    });

    describe('checkboxState', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should return unchecked when no options selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(getPipeComponent().checkboxState).toBe('unchecked');
        });

        it('should return checked when all options selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ALL_VALUES, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.allOptionsSelected).toBe(true);
            expect(component.checkboxState).toBe('checked');
        });

        it('should return indeterminate when some options selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0]], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.select().selectionModel!.selected.length).toBeGreaterThan(0);
            expect(component.allOptionsSelected).toBe(false);
            expect(component.checkboxState).toBe('indeterminate');
        });
    });

    describe('select all row semantics', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        const openWith = async (value: KbqSelectValue[]) => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        const getPanel = () => document.querySelector<HTMLElement>('.kbq-pipe-multiselect__panel')!;

        const getSelectAllRow = () => getPanel().querySelector<HTMLElement>('kbq-option')!;

        it.each([
            { state: 'unchecked', value: [], ariaChecked: 'false' },
            { state: 'indeterminate', value: [SELECT_VALUES[0]], ariaChecked: 'mixed' },
            { state: 'checked', value: ALL_VALUES, ariaChecked: 'true' }
        ])('should report the $state state through aria-checked', async ({ value, ariaChecked }) => {
            await openWith(value);

            expect(getSelectAllRow().getAttribute('aria-checked')).toBe(ariaChecked);
        });

        it('should hide its checkbox from assistive tech', async () => {
            await openWith([]);

            expect(getSelectAllRow().querySelector('kbq-pseudo-checkbox')!.getAttribute('aria-hidden')).toBe('true');
        });

        it('should have no axe violations in the open panel', async () => {
            await openWith([SELECT_VALUES[0]]);
            // axe-core runs its checks on timers.
            vi.useRealTimers();

            await expect(getPanel()).toHaveNoViolations();
        }, 15_000);
    });

    describe('selectAllCounter', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should not render the counter when the flag is absent', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(document.querySelector('.kbq-pipe-select-all__counter')).toBeNull();
        });

        it('should render the counter with the total number of options', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true, selectAllCounter: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(
                document
                    .querySelector('.kbq-pipe-multiselect__panel .kbq-pipe-select-all__counter')!
                    .textContent!.trim()
            ).toBe('5');
        });

        it('should count only the options matching the search', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true, selectAllCounter: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            getPipeComponent().searchControl.setValue('Option 1');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(
                document
                    .querySelector('.kbq-pipe-multiselect__panel .kbq-pipe-select-all__counter')!
                    .textContent!.trim()
            ).toBe('1');
        });

        it('should hide the select-all row when the search matches nothing', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true, selectAllCounter: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            getPipeComponent().searchControl.setValue('zzz');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(
                document.querySelector('.kbq-pipe-multiselect__panel kbq-option .kbq-pipe-select-all__counter')
            ).toBeNull();
            expect(document.querySelectorAll('.kbq-pipe-multiselect__panel kbq-option').length).toBe(0);
        });

        it('should not count the locked values', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], lockedValues: [SELECT_VALUES[0], SELECT_VALUES[1]] }
            ];
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true, selectAllCounter: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(
                document
                    .querySelector('.kbq-pipe-multiselect__panel .kbq-pipe-select-all__counter')!
                    .textContent!.trim()
            ).toBe('3');
        });
    });

    describe('onSelect', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should emit onChangePipe event on selection', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0]] })
            ]);
            fixture.detectChanges();

            const filterBar = getFilterBar();
            const spy = vi.fn();

            filterBar.onChangePipe.subscribe(spy);

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const options = document.querySelectorAll('.kbq-option');

            expect(options.length).toBeGreaterThan(0);

            (options[0] as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(spy).toHaveBeenCalled();
        });

        it('should set data.value to empty array when all selected and selectedAllEqualsSelectedNothing', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.selectedAllEqualsSelectedNothing = true;
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ALL_VALUES })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.allOptionsSelected).toBe(true);
            expect(component.selectedAllEqualsSelectedNothing).toBe(true);
            component.onSelect([...ALL_VALUES]);
            await vi.runOnlyPendingTimersAsync();
            expect(component.data.value).toEqual([]);
        });
    });

    describe('toggleSelectionAll', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should select all options when none selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectionAll();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.select().selectionModel!.selected.length).toBeGreaterThan(0);
        });

        it('should deselect all options when all selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ALL_VALUES, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.allOptionsSelected).toBe(true);
            component.toggleSelectionAll();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.select().selectionModel!.selected.length).toBe(0);
        });

        it('should set data.value to empty when selectedAllEqualsSelectedNothing and all toggled on', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.selectedAllEqualsSelectedNothing = true;
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectionAll();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.allOptionsSelected).toBe(true);
            expect(component.selectedAllEqualsSelectedNothing).toBe(true);
            expect(component.data.value).toEqual([]);
        });
    });

    describe('toggleSelectionAllByEnterKey', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should call toggleSelectionAll when activeItemIndex is 0 and selectAll is true', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();
            const toggleSpy = vi.spyOn(component, 'toggleSelectionAll');

            component.select().keyManager.setActiveItem(0);

            component.toggleSelectionAllByEnterKey();

            expect(toggleSpy).toHaveBeenCalled();
        });

        it('should not call toggleSelectionAll when selectAll is false', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: false })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();
            const toggleSpy = vi.spyOn(component, 'toggleSelectionAll');

            component.toggleSelectionAllByEnterKey();

            expect(toggleSpy).not.toHaveBeenCalled();
        });
    });

    describe('onClear', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should set value to empty array', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0], SELECT_VALUES[1]] })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            component.onClear();

            expect(component.data.value).toEqual([]);
        });

        it('should emit onClearPipe event', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0]] })
            ]);
            fixture.detectChanges();

            const filterBar = getFilterBar();
            const spy = vi.fn();

            filterBar.onClearPipe.subscribe(spy);

            getPipeComponent().onClear();

            expect(spy).toHaveBeenCalled();
        });

        it('should emit onChangePipe event', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0]] })
            ]);
            fixture.detectChanges();

            const filterBar = getFilterBar();
            const spy = vi.fn();

            filterBar.onChangePipe.subscribe(spy);

            getPipeComponent().onClear();

            expect(spy).toHaveBeenCalled();
        });
    });

    describe('onClose', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should update internalSelected on close when all options selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.selectedAllEqualsSelectedNothing = true;
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0]], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            // Select every option. Under selectedAllEqualsSelectedNothing this collapses data.value
            // to [], while internalSelected still holds the previously committed value (stale).
            component.toggleSelectionAll();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.allOptionsSelected).toBe(true);
            expect(component.data.value).toEqual([]);
            // internalSelected is not refreshed during selection, so `selected` is still the old value.
            expect(component.selected).toEqual([SELECT_VALUES[0]]);

            // onClose refreshes internalSelected from the current data.value.
            component.onClose();
            await vi.runOnlyPendingTimersAsync();

            expect(component.selected).toEqual([]);
        });

        it('should restore focus to the trigger button on close', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [] })
            ]);
            fixture.detectChanges();

            const focusViaSpy = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');

            getPipeComponent().onClose();
            await vi.runOnlyPendingTimersAsync();

            expect(focusViaSpy).toHaveBeenCalledWith(expect.any(HTMLButtonElement), expect.anything());
        });
    });

    describe('open', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should call select.open()', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [] })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();
            const openSpy = vi.spyOn(component.select(), 'open');

            component.open();

            expect(openSpy).toHaveBeenCalled();
        });
    });

    describe('compareByValue', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [] })
            ]);
            fixture.detectChanges();
        });

        it('should return true when both items have same id', () => {
            const component = getPipeComponent();

            expect(component.compareByValue({ id: 1 }, { id: 1 })).toBe(true);
        });

        it('should return false when items have different ids', () => {
            const component = getPipeComponent();

            expect(component.compareByValue({ id: 1 }, { id: 2 })).toBe(false);
        });

        it('should return false when the first argument is null', () => {
            const component = getPipeComponent();

            expect(component.compareByValue(null, { id: 1 })).toBe(false);
        });

        it('should return false when the second argument is null', () => {
            const component = getPipeComponent();

            expect(component.compareByValue({ id: 1 }, null)).toBe(false);
        });

        it('should return false when both arguments are null', () => {
            const component = getPipeComponent();

            expect(component.compareByValue(null, null)).toBe(false);
        });
    });

    describe('compareWith forwarding', () => {
        const customCompare = (o1: KbqSelectValue | null | undefined, o2: KbqSelectValue | null | undefined): boolean =>
            o1?.value === o2?.value;

        // Options without `id`, used to force reliance on the custom `value`-based comparator (see the
        // 'should match selected values' test below for why).
        const idlessValues: KbqSelectValue[] = [
            { name: 'Option 1', value: 'value1' },
            { name: 'Option 2', value: 'value2' },
            { name: 'Option 3', value: 'value3' }
        ];

        const setTemplate = (values: KbqSelectValue[]) => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values,
                    compareWith: customCompare,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
        };

        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should forward a custom compareWith from the pipe template to the inner select', () => {
            setTemplate(SELECT_VALUES);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            expect(getPipeComponent().select().compareWith()).toBe(customCompare);
        });

        it('should use the default id comparator when the template omits compareWith', () => {
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.select().compareWith()).toBe(component.compareByValue);
        });

        it('should clear a previously set compareWith when a later template update omits it', () => {
            setTemplate(SELECT_VALUES);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            expect(getPipeComponent().select().compareWith()).toBe(customCompare);

            // A follow-up pipeTemplates update for the same pipe id that omits compareWith (e.g. new
            // id-based values) must fall back to the default comparator, not keep forwarding the stale one.
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: SELECT_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.select().compareWith()).toBe(component.compareByValue);
        });

        it('should forward compareWith from a later template update even when it omits values', () => {
            // First render with an id-based template (no compareWith) → default comparator.
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: SELECT_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            expect(getPipeComponent().select().compareWith()).toBe(getPipeComponent().compareByValue);

            // A follow-up update for the same pipe id that supplies `compareWith` without re-sending
            // `values` must still forward the comparator — it is synced independently of `values`.
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    compareWith: customCompare,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.detectChanges();

            expect(getPipeComponent().select().compareWith()).toBe(customCompare);
        });

        it('should match selected values in the panel using the custom comparator', async () => {
            vi.useFakeTimers();

            setTemplate(idlessValues);
            // The two selected values are distinct objects equal to the second and third options only by
            // `value`. Each selected item is resolved independently via `getCorrespondOption`/`.find`, so
            // selecting more than one id-less item catches misattribution between items — under the
            // default id comparator every id-less option compares equal and only the first ('Option 1')
            // would ever be picked, so asserting both 'Option 2' and 'Option 3' are highlighted is what
            // proves the custom `value` comparator is applied per item.
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({
                    name: 'test',
                    value: [
                        { name: 'Option 2', value: 'value2' },
                        { name: 'Option 3', value: 'value3' }
                    ]
                })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const selectedText = Array.from(document.querySelectorAll('.kbq-option.kbq-selected')).map((el) =>
                el.textContent?.trim()
            );

            expect(selectedText).toEqual(['Option 2', 'Option 3']);
        });
    });

    describe('panelMaxHeight forwarding', () => {
        // JSDOM computes no layout, so the inline custom property on the panel is the observable
        // contract here; that it resolves to an actual height is covered by the filter-bar Playwright
        // specs, which read the computed `max-height` of `__content`.
        const readPanelMaxHeightToken = (): string => {
            const panel = document.querySelector<HTMLElement>('.kbq-pipe-multiselect__panel')!;

            return panel.style.getPropertyValue('--kbq-select-panel-size-max-height');
        };

        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should forward panelMaxHeight from the pipe template to the panel', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: SELECT_VALUES,
                    panelMaxHeight: 300,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(readPanelMaxHeightToken()).toBe('300px');
        });

        it('should leave the token unset when the template omits panelMaxHeight', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // No inline custom property at all, so the select-family default of 256px applies.
            expect(readPanelMaxHeightToken()).toBe('');
        });
    });

    describe('caption', () => {
        const CAPTIONED: KbqSelectValue = {
            id: 10,
            name: 'Threat type',
            value: 'threat',
            caption: 'category.generic'
        };

        const setTemplate = (values: KbqSelectValue[], valueTemplate?: TemplateRef<any>, lockedValues?: unknown[]) => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values,
                    valueTemplate,
                    lockedValues,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
        };

        const getOptions = () => Array.from(document.querySelectorAll<HTMLElement>('.kbq-option'));

        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should render the caption as a second line', async () => {
            vi.useFakeTimers();

            setTemplate([CAPTIONED]);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getOptions()[0].querySelector('.kbq-option-caption')!.textContent!.trim()).toBe('category.generic');
        });

        it('should highlight the name and caption matched by the search', async () => {
            vi.useFakeTimers();

            setTemplate([CAPTIONED]);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            getPipeComponent().searchControl.setValue('generic');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const option = getOptions()[0];

            expect(option.querySelector('.kbq-option-caption mark.kbq-highlight-background')!.textContent).toBe(
                'generic'
            );

            getPipeComponent().searchControl.setValue('Threat');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(
                option.querySelector('div:not(.kbq-option-caption) mark.kbq-highlight-background')!.textContent
            ).toBe('Threat');
        });

        it('should highlight every search token and fold diacritics', async () => {
            vi.useFakeTimers();

            setTemplate([CAPTIONED, { id: 11, name: 'Café', value: 'cafe', caption: 'category.café' }]);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Two tokens matched across different fields of the same option.
            getPipeComponent().searchControl.setValue('Threat generic');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const option = getOptions()[0];

            expect(
                option.querySelector('div:not(.kbq-option-caption) mark.kbq-highlight-background')!.textContent
            ).toBe('Threat');
            expect(option.querySelector('.kbq-option-caption mark.kbq-highlight-background')!.textContent).toBe(
                'generic'
            );

            getPipeComponent().searchControl.setValue('cafe');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const cafe = getOptions()[0];

            expect(cafe.querySelector('div:not(.kbq-option-caption) mark.kbq-highlight-background')!.textContent).toBe(
                'Café'
            );
        });

        it('should leave an option without a caption as a bare text node', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const option = getOptions()[0];

            // A nested block box would cost the name its ellipsis: `text-overflow` does not reach it.
            expect(option.querySelector('.kbq-option-caption')).toBeNull();
            expect(option.querySelector('.kbq-option-text')!.children.length).toBe(0);
            expect(option.textContent!.trim()).toBe(SELECT_VALUES[0].name);
        });

        it('should keep the caption out of the trigger', async () => {
            vi.useFakeTimers();

            setTemplate([CAPTIONED]);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [CAPTIONED] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Without `viewValue` the option would derive it from `textContent` and glue the two lines.
            expect(getPipeComponent().select().triggerValue).toBe('Threat type');
            expect(fixture.nativeElement.querySelector('.kbq-pipe__value').textContent.trim()).toBe('Threat type');
        });

        it('should let a valueTemplate own the option and its view value', async () => {
            vi.useFakeTimers();

            setTemplate([CAPTIONED], fixture.componentInstance.optionTemplate());
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [CAPTIONED] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getOptions()[0].querySelector('.kbq-option-caption')).toBeNull();
            expect(getPipeComponent().select().triggerValue).toBe('custom Threat type');
        });

        it('should keep a locked captioned option disabled', async () => {
            vi.useFakeTimers();

            setTemplate([CAPTIONED], undefined, [CAPTIONED]);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [CAPTIONED] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // The caption markup must not have displaced `[disabled]="isLocked(item)"`.
            const option = getOptions()[0];

            expect(option.querySelector('.kbq-option-caption')).not.toBeNull();
            expect(option.getAttribute('aria-disabled')).toBe('true');
        });
    });

    describe('multilineOptions', () => {
        const setTemplate = (multilineOptions?: boolean) => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: SELECT_VALUES,
                    multilineOptions,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
        };

        // JSDOM applies no stylesheets: the class is the contract here, its effect is a Playwright spec.
        const panelHasMultilineClass = (): boolean =>
            document
                .querySelector<HTMLElement>('.kbq-pipe-multiselect__panel')!
                .classList.contains('kbq-pipe-multiselect__panel_multiline');

        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should add the modifier to the panel when the template sets it', async () => {
            vi.useFakeTimers();

            setTemplate(true);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(panelHasMultilineClass()).toBe(true);
        });

        it('should leave the panel unmodified when the template omits it', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(panelHasMultilineClass()).toBe(false);
        });

        it('should clear the modifier when a later template update omits it', async () => {
            vi.useFakeTimers();

            setTemplate(true);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(panelHasMultilineClass()).toBe(true);

            // Synced independently of `values`, same as `compareWith` and `panelMaxHeight`.
            setTemplate();
            fixture.detectChanges();

            expect(panelHasMultilineClass()).toBe(false);
        });

        it('should apply a later template update that omits values', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(panelHasMultilineClass()).toBe(false);

            // Synced in the `if (template)` block, so a template with no option list still switches it.
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    multilineOptions: true,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.detectChanges();

            expect(panelHasMultilineClass()).toBe(true);
        });
    });

    describe('selectAllHandler', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should prevent default and toggle selection all', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();
            const toggleSpy = vi.spyOn(component, 'toggleSelectionAll');
            const event = new KeyboardEvent('keydown');
            const preventSpy = vi.spyOn(event, 'preventDefault');

            component.selectAllHandler(event);

            expect(preventSpy).toHaveBeenCalled();
            expect(toggleSpy).toHaveBeenCalled();
        });
    });

    describe('select all without options', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));

            fixture.componentInstance.pipeTemplates = [{ ...fixture.componentInstance.pipeTemplates[0], values: [] }];
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: null, selectAll: true })
            ]);
            fixture.detectChanges();
        });

        it('should not render the "select all" row', async () => {
            vi.useFakeTimers();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(document.querySelector('.kbq-select-no-options')).not.toBeNull();
            expect(document.querySelectorAll('.kbq-option').length).toBe(0);
        });

        it('should keep the value and emit nothing on Ctrl+A', async () => {
            vi.useFakeTimers();

            const changeSpy = vi.fn();

            getFilterBar().onChangePipe.subscribe(changeSpy);
            openSelect();
            await vi.runOnlyPendingTimersAsync();

            getPipeComponent().selectAllHandler(new KeyboardEvent('keydown'));
            await vi.runOnlyPendingTimersAsync();

            expect(getPipeComponent().data.value).toBeNull();
            expect(changeSpy).not.toHaveBeenCalled();
        });
    });

    describe('searchControl', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should filter options by search text', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], search: true })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            component.searchControl.setValue('Option 1');
            await vi.runOnlyPendingTimersAsync();

            expect(component.filteredOptions().length).toBe(1);
            expect(component.filteredOptions()[0].name).toBe('Option 1');
        });

        it('should return all options when search is empty', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], search: true })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            component.searchControl.setValue('Option 1');
            await vi.runOnlyPendingTimersAsync();
            component.searchControl.setValue('');
            await vi.runOnlyPendingTimersAsync();

            expect(component.filteredOptions().length).toBe(SELECT_VALUES.length);
        });

        describe('by caption', () => {
            const CAPTIONED: KbqSelectValue[] = [
                { id: 1, name: 'Threat type', value: 'threat', caption: 'category.generic' },
                { id: 2, name: 'Action', value: 'action', caption: 'audit' },
                // No caption at all: the predicate must skip it rather than throw.
                { id: 3, name: 'Plain', value: 'plain' }
            ];

            const search = async (query: string): Promise<KbqSelectValue[]> => {
                fixture.componentInstance.pipeTemplates = [
                    {
                        name: 'MultiSelect',
                        id: PIPE_TEMPLATE_ID,
                        type: KbqPipeTypes.MultiSelect,
                        values: CAPTIONED,
                        cleanable: false,
                        removable: false,
                        disabled: false
                    }
                ];
                fixture.componentInstance.activeFilter = createFilter([
                    createPipe({ name: 'test', value: [], search: true })
                ]);
                fixture.detectChanges();

                const component = getPipeComponent();

                component.searchControl.setValue(query);
                await vi.runOnlyPendingTimersAsync();

                return component.filteredOptions();
            };

            it('should match an option whose caption contains the query', async () => {
                vi.useFakeTimers();

                expect((await search('category')).map((item) => item.name)).toEqual(['Threat type']);
            });

            it('should match the caption case-insensitively', async () => {
                vi.useFakeTimers();

                expect((await search('AUDIT')).map((item) => item.name)).toEqual(['Action']);
            });
        });
    });

    describe('template updates', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should not warn NG0956 when a template update recreates the option objects', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                fixture.componentInstance.pipeTemplates = [
                    {
                        ...fixture.componentInstance.pipeTemplates[0],
                        values: SELECT_VALUES.map((value) => ({ ...value }))
                    }
                ];
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(warn.mock.calls.some(([message]) => String(message).startsWith('NG0956'))).toBe(false);

                const options = Array.from(
                    document.querySelectorAll<HTMLElement>('.kbq-pipe-multiselect__panel kbq-option'),
                    (option) => option.textContent?.trim()
                );

                expect(options).toEqual(SELECT_VALUES.map((value) => value.name));
            } finally {
                warn.mockRestore();
            }
        });

        it('should keep the selected checks with their options when search swaps the list for another of the same length', async () => {
            vi.useFakeTimers();

            const values: KbqSelectValue[] = [
                { id: 1, name: 'Apple', value: 'apple' },
                { id: 2, name: 'Apricot', value: 'apricot' },
                { id: 3, name: 'Banana', value: 'banana' },
                { id: 4, name: 'Berry', value: 'berry' }
            ];

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], values }
            ];
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [values[3]], search: true })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            openSelect();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const selectedNames = () =>
                Array.from(
                    document.querySelectorAll<HTMLElement>('.kbq-pipe-multiselect__panel kbq-option.kbq-selected')
                ).map((option) => option.textContent?.trim());

            expect(selectedNames()).toEqual(['Berry']);

            component.searchControl.setValue('ap');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(selectedNames()).toEqual([]);

            component.searchControl.setValue('b');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(selectedNames()).toEqual(['Berry']);
        });
    });

    describe('allVisibleOptionsSelected', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should return true when all visible options are selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ALL_VALUES, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.allOptionsSelected).toBe(true);
            expect(component.allVisibleOptionsSelected).toBe(true);
        });

        it('should return false when some visible options are not selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0]], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.allOptionsSelected).toBe(false);
            expect(component.allVisibleOptionsSelected).toBe(false);
        });
    });

    describe('allOptionsSelected', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should return true when all options selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ALL_VALUES, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.allOptionsSelected).toBe(true);
        });

        it('should return false when not all options selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0]], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.allOptionsSelected).toBe(false);
        });
    });

    describe('lockedValues', () => {
        const LOCKED = SELECT_VALUES[0];

        const setLockedTemplate = (lockedValues: unknown[]) => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: SELECT_VALUES,
                    lockedValues,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
        };

        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            setLockedTemplate([LOCKED]);
        });

        it('should render the locked option as disabled and selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [LOCKED] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const locked = getPipeComponent()
                .options()
                .find((option) => option.value?.id === LOCKED.id)!;

            expect(locked.disabled).toBe(true);
            expect(locked.selected).toBe(true);
        });

        it('should not change the value when the locked option is clicked', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [LOCKED] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component
                .options()
                .find((option) => option.value?.id === LOCKED.id)!
                .selectViaInteraction();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.data.value).toEqual([LOCKED]);
        });

        it('should not deselect the locked option on a repeated shift + click', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [LOCKED, SELECT_VALUES[1]] })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();
            const locked = component.options().find((option) => option.value?.id === LOCKED.id)!;
            const shiftClickLockedOption = async () => {
                locked.getHostElement().dispatchEvent(new MouseEvent('click', { shiftKey: true }));
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();
            };

            // A shift-click bypasses `selectViaInteraction` and lands in `KbqSelect.setSelectedOptionsByClick`.
            // Twice on purpose: the second one used to reach the toggle branch and drop the locked option
            // out of the selection model without emitting a `selectionChange`, so the pipe never saw it and
            // `mergeLocked` never ran.
            await shiftClickLockedOption();
            await shiftClickLockedOption();

            expect(locked.selected).toBe(true);
            expect(component.data.value).toEqual([LOCKED, SELECT_VALUES[1]]);
        });

        it('should keep the locked option selected after "select all" and reopening the panel', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectionAll();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            component.onClose();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Closing over a full selection re-snapshots from the "all selected = nothing selected"
            // sentinel, which deliberately omits the locked values — so the reopened panel used to show
            // the locked option unchecked while still rendering it disabled.
            expect(component.selected).toEqual([LOCKED]);
            expect(component.options().find((option) => option.value?.id === LOCKED.id)!.selected).toBe(true);
        });

        it('should append the missing locked values without emitting a change', () => {
            const changeSpy = vi.fn();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            getFilterBar().onChangePipe.subscribe(changeSpy);
            fixture.detectChanges();

            expect(getPipeComponent().data.value).toEqual([LOCKED]);
            expect(changeSpy).not.toHaveBeenCalled();
        });

        it('should append the missing locked values to a null value', () => {
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: null })]);
            fixture.detectChanges();

            expect(getPipeComponent().data.value).toEqual([LOCKED]);
        });

        it('should keep the locked options selected when all options are deselected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ALL_VALUES, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectionAll();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.select().selectionModel!.selected.map(({ value }) => value)).toEqual([LOCKED]);
            expect(component.data.value).toEqual([LOCKED]);
        });

        it('should leave only the locked values on clear', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0], SELECT_VALUES[1]] })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            component.onClear();

            expect(component.data.value).toEqual([LOCKED]);
        });

        it('should emit the cleared value carrying the locked values', () => {
            const clearSpy = vi.fn();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SELECT_VALUES[0], SELECT_VALUES[1]] })
            ]);
            fixture.detectChanges();

            getFilterBar().onClearPipe.subscribe(clearSpy);

            getPipeComponent().onClear();

            expect(clearSpy).toHaveBeenCalledWith(expect.objectContaining({ value: [LOCKED] }));
        });

        it('should read as empty when only the locked values are selected', () => {
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [LOCKED] })]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.isEmpty).toBe(true);
            expect(component.showRemoveButton).toBe(false);
        });

        it('should read as not empty once an unlocked value is selected', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [LOCKED, SELECT_VALUES[1]] })
            ]);
            fixture.detectChanges();

            expect(getPipeComponent().isEmpty).toBe(false);
        });

        it('should keep the master checkbox unchecked when only the locked values are selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [LOCKED], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getPipeComponent().checkboxState).toBe('unchecked');
        });

        it('should check the master checkbox once every unlocked option is selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ALL_VALUES, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getPipeComponent().checkboxState).toBe('checked');
        });

        it('should keep the "all selected" sentinel across a later template update', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectionAll();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.data.value).toEqual([]);

            // A fresh `pipeTemplates` reference re-emits `internalTemplatesChanges`. The locked values must
            // not be folded into `[]` here — under "all selected = nothing selected" it stands for a full
            // selection, so merging would silently downgrade it to "only the locked values selected".
            setLockedTemplate([LOCKED]);
            fixture.detectChanges();

            expect(component.data.value).toEqual([]);
        });

        it('should keep the master checkbox unchecked when every option is locked', async () => {
            vi.useFakeTimers();

            setLockedTemplate(ALL_VALUES);
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ALL_VALUES, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            // Nothing here is togglable, so there is no "all selected" state to report — a checked
            // master checkbox would promise an action the user cannot take.
            expect(component.allOptionsSelected).toBe(false);
            expect(component.checkboxState).toBe('unchecked');
        });

        it('should keep the locked values when "select all" is toggled with every option locked', async () => {
            vi.useFakeTimers();

            setLockedTemplate(ALL_VALUES);
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ALL_VALUES, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectionAll();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Reporting a full selection here would commit the "all selected = nothing selected"
            // sentinel and drop the locked values, which no later normalization puts back.
            expect(component.data.value).toEqual(ALL_VALUES);
        });

        it('should lift the lock without touching the committed value when a later template omits it', () => {
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            expect(getPipeComponent().data.value).toEqual([LOCKED]);

            setLockedTemplate([]);
            fixture.detectChanges();

            const component = getPipeComponent();

            // The already committed value is left alone — only the lock is lifted.
            component.onClear();

            expect(component.data.value).toEqual([]);
        });
    });

    describe('name resolution', () => {
        const translations = signal<Record<string, string>>({
            'filters.status': 'Status',
            'filters.active': 'Active'
        });

        const resolver: KbqFilterBarNameResolver = ({ key, fallback }) => translations()[key] ?? fallback;

        const keyedValues: KbqSelectValue[] = [
            { name: 'Status', nameKey: 'filters.status', id: '1', value: 'status' },
            { name: 'Active', nameKey: 'filters.active', id: '2', value: 'active' }
        ];

        beforeEach(() => {
            translations.set({ 'filters.status': 'Status', 'filters.active': 'Active' });

            TestBed.configureTestingModule({
                imports: [KbqFilterBarModule, TestComponent],
                providers: [kbqFilterBarNameResolverProvider(resolver)]
            })
                .overrideComponent(KbqPipeMultiSelectComponent, {
                    set: {
                        providers: [{ provide: KbqBasePipe, useExisting: KbqPipeMultiSelectComponent }]
                    }
                })
                .compileComponents();

            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        const pipe = (): KbqPipeMultiSelectComponent => getPipeComponent();

        it('should resolve a panel option name without scanning the option list by id', () => {
            const values: KbqSelectValue[] = [
                { name: 'Status', id: '1', value: 'status' },
                { name: 'Active', nameKey: 'filters.active', id: '2', value: 'active' },
                { name: 'Blocked', id: '3', value: 'blocked' }
            ];
            const originalFilter = values.filter;
            let scans = 0;

            values.filter = function (this: KbqSelectValue[], ...args: Parameters<typeof originalFilter>) {
                scans++;

                return originalFilter.apply(this, args);
            } as typeof originalFilter;

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [] })]);
            fixture.detectChanges();

            for (const value of values) {
                (pipe() as any).optionName(value);
            }

            // A panel option has only its own key: borrowing by id is reserved for the trigger.
            expect(scans).toBe(0);
        });

        it('should keep an unkeyed selected value that a custom compareWith matches without an id', async () => {
            vi.useFakeTimers();

            const keyed = { name: 'Active', nameKey: 'filters.active', value: 'active' };
            const unkeyed = { name: 'Status', value: 'status' };
            const compareByBusinessValue = (
                o1: KbqSelectValue | null | undefined,
                o2: KbqSelectValue | null | undefined
            ): boolean => o1?.value === o2?.value;

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: [keyed, unkeyed],
                    compareWith: compareByBusinessValue,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [keyed, unkeyed] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // The select's comparator decides whether an unkeyed value is still present, not an id set.
            expect((pipe() as any).displayValues(pipe().select())).toEqual([keyed, unkeyed]);
        });

        it('should resolve option and trigger names through the resolver', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: keyedValues,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [keyedValues[0]] })]);
            fixture.detectChanges();

            expect((pipe() as any).optionName(keyedValues[0])).toBe('Status');
            expect((pipe() as any).displayValue(pipe().select())).toBe('Status');
        });

        it('should update the trigger without replacing the value or emitting change events', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: keyedValues,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [keyedValues[0]] })]);
            fixture.detectChanges();

            const original = pipe().data.value;
            const filterChange = vi.fn();
            const onChangePipe = vi.fn();

            getFilterBar().filter.subscribe(filterChange);
            getFilterBar().onChangePipe.subscribe(onChangePipe);

            translations.set({ 'filters.status': 'Stato', 'filters.active': 'Active' });
            fixture.detectChanges();

            expect((pipe() as any).displayValue(pipe().select())).toBe('Stato');
            expect(pipe().data.value).toBe(original);
            expect(filterChange).not.toHaveBeenCalled();
            expect(onChangePipe).not.toHaveBeenCalled();
        });

        it('should borrow a key from a unique same-id template option', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: keyedValues,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            const legacyValue: KbqSelectValue = { name: 'Status', id: '1', value: 'status' };

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [legacyValue] })]);
            fixture.detectChanges();

            expect((pipe() as any).optionName(legacyValue)).toBe('Status');
        });

        it('should keep the stored fallback for duplicate id matches', () => {
            const duplicates: KbqSelectValue[] = [
                { name: 'Status', nameKey: 'filters.status', id: '1', value: 'a' },
                { name: 'Status', nameKey: 'filters.status', id: '1', value: 'b' }
            ];

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: duplicates,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            const legacyValue: KbqSelectValue = { name: 'Status', id: '1', value: 'a' };

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [legacyValue] })]);
            fixture.detectChanges();

            expect((pipe() as any).optionName(legacyValue)).toBe('Status');
        });

        it('should count and show a restored keyed value missing from current options', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: [keyedValues[1]],
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            const restored: KbqSelectValue = { name: 'Status', nameKey: 'filters.status', id: '9', value: 'status' };

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [restored] })]);
            fixture.detectChanges();

            expect((pipe() as any).displayValues(pipe().select())).toEqual([restored]);
            expect((pipe() as any).displayValue(pipe().select())).toBe('Status');
        });

        it('should hide an unkeyed legacy value when a keyed value is restored alongside it', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: [keyedValues[1]],
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            const unkeyedLegacy: KbqSelectValue = { name: 'Old', id: 'stale', value: 'old' };
            const keyedRestored: KbqSelectValue = {
                name: 'Status',
                nameKey: 'filters.status',
                id: '9',
                value: 'status'
            };

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ value: [unkeyedLegacy, keyedRestored] })
            ]);
            fixture.detectChanges();

            expect((pipe() as any).displayValues(pipe().select())).toEqual([keyedRestored]);
        });

        it('should keep the stored fallback for a zero-id match', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: keyedValues,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            const legacyValue: KbqSelectValue = { name: 'Status', id: 'missing', value: 'status' };

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [legacyValue] })]);
            fixture.detectChanges();

            expect((pipe() as any).optionName(legacyValue)).toBe('Status');
        });

        it('should re-filter open search results when translations change without clearing the query', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: keyedValues,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [] })]);
            fixture.detectChanges();

            pipe().searchControl.setValue('Status');
            fixture.detectChanges();

            expect(pipe().filteredOptions()).toEqual([keyedValues[0]]);

            const query = pipe().searchControl.value;

            translations.set({ 'filters.status': 'Stato', 'filters.active': 'Active' });
            fixture.detectChanges();

            expect(pipe().filteredOptions()).toEqual([]);
            expect(pipe().searchControl.value).toBe(query);
        });

        it('should keep the custom-template trigger for unkeyed values and resolve keyed values', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiSelect,
                    values: keyedValues,
                    valueTemplate: fixture.componentInstance.optionTemplate(),
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];

            const unkeyed: KbqSelectValue = { name: 'Status', id: '1', value: 'status' };

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [unkeyed] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Without a key the trigger keeps the custom template's own text.
            expect(pipe().select().triggerValue).toBe('custom Status');

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: [keyedValues[0]] })]);
            fixture.detectChanges();

            // A keyed value resolves through the resolver instead of the custom template's own text.
            expect((pipe() as any).displayValue(pipe().select())).toBe('Status');
        });
    });
});
