import { Directionality } from '@angular/cdk/bidi';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, UntypedFormControl } from '@angular/forms';
import { EMPTY } from 'rxjs';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import {
    defaultCompareValues,
    defaultCompareViewValues,
    FlatTreeControl,
    KbqTreeFlatDataSource,
    KbqTreeFlattener,
    KbqTreeModule
} from '@koobiq/components/tree';
import { KbqTreeSelectModule } from './tree-select.module';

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
    rootNode_1_long_text_long_text: 'app',
    Pictures: {
        Sun: 'png',
        Woods: 'jpg',
        PhotoBoothLibrary: {
            Contents: 'dir',
            Pictures_2: 'dir'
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
        },
        Pictures_3: 'Pictures'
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

class BaseTreeSelectStates {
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
            defaultCompareViewValues,
            this.isDisabled
        );
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        this.dataSource.data = buildFileTree(DATA_OBJECT, 0);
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
        return `${node.name} view`;
    };

    protected isDisabled = (node: FileFlatNode): boolean => {
        return node.name === 'November';
    };
}

@Component({
    selector: 'e2e-tree-select-states',
    imports: [
        FormsModule,
        KbqIconModule,
        KbqInputModule,
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field style="width: 250px;">
            <kbq-tree-select
                data-testid="e2eTreeSelect"
                placeholder="this is placeholder"
                ngModel="rootNode_1_long_text_long_text"
            >
                <kbq-form-field noBorders kbqSelectSearch>
                    <i kbq-icon="kbq-magnifying-glass_16" kbqPrefix></i>
                    <input kbqInput type="text" ngModel="" />
                    <kbq-cleaner />
                </kbq-form-field>

                <div kbq-select-search-empty-result>Nothing found</div>

                <kbq-cleaner />

                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option
                        *kbqTreeNodeDef="let node; when: hasChild"
                        kbqTreeNodePadding
                        [checkboxThirdState]="true"
                    >
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>

                <kbq-select-footer>Caption ⌥+⌘+F</kbq-select-footer>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: row;

            width: 320px;
            height: 300px;
            gap: 16px;
            padding: 8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectStates'
    }
})
export class E2eTreeSelectStates extends BaseTreeSelectStates {}

@Component({
    selector: 'e2e-multi-tree-select-states',
    imports: [
        FormsModule,
        KbqIconModule,
        KbqInputModule,
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field style="width: 250px;">
            <kbq-tree-select
                data-testid="e2eMultiTreeSelect"
                placeholder="this is placeholder"
                [multiple]="true"
                [ngModel]="['rootNode_1_long_text_long_text', 'material2', 'PhotoBoothLibrary']"
            >
                <kbq-form-field noBorders kbqSelectSearch>
                    <i kbq-icon="kbq-magnifying-glass_16" kbqPrefix></i>
                    <input kbqInput type="text" ngModel="" />
                    <kbq-cleaner />
                </kbq-form-field>

                <div kbq-select-search-empty-result>Nothing found</div>

                <kbq-cleaner />

                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>

                <kbq-select-footer>Caption ⌥+⌘+F</kbq-select-footer>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: row;

            width: 320px;
            height: 300px;
            gap: 16px;
            padding: 8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eMultiTreeSelectStates'
    }
})
export class E2eMultiTreeSelectStates extends BaseTreeSelectStates {}

@Component({
    selector: 'e2e-multiline-tree-select-states',
    imports: [
        FormsModule,
        KbqIconModule,
        KbqInputModule,
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field style="width: 250px;">
            <kbq-tree-select
                data-testid="e2eMultilineTreeSelect"
                placeholder="this is placeholder"
                [multiple]="true"
                [multiline]="true"
                [ngModel]="['rootNode_1_long_text_long_text', 'material2', 'PhotoBoothLibrary']"
            >
                <kbq-form-field noBorders kbqSelectSearch>
                    <i kbq-icon="kbq-magnifying-glass_16" kbqPrefix></i>
                    <input kbqInput type="text" ngModel="" />
                    <kbq-cleaner />
                </kbq-form-field>

                <div kbq-select-search-empty-result>Nothing found</div>

                <kbq-cleaner />

                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>

                <kbq-select-footer>Caption ⌥+⌘+F</kbq-select-footer>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: row;

            width: 320px;
            height: 350px;
            gap: 16px;
            padding: 8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eMultilineTreeSelectStates'
    }
})
export class E2eMultilineTreeSelectStates extends BaseTreeSelectStates {}

/* -------------------------------------------------------------------------- */
/*  E2E fixtures for layout-dependent tree-select tests migrated from         */
/*  tree-select.component.karma-spec.ts and from xit blocks in                */
/*  tree-select.component.spec.ts. They rely on real layout (bounding boxes,  */
/*  cursor styles from .scss, CDK overlay flexible-position math) and so     */
/*  cannot run under jsdom.                                                   */
/* -------------------------------------------------------------------------- */

@Component({
    selector: 'e2e-tree-select-positioning',
    imports: [KbqTreeModule, KbqTreeSelectModule, ReactiveFormsModule],
    template: `
        <button data-testid="preselectRoot" type="button" (click)="control.setValue('rootNode_1_long_text_long_text')">
            Preselect root
        </button>
        <button data-testid="preselectPictures" type="button" (click)="control.setValue('Pictures')">
            Preselect Pictures
        </button>
        <button data-testid="preselectApplications" type="button" (click)="control.setValue('Applications')">
            Preselect Applications
        </button>
        <button data-testid="clearSelection" type="button" (click)="control.setValue(null)">Clear</button>
        <kbq-form-field [attr.data-testid]="'e2eFormField'">
            <kbq-tree-select
                data-testid="e2eTreeSelect"
                placeholder="Food"
                [formControl]="control"
                [panelClass]="panelClass"
            >
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            padding: 16px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectPositioning'
    }
})
export class E2eTreeSelectPositioning extends BaseTreeSelectStates {
    readonly control = new UntypedFormControl();
    readonly panelClass = ['custom-one', 'custom-two'];
}

@Component({
    selector: 'e2e-tree-select-multi-behavior',
    imports: [KbqTreeModule, KbqTreeSelectModule, ReactiveFormsModule],
    template: `
        <button
            data-testid="setOrderedValue"
            type="button"
            (click)="control.setValue(['Pictures', 'rootNode_1_long_text_long_text', 'Documents'])"
        >
            Set ordered value
        </button>
        <button data-testid="clearValue" type="button" (click)="control.setValue([])">Clear</button>
        <kbq-form-field [attr.data-testid]="'e2eFormField'">
            <kbq-tree-select data-testid="e2eTreeSelect" placeholder="Food" [multiple]="true" [formControl]="control">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            padding: 16px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectMultiBehavior'
    }
})
export class E2eTreeSelectMultiBehavior extends BaseTreeSelectStates {
    readonly control = new UntypedFormControl([]);
}

@Component({
    selector: 'e2e-tree-select-data-mutation',
    imports: [KbqTreeModule, KbqTreeSelectModule, ReactiveFormsModule],
    template: `
        <button data-testid="clearData" type="button" (click)="clearData()">Clear data</button>
        <button data-testid="restoreData" type="button" (click)="restoreData()">Restore data</button>
        <kbq-form-field [attr.data-testid]="'e2eFormField'">
            <kbq-tree-select data-testid="e2eTreeSelect" placeholder="Food" [formControl]="control">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            padding: 16px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectDataMutation'
    }
})
export class E2eTreeSelectDataMutation extends BaseTreeSelectStates {
    private readonly originalData = this.dataSource.data;

    readonly control = new UntypedFormControl('rootNode_1_long_text_long_text');

    clearData(): void {
        this.dataSource.data = [];
    }

    restoreData(): void {
        this.dataSource.data = this.originalData;
    }
}

@Component({
    selector: 'e2e-tree-select-rtl-positioning',
    imports: [KbqTreeModule, KbqTreeSelectModule, ReactiveFormsModule],
    template: `
        <div dir="rtl">
            <kbq-form-field [attr.data-testid]="'e2eFormField'">
                <kbq-tree-select data-testid="e2eTreeSelect" placeholder="Food" [formControl]="control">
                    <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                        <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                            <span [innerHTML]="treeControl.getViewValue(node)"></span>
                        </kbq-tree-option>

                        <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                            <kbq-tree-node-toggle [node]="node" />
                            <span [innerHTML]="treeControl.getViewValue(node)"></span>
                        </kbq-tree-option>
                    </kbq-tree-selection>
                </kbq-tree-select>
            </kbq-form-field>
        </div>
    `,
    styles: `
        :host {
            display: block;
            padding: 16px;
        }
    `,
    providers: [{ provide: Directionality, useValue: { value: 'rtl', change: EMPTY } }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectRtlPositioning'
    }
})
export class E2eTreeSelectRtlPositioning extends BaseTreeSelectStates {
    readonly control = new UntypedFormControl();
}

@Component({
    selector: 'e2e-tree-select-form-control-disabled',
    imports: [KbqTreeModule, KbqTreeSelectModule, ReactiveFormsModule],
    template: `
        <button data-testid="toggleDisabled" type="button" (click)="toggle()">Toggle disabled</button>
        <kbq-form-field [attr.data-testid]="'e2eFormField'">
            <kbq-tree-select data-testid="e2eTreeSelect" placeholder="Food" [formControl]="control">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            padding: 16px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectFormControlDisabled'
    }
})
export class E2eTreeSelectFormControlDisabled extends BaseTreeSelectStates {
    readonly control = new UntypedFormControl({ value: null, disabled: true });

    toggle(): void {
        if (this.control.disabled) {
            this.control.enable();
        } else {
            this.control.disable();
        }
    }
}

@Component({
    selector: 'e2e-tree-select-property-disabled',
    imports: [FormsModule, KbqTreeModule, KbqTreeSelectModule],
    template: `
        <button data-testid="toggleDisabled" type="button" (click)="isDisabled.set(!isDisabled())">
            Toggle disabled
        </button>
        <kbq-form-field [attr.data-testid]="'e2eFormField'">
            <kbq-tree-select data-testid="e2eTreeSelect" placeholder="Food" ngModel [disabled]="isDisabled()">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            padding: 16px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectPropertyDisabled'
    }
})
export class E2eTreeSelectPropertyDisabled extends BaseTreeSelectStates {
    override readonly isDisabled = signal(true);
}

@Component({
    selector: 'e2e-tree-select-initially-hidden',
    imports: [KbqTreeModule, KbqTreeSelectModule],
    template: `
        <button data-testid="toggleVisibility" type="button" (click)="isVisible.set(!isVisible())">
            Toggle visibility
        </button>
        <kbq-form-field [attr.data-testid]="'e2eFormField'">
            <kbq-tree-select data-testid="e2eTreeSelect" [style.display]="isVisible() ? 'block' : 'none'">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            padding: 16px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectInitiallyHidden'
    }
})
export class E2eTreeSelectInitiallyHidden extends BaseTreeSelectStates {
    readonly isVisible = signal(false);
}

@Component({
    selector: 'e2e-tree-select-no-placeholder',
    imports: [KbqTreeModule, KbqTreeSelectModule],
    template: `
        <kbq-form-field [attr.data-testid]="'e2eFormField'">
            <kbq-tree-select data-testid="e2eTreeSelect">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            padding: 16px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectNoPlaceholder'
    }
})
export class E2eTreeSelectNoPlaceholder extends BaseTreeSelectStates {}

@Component({
    selector: 'e2e-tree-select-panel-width-auto',
    imports: [KbqTreeModule, KbqTreeSelectModule],
    template: `
        <kbq-form-field style="width: 300px;" [attr.data-testid]="'e2eFormField'">
            <kbq-tree-select data-testid="e2eTreeSelect" panelWidth="auto">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            padding: 16px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectPanelWidthAuto'
    }
})
export class E2eTreeSelectPanelWidthAuto extends BaseTreeSelectStates {}

@Component({
    selector: 'e2e-tree-select-panel-max-height',
    imports: [KbqTreeModule, KbqTreeSelectModule],
    template: `
        <kbq-form-field style="width: 300px;" [attr.data-testid]="'e2eFormField'">
            <kbq-tree-select data-testid="e2eTreeSelect" [panelMaxHeight]="300">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            padding: 16px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectPanelMaxHeight'
    }
})
export class E2eTreeSelectPanelMaxHeight extends BaseTreeSelectStates {}

@Component({
    selector: 'e2e-multi-tree-select-select-all-states',
    imports: [
        FormsModule,
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field style="width: 250px;">
            <kbq-tree-select data-testid="e2eTreeSelect" selectAll [multiple]="true">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <kbq-tree-node-toggle [node]="node" />
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            width: 320px;
            height: 320px;
            padding: 8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eMultiTreeSelectSelectAllStates'
    }
})
export class E2eMultiTreeSelectSelectAllStates extends BaseTreeSelectStates {}

const SCROLLBAR_TREE_DATA = Array.from({ length: 40 }).reduce<Record<string, string>>((acc, _, i) => {
    acc[`Item ${i}`] = 'ts';

    return acc;
}, {});

@Component({
    selector: 'e2e-tree-select-scrollbar',
    imports: [
        FormsModule,
        KbqIconModule,
        KbqInputModule,
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field style="width: 250px;">
            <kbq-tree-select data-testid="e2eTreeSelect" placeholder="Placeholder">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;

            width: 320px;
            height: 500px;
            padding: 8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectScrollbar'
    }
})
export class E2eTreeSelectScrollbar extends BaseTreeSelectStates {
    constructor() {
        super();

        this.dataSource.data = buildFileTree(SCROLLBAR_TREE_DATA, 0);
    }
}

@Component({
    selector: 'e2e-tree-select-scrollbar-no-overflow',
    imports: [KbqTreeModule, KbqTreeSelectModule],
    template: `
        <kbq-form-field style="width: 250px;">
            <kbq-tree-select data-testid="e2eTreeSelect" placeholder="Placeholder">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        <span [innerHTML]="treeControl.getViewValue(node)"></span>
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: block;
            width: 320px;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectScrollbarNoOverflow'
    }
})
export class E2eTreeSelectScrollbarNoOverflow extends BaseTreeSelectStates {
    constructor() {
        super();

        this.dataSource.data = buildFileTree({ 'Item 1': 'ts', 'Item 2': 'ts', 'Item 3': 'ts' }, 0);
    }
}

/** Built-in tag remove on a multi tree-select: keyboard removal must not open the panel. */
@Component({
    selector: 'e2e-tree-select-native-tag-remove',
    imports: [KbqTreeModule, KbqTreeSelectModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-tree-select data-testid="e2eTreeSelect" multiple [formControl]="control">
                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectNativeTagRemove'
    }
})
export class E2eTreeSelectNativeTagRemove extends BaseTreeSelectStates {
    readonly control = new UntypedFormControl(['Pictures', 'Documents']);
}

interface VirtualSelectItem {
    id: string;
    name: string;
}

interface VirtualSelectFlatItem {
    id: string;
    name: string;
    level: number;
    expandable: boolean;
}

@Component({
    selector: 'e2e-tree-select-virtual-scroll',
    imports: [
        FormsModule,
        ReactiveFormsModule,
        ScrollingModule,
        KbqInputModule,
        KbqScrollbarViewport,
        KbqTreeModule,
        KbqTreeSelectModule
    ],
    template: `
        <kbq-form-field style="width: 320px">
            <kbq-tree-select data-testid="e2eTreeSelect" [panelMaxHeight]="256" [formControl]="control">
                <kbq-form-field kbqFormFieldWithoutBorders kbqSelectSearch>
                    <input
                        kbqInput
                        data-testid="e2eSearchInput"
                        type="text"
                        autocomplete="off"
                        [formControl]="searchControl"
                    />
                </kbq-form-field>
                <div kbq-select-search-empty-result data-testid="e2eEmptyResult">Nothing found</div>
                <cdk-virtual-scroll-viewport data-testid="e2eVirtualViewport" kbqScrollbarViewport itemSize="32">
                    <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                        <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding [attr.data-testid]="node.id">
                            {{ treeControl.getViewValue(node) }}
                        </kbq-tree-option>
                    </kbq-tree-selection>
                </cdk-virtual-scroll-viewport>
            </kbq-tree-select>
        </kbq-form-field>
        <button data-testid="e2eSelect300" type="button" (click)="control.setValue('node-300')">Select 300</button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTreeSelectVirtualScroll'
    }
})
export class E2eTreeSelectVirtualScroll {
    readonly control = new FormControl<string | null>(null);
    readonly searchControl = new FormControl('');
    readonly treeControl = new FlatTreeControl<VirtualSelectFlatItem, string>(
        (node) => node.level,
        (node) => node.expandable,
        (node) => node.id,
        (node) => node.name,
        undefined,
        undefined,
        undefined,
        { trackBy: (node) => node.id }
    );
    readonly dataSource = new KbqTreeFlatDataSource(
        this.treeControl,
        new KbqTreeFlattener<VirtualSelectItem, VirtualSelectFlatItem>(
            (node, level) => ({ id: node.id, name: node.name, level, expandable: false }),
            (node) => node.level,
            (node) => node.expandable,
            () => null
        ),
        Array.from({ length: 500 }, (_, i) => ({ id: `node-${i}`, name: `Node ${i}` }))
    );

    constructor() {
        this.searchControl.valueChanges.subscribe((value) => {
            this.treeControl.filterNodes(value ?? '');
        });
    }
}
