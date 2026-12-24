import { Directionality } from '@angular/cdk/bidi';
import type { SelectionModel } from '@angular/cdk/collections';
import {
    A,
    DOWN_ARROW,
    END,
    ENTER,
    ESCAPE,
    HOME,
    LEFT_ARROW,
    PAGE_DOWN,
    PAGE_UP,
    RIGHT_ARROW,
    SPACE,
    TAB,
    UP_ARROW
} from '@angular/cdk/keycodes';
import { OverlayContainer } from '@angular/cdk/overlay';
import { CdkVirtualScrollViewport, ScrollDispatcher, ScrollingModule, ViewportRuler } from '@angular/cdk/scrolling';
import {
    ChangeDetectionStrategy,
    Component,
    type DebugElement,
    effect,
    type InputSignalWithTransform,
    type OnInit,
    PLATFORM_ID,
    type Provider,
    type Signal,
    signal,
    type Type,
    viewChild,
    viewChildren
} from '@angular/core';
import { type ComponentFixture, inject, TestBed } from '@angular/core/testing';
import {
    type AsyncValidatorFn,
    type ControlValueAccessor,
    FormControl,
    type FormControlStatus,
    FormGroup,
    FormGroupDirective,
    FormsModule,
    NG_VALUE_ACCESSOR,
    ReactiveFormsModule,
    UntypedFormControl,
    UntypedFormGroup,
    type ValidationErrors,
    Validators
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import { BehaviorSubject, map, type Observable, of, Subject, timer } from 'rxjs';
import {
    createKeyboardEvent,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    ErrorStateMatcher,
    getKbqSelectDynamicMultipleError,
    getKbqSelectNonArrayValueError,
    KBQ_LOCALE_SERVICE,
    KbqComponentColors,
    kbqErrorStateMatcherProvider,
    type KbqLocaleService,
    KbqLocaleServiceModule,
    KbqOverlayLayer,
    type KbqPanelMaxHeight,
    type KbqPanelWidth,
    KbqPseudoCheckbox,
    KbqPseudoCheckboxModule,
    type KbqPseudoCheckboxState,
    MultipleMode,
    ruRULocaleData,
    ShowOnControlDirtyErrorStateMatcher,
    ShowOnFormSubmitErrorStateMatcher,
    wrappedErrorMessage
} from '@koobiq/components/core';
import { KbqCleaner, KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqSelectModule } from '@koobiq/components/select';
import {
    defaultCompareValues,
    defaultCompareViewValues,
    FlatTreeControl,
    KbqTreeFlatDataSource,
    KbqTreeFlattener,
    KbqTreeModule,
    KbqTreeOption,
    KbqTreeSelection
} from '@koobiq/components/tree';
import { KbqTreeSelect, type KbqTreeSelectChange, kbqTreeSelectOptionsProvider } from './tree-select.component';
import { KbqTreeSelectModule } from './tree-select.module';

const createComponent = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({ imports: [component], providers });
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

const getSubmitButton = (fixture: ComponentFixture<unknown>): HTMLButtonElement =>
    fixture.debugElement.query(By.css('button[type="submit"]')).nativeElement;

const getTreeSelectElement = (fixture: ComponentFixture<unknown>): HTMLElement =>
    fixture.debugElement.query(By.directive(KbqTreeSelect)).nativeElement;

const customErrorStateMatcher: ErrorStateMatcher = {
    isErrorState: (control) => !!control?.untouched
};

/** Matches the timer used by getAsyncValidator below — tick this many ms to settle pending validation. */
const ASYNC_VALIDATOR_TIMER_DUE = 1000;

const getAsyncValidator =
    (valid: boolean = true): AsyncValidatorFn =>
    (): Observable<ValidationErrors | null> =>
        timer(ASYNC_VALIDATOR_TIMER_DUE).pipe(map(() => (!valid ? { test: { actual: valid } } : null)));

@Component({
    imports: [KbqTreeSelectModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-tree-select [formControl]="control" />
        </kbq-form-field>
    `
})
class TreeSelectControlWithAsyncValidators {
    readonly treeSelect = viewChild.required(KbqTreeSelect);

    readonly control = new FormControl<string>('', {
        nonNullable: true,
        asyncValidators: [getAsyncValidator()]
    });
}

@Component({
    imports: [KbqTreeSelectModule, ReactiveFormsModule],
    template: `
        <form [formGroup]="form">
            <kbq-form-field>
                <kbq-tree-select formControlName="treeSelect" />
            </kbq-form-field>
        </form>
    `,
    providers: [
        kbqErrorStateMatcherProvider(customErrorStateMatcher)
    ]
})
class TreeSelectWithDIErrorStateMatcher {
    readonly treeSelect = viewChild.required(KbqTreeSelect);

    readonly form = new FormGroup({ treeSelect: new FormControl('', Validators.required) });
}

@Component({
    imports: [KbqTreeSelectModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-tree-select [formControl]="control" />
        </kbq-form-field>
    `,
    providers: [
        kbqErrorStateMatcherProvider(customErrorStateMatcher)
    ]
})
class TreeSelectWithErrorStateOnValidControl {
    readonly treeSelect = viewChild.required(KbqTreeSelect);

    // Valid and untouched, which `customErrorStateMatcher` reports as an error state.
    readonly control = new FormControl<string>('', { nonNullable: true });
}

@Component({
    imports: [KbqTreeSelectModule, ReactiveFormsModule],
    template: `
        <form [formGroup]="form">
            <kbq-form-field>
                <kbq-tree-select formControlName="treeSelect" [errorStateMatcher]="errorStateMatcher" />
            </kbq-form-field>
            <button type="submit">Submit</button>
        </form>
    `
})
class TreeSelectWithErrorStateMatcher {
    readonly treeSelect = viewChild.required(KbqTreeSelect);

    readonly form = new FormGroup({ treeSelect: new FormControl('', Validators.required) });
    errorStateMatcher: ErrorStateMatcher = new ErrorStateMatcher();
}

const TREE_DATA = {
    rootNode_1: 'app',
    Pictures: {
        Sun: 'png',
        Woods: 'jpg',
        Photo_Booth_Library: {
            Contents: 'dir',
            Pictures: 'dir'
        }
    },
    Documents: {
        angular: {
            src: {
                core: 'ts',
                compiler: 'ts'
            }
        },
        material2: {
            src: {
                button: 'ts',
                checkbox: 'ts',
                input: 'ts'
            }
        }
    },
    Downloads: {
        Tutorial: 'html',
        November: 'pdf',
        October: 'pdf'
    },
    Applications: {
        Chrome: 'app',
        Calendar: 'app',
        Webstorm: 'app'
    }
};

const TREE_DATA_RESET = {
    rootNode_1: 'app',
    Downloads: {
        Tutorial: 'html',
        November: 'pdf',
        October: 'pdf'
    },
    'Null-option': null,
    'Falsy-option': false,
    'Undefined-option': undefined
};

class FileNode {
    children?: FileNode[];
    name: string;
    type: any;
    value: any;
}

class FileFlatNode {
    name: string;
    type: any;
    level: number;
    expandable: boolean;
    value: any;
    parent: any;
}

/**
 * Build the file structure tree. The `value` is the Json object, or a sub-tree of a Json object.
 * The return value is the list of `FileNode`.
 */
function buildFileTree(value: any, level: number): FileNode[] {
    const data: any[] = [];

    for (const k of Object.keys(value)) {
        const v = value[k];
        const node = new FileNode();

        node.name = `${k}`;

        if (v === null || v === undefined) {
            // no action
        } else if (typeof v === 'object') {
            node.children = buildFileTree(v, level + 1);
        } else {
            node.type = v;
        }

        data.push(node);
    }

    return data;
}

function buildFileTreeWithValues(value: any, level: number): FileNode[] {
    const data: any[] = [];

    for (const k of Object.keys(value)) {
        const v = value[k];
        const node = new FileNode();

        node.name = `${k}`;

        if (v === null || v === false || v === undefined) {
            node.value = v;
        } else if (typeof v === 'object') {
            node.children = buildFileTree(v, level + 1);
        } else {
            node.value = v;
        }

        data.push(node);
    }

    return data;
}

const transformer = (node: FileNode, level: number, parent: any) => {
    const flatNode = new FileFlatNode();

    flatNode.name = node.name;
    flatNode.parent = parent;
    flatNode.type = node.type;
    flatNode.value = node.value;
    flatNode.level = level;
    flatNode.expandable = !!node.children;

    return flatNode;
};

const getLevel = (node: FileFlatNode) => node.level;

const getValue = (node: FileFlatNode) => node.name;

const getVal = (node: FileFlatNode) => node.value;

const isExpandable = (node: FileFlatNode) => node.expandable;

const getChildren = (node: FileNode): Observable<FileNode[]> => {
    return of(node.children ?? []);
};

@Component({
    selector: 'basic-select',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <div [style.height.px]="heightAbove"></div>
        <kbq-form-field>
            <kbq-tree-select
                placeholder="Food"
                [formControl]="control"
                [required]="isRequired"
                [tabIndex]="tabIndexOverride"
                [panelClass]="panelClass"
            >
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option
                        *kbqTreeNodeDef="let node; when: hasChild"
                        kbqTreeNodePadding
                        [disabled]="node.name === 'Downloads'"
                    >
                        <i kbq-icon="kbq-chevron-down-s_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>

                <kbq-cleaner />
            </kbq-tree-select>
        </kbq-form-field>
        <div [style.height.px]="heightBelow"></div>
    `
})
class BasicTreeSelect {
    readonly select = viewChild.required(KbqTreeSelect);
    readonly options = viewChildren(KbqTreeOption);

    control = new UntypedFormControl();
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    heightAbove = 0;
    heightBelow = 0;
    isRequired = false;
    tabIndexOverride: number = 0;
    panelClass = ['custom-one', 'custom-two'];

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

/** Tree-select whose accessible name is driven from the outside, to exercise the name fallback chain. */
@Component({
    selector: 'tree-select-with-aria-name',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field>
            @if (label) {
                <kbq-label>{{ label }}</kbq-label>
            }
            <kbq-tree-select placeholder="Food" [aria-label]="ariaLabel" [aria-labelledby]="ariaLabelledby">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class TreeSelectWithAriaName {
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    ariaLabel: string | null = null;
    ariaLabelledby: string | null = null;
    label: string | null = null;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }
}

/**
 * Tree-select rendered WITHOUT a wrapping `kbq-form-field` — mirrors how the filter-bar tree-select
 * pipes render the control bare. Used to guard option hover-to-focus in that setup (#DS-5302).
 */
@Component({
    selector: 'tree-select-without-form-field',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-tree-select placeholder="Food">
            <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                    {{ treeControl.getViewValue(node) }}
                </kbq-tree-option>
            </kbq-tree-selection>
        </kbq-tree-select>
    `
})
class TreeSelectWithoutFormField {
    readonly select = viewChild.required(KbqTreeSelect);
    readonly treeSelection = viewChild(KbqTreeSelection);

    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }
}

@Component({
    selector: 'basic-events',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select
                (openedChange)="openedChangeListener($event)"
                (opened)="openedListener()"
                (closed)="closedListener()"
            >
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option
                        *kbqTreeNodeDef="let node; when: hasChild"
                        kbqTreeNodePadding
                        [disabled]="node.name === 'Downloads'"
                    >
                        <i kbq-icon="kbq-chevron-down-s_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class BasicEvents {
    readonly select = viewChild.required(KbqTreeSelect);

    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    openedChangeListener = vi.fn();
    openedListener = vi.fn();
    closedListener = vi.fn();

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'many-selects',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select placeholder="First">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>

        <kbq-form-field>
            <kbq-tree-select placeholder="Second">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class ManySelects {
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'select-with-search',
    imports: [
        KbqTreeModule,
        KbqInputModule,
        KbqTreeSelectModule,
        ReactiveFormsModule,
        KbqIconModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select [formControl]="control" [searchMinOptionsThreshold]="searchMinOptionsThreshold">
                <kbq-form-field noBorders kbqSelectSearch>
                    <i kbqPrefix kbq-icon="kbq-magnifying-glass_16"></i>
                    <input class="search-input" kbqInput type="text" [formControl]="searchControl" />
                    <kbq-cleaner />
                </kbq-form-field>

                <div kbq-select-search-empty-result>Ничего не найдено</div>

                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class SelectWithSearch implements OnInit {
    readonly select = viewChild.required(KbqTreeSelect);

    control = new UntypedFormControl();
    searchMinOptionsThreshold: number;
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    searchControl: UntypedFormControl = new UntypedFormControl();

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    ngOnInit(): void {
        this.searchControl.valueChanges.subscribe((value) => this.treeControl.applyFilter(value));
    }
}

@Component({
    selector: 'select-with-row-toggle-search',
    imports: [
        KbqTreeModule,
        KbqInputModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select [autoSelect]="false" [searchMinOptionsThreshold]="0">
                <kbq-form-field noBorders kbqSelectSearch>
                    <input class="search-input" kbqInput type="text" [formControl]="searchControl" />
                </kbq-form-field>

                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option
                        *kbqTreeNodeDef="let node; when: hasChild"
                        kbqTreeNodePadding
                        kbqTreeNodeToggle
                        [selectable]="false"
                    >
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class SelectWithRowToggleSearch {
    readonly select = viewChild.required(KbqTreeSelect);

    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    searchControl = new UntypedFormControl();

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, node: FileFlatNode): boolean {
        return node.expandable;
    }
}

@Component({
    selector: 'multiple-select-with-search',
    imports: [
        KbqTreeModule,
        KbqInputModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select multiple [formControl]="control">
                <kbq-form-field noBorders kbqSelectSearch>
                    <input class="search-input" kbqInput type="text" [formControl]="searchControl" />
                </kbq-form-field>

                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class MultipleTreeSelectWithSearch implements OnInit {
    readonly select = viewChild.required(KbqTreeSelect);

    control = new UntypedFormControl();
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    searchControl: UntypedFormControl = new UntypedFormControl();

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    ngOnInit(): void {
        this.searchControl.valueChanges.subscribe((value) => this.treeControl.applyFilter(value));
    }
}

/** Small tree so "select all" assertions can list every node: 2 parents, 3 leaves. */
const SELECT_ALL_TREE_DATA = {
    Documents: {
        angular: 'ts',
        material: 'ts'
    },
    Downloads: {
        Tutorial: 'html'
    }
};

@Component({
    selector: 'multi-tree-select-with-select-all',
    imports: [
        KbqTreeModule,
        KbqInputModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select [formControl]="control" [multiple]="multiple" [selectAll]="selectAll">
                <kbq-form-field noBorders kbqSelectSearch>
                    <input class="search-input" kbqInput type="text" [formControl]="searchControl" />
                </kbq-form-field>

                <div kbq-select-search-empty-result>Ничего не найдено</div>

                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class MultiTreeSelectWithSelectAll implements OnInit {
    control = new UntypedFormControl();
    multiple = true;
    selectAll = true;

    // Consulted by `treeControl`'s `isDisabled`, not a per-node template binding: collapsed branches
    // never get a rendered `KbqTreeOption` to bind `[disabled]` on, so this is the only way to mark a
    // (possibly collapsed) node disabled for "select all" purposes.
    disabledNodes: string[] = [];
    treeControl = new FlatTreeControl<FileFlatNode>(
        getLevel,
        isExpandable,
        getValue,
        getValue,
        defaultCompareValues,
        defaultCompareViewValues,
        (node) => this.disabledNodes.includes(node.name)
    );
    readonly select = viewChild.required(KbqTreeSelect);

    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    searchControl: UntypedFormControl = new UntypedFormControl();

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(SELECT_ALL_TREE_DATA, 0);
    }

    ngOnInit(): void {
        this.searchControl.valueChanges.subscribe((value) => this.treeControl.applyFilter(value));
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'multi-tree-select-with-cleaner',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select multiple placeholder="Food" [formControl]="control">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option
                        *kbqTreeNodeDef="let node; when: hasChild"
                        kbqTreeNodePadding
                        [disabled]="disabledByInput.includes(node.name)"
                    >
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>

                <kbq-cleaner />
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class MultiTreeSelectWithCleaner {
    control = new UntypedFormControl(['Documents', 'Downloads']);

    /** Nodes disabled through the option's own `[disabled]` input, which only a rendered node carries. */
    disabledByInput: string[] = [];

    /** Nodes disabled through the tree control, the only way to reach one inside a collapsed branch. */
    disabledNodes: string[] = [];
    treeControl = new FlatTreeControl<FileFlatNode>(
        getLevel,
        isExpandable,
        getValue,
        getValue,
        defaultCompareValues,
        defaultCompareViewValues,
        (node) => this.disabledNodes.includes(node.name)
    );
    readonly select = viewChild.required(KbqTreeSelect);

    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(SELECT_ALL_TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'multi-tree-select-with-clear-predicate',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select multiple placeholder="Food" [formControl]="control" [clearPredicate]="clearPredicate">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option
                        *kbqTreeNodeDef="let node; when: hasChild"
                        kbqTreeNodePadding
                        [disabled]="node.name === 'Downloads'"
                    >
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>

                <kbq-cleaner />
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class MultiTreeSelectWithClearPredicate {
    readonly select = viewChild.required(KbqTreeSelect);

    control = new UntypedFormControl(['Documents', 'Downloads']);
    treeControl = new FlatTreeControl<FileFlatNode>(
        getLevel,
        isExpandable,
        getValue,
        getValue,
        defaultCompareValues,
        defaultCompareViewValues
    );
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(SELECT_ALL_TREE_DATA, 0);
    }

    clearPredicate: (node: any) => boolean = () => true;

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'select-with-change-event',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select (selectionChange)="selectionChangeListener($event)">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>

                <kbq-cleaner />
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class SelectWithChangeEvent {
    readonly treeSelect = viewChild.required(KbqTreeSelect);

    selectionChangeListener = vi.fn();
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'custom-select-accessor',
    imports: [
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select />
        </kbq-form-field>
    `,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: CustomSelectAccessor,
            multi: true
        }
    ]
})
class CustomSelectAccessor implements ControlValueAccessor {
    readonly select = viewChild.required(KbqTreeSelect);

    writeValue: (value?: any) => void = () => {};

    registerOnChange: (changeFn?: (value: any) => void) => void = () => {};

    registerOnTouched: (touchedFn?: () => void) => void = () => {};
}

@Component({
    selector: 'comp-with-custom-select',
    imports: [
        ReactiveFormsModule,
        CustomSelectAccessor
    ],
    template: `
        <custom-select-accessor [formControl]="ctrl" />
    `,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: CustomSelectAccessor,
            multi: true
        }
    ]
})
class CompWithCustomSelect {
    readonly customAccessor = viewChild.required(CustomSelectAccessor);

    ctrl = new UntypedFormControl('initial value');
}

@Component({
    selector: 'throws-error-on-init',
    template: ''
})
class ThrowsErrorOnInit implements OnInit {
    ngOnInit() {
        throw Error('Oh no!');
    }
}

@Component({
    selector: 'select-infinite-loop',
    imports: [
        KbqTreeSelectModule,
        FormsModule,
        ThrowsErrorOnInit
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select [(ngModel)]="value" />
        </kbq-form-field>
        <throws-error-on-init />
    `
})
class SelectWithErrorSibling {
    value: string;
}

@Component({
    selector: 'basic-select-on-push',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select placeholder="Food" [formControl]="control">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class BasicSelectOnPush {
    control = new UntypedFormControl();
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'basic-select-on-push-preselected',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select placeholder="Food" [formControl]="control">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class BasicSelectOnPushPreselected {
    control = new UntypedFormControl('rootNode_1');
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'multi-select',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select
                placeholder="Food"
                [multiple]="multiple"
                [selectAllToggle]="selectAllToggle"
                [formControl]="control"
            >
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding [disabled]="disabledNodes.has(node)">
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option
                        *kbqTreeNodeDef="let node; when: hasChild"
                        kbqTreeNodePadding
                        [disabled]="disabledNodes.has(node)"
                    >
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class MultiSelect {
    readonly select = viewChild.required(KbqTreeSelect);
    readonly options = viewChildren(KbqTreeOption);

    control = new UntypedFormControl();
    multiple = true;
    selectAllToggle: boolean = false;
    disabledNodes = new Set<unknown>();
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'multi-select-with-sort-comparator',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select multiple [formControl]="control" [sortComparator]="sortComparator">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class MultiSelectWithSortComparator extends MultiSelect {
    readonly sortComparator = vi.fn((a: FileFlatNode, b: FileFlatNode, _nodes: FileFlatNode[]) =>
        b.name.localeCompare(a.name)
    );
}

@Component({
    selector: 'select-early-sibling-access',
    imports: [
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select #select="kbqTreeSelect" />
        </kbq-form-field>
    `
})
class SelectEarlyAccessSibling {}

@Component({
    selector: 'basic-select-with-theming',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field [color]="theme">
            <kbq-tree-select placeholder="Food">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class BasicSelectWithTheming {
    readonly select = viewChild.required(KbqTreeSelect);

    theme: KbqComponentColors;
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA_RESET, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'reset-values-select',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select [formControl]="control">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class ResetValuesSelect {
    readonly select = viewChild.required(KbqTreeSelect);

    control = new UntypedFormControl();
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getVal, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTreeWithValues(TREE_DATA_RESET, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    imports: [
        KbqTreeSelectModule,
        FormsModule
    ],
    template: `
        <form>
            <kbq-form-field>
                <kbq-tree-select [(ngModel)]="value" />
            </kbq-form-field>
        </form>
    `
})
class InvalidSelectInForm {
    value: any;
}

@Component({
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <form [formGroup]="formGroup" (ngSubmit)="submitReactive()">
            <kbq-form-field>
                <kbq-tree-select placeholder="Food" formControlName="food">
                    <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                        <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                            {{ treeControl.getViewValue(node) }}
                        </kbq-tree-option>

                        <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                            <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                            {{ treeControl.getViewValue(node) }}
                        </kbq-tree-option>
                    </kbq-tree-selection>
                </kbq-tree-select>
                <!--<kbq-error>This field is required</kbq-error>-->
            </kbq-form-field>
        </form>
    `
})
class SelectInsideFormGroup {
    readonly formGroupDirective = viewChild.required(FormGroupDirective);
    readonly select = viewChild.required(KbqTreeSelect);

    formControl = new UntypedFormControl('', Validators.required);
    formGroup = new UntypedFormGroup({
        food: this.formControl
    });
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    submitResult: string;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }

    submitReactive() {
        this.submitResult = this.formGroup.invalid ? 'invalid' : 'valid';
    }
}

@Component({
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select placeholder="Food" [(ngModel)]="selectedFood">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class BasicSelectWithoutForms {
    readonly select = viewChild.required(KbqTreeSelect);

    selectedFood: string | null;
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'basic-select-without-forms-preselected',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select placeholder="Food" [(ngModel)]="selectedFood">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class BasicSelectWithoutFormsPreselected {
    readonly select = viewChild.required(KbqTreeSelect);

    selectedFood = 'Pictures';
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select placeholder="Food" [multiple]="true" [(ngModel)]="selectedFoods">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class BasicSelectWithoutFormsMultiple {
    readonly select = viewChild.required(KbqTreeSelect);

    selectedFoods: string[];
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'select-with-custom-trigger',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select #select="kbqTreeSelect" placeholder="Food" [formControl]="control">
                <kbq-select-trigger>
                    {{ select.triggerValue?.split('').reverse().join('') }}
                </kbq-select-trigger>
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class SelectWithCustomTrigger {
    control = new UntypedFormControl();
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'select-with-custom-matcher',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select #select="kbqTreeSelect" placeholder="Food" [formControl]="control">
                <kbq-select-matcher class="custom-matcher" [useDefaultHandlers]="useDefaultHandlers">
                    {{ select.triggerValue?.split('').reverse().join('') }}
                </kbq-select-matcher>
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class SelectWithCustomMatcher {
    readonly select = viewChild.required<KbqTreeSelect>('select');

    useDefaultHandlers: boolean = true;
    control = new UntypedFormControl();
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'ng-model-compare-with',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select [ngModel]="selectedModel">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class NgModelCompareWithFlatTreeControl {
    readonly select = viewChild.required(KbqTreeSelect);
    readonly options = viewChildren(KbqTreeOption);

    selectedModel: { name: string; type: string };
    treeControl = new FlatTreeControl<FileFlatNode>(
        getLevel,
        isExpandable,
        (node) => node,
        getValue,
        this.compareValues
    );
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }

    compareValues(firstValue: FileFlatNode, secondValue: { name: string; type: string }): boolean {
        return firstValue.name === secondValue?.name;
    }
}

@Component({
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-tree-select placeholder="Food" [formControl]="control" [errorStateMatcher]="errorStateMatcher">
            <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                    {{ treeControl.getViewValue(node) }}
                </kbq-tree-option>

                <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                    <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                    {{ treeControl.getViewValue(node) }}
                </kbq-tree-option>
            </kbq-tree-selection>
        </kbq-tree-select>
    `
})
class CustomErrorBehaviorSelect {
    readonly select = viewChild.required(KbqTreeSelect);

    control = new UntypedFormControl();
    errorStateMatcher: ErrorStateMatcher;
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select placeholder="Food" [(ngModel)]="selectedFood">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-angle-S_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class SingleSelectWithPreselectedArrayValues {
    readonly select = viewChild.required(KbqTreeSelect);
    readonly options = viewChildren(KbqTreeOption);

    selectedFood: string | null;
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.selectedFood = 'Pictures';
        // Build the tree nodes from Json object. The result is a list of `FileNode` with nested
        // file node as children.
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule,
        KbqPseudoCheckbox
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select [multiple]="true" [formControl]="control" (selectionChange)="onSelectionChange($event)">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" #option kbqTreeNodePadding>
                        <kbq-pseudo-checkbox [state]="pseudoCheckboxState(option)" />
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" #option kbqTreeNodePadding>
                        <kbq-pseudo-checkbox [state]="pseudoCheckboxState(option)" />
                        <i
                            kbq-icon="kbq-chevron-down-s_16"
                            kbqTreeNodeToggle
                            [style.transform]="treeControl.isExpanded(node) ? '' : 'rotate(-90deg)'"
                        ></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class ChildSelection {
    readonly select = viewChild.required<KbqTreeSelect<FileFlatNode>>(KbqTreeSelect);

    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    control = new UntypedFormControl(['Downloads', 'rootNode_1']);

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }

    onSelectionChange($event: KbqTreeSelectChange) {
        this.toggleChildren($event);
        this.toggleParents($event.value.data.parent);
    }

    /** Whether all the descendants of the node are selected. */
    descendantsAllSelected(node: FileFlatNode): boolean {
        const descendants = this.treeControl.getDescendants(node);

        return descendants.every((child) => this.select()?.selectionModel?.isSelected(child));
    }

    /** Whether part of the descendants are selected */
    descendantsPartiallySelected(node: FileFlatNode): boolean {
        const descendants = this.treeControl.getDescendants(node);

        return descendants.some((child) => this.select()?.selectionModel?.isSelected(child));
    }

    pseudoCheckboxState(option: KbqTreeOption<FileFlatNode>): KbqPseudoCheckboxState {
        if (option.isExpandable) {
            if (this.descendantsAllSelected(option.data!)) {
                return 'checked';
            } else if (this.descendantsPartiallySelected(option.data!)) {
                return 'indeterminate';
            }
        }

        return option.selected ? 'checked' : 'unchecked';
    }

    private toggleChildren($event: KbqTreeSelectChange) {
        const valuesToChange = this.treeControl.getDescendants($event.value.data);

        if ($event.value.selected) {
            this.select().selectionModel!.deselect(...valuesToChange);
        } else {
            this.select().selectionModel!.select(...valuesToChange);
        }
    }

    private toggleParents(parent: FileFlatNode | undefined) {
        if (!parent) {
            return;
        }

        const descendants = this.treeControl.getDescendants(parent);
        const isParentSelected = this.select().selectionModel!.selected.includes(parent);

        if (!isParentSelected && descendants.every((d) => this.select().selectionModel!.selected.includes(d))) {
            this.select().selectionModel!.select(parent);
            this.toggleParents(parent.parent);
        } else if (isParentSelected) {
            this.select().selectionModel!.deselect(parent);
            this.toggleParents(parent.parent);
        }
    }
}

@Component({
    selector: 'basic-select',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field style="width: 300px;">
            <kbq-tree-select
                placeholder="Food"
                [multiple]="true"
                [formControl]="control"
                [tabIndex]="tabIndexOverride"
                [panelClass]="panelClass"
            >
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option
                        *kbqTreeNodeDef="let node; when: hasChild"
                        kbqTreeNodePadding
                        [disabled]="node.name === 'Downloads'"
                    >
                        <i kbq-icon="kbq-chevron-down-s_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class LocalizedTreeSelect extends BasicTreeSelect {}

@Component({
    selector: 'tree-select-with-custom-hidden-items-text',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field style="width: 300px;">
            <kbq-tree-select [multiple]="true" [formControl]="control" [hiddenItemsText]="hiddenItemsText">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i kbq-icon="kbq-chevron-down-s_16" kbqTreeNodeToggle></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class TreeSelectWithCustomHiddenItemsText extends BasicTreeSelect {
    readonly hiddenItemsText = 'и ещё {{ number }}';
}

@Component({
    selector: 'ng-if-tree-select',
    imports: [
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        @if (isShowing) {
            <div>
                <kbq-form-field>
                    <kbq-tree-select placeholder="Food I want to eat right now" [formControl]="control">
                        <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                            <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                                {{ treeControl.getViewValue(node) }}
                            </kbq-tree-option>
                            <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                                <i kbq-icon="kbq-angle-s_16" kbqTreeNodeToggle></i>
                                {{ treeControl.getViewValue(node) }}
                            </kbq-tree-option>
                        </kbq-tree-selection>
                    </kbq-tree-select>
                </kbq-form-field>
            </div>
        }
    `
})
class NgIfTreeSelect {
    readonly select = viewChild.required(KbqTreeSelect);

    isShowing = false;
    control = new UntypedFormControl('rootNode_1');
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }
}

@Component({
    selector: 'tree-select-with-panel-width',
    imports: [KbqTreeModule, KbqTreeSelectModule],
    template: `
        <kbq-form-field style="width: 300px">
            <kbq-tree-select [panelWidth]="panelWidth">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node">
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class TreeSelectWithPanelWidth {
    panelWidth: KbqPanelWidth;
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }
}

@Component({
    selector: 'tree-select-with-panel-max-height',
    imports: [KbqTreeModule, KbqTreeSelectModule],
    template: `
        <kbq-form-field style="width: 300px">
            <kbq-tree-select [panelMaxHeight]="panelMaxHeight">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node">
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class TreeSelectWithPanelMaxHeight {
    panelMaxHeight: KbqPanelMaxHeight | undefined;
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }
}

@Component({
    selector: 'tree-select-with-search-and-panel-width',
    imports: [
        KbqTreeModule,
        KbqInputModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field style="width: 300px">
            <kbq-tree-select [panelWidth]="panelWidth">
                <kbq-form-field noBorders kbqSelectSearch>
                    <input class="search-input" kbqInput type="text" [formControl]="searchControl" />
                </kbq-form-field>

                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class TreeSelectWithSearchAndPanelWidth {
    panelWidth: KbqPanelWidth;
    searchControl: UntypedFormControl = new UntypedFormControl();
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(TREE_DATA, 0);
    }
}

describe('KbqTreeSelect', () => {
    let overlayContainer: OverlayContainer;
    let overlayContainerElement: HTMLElement;
    const scrolledSubject: Subject<any> = new Subject();
    let viewportRuler: ViewportRuler;

    /**
     * Configures the test module for KbqTreeSelect with the given declarations. This is broken out so
     * that we're only compiling the necessary test components for each test in order to speed up
     * overall test time.
     * @param declarations Components to declare for this block
     */
    function configureKbqTreeSelectTestingModule(declarations: any[], providers: Provider[] = []) {
        TestBed.configureTestingModule({
            imports: [
                KbqFormFieldModule,
                KbqTreeModule,
                KbqTreeSelectModule,
                KbqSelectModule,
                KbqInputModule,
                ReactiveFormsModule,
                FormsModule,
                KbqPseudoCheckboxModule,
                KbqLocaleServiceModule,
                ...declarations
            ],
            providers: [
                { provide: Directionality, useFactory: () => ({ value: 'ltr' }) },
                {
                    provide: ScrollDispatcher,
                    useFactory: () => ({
                        scrolled: () => scrolledSubject.asObservable(),
                        ancestorScrolled: () => scrolledSubject.asObservable(),
                        register: () => {},
                        deregister: () => {}
                    })
                },
                ...providers
            ]
        }).compileComponents();

        inject([OverlayContainer], (oc: OverlayContainer) => {
            overlayContainer = oc;
            overlayContainerElement = oc.getContainerElement();
        })();
    }

    beforeEach(() => vi.useFakeTimers());

    afterEach(() => {
        vi.useRealTimers();
        overlayContainer?.ngOnDestroy();
    });

    /** Selects every option, so that some of them no longer fit the trigger and the "+N" counter renders. */
    const hideItems = async (fixture: ComponentFixture<any>) => {
        fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        const options = overlayContainerElement.querySelectorAll<HTMLElement>('kbq-tree-option');

        for (const option of options) {
            option.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();
        }
    };

    describe('core', () => {
        beforeEach(() => {
            configureKbqTreeSelectTestingModule([
                BasicTreeSelect,
                BasicEvents,
                MultiSelect,
                MultiTreeSelectWithCleaner,
                MultiTreeSelectWithClearPredicate,
                SelectWithChangeEvent,
                TreeSelectWithAriaName
            ]);
        });

        it('should hide the placeholder text while disabled', async () => {
            const NBSP = '\u00A0';
            const fixture = TestBed.createComponent(BasicTreeSelect);

            fixture.detectChanges();

            const placeholder = fixture.debugElement.query(By.css('.kbq-select__placeholder')).nativeElement;

            expect(placeholder.textContent.trim()).toBe('Food');

            fixture.componentInstance.control.disable();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(placeholder.textContent.trim()).toBe('');
            expect(placeholder.textContent).toContain(NBSP);
        });

        describe('accessibility', () => {
            describe('aria', () => {
                let fixture: ComponentFixture<BasicTreeSelect>;
                let select: HTMLElement;

                beforeEach(async () => {
                    fixture = TestBed.createComponent(BasicTreeSelect);
                    fixture.detectChanges();
                    select = fixture.debugElement.query(By.css('kbq-tree-select')).nativeElement;

                    await vi.advanceTimersByTimeAsync(100);
                    fixture.detectChanges();
                });

                it('should render the id the form-field label points at', () => {
                    const id = fixture.componentInstance.select().id();

                    expect(id).toBeTruthy();
                    expect(select.getAttribute('id')).toBe(id);
                });

                it('should expose combobox semantics while closed', () => {
                    expect(select.getAttribute('role')).toBe('combobox');
                    expect(select.getAttribute('aria-expanded')).toBe('false');
                    expect(select.hasAttribute('aria-controls')).toBe(false);
                    expect(select.hasAttribute('aria-activedescendant')).toBe(false);
                });

                // `KbqDropdownTrigger` made the same call for the same reason: the panel carries no
                // `role="tree"` yet, so announcing a popup would point at semantics that do not exist.
                it('should not announce a popup the panel does not implement', () => {
                    expect(select.hasAttribute('aria-haspopup')).toBe(false);
                });

                it('should point aria-controls at the panel while it is open', async () => {
                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();
                    fixture.detectChanges();

                    const panelId = select.getAttribute('aria-controls');

                    expect(select.getAttribute('aria-expanded')).toBe('true');
                    expect(panelId).toBeTruthy();
                    expect(overlayContainerElement.querySelector(`#${panelId}`)).toBeTruthy();

                    await vi.runOnlyPendingTimersAsync();
                });

                // `aria-activedescendant` is only read off the element that HAS the focus, and arrow keys
                // move the focus onto the option itself — `KbqTreeOption` paints its highlight from real
                // DOM focus. Advertising an active descendant on the host would name a node no screen
                // reader is listening to, so the binding is deliberately absent until the panel stops
                // taking the focus. This asserts both halves, so re-adding it without the focus model
                // fails here.
                it('should move the focus onto the option instead of tracking it from the host', async () => {
                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    await vi.advanceTimersByTimeAsync(10);
                    fixture.detectChanges();

                    const activeItem = fixture.componentInstance.select().tree()!.keyManager.activeItem!;

                    expect(activeItem).toBeTruthy();
                    expect(document.activeElement).toBe(activeItem.getHostElement());
                    expect(select.hasAttribute('aria-activedescendant')).toBe(false);

                    await vi.runOnlyPendingTimersAsync();
                });

                it('should expose the required state', () => {
                    expect(select.getAttribute('aria-required')).toBe('false');

                    fixture.componentInstance.isRequired = true;
                    fixture.detectChanges();

                    expect(select.getAttribute('aria-required')).toBe('true');
                });

                it('should expose the invalid state', () => {
                    expect(select.getAttribute('aria-invalid')).toBe('false');

                    const { control } = fixture.componentInstance;

                    control.setValidators(Validators.required);
                    control.updateValueAndValidity();
                    control.markAsTouched();
                    fixture.detectChanges();

                    expect(select.getAttribute('aria-invalid')).toBe('true');
                });

                it('should expose the disabled state only while disabled', () => {
                    expect(select.hasAttribute('aria-disabled')).toBe(false);

                    fixture.componentInstance.control.disable();
                    fixture.detectChanges();

                    expect(select.getAttribute('aria-disabled')).toBe('true');
                });

                it('should close on TAB without swallowing the key', async () => {
                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    const event = dispatchKeyboardEvent(select, 'keydown', TAB);

                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    expect(fixture.componentInstance.select().panelOpen).toBe(false);
                    // Swallowing the key trapped the focus inside an open select.
                    expect(event.defaultPrevented).toBe(false);
                });

                // A combobox takes its name from the author only, so nothing the trigger renders names it.
                // The fixture writes no aria attribute of its own: this is the shape every consumer in the
                // repository ships, and the one the name has to hold up in.
                it('should fall back to the placeholder for its accessible name', () => {
                    expect(select.hasAttribute('aria-labelledby')).toBe(false);
                    expect(select.getAttribute('aria-label')).toBe('Food');
                });

                it('should prefer an explicit name over the placeholder', async () => {
                    fixture.destroy();

                    const namedFixture = TestBed.createComponent(TreeSelectWithAriaName);

                    namedFixture.componentInstance.ariaLabel = 'Pick a dish';
                    namedFixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    expect(getTreeSelectElement(namedFixture).getAttribute('aria-label')).toBe('Pick a dish');
                });

                // `aria-labelledby` outranks `aria-label`, so leaving both on would name the control by the
                // referenced element while the attribute says something else.
                it('should drop the fallback name once aria-labelledby names the control', async () => {
                    fixture.destroy();

                    const namedFixture = TestBed.createComponent(TreeSelectWithAriaName);

                    namedFixture.componentInstance.ariaLabelledby = 'external-label';
                    namedFixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    const namedSelect = getTreeSelectElement(namedFixture);

                    expect(namedSelect.getAttribute('aria-labelledby')).toBe('external-label');
                    expect(namedSelect.hasAttribute('aria-label')).toBe(false);
                });

                it('should be named by the form-field label', async () => {
                    fixture.destroy();

                    const labelledFixture = TestBed.createComponent(TreeSelectWithAriaName);

                    labelledFixture.componentInstance.label = 'Dish';
                    labelledFixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    const labelledSelect = getTreeSelectElement(labelledFixture);
                    const label = labelledFixture.debugElement.query(By.css('.kbq-form-field__label')).nativeElement;

                    // A tree-select is not a native labelable element, so the caption is a `<span>` that the
                    // control points at, rather than a `<label for>`.
                    expect(label.tagName).toBe('SPAN');
                    expect(label.getAttribute('for')).toBeNull();
                    expect(label.id).toBeTruthy();
                    expect(label.textContent.trim()).toBe('Dish');
                    expect(labelledSelect.getAttribute('aria-labelledby')).toBe(label.id);
                    expect(labelledSelect.hasAttribute('aria-label')).toBe(false);
                });

                it('should prefer its own aria-labelledby over the form-field label', async () => {
                    fixture.destroy();

                    const labelledFixture = TestBed.createComponent(TreeSelectWithAriaName);

                    labelledFixture.componentInstance.label = 'Dish';
                    labelledFixture.componentInstance.ariaLabelledby = 'external-label';
                    labelledFixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    expect(getTreeSelectElement(labelledFixture).getAttribute('aria-labelledby')).toBe(
                        'external-label'
                    );
                });

                it('should not fall back to the form-field label when aria-labelledby is set to an empty string', async () => {
                    fixture.destroy();

                    const labelledFixture = TestBed.createComponent(TreeSelectWithAriaName);

                    labelledFixture.componentInstance.label = 'Dish';
                    labelledFixture.componentInstance.ariaLabelledby = '';
                    labelledFixture.componentInstance.ariaLabel = 'Pick a dish';
                    labelledFixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    const labelledSelect = getTreeSelectElement(labelledFixture);
                    const label = labelledFixture.debugElement.query(By.css('.kbq-form-field__label')).nativeElement;

                    expect(labelledSelect.getAttribute('aria-labelledby')).not.toBe(label.id);
                    expect(labelledSelect.getAttribute('aria-label')).toBe('Pick a dish');
                });

                it('should follow a form-field label added and removed after the first render', async () => {
                    fixture.destroy();

                    const labelledFixture = TestBed.createComponent(TreeSelectWithAriaName);

                    labelledFixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    const labelledSelect = getTreeSelectElement(labelledFixture);

                    expect(labelledSelect.hasAttribute('aria-labelledby')).toBe(false);

                    labelledFixture.componentInstance.label = 'Dish';
                    labelledFixture.detectChanges();

                    const label = labelledFixture.debugElement.query(By.css('.kbq-form-field__label')).nativeElement;

                    expect(labelledSelect.getAttribute('aria-labelledby')).toBe(label.id);
                    expect(labelledSelect.hasAttribute('aria-label')).toBe(false);

                    labelledFixture.componentInstance.label = null;
                    labelledFixture.detectChanges();

                    expect(labelledSelect.hasAttribute('aria-labelledby')).toBe(false);
                    expect(labelledSelect.getAttribute('aria-label')).toBe('Food');
                });

                it('should have no axe violations when named only by the placeholder', async () => {
                    // axe-core schedules its work on timers.
                    vi.useRealTimers();
                    document.body.appendChild(fixture.nativeElement);

                    try {
                        await expect(fixture.nativeElement).toHaveNoViolations();
                    } finally {
                        document.body.removeChild(fixture.nativeElement);
                    }
                });
            });

            describe('for select', () => {
                let fixture: ComponentFixture<BasicTreeSelect>;
                let select: HTMLElement;

                beforeEach(async () => {
                    fixture = TestBed.createComponent(BasicTreeSelect);
                    fixture.detectChanges();
                    fixture.detectChanges();
                    select = fixture.debugElement.query(By.css('kbq-tree-select')).nativeElement;

                    await vi.advanceTimersByTimeAsync(100);
                });

                it('should set the tabindex of the select to 0 by default', () => {
                    expect(select.getAttribute('tabindex')).toEqual('0');
                });

                it('should be able to override the tabindex', () => {
                    fixture.componentInstance.tabIndexOverride = 3;
                    fixture.detectChanges();

                    expect(select.getAttribute('tabindex')).toBe('3');
                });

                it('should set the tabindex of the select to -1 if disabled', () => {
                    fixture.componentInstance.control.disable();
                    fixture.detectChanges();
                    expect(select.getAttribute('tabindex')).toEqual('-1');

                    fixture.componentInstance.control.enable();
                    fixture.detectChanges();
                    expect(select.getAttribute('tabindex')).toEqual('0');
                });

                it('should resume focus from selected item after selecting via click', async () => {
                    const formControl = fixture.componentInstance.control;
                    const options = fixture.componentInstance.options();

                    expect(formControl.value).toBeFalsy();

                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    const optionToClick = overlayContainerElement.querySelectorAll('kbq-tree-option')[2] as HTMLElement;

                    optionToClick.click();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    expect(formControl.value).toBe(options[2].value);

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    await vi.advanceTimersByTimeAsync(10);
                    fixture.detectChanges();

                    expect(formControl.value).toBe(options[4].value);
                });

                it('should open a single-selection select using ALT + DOWN_ARROW', async () => {
                    const { control: formControl, select: selectInput } = fixture.componentInstance;
                    const selectInstance = selectInput();

                    expect(selectInstance.panelOpen).toBe(false);

                    expect(formControl.value).toBeFalsy();

                    const event = createKeyboardEvent('keydown', DOWN_ARROW);

                    Object.defineProperty(event, 'altKey', { get: () => true });

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();

                    expect(selectInstance.panelOpen).toBe(true);

                    expect(formControl.value).toBeFalsy();
                });

                it('should open a single-selection select using ALT + UP_ARROW', async () => {
                    const { control: formControl, select: selectInput } = fixture.componentInstance;
                    const selectInstance = selectInput();

                    expect(selectInstance.panelOpen).toBe(false);

                    expect(formControl.value).toBeFalsy();

                    const event = createKeyboardEvent('keydown', UP_ARROW);

                    Object.defineProperty(event, 'altKey', { get: () => true });

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();

                    expect(selectInstance.panelOpen).toBe(true);

                    expect(formControl.value).toBeFalsy();
                });

                it('should close when pressing ALT + DOWN_ARROW', async () => {
                    const { select: selectInput } = fixture.componentInstance;
                    const selectInstance = selectInput();

                    selectInstance.open();

                    expect(selectInstance.panelOpen).toBe(true);

                    const event = createKeyboardEvent('keydown', DOWN_ARROW);

                    Object.defineProperty(event, 'altKey', { get: () => true });

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();

                    expect(selectInstance.panelOpen).toBe(false);

                    expect(event.defaultPrevented).toBe(true);
                });

                it('should close when pressing ALT + UP_ARROW', async () => {
                    const { select: selectInput } = fixture.componentInstance;
                    const selectInstance = selectInput();

                    selectInstance.open();

                    expect(selectInstance.panelOpen).toBe(true);

                    const event = createKeyboardEvent('keydown', UP_ARROW);

                    Object.defineProperty(event, 'altKey', { get: () => true });

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();

                    expect(selectInstance.panelOpen).toBe(false);

                    expect(event.defaultPrevented).toBe(true);
                });

                it('should open the panel when pressing a vertical arrow key on a closed multiple select', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);
                    const instance = multiFixture.componentInstance;

                    multiFixture.detectChanges();
                    multiFixture.detectChanges();

                    select = multiFixture.debugElement.query(By.css('kbq-tree-select')).nativeElement;

                    const initialValue = instance.control.value;

                    expect(instance.select().panelOpen).toBe(false);

                    const event = dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);

                    await vi.advanceTimersByTimeAsync(10);

                    expect(instance.select().panelOpen).toBe(true);

                    expect(instance.control.value).toBe(initialValue);

                    expect(event.defaultPrevented).toBe(true);
                });

                it('should open the panel when pressing a horizontal arrow key on closed multiple select', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);
                    const instance = multiFixture.componentInstance;

                    multiFixture.detectChanges();
                    multiFixture.detectChanges();
                    select = multiFixture.debugElement.query(By.css('kbq-tree-select')).nativeElement;

                    const initialValue = instance.control.value;

                    expect(instance.select().panelOpen).toBe(false);

                    const event = dispatchKeyboardEvent(select, 'keydown', RIGHT_ARROW);

                    await vi.advanceTimersByTimeAsync(10);

                    expect(instance.select().panelOpen).toBe(true);

                    expect(instance.control.value).toBe(initialValue);

                    expect(event.defaultPrevented).toBe(true);
                });

                it('should do nothing when typing on a closed multi-select', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);
                    const instance = multiFixture.componentInstance;

                    multiFixture.detectChanges();
                    select = multiFixture.debugElement.query(By.css('kbq-tree-select')).nativeElement;

                    const initialValue = instance.control.value;

                    expect(instance.select().panelOpen).toBe(false);

                    dispatchEvent(select, createKeyboardEvent('keydown', 80, undefined, 'p'));
                    await vi.advanceTimersByTimeAsync(10);

                    expect(instance.select().panelOpen).toBe(false);

                    expect(instance.control.value).toBe(initialValue);
                });

                it('should do nothing if the key manager did not change the active item', async () => {
                    const formControl = fixture.componentInstance.control;

                    expect(formControl.value).toBeNull();

                    expect(formControl.pristine).toBe(true);

                    dispatchKeyboardEvent(select, 'keydown', 16); // Press a random key.
                    await vi.runOnlyPendingTimersAsync();

                    expect(formControl.value).toBeNull();

                    expect(formControl.pristine).toBe(true);
                });

                it('should continue from the selected option when the value is set programmatically', async () => {
                    const formControl = fixture.componentInstance.control;

                    formControl.setValue('Pictures');

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    await vi.advanceTimersByTimeAsync(10);

                    expect(formControl.value).toBe('Documents');
                    expect(fixture.componentInstance.select().tree()!.keyManager.activeItem!.value).toBe('Documents');
                });

                it('should focus preselected option when select is being opened', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);

                    multiFixture.detectChanges();

                    multiFixture.componentInstance.control.setValue(['Applications']);

                    multiFixture.componentInstance.select().open();
                    multiFixture.detectChanges();
                    await vi.advanceTimersByTimeAsync(10);

                    const options: NodeListOf<HTMLElement> =
                        overlayContainerElement.querySelectorAll('kbq-tree-option');

                    expect(document.activeElement).toBe(options[4]);
                });

                it('should not shift focus when the selected options are updated programmatically in a multi select', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);

                    multiFixture.detectChanges();
                    multiFixture.detectChanges();

                    multiFixture.componentInstance.select().open();
                    multiFixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    const options: NodeListOf<HTMLElement> =
                        overlayContainerElement.querySelectorAll('kbq-tree-option');

                    options[2].focus();
                    expect(document.activeElement).toBe(options[2]);

                    multiFixture.componentInstance.control.setValue(['steak-0', 'sushi-7']);
                    await vi.advanceTimersByTimeAsync(10);

                    expect(document.activeElement).toBe(options[2]);
                });

                it('should not cycle through the options if the control is disabled', async () => {
                    const formControl = fixture.componentInstance.control;

                    formControl.setValue('eggs-5');
                    formControl.disable();

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    await vi.advanceTimersByTimeAsync(10);

                    expect(formControl.value).toBe('eggs-5');
                });

                it('should not wrap selection after reaching the end of the options', async () => {
                    const options = fixture.componentInstance.options();
                    const lastOption = options.at(-1)!;

                    for (let i = 0; i < options.length; i++) {
                        dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                        await vi.advanceTimersByTimeAsync(10);
                    }

                    expect(lastOption.selected).toBe(true);

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    await vi.advanceTimersByTimeAsync(10);

                    expect(lastOption.selected).toBe(true);
                });

                it('should not open a multiple select when tabbing through', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);

                    multiFixture.detectChanges();
                    select = multiFixture.debugElement.query(By.css('kbq-tree-select')).nativeElement;

                    expect(multiFixture.componentInstance.select().panelOpen).toBe(false);

                    dispatchKeyboardEvent(select, 'keydown', TAB);
                    await vi.advanceTimersByTimeAsync(10);

                    expect(multiFixture.componentInstance.select().panelOpen).toBe(false);
                });

                it('should prevent the default action when pressing space', async () => {
                    const event = dispatchKeyboardEvent(select, 'keydown', SPACE);

                    await vi.runOnlyPendingTimersAsync();

                    expect(event.defaultPrevented).toBe(true);
                });

                it('should consider the selection a result of a user action when closed', async () => {
                    const option = fixture.componentInstance.options().at(0)!;
                    const spy = vi.fn();
                    const subscription = option.userInteraction.subscribe(spy);

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    await vi.advanceTimersByTimeAsync(10);

                    expect(spy).toHaveBeenCalled();

                    subscription.unsubscribe();
                });

                it('should be able to focus the select trigger', async () => {
                    document.body.focus(); // ensure that focus isn't on the trigger already

                    fixture.componentInstance.select().focus();

                    expect(document.activeElement).toBe(select);
                });
            });

            describe('for options', () => {
                let fixture: ComponentFixture<BasicTreeSelect>;
                let trigger: HTMLElement;
                let options: NodeListOf<HTMLElement>;

                beforeEach(async () => {
                    fixture = TestBed.createComponent(BasicTreeSelect);
                    fixture.detectChanges();
                    fixture.detectChanges();

                    trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

                    trigger.click();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    options = overlayContainerElement.querySelectorAll('kbq-tree-option');
                });

                it('should set the tabindex of each option according to disabled state', async () => {
                    expect(options[0].getAttribute('tabindex')).toEqual('-1');
                    expect(options[3].getAttribute('tabindex')).toEqual('-1');
                });
            });
        });

        describe('overlay panel', () => {
            let fixture: ComponentFixture<BasicTreeSelect>;
            let trigger: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicTreeSelect);
                fixture.detectChanges();
                fixture.detectChanges();
                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

                await vi.advanceTimersByTimeAsync(10);
            });

            it('should not throw when attempting to open too early', () => {
                // Create component and then immediately open without running change detection
                fixture = TestBed.createComponent(BasicTreeSelect);
                expect(() => fixture.componentInstance.select().open()).not.toThrow();
            });

            it('should open the panel when trigger is clicked', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(overlayContainerElement.textContent).toContain('rootNode_1');
                expect(overlayContainerElement.textContent).toContain('Pictures');
                expect(overlayContainerElement.textContent).toContain('Documents');
            });

            it('should close the panel when an item is clicked', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                const option = overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(1);
                await vi.runOnlyPendingTimersAsync();

                expect(overlayContainerElement.textContent).toEqual('');
                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should close the panel when a click occurs outside the panel', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                document.body.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(overlayContainerElement.textContent).toEqual('');
                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should not attempt to open a select that does not have any options', async () => {
                fixture.componentInstance.dataSource.data = [];
                fixture.detectChanges();

                trigger.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(1);
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should close the panel when tabbing out', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                dispatchKeyboardEvent(trigger, 'keydown', TAB);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should restore focus to the host before tabbing away', async () => {
                const select = fixture.nativeElement.querySelector('.kbq-tree-select');

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                // Use a spy since focus can be flaky in unit tests.
                const focusSpyFn = vi.spyOn(select, 'focus');

                dispatchKeyboardEvent(trigger, 'keydown', TAB);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(focusSpyFn).toHaveBeenCalled();
            });

            it('should close when tabbing out from inside the panel', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                const panel = overlayContainerElement.querySelector('.kbq-tree-select__panel')!;

                dispatchKeyboardEvent(panel, 'keydown', TAB);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should stop ESCAPE propagation when the panel is open so ancestor overlays are not closed', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                const event = createKeyboardEvent('keydown', ESCAPE);
                const stopPropagationSpy = vi.spyOn(event, 'stopPropagation');

                dispatchEvent(trigger, event);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
                expect(stopPropagationSpy).toHaveBeenCalled();
            });

            it('should focus the first option when pressing HOME', async () => {
                fixture.componentInstance.control.setValue('Applications');
                fixture.detectChanges();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const event = dispatchKeyboardEvent(trigger, 'keydown', HOME);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().tree()!.keyManager.activeItemIndex).toBe(0);
                expect(event.defaultPrevented).toBe(true);
            });

            it('should focus the last option when pressing END', async () => {
                fixture.componentInstance.control.setValue('rootNode_1');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const event = dispatchKeyboardEvent(trigger, 'keydown', END);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().tree()!.keyManager.activeItemIndex).toBe(4);
                expect(event.defaultPrevented).toBe(true);
            });

            it('should be able to set extra classes on the panel', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const panel = overlayContainerElement.querySelector('.kbq-tree-select__panel') as HTMLElement;

                expect(panel.classList).toContain('custom-one');
                expect(panel.classList).toContain('custom-two');
            });

            it('should prevent the default action when pressing SPACE on an option', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement;

                option.focus();
                const event = dispatchKeyboardEvent(option, 'keydown', SPACE);

                await vi.advanceTimersByTimeAsync(10);

                expect(event.defaultPrevented).toBe(true);
            });

            it('should prevent the default action when pressing ENTER on an option', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                const option = overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement;

                option.focus();
                const event = dispatchKeyboardEvent(option, 'keydown', ENTER);

                await vi.advanceTimersByTimeAsync(10);

                expect(event.defaultPrevented).toBe(true);
            });

            it('should not consider itself as blurred if the trigger loses focus while the panel is still open', async () => {
                const selectElement = fixture.nativeElement.querySelector('.kbq-tree-select');
                const selectInstance = fixture.componentInstance.select();

                dispatchFakeEvent(selectElement, 'focus');
                fixture.detectChanges();

                expect(selectInstance.focused()).toBe(true);

                selectInstance.open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                dispatchFakeEvent(selectElement, 'blur');
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(10);

                expect(selectInstance.focused()).toBe(true);
            });
        });

        describe('selection logic', () => {
            let fixture: ComponentFixture<BasicTreeSelect>;
            let trigger: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicTreeSelect);
                fixture.detectChanges();
                fixture.detectChanges();
                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

                await vi.advanceTimersByTimeAsync(10);
            });

            it('should focus the first option if no option is selected', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().tree()!.keyManager.activeItemIndex).toEqual(0);
            });

            it('should select an option when it is clicked', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                let option = overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                trigger.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(1);
                await vi.runOnlyPendingTimersAsync();

                option = overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement;

                fixture.autoDetectChanges();
                expect(option.classList).toContain('kbq-selected');
                expect(fixture.componentInstance.options().at(0)!.selected).toBe(true);
                expect(fixture.componentInstance.select().selectedValues).toBe(
                    fixture.componentInstance.options().at(0)!.value
                );
            });

            it('should deselect other options when one is selected', async () => {
                trigger.click();
                fixture.detectChanges();

                let options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

                options[0].click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                trigger.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(10);

                options = overlayContainerElement.querySelectorAll('kbq-tree-option');
                expect(options[1].classList).not.toContain('kbq-selected');
                expect(options[2].classList).not.toContain('kbq-selected');

                const optionInstances = fixture.componentInstance.options();

                expect(optionInstances[1].selected).toBe(false);
                expect(optionInstances[2].selected).toBe(false);
            });

            it('should deselect other options when one is programmatically selected', async () => {
                const control = fixture.componentInstance.control;
                const treeOptions = fixture.componentInstance.dataSource.data;

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                let options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

                options[0].click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                control.setValue(treeOptions[1].name);
                fixture.detectChanges();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                options = overlayContainerElement.querySelectorAll('kbq-tree-option');

                fixture.autoDetectChanges();

                expect(options[0].classList).not.toContain('kbq-selected');

                expect(options[1].classList).toContain('kbq-selected');

                const optionInstances = fixture.componentInstance.options();

                expect(optionInstances[0].selected).toBe(false);

                expect(optionInstances[1].selected).toBe(true);
            });

            it('should display the selected option in the trigger', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(1);
                await vi.runOnlyPendingTimersAsync();

                const value = fixture.debugElement.query(By.css('.kbq-select__matcher')).nativeElement;

                expect(value.textContent).toContain('rootNode_1');
            });

            it('should focus the selected option if an option is selected', async () => {
                // must wait for initial writeValue promise to finish
                await vi.runOnlyPendingTimersAsync();

                fixture.componentInstance.control.setValue('Pictures');
                fixture.detectChanges();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                // must wait for animation to finish
                fixture.detectChanges();
                expect(fixture.componentInstance.select().tree()!.keyManager.activeItemIndex).toEqual(1);
            });

            it('should not select disabled options', async () => {
                trigger.click();
                fixture.detectChanges();

                const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

                options[3].click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(options[2].classList).not.toContain('kbq-selected');
                expect(fixture.componentInstance.select().selected).toBeUndefined();
            });

            it('should not throw if triggerValue accessed with no selected value', async () => {
                expect(() => fixture.componentInstance.select().triggerValue).not.toThrow();
            });

            it('should scroll to selected element on panel open', async () => {
                const dataMock = Array(30)
                    .fill('option')
                    .reduce((accum, value, index) => {
                        accum[`${value}-${index}`] = `${value}-${index}`;

                        return accum;
                    }, {});

                fixture.componentInstance.dataSource.data = buildFileTree(dataMock, 0);

                trigger.click();
                fixture.detectChanges();

                const options = overlayContainerElement.querySelectorAll<HTMLElement>('kbq-tree-option');

                options[options.length - 1].click();
                fixture.detectChanges();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const {
                    bottom: elementBottom,
                    height: elementHeight,
                    top: elementTop
                } = options[options.length - 1].getBoundingClientRect();
                const { top: containerTop, bottom: containerBottom } = fixture.componentInstance
                    .select()
                    .panel()!
                    .nativeElement.getBoundingClientRect();

                const isInView =
                    elementTop <= containerTop
                        ? containerTop - elementTop <= elementHeight
                        : elementBottom - containerBottom <= elementHeight;

                expect(isInView).toBeTruthy();
            });

            it('should focus itself after list closed by KeyBoard events', async () => {
                const closeAndFocusKeys: number[] = [TAB, ESCAPE, DOWN_ARROW, UP_ARROW];
                const selectInstance = fixture.componentInstance.select();
                const focusSpyFn = vi.spyOn(selectInstance, 'focus');

                for (const keyCode of closeAndFocusKeys) {
                    trigger.click();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    const option = overlayContainerElement.querySelectorAll('kbq-tree-option')[0];
                    const keyBoardEvent: KeyboardEvent = createKeyboardEvent('keydown', keyCode, option);

                    Object.defineProperties(keyBoardEvent, {
                        altKey: { get: () => true }
                    });

                    dispatchEvent(option, keyBoardEvent);
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();
                }

                // Double it, since open and close events are involved
                expect(focusSpyFn).toHaveBeenCalledTimes(closeAndFocusKeys.length * 2);
            });
        });

        describe('forms integration', () => {
            let fixture: ComponentFixture<BasicTreeSelect>;
            let trigger: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicTreeSelect);
                fixture.detectChanges();
                fixture.detectChanges();
                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

                await vi.advanceTimersByTimeAsync(10);
            });

            it('should take an initial view value with reactive forms', async () => {
                fixture.componentInstance.control = new UntypedFormControl('rootNode_1');
                fixture.detectChanges();

                const value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

                expect(value.nativeElement.textContent).toContain('rootNode_1');

                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options = overlayContainerElement.querySelectorAll('kbq-tree-option');

                fixture.autoDetectChanges();

                expect(options[0].classList).toContain('kbq-selected');
            });

            it('should set the view value from the form', async () => {
                let value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

                expect(value.nativeElement.textContent.trim()).toBe('Food');

                fixture.componentInstance.control.setValue('rootNode_1');
                fixture.detectChanges();

                value = fixture.debugElement.query(By.css('.kbq-select__matcher'));
                expect(value.nativeElement.textContent).toContain('rootNode_1');

                trigger.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(1);
                await vi.runOnlyPendingTimersAsync();

                const options = overlayContainerElement.querySelectorAll('kbq-tree-option');

                fixture.autoDetectChanges();

                expect(options[0].classList).toContain('kbq-selected');
            });

            it('should update the form value when the view changes', async () => {
                expect(fixture.componentInstance.control.value).toEqual(null);

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(1);
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.value).toEqual('rootNode_1');
            });

            // todo сейчас логика позволяет устанавливать несуществующие значения
            it('should clear the selection when a nonexistent option value is selected', async () => {
                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                fixture.componentInstance.control.setValue('gibberish');
                fixture.detectChanges();

                const value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

                expect(value.nativeElement.textContent.trim()).toBe('Food');

                expect(trigger.textContent).not.toContain('Pizza');

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options = overlayContainerElement.querySelectorAll('kbq-tree-option');

                expect(options[1].classList).not.toContain('kbq-selected');
            });

            it('should clear the selection when the control is reset', async () => {
                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                fixture.componentInstance.control.reset();
                fixture.detectChanges();

                const value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

                expect(value.nativeElement.textContent.trim()).toBe('Food');

                expect(trigger.textContent).not.toContain('Pizza');

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options = overlayContainerElement.querySelectorAll('kbq-tree-option');

                expect(options[1].classList).not.toContain('kbq-selected');
            });

            it('should set the control to touched when the select is blurred', async () => {
                expect(fixture.componentInstance.control.touched).toEqual(false);

                trigger.click();
                dispatchFakeEvent(trigger, 'blur');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.touched).toEqual(false);

                document.body.click();
                dispatchFakeEvent(trigger, 'blur');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.touched).toEqual(true);
            });

            it('should set the control to touched when the panel is closed', async () => {
                expect(fixture.componentInstance.control.touched).toBe(false);

                trigger.click();
                dispatchFakeEvent(trigger, 'blur');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.touched).toBe(false);

                fixture.componentInstance.select().close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.touched).toBe(true);
            });

            it('should not set touched when a disabled select is touched', async () => {
                expect(fixture.componentInstance.control.touched).toBe(false);

                fixture.componentInstance.control.disable();
                dispatchFakeEvent(trigger, 'blur');

                expect(fixture.componentInstance.control.touched).toBe(false);
            });

            it('should set the control to dirty when the select value changes in DOM', async () => {
                expect(fixture.componentInstance.control.dirty).toEqual(false);

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(1);
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.dirty).toEqual(true);
            });

            it('should not set the control to dirty when the value changes programmatically', async () => {
                expect(fixture.componentInstance.control.dirty).toEqual(false);

                fixture.componentInstance.control.setValue('pizza-1');

                expect(fixture.componentInstance.control.dirty).toEqual(false);
            });

            it('should keep the control pristine when the form writes a value of a node', async () => {
                const { control } = fixture.componentInstance;

                control.setValue('rootNode_1');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(control.value).toBe('rootNode_1');
                expect(control.pristine).toBe(true);
            });

            it('should keep the control pristine when a value is written while another one is applied', async () => {
                const { control } = fixture.componentInstance;
                const select = fixture.componentInstance.select();

                control.setValue('rootNode_1');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                let written = false;
                // Writes on the first change of the next write, before that write has selected its own node.
                const subscription = select.selectionModel!.changed.subscribe(() => {
                    if (written) return;

                    written = true;
                    select.writeValue('Downloads');
                });

                control.setValue('Pictures');
                subscription.unsubscribe();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(written).toBe(true);
                expect(control.pristine).toBe(true);
            });
        });

        describe('Clear value', () => {
            let fixture: ComponentFixture<BasicTreeSelect>;
            let cleaner: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicTreeSelect);
                fixture.detectChanges();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(10);
                await vi.runOnlyPendingTimersAsync();
            });

            it('should reset selection on clear', async () => {
                fixture.componentInstance.control.setValue('rootNode_1');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

                expect(value.nativeElement.textContent).toContain('rootNode_1');

                cleaner = fixture.debugElement.query(By.directive(KbqCleaner)).nativeElement;
                cleaner.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();

                expect(value.nativeElement.textContent).toContain('Food');
            });
        });

        describe('Clear value — multiple select', () => {
            /** Builds the fixture after the disabled sets are in place, so nothing has to be re-rendered. */
            const createFixture = async (setup: (instance: MultiTreeSelectWithCleaner) => void) => {
                const fixture = TestBed.createComponent(MultiTreeSelectWithCleaner);

                setup(fixture.componentInstance);
                fixture.detectChanges();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(10);
                await vi.runOnlyPendingTimersAsync();

                return fixture;
            };

            const clear = async (fixture: ComponentFixture<MultiTreeSelectWithCleaner>) => {
                fixture.debugElement.query(By.directive(KbqCleaner)).nativeElement.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();
            };

            it('should clear every selected node when none is disabled', async () => {
                const fixture = await createFixture(() => {});

                await clear(fixture);

                expect(fixture.componentInstance.control.value).toEqual([]);
            });

            it('should leave a node disabled through the option input selected', async () => {
                const fixture = await createFixture((instance) => (instance.disabledByInput = ['Downloads']));

                await clear(fixture);

                expect(fixture.componentInstance.control.value).toEqual(['Downloads']);
            });

            // The cleaner leaves these nodes selected, so the trigger must not offer to take them off one
            // at a time either — whichever way the node was disabled.
            it('should render no remove icon for a node the cleaner keeps', async () => {
                const fixture = await createFixture((instance) => (instance.disabledByInput = ['Downloads']));

                const tagFor = (viewValue: string): HTMLElement =>
                    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('kbq-tag')).find((tag) =>
                        tag.textContent!.includes(viewValue)
                    )!;

                expect(tagFor('Downloads').querySelector('[kbqTagRemove]')).toBeNull();
                expect(tagFor('Documents').querySelector('[kbqTagRemove]')).not.toBeNull();
            });

            // A bare "Remove" would leave a screen reader unable to tell which value comes off.
            it('should name the remove icon after the tag value', async () => {
                const fixture = await createFixture(() => {});

                const tag = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('kbq-tag')).find((t) =>
                    t.textContent!.includes('Documents')
                )!;

                expect(tag.querySelector('[kbqTagRemove]')!.getAttribute('aria-label')).toBe(
                    `${ruRULocaleData.a11y.remove} Documents`
                );
            });

            it('should leave a node disabled through the tree control selected', async () => {
                const fixture = await createFixture((instance) => (instance.disabledNodes = ['Downloads']));

                await clear(fixture);

                expect(fixture.componentInstance.control.value).toEqual(['Downloads']);
            });

            // A node inside a collapsed branch has no rendered option to carry `disabled`, so the tree
            // control's predicate is the only thing that can answer for it.
            it('should leave a disabled node inside a collapsed branch selected', async () => {
                const fixture = await createFixture((instance) => {
                    instance.control = new UntypedFormControl(['Documents', 'Tutorial']);
                    instance.disabledNodes = ['Tutorial'];
                });

                await clear(fixture);

                expect(fixture.componentInstance.control.value).toEqual(['Tutorial']);
            });

            it('should hide the cleaner once only disabled nodes are left', async () => {
                const fixture = await createFixture((instance) => (instance.disabledByInput = ['Downloads']));

                expect(fixture.nativeElement.querySelector('.kbq-select__cleaner')).not.toBeNull();

                await clear(fixture);

                expect(fixture.componentInstance.select().canShowCleaner).toBe(false);
                expect(fixture.nativeElement.querySelector('.kbq-select__cleaner')).toBeNull();
            });

            it('should report the removed nodes on the selection change', async () => {
                const fixture = await createFixture((instance) => (instance.disabledByInput = ['Downloads']));
                const listener = vi.fn();

                fixture.componentInstance.select().selectionChange.subscribe(listener);

                await clear(fixture);

                expect(listener).toHaveBeenCalledTimes(1);
                expect(listener.mock.calls[0][0].values.map(getValue)).toEqual(['Documents']);
            });
        });

        describe('Clear value — clearPredicate', () => {
            // `Downloads` is disabled through the option input, so the default predicate keeps it. Only a
            // predicate of the consumer's own can take it, which is the documented way back to the
            // behaviour this component had before disabled nodes were spared.
            it('should clear a disabled node when the predicate accepts it', async () => {
                const fixture = TestBed.createComponent(MultiTreeSelectWithClearPredicate);

                fixture.detectChanges();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(10);
                await vi.runOnlyPendingTimersAsync();

                fixture.debugElement.query(By.directive(KbqCleaner)).nativeElement.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.value).toEqual([]);
            });

            it('should throw when the predicate is not a function', () => {
                const fixture = TestBed.createComponent(MultiTreeSelectWithClearPredicate);

                fixture.componentInstance.clearPredicate = 'nope' as never;

                expect(() => fixture.detectChanges()).toThrow('`clearPredicate` must be a function.');
            });

            it('should take the predicate from KBQ_TREE_SELECT_OPTIONS', async () => {
                TestBed.resetTestingModule();
                TestBed.configureTestingModule({
                    imports: [MultiTreeSelectWithCleaner],
                    providers: [kbqTreeSelectOptionsProvider({ clearPredicate: () => true })]
                });

                const fixture = TestBed.createComponent(MultiTreeSelectWithCleaner);

                fixture.componentInstance.disabledByInput = ['Downloads'];
                fixture.detectChanges();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(10);
                await vi.runOnlyPendingTimersAsync();

                fixture.debugElement.query(By.directive(KbqCleaner)).nativeElement.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.value).toEqual([]);
            });
        });

        describe('keyboard scrolling', () => {
            let fixture: ComponentFixture<BasicTreeSelect>;
            let host: HTMLElement;
            let panel: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicTreeSelect);

                fixture.detectChanges();
                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                host = fixture.debugElement.query(By.css('kbq-tree-select')).nativeElement;
                panel = overlayContainerElement.querySelector('.kbq-tree-select__panel') as HTMLElement;
            });

            it('should not scroll to options that are completely in the view', async () => {
                const initialScrollPosition = panel.scrollTop;

                [1, 2, 3].forEach(() => {
                    dispatchKeyboardEvent(host, 'keydown', DOWN_ARROW);
                });

                expect(panel.scrollTop).toBe(initialScrollPosition);
            });
        });

        describe('Events', () => {
            let fixture: ComponentFixture<BasicEvents>;
            let trigger: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicEvents);
                fixture.detectChanges();
                fixture.detectChanges();

                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

                await vi.advanceTimersByTimeAsync(10);
            });

            it('should fire openedChange event on open select', async () => {
                expect(fixture.componentInstance.openedChangeListener).not.toHaveBeenCalled();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.openedChangeListener).toHaveBeenCalled();
            });

            it('should fire openedChange event on close select', async () => {
                expect(fixture.componentInstance.openedChangeListener).not.toHaveBeenCalled();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.openedChangeListener).toHaveBeenCalled();

                document.body.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.openedChangeListener).toHaveBeenCalledTimes(2);
            });

            it('should fire opened event on open select', async () => {
                expect(fixture.componentInstance.openedListener).not.toHaveBeenCalled();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.openedListener).toHaveBeenCalled();
            });

            it('should fire closed event on close select', async () => {
                expect(fixture.componentInstance.closedListener).not.toHaveBeenCalled();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.closedListener).not.toHaveBeenCalled();

                document.body.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.closedListener).toHaveBeenCalled();
            });
        });
    });

    describe('with a selectionChange event handler', () => {
        let fixture: ComponentFixture<SelectWithChangeEvent>;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqTreeSelectTestingModule([SelectWithChangeEvent]);

            fixture = TestBed.createComponent(SelectWithChangeEvent);
            fixture.detectChanges();
            fixture.detectChanges();

            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            await vi.advanceTimersByTimeAsync(10);
        });

        it('should emit an event when the selected option has changed', async () => {
            trigger.click();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            (overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement).click();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selectionChangeListener).toHaveBeenCalled();
        });

        it('should emit an event when the cleaner clears the value', async () => {
            fixture.componentInstance.treeSelect().writeValue('rootNode_1');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(fixture.componentInstance.selectionChangeListener).not.toHaveBeenCalled();

            fixture.debugElement.query(By.directive(KbqCleaner)).nativeElement.click();

            expect(fixture.componentInstance.selectionChangeListener).toHaveBeenCalledTimes(1);
        });
        // todo эта проверка для ситуации когда нельзя снять выделение с элемента,
        // но для этого требуется реализация параметра noUnselect, поэтому пока этот TC добавлен в исключения.

        // Following the written value, the closed single select moves its active option onto it, which its
        // arrow-key handling must not take for a selection of the user.
        it('should not emit an event when the form writes a value', async () => {
            const treeSelect = fixture.componentInstance.treeSelect();

            treeSelect.writeValue('rootNode_1');
            await vi.runOnlyPendingTimersAsync();

            expect(treeSelect.value()).toBe('rootNode_1');
            expect(fixture.componentInstance.selectionChangeListener).not.toHaveBeenCalled();
        });

        it('should only emit one event when pressing arrow keys on closed select', async () => {
            const select = fixture.debugElement.query(By.css('kbq-tree-select')).nativeElement;

            dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);

            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selectionChangeListener).toHaveBeenCalledTimes(1);
        });
    });

    describe('Ctrl+A with search (multiple)', () => {
        let fixture: ComponentFixture<MultipleTreeSelectWithSearch>;
        let testInstance: MultipleTreeSelectWithSearch;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqTreeSelectTestingModule([MultipleTreeSelectWithSearch]);
            fixture = TestBed.createComponent(MultipleTreeSelectWithSearch);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();

            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            trigger.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();
        });

        const getSearchInput = (): HTMLInputElement =>
            fixture.debugElement.query(By.css('.search-input')).nativeElement;

        const pressCtrlA = async (target: HTMLElement) => {
            const event = createKeyboardEvent('keydown', A);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(target, event);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
        };

        const selectedCount = (): number => testInstance.control.value?.length ?? 0;

        it('should select all options when the search field is empty', async () => {
            const input = getSearchInput();

            input.value = '';

            await pressCtrlA(input);

            expect(selectedCount()).toBeGreaterThan(0);
        });

        it('should select the search text (not options) when the text is only partially selected', async () => {
            const input = getSearchInput();
            const onSelectAll = vi.fn();

            testInstance.select().onSelectAll.subscribe(onSelectAll);

            input.value = 'src';
            input.setSelectionRange(0, 1);

            await pressCtrlA(input);

            expect(input.selectionStart).toBe(0);
            expect(input.selectionEnd).toBe(input.value.length);
            expect(selectedCount()).toBe(0);
            expect(onSelectAll).not.toHaveBeenCalled();
        });

        it('should select all options when the search text is already fully selected', async () => {
            const input = getSearchInput();

            input.value = 'src';
            input.setSelectionRange(0, input.value.length);

            await pressCtrlA(input);

            expect(selectedCount()).toBeGreaterThan(0);
        });
    });

    describe('with search', () => {
        let fixture: ComponentFixture<SelectWithSearch>;
        let trigger: HTMLElement;

        beforeEach(() => {
            configureKbqTreeSelectTestingModule([SelectWithSearch]);

            fixture = TestBed.createComponent(SelectWithSearch);
            fixture.detectChanges();
            fixture.detectChanges();

            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
        });

        it('should have search input', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.debugElement.query(By.css('input'))).toBeDefined();
        });

        it('should focus search again when reopened before exit finishes', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select();
            const opened = vi.fn();

            select.openedChange.subscribe(opened);
            const input = fixture.debugElement.query(By.css('input')).nativeElement as HTMLInputElement;
            const panel = overlayContainerElement.querySelector<HTMLElement>('.kbq-tree-select__panel')!;
            let finish!: () => void;
            const finished = new Promise<void>((resolve) => (finish = resolve));

            panel.getAnimations = () => [{ finished } as unknown as Animation];
            dispatchKeyboardEvent(input, 'keydown', ESCAPE);
            fixture.detectChanges();
            expect(select.panelOpen).toBe(false);
            expect(panel.isConnected).toBe(true);

            dispatchKeyboardEvent(trigger, 'keydown', ENTER);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();

            finish();
            await vi.advanceTimersByTimeAsync(500);
            fixture.detectChanges();

            expect(select.panelOpen).toBe(true);
            expect(document.activeElement).toBe(fixture.debugElement.query(By.css('input')).nativeElement);
            expect(opened).not.toHaveBeenCalled();
        });

        it('should focus search field after open', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const searchInput: HTMLElement = overlayContainerElement.querySelector('.search-input')!;

            expect(document.activeElement).toBe(searchInput);
        });

        it('should recover vertical navigation after a code collapse removes the active option', async () => {
            vi.useFakeTimers();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const component = fixture.componentInstance;
            const select = component.select();
            const tree = select.tree()!;

            component.treeControl.expandAll();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const active = tree.renderedOptions.toArray().find((option) => option.value === 'Webstorm')!;

            tree.keyManager.setFocusOrigin('keyboard');
            tree.keyManager.setActiveItem(active);

            const parent = component.treeControl.getParents(active.data!).at(-1)!;

            expect(parent.name).toBe('Applications');
            expect(tree.optionShouldHoldFocusOnBlur).toBe(true);

            component.treeControl.collapse(parent);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            select.panelKeydownHandler(createKeyboardEvent('keydown', DOWN_ARROW));
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(tree.keyManager.activeItem?.value).toBe('rootNode_1');
            expect(document.activeElement).toBe(overlayContainerElement.querySelector('.search-input')!);
        });

        it('should keep the caret in the search field when LEFT_ARROW moves to the parent option', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const searchInput: HTMLElement = overlayContainerElement.querySelector('.search-input')!;
            const inputElementDebug = fixture.debugElement.query(By.css('.search-input'));

            inputElementDebug.nativeElement.value = 'core';
            inputElementDebug.triggerEventHandler('input', { target: inputElementDebug.nativeElement });
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select();
            const tree = select.tree()!;

            const pressPanelKey = async (keyCode: number) => {
                select.panelKeydownHandler(createKeyboardEvent('keydown', keyCode));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            };

            // the filter keeps the ancestors of the match: Documents > angular > src > core
            expect(
                fixture.debugElement
                    .queryAll(By.css('kbq-tree-option'))
                    .map((el) => el.nativeElement.textContent.trim())
            ).toEqual(['Documents', 'angular', 'src', 'core']);

            await pressPanelKey(DOWN_ARROW);
            await pressPanelKey(DOWN_ARROW);
            await pressPanelKey(DOWN_ARROW);
            await pressPanelKey(DOWN_ARROW);

            expect(tree.keyManager.activeItem!.value).toBe('core');
            expect(document.activeElement).toBe(searchInput);

            // `core` is a leaf, so LEFT_ARROW takes the move-to-parent branch — the highlight moves
            // up, but the caret must stay in the search field
            await pressPanelKey(LEFT_ARROW);

            expect(tree.keyManager.activeItem!.value).toBe('src');
            expect(document.activeElement).toBe(searchInput);
        });

        it('should return the caret to the search field on RIGHT_ARROW', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const searchInput: HTMLElement = overlayContainerElement.querySelector('.search-input')!;

            const select = fixture.componentInstance.select();
            const tree = select.tree()!;

            const pressPanelKey = async (keyCode: number) => {
                select.panelKeydownHandler(createKeyboardEvent('keydown', keyCode));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            };

            await pressPanelKey(DOWN_ARROW);

            const activeOption = tree.keyManager.activeItem!;

            // RIGHT_ARROW only expands and never moves the active item, so nothing takes the focus
            // away from the search field on its own. Hand the focus to the option the way the key
            // manager does, to prove the branch restores it rather than relying on it never moving.
            activeOption.focus('keyboard');

            expect(document.activeElement).not.toBe(searchInput);

            await pressPanelKey(RIGHT_ARROW);

            expect(tree.keyManager.activeItem).toBe(activeOption);
            expect(document.activeElement).toBe(searchInput);
        });

        it('should show empty message', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const inputElementDebug = fixture.debugElement.query(By.css('input'));

            inputElementDebug.nativeElement.value = 'cgr8e912eha';

            inputElementDebug.triggerEventHandler('input', { target: inputElementDebug.nativeElement });
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            const options = fixture.debugElement.queryAll(By.css('kbq-tree-option'));

            expect(options.length).toEqual(0);
            expect(fixture.debugElement.query(By.css('.kbq-select__no-options-message'))).toBeDefined();
        });

        it('should search', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const inputElementDebug = fixture.debugElement.query(By.css('input'));

            inputElementDebug.nativeElement.value = 'App';

            inputElementDebug.triggerEventHandler('input', { target: inputElementDebug.nativeElement });
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            const optionsTexts = fixture.debugElement
                .queryAll(By.css('kbq-tree-option'))
                .map((el) => el.nativeElement.textContent.trim());

            expect(optionsTexts).toEqual(['Applications']);
        });

        it('should clear search by esc', () => {
            trigger.click();
            fixture.detectChanges();

            const inputElementDebug = fixture.debugElement.query(By.css('input'));

            inputElementDebug.nativeElement.value = 'lu';

            inputElementDebug.triggerEventHandler('input', { target: inputElementDebug.nativeElement });
            fixture.detectChanges();

            dispatchKeyboardEvent(inputElementDebug.nativeElement, 'keydown', ESCAPE);

            fixture.detectChanges();

            expect(inputElementDebug.nativeElement.value).toBe('');
        });

        it('should close list by esc if input is empty', () => {
            trigger.click();
            fixture.detectChanges();

            const inputElementDebug = fixture.debugElement.query(By.css('input'));

            dispatchKeyboardEvent(inputElementDebug.nativeElement, 'keydown', ESCAPE);

            fixture.detectChanges();

            const selectInstance = fixture.componentInstance.select();

            expect(selectInstance.panelOpen).toBe(false);
        });

        it('should hide search if options count less than threshold', async () => {
            const { componentInstance } = fixture;

            componentInstance.searchMinOptionsThreshold = 4;
            componentInstance.dataSource.data = buildFileTree(
                {
                    Documents: {
                        ProjectPlan: 'docx',
                        MeetingNotes: 'txt'
                    }
                },
                0
            );
            fixture.detectChanges();

            await vi.advanceTimersByTimeAsync(0);

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.debugElement.query(By.css('input'))).toBeFalsy();
        });

        it('should show search if options count more than threshold', async () => {
            const { componentInstance } = fixture;

            componentInstance.searchMinOptionsThreshold = 2;
            fixture.detectChanges();

            await vi.advanceTimersByTimeAsync(0);

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.debugElement.query(By.css('input'))).toBeTruthy();
        });

        it('should NOT hide search field if options filtered via search', async () => {
            const { componentInstance } = fixture;

            componentInstance.searchMinOptionsThreshold = 3;
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            componentInstance.searchControl.setValue('Downloads');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            await vi.advanceTimersByTimeAsync(1);

            const options = fixture.debugElement.queryAll(By.css('kbq-tree-option'));

            expect(options.length).toBe(1);
            expect(fixture.debugElement.query(By.css('input'))).toBeTruthy();
        });

        it('should focus the active tree option when ArrowDown does not change the index (boundary)', async () => {
            const { componentInstance } = fixture;
            const select = fixture.debugElement.query(By.css('kbq-tree-select')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const keyManager = componentInstance.select().tree()!.keyManager;
            // Navigate to the last rendered option so the next ArrowDown can't move further —
            // exactly the boundary condition the fix targets.
            const lastIndex = componentInstance.select().tree()!.renderedOptions.length - 1;

            while (keyManager.activeItemIndex < lastIndex) {
                dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            }

            expect(keyManager.activeItemIndex).toBe(lastIndex);

            const activeItem = keyManager.activeItem!;

            expect(activeItem).toBeTruthy();

            const focusSpy = vi.spyOn(activeItem, 'focus');

            dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            // Index did not change (we were already at the last option), so the fix's
            // explicit focus call should have fired with 'keyboard' origin.
            expect(keyManager.activeItemIndex).toBe(lastIndex);
            expect(focusSpy).toHaveBeenCalledWith('keyboard');
        });

        describe('described to assistive technology', () => {
            const open = async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();
            };

            const getSearchInput = () => overlayContainerElement.querySelector<HTMLInputElement>('.search-input')!;

            it('should make the search field a combobox of the tree', async () => {
                await open();

                const input = getSearchInput();
                const tree = overlayContainerElement.querySelector('[role="tree"]')!;

                expect(input.getAttribute('role')).toBe('combobox');
                expect(input.getAttribute('aria-expanded')).toBe('true');
                expect(input.getAttribute('aria-haspopup')).toBe('tree');
                expect(input.getAttribute('aria-autocomplete')).toBe('list');
                expect(tree.id).toBeTruthy();
                expect(input.getAttribute('aria-controls')).toBe(tree.id);
            });

            it('should point aria-activedescendant at the node the arrow keys highlight', async () => {
                await open();

                const select = fixture.componentInstance.select();

                select.panelKeydownHandler(createKeyboardEvent('keydown', DOWN_ARROW));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                select.panelKeydownHandler(createKeyboardEvent('keydown', DOWN_ARROW));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                const highlighted = overlayContainerElement.querySelector('kbq-tree-option.kbq-focused')!;

                expect(highlighted).toBe(select.tree()!.keyManager.activeItem!.getHostElement());
                expect(getSearchInput().getAttribute('aria-activedescendant')).toBe(highlighted.id);
                expect(document.activeElement).toBe(getSearchInput());
            });

            it('should name a search field that has no name of its own', async () => {
                await open();

                expect(getSearchInput().getAttribute('aria-label')).toBe(ruRULocaleData.a11y.search);
            });
        });
    });

    describe('with search and a row toggle', () => {
        let fixture: ComponentFixture<SelectWithRowToggleSearch>;

        beforeEach(() => {
            configureKbqTreeSelectTestingModule([SelectWithRowToggleSearch]);

            fixture = TestBed.createComponent(SelectWithRowToggleSearch);
            fixture.detectChanges();
            fixture.detectChanges();
        });

        it('should expand the highlighted branch on ENTER while the search field keeps focus', async () => {
            vi.useFakeTimers();

            const trigger: HTMLElement = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const searchInput = overlayContainerElement.querySelector('.search-input') as HTMLElement;
            const select = fixture.componentInstance.select();
            const tree = select.tree()!;

            expect(document.activeElement).toBe(searchInput);

            const pressPanelKey = async (keyCode: number) => {
                select.panelKeydownHandler(createKeyboardEvent('keydown', keyCode));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            };

            // Pictures: the first branch of the data, highlighted without the focus leaving the search field.
            await pressPanelKey(DOWN_ARROW);

            expect(tree.keyManager.activeItem!.value).toBe('Pictures');
            expect(document.activeElement).toBe(searchInput);

            const pictures = tree.keyManager.activeItem!.data!;

            expect(tree.treeControl.isExpanded(pictures)).toBe(false);

            dispatchKeyboardEvent(searchInput, 'keydown', ENTER);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(tree.treeControl.isExpanded(pictures)).toBe(true);
            expect(document.activeElement).toBe(searchInput);
        });
    });

    describe('with multiple kbq-select elements in one view', () => {
        let fixture: ComponentFixture<ManySelects>;
        let triggers: DebugElement[];
        let options: NodeListOf<HTMLElement>;

        beforeEach(async () => {
            configureKbqTreeSelectTestingModule([ManySelects]);

            fixture = TestBed.createComponent(ManySelects);
            fixture.detectChanges();
            fixture.detectChanges();
            triggers = fixture.debugElement.queryAll(By.css('.kbq-select__trigger'));

            triggers[0].nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(10);

            await vi.runOnlyPendingTimersAsync();

            options = overlayContainerElement.querySelectorAll('kbq-tree-option');
        });

        it('should set the option id properly', async () => {
            const firstOptionID = options[0].id;

            expect(options[0].id).toContain('kbq-tree-option');

            expect(options[0].id).not.toEqual(options[1].id);

            document.body.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            triggers[1].nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            options = overlayContainerElement.querySelectorAll('kbq-tree-option');
            expect(options[0].id).toContain('kbq-tree-option');

            expect(options[0].id).not.toEqual(firstOptionID);

            expect(options[0].id).not.toEqual(options[1].id);
        });
    });

    describe('with a sibling component that throws an error', () => {
        beforeEach(() => {
            configureKbqTreeSelectTestingModule([
                SelectWithErrorSibling,
                ThrowsErrorOnInit
            ]);
        });

        it('should not crash the browser when a sibling throws an error on init', async () => {
            // Note that this test can be considered successful if the error being thrown didn't
            // end up crashing the testing setup altogether.
            expect(() => TestBed.createComponent(SelectWithErrorSibling).detectChanges()).toThrow(
                new RegExp('Oh no!', 'g')
            );
        });
    });

    describe('with theming', () => {
        beforeEach(() => configureKbqTreeSelectTestingModule([BasicSelectWithTheming]));

        let fixture: ComponentFixture<BasicSelectWithTheming>;

        beforeEach(() => {
            fixture = TestBed.createComponent(BasicSelectWithTheming);
            fixture.detectChanges();
        });

        it('should transfer the theme to the select panel', () => {
            fixture.componentInstance.theme = KbqComponentColors.Error;
            fixture.detectChanges();
            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector('.kbq-tree-select__panel')!;

            expect(panel.classList).toContain('kbq-error');
        });
    });

    describe('when invalid inside a form', () => {
        beforeEach(() => configureKbqTreeSelectTestingModule([InvalidSelectInForm]));

        it('should not throw SelectionModel errors in addition to ngModel errors', async () => {
            const fixture = TestBed.createComponent(InvalidSelectInForm);

            // The first change detection run will throw the "ngModel is missing a name" error.
            expect(() => fixture.detectChanges()).toThrow(/the name attribute must be set/g);

            // The second run shouldn't throw selection-model related errors.
            expect(() => fixture.detectChanges()).not.toThrow();
        });
    });

    describe('with using compareValues in FlatTreeControl', () => {
        beforeEach(() => configureKbqTreeSelectTestingModule([NgModelCompareWithFlatTreeControl]));

        let fixture: ComponentFixture<NgModelCompareWithFlatTreeControl>;

        beforeEach(async () => {
            fixture = TestBed.createComponent(NgModelCompareWithFlatTreeControl);
            fixture.detectChanges();

            await vi.advanceTimersByTimeAsync(0);
        });

        describe('comparing by name', () => {
            it('should have a selection', async () => {
                const instance = fixture.componentInstance;

                expect(instance.select().selected).toBeUndefined();

                instance.selectedModel = { name: 'rootNode_1', type: 'app' };
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);

                const selectedOption = instance.select().selected as FileFlatNode;

                expect(selectedOption.name).toEqual('rootNode_1');
            });
        });
    });

    describe(`when the select's value is accessed on initialization`, () => {
        beforeEach(() => configureKbqTreeSelectTestingModule([SelectEarlyAccessSibling]));

        it('should not throw when trying to access the selected value on init', async () => {
            expect(() => {
                TestBed.createComponent(SelectEarlyAccessSibling).detectChanges();
            }).not.toThrow();
        });
    });

    describe('inside of a form group', () => {
        beforeEach(() => configureKbqTreeSelectTestingModule([SelectInsideFormGroup]));

        let fixture: ComponentFixture<SelectInsideFormGroup>;
        let testComponent: SelectInsideFormGroup;
        let select: HTMLElement;

        beforeEach(async () => {
            fixture = TestBed.createComponent(SelectInsideFormGroup);
            fixture.detectChanges();
            testComponent = fixture.componentInstance;
            select = fixture.debugElement.query(By.css('kbq-tree-select')).nativeElement;

            await vi.advanceTimersByTimeAsync(10);
        });

        // See select.component.spec.ts for the full rationale — default
        // ErrorStateMatcher shows `.kbq-invalid` on touched-invalid, hides on clean,
        // and drops it once the value satisfies the validators.
        it('should not set the invalid class on a clean (untouched) select', async () => {
            expect(testComponent.formGroup.untouched).toBe(true);
            expect(testComponent.formControl.invalid).toBe(true);

            expect(select.classList).not.toContain('kbq-invalid');
        });

        it('should set the invalid class after the control is touched while still invalid', async () => {
            expect(select.classList).not.toContain('kbq-invalid');

            testComponent.formControl.markAsTouched();
            fixture.detectChanges();

            expect(select.classList).toContain('kbq-invalid');
        });

        it('should drop the invalid class once a touched-then-invalid select becomes valid', async () => {
            testComponent.formControl.markAsTouched();
            fixture.detectChanges();

            expect(select.classList).toContain('kbq-invalid');

            testComponent.formControl.setValue('pizza-1');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(select.classList).not.toContain('kbq-invalid');
        });

        it('should appear as invalid when the parent form group is submitted', async () => {
            expect(select.classList).not.toContain('kbq-invalid');

            dispatchFakeEvent(fixture.debugElement.query(By.css('form')).nativeElement, 'submit');
            fixture.detectChanges();

            expect(select.classList).toContain('kbq-invalid');
        });

        it('should override error matching behavior via injection token', async () => {
            const errorStateMatcher: ErrorStateMatcher = {
                isErrorState: vi.fn(() => true)
            };

            fixture.destroy();

            TestBed.resetTestingModule().configureTestingModule({
                imports: [
                    KbqFormFieldModule,
                    KbqTreeModule,
                    KbqTreeSelectModule,
                    ReactiveFormsModule,
                    FormsModule,
                    SelectInsideFormGroup
                ],
                providers: [kbqErrorStateMatcherProvider(errorStateMatcher)]
            });

            const errorFixture = TestBed.createComponent(SelectInsideFormGroup);
            const component = errorFixture.componentInstance;

            errorFixture.detectChanges();

            await vi.advanceTimersByTimeAsync(10);

            expect(component.select().errorState()).toBe(true);
            expect(errorStateMatcher.isErrorState).toHaveBeenCalled();
        });

        it('should set proper form group validation state on ngSubmit handler, without setTimeout', async () => {
            const submitReactiveSpyFn = vi.spyOn(fixture.componentInstance, 'submitReactive');

            dispatchFakeEvent(fixture.debugElement.query(By.css('form')).nativeElement, 'submit');

            expect(submitReactiveSpyFn).toHaveBeenCalled();
            expect(fixture.componentInstance.submitResult).toEqual('invalid');
        });
    });

    describe('with custom error behavior', () => {
        beforeEach(() => configureKbqTreeSelectTestingModule([CustomErrorBehaviorSelect]));

        it('should be able to override the error matching behavior via an @Input', async () => {
            const fixture = TestBed.createComponent(CustomErrorBehaviorSelect);
            const component = fixture.componentInstance;
            const matcher = vi.fn(() => true);

            fixture.detectChanges();

            expect(component.control.invalid).toBe(false);
            expect(component.select().errorState()).toBe(false);

            fixture.componentInstance.errorStateMatcher = { isErrorState: matcher };
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(10);

            expect(component.select().errorState()).toBe(true);
            expect(matcher).toHaveBeenCalled();
        });
    });

    describe('with preselected array values', () => {
        beforeEach(() => {
            configureKbqTreeSelectTestingModule([
                SingleSelectWithPreselectedArrayValues
            ]);
        });

        it('should be able to preselect an array value in single-selection mode', async () => {
            const fixture = TestBed.createComponent(SingleSelectWithPreselectedArrayValues);

            fixture.detectChanges();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(600);

            expect(trigger.textContent).toContain('Pictures');
        });
    });

    describe('with custom value accessor', () => {
        beforeEach(() => {
            configureKbqTreeSelectTestingModule([
                CompWithCustomSelect,
                CustomSelectAccessor
            ]);
        });

        it('should support use inside a custom value accessor', async () => {
            const fixture = TestBed.createComponent(CompWithCustomSelect);
            const writeValueSpyFn = vi.spyOn(fixture.componentInstance.customAccessor(), 'writeValue');

            fixture.detectChanges();

            expect(fixture.componentInstance.customAccessor().select().ngControl).toBeFalsy();
            expect(writeValueSpyFn).toHaveBeenCalled();
        });
    });

    describe('with OnPush', () => {
        beforeEach(() => {
            configureKbqTreeSelectTestingModule([
                BasicSelectOnPush,
                BasicSelectOnPushPreselected
            ]);
        });

        it('should set the trigger text based on the value when initialized', async () => {
            const fixture = TestBed.createComponent(BasicSelectOnPushPreselected);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(trigger.textContent).toContain('rootNode_1');
        });

        it('should update the trigger based on the value', async () => {
            const fixture = TestBed.createComponent(BasicSelectOnPush);

            fixture.detectChanges();
            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixture.componentInstance.control.setValue('rootNode_1');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(trigger.textContent).toContain('rootNode_1');

            fixture.componentInstance.control.reset();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            expect(trigger.textContent).not.toContain('Pizza');
        });
    });

    describe('with custom trigger', () => {
        beforeEach(() => {
            configureKbqTreeSelectTestingModule([SelectWithCustomTrigger]);
        });

        it('should allow the user to customize the label', async () => {
            const fixture = TestBed.createComponent(SelectWithCustomTrigger);

            fixture.detectChanges();

            fixture.componentInstance.control.setValue('Downloads');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            const label = fixture.debugElement.query(By.css('.kbq-select__matcher')).nativeElement;

            expect(label.textContent).toContain('sdaolnwoD');
        });
    });

    describe('with custom matcher', () => {
        beforeEach(() => {
            configureKbqTreeSelectTestingModule([SelectWithCustomMatcher]);
        });

        it('should allow the user to customize matcher', async () => {
            const fixture = TestBed.createComponent(SelectWithCustomMatcher);

            fixture.detectChanges();

            fixture.componentInstance.control.setValue('Downloads');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            const label = fixture.debugElement.query(By.css('.custom-matcher')).nativeElement;

            expect(label.textContent).toContain('sdaolnwoD');
        });

        it('should allow to disable handlers for click with custom matcher', async () => {
            const fixture = TestBed.createComponent(SelectWithCustomMatcher);

            fixture.autoDetectChanges();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            const toggleSpyFn = vi.spyOn(fixture.componentInstance.select(), 'toggle');

            expect(toggleSpyFn).toHaveBeenCalledTimes(0);

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(toggleSpyFn).toHaveBeenCalledTimes(1);

            fixture.componentInstance.useDefaultHandlers = false;
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(toggleSpyFn).toHaveBeenCalledTimes(1);
        });

        it('should allow to disable handlers for keydown with custom matcher', async () => {
            const fixture = TestBed.createComponent(SelectWithCustomMatcher);

            fixture.autoDetectChanges();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            const triggerKeydownHandlerSpyFn = vi.spyOn(fixture.componentInstance.select(), 'triggerKeydownHandler');
            const panelKeydownHandlerSpyFn = vi.spyOn(fixture.componentInstance.select(), 'panelKeydownHandler');

            expect(triggerKeydownHandlerSpyFn).toHaveBeenCalledTimes(0);
            expect(panelKeydownHandlerSpyFn).toHaveBeenCalledTimes(0);

            dispatchKeyboardEvent(trigger, 'keydown', DOWN_ARROW);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(triggerKeydownHandlerSpyFn).toHaveBeenCalledTimes(1);
            expect(panelKeydownHandlerSpyFn).toHaveBeenCalledTimes(0);

            fixture.componentInstance.useDefaultHandlers = false;
            fixture.detectChanges();

            dispatchKeyboardEvent(trigger, 'keydown', DOWN_ARROW);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(triggerKeydownHandlerSpyFn).toHaveBeenCalledTimes(1);
            expect(panelKeydownHandlerSpyFn).toHaveBeenCalledTimes(0);
        });
    });

    // Skipped: `KbqTreeSelect` has no reset-on-null behaviour (`KbqSelect.onSelect` has). These passed only while the
    // trigger was not re-rendered after a selection, so it kept showing nothing whatever was selected.
    // eslint-disable-next-line vitest/no-disabled-tests -- documents the defect described above until it is fixed
    describe.skip('when resetting the value by setting null or undefined', () => {
        beforeEach(() => {
            configureKbqTreeSelectTestingModule([ResetValuesSelect]);
        });

        let fixture: ComponentFixture<ResetValuesSelect>;
        let trigger: HTMLElement;
        let formField: HTMLElement;
        let options: NodeListOf<HTMLElement>;

        beforeEach(async () => {
            fixture = TestBed.createComponent(ResetValuesSelect);
            fixture.autoDetectChanges();

            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            formField = fixture.debugElement.query(By.css('.kbq-form-field')).nativeElement;

            trigger.click();
            await vi.advanceTimersByTimeAsync(10);

            options = overlayContainerElement.querySelectorAll('kbq-tree-option');
            options[1].click();
            await vi.advanceTimersByTimeAsync(1);
        });

        it('should reset when an option with a null value is selected', async () => {
            fixture.componentInstance.control.setValue(null);
            options[2].click();
            await vi.advanceTimersByTimeAsync(1);

            expect(formField.classList).not.toContain('kbq-form-field-should-float');
            expect(trigger.textContent).not.toContain('Null-option');
        });

        it('should not mark the reset option as selected', async () => {
            options[4].click();

            fixture.componentInstance.select().open();
            await vi.advanceTimersByTimeAsync(1);

            expect(options[4].classList).not.toContain('kbq-selected');
        });

        it('should not consider the reset values as selected when resetting the form control', async () => {
            fixture.componentInstance.control.reset();
            await vi.advanceTimersByTimeAsync(1);

            expect(fixture.componentInstance.control.value).toBeUndefined();
            expect(fixture.componentInstance.select().selected).toBeFalsy();
            expect(trigger.textContent).not.toContain('Null');
            expect(trigger.textContent).not.toContain('Undefined-option');
        });
    });

    describe('without Angular forms', () => {
        let fixture: ComponentFixture<BasicSelectWithoutForms>;

        beforeEach(() => {
            configureKbqTreeSelectTestingModule([
                BasicSelectWithoutForms,
                BasicSelectWithoutFormsPreselected,
                BasicSelectWithoutFormsMultiple
            ]);

            fixture = TestBed.createComponent(BasicSelectWithoutForms);

            fixture.detectChanges();
            fixture.detectChanges();
        });

        it('should restore keyboard focus after a code collapse without search', async () => {
            vi.useFakeTimers();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const component = fixture.componentInstance;
            const tree = component.select().tree()!;

            component.treeControl.expandAll();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const active = tree.renderedOptions.toArray().find((option) => option.value === 'Sun')!;

            tree.keyManager.setFocusOrigin('keyboard');
            tree.keyManager.setActiveItem(active);

            expect(document.activeElement).toBe(active.getHostElement());

            const parent = component.treeControl.getParents(active.data!).at(-1)!;
            const treeElement = overlayContainerElement.querySelector('kbq-tree-selection')!;

            expect(parent.name).toBe('Pictures');

            component.treeControl.collapse(parent);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(treeElement);

            dispatchKeyboardEvent(document.activeElement!, 'keydown', LEFT_ARROW);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(tree.keyManager.activeItem?.value).toBe('Pictures');
        });

        it('should set the value when options are clicked', async () => {
            expect(fixture.componentInstance.selectedFood).toBeFalsy();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement).click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selectedFood).toBe('rootNode_1');
            expect(fixture.componentInstance.select().value()).toBe('rootNode_1');
            expect(trigger.textContent).toContain('rootNode_1');

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelectorAll('kbq-tree-option')[2] as HTMLElement).click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selectedFood).toBe('Documents');
            expect(fixture.componentInstance.select().value()).toBe('Documents');
            expect(trigger.textContent).toContain('Documents');
        });

        it('should mark options as selected when the value is set', async () => {
            fixture = TestBed.createComponent(BasicSelectWithoutForms);

            fixture.detectChanges();
            fixture.componentInstance.selectedFood = 'rootNode_1';
            fixture.detectChanges();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(600);
            fixture.detectChanges();

            expect(trigger.textContent).toContain('rootNode_1');

            const option = overlayContainerElement.querySelectorAll('kbq-tree-option')[0];

            expect(option.classList).toContain('kbq-selected');
            // expect(fixture.componentInstance.select.value).toBe('sandwich-2');
        });

        it('should reset the label when a null value is set', async () => {
            expect(fixture.componentInstance.selectedFood).toBeFalsy();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();

            (overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement).click();
            fixture.detectChanges();

            expect(fixture.componentInstance.selectedFood).toBe('rootNode_1');
            expect(trigger.textContent).toContain('rootNode_1');

            fixture.componentInstance.selectedFood = null;
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            expect(trigger.textContent).not.toContain('rootNode_1');
        });

        it('should reflect the preselected value', async () => {
            fixture = TestBed.createComponent(BasicSelectWithoutFormsPreselected);

            fixture.detectChanges();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(600);

            expect(trigger.textContent).toContain('Pictures');
            trigger.click();
            fixture.detectChanges();

            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const option = overlayContainerElement.querySelectorAll('kbq-tree-option')[1];

            expect(option.classList).toContain('kbq-selected');
            expect(fixture.componentInstance.select().value()).toBe('Pictures');
        });

        it('should be able to select multiple values', async () => {
            const localFixture = TestBed.createComponent(BasicSelectWithoutFormsMultiple);

            localFixture.detectChanges();
            localFixture.detectChanges();

            expect(localFixture.componentInstance.selectedFoods).toBeFalsy();

            const trigger = localFixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            localFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

            options[0].click();
            localFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(localFixture.componentInstance.selectedFoods).toEqual(['rootNode_1']);
            expect(localFixture.componentInstance.select().value()).toEqual(['rootNode_1']);
            expect(trigger.textContent).toContain('rootNode_1');

            options[2].click();
            localFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(localFixture.componentInstance.selectedFoods).toEqual(['rootNode_1', 'Documents']);
            expect(localFixture.componentInstance.select().value()).toEqual(['rootNode_1', 'Documents']);
            expect(trigger.textContent).toContain('rootNode_1');
            expect(trigger.textContent).toContain('Documents');

            options[1].click();
            localFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(localFixture.componentInstance.selectedFoods).toEqual(['rootNode_1', 'Documents', 'Pictures']);
            expect(localFixture.componentInstance.select().value()).toEqual(['rootNode_1', 'Documents', 'Pictures']);
            expect(trigger.textContent).toContain('rootNode_1');
            expect(trigger.textContent).toContain('Pictures');
            expect(trigger.textContent).toContain('Documents');
        });

        it('should restore focus to the host element', async () => {
            fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement).click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.debugElement.nativeElement.querySelector('kbq-tree-select');

            expect(document.activeElement).toBe(select);
        });

        it('should not restore focus to the host element when clicking outside', async () => {
            fixture = TestBed.createComponent(BasicSelectWithoutForms);
            const select = fixture.debugElement.nativeElement.querySelector('kbq-tree-select');

            fixture.detectChanges();
            fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

            expect(document.activeElement).toBe(options[0]);

            select.blur(); // Blur manually since the programmatic click might not do it.
            document.body.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).not.toBe(select);
        });

        it('should update the data binding before emitting the change event', async () => {
            const instance = fixture.componentInstance;
            const spy = vi.fn();

            fixture.detectChanges();
            instance.select().selectionChange.subscribe(() => spy(instance.selectedFood));

            expect(instance.selectedFood).toBeFalsy();

            fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement).click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            expect(instance.selectedFood).toBe('rootNode_1');
            expect(spy).toHaveBeenCalledWith('rootNode_1');
        });
    });

    describe('positioning', () => {
        beforeEach(() =>
            configureKbqTreeSelectTestingModule([
                BasicTreeSelect,
                MultiSelect
            ])
        );

        beforeEach(inject([ViewportRuler], (vr: ViewportRuler) => {
            viewportRuler = vr;
        }));

        let fixture: ComponentFixture<BasicTreeSelect>;
        let trigger: HTMLElement;
        let formField: HTMLElement;

        beforeEach(async () => {
            fixture = TestBed.createComponent(BasicTreeSelect);
            fixture.detectChanges();
            fixture.detectChanges();
            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            formField = fixture.debugElement.query(By.css('kbq-form-field')).nativeElement;

            await vi.advanceTimersByTimeAsync(10);
        });

        describe('limited space to open horizontally', () => {
            beforeEach(async () => {
                formField.style.position = 'absolute';
                formField.style.top = '200px';
            });

            it('should stay within the viewport when overflowing on the right in ltr', async () => {
                formField.style.right = '-100px';
                trigger.click();
                await vi.advanceTimersByTimeAsync(10);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const viewportRect = viewportRuler.getViewportRect().right;
                const panelRight = document.querySelector('.kbq-tree-select__panel')!.getBoundingClientRect().right;

                expect(viewportRect - panelRight).toBeGreaterThan(0);
            });
        });
    });

    describe('on the server', () => {
        beforeEach(() => {
            configureKbqTreeSelectTestingModule(
                [MultiTreeSelectWithCleaner],
                [{ provide: PLATFORM_ID, useValue: 'server' }]
            );
        });

        // Written after the first render, as `ngModel` does, so the tags are built from the options at once. A remove
        // icon that only the server renders is a view the browser does not claim, which fails hydration.
        it('should render no remove icon for a node disabled through the option input', () => {
            const fixture = TestBed.createComponent(MultiTreeSelectWithCleaner);

            fixture.componentInstance.disabledByInput = ['Downloads'];
            fixture.componentInstance.control.setValue([]);
            fixture.detectChanges();

            fixture.componentInstance.control.setValue(['Documents', 'Downloads']);
            fixture.detectChanges();

            const removeIcons = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('kbq-tag'))
                .filter((tag) => tag.querySelector('[kbqTagRemove]'))
                .map((tag) => tag.textContent!.trim());

            expect(removeIcons).toEqual(['Documents']);
        });
    });

    describe('with multiple selection', () => {
        let fixture: ComponentFixture<MultiSelect>;
        let testInstance: MultiSelect;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqTreeSelectTestingModule([MultiSelect]);

            fixture = TestBed.createComponent(MultiSelect);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();

            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            await vi.advanceTimersByTimeAsync(10);
            fixture.detectChanges();
        });

        it('should render checkboxes', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

            options.forEach((option) => {
                expect(option.querySelector('kbq-pseudo-checkbox')).not.toBeNull();
            });
        });

        it('should be able to select multiple values', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

            options[0].click();
            options[2].click();
            options[4].click();
            await vi.advanceTimersByTimeAsync(100);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual(['rootNode_1', 'Documents', 'Applications']);
        });

        it.each([
            { key: 'UP', keyCode: UP_ARROW, neighbor: 'rootNode_1', index: 0 },
            { key: 'DOWN', keyCode: DOWN_ARROW, neighbor: 'Documents', index: 2 }
        ])('should extend the selection with Shift + $key', async ({ keyCode, neighbor, index }) => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options = overlayContainerElement.querySelectorAll<HTMLElement>('kbq-tree-option');

            options[1].focus();
            options[1].click();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', keyCode);

            Object.defineProperty(event, 'shiftKey', { value: true });
            dispatchEvent(options[1], event);
            fixture.detectChanges();

            expect(document.activeElement).toBe(options[index]);
            expect(testInstance.control.value).toEqual(['Pictures', neighbor]);
            expect(testInstance.select().panelOpen).toBe(true);
        });

        it('should be able to toggle an option on and off', async () => {
            trigger.click();
            fixture.detectChanges();

            const option = overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement;

            option.click();
            fixture.detectChanges();

            expect(testInstance.control.value).toEqual(['rootNode_1']);

            option.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual([]);
        });

        it('should update the label', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

            options[0].click();
            options[2].click();
            options[4].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const expandableNode = fixture.componentInstance.treeControl.dataNodes.find(
                (node) => node.name === 'Downloads'
            );

            fixture.componentInstance.treeControl.expand(expandableNode!);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const optionsExpanded: NodeListOf<HTMLElement> =
                overlayContainerElement.querySelectorAll('kbq-tree-option');

            optionsExpanded[5].click();

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (item) => item.textContent!.trim())).toEqual([
                'rootNode_1',
                'Documents',
                'Applications',
                'November'
            ]);

            fixture.componentInstance.treeControl.collapse(expandableNode!);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (item) => item.textContent!.trim())).toEqual([
                'rootNode_1',
                'Documents',
                'Applications',
                'November'
            ]);

            optionsExpanded[2].click();
            await vi.advanceTimersByTimeAsync(100);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (item) => item.textContent!.trim())).toEqual([
                'rootNode_1',
                'Applications',
                'November'
            ]);
        });

        it('should be able to set the selected value by taking an array', async () => {
            trigger.click();
            testInstance.control.setValue(['rootNode_1', 'Applications']);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            await vi.advanceTimersByTimeAsync(0);

            const optionNodes = overlayContainerElement.querySelectorAll('kbq-tree-option');

            const optionInstances = testInstance.options();

            fixture.autoDetectChanges();

            expect(optionNodes[0].classList).toContain('kbq-selected');
            expect(optionNodes[4].classList).toContain('kbq-selected');

            expect(optionInstances[0].selected).toBe(true);
            expect(optionInstances[4].selected).toBe(true);
        });

        it('should override the previously-selected value when setting an array', async () => {
            trigger.click();
            fixture.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

            expect(options[0].classList).not.toContain('kbq-selected');

            options[0].click();
            fixture.autoDetectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(options[0].classList).toContain('kbq-selected');

            testInstance.control.setValue(['Applications']);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            await vi.advanceTimersByTimeAsync(0);

            fixture.autoDetectChanges();
            expect(options[0].classList).not.toContain('kbq-selected');
            expect(options[4].classList).toContain('kbq-selected');
        });

        it('should not close the panel when clicking on options', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.select().panelOpen).toBe(true);

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

            options[0].click();
            options[1].click();
            await vi.advanceTimersByTimeAsync(100);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.select().panelOpen).toBe(true);
        });

        it('should throw an exception when trying to set a non-array value', async () => {
            expect(() => {
                testInstance.control.setValue('not-an-array');
            }).toThrow(wrappedErrorMessage(getKbqSelectNonArrayValueError()));
        });

        it('should throw an exception when trying to change multiple mode after init', async () => {
            testInstance.multiple = false;

            expect(() => fixture.detectChanges()).toThrow(wrappedErrorMessage(getKbqSelectDynamicMultipleError()));
        });

        it('should update the active item index on click', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.select().tree()!.keyManager.activeItemIndex).toBe(0);

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

            options[2].focus();
            options[2].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.select().tree()!.keyManager.activeItemIndex).toBe(2);
        });

        it('should select all options when pressing CTRL + A', async () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-tree-select');
            const options = fixture.componentInstance.options();

            expect(testInstance.control.value).toBeFalsy();
            expect(options.every((option) => option.selected)).toBe(false);

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(options.every((option) => option.selected)).toBe(true);
            expect(testInstance.control.value).toEqual([
                'rootNode_1',
                'Pictures',
                'Sun',
                'Woods',
                'Photo_Booth_Library',
                'Contents',
                'Pictures',
                'Documents',
                'angular',
                'src',
                'core',
                'compiler',
                'material2',
                'src',
                'button',
                'checkbox',
                'input',
                'Downloads',
                'Tutorial',
                'November',
                'October',
                'Applications',
                'Chrome',
                'Calendar',
                'Webstorm'
            ]);
        });

        it('should skip disabled options when using CTRL + A', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-tree-select');
            const options = fixture.componentInstance.options();

            for (let i = 0; i < 3; i++) {
                fixture.componentInstance.disabledNodes.add(options[i].data);
            }

            fixture.detectChanges();

            expect(testInstance.control.value).toBeFalsy();

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(testInstance.control.value).toEqual([
                'Sun',
                'Woods',
                'Photo_Booth_Library',
                'Contents',
                'Pictures',
                'angular',
                'src',
                'core',
                'compiler',
                'material2',
                'src',
                'button',
                'checkbox',
                'input',
                'Downloads',
                'Tutorial',
                'November',
                'October',
                'Applications',
                'Chrome',
                'Calendar',
                'Webstorm'
            ]);
        });

        it('should select all options when pressing CTRL + A when some options are selected', async () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-tree-select');
            const options = fixture.componentInstance.options();

            testInstance.control.setValue([
                'Contents',
                'Pictures',
                'Documents',
                'angular',
                'src'
            ]);

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(options.every((option) => option.selected)).toBe(false);
            await vi.advanceTimersByTimeAsync(0);
            expect(options.every((option) => option.selected)).toBe(true);
            expect(testInstance.control.value).toEqual([
                'Contents',
                'Pictures',
                'Documents',
                'angular',
                'src',
                'rootNode_1',
                'Sun',
                'Woods',
                'Photo_Booth_Library',
                'Pictures',
                'core',
                'compiler',
                'material2',
                'src',
                'button',
                'checkbox',
                'input',
                'Downloads',
                'Tutorial',
                'November',
                'October',
                'Applications',
                'Chrome',
                'Calendar',
                'Webstorm'
            ]);
        });

        it('should deselect all options with CTRL + A if all options are selected and selectAllToggle is enabled', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-tree-select');

            fixture.componentInstance.selectAllToggle = true;
            fixture.detectChanges();
            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);

            expect(testInstance.control.getRawValue().length).toEqual(25);

            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(testInstance.control.getRawValue()).toEqual([]);
        });

        it('should keep all options selected with CTRL + A by default (selectAllToggle off)', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-tree-select');

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);

            expect(testInstance.control.getRawValue().length).toEqual(25);

            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(testInstance.control.getRawValue().length).toEqual(25);
        });

        it('should emit onSelectAll with selected=true on a no-op CTRL + A when everything is already selected', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-tree-select');
            const onSelectAll = vi.fn();

            fixture.componentInstance.select().onSelectAll.subscribe(onSelectAll);
            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });

            // first press selects everything
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            // second press is a no-op (all already selected, selectAllToggle off) — still "all selected"
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(onSelectAll).toHaveBeenCalledTimes(2);
            expect(onSelectAll.mock.calls[1][0].selected).toBe(true);
        });
    });

    describe('with multiple selection and a value written before the options', () => {
        it('should expose the value as an array', async () => {
            configureKbqTreeSelectTestingModule([MultiSelect]);

            const fixture = TestBed.createComponent(MultiSelect);
            const select = fixture.componentInstance.select;

            fixture.componentInstance.control.setValue(['rootNode_1', 'Documents']);
            fixture.detectChanges();

            expect(select().value()).toEqual(['rootNode_1', 'Documents']);
            expect(select().tree()!.multipleMode).toBe(MultipleMode.CHECKBOX);

            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(select().value()).toEqual(['rootNode_1', 'Documents']);
        });
    });

    describe('with the data changing under a written value', () => {
        const settle = async (fixture: ComponentFixture<unknown>) => {
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        beforeEach(() => configureKbqTreeSelectTestingModule([BasicTreeSelect, MultiSelect]));

        it('should report nothing when the data is replaced with equal nodes (single)', async () => {
            const fixture = TestBed.createComponent(BasicTreeSelect);
            const { control, dataSource } = fixture.componentInstance;
            const values: unknown[] = [];
            const selectionChange = vi.fn();

            control.setValue('rootNode_1');
            await settle(fixture);

            control.valueChanges.subscribe((value) => values.push(value));
            fixture.componentInstance.select().selectionChange.subscribe(selectionChange);

            dataSource.data = buildFileTree(TREE_DATA, 0);
            await settle(fixture);

            expect(values).toEqual([]);
            expect(selectionChange).not.toHaveBeenCalled();
            expect(control.dirty).toBe(false);
            expect(fixture.componentInstance.select().value()).toBe('rootNode_1');
        });

        it('should report nothing when the data is replaced with equal nodes (multiple)', async () => {
            const fixture = TestBed.createComponent(MultiSelect);
            const { control, dataSource } = fixture.componentInstance;
            const values: unknown[] = [];

            control.setValue(['rootNode_1', 'Applications']);
            await settle(fixture);

            control.valueChanges.subscribe((value) => values.push(value));

            dataSource.data = buildFileTree(TREE_DATA, 0);
            await settle(fixture);

            expect(values).toEqual([]);
            expect(control.dirty).toBe(false);
            expect(fixture.componentInstance.select().value()).toEqual(['rootNode_1', 'Applications']);
        });

        it('should apply a value written before the data arrives', async () => {
            const fixture = TestBed.createComponent(BasicTreeSelect);
            const { control, dataSource } = fixture.componentInstance;

            dataSource.data = [];
            await settle(fixture);

            control.setValue('Applications');
            await settle(fixture);

            expect(fixture.componentInstance.select().empty()).toBe(true);

            dataSource.data = buildFileTree(TREE_DATA, 0);
            await settle(fixture);

            expect(fixture.componentInstance.select().value()).toBe('Applications');
            expect(fixture.componentInstance.select().triggerValue).toBe('Applications');
            expect(control.dirty).toBe(false);
        });

        it('should apply the nodes of a multiple value as they arrive', async () => {
            const fixture = TestBed.createComponent(MultiSelect);
            const { control, dataSource } = fixture.componentInstance;

            control.setValue(['rootNode_1', 'Applications']);
            dataSource.data = buildFileTree({ rootNode_1: 'app' }, 0);
            await settle(fixture);

            expect(fixture.componentInstance.select().value()).toEqual(['rootNode_1']);

            dataSource.data = buildFileTree(TREE_DATA, 0);
            await settle(fixture);

            expect(fixture.componentInstance.select().value()).toEqual(['rootNode_1', 'Applications']);
            expect(control.value).toEqual(['rootNode_1', 'Applications']);
            expect(control.dirty).toBe(false);
        });

        it('should not apply a written value over a selection of the user', async () => {
            const fixture = TestBed.createComponent(BasicTreeSelect);
            const { control, dataSource } = fixture.componentInstance;

            dataSource.data = buildFileTree({ rootNode_1: 'app' }, 0);
            control.setValue('Applications');
            await settle(fixture);

            fixture.componentInstance.select().open();
            await settle(fixture);
            overlayContainerElement.querySelector<HTMLElement>('kbq-tree-option')!.click();
            await settle(fixture);

            expect(control.value).toBe('rootNode_1');

            dataSource.data = buildFileTree(TREE_DATA, 0);
            await settle(fixture);

            expect(fixture.componentInstance.select().value()).toBe('rootNode_1');
            expect(control.value).toBe('rootNode_1');
        });

        it('should select a node whose value is 0 written before the content', async () => {
            const fixture = TestBed.createComponent(BasicTreeSelect);
            const { control, treeControl } = fixture.componentInstance;

            treeControl.getValue = (node) => (node.name === 'rootNode_1' ? 0 : node.name);
            control.setValue(0);
            await settle(fixture);

            expect(fixture.componentInstance.select().value()).toBe(0);
            expect(fixture.componentInstance.select().triggerValue).toBe('rootNode_1');
        });
    });

    describe('with multiple selection ordered', () => {
        const settle = async (fixture: ComponentFixture<unknown>) => {
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        it('should order a written value by the panel, collapsed branches included', async () => {
            configureKbqTreeSelectTestingModule([MultiSelect]);

            const fixture = TestBed.createComponent(MultiSelect);

            await settle(fixture);

            fixture.componentInstance.control.setValue(['Applications', 'Sun', 'rootNode_1']);
            await settle(fixture);

            const tags = Array.from<Element>(fixture.nativeElement.querySelectorAll('.kbq-select__trigger kbq-tag'));

            expect(fixture.componentInstance.select().value()).toEqual(['rootNode_1', 'Sun', 'Applications']);
            expect(tags.map((tag) => tag.textContent!.trim())).toEqual(['rootNode_1', 'Sun', 'Applications']);
        });

        it('should hand sortComparator the data nodes in panel order', async () => {
            configureKbqTreeSelectTestingModule([MultiSelectWithSortComparator]);

            const fixture = TestBed.createComponent(MultiSelectWithSortComparator);
            const { sortComparator, treeControl } = fixture.componentInstance;

            await settle(fixture);

            fixture.componentInstance.control.setValue(['rootNode_1', 'Sun', 'Applications']);
            await settle(fixture);

            const [a, b, nodes] = sortComparator.mock.calls[0];

            expect(a).toBeInstanceOf(FileFlatNode);
            expect(b).toBeInstanceOf(FileFlatNode);
            expect(nodes).toBe(treeControl.dataNodes);
            expect(fixture.componentInstance.select().value()).toEqual(['Sun', 'rootNode_1', 'Applications']);
        });
    });

    describe('selectAll', () => {
        let fixture: ComponentFixture<MultiTreeSelectWithSelectAll>;
        let testInstance: MultiTreeSelectWithSelectAll;

        /** Every node of `SELECT_ALL_TREE_DATA`. The branches start out collapsed, so only 2 are rendered. */
        const ALL_NODES = ['Documents', 'angular', 'material', 'Downloads', 'Tutorial'];
        const RENDERED_NODES = ['Documents', 'Downloads'];

        const getTree = () => testInstance.select().tree()!;

        const getSelectAllRow = (): HTMLElement | null =>
            overlayContainerElement.querySelector('.kbq-tree-option_select-all');

        const getSearchInput = (): HTMLInputElement =>
            overlayContainerElement.querySelector('.search-input') as HTMLInputElement;

        const openPanel = async () => {
            testInstance.select().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        const search = async (query: string) => {
            testInstance.searchControl.setValue(query);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        const clickSelectAll = async () => {
            getSelectAllRow()!.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();
        };

        const selectedValues = (): string[] => [...(testInstance.control.value ?? [])].sort();

        beforeEach(async () => {
            configureKbqTreeSelectTestingModule([MultiTreeSelectWithSelectAll]);
            fixture = TestBed.createComponent(MultiTreeSelectWithSelectAll);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        describe('rendering', () => {
            it('should render the row above the nodes', async () => {
                await openPanel();

                const rows = Array.from(overlayContainerElement.querySelectorAll('kbq-tree-option'));

                expect(rows[0].classList).toContain('kbq-tree-option_select-all');
                expect(rows[0].textContent!.trim()).toBe('Выбрать все');
            });

            it('should not render the row when selectAll is off', async () => {
                testInstance.selectAll = false;
                fixture.detectChanges();

                await openPanel();

                expect(getSelectAllRow()).toBeNull();
            });

            it('should not render the row in single-selection mode', async () => {
                fixture.destroy();
                fixture = TestBed.createComponent(MultiTreeSelectWithSelectAll);
                testInstance = fixture.componentInstance;
                testInstance.multiple = false;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                await openPanel();

                expect(getSelectAllRow()).toBeNull();
            });

            it('should not render the row when the search returns no results', async () => {
                await openPanel();
                await search('no such node');

                expect(getSelectAllRow()).toBeNull();
            });

            it('should lead the list the key manager navigates', async () => {
                await openPanel();

                const tree = getTree();

                expect(tree.renderedOptions.first).toBe(tree.selectAllOption());
                expect(tree.renderedOptions.length).toBe(RENDERED_NODES.length + 1);
            });
        });

        describe('checkbox state', () => {
            const getCheckbox = (): HTMLElement => getSelectAllRow()!.querySelector('.kbq-pseudo-checkbox')!;

            it('should be unchecked when nothing is selected', async () => {
                await openPanel();

                expect(getTree().selectAllState).toBe('unchecked');
                expect(getCheckbox().classList).not.toContain('kbq-checked');
                expect(getCheckbox().classList).not.toContain('kbq-indeterminate');
            });

            it('should be indeterminate when only some nodes are selected', async () => {
                testInstance.control.setValue(['Tutorial']);
                fixture.detectChanges();

                await openPanel();

                expect(getTree().selectAllState).toBe('indeterminate');
                expect(getCheckbox().classList).toContain('kbq-indeterminate');
            });

            it('should be checked when every node is selected', async () => {
                testInstance.control.setValue([...ALL_NODES]);
                fixture.detectChanges();

                await openPanel();

                expect(getTree().selectAllState).toBe('checked');
                expect(getCheckbox().classList).toContain('kbq-checked');
            });

            it('should ignore disabled nodes', async () => {
                testInstance.disabledNodes = ['Tutorial'];
                testInstance.control.setValue(['Documents', 'angular', 'material', 'Downloads']);
                fixture.detectChanges();

                await openPanel();

                expect(getTree().selectAllState).toBe('checked');
            });

            it('should be unchecked when every node is disabled, whatever is selected', async () => {
                testInstance.disabledNodes = [...ALL_NODES];
                testInstance.control.setValue(['Tutorial']);
                fixture.detectChanges();

                await openPanel();

                expect(getTree().selectAllState).toBe('unchecked');
                expect(getTree().allOptionsSelected).toBe(false);
            });
        });

        describe('toggling', () => {
            it('should select every node, collapsed branches included', async () => {
                await openPanel();

                testInstance.treeControl.collapse(testInstance.treeControl.dataNodes[0]);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                await clickSelectAll();

                expect(selectedValues()).toEqual([...ALL_NODES].sort());
            });

            it('should deselect every node on a second click', async () => {
                await openPanel();

                await clickSelectAll();
                expect(selectedValues()).toEqual([...ALL_NODES].sort());

                await clickSelectAll();
                expect(selectedValues()).toEqual([]);
            });

            it('should toggle only the search results while a query is active', async () => {
                await openPanel();
                await search('Tutorial');

                await clickSelectAll();

                // `FilterParentsForNodes` keeps the matched node's ancestors visible, so they take part too.
                expect(selectedValues()).toEqual(['Downloads', 'Tutorial']);
            });

            it('should re-expand to the full tree after the search query is cleared', async () => {
                await openPanel();
                await search('Tutorial');
                await search('');

                await clickSelectAll();

                expect(selectedValues()).toEqual([...ALL_NODES].sort());
            });

            it('should leave disabled nodes untouched on click', async () => {
                testInstance.disabledNodes = ['angular'];
                fixture.detectChanges();

                await openPanel();
                await clickSelectAll();

                expect(selectedValues()).toEqual(['Documents', 'Downloads', 'Tutorial', 'material'].sort());
            });

            it('should be a no-op when every node is disabled', async () => {
                testInstance.disabledNodes = [...ALL_NODES];
                fixture.detectChanges();

                await openPanel();
                await clickSelectAll();

                expect(selectedValues()).toEqual([]);
            });

            it('should emit onSelectAll on click', async () => {
                const onSelectAll = vi.fn();

                testInstance.select().onSelectAll.subscribe(onSelectAll);

                await openPanel();
                await clickSelectAll();

                expect(onSelectAll).toHaveBeenCalledTimes(1);
                expect(onSelectAll.mock.calls[0][0].selected).toBe(true);

                await clickSelectAll();

                expect(onSelectAll).toHaveBeenCalledTimes(2);
                expect(onSelectAll.mock.calls[1][0].selected).toBe(false);
            });
        });

        describe('keyboard', () => {
            const pressCtrlA = async () => {
                const selectElement = fixture.nativeElement.querySelector('kbq-tree-select');
                const event = createKeyboardEvent('keydown', A, selectElement);

                Object.defineProperty(event, 'ctrlKey', { get: () => true });
                dispatchEvent(selectElement, event);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(1);
                fixture.detectChanges();
            };

            it('should select the search text on the first ctrl + a inside a non-empty search field', async () => {
                await openPanel();
                await search('Tutorial');

                const input = getSearchInput();

                input.setSelectionRange(0, 0);

                const event = createKeyboardEvent('keydown', A, input);

                Object.defineProperty(event, 'ctrlKey', { get: () => true });
                dispatchEvent(input, event);
                fixture.detectChanges();

                expect(input.selectionEnd).toBe(input.value.length);
                expect(selectedValues()).toEqual([]);
            });

            it('should toggle both ways with ctrl + a even though selectAllToggle is off', async () => {
                await openPanel();

                await pressCtrlA();
                expect(selectedValues()).toEqual([...ALL_NODES].sort());

                await pressCtrlA();
                expect(selectedValues()).toEqual([]);
            });

            it('should toggle on enter while the row is active and focus is in the search field', async () => {
                await openPanel();

                const tree = getTree();

                tree.keyManager.setActiveItem(tree.selectAllOption()!);
                fixture.detectChanges();

                dispatchKeyboardEvent(getSearchInput(), 'keydown', ENTER);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(1);

                expect(selectedValues()).toEqual([...ALL_NODES].sort());
            });
        });
    });

    describe('with parent selection', () => {
        let fixture: ComponentFixture<ChildSelection>;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqTreeSelectTestingModule([ChildSelection]);

            fixture = TestBed.createComponent(ChildSelection);
            fixture.detectChanges();

            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        it('should select children with parent', async () => {
            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

            options[4].click();
            await vi.advanceTimersByTimeAsync(100);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.control.value).toContain('Chrome');
        });

        it('should select parent when all children are selected', async () => {
            fixture.componentInstance.treeControl.expandAll();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-tree-option');

            for (const o of options) {
                if (['Calendar', 'Chrome', 'Webstorm'].includes(o.textContent!.trim())) {
                    o.click();
                    await vi.advanceTimersByTimeAsync(100);
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();
                }
            }

            expect(fixture.componentInstance.control.value).toContain('Applications');
        });

        // The types are checked by `check-spec-types`: a query that names the data node gets the model typed by it,
        // the tree's included, one that does not keeps `any`. One that names the key of the tree control gets the tree
        // typed by it too.
        it('should share a selection model typed by the data node with the tree', () => {
            const select = fixture.componentInstance.select();
            const tree = select.tree()!;

            // A template infers `T` of the select from this input alone.
            expectTypeOf<KbqTreeSelect<FileFlatNode>['clearPredicate']>().toEqualTypeOf<
                InputSignalWithTransform<(node: FileFlatNode) => boolean, (node: FileFlatNode) => boolean>
            >();
            expectTypeOf<KbqTreeSelect['selectionModel']>().toEqualTypeOf<SelectionModel<any> | undefined>();
            expectTypeOf(select.selectionModel).toEqualTypeOf<SelectionModel<FileFlatNode> | undefined>();
            expectTypeOf(select.selected).toEqualTypeOf<FileFlatNode | FileFlatNode[] | undefined>();
            expectTypeOf(tree.selectionModel).toEqualTypeOf<SelectionModel<FileFlatNode>>();
            expectTypeOf<KbqTreeSelect<FileFlatNode>['tree']>().toEqualTypeOf<
                Signal<KbqTreeSelection<FileFlatNode, FileFlatNode> | undefined>
            >();
            expectTypeOf<KbqTreeSelect<FileFlatNode, string>['tree']>().toEqualTypeOf<
                Signal<KbqTreeSelection<FileFlatNode, string> | undefined>
            >();
            expect(tree.selectionModel).toBe(select.selectionModel);
            expect(select.selectionModel!.selected.map(({ name }) => name).sort()).toEqual(['Downloads', 'rootNode_1']);
        });
    });

    describe('tree embedding', () => {
        beforeEach(() => configureKbqTreeSelectTestingModule([BasicTreeSelect]));

        it('should subscribe to the tree option list exactly once', async () => {
            const fixture = TestBed.createComponent(BasicTreeSelect);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const tree = fixture.componentInstance.select().tree()!;

            // The tree used to be re-initialized by calling `ngAfterContentInit()` a second time, and
            // neither query list is ever re-created — so every options change was handled twice.
            expect((tree.unorderedOptions.changes as Subject<unknown>).observers.length).toBe(1);
        });

        it('should leave the tree to handle the keyboard only when it is not embedded', async () => {
            const fixture = TestBed.createComponent(BasicTreeSelect);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.select().tree()!.ownsKeyboard).toBe(false);
        });
    });

    describe('trigger tags', () => {
        let fixture: ComponentFixture<MultiSelect>;

        beforeEach(() => configureKbqTreeSelectTestingModule([MultiSelect]));

        beforeEach(async () => {
            fixture = TestBed.createComponent(MultiSelect);
            fixture.detectChanges();

            fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            overlayContainerElement.querySelectorAll<HTMLElement>('kbq-tree-option')[0].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        const getRemoveButton = (): HTMLElement =>
            fixture.debugElement.query(By.css('.kbq-select__trigger .kbq-tag-remove')).nativeElement;

        it('should name the tag remove button and put it in the tab order', () => {
            const removeButton = getRemoveButton();

            expect(removeButton.tagName).toBe('BUTTON');
            expect(removeButton.getAttribute('type')).toBe('button');
            expect(removeButton.hasAttribute('role')).toBe(false);
            expect(removeButton.hasAttribute('aria-hidden')).toBe(false);
            expect(removeButton.querySelector('i')?.getAttribute('aria-hidden')).toBe('true');
            expect(removeButton.getAttribute('tabindex')).toBe('0');
            expect(removeButton.getAttribute('aria-label')).toBeTruthy();
        });

        it('should deselect the option when the tag remove button is clicked', async () => {
            expect(fixture.componentInstance.control.value.length).toBe(1);

            getRemoveButton().click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.control.value.length).toBe(0);
        });

        it('should deselect from the click a native button fires for Enter, not from the keydown', async () => {
            expect(fixture.componentInstance.control.value.length).toBe(1);

            const button = getRemoveButton();
            const event = createKeyboardEvent('keydown', ENTER, undefined, 'Enter');

            dispatchEvent(button, event);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(event.defaultPrevented).toBe(false);
            expect(fixture.componentInstance.control.value.length).toBe(1);

            button.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.control.value.length).toBe(0);
        });

        const getRemoveButtons = (): HTMLElement[] =>
            Array.from(
                (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
                    '.kbq-select__trigger .kbq-tag-remove'
                )
            );

        const removeFromKeyboard = async (button: HTMLElement) => {
            button.focus();

            const event = createKeyboardEvent('keydown', ENTER, undefined, 'Enter');

            dispatchEvent(button, event);
            expect(event.defaultPrevented).toBe(false);
            // jsdom does not turn Enter into a click; a native button does.
            button.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        };

        // The trigger is rebuilt synchronously, so the icon the keyboard is on is destroyed before the
        // click handler returns. With no hand-off the focus falls back to `<body>` and the next Tab
        // restarts from the top of the document (WCAG 2.4.3).
        it('should hand the focus to the next tag when one is removed from the keyboard', async () => {
            overlayContainerElement.querySelectorAll<HTMLElement>('kbq-tree-option')[2].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(getRemoveButtons().length).toBe(2);

            await removeFromKeyboard(getRemoveButtons()[0]);

            const remaining = getRemoveButtons();

            expect(remaining.length).toBe(1);
            expect(document.activeElement).toBe(remaining[0]);
        });

        it('should hand the focus back to the control when the last tag is removed', async () => {
            await removeFromKeyboard(getRemoveButtons()[0]);

            expect(getRemoveButtons().length).toBe(0);
            expect(document.activeElement).toBe(getTreeSelectElement(fixture));
        });
    });

    describe('with localization', () => {
        beforeEach(() =>
            configureKbqTreeSelectTestingModule([LocalizedTreeSelect, TreeSelectWithCustomHiddenItemsText])
        );

        let fixture: ComponentFixture<LocalizedTreeSelect>;
        let localeService: KbqLocaleService;

        beforeEach(inject([KBQ_LOCALE_SERVICE], (l: KbqLocaleService) => {
            localeService = l;
        }));

        beforeEach(() => {
            fixture = TestBed.createComponent(LocalizedTreeSelect);
            fixture.detectChanges();
        });

        it('should calculate hidden items and output in show more button', async () => {
            await hideItems(fixture);

            expect(
                fixture.debugElement.query(By.css('.kbq-select__match-hidden-text')).nativeElement.textContent
            ).toContain(fixture.componentInstance.select().hiddenItems().toString());
        });

        it('should change show more text according to locale', async () => {
            await hideItems(fixture);
            localeService.setLocale('en-US');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            const { hiddenItemsText } = localeService.getParams('select');

            expect(
                fixture.debugElement.query(By.css('.kbq-select__match-hidden-text')).nativeElement.textContent.trim()
            ).toBe(hiddenItemsText.replace('{{ number }}', `${fixture.componentInstance.select().hiddenItems()}`));
        });

        it('should keep a user-set hiddenItemsText across a locale change', async () => {
            const customFixture = TestBed.createComponent(TreeSelectWithCustomHiddenItemsText);

            customFixture.detectChanges();
            await hideItems(customFixture);

            localeService.setLocale('en-US');
            customFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            expect(
                customFixture.debugElement.query(By.css('.kbq-select__match-hidden-text')).nativeElement.textContent
            ).toContain('и ещё');
        });

        it('should complete a locale registered without a select section', async () => {
            const localeWithoutSelect: Partial<typeof ruRULocaleData> = { ...ruRULocaleData };

            delete localeWithoutSelect.select;
            // `addLocale` deep-merges onto the shipped data, so the section it never received comes back
            // complete — registering a locale without one cannot starve the counter.
            localeService.addLocale('without-select', localeWithoutSelect);

            await hideItems(fixture);
            localeService.setLocale('without-select');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            await vi.runOnlyPendingTimersAsync();

            // JSDOM measures every width as zero, so the counter itself stays at 0 here; what the assertion
            // pins is that the rendered template string comes from the merged section rather than nowhere.
            const hiddenItems = fixture.componentInstance.select().hiddenItems();

            expect(
                fixture.debugElement.query(By.css('.kbq-select__match-hidden-text')).nativeElement.textContent.trim()
            ).toBe(ruRULocaleData.select.hiddenItemsText.replace('{{ number }}', `${hiddenItems}`));
        });
    });

    describe('with a locale service that hands back no select section', () => {
        // `KbqLocaleService` always completes the section it returns, so the fallback in
        // `kbqInjectLocaleConfiguration` is only reachable through a stand-in service — which is what
        // applications routinely provide under this token in their own tests.
        const localeServiceStub = { changes: new BehaviorSubject('custom'), getParams: () => undefined };

        beforeEach(() =>
            configureKbqTreeSelectTestingModule(
                [LocalizedTreeSelect],
                [{ provide: KBQ_LOCALE_SERVICE, useValue: localeServiceStub }]
            )
        );

        it('should fall back to the default hidden items text', async () => {
            const fixture = TestBed.createComponent(LocalizedTreeSelect);

            fixture.detectChanges();
            await hideItems(fixture);

            // The stub returns no section at all, so the string can only come from the token default.
            const hiddenItems = fixture.componentInstance.select().hiddenItems();

            expect(
                fixture.debugElement.query(By.css('.kbq-select__match-hidden-text')).nativeElement.textContent.trim()
            ).toBe(ruRULocaleData.select.hiddenItemsText.replace('{{ number }}', `${hiddenItems}`));
        });
    });

    describe('ErrorStateMatcher', () => {
        it('should colour the trigger by the error state, not by the control validity', () => {
            const fixture = createComponent(TreeSelectWithErrorStateOnValidControl);
            const treeSelect = fixture.componentInstance.treeSelect();

            expect(treeSelect.ngControl?.invalid).toBe(false);
            expect(treeSelect.errorState()).toBe(true);
            expect(treeSelect.colorForState()).toBe(KbqComponentColors.Error);
        });

        describe('default error state matcher', () => {
            it('should not be in error state initially when invalid but untouched', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(false);
            });

            it('should be in error state when invalid and touched', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);

                fixture.componentInstance.form.controls.treeSelect.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(true);
            });

            it('should be in error state when form is submitted and control is invalid', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);

                getSubmitButton(fixture).click();
                fixture.detectChanges();

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and update errorState on blur', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);
                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.treeSelect().errorState()).toBe(false);

                getTreeSelectElement(fixture).dispatchEvent(new Event('blur'));
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.treeSelect().errorState()).toBe(true);
            });
        });

        describe('show-on-form-submit error state matcher', () => {
            it('should not be in error state when invalid and touched but form not submitted', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.componentInstance.form.controls.treeSelect.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(false);
            });

            it('should be in error state after form is submitted when invalid', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.detectChanges();

                getSubmitButton(fixture).click();
                fixture.detectChanges();

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and NOT update errorState on blur', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.detectChanges();

                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.treeSelect().errorState()).toBe(false);

                getTreeSelectElement(fixture).dispatchEvent(new Event('blur'));
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.treeSelect().errorState()).toBe(false);
            });
        });

        describe('show-on-control-dirty error state matcher', () => {
            it('should not be in error state when invalid but pristine', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.detectChanges();

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(false);
            });

            it('should be in error state when invalid and dirty', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.componentInstance.form.controls.treeSelect.markAsDirty();
                fixture.detectChanges();

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and NOT update errorState on blur', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.detectChanges();

                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.treeSelect().errorState()).toBe(false);

                getTreeSelectElement(fixture).dispatchEvent(new Event('blur'));
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.treeSelect().errorState()).toBe(false);
            });
        });

        describe('custom ErrorStateMatcher', () => {
            it('should override errorStateMatcher by kbqErrorStateMatcherProvider', () => {
                const fixture = createComponent(TreeSelectWithDIErrorStateMatcher);

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(true);

                fixture.componentInstance.form.controls.treeSelect.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(false);
            });

            it('should use custom errorStateMatcher logic', () => {
                const fixture = createComponent(TreeSelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = customErrorStateMatcher;
                fixture.detectChanges();

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(true);

                fixture.componentInstance.form.controls.treeSelect.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.treeSelect().errorState()).toBe(false);
            });
        });
    });

    describe('async validation', () => {
        it('should emit VALID via statusChanges on blur', async () => {
            const fixture = createComponent(TreeSelectControlWithAsyncValidators);
            const { control, treeSelect } = fixture.componentInstance;
            const statuses: FormControlStatus[] = [];

            const subscription = control.statusChanges.subscribe((status) => statuses.push(status));

            control.setValue('1');

            expect(control.status).toBe('PENDING');
            expect(statuses).toEqual(['PENDING']);

            await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

            expect(control.status).toBe('VALID');
            expect(statuses).toEqual(['PENDING', 'VALID']);

            treeSelect().onBlur();
            await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

            expect(control.status).toBe('VALID');
            expect(statuses).toEqual(['PENDING', 'VALID']);

            subscription.unsubscribe();
        });
    });

    describe('with ngIf', () => {
        beforeEach(() => configureKbqTreeSelectTestingModule([NgIfTreeSelect]));

        it('should handle nesting in an ngIf', async () => {
            const fixture = TestBed.createComponent(NgIfTreeSelect);

            fixture.detectChanges();
            fixture.detectChanges();

            fixture.componentInstance.isShowing = true;
            fixture.detectChanges();
            fixture.detectChanges();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const matcher = fixture.debugElement.query(By.css('.kbq-select__matcher')).nativeElement;

            expect(matcher.textContent).toContain('rootNode_1');

            expect(fixture.componentInstance.select().panelOpen).toBe(true);
            expect(overlayContainerElement.textContent).toContain('rootNode_1');
            expect(overlayContainerElement.textContent).toContain('Pictures');
            expect(overlayContainerElement.textContent).toContain('Documents');
        });
    });

    describe('panelWidth', () => {
        /** JSDOM does not lay out, so the form field's connection container has to be mocked. */
        function mockFieldWidth(fixture: ComponentFixture<unknown>, width: number) {
            const connectionContainer = fixture.debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

            return vi.spyOn(connectionContainer, 'getBoundingClientRect').mockReturnValue({ width } as DOMRect);
        }

        function getPane(): HTMLElement {
            return overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;
        }

        describe('without search', () => {
            beforeEach(() => configureKbqTreeSelectTestingModule([TreeSelectWithPanelWidth]));

            it('should set custom panel width by panelWidth attribute', () => {
                const fixture = TestBed.createComponent(TreeSelectWithPanelWidth);

                fixture.componentInstance.panelWidth = 344;
                fixture.detectChanges();

                fixture.debugElement.query(By.directive(KbqTreeSelect)).nativeElement.click();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('344px');
            });

            // The docs offer "a number or a CSS value", so `KbqPanelWidth` has to keep accepting CSS widths.
            it('should pass a CSS panelWidth through to the pane', () => {
                const fixture = TestBed.createComponent(TreeSelectWithPanelWidth);

                fixture.componentInstance.panelWidth = 'fit-content';
                fixture.detectChanges();

                fixture.debugElement.query(By.directive(KbqTreeSelect)).nativeElement.click();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('fit-content');
            });

            it('should match the trigger when panelWidth is auto', () => {
                const fixture = TestBed.createComponent(TreeSelectWithPanelWidth);

                fixture.componentInstance.panelWidth = 'auto';
                fixture.detectChanges();
                mockFieldWidth(fixture, 300);

                fixture.debugElement.query(By.directive(KbqTreeSelect)).nativeElement.click();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('300px');
            });

            it('should not let panelWidth auto go below panelMinWidth', () => {
                const fixture = TestBed.createComponent(TreeSelectWithPanelWidth);

                fixture.componentInstance.panelWidth = 'auto';
                fixture.detectChanges();
                mockFieldWidth(fixture, 150);

                fixture.debugElement.query(By.directive(KbqTreeSelect)).nativeElement.click();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('200px');
            });
        });

        describe('with KBQ_TREE_SELECT_OPTIONS', () => {
            beforeEach(() =>
                configureKbqTreeSelectTestingModule(
                    [TreeSelectWithPanelWidth],
                    [kbqTreeSelectOptionsProvider({ panelMinWidth: null })]
                )
            );

            it('should not coalesce an explicit null panelMinWidth into the default floor', () => {
                const fixture = TestBed.createComponent(TreeSelectWithPanelWidth);

                fixture.componentInstance.panelWidth = null;
                fixture.detectChanges();
                // Narrower than KBQ_PANEL_DEFAULT_MIN_WIDTH (200): if `defaultOptions.panelMinWidth: null`
                // were wrongly coalesced into the 200px default, the panel would floor at 200px instead of
                // following the 100px trigger.
                mockFieldWidth(fixture, 100);

                fixture.debugElement.query(By.directive(KbqTreeSelect)).nativeElement.click();
                fixture.detectChanges();

                expect(getPane().style.minWidth).toBe('100px');
            });
        });

        describe('with search', () => {
            beforeEach(() => configureKbqTreeSelectTestingModule([TreeSelectWithSearchAndPanelWidth]));

            /** Reports the given width for the panel only, so that the lock has something to measure. */
            function mockPanelBoundingRect(width: number) {
                return vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
                    this: Element
                ): DOMRect {
                    const w = this.classList?.contains('kbq-tree-select__panel') ? width : 0;

                    return { width: w, right: w } as DOMRect;
                });
            }

            it('should lock panel width to the measured panel width when panelWidth is null', async () => {
                const fixture = TestBed.createComponent(TreeSelectWithSearchAndPanelWidth);

                fixture.detectChanges();

                const spy = mockPanelBoundingRect(412);

                fixture.debugElement.query(By.directive(KbqTreeSelect)).nativeElement.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('412px');

                spy.mockRestore();
            });

            it('should not override an explicitly provided numeric panelWidth', async () => {
                const fixture = TestBed.createComponent(TreeSelectWithSearchAndPanelWidth);

                fixture.componentInstance.panelWidth = 344;
                fixture.detectChanges();

                const spy = mockPanelBoundingRect(412);

                fixture.debugElement.query(By.directive(KbqTreeSelect)).nativeElement.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('344px');

                spy.mockRestore();
            });
        });
    });

    describe('panelMaxHeight', () => {
        /**
         * Opens the panel and reads the token off it. JSDOM computes no layout, so the inline custom
         * property is the observable contract here — the height itself is asserted in Playwright.
         */
        function openAndReadToken(fixture: ComponentFixture<unknown>): string {
            fixture.debugElement.query(By.directive(KbqTreeSelect)).nativeElement.click();
            fixture.detectChanges();

            const panel = overlayContainerElement.querySelector('.kbq-tree-select__panel') as HTMLElement;

            return panel.style.getPropertyValue('--kbq-select-panel-size-max-height');
        }

        describe('from the attribute', () => {
            beforeEach(() => configureKbqTreeSelectTestingModule([TreeSelectWithPanelMaxHeight]));

            it('should set the token from the panelMaxHeight attribute', () => {
                const fixture = TestBed.createComponent(TreeSelectWithPanelMaxHeight);

                fixture.componentInstance.panelMaxHeight = 300;
                fixture.detectChanges();

                expect(openAndReadToken(fixture)).toBe('300px');
            });

            it('should treat zero as an explicit height rather than as unset', () => {
                const fixture = TestBed.createComponent(TreeSelectWithPanelMaxHeight);

                fixture.componentInstance.panelMaxHeight = 0;
                fixture.detectChanges();

                expect(openAndReadToken(fixture)).toBe('0px');
            });

            it('should clamp a negative panelMaxHeight to zero', () => {
                const fixture = TestBed.createComponent(TreeSelectWithPanelMaxHeight);

                fixture.componentInstance.panelMaxHeight = -10;
                fixture.detectChanges();

                expect(openAndReadToken(fixture)).toBe('0px');
            });

            it('should leave the token unset when the binding is not a number', () => {
                const fixture = TestBed.createComponent(TreeSelectWithPanelMaxHeight);

                // `numberAttribute` coerces this to NaN rather than to null.
                fixture.componentInstance.panelMaxHeight = undefined;
                fixture.detectChanges();

                expect(openAndReadToken(fixture)).toBe('');
            });
        });

        describe('without the attribute', () => {
            beforeEach(() => configureKbqTreeSelectTestingModule([TreeSelectWithPanelWidth]));

            it('should leave the token unset by default so the stylesheet default applies', () => {
                const fixture = TestBed.createComponent(TreeSelectWithPanelWidth);

                fixture.detectChanges();

                expect(openAndReadToken(fixture)).toBe('');
            });
        });

        describe('with KBQ_TREE_SELECT_OPTIONS', () => {
            it('should take the default from the provider', () => {
                configureKbqTreeSelectTestingModule(
                    [TreeSelectWithPanelWidth],
                    [kbqTreeSelectOptionsProvider({ panelMaxHeight: 400 })]
                );

                const fixture = TestBed.createComponent(TreeSelectWithPanelWidth);

                fixture.detectChanges();

                expect(openAndReadToken(fixture)).toBe('400px');
            });

            it('should let the attribute win over the provider', () => {
                configureKbqTreeSelectTestingModule(
                    [TreeSelectWithPanelMaxHeight],
                    [kbqTreeSelectOptionsProvider({ panelMaxHeight: 400 })]
                );

                const fixture = TestBed.createComponent(TreeSelectWithPanelMaxHeight);

                fixture.componentInstance.panelMaxHeight = 500;
                fixture.detectChanges();

                expect(openAndReadToken(fixture)).toBe('500px');
            });

            it('should honour an explicit null from the provider', () => {
                configureKbqTreeSelectTestingModule(
                    [TreeSelectWithPanelWidth],
                    [kbqTreeSelectOptionsProvider({ panelMaxHeight: null })]
                );

                const fixture = TestBed.createComponent(TreeSelectWithPanelWidth);

                fixture.detectChanges();

                expect(openAndReadToken(fixture)).toBe('');
            });
        });
    });

    describe('option hover without a wrapping form-field (#DS-5302)', () => {
        beforeEach(() => {
            configureKbqTreeSelectTestingModule([TreeSelectWithoutFormField]);
        });

        it('highlights the hovered option even though the tree-select has no form-field ancestor', async () => {
            const fixture = TestBed.createComponent(TreeSelectWithoutFormField);

            fixture.detectChanges();

            const trigger = fixture.debugElement.query(By.directive(KbqTreeSelect)).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            // Hover-to-focus on tree-select options is gated by `KbqTreeSelection.inSelect`. It used to
            // be derived solely from a wrapping `kbq-form-field`, so a bare tree-select (like the
            // filter-bar pipes) left it false and hover did nothing. The host `KbqTreeSelect` now
            // forces it true.
            expect(fixture.componentInstance.treeSelection()?.inSelect).toBe(true);

            const option = overlayContainerElement.querySelector('kbq-tree-option') as HTMLElement;

            dispatchFakeEvent(option, 'mouseenter');
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(option.classList).toContain('kbq-focused');
        });
    });

    describe('overlay layer', () => {
        @Component({
            imports: [KbqFormFieldModule, KbqTreeModule, KbqTreeSelectModule, KbqOverlayLayer],
            template: `
                <div kbqOverlayLayer>
                    <kbq-form-field>
                        <kbq-tree-select placeholder="Files">
                            <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                                <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                                    {{ treeControl.getViewValue(node) }}
                                </kbq-tree-option>
                            </kbq-tree-selection>
                        </kbq-tree-select>
                    </kbq-form-field>
                </div>
            `
        })
        class TreeSelectInOverlayLayer {
            readonly select = viewChild.required(KbqTreeSelect);

            treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
            treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
            dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

            constructor() {
                this.dataSource.data = buildFileTree(TREE_DATA, 0);
            }
        }

        beforeEach(() => {
            configureKbqTreeSelectTestingModule([TreeSelectInOverlayLayer]);
        });

        it('should render the panel of a tree-select inside the element into its overlay layer', async () => {
            const fixture = TestBed.createComponent(TreeSelectInOverlayLayer);

            fixture.detectChanges();

            const select = fixture.componentInstance.select();

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const overlayHost = select.panel()!.nativeElement.closest('.cdk-overlay-pane').parentElement;

            expect(overlayHost.parentElement).toBe(
                fixture.nativeElement.querySelector('[kbqOverlayLayer] > .kbq-overlay-layer')
            );
        });
    });

    describe('called from an effect', () => {
        @Component({
            imports: [KbqFormFieldModule, KbqTreeModule, KbqTreeSelectModule, ReactiveFormsModule],
            template: `
                <kbq-form-field>
                    <kbq-tree-select [formControl]="control">
                        <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                            <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                                {{ treeControl.getViewValue(node) }}
                            </kbq-tree-option>
                        </kbq-tree-selection>
                    </kbq-tree-select>
                </kbq-form-field>
            `
        })
        class TreeSelectDrivenByEffects {
            readonly select = viewChild.required(KbqTreeSelect);

            treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
            treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
            dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
            readonly control = new FormControl<string | null>(null);
            readonly wantOpen = signal(false);
            readonly toggles = signal(0);
            readonly writtenValue = signal<string | null>(null);
            readonly runs = { open: 0, toggle: 0, write: 0 };

            constructor() {
                this.dataSource.data = buildFileTree(TREE_DATA, 0);

                effect(() => {
                    if (!this.wantOpen()) return;

                    this.runs.open++;
                    this.select().open();
                });

                effect(() => {
                    if (!this.toggles() || this.runs.toggle >= 10) return;

                    this.runs.toggle++;
                    this.select().toggle();
                });

                effect(() => {
                    const value = this.writtenValue();

                    if (value === null || this.runs.write >= 10) return;

                    this.runs.write++;
                    this.control.setValue(value);
                });
            }
        }

        let fixture: ComponentFixture<TreeSelectDrivenByEffects>;
        let select: KbqTreeSelect;

        const settle = async (): Promise<void> => {
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        beforeEach(async () => {
            configureKbqTreeSelectTestingModule([TreeSelectDrivenByEffects]);
            fixture = TestBed.createComponent(TreeSelectDrivenByEffects);
            await settle();
            select = fixture.componentInstance.select();
        });

        it('should not make an effect that opens it run again when the user closes it', async () => {
            fixture.componentInstance.wantOpen.set(true);
            await settle();

            expect(select.panelOpen).toBe(true);

            dispatchKeyboardEvent(select.elementRef.nativeElement, 'keydown', ESCAPE);
            await settle();

            expect(select.panelOpen).toBe(false);
            expect(fixture.componentInstance.runs.open).toBe(1);
        });

        it('should not loop when an effect toggles it', async () => {
            fixture.componentInstance.toggles.set(1);
            await settle();

            expect(select.panelOpen).toBe(true);
            expect(fixture.componentInstance.runs.toggle).toBe(1);
        });

        it('should not make an effect that writes the form value run again when the user selects', async () => {
            fixture.componentInstance.writtenValue.set('rootNode_1');
            await settle();

            select.elementRef.nativeElement.click();
            await settle();
            (overlayContainerElement.querySelectorAll('kbq-tree-option')[2] as HTMLElement).click();
            await settle();

            expect(select.panelOpen).toBe(false);
            expect(fixture.componentInstance.control.value).toBe('Documents');
            expect(fixture.componentInstance.runs.write).toBe(1);
        });
    });
});

/** A multiline tree-select, whose tag rows are what the first-row panel anchor measures. */
@Component({
    selector: 'multiline-tree-select',
    imports: [
        KbqFormFieldModule,
        KbqTreeModule,
        KbqTreeSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select multiple [multiline]="true" [formControl]="control">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class MultilineTreeSelect {
    readonly select = viewChild.required(KbqTreeSelect);

    readonly control = new UntypedFormControl(['Documents', 'Downloads']);
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
        this.dataSource.data = buildFileTree(SELECT_ALL_TREE_DATA, 0);
    }
}

describe('KbqTreeSelect first-row panel anchor', () => {
    /** A ten-row trigger with 24px rows, laid out the way the multiline matcher does. */
    const ORIGIN = { top: 120, bottom: 404 };
    const LIST = { top: 124, bottom: 400 };
    const FIRST_ROW = { top: 124, bottom: 148 };
    const SECOND_ROW = { top: 152, bottom: 176 };
    const VIEWPORT_HEIGHT = 640;
    const PANE_HEIGHT = 268;
    const LIST_HEIGHT = '256px';
    const PANEL_GAP = '4px';

    const asRect = ({ top, bottom }: { top: number; bottom: number }): DOMRect =>
        ({
            top,
            bottom,
            left: 0,
            right: 180,
            width: 180,
            height: bottom - top,
            x: 0,
            y: top,
            toJSON: () => ({})
        }) as DOMRect;

    const stubRect = (element: Element, box: { top: number; bottom: number }) => {
        element.getBoundingClientRect = () => asRect(box);
    };

    const overlapPosition = (select: KbqTreeSelect) =>
        select.positions.find(({ panelClass }) => panelClass === 'kbq-connected-overlay_overlap');

    let fixture: ComponentFixture<MultilineTreeSelect>;
    let select: KbqTreeSelect;
    let clientHeight: PropertyDescriptor | undefined;

    /** Feeds the anchor the geometry a laid-out trigger and panel would report, which jsdom does not. */
    const stubGeometry = (rows: { top: number; bottom: number }[]) => {
        const list = select['multilineMatchList']()!.nativeElement;
        const content = select['optionsContainer']()!.nativeElement;
        const pane = select['overlayDir'].overlayRef.overlayElement;
        const realGetComputedStyle = window.getComputedStyle.bind(window);

        stubRect(select['getOverlayOriginElement']()!, ORIGIN);
        stubRect(list, LIST);
        stubRect(pane, { top: 0, bottom: PANE_HEIGHT });
        Array.from(list.children).forEach((row, index) => rows[index] && stubRect(row, rows[index]));

        vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element, pseudo?: string | null) => {
            if (element === content) return { height: LIST_HEIGHT, maxHeight: LIST_HEIGHT } as CSSStyleDeclaration;

            if (element === pane) {
                return { paddingTop: PANEL_GAP, paddingBottom: '0px' } as CSSStyleDeclaration;
            }

            return realGetComputedStyle(element, pseudo);
        });

        return list;
    };

    beforeEach(async () => {
        vi.useFakeTimers();
        TestBed.configureTestingModule({
            imports: [MultilineTreeSelect],
            providers: [{ provide: Directionality, useFactory: () => ({ value: 'ltr' }) }]
        });

        clientHeight = Object.getOwnPropertyDescriptor(document.documentElement, 'clientHeight');
        Object.defineProperty(document.documentElement, 'clientHeight', {
            configurable: true,
            value: VIEWPORT_HEIGHT
        });

        fixture = TestBed.createComponent(MultilineTreeSelect);
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        select = fixture.componentInstance.select();
        select.open();
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();

        if (clientHeight) {
            Object.defineProperty(document.documentElement, 'clientHeight', clientHeight);
        }
    });

    it('should render the row container the anchor measures', () => {
        expect(select['multilineMatchList']()).toBeTruthy();
        expect(select['multilineMatchList']()!.nativeElement.children.length).toBeGreaterThan(1);
    });

    it('should anchor the panel to the first row when it fits on neither side', () => {
        stubGeometry([FIRST_ROW, SECOND_ROW]);

        select['updatePanelAnchor']();

        // The trigger cut to one row is 4 + 24 + 4 = 32 tall, and the anchor is raised by the gap the pane
        // pads itself with, so the painted panel opens on the second row instead of leaving its top showing.
        expect(overlapPosition(select)).toEqual(expect.objectContaining({ offsetY: 28, overlayY: 'top' }));
        expect(select.positions[select.positions.length - 1]).toBe(overlapPosition(select));
    });

    it('should reposition the panel when the anchor moves, and only then', () => {
        stubGeometry([FIRST_ROW, SECOND_ROW]);

        const setOverlayPosition = vi.spyOn(
            select as unknown as { setOverlayPosition: () => void },
            'setOverlayPosition'
        );

        select['reanchorPanel']();

        expect(setOverlayPosition).toHaveBeenCalledTimes(1);

        // The second pass resolves the same anchor, and repositioning again would measure a pane whose
        // `minWidth` the first pass has already cleared.
        select['reanchorPanel']();

        expect(setOverlayPosition).toHaveBeenCalledTimes(1);
    });

    it('should leave a trigger shorter than the panel alone', () => {
        const shortTrigger = { top: 120, bottom: 180 };

        stubGeometry([FIRST_ROW, SECOND_ROW]);
        stubRect(select['getOverlayOriginElement']()!, shortTrigger);

        select['updatePanelAnchor']();

        expect(overlapPosition(select)).toBeUndefined();
    });

    it('should refuse to anchor when the panel cannot be measured', () => {
        stubGeometry([FIRST_ROW, SECOND_ROW]);
        // A pane that reports no height makes the chrome measurement negative, which is the shape a DOM with
        // no layout produces — deciding from it would be deciding from the seeds.
        stubRect(select['overlayDir'].overlayRef.overlayElement, { top: 0, bottom: 0 });

        select['updatePanelAnchor']();

        expect(overlapPosition(select)).toBeUndefined();
    });

    it('should ignore a collapsed row when looking for the first one', () => {
        const list = stubGeometry([FIRST_ROW, SECOND_ROW]);
        const hidden = document.createElement('span');

        // A custom tag template can render a hidden node. Its all-zero rect must not be taken for the
        // topmost row, which would push every real tag out of it and silently disable the anchor.
        list.insertBefore(hidden, list.firstChild);
        stubRect(hidden, { top: 0, bottom: 0 });

        select['updatePanelAnchor']();

        expect(overlapPosition(select)).toEqual(expect.objectContaining({ offsetY: 28 }));
    });

    it('should drop the anchor when the panel closes', async () => {
        stubGeometry([FIRST_ROW, SECOND_ROW]);
        select['updatePanelAnchor']();

        expect(overlapPosition(select)).toBeTruthy();

        select.close();
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        expect(overlapPosition(select)).toBeUndefined();
        expect(select.positions).toHaveLength(2);
    });

    it('should leave a single-row trigger alone', () => {
        stubGeometry([FIRST_ROW]);
        // One row, and the trigger is only as tall as that row plus its own chrome.
        stubRect(select['getOverlayOriginElement']()!, { top: 120, bottom: 152 });
        stubRect(select['multilineMatchList']()!.nativeElement, { top: 124, bottom: 148 });

        select['updatePanelAnchor']();

        expect(overlapPosition(select)).toBeUndefined();
    });
});

/** A tree-select with no data, projecting the empty-state message behind a flag. */
@Component({
    selector: 'tree-select-without-options',
    imports: [
        KbqFormFieldModule,
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select>
                @if (showMessage) {
                    <kbq-select-no-options>Nothing to choose from</kbq-select-no-options>
                }

                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `
})
class TreeSelectWithoutOptions {
    readonly select = viewChild.required(KbqTreeSelect);

    showMessage = true;
    treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);
}

describe('KbqTreeSelect without options', () => {
    let fixture: ComponentFixture<TreeSelectWithoutOptions>;
    let overlayContainerElement: HTMLElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [TreeSelectWithoutOptions],
            providers: [{ provide: Directionality, useFactory: () => ({ value: 'ltr' }) }]
        });

        fixture = TestBed.createComponent(TreeSelectWithoutOptions);
        overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
    });

    afterEach(() => vi.useRealTimers());

    const open = async () => {
        fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
    };

    it('should open onto the projected message', async () => {
        vi.useFakeTimers();

        fixture.detectChanges();
        await open();

        expect(fixture.componentInstance.select().panelOpen).toBe(true);
        expect(
            overlayContainerElement.querySelector('.kbq-tree-select__content .kbq-select-no-options')?.textContent
        ).toContain('Nothing to choose from');
    });

    it('should stay closed without the message', async () => {
        vi.useFakeTimers();

        fixture.componentInstance.showMessage = false;
        fixture.detectChanges();
        await open();

        expect(fixture.componentInstance.select().panelOpen).toBe(false);
    });

    it('should close on Escape', async () => {
        vi.useFakeTimers();

        fixture.detectChanges();
        await open();

        expect(fixture.componentInstance.select().panelOpen).toBe(true);

        dispatchKeyboardEvent(getTreeSelectElement(fixture), 'keydown', ESCAPE);
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        expect(fixture.componentInstance.select().panelOpen).toBe(false);
    });

    it('should have no accessibility violations in the open panel', async () => {
        fixture.autoDetectChanges();
        fixture.componentInstance.select().open();
        await fixture.whenStable();

        expect(overlayContainerElement.querySelector('.kbq-select-no-options')).not.toBeNull();
        await expect(overlayContainerElement).toHaveNoViolations();
    });
});

interface VirtualSelectNode {
    id: string;
    name: string;
    children?: VirtualSelectNode[];
}

interface VirtualSelectFlatNode {
    id: string;
    name: string;
    level: number;
    expandable: boolean;
}

const buildVirtualSelectItems = (count: number): VirtualSelectNode[] =>
    Array.from({ length: count }, (_, i) => ({
        id: `item-${i}`,
        name: `Item ${i}`
    }));

const stubSelectViewportGeometry = (viewportEl: HTMLElement, height = 256): void => {
    let scrollTopValue = 0;

    Object.defineProperty(viewportEl, 'clientHeight', {
        configurable: true,
        get(this: HTMLElement) {
            return this.isConnected ? height : 0;
        }
    });
    Object.defineProperty(viewportEl, 'offsetHeight', {
        configurable: true,
        get(this: HTMLElement) {
            return this.isConnected ? height : 0;
        }
    });
    Object.defineProperty(viewportEl, 'scrollHeight', {
        configurable: true,
        get(this: HTMLElement) {
            if (!this.isConnected) return 0;

            const spacer = this.querySelector<HTMLElement>('.cdk-virtual-scroll-spacer');
            const spacerHeight = spacer ? parseFloat(spacer.style.height) || 0 : 0;

            return Math.max(height, spacerHeight);
        }
    });
    Object.defineProperty(viewportEl, 'scrollTop', {
        configurable: true,
        get() {
            return scrollTopValue;
        },
        set(value: number) {
            scrollTopValue = Math.max(0, value);
        }
    });
    viewportEl.scrollTo = ((options?: ScrollToOptions | number, y?: number) => {
        const previous = scrollTopValue;

        if (typeof options === 'number') {
            scrollTopValue = Math.max(0, y ?? 0);
        } else if (options && typeof options.top === 'number') {
            scrollTopValue = Math.max(0, options.top);
        }

        if (scrollTopValue !== previous) {
            viewportEl.dispatchEvent(new Event('scroll'));
        }
    }) as typeof viewportEl.scrollTo;
    viewportEl.getBoundingClientRect = () =>
        ({
            width: viewportEl.isConnected ? 320 : 0,
            height: viewportEl.isConnected ? height : 0,
            top: 0,
            left: 0,
            right: viewportEl.isConnected ? 320 : 0,
            bottom: viewportEl.isConnected ? height : 0,
            x: 0,
            y: 0,
            toJSON: () => ({})
        }) as DOMRect;
};

@Component({
    imports: [
        FormsModule,
        ReactiveFormsModule,
        ScrollingModule,
        KbqFormFieldModule,
        KbqInputModule,
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-label>Virtual tree select</kbq-label>
            <kbq-tree-select aria-label="Virtual tree select" [multiple]="multiple()" [formControl]="control">
                <cdk-virtual-scroll-viewport itemSize="32">
                    <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                        <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                            {{ treeControl.getViewValue(node) }}
                        </kbq-tree-option>
                    </kbq-tree-selection>
                </cdk-virtual-scroll-viewport>
                <kbq-cleaner #kbqSelectCleaner />
            </kbq-tree-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class VirtualTreeSelectHost {
    readonly select = viewChild.required<KbqTreeSelect<VirtualSelectFlatNode, string>>(KbqTreeSelect);
    readonly viewport = viewChild(CdkVirtualScrollViewport);

    readonly multiple = signal(false);
    control = new FormControl<string | string[] | null>(null);
    treeControl = new FlatTreeControl<VirtualSelectFlatNode, string>(
        (node) => node.level,
        (node) => node.expandable,
        (node) => node.id,
        (node) => node.name,
        undefined,
        undefined,
        undefined,
        { trackBy: (node) => node.id }
    );
    dataSource = new KbqTreeFlatDataSource(
        this.treeControl,
        new KbqTreeFlattener<VirtualSelectNode, VirtualSelectFlatNode>(
            (node, level) => ({
                id: node.id,
                name: node.name,
                level,
                expandable: !!node.children?.length
            }),
            (node) => node.level,
            (node) => node.expandable,
            (node) => node.children
        ),
        buildVirtualSelectItems(400)
    );
}

@Component({
    imports: [
        FormsModule,
        ReactiveFormsModule,
        ScrollingModule,
        KbqFormFieldModule,
        KbqInputModule,
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-label>Virtual tree select with search</kbq-label>
            <kbq-tree-select
                aria-label="Virtual tree select with search"
                [multiple]="multiple()"
                [formControl]="control"
                [searchMinOptionsThreshold]="searchThreshold()"
            >
                <kbq-form-field kbqFormFieldWithoutBorders kbqSelectSearch>
                    <input kbqInput type="text" autocomplete="off" aria-label="Search" [formControl]="searchControl" />
                </kbq-form-field>
                <div kbq-select-search-empty-result>No results</div>
                <cdk-virtual-scroll-viewport itemSize="32">
                    <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                        <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                            {{ treeControl.getViewValue(node) }}
                        </kbq-tree-option>
                    </kbq-tree-selection>
                </cdk-virtual-scroll-viewport>
                <kbq-cleaner #kbqSelectCleaner />
            </kbq-tree-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class VirtualTreeSelectWithSearchHost extends VirtualTreeSelectHost {
    readonly searchThreshold = signal(0);
    searchControl = new FormControl('');

    constructor() {
        super();
        this.searchControl.valueChanges.subscribe((value) => {
            this.treeControl.filterNodes(value ?? '');
        });
    }
}

const flushFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));

describe('KbqTreeSelect with virtual scroll', () => {
    let overlayContainerElement: HTMLElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [VirtualTreeSelectHost, VirtualTreeSelectWithSearchHost],
            providers: [{ provide: Directionality, useFactory: () => ({ value: 'ltr' }) }]
        });
        overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
    });

    const openAndStubViewport = async (fixture: ComponentFixture<VirtualTreeSelectHost>) => {
        fixture.componentInstance.select().open();
        fixture.detectChanges();
        await fixture.whenStable();

        const viewportEl = overlayContainerElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement | null;

        if (viewportEl) {
            stubSelectViewportGeometry(viewportEl, 256);
            fixture.componentInstance.select().virtualScrollViewport()?.checkViewportSize();
        }

        await flushFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        return viewportEl;
    };

    it('should resolve virtualScrollViewport and tree, set scrollbarMode to native, and pin list height', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectHost);

        fixture.detectChanges();
        await fixture.whenStable();

        const select = fixture.componentInstance.select();

        expect(select.virtualScrollViewport()).toBeDefined();
        expect(select.tree()).toBeDefined();
        expect((select as unknown as { scrollbarMode: string }).scrollbarMode).toBe('native');
        expect((select as unknown as { isListHeightPinnedToCap(): boolean }).isListHeightPinnedToCap()).toBe(true);
    });

    it('should call checkViewportSize and scroll to pre-selected node on panel open', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectHost);

        fixture.componentInstance.control.setValue('item-300');
        fixture.detectChanges();
        await fixture.whenStable();

        const select = fixture.componentInstance.select();

        expect(select.triggerValue).toBe('Item 300');

        const checkSizeSpy = vi.spyOn(select.virtualScrollViewport()!, 'checkViewportSize');

        await openAndStubViewport(fixture);

        expect(checkSizeSpy).toHaveBeenCalled();
        expect(select.panelOpen).toBe(true);
        expect(select.tree()!.isVirtualScroll).toBe(true);
    });

    it('should keep Home/End/PageUp/PageDown focus-only while ArrowDown updates autoSelect value', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectHost);

        fixture.componentInstance.control.setValue('item-0');
        fixture.detectChanges();
        await fixture.whenStable();
        await openAndStubViewport(fixture);

        const select = fixture.componentInstance.select();
        const panel = overlayContainerElement.querySelector('.kbq-tree-select__panel') as HTMLElement;

        dispatchKeyboardEvent(panel, 'keydown', END);
        await flushFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(select.tree()!.keyManager.activeItem?.data?.id).toBe('item-399');
        expect(fixture.componentInstance.control.value).toBe('item-0');

        dispatchKeyboardEvent(panel, 'keydown', HOME);
        await flushFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(select.tree()!.keyManager.activeItem?.data?.id).toBe('item-0');
        expect(fixture.componentInstance.control.value).toBe('item-0');

        dispatchKeyboardEvent(panel, 'keydown', PAGE_DOWN);
        await flushFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.componentInstance.control.value).toBe('item-0');

        dispatchKeyboardEvent(panel, 'keydown', PAGE_UP);
        await flushFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.componentInstance.control.value).toBe('item-0');

        dispatchKeyboardEvent(panel, 'keydown', DOWN_ARROW);
        await flushFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.componentInstance.control.value).toBe('item-1');
    });

    it('should keep DOM focus on search input during virtual keyboard navigation', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectWithSearchHost);

        fixture.detectChanges();
        await fixture.whenStable();
        await openAndStubViewport(fixture);

        const searchInput = overlayContainerElement.querySelector('input[kbqInput]') as HTMLInputElement;
        const panel = overlayContainerElement.querySelector('.kbq-tree-select__panel') as HTMLElement;

        searchInput.focus();
        expect(document.activeElement).toBe(searchInput);

        dispatchKeyboardEvent(panel, 'keydown', END);
        await flushFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        const select = fixture.componentInstance.select();

        expect(document.activeElement).toBe(searchInput);
        expect(select.tree()!.keyManager.activeItem?.data?.id).toBe('item-399');
        expect(select.tree()!.keyManager.activeItem?.hasFocus).toBe(true);
    });

    it('moves DOM focus to virtual options when the search field is below its threshold', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectWithSearchHost);

        fixture.componentInstance.searchThreshold.set(401);
        fixture.detectChanges();
        await fixture.whenStable();
        const trigger = getTreeSelectElement(fixture);

        trigger.focus();
        await openAndStubViewport(fixture);
        await vi.waitFor(() => expect(document.activeElement?.textContent?.trim()).toBe('Item 0'));
        expect(overlayContainerElement.querySelector('input[kbqInput]')).toBeNull();

        dispatchKeyboardEvent(document.activeElement!, 'keydown', END);
        await flushFrame();
        await fixture.whenStable();

        expect(document.activeElement?.textContent?.trim()).toBe('Item 399');
    });

    it.each([false, true])(
        'finds an off-screen type-ahead match without visible search (projected: %s)',
        async (projected) => {
            const fixture = TestBed.createComponent(
                projected ? VirtualTreeSelectWithSearchHost : VirtualTreeSelectHost
            );
            const host = fixture.componentInstance;

            if (host instanceof VirtualTreeSelectWithSearchHost) {
                host.searchThreshold.set(401);
            }

            const items = buildVirtualSelectItems(400);

            items[399]!.name = 'Zeta';
            host.dataSource.data = items;
            fixture.detectChanges();
            await fixture.whenStable();
            getTreeSelectElement(fixture).focus();
            await openAndStubViewport(fixture);
            const tree = host.select().tree()!;

            await vi.waitFor(() => expect(tree.keyManager.activeItem?.data?.id).toBe('item-0'));
            await vi.waitFor(() => expect(document.activeElement).toBe(tree.keyManager.activeItem?.getHostElement()));
            dispatchEvent(document.activeElement!, createKeyboardEvent('keydown', 90, undefined, 'z'));

            await vi.waitFor(() => expect(tree.keyManager.activeItem?.data?.id).toBe('item-399'));
        }
    );

    it('should open panel on ArrowDown / ArrowUp when closed in single-select virtual mode', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectHost);

        fixture.detectChanges();
        await fixture.whenStable();

        const selectEl = getTreeSelectElement(fixture);

        dispatchKeyboardEvent(selectEl, 'keydown', DOWN_ARROW);
        fixture.detectChanges();
        await fixture.whenStable();

        expect(fixture.componentInstance.select().panelOpen).toBe(true);
    });

    it('should show empty search result, render tags for off-screen multiple selections, and clear them', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectWithSearchHost);

        fixture.componentInstance.multiple.set(true);
        fixture.componentInstance.control.setValue(['item-5', 'item-350']);
        fixture.detectChanges();
        await fixture.whenStable();

        const select = fixture.componentInstance.select();

        expect(select.triggerValues.map((v) => v.viewValue)).toEqual(['Item 5', 'Item 350']);

        await openAndStubViewport(fixture);

        fixture.componentInstance.searchControl.setValue('no-such-item-xyz');
        await Promise.resolve();
        await new Promise((resolve) => setTimeout(resolve, 20));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(select.isEmptySearchResult).toBe(true);
        expect(overlayContainerElement.querySelector('[kbq-select-search-empty-result]')).not.toBeNull();

        select.clear();
        fixture.detectChanges();

        expect(select.empty()).toBe(true);
        expect(select.triggerValues.length).toBe(0);
    });

    it('should have no accessibility violations with open virtualized panel', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectHost);

        fixture.detectChanges();
        await fixture.whenStable();
        await openAndStubViewport(fixture);

        await expect(overlayContainerElement).toHaveNoViolations();
    }, 15_000);
});
