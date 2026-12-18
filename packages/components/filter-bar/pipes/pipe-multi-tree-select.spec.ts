import { FocusMonitor } from '@angular/cdk/a11y';
import { OverlayContainer } from '@angular/cdk/overlay';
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
import { BehaviorSubject } from 'rxjs';
import {
    KBQ_LOCALE_SERVICE,
    KBQ_STATE_STORE,
    type KbqFilterBarLocaleConfiguration,
    KbqHighlightModule,
    type KbqStateStore
} from '@koobiq/components/core';
import {
    KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION,
    kbqBuildTree,
    type KbqFilter,
    KbqFilterBar,
    KbqFilterBarModule,
    type KbqFilterBarNameResolver,
    kbqFilterBarNameResolverProvider,
    type KbqPipe,
    KbqPipeAdd,
    type KbqPipeTemplate,
    KbqPipeTypes,
    type KbqSelectValue,
    type KbqTreeSelectNode
} from '@koobiq/components/filter-bar';
import { KbqIcon } from '@koobiq/components/icon';
import { kbqTreeSelectAllValue } from '@koobiq/components/tree';
import { KbqBasePipe } from './base-pipe';
import { KbqPipeMultiTreeSelectComponent } from './pipe-multi-tree-select';
import { registerNoOptionsTests } from './pipe-no-options.spec-helper';
import { registerPipeStatesTests } from './pipe-states.spec-helper';

const DEV_DATA_OBJECT = {
    'No roles': 'value 0',
    'Management and Configuration': {
        Administrator: 'value 1',
        Operator: 'value 2',
        User: 'value 3'
    },
    'MP 10': {
        Administrator: 'value 4',
        Operator: 'value 5',
        User: 'value 6'
    },
    'Knowledge Base': {
        Administrator: 'value 7',
        Operator: 'value 8',
        User: 'value 9'
    }
};

const TREE_DATA: KbqTreeSelectNode[] = kbqBuildTree(DEV_DATA_OBJECT, 0);

const PIPE_TEMPLATE_ID = 'TestMultiTreeSelect';

const createPipe = (overrides: Partial<KbqPipe>): KbqPipe => ({
    name: 'test',
    id: PIPE_TEMPLATE_ID,
    type: KbqPipeTypes.MultiTreeSelect,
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

interface CustomTreeNode extends Omit<KbqTreeSelectNode, 'children'> {
    children: CustomTreeNode[] | null;
    icon?: string;
    count?: number;
}

const CUSTOM_TREE_DATA: CustomTreeNode[] = [
    {
        name: 'Installed',
        value: 'installed',
        icon: 'kbq-square_16',
        count: 12,
        children: [
            { name: 'Version 4.3.0.269', value: 'version-4', count: 0, children: null },
            { name: 'Agent is unavailable for installation', value: 'agent-unavailable', count: 789, children: null }
        ]
    }
];

@Component({
    selector: 'test-app',
    imports: [KbqFilterBarModule, KbqHighlightModule, KbqIcon],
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

        <ng-template #optionTemplate let-option="option" let-search="search">
            <div class="test-tree-node">
                @if (option.icon) {
                    <i class="test-tree-node__icon" aria-hidden="true" [kbq-icon]="option.icon"></i>
                }
                <span class="test-tree-node__name" [innerHTML]="option.name | kbqHighlightBackground: search"></span>
                @if (option.count !== undefined) {
                    <span class="test-tree-node__count">{{ option.count }}</span>
                }
            </div>
        </ng-template>
    `
})
class TestComponent {
    readonly changeDetectorRef = inject(ChangeDetectorRef);

    readonly optionTemplate = viewChild.required<TemplateRef<any>>('optionTemplate');

    selectedAllEqualsSelectedNothing = true;
    activeFilter: KbqFilter | null = null;
    pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'MultiTreeSelect',
            id: PIPE_TEMPLATE_ID,
            type: KbqPipeTypes.MultiTreeSelect,
            values: TREE_DATA,
            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
}

describe('KbqPipeMultiTreeSelectComponent', () => {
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
            .overrideComponent(KbqPipeMultiTreeSelectComponent, {
                set: {
                    providers: [{ provide: KbqBasePipe, useExisting: KbqPipeMultiTreeSelectComponent }]
                }
            })
            .compileComponents();
    });

    afterEach(() => vi.useRealTimers());

    const getPipeComponent = (index: number = 0): KbqPipeMultiTreeSelectComponent => {
        const pipes = fixture.debugElement.queryAll(By.css('kbq-pipe-multi-tree-select'));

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
        label: 'MultiTreeSelect',
        pipeClass: 'kbq-pipe__multi-tree-select',
        createPipe,
        createFilter,
        nonEmptyValue: () => ['value 0'],
        createContext: () => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));

            return { fixture, filterBar: filterBarDebugElement };
        }
    });

    registerNoOptionsTests({
        pipeSelector: 'kbq-pipe-multi-tree-select',
        createPipe,
        createFilter,
        createTemplate: (overrides) => ({
            name: 'MultiTreeSelect',
            id: PIPE_TEMPLATE_ID,
            type: KbqPipeTypes.MultiTreeSelect,
            values: TREE_DATA,
            cleanable: false,
            removable: false,
            disabled: false,
            ...overrides
        }),
        values: TREE_DATA,
        createFixture: () => TestBed.createComponent(TestComponent)
    });

    describe('onOpen', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        describe('with defaultExpanded: false', () => {
            it('should not expand all nodes on open', () => {
                fixture.componentInstance.activeFilter = createFilter([
                    createPipe({ name: 'test', value: null, defaultExpanded: false })
                ]);
                fixture.detectChanges();

                const component = getPipeComponent();
                const expandAllSpy = vi.spyOn(component.treeControl, 'expandAll');

                component.onOpen();

                expect(expandAllSpy).not.toHaveBeenCalled();
                expect(component.treeControl.expansionModel.selected).toEqual([]);
            });

            it('should expand the ancestors of the selected leaves', () => {
                // 'value 2' is the 'Operator' leaf under the 'Management and Configuration' branch.
                fixture.componentInstance.activeFilter = createFilter([
                    createPipe({ name: 'test', value: ['value 2'], defaultExpanded: false })
                ]);
                fixture.detectChanges();

                const component = getPipeComponent();

                component.onOpen();

                const expanded = component.treeControl.expansionModel.selected;

                expect(expanded.length).toBeGreaterThan(0);
                expect(expanded.every((node) => node.expandable)).toBe(true);

                const otherBranch = component.treeControl.dataNodes.find(
                    (node) => node.level === 0 && node.name === 'Knowledge Base'
                );

                expect(component.treeControl.isExpanded(otherBranch!)).toBe(false);
            });

            it('should expand the ancestors of the committed value rather than a stale selection snapshot', () => {
                fixture.componentInstance.activeFilter = createFilter([
                    createPipe({ name: 'test', value: null, defaultExpanded: false })
                ]);
                fixture.detectChanges();

                const component = getPipeComponent();

                // A user-made selection commits to `data.value` but does not refresh the pipe's internal
                // selection snapshot, so reading the snapshot here would expand nothing. The entries are
                // raw node values at runtime, though the pipe types them as `KbqSelectValue`.
                component.data.value = ['value 2' as unknown as KbqSelectValue];
                component.onOpen();

                const expanded = component.treeControl.expansionModel.selected;

                expect(expanded.map((node) => node.name)).toEqual(['Management and Configuration']);
            });

            it('should not expand anything when only the select-all node is in the model', () => {
                fixture.componentInstance.activeFilter = createFilter([
                    createPipe({
                        name: 'test',
                        value: [kbqTreeSelectAllValue],
                        selectAll: true,
                        defaultExpanded: false
                    })
                ]);
                fixture.detectChanges();

                const component = getPipeComponent();

                component.onOpen();

                expect(component.treeControl.expansionModel.selected).toEqual([]);
            });
        });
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
                createPipe({ name: 'test', value: ['value 0'] })
            ]);
            fixture.detectChanges();

            expect(getPipeComponent().isEmpty).toBe(false);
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
                createPipe({ name: 'test', value: ['value 0', 'value 2'] })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.selected).toEqual(['value 0', 'value 2']);
        });

        it('should return data.value when selectedAllEqualsSelectedNothing is false', () => {
            fixture.componentInstance.selectedAllEqualsSelectedNothing = false;
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ['value 0'], selectedAllEqualsSelectedNothing: false })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.selected).toEqual(['value 0']);
        });
    });

    describe('selectAllCheckboxState', () => {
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

            expect(getPipeComponent().selectAllCheckboxState).toBe('unchecked');
        });

        it('should return checked when all options selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.allOptionsSelected).toBe(true);
            expect(component.selectAllCheckboxState).toBe('checked');
        });

        it('should return indeterminate when some options selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ['value 0'], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.select().selectionModel!.selected.length).toBeGreaterThan(0);
            expect(component.allOptionsSelected).toBe(false);
            expect(component.selectAllCheckboxState).toBe('indeterminate');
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
                createPipe({ name: 'test', value: ['value 0'] })
            ]);
            fixture.detectChanges();

            const filterBar = getFilterBar();
            const spy = vi.fn();

            filterBar.onChangePipe.subscribe(spy);

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.onSelect({ value: { data: component.treeControl.dataNodes[0], selected: true } });
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(spy).toHaveBeenCalled();
        });
    });

    describe('toggleSelectAllNode', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should select all nodes when none selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.tree().selectionModel.selected.length).toBeGreaterThan(0);
        });

        it('should deselect all nodes when all selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.allOptionsSelected).toBe(true);

            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.tree().selectionModel.selected.length).toBe(0);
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

            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.allOptionsSelected).toBe(true);
            expect(component.selectedAllEqualsSelectedNothing).toBe(true);
            expect(component.data.value).toEqual([]);
        });
    });

    describe('selectAllCounter', () => {
        const getOptions = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>('.kbq-tree-option'));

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

            expect(getOptions()[0].querySelector('.kbq-pipe-select-all__counter')).toBeNull();
        });

        it('should render the counter with the total number of leaves', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true, selectAllCounter: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getOptions()[0].querySelector('.kbq-pipe-select-all__counter')!.textContent!.trim()).toBe('10');
        });

        it('should render the counter when the tree is collapsed by default', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true, selectAllCounter: true, defaultExpanded: false })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // A collapsed tree renders the select-all row and the root rows only, not all ten leaves.
            expect(getOptions().length).toBeLessThan(10);
            expect(getOptions()[0].querySelector('.kbq-pipe-select-all__counter')!.textContent!.trim()).toBe('10');
        });

        it('should count only the leaves matching the search', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], search: true, selectAll: true, selectAllCounter: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            getPipeComponent().searchControl.setValue('Admin');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getOptions()[0].querySelector('.kbq-pipe-select-all__counter')!.textContent!.trim()).toBe('3');
        });

        it('should not count the locked leaves', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], lockedValues: ['value 0'] }
            ];
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true, selectAllCounter: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getOptions()[0].querySelector('.kbq-pipe-select-all__counter')!.textContent!.trim()).toBe('9');

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], lockedValues: ['value 1', 'value 2'] }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getOptions()[0].querySelector('.kbq-pipe-select-all__counter')!.textContent!.trim()).toBe('8');
        });

        it('should not render the counter when the template has no options', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], values: undefined }
            ];
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true, selectAllCounter: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(document.querySelector('.kbq-pipe-select-all__counter')).toBeNull();
        });

        it('should hide the select-all row when the search matches nothing', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], search: true, selectAll: true, selectAllCounter: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            getPipeComponent().searchControl.setValue('zzz');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getOptions().length).toBe(0);
            expect(document.querySelector('.kbq-pipe-select-all__counter')).toBeNull();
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

        it('should not add the "select all" node', () => {
            expect(getPipeComponent().dataSource.data).toEqual([]);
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

    describe('valueTemplate', () => {
        const getOptions = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>('.kbq-tree-option'));

        const renderCustomOptions = async (value: unknown[] = []) => {
            vi.useFakeTimers();

            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.detectChanges();

            fixture.componentInstance.pipeTemplates = [
                {
                    ...fixture.componentInstance.pipeTemplates[0],
                    values: CUSTOM_TREE_DATA,
                    valueTemplate: fixture.componentInstance.optionTemplate()
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value, search: true, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should render source fields for branches and leaves without replacing tree controls', async () => {
            await renderCustomOptions();

            const [selectAll, branch, leaf] = getOptions();

            expect(selectAll.querySelector('.test-tree-node')).toBeNull();
            expect(branch.querySelector('.test-tree-node__icon')).not.toBeNull();
            expect(branch.querySelector('.test-tree-node__name')!.textContent).toBe('Installed');
            expect(branch.querySelector('.test-tree-node__count')!.textContent).toBe('12');
            expect(branch.querySelector('kbq-pseudo-checkbox')).not.toBeNull();
            expect(branch.querySelector('kbq-tree-node-toggle')).not.toBeNull();
            expect(leaf.querySelector('.test-tree-node__name')!.textContent).toBe('Version 4.3.0.269');
            expect(leaf.querySelector('.test-tree-node__count')!.textContent).toBe('0');
            expect(leaf.querySelector('kbq-pseudo-checkbox')).not.toBeNull();
        });

        it('should preserve the selected value and text-only trigger', async () => {
            await renderCustomOptions();

            getOptions()[2].click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getPipeComponent().data.value).toEqual(['version-4']);

            getPipeComponent().select().close();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(
                getPipeComponent()
                    .select()
                    .triggerValues.map(({ viewValue }) => viewValue)
            ).toEqual([
                'Version 4.3.0.269'
            ]);
            expect(fixture.nativeElement.querySelector('.kbq-pipe__value').textContent.trim()).toBe(
                'Version 4.3.0.269'
            );
        });

        it('should provide the search string for highlighting the source name', async () => {
            await renderCustomOptions();

            const component = getPipeComponent();

            component.searchControl.setValue('Version');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(
                component.treeControl.filterModel.selected
                    .filter(({ value }) => value !== kbqTreeSelectAllValue)
                    .map((node) => node.name)
            ).toEqual(['Installed', 'Version 4.3.0.269']);
            expect(document.querySelector('.test-tree-node__name mark')!.textContent).toBe('Version');
        });

        it('should not search by a rendered counter', async () => {
            await renderCustomOptions();

            const component = getPipeComponent();

            component.searchControl.setValue('789');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.treeControl.filterModel.selected).toEqual([]);
        });

        it('should keep the default text-only nodes when no template is provided', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], values: CUSTOM_TREE_DATA }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(document.querySelector('.test-tree-node')).toBeNull();
            expect(getOptions()[0].querySelector('.kbq-option-text')!.textContent).toBe('Installed');
        });

        it('should apply and remove a template without replacing values', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], values: CUSTOM_TREE_DATA }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            fixture.componentInstance.pipeTemplates = [
                {
                    ...fixture.componentInstance.pipeTemplates[0],
                    values: undefined,
                    valueTemplate: fixture.componentInstance.optionTemplate()
                }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(document.querySelector('.test-tree-node__name')!.textContent).toBe('Installed');
            expect(
                document
                    .querySelector('.kbq-pipe-multi-tree-select__panel')!
                    .classList.contains('kbq-pipe-multi-tree-select__panel_custom-value')
            ).toBe(true);

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], values: undefined, valueTemplate: undefined }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(document.querySelector('.test-tree-node')).toBeNull();
            expect(getOptions()[0].querySelector('.kbq-option-text')!.textContent).toBe('Installed');
            expect(
                document
                    .querySelector('.kbq-pipe-multi-tree-select__panel')!
                    .classList.contains('kbq-pipe-multi-tree-select__panel_custom-value')
            ).toBe(false);
        });

        it('should control multiline text independently of valueTemplate', async () => {
            await renderCustomOptions();

            const panel = document.querySelector('.kbq-pipe-multi-tree-select__panel')!;
            const hasMultilineClass = () => panel.classList.contains('kbq-pipe-multi-tree-select__panel_multiline');
            const hasCustomValueClass = () =>
                panel.classList.contains('kbq-pipe-multi-tree-select__panel_custom-value');

            expect(hasCustomValueClass()).toBe(true);
            expect(hasMultilineClass()).toBe(false);

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], multilineOptions: true }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(hasCustomValueClass()).toBe(true);
            expect(hasMultilineClass()).toBe(true);

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], multilineOptions: false }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(hasCustomValueClass()).toBe(true);
            expect(hasMultilineClass()).toBe(false);
        });

        it('should use current source fields after values are replaced', async () => {
            await renderCustomOptions();

            fixture.componentInstance.pipeTemplates = [
                {
                    ...fixture.componentInstance.pipeTemplates[0],
                    values: [
                        {
                            ...CUSTOM_TREE_DATA[0],
                            children: [{ name: 'Version 5.0.0.0', value: 'version-5', count: 42, children: null }]
                        }
                    ]
                }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            getPipeComponent().treeControl.expandAll();
            fixture.detectChanges();

            expect(getOptions()[2].querySelector('.test-tree-node__name')!.textContent).toBe('Version 5.0.0.0');
            expect(getOptions()[2].querySelector('.test-tree-node__count')!.textContent).toBe('42');
        });
    });

    describe('updateTemplates', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should populate dataSource from pipeTemplates', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [] })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.dataSource.data.length).toBe(TREE_DATA.length);
        });

        it('should prepend selectAll node when data.selectAll is true', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();
            const firstNode = component.dataSource.data[0];

            expect(firstNode.value).toBe(kbqTreeSelectAllValue);
        });

        it('should not prepend selectAll node when data.selectAll is false', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: false })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();
            const firstNode = component.dataSource.data[0];

            expect(firstNode.value).not.toBe(kbqTreeSelectAllValue);
        });
    });

    describe('panelMaxHeight forwarding', () => {
        // JSDOM computes no layout, so the inline custom property on the panel is the observable
        // contract here; that it resolves to an actual height is covered by the filter-bar Playwright
        // specs, which read the computed `max-height` of `__content`.
        const readPanelMaxHeightToken = (): string => {
            const panel = TestBed.inject(OverlayContainer)
                .getContainerElement()
                .querySelector<HTMLElement>('.kbq-pipe-multi-tree-select__panel')!;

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
                    name: 'MultiTreeSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiTreeSelect,
                    values: TREE_DATA,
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

    describe('onClear', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should set value to null', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ['value 0', 'value 2'] })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            component.onClear();

            expect(component.data.value).toBeNull();
        });

        it('should emit onClearPipe event', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ['value 0'] })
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
                createPipe({ name: 'test', value: ['value 0'] })
            ]);
            fixture.detectChanges();

            const filterBar = getFilterBar();
            const spy = vi.fn();

            filterBar.onChangePipe.subscribe(spy);

            getPipeComponent().onClear();

            expect(spy).toHaveBeenCalled();
        });
    });

    describe('onOpen / onClose', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should expand all tree nodes on open', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [] })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();
            const expandAllSpy = vi.spyOn(component.treeControl, 'expandAll');

            component.onOpen();

            expect(expandAllSpy).toHaveBeenCalled();
        });

        it('should update internalSelected on close when all options selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.selectedAllEqualsSelectedNothing = true;
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ['value 0'], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            // Select every option. Under selectedAllEqualsSelectedNothing this collapses data.value
            // to [], while internalSelected still holds the previously committed value (stale).
            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.allOptionsSelected).toBe(true);
            expect(component.data.value).toEqual([]);
            // internalSelected is not refreshed during selection, so `selected` is still the old value.
            expect(component.selected).toEqual(['value 0']);

            // onClose refreshes internalSelected from the current data.value.
            component.onClose();
            await vi.runOnlyPendingTimersAsync();

            expect(component.selected).toEqual([]);
        });

        it('should restore focus to the trigger button on close', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const focusViaSpy = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');

            getPipeComponent().onClose();
            await vi.runOnlyPendingTimersAsync();

            expect(focusViaSpy).toHaveBeenCalledWith(expect.any(HTMLButtonElement), expect.anything());
        });
    });

    describe('numberOfSelectedLeaves', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should count selected items excluding selectAll value', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: ['value 0', 'value 2'], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();
            const selectedCount = component.numberOfSelectedLeaves;

            const selectedWithoutSelectAll = component
                .select()
                .selectionModel!.selected.filter(({ value }) => value !== kbqTreeSelectAllValue).length;

            expect(selectedCount).toBe(selectedWithoutSelectAll);
        });
    });

    describe('selectionCount', () => {
        const SHOP = 'shop';
        const SAUSAGE = 'sausage';
        const CHEESE = 'cheese';
        const FOLDER = 'folder';
        const FILE_1 = 'file-1';
        const FILE_2 = 'file-2';

        const COUNT_TREE: KbqTreeSelectNode[] = [
            {
                name: 'Shop 1',
                value: SHOP,
                children: [
                    { name: 'Sausage', value: SAUSAGE, children: null },
                    { name: 'Cheese', value: CHEESE, children: null }
                ]
            },
            {
                name: 'Folder 1',
                value: FOLDER,
                children: [
                    { name: 'File 1', value: FILE_1, children: null },
                    { name: 'File 2', value: FILE_2, children: null }
                ]
            }
        ];

        const NESTED_TREE: KbqTreeSelectNode[] = [
            {
                name: 'Root',
                value: 'root',
                children: [
                    {
                        name: 'Branch A',
                        value: 'branch-a',
                        children: [
                            { name: 'A1', value: 'a1', children: null },
                            { name: 'A2', value: 'a2', children: null }
                        ]
                    },
                    {
                        name: 'Branch B',
                        value: 'branch-b',
                        children: [
                            { name: 'B1', value: 'b1', children: null },
                            { name: 'B2', value: 'b2', children: null }
                        ]
                    }
                ]
            }
        ];

        const setTree = (values: KbqTreeSelectNode[], lockedValues?: unknown[]) => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiTreeSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiTreeSelect,
                    values,
                    lockedValues,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
        };

        const openWith = async (value: unknown[], selectionCount?: 'leaves' | 'branches') => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value, selectionCount })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            return getPipeComponent();
        };

        const badgeText = (): string | null =>
            fixture.nativeElement.querySelector('kbq-badge')?.textContent?.trim() ?? null;

        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            setTree(COUNT_TREE);
        });

        it('should keep counting every selected node when the option is omitted', async () => {
            const component = await openWith([SHOP, SAUSAGE, CHEESE]);

            expect(component.numberOfSelectedLeaves).toBe(3);
            expect(badgeText()).toBe('3');
        });

        it('should count the two leaves of a fully selected branch and skip the branch', async () => {
            const component = await openWith([SHOP, SAUSAGE, CHEESE], 'leaves');

            expect(component.numberOfSelectedLeaves).toBe(2);
            expect(badgeText()).toBe('2');
        });

        it('should count a fully selected branch as one item', async () => {
            const component = await openWith([FOLDER, FILE_1, FILE_2], 'branches');

            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');
        });

        it('should count a fully selected branch as one item when only its leaves are selected', async () => {
            const component = await openWith([FILE_1, FILE_2], 'branches');

            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');
        });

        it('should count the selected leaves of a partly selected branch', async () => {
            const component = await openWith([FOLDER, FILE_1], 'branches');

            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');
        });

        it('should count one collapsed branch and the loose leaf of another', async () => {
            const component = await openWith([SHOP, SAUSAGE, CHEESE, FILE_1], 'branches');

            expect(component.numberOfSelectedLeaves).toBe(2);
            expect(badgeText()).toBe('2');
        });

        it('should collapse each fully selected root on its own', async () => {
            fixture.componentInstance.selectedAllEqualsSelectedNothing = false;

            const component = await openWith([SHOP, SAUSAGE, CHEESE, FOLDER, FILE_1, FILE_2], 'branches');

            expect(component.numberOfSelectedLeaves).toBe(2);
            expect(badgeText()).toBe('2');
        });

        it('should collapse the outermost fully selected branch', async () => {
            setTree(NESTED_TREE);
            fixture.componentInstance.selectedAllEqualsSelectedNothing = false;

            const leaves = await openWith(['root', 'branch-a', 'a1', 'a2', 'branch-b', 'b1', 'b2'], 'leaves');

            expect(leaves.numberOfSelectedLeaves).toBe(4);
            expect(badgeText()).toBe('4');

            leaves.data.selectionCount = 'branches';

            expect(leaves.numberOfSelectedLeaves).toBe(1);
        });

        it('should show one badge for a fully selected nested tree', async () => {
            setTree(NESTED_TREE);
            fixture.componentInstance.selectedAllEqualsSelectedNothing = false;

            const component = await openWith(['root', 'branch-a', 'a1', 'a2', 'branch-b', 'b1', 'b2'], 'branches');

            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');
        });

        it('should collapse only the fully selected nested branch', async () => {
            setTree(NESTED_TREE);

            const component = await openWith(['branch-a', 'a1', 'a2', 'b1'], 'branches');

            expect(component.numberOfSelectedLeaves).toBe(2);
            expect(badgeText()).toBe('2');
        });

        it('should leave a locked leaf out of the count', async () => {
            setTree(COUNT_TREE, [FILE_2]);

            const component = await openWith([FILE_1], 'leaves');

            expect(component.data.value).toEqual(expect.arrayContaining([FILE_1, FILE_2]));
            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');

            component.data.selectionCount = 'branches';

            expect(component.numberOfSelectedLeaves).toBe(1);
        });

        it('should not count a locked branch or its subtree', async () => {
            setTree(COUNT_TREE, [FOLDER]);

            const component = await openWith([SAUSAGE], 'branches');

            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');

            component.data.selectionCount = 'leaves';

            expect(component.numberOfSelectedLeaves).toBe(1);
        });

        it('should hide the badge when only locked nodes are selected', async () => {
            setTree(COUNT_TREE, [FILE_1, FILE_2]);

            await openWith([], 'leaves');

            expect(getPipeComponent().numberOfSelectedLeaves).toBe(0);
            expect(badgeText()).toBeNull();
        });

        it('should show the counted badge before the panel opens', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SHOP, SAUSAGE, CHEESE], selectionCount: 'leaves' })
            ]);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getPipeComponent().select().panelOpen).toBe(false);
            expect(getPipeComponent().numberOfSelectedLeaves).toBe(2);
            expect(badgeText()).toBe('2');
        });

        it('should apply a selectionCount from pipeTemplates without touching the value', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'leaves' }
            ];
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SHOP, SAUSAGE, CHEESE] })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();
            const value = [...(component.data.value ?? [])];
            const selected = [...component.select().selectedValues];

            expect('selectionCount' in component.data).toBe(false);
            expect(badgeText()).toBe('2');

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'branches' }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect('selectionCount' in component.data).toBe(false);
            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');
            expect(component.data.value).toEqual(value);
            expect(component.select().selectedValues).toEqual(selected);
        });

        it('should keep an explicit pipe mode when the template starts on that mode and then changes', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'leaves' }
            ];
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [SHOP, SAUSAGE, CHEESE], selectionCount: 'leaves' })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(badgeText()).toBe('2');

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'branches' }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getPipeComponent().data.selectionCount).toBe('leaves');
            expect(getPipeComponent().numberOfSelectedLeaves).toBe(2);
            expect(badgeText()).toBe('2');
        });

        it('should count every selected node again when the template drops selectionCount', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'branches' }
            ];
            const pipe = createPipe({ name: 'test', value: [SHOP, SAUSAGE, CHEESE] });

            fixture.componentInstance.activeFilter = createFilter([pipe]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(badgeText()).toBe('1');
            expect('selectionCount' in pipe).toBe(false);

            const template = { ...fixture.componentInstance.pipeTemplates[0] };

            delete template.selectionCount;
            fixture.componentInstance.pipeTemplates = [template];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect('selectionCount' in pipe).toBe(false);
            expect(getPipeComponent().numberOfSelectedLeaves).toBe(3);
            expect(badgeText()).toBe('3');
        });

        it('should follow a template mode across save and restore without writing the pipe', async () => {
            vi.useFakeTimers();

            const pipe = Object.freeze(createPipe({ name: 'test', value: [SHOP, SAUSAGE, CHEESE] }));

            expect('selectionCount' in pipe).toBe(false);

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'leaves' }
            ];
            fixture.componentInstance.activeFilter = createFilter([pipe]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(badgeText()).toBe('2');
            expect('selectionCount' in pipe).toBe(false);

            getFilterBar().saveFilterState();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'branches' }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(badgeText()).toBe('1');

            fixture.componentInstance.activeFilter = createFilter([]);
            fixture.detectChanges();

            getFilterBar().restoreFilterState();
            fixture.componentInstance.activeFilter = getFilterBar().filter();
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const restored = getFilterBar().filter()!.pipes[0];

            expect('selectionCount' in pipe).toBe(false);
            expect('selectionCount' in restored).toBe(false);
            expect(getPipeComponent().numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');
        });

        it('should follow a later template mode after pipe-add strips selectionCount', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'leaves' }
            ];
            fixture.componentInstance.activeFilter = createFilter([]);
            fixture.detectChanges();

            const pipeAdd: KbqPipeAdd = fixture.debugElement.query(By.directive(KbqPipeAdd)).componentInstance;

            pipeAdd.select().open();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            (document.querySelector('.kbq-option') as HTMLElement).click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const added = getFilterBar().filter()!.pipes[0];

            expect(added.selectionCount).toBeUndefined();

            const component = getPipeComponent();
            const option = (value: unknown) => component.tree().renderedOptions.find((item) => item.value === value)!;

            option(SAUSAGE).getHostElement().click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
            option(CHEESE).getHostElement().click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(badgeText()).toBe('2');

            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'branches' }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getFilterBar().filter()!.pipes[0].selectionCount).toBeUndefined();
            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');
        });

        it('should keep a selectionCount set on the pipe when the template names another mode', async () => {
            fixture.componentInstance.pipeTemplates = [
                { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'branches' }
            ];

            const component = await openWith([SHOP, SAUSAGE, CHEESE], 'leaves');

            expect(component.data.selectionCount).toBe('leaves');
            expect(component.numberOfSelectedLeaves).toBe(2);
            expect(badgeText()).toBe('2');
        });

        it('should count an empty branch as nothing in both modes', async () => {
            setTree([
                { name: 'Empty', value: 'empty', children: [] },
                {
                    name: 'Outer',
                    value: 'outer',
                    children: [{ name: 'Nested empty', value: 'nested-empty', children: [] }]
                }
            ]);

            const leaves = await openWith(['empty', 'outer', 'nested-empty'], 'leaves');

            expect(leaves.numberOfSelectedLeaves).toBe(0);
            expect(badgeText()).toBeNull();

            leaves.data.selectionCount = 'branches';

            expect(leaves.numberOfSelectedLeaves).toBe(0);
        });

        it('should ignore an empty branch nested beside a selected leaf', async () => {
            setTree([
                {
                    name: 'Holder',
                    value: 'holder',
                    children: [
                        { name: 'Empty', value: 'empty', children: [] },
                        { name: 'Leaf', value: 'leaf', children: null }
                    ]
                }
            ]);
            fixture.componentInstance.selectedAllEqualsSelectedNothing = false;

            const branches = await openWith(['holder', 'empty', 'leaf'], 'branches');

            expect(branches.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');

            branches.data.selectionCount = 'leaves';

            expect(branches.numberOfSelectedLeaves).toBe(1);
        });

        it('should not count an enabled branch whose children are all locked', async () => {
            setTree(COUNT_TREE, [FILE_1, FILE_2]);

            const component = await openWith([FOLDER], 'branches');

            expect(component.data.value).toEqual(expect.arrayContaining([FOLDER, FILE_1, FILE_2]));
            expect(component.numberOfSelectedLeaves).toBe(0);
            expect(badgeText()).toBeNull();
        });

        it('should count enabled children of a disabled parent and ignore an unselected disabled leaf', async () => {
            const component = await openWith([FOLDER, FILE_1, FILE_2], 'branches');

            component.treeControl.isDisabled = (node) => node.value === FOLDER;

            expect(component.numberOfSelectedLeaves).toBe(2);

            component.treeControl.isDisabled = (node) => node.value === FILE_2;
            component
                .select()
                .selectionModel!.deselect(
                    ...component.select().selectionModel!.selected.filter((node) => node.value === FILE_2)
                );

            expect(component.numberOfSelectedLeaves).toBe(1);
        });

        it('should fall back to enabled leaves when the branch tree has not been built', async () => {
            const component = await openWith([FOLDER, FILE_1, FILE_2], 'branches');

            expect(component.numberOfSelectedLeaves).toBe(1);

            component.treeControl.dataNodes = [];

            expect(component.numberOfSelectedLeaves).toBe(2);
        });

        it('should hide the badge when only locked nodes are selected in branches mode', async () => {
            setTree(COUNT_TREE, [FILE_1, FILE_2]);

            await openWith([], 'branches');

            expect(getPipeComponent().numberOfSelectedLeaves).toBe(0);
            expect(badgeText()).toBeNull();
            expect(fixture.nativeElement.querySelector('.kbq-pipe__value')).toBeNull();
        });

        it('should hide the label of a single locked node when a counting mode is set', async () => {
            setTree(COUNT_TREE, [FILE_1]);

            const component = await openWith([], 'branches');

            expect(component.select().selectionModel!.selected).toHaveLength(1);
            expect(component.numberOfSelectedLeaves).toBe(0);
            expect(badgeText()).toBeNull();
            expect(fixture.nativeElement.querySelector('.kbq-pipe__value')).toBeNull();
            expect((component as unknown as { displayValue: string }).displayValue).toBe('');
        });

        it('should keep the legacy label for a single locked node when the mode is omitted', async () => {
            setTree(COUNT_TREE, [FILE_1]);

            const component = await openWith([]);

            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(fixture.nativeElement.querySelector('.kbq-pipe__value').textContent.trim()).toBe('File 1');
            expect(badgeText()).toBeNull();
        });

        it('should match selected branches with a custom compareValues', async () => {
            const component = await openWith([FILE_1, FILE_2], 'branches');
            const selected = component.select().selectionModel!.selected.map((node) => ({ ...node }));
            const compare = vi.fn((first: unknown, second: unknown) => first === second);

            component.treeControl.compareValues = compare;
            component.select().selectionModel!.clear();
            component.select().selectionModel!.select(...selected);

            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(compare).toHaveBeenCalled();

            const compared = compare.mock.calls.length;

            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(compare).toHaveBeenCalledTimes(compared);
        });

        it('should show the name of a selected branch whose leaves are not selected', async () => {
            const component = await openWith([FOLDER], 'branches');

            expect(component.data.value).toEqual([FOLDER]);
            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBeNull();
            expect(fixture.nativeElement.querySelector('.kbq-pipe__value').textContent.trim()).toBe('Folder 1');
        });

        it('should count a selected branch with no selected leaves next to a loose leaf', async () => {
            const component = await openWith([SHOP, FILE_1], 'branches');

            expect(component.data.value).toEqual([SHOP, FILE_1]);
            expect(component.numberOfSelectedLeaves).toBe(2);
            expect(badgeText()).toBe('2');
        });

        it('should count a selected parent once when a nested branch is selected without its leaves', async () => {
            setTree(NESTED_TREE);

            const component = await openWith(['root', 'branch-a'], 'branches');

            expect(component.data.value).toEqual(['root', 'branch-a']);
            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');
        });

        it('should count a searched select-all as the branches it actually checks', async () => {
            fixture.componentInstance.selectedAllEqualsSelectedNothing = false;

            const component = await openWith([], 'branches');

            component.data.selectAll = true;
            component.updateTemplates(fixture.componentInstance.pipeTemplates);
            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            component.searchControl.setValue('File');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.data.value).toEqual(expect.arrayContaining([FOLDER, FILE_1, FILE_2]));
            expect(component.data.value).not.toContain(SAUSAGE);
            expect(component.data.value).not.toContain(CHEESE);
            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');
        });

        it('should update the badge from a click and from select all', async () => {
            fixture.componentInstance.selectedAllEqualsSelectedNothing = false;

            const component = await openWith([], 'branches');
            const option = (value: unknown) => component.tree().renderedOptions.find((item) => item.value === value)!;

            option(FILE_1).getHostElement().click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            option(FILE_2).getHostElement().click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.numberOfSelectedLeaves).toBe(1);
            expect(badgeText()).toBe('1');

            component.data.selectAll = true;
            component.updateTemplates(fixture.componentInstance.pipeTemplates);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            component
                .tree()
                .renderedOptions.find((item) => item.value === kbqTreeSelectAllValue)!
                .getHostElement()
                .click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.numberOfSelectedLeaves).toBe(2);
            expect(badgeText()).toBe('2');
        });
    });

    describe('hasChild / isNodeSelectAll', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();
        });

        it('should return true for expandable nodes', () => {
            const component = getPipeComponent();
            const expandableNode = { expandable: true, name: 'parent', value: 'v', level: 0 };

            expect(component.hasChild(0, expandableNode)).toBe(true);
        });

        it('should return false for leaf nodes', () => {
            const component = getPipeComponent();
            const leafNode = { expandable: false, name: 'leaf', value: 'v', level: 1 };

            expect(component.hasChild(0, leafNode)).toBe(false);
        });

        it('should return true for selectAll node', () => {
            const component = getPipeComponent();
            const selectAllNode = { value: kbqTreeSelectAllValue, name: 'all', level: 0, expandable: false };

            expect(component.isNodeSelectAll(0, selectAllNode)).toBe(true);
        });

        it('should return false for regular nodes', () => {
            const component = getPipeComponent();
            const regularNode = { value: 'value 0', name: 'test', level: 0, expandable: false };

            expect(component.isNodeSelectAll(0, regularNode)).toBe(false);
        });
    });

    describe('option content', () => {
        const CAPTIONED_TREE_DATA: KbqTreeSelectNode[] = [
            {
                name: 'Events',
                value: 'events',
                caption: 'category.events',
                children: [
                    { name: 'Threat type', value: 'threat', caption: 'category.generic', children: null },
                    { name: 'Action', value: 'action', children: null }
                ]
            }
        ];

        const setTemplate = (valueTemplate?: TemplateRef<any>, multilineOptions?: boolean) => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiTreeSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiTreeSelect,
                    values: CAPTIONED_TREE_DATA,
                    valueTemplate,
                    multilineOptions,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
        };

        const renderPanel = async () => {
            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        const getOption = (value: unknown) =>
            getPipeComponent()
                .tree()
                .renderedOptions.find((option) => option.value === value)!;

        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should render captions for branches and leaves only when provided', async () => {
            vi.useFakeTimers();

            setTemplate();
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();
            await renderPanel();

            expect(getOption('events').getHostElement().querySelector('.kbq-option-caption')!.textContent!.trim()).toBe(
                'category.events'
            );
            expect(getOption('threat').getHostElement().querySelector('.kbq-option-caption')!.textContent!.trim()).toBe(
                'category.generic'
            );
            expect(getOption('action').getHostElement().querySelector('.kbq-option-caption')).toBeNull();
        });

        it('should let valueTemplate own data nodes without changing select-all', async () => {
            vi.useFakeTimers();

            setTemplate(fixture.componentInstance.optionTemplate());
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();
            await renderPanel();

            const option = getOption('threat');
            const selectAll = getPipeComponent().tree().renderedOptions.first;

            expect(option.getHostElement().querySelector('.test-tree-node')).not.toBeNull();
            expect(option.getHostElement().querySelector('.test-tree-node__name')!.textContent).toBe('Threat type');
            expect(option.getHostElement().querySelector('.kbq-option-caption')).toBeNull();
            expect(option.getLabel()).toBe('Threat type');
            expect(selectAll.getHostElement().querySelector('.test-tree-node')).toBeNull();
            expect(selectAll.getHostElement().querySelector('.kbq-option-caption')).toBeNull();

            getPipeComponent().searchControl.setValue('category.generic');
            await vi.runOnlyPendingTimersAsync();

            expect(getPipeComponent().treeControl.filterModel.selected).toEqual([]);
        });

        it('should search by name and caption in the default template', async () => {
            vi.useFakeTimers();

            setTemplate();
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            const component = getPipeComponent();

            component.searchControl.setValue('category.generic');
            await vi.runOnlyPendingTimersAsync();

            expect(component.treeControl.filterModel.selected.map((node) => node.name)).toEqual([
                'Events',
                'Threat type'
            ]);

            component.searchControl.setValue('Action');
            await vi.runOnlyPendingTimersAsync();

            expect(component.treeControl.filterModel.selected.map((node) => node.name)).toEqual(['Events', 'Action']);
        });

        it('should highlight the caption matched by the search', async () => {
            vi.useFakeTimers();

            setTemplate();
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();
            await renderPanel();

            getPipeComponent().searchControl.setValue('category.generic');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const caption = getOption('threat').getHostElement().querySelector('.kbq-option-caption')!;

            expect(caption.querySelector('mark.kbq-highlight-background')!.textContent).toBe('category.generic');
        });

        it('should forward multilineOptions to the panel', async () => {
            vi.useFakeTimers();

            setTemplate(undefined, true);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();
            await renderPanel();

            const panel = document.querySelector<HTMLElement>('.kbq-pipe-multi-tree-select__panel')!;

            expect(panel.classList).toContain('kbq-pipe-multi-tree-select__panel_multiline');
        });

        it('should keep selection and the trigger name intact with a caption', async () => {
            vi.useFakeTimers();

            setTemplate();
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();
            await renderPanel();

            getOption('threat').getHostElement().click();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getPipeComponent().data.value).toEqual(['threat']);
            expect(getOption('threat').selected).toBe(true);
            expect(fixture.nativeElement.querySelector('.kbq-pipe__value').textContent.trim()).toBe('Threat type');
        });
    });

    describe('searchControl', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should filter tree nodes when search value changes', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], search: true })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();
            const applyFilterSpy = vi.spyOn(component.treeControl, 'applyFilter');

            component.searchControl.setValue('Admin');
            await vi.runOnlyPendingTimersAsync();

            expect(applyFilterSpy).toHaveBeenCalledWith('Admin');
        });
    });

    describe('selectAllHandler', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should prevent default and toggle select all', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();
            const toggleSpy = vi.spyOn(component, 'toggleSelectAllNode');
            const event = new KeyboardEvent('keydown');
            const preventSpy = vi.spyOn(event, 'preventDefault');

            component.selectAllHandler(event);

            expect(preventSpy).toHaveBeenCalled();
            expect(toggleSpy).toHaveBeenCalled();
        });
    });

    // The select-all node is synthesized by `updateTemplates`, which only re-runs when `pipeTemplates`
    // change — so its label must be resolved on read (via `getViewValue`) rather than baked into the node,
    // otherwise it alone stays in the old locale while every other string in the panel follows along.
    describe('select-all label localization', () => {
        class MockLocaleService {
            private readonly params: Record<string, KbqFilterBarLocaleConfiguration> = {
                'locale-a': {
                    ...KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION,
                    pipe: { ...KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION.pipe, selectAll: 'Select all A' }
                },
                'locale-b': {
                    ...KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION,
                    pipe: { ...KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION.pipe, selectAll: 'Select all B' }
                }
            };

            readonly changes = new BehaviorSubject<string>('locale-a');

            // The real service answers every section; a mock that ignored `section` and always returned the
            // filterBar slice fed it to readers of other sections too — the cleaner's `a11y.clear` resolved
            // to `undefined` and tripped KbqIconButton's missing-accessible-name warning.
            getParams(section: string): KbqFilterBarLocaleConfiguration | undefined {
                return section === 'filterBar' ? this.params[this.changes.value] : undefined;
            }

            setLocale(id: string): void {
                this.changes.next(id);
            }
        }

        it('should re-render the select-all node when the locale service emits a change', async () => {
            const localeService = new MockLocaleService();

            TestBed.configureTestingModule({
                providers: [{ provide: KBQ_LOCALE_SERVICE, useValue: localeService }]
            });

            const overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();

            fixture = TestBed.createComponent(TestComponent);
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);

            // `autoDetectChanges` only — a manual `detectChanges()` after `setLocale` below would force a
            // check regardless of whether the label is resolved live, which is the thing under test.
            fixture.autoDetectChanges();
            await fixture.whenStable();

            getPipeComponent().select().open();
            await fixture.whenStable();

            const getSelectAllOption = () => overlayContainerElement.querySelector('kbq-tree-option');

            expect(getSelectAllOption()?.textContent?.trim()).toBe('Select all A');

            localeService.setLocale('locale-b');
            await fixture.whenStable();

            expect(getSelectAllOption()?.textContent?.trim()).toBe('Select all B');
        });
    });

    describe('lockedValues', () => {
        // `kbqBuildTree` keeps a leaf's raw value and gives a branch the nested object it was built from,
        // so a branch is locked by passing that object.
        const LOCKED_LEAF = 'value 0';
        const LOCKED_BRANCH = DEV_DATA_OBJECT['MP 10'];
        const BRANCH_LEAVES = ['value 4', 'value 5', 'value 6'];
        // Every root of the tree — the standalone leaf plus all three branches, each locking its own
        // subtree — so that nothing at all is left for the user to toggle.
        const ALL_LOCKED = [
            LOCKED_LEAF,
            DEV_DATA_OBJECT['Management and Configuration'],
            LOCKED_BRANCH,
            DEV_DATA_OBJECT['Knowledge Base']
        ];

        const setLockedTemplate = (lockedValues: unknown[]) => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiTreeSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiTreeSelect,
                    values: TREE_DATA,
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
            setLockedTemplate([LOCKED_LEAF]);
        });

        it('should report the locked node as disabled through the tree control', () => {
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: null })]);
            fixture.detectChanges();

            const { treeControl } = getPipeComponent();
            const isDisabled = (value: unknown) =>
                treeControl.isDisabled(treeControl.dataNodes.find((node) => node.value === value)!);

            expect(isDisabled(LOCKED_LEAF)).toBe(true);
            expect(isDisabled('value 2')).toBe(false);
        });

        it('should render the locked option as disabled and selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: null })]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const locked = getPipeComponent()
                .tree()
                .renderedOptions.find((option) => option.value === LOCKED_LEAF)!;

            expect(locked.disabled).toBe(true);
            expect(locked.selected).toBe(true);
        });

        it('should keep the locked node selected after "select all" and reopening the panel', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectAllNode();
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
            // the locked node unchecked while still rendering it disabled.
            expect(component.selected).toEqual([LOCKED_LEAF]);
            expect(component.tree().renderedOptions.find((option) => option.value === LOCKED_LEAF)!.selected).toBe(
                true
            );
        });

        it('should append the missing locked values without emitting a change', () => {
            const changeSpy = vi.fn();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
            fixture.detectChanges();

            getFilterBar().onChangePipe.subscribe(changeSpy);
            fixture.detectChanges();

            expect(getPipeComponent().data.value).toEqual([LOCKED_LEAF]);
            expect(changeSpy).not.toHaveBeenCalled();
        });

        it('should leave only the locked values on clear', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [LOCKED_LEAF, 'value 2'] })
            ]);
            fixture.detectChanges();

            const component = getPipeComponent();

            component.onClear();

            expect(component.data.value).toEqual([LOCKED_LEAF]);
        });

        it('should emit the cleared value carrying the locked values', () => {
            const clearSpy = vi.fn();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [LOCKED_LEAF, 'value 2'] })
            ]);
            fixture.detectChanges();

            getFilterBar().onClearPipe.subscribe(clearSpy);

            getPipeComponent().onClear();

            expect(clearSpy).toHaveBeenCalledWith(expect.objectContaining({ value: [LOCKED_LEAF] }));
        });

        it('should keep the locked nodes selected when all nodes are deselected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.allOptionsSelected).toBe(true);

            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.select().selectedValues).toEqual([LOCKED_LEAF]);
            expect(component.data.value).toEqual([LOCKED_LEAF]);
        });

        it('should expose no built-in select cleaner, which would bypass onClear', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [LOCKED_LEAF, 'value 2'], cleanable: true })
            ]);
            fixture.detectChanges();

            const select = getPipeComponent().select();

            // A `KbqCleaner` clears through `KbqTreeSelect.clear()`, which deselects on the selection model
            // directly, bypassing the pipe's `onClear()` — hence no `KbqCleaner` in the template, which is
            // what leaves `canShowCleaner` permanently false.
            expect(select.cleaner()).toBeUndefined();
            expect(select.canShowCleaner).toBe(false);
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

            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.data.value).toEqual([]);

            // A fresh `pipeTemplates` reference re-emits `internalTemplatesChanges`. The locked values must
            // not be folded into `[]` here — under "all selected = nothing selected" it stands for a full
            // selection, so merging would silently downgrade it to "only the locked values selected".
            setLockedTemplate([LOCKED_LEAF]);
            fixture.detectChanges();

            expect(component.data.value).toEqual([]);
        });

        it('should read as empty when only the locked values are selected', () => {
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [LOCKED_LEAF] })]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.isEmpty).toBe(true);
            expect(component.showRemoveButton).toBe(false);
        });

        it('should read as not empty once an unlocked value is selected', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [LOCKED_LEAF, 'value 2'] })
            ]);
            fixture.detectChanges();

            expect(getPipeComponent().isEmpty).toBe(false);
        });

        it('should keep the select-all checkbox unchecked when only the locked values are selected', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [LOCKED_LEAF], selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(getPipeComponent().selectAllCheckboxState).toBe('unchecked');
        });

        it('should keep the select-all checkbox unchecked when every node is locked', async () => {
            vi.useFakeTimers();

            setLockedTemplate(ALL_LOCKED);
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: null, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            // Nothing here is togglable, so there is no "all selected" state to report — a checked
            // master checkbox would promise an action the user cannot take.
            expect(component.allOptionsSelected).toBe(false);
            expect(component.selectAllCheckboxState).toBe('unchecked');
        });

        it('should keep the locked values when "select all" is toggled with every node locked', async () => {
            vi.useFakeTimers();

            setLockedTemplate(ALL_LOCKED);
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: null, selectAll: true })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();

            component.toggleSelectAllNode();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            // Reporting a full selection here would commit the "all selected = nothing selected"
            // sentinel and drop the locked values, which no later normalization puts back.
            expect(component.data.value).not.toEqual([]);
            expect(component.data.value).toEqual(expect.arrayContaining([LOCKED_LEAF, ...BRANCH_LEAVES]));
        });

        it('should lock the whole subtree of a locked branch', () => {
            setLockedTemplate([LOCKED_BRANCH]);
            fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: null })]);
            fixture.detectChanges();

            const component = getPipeComponent();
            const { treeControl } = component;

            BRANCH_LEAVES.forEach((value) => {
                expect(treeControl.isDisabled(treeControl.dataNodes.find((node) => node.value === value)!)).toBe(true);
            });

            expect(component.data.value).toEqual([LOCKED_BRANCH, ...BRANCH_LEAVES]);
        });

        it('should keep a locked child selected when its parent is deselected', async () => {
            vi.useFakeTimers();

            setLockedTemplate(['value 4']);
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ name: 'test', value: [LOCKED_BRANCH, ...BRANCH_LEAVES] })
            ]);
            fixture.detectChanges();

            openSelect();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const component = getPipeComponent();
            const parent = component.tree().renderedOptions.find((option) => option.value === LOCKED_BRANCH)!;

            component.onSelect({ value: parent });
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(component.data.value).toContain('value 4');
            expect(component.data.value).not.toContain('value 5');
        });
    });

    describe('name resolution', () => {
        const translations = signal<Record<string, string>>({
            'filters.status': 'Status',
            'filters.active': 'Active'
        });

        const resolver = vi.fn<KbqFilterBarNameResolver>(({ key, fallback }) => translations()[key] ?? fallback);

        const keyedTree: KbqTreeSelectNode[] = [
            {
                name: 'Status',
                nameKey: 'filters.status',
                value: 'status',
                children: [{ name: 'Active', nameKey: 'filters.active', value: 'active', children: null }]
            }
        ];

        beforeEach(() => {
            translations.set({ 'filters.status': 'Status', 'filters.active': 'Active' });

            TestBed.configureTestingModule({
                imports: [KbqFilterBarModule, TestComponent],
                providers: [kbqFilterBarNameResolverProvider(resolver)]
            })
                .overrideComponent(KbqPipeMultiTreeSelectComponent, {
                    set: {
                        providers: [{ provide: KbqBasePipe, useExisting: KbqPipeMultiTreeSelectComponent }]
                    }
                })
                .compileComponents();

            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        const pipe = (): KbqPipeMultiTreeSelectComponent => getPipeComponent();

        it('should resolve node and trigger names and update without changing selection', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiTreeSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiTreeSelect,
                    values: keyedTree,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: ['status'] })]);
            fixture.detectChanges();

            const component = pipe();
            const statusNode = component.treeControl.dataNodes.find((node) => node.value === 'status')!;

            expect(component.treeControl.getViewValue(statusNode)).toBe('Status');

            const original = component.data.value;

            translations.set({ 'filters.status': 'Stato', 'filters.active': 'Attivo' });
            fixture.detectChanges();

            expect(component.treeControl.getViewValue(statusNode)).toBe('Stato');
            expect(component.data.value).toBe(original);
        });

        it('should keep the stored fallback for unkeyed nodes without invoking the resolver', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'MultiTreeSelect',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.MultiTreeSelect,
                    values: [{ name: 'Plain', value: 'plain', children: null }],
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: ['plain'] })]);
            fixture.detectChanges();

            const component = pipe();
            const node = component.treeControl.dataNodes.find((item) => item.value === 'plain')!;

            expect(component.treeControl.getViewValue(node)).toBe('Plain');
            expect(resolver).not.toHaveBeenCalled();
        });
    });
});

const PERSISTED_KEY = 'multi-tree-selection-count';

const PERSISTED_TREE: KbqTreeSelectNode[] = [
    {
        name: 'Shop 1',
        value: 'shop',
        children: [
            { name: 'Sausage', value: 'sausage', children: null },
            { name: 'Cheese', value: 'cheese', children: null }
        ]
    },
    {
        name: 'Folder 1',
        value: 'folder',
        children: [{ name: 'File 1', value: 'file-1', children: null }]
    }
];

/** Store the persisted-restore spec seeds before the bar reads it. */
class MemoryStateStore implements KbqStateStore {
    private readonly values = new Map<string, unknown>();

    getState(key: string): unknown {
        return this.values.has(key) ? JSON.parse(JSON.stringify(this.values.get(key))) : null;
    }

    setState(key: string, state: unknown): void {
        this.values.set(key, JSON.parse(JSON.stringify(state)));
    }

    removeState(key: string): void {
        this.values.delete(key);
    }
}

@Component({
    selector: 'test-persisted-multi-tree',
    imports: [KbqFilterBarModule],
    template: `
        <kbq-filter-bar
            [pipeTemplates]="pipeTemplates"
            [stateSavingKey]="stateSavingKey"
            [useStateSaving]="true"
            [(filter)]="activeFilter"
        >
            <kbq-filters [filters]="filters" />
            @for (pipe of renderedPipes; track pipe) {
                <ng-container *kbqPipe="pipe" />
            }
        </kbq-filter-bar>
    `
})
class PersistedMultiTree {
    stateSavingKey = PERSISTED_KEY;
    activeFilter: KbqFilter | null = null;

    /** Pipes drawn after restore, so the first check does not render a filter that arrives mid-cycle. */
    renderedPipes: KbqPipe[] = [];
    filters: KbqFilter[] = [
        {
            name: 'TestFilter',
            readonly: false,
            disabled: false,
            changed: false,
            saved: true,
            pipes: []
        }
    ];
    pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'MultiTreeSelect',
            id: PIPE_TEMPLATE_ID,
            type: KbqPipeTypes.MultiTreeSelect,
            values: PERSISTED_TREE,
            selectionCount: 'leaves',
            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
}

describe('KbqPipeMultiTreeSelectComponent persisted selectionCount', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqFilterBarModule, PersistedMultiTree]
        })
            .overrideComponent(KbqPipeMultiTreeSelectComponent, {
                set: {
                    providers: [{ provide: KbqBasePipe, useExisting: KbqPipeMultiTreeSelectComponent }]
                }
            })
            .compileComponents();
    });

    afterEach(() => vi.useRealTimers());

    it('should follow a later template mode after applyPendingState strips selectionCount', async () => {
        vi.useFakeTimers();

        const store = new MemoryStateStore();

        store.setState(PERSISTED_KEY, {
            name: 'TestFilter',
            changed: true,
            pipes: [{ id: PIPE_TEMPLATE_ID, value: ['shop', 'sausage', 'cheese'] }]
        });
        TestBed.overrideProvider(KBQ_STATE_STORE, { useValue: store });

        const fixture = TestBed.createComponent(PersistedMultiTree);

        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        const bar: KbqFilterBar = fixture.debugElement.query(By.directive(KbqFilterBar)).componentInstance;
        const restored = bar.filter()!.pipes[0];

        expect(restored.selectionCount).toBeUndefined();

        fixture.componentInstance.renderedPipes = bar.filter()!.pipes;
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('kbq-badge').textContent.trim()).toBe('2');

        fixture.componentInstance.pipeTemplates = [
            { ...fixture.componentInstance.pipeTemplates[0], selectionCount: 'branches' }
        ];
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        expect(bar.filter()!.pipes[0].selectionCount).toBeUndefined();
        expect(fixture.nativeElement.querySelector('kbq-badge').textContent.trim()).toBe('1');
    });
});
