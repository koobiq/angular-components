import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core';
import { ReactiveFormsModule, UntypedFormControl } from '@angular/forms';
import { ErrorStateMatcher } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqTagsModule } from '@koobiq/components/tags';
import {
    defaultCompareValues,
    defaultCompareViewValues,
    FlatTreeControl,
    KbqTreeFlatDataSource,
    KbqTreeFlattener,
    KbqTreeModule
} from '@koobiq/components/tree';
import { KbqTreeSelectModule } from '@koobiq/components/tree-select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

export class FileNode {
    id = '';
    children?: FileNode[];
    name = '';
    type: any;
}

/** Flat node with expandable and level information. */
export class FileFlatNode {
    id = '';
    name = '';
    type: any;
    level = 0;
    expandable = false;
    parent: FileFlatNode | null = null;
}

/**
 * Builds the file structure tree. Each node gets a stable, unique `id` (its path) that is used as
 * the node value/identity — unlike the display name, which may be duplicated across branches.
 */
export function buildFileTree(value: any, level: number, parentId: string = ''): FileNode[] {
    return Object.keys(value).map((key) => {
        const node = new FileNode();

        node.id = parentId ? `${parentId}/${key}` : key;
        node.name = key;

        const childValue = value[key];

        if (childValue !== null && typeof childValue === 'object') {
            node.children = buildFileTree(childValue, level + 1, node.id);
        } else {
            node.type = childValue;
        }

        return node;
    });
}

export const DATA_OBJECT = {
    Documents: {
        report: 'pdf',
        budget: 'xlsx'
    },
    Downloads: {
        Tutorial: 'html',
        November: 'pdf',
        October: 'pdf'
    },
    Applications: {
        Chrome: 'app',
        Calendar: 'app'
    }
};

/**
 * @title tree-select-deleted-nodes
 */
@Component({
    selector: 'tree-select-deleted-nodes-example',
    imports: [
        ReactiveFormsModule,
        KbqFormFieldModule,
        KbqTreeModule,
        KbqTreeSelectModule,
        KbqTagsModule,
        KbqIconModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tree-select
                multiple="true"
                multiline="true"
                [formControl]="control"
                [errorStateMatcher]="deletedNodesErrorStateMatcher"
            >
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag
                        [selectable]="false"
                        [disabled]="option.disabled || select.disabled()"
                        [color]="deletedIds.has(option.value) ? 'error' : ''"
                    >
                        {{ option.viewValue }}
                        <!-- remove control; hidden when the tag or the whole select is disabled -->
                        @if (!select.disabled() && !option.disabled) {
                            <button
                                type="button"
                                kbqTagRemove
                                [tabIndex]="0"
                                (click)="select.onRemoveSelectedOption(option, $event)"
                            >
                                <i kbq-icon="kbq-xmark-s_16" [color]="deletedIds.has(option.value) ? 'error' : ''"></i>
                            </button>
                        }
                    </kbq-tag>
                </ng-template>

                <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                    <!--
                        Deleted nodes (and the whole subtree of a deleted parent): an empty template, so they
                        don't render in the panel and never enter renderedOptions, yet stay in the data and
                        therefore still produce a tag in the matcher.
                    -->
                    <ng-container *kbqTreeNodeDef="let node; when: isDeleted" />

                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>

                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                        <i
                            kbq-icon="kbq-chevron-down-s_16"
                            kbqTreeNodeToggle
                            [style.transform]="treeControl.isExpanded(node) ? '' : 'rotate(-90deg)'"
                        ></i>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-option>
                </kbq-tree-selection>
            </kbq-tree-select>

            <!-- Visible textual reason for the error state: shown even if a red tag was collapsed into the overflow counter -->
            @if (deletedCount > 0) {
                <kbq-hint>{{ t().deletedItems(deletedCount) }}</kbq-hint>
            }
        </kbq-form-field>
    `,
    styles: `
        .kbq-form-field {
            width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-column kbq-layout-align-center-center'
    }
})
export class TreeSelectDeletedNodesExample {
    private readonly changeDetectorRef = inject(ChangeDetectorRef);
    private readonly defaultErrorStateMatcher = inject(ErrorStateMatcher);

    protected readonly t = injectTranslation(TRANSLATIONS);
    treeControl: FlatTreeControl<FileFlatNode>;
    treeFlattener: KbqTreeFlattener<FileNode, FileFlatNode>;
    dataSource: KbqTreeFlatDataSource<FileNode, FileFlatNode>;

    // Selected values, by id. Two of them reference nodes that the backend reports as deleted.
    control = new UntypedFormControl([
        'Applications/Calendar',
        'Downloads/November',
        'Downloads/October'
    ]);

    // Single source of truth for "deleted", rebuilt from the backend list on every (re)load.
    deletedIds = new Set<string>();

    // Forces the field into an error (visual) state while any deleted node is selected — this only
    // drives the displayed error, it does not change FormControl validity (no validator is added).
    // It ORs the default matcher so real Validators (required/pattern/server) are not masked; it is
    // keyed by id and clears reactively.
    deletedNodesErrorStateMatcher: ErrorStateMatcher = {
        isErrorState: (control, form): boolean =>
            this.defaultErrorStateMatcher.isErrorState(control as any, form) ||
            (Array.isArray(control?.value) && control!.value.some((id: string) => this.deletedIds.has(id)))
    };

    // The explicit list of deleted ids as it would arrive from the backend.
    private readonly backendDeletedIds = ['Downloads/November', 'Downloads/October'];

    /** Count of currently-selected values that are deleted — drives the explanatory hint. */
    get deletedCount(): number {
        return ((this.control.value as string[]) || []).filter((id) => this.deletedIds.has(id)).length;
    }

    constructor() {
        this.treeFlattener = new KbqTreeFlattener(this.transformer, this.getLevel, this.isExpandable, this.getChildren);

        // The tree resolves nodes by their stable id (not the display name).
        this.treeControl = new FlatTreeControl<FileFlatNode>(
            this.getLevel,
            this.isExpandable,
            this.getValue,
            this.getViewValue,
            defaultCompareValues,
            defaultCompareViewValues
        );
        this.dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

        this.setTreeData(buildFileTree(DATA_OBJECT, 0));
    }

    /**
     * (Re)loads the tree. Safe to call on every backend refresh: it rebuilds `deletedIds` from the
     * backend list BEFORE assigning the data (so the node-defs read the fresh set on re-render),
     * which is why a runtime reload never "loses" the deleted state the way a per-node flag would.
     */
    setTreeData(raw: FileNode[]): void {
        this.deletedIds = new Set(this.backendDeletedIds);
        this.dataSource.data = raw;
        this.changeDetectorRef.markForCheck();
    }

    // Hide a deleted node (and the whole subtree of a deleted parent) from the dropdown.
    isDeleted = (_: number, node: FileFlatNode): boolean => this.isDeletedNode(node);

    // Expandable-but-not-deleted. Making these mutually exclusive means a deleted expandable node
    // always falls into the empty `isDeleted` def regardless of node-def declaration order.
    hasChild = (_: number, node: FileFlatNode): boolean => node.expandable && !this.isDeletedNode(node);

    private isDeletedNode(node: FileFlatNode | null): boolean {
        for (let current = node; current; current = current.parent) {
            if (this.deletedIds.has(current.id)) {
                return true;
            }
        }

        return false;
    }

    private transformer = (node: FileNode, level: number, parent: FileFlatNode | null): FileFlatNode => {
        return {
            id: node.id,
            name: node.name,
            parent,
            type: node.type,
            level,
            expandable: !!node.children
        };
    };

    private getLevel = (node: FileFlatNode) => node.level;

    private isExpandable = (node: FileFlatNode) => node.expandable;

    private getChildren = (node: FileNode): FileNode[] | undefined => node.children;

    // Identity is the stable id, not the display name.
    private getValue = (node: FileFlatNode): string => node.id;

    private getViewValue = (node: FileFlatNode): string => node.name;
}
