import { type CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { type AfterViewInit, ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqOptionActionComponent, PopUpPlacements } from '@koobiq/components/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import {
    defaultCompareValues,
    defaultCompareViewValues,
    FlatTreeControl,
    KbqTreeFlatDataSource,
    KbqTreeFlattener,
    KbqTreeModule
} from '@koobiq/components/tree';

class FileNode {
    children?: FileNode[];
    name = '';
    type: any;
}

class FileFlatNode {
    name = '';
    type: any;
    level = 0;
    expandable = false;
    parent: any;
}

const DATA_OBJECT = {
    rootNode_1_long_text_long_long_long_long_long_text: 'app',
    States: {
        Normal: '',
        Hovered: '',
        Active: '',
        Selected: '',
        SelectedHovered: '',
        SelectedActive: '',
        Focused: '',
        Disabled: ''
    },
    DisabledParent: {
        child: ''
    },
    DisabledToggle: {
        child: ''
    },
    Documents: {
        angular: {
            src: {
                core: {
                    core: {
                        compiler: 'ts'
                    }
                }
            }
        }
    }
};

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

@Component({
    selector: 'e2e-tree-states',
    imports: [
        FormsModule,
        KbqIconModule,
        KbqTreeModule,
        KbqOptionActionComponent,
        KbqToolTipModule
    ],
    template: `
        <kbq-tree-selection
            style="width: 300px"
            class="cdk-keyboard-focused"
            [dataSource]="dataSource"
            [treeControl]="treeControl"
        >
            <kbq-tree-option
                *kbqTreeNodeDef="let node"
                kbqTreeNodePadding
                [class.kbq-hovered]="node.name === 'Hovered' || node.name === 'SelectedHovered'"
                [class.kbq-active]="node.name === 'Active' || node.name === 'SelectedActive'"
                [class.kbq-selected]="
                    node.name === 'Selected' || node.name === 'SelectedHovered' || node.name === 'SelectedActive'
                "
                [class.kbq-focused]="node.name === 'Focused'"
            >
                <span [innerHTML]="treeControl.getViewValue(node)"></span>
            </kbq-tree-option>

            <kbq-tree-option
                *kbqTreeNodeDef="let node; when: hasChild"
                kbqTreeNodePadding
                [checkboxThirdState]="true"
                [disabled]="node.name === 'DisabledParent'"
            >
                <i kbq-icon="kbq-circle-info_16"></i>
                <kbq-tree-node-toggle [node]="node" [disabled]="node.name === 'DisabledToggle'" />
                <span [innerHTML]="treeControl.getViewValue(node)"></span>
            </kbq-tree-option>
        </kbq-tree-selection>

        <br />

        <kbq-tree-selection
            multiple
            class="cdk-keyboard-focused"
            style="width: 300px"
            [dataSource]="dataSource"
            [treeControl]="treeControl"
        >
            <kbq-tree-option
                *kbqTreeNodeDef="let node"
                kbqTreeNodePadding
                [class.kbq-hovered]="node.name === 'Hovered' || node.name === 'SelectedHovered'"
                [class.kbq-active]="node.name === 'Active' || node.name === 'SelectedActive'"
                [class.kbq-selected]="
                    node.name === 'Selected' || node.name === 'SelectedHovered' || node.name === 'SelectedActive'
                "
                [class.kbq-focused]="node.name === 'Focused'"
            >
                <span [innerHTML]="treeControl.getViewValue(node)"></span>

                <kbq-option-action kbqTooltip="Tooltip text" />
            </kbq-tree-option>

            <kbq-tree-option
                *kbqTreeNodeDef="let node; when: hasChild"
                kbqTreeNodePadding
                [checkboxThirdState]="true"
                [disabled]="node.name === 'DisabledParent'"
            >
                <i kbq-icon="kbq-circle-info_16"></i>
                <kbq-tree-node-toggle [node]="node" [disabled]="node.name === 'DisabledToggle'" />
                <span [innerHTML]="treeControl.getViewValue(node)"></span>
            </kbq-tree-option>
        </kbq-tree-selection>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: row;

            width: 650px;
            gap: 16px;
            padding: 8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeStates'
    }
})
export class E2eTreeStates implements AfterViewInit {
    treeControl: FlatTreeControl<FileFlatNode>;
    treeFlattener: KbqTreeFlattener<FileNode, FileFlatNode>;
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    protected readonly popUpPlacements = PopUpPlacements;

    constructor() {
        this.treeFlattener = new KbqTreeFlattener(this.transformer, this.getLevel, this.isExpandable, this.getChildren);

        this.treeControl = new FlatTreeControl<FileFlatNode>(
            this.getLevel,
            this.isExpandable,
            this.getValue,
            this.getViewValue,
            defaultCompareValues,
            defaultCompareViewValues,
            this.isDisabled
        );
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        this.dataSource.data = buildFileTree(DATA_OBJECT, 0);
    }

    ngAfterViewInit(): void {
        this.treeControl.expandAll();
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }

    protected transformer = (node: FileNode, level: number, parent: any): FileFlatNode => {
        return {
            name: node.name,
            parent,
            type: node.type,
            level,
            expandable: !!node.children
        };
    };

    protected getLevel = (node: FileFlatNode) => {
        return node.level;
    };

    protected isExpandable = (node: FileFlatNode) => {
        return node.expandable;
    };

    protected getChildren = (node: FileNode): FileNode[] | undefined => {
        return node.children;
    };

    protected getValue = (node: FileFlatNode): string => {
        return node.name;
    };

    protected getViewValue = (node: FileFlatNode): string => {
        return `${node.name}`;
    };

    protected isDisabled = (node: FileFlatNode): boolean => {
        return node.name === 'Disabled';
    };
}

const DATA_OBJECT_FOR_TREE_TWO_LINE_NODE = {
    rootNode_1_long_text_long_long_long_long_long_text: 'app',
    States: {
        Normal: ''
    },
    Documents: {
        angular: {
            src: {
                core: {
                    core: {
                        compiler: 'ts'
                    }
                }
            }
        }
    }
};

const DATA_OBJECT_FOR_TREE_OPTION_ACTION_VISIBILITY = {
    'node-1': 'app',
    'node-2': 'app',
    'node-3': 'app'
};

/**
 * Unlike `E2eTreeStates`, this fixture forces no state classes at all — the option action must be
 * revealed by real hover / real keyboard focus only. See the `kbq-option-action-visibility` mixin.
 */
@Component({
    selector: 'e2e-tree-option-action-visibility',
    imports: [
        KbqTreeModule,
        KbqOptionActionComponent,
        KbqDropdownModule
    ],
    template: `
        <kbq-tree-selection
            data-testid="e2eTree"
            style="width: 300px"
            [dataSource]="dataSource"
            [treeControl]="treeControl"
        >
            <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding [attr.data-testid]="node.name">
                {{ treeControl.getViewValue(node) }}
                <kbq-option-action [kbqDropdownTriggerFor]="dropdown" />
            </kbq-tree-option>
        </kbq-tree-selection>

        <kbq-dropdown #dropdown>
            <button kbq-dropdown-item data-testid="dropdownItem">action</button>
        </kbq-dropdown>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeOptionActionVisibility'
    }
})
export class E2eTreeOptionActionVisibility {
    treeControl: FlatTreeControl<FileFlatNode>;
    treeFlattener: KbqTreeFlattener<FileNode, FileFlatNode>;
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    constructor() {
        this.treeFlattener = new KbqTreeFlattener(this.transformer, this.getLevel, this.isExpandable, this.getChildren);

        this.treeControl = new FlatTreeControl<FileFlatNode>(
            this.getLevel,
            this.isExpandable,
            this.getValue,
            this.getViewValue,
            defaultCompareValues,
            defaultCompareViewValues
        );
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        this.dataSource.data = buildFileTree(DATA_OBJECT_FOR_TREE_OPTION_ACTION_VISIBILITY, 0);
    }

    protected transformer = (node: FileNode, level: number, parent: any): FileFlatNode => {
        return {
            name: node.name,
            parent,
            type: node.type,
            level,
            expandable: !!node.children
        };
    };

    protected getLevel = (node: FileFlatNode) => node.level;

    protected isExpandable = (node: FileFlatNode) => node.expandable;

    protected getChildren = (node: FileNode): FileNode[] | undefined => node.children;

    protected getValue = (node: FileFlatNode): string => node.name;

    protected getViewValue = (node: FileFlatNode): string => node.name;
}

const CODE_COLLAPSE_DATA = {
    docs: 'app',
    src: {
        cdk: {
            a11y: 'ts',
            keycodes: 'ts'
        }
    },
    tests: 'ts'
};

@Component({
    selector: 'e2e-tree-code-collapse',
    imports: [KbqTreeModule],
    template: `
        <button data-testid="collapseCdk" type="button" (mousedown)="$event.preventDefault()" (click)="collapseCdk()">
            Collapse cdk
        </button>
        <kbq-tree-selection data-testid="e2eTreeCodeCollapseTree" [dataSource]="dataSource" [treeControl]="treeControl">
            <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding [attr.data-testid]="node.name">
                {{ node.name }}
            </kbq-tree-option>

            <kbq-tree-option
                *kbqTreeNodeDef="let node; when: hasChild"
                kbqTreeNodePadding
                [attr.data-testid]="node.name"
            >
                <kbq-tree-node-toggle />
                {{ node.name }}
            </kbq-tree-option>
        </kbq-tree-selection>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeCodeCollapse'
    }
})
export class E2eTreeCodeCollapse extends E2eTreeOptionActionVisibility {
    constructor() {
        super();

        this.dataSource.data = buildFileTree(CODE_COLLAPSE_DATA, 0);
        this.treeControl.expandAll();
    }

    protected hasChild(_: number, node: FileFlatNode): boolean {
        return node.expandable;
    }

    protected collapseCdk(): void {
        const cdk = this.treeControl.dataNodes.find((node) => node.name === 'cdk');

        if (cdk) this.treeControl.collapse(cdk);
    }
}

@Component({
    selector: 'e2e-tree-two-line-node',
    imports: [
        FormsModule,
        KbqIconModule,
        KbqTreeModule,
        KbqOptionActionComponent,
        KbqToolTipModule
    ],
    template: `
        <kbq-tree-selection
            style="width: 300px"
            class="cdk-keyboard-focused"
            [dataSource]="dataSource"
            [treeControl]="treeControl"
        >
            <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                <div>{{ treeControl.getViewValue(node) }}</div>
                <div class="kbq-option-caption">caption</div>
            </kbq-tree-option>

            <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                <kbq-tree-node-toggle [node]="node" />
                <div>{{ treeControl.getViewValue(node) }}</div>
                <div class="kbq-option-caption">caption</div>
            </kbq-tree-option>
        </kbq-tree-selection>

        <br />

        <kbq-tree-selection
            multiple
            class="cdk-keyboard-focused"
            style="width: 300px"
            [dataSource]="dataSource"
            [treeControl]="treeControl"
        >
            <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                <div>{{ treeControl.getViewValue(node) }}</div>
                <div class="kbq-option-caption">caption</div>

                <kbq-option-action kbqTooltip="Tooltip text" />
            </kbq-tree-option>

            <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                <kbq-tree-node-toggle [node]="node" />
                <div>{{ treeControl.getViewValue(node) }}</div>
                <div class="kbq-option-caption">caption</div>
            </kbq-tree-option>
        </kbq-tree-selection>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: row;

            width: 650px;
            gap: 16px;
            padding: 8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeTwoLineNode'
    }
})
export class E2eTreeTwoLineNode implements AfterViewInit {
    treeControl: FlatTreeControl<FileFlatNode>;
    treeFlattener: KbqTreeFlattener<FileNode, FileFlatNode>;
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;
    protected readonly popUpPlacements = PopUpPlacements;

    constructor() {
        this.treeFlattener = new KbqTreeFlattener(this.transformer, this.getLevel, this.isExpandable, this.getChildren);

        this.treeControl = new FlatTreeControl<FileFlatNode>(
            this.getLevel,
            this.isExpandable,
            this.getValue,
            this.getViewValue,
            defaultCompareValues,
            defaultCompareViewValues,
            this.isDisabled
        );
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        this.dataSource.data = buildFileTree(DATA_OBJECT_FOR_TREE_TWO_LINE_NODE, 0);
    }

    ngAfterViewInit(): void {
        this.treeControl.expandAll();
    }

    hasChild(_: number, nodeData: FileFlatNode) {
        return nodeData.expandable;
    }

    protected transformer = (node: FileNode, level: number, parent: any): FileFlatNode => {
        return {
            name: node.name,
            parent,
            type: node.type,
            level,
            expandable: !!node.children
        };
    };

    protected getLevel = (node: FileFlatNode) => {
        return node.level;
    };

    protected isExpandable = (node: FileFlatNode) => {
        return node.expandable;
    };

    protected getChildren = (node: FileNode): FileNode[] | undefined => {
        return node.children;
    };

    protected getValue = (node: FileFlatNode): string => {
        return node.name;
    };

    protected getViewValue = (node: FileFlatNode): string => {
        return `${node.name}`;
    };

    protected isDisabled = (node: FileFlatNode): boolean => {
        return node.name === 'Disabled';
    };
}

interface VirtualItem {
    id: string;
    name: string;
}

interface VirtualFlatItem {
    id: string;
    name: string;
    level: number;
    expandable: boolean;
}

const buildVirtualTreeItems = (count: number): VirtualItem[] =>
    Array.from({ length: count }, (_, i) => ({ id: `node-${i}`, name: `Node ${i}` }));

@Component({
    selector: 'e2e-tree-virtual-scroll',
    imports: [FormsModule, ScrollingModule, KbqScrollbarViewport, KbqTreeModule],
    template: `
        <button data-testid="e2eToggleContainer" type="button" (click)="hidden.set(!hidden())">Toggle</button>
        <div data-testid="e2eSelectedCount">{{ multiSelected().length }}</div>

        <div [style.display]="hidden() ? 'none' : 'block'">
            <cdk-virtual-scroll-viewport
                #singleViewport
                data-testid="e2eSingleViewport"
                kbqScrollbarViewport
                itemSize="32"
                style="height: 224px; width: 320px"
            >
                <kbq-tree-selection
                    data-testid="e2eSingleTree"
                    aria-label="Single virtual tree"
                    [dataSource]="singleDataSource"
                    [treeControl]="singleTreeControl"
                    [(ngModel)]="singleSelected"
                >
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding [attr.data-testid]="node.id">
                        {{ singleTreeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </cdk-virtual-scroll-viewport>
        </div>

        <cdk-virtual-scroll-viewport
            #multiViewport
            data-testid="e2eMultiViewport"
            kbqScrollbarViewport
            itemSize="32"
            style="height: 224px; width: 320px; margin-top: 16px"
        >
            <kbq-tree-selection
                data-testid="e2eMultiTree"
                aria-label="Multiple virtual tree"
                multiple="checkbox"
                [selectAll]="true"
                [dataSource]="multiDataSource"
                [treeControl]="multiTreeControl"
                [ngModel]="multiSelected()"
                (ngModelChange)="multiSelected.set($event)"
            >
                <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding [attr.data-testid]="'multi-' + node.id">
                    {{ multiTreeControl.getViewValue(node) }}
                </kbq-tree-option>
            </kbq-tree-selection>
        </cdk-virtual-scroll-viewport>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeVirtualScroll'
    }
})
export class E2eTreeVirtualScroll {
    readonly singleViewport = viewChild.required<CdkVirtualScrollViewport>('singleViewport');
    readonly multiViewport = viewChild.required<CdkVirtualScrollViewport>('multiViewport');

    readonly hidden = signal(false);
    readonly multiSelected = signal<string[]>([]);
    singleSelected = '';
    readonly singleTreeControl = new FlatTreeControl<VirtualFlatItem, string>(
        (node) => node.level,
        (node) => node.expandable,
        (node) => node.id,
        (node) => node.name,
        undefined,
        undefined,
        undefined,
        { trackBy: (node) => node.id }
    );
    readonly singleDataSource = new KbqTreeFlatDataSource(
        this.singleTreeControl,
        new KbqTreeFlattener<VirtualItem, VirtualFlatItem>(
            (node, level) => ({ id: node.id, name: node.name, level, expandable: false }),
            (node) => node.level,
            (node) => node.expandable,
            () => null
        ),
        buildVirtualTreeItems(500)
    );
    readonly multiTreeControl = new FlatTreeControl<VirtualFlatItem, string>(
        (node) => node.level,
        (node) => node.expandable,
        (node) => node.id,
        (node) => node.name,
        undefined,
        undefined,
        undefined,
        { trackBy: (node) => node.id }
    );
    readonly multiDataSource = new KbqTreeFlatDataSource(
        this.multiTreeControl,
        new KbqTreeFlattener<VirtualItem, VirtualFlatItem>(
            (node, level) => ({ id: node.id, name: node.name, level, expandable: false }),
            (node) => node.level,
            (node) => node.expandable,
            () => null
        ),
        buildVirtualTreeItems(500)
    );
}
