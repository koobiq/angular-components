import { ScrollingModule } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqHighlightModule } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { FlatTreeControl, KbqTreeFlatDataSource, KbqTreeFlattener, KbqTreeModule } from '@koobiq/components/tree';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

interface TreeNode {
    id: string;
    name: string;
    children?: TreeNode[];
}

interface FlatNode {
    id: string;
    name: string;
    level: number;
    expandable: boolean;
}

const buildTreeData = (): TreeNode[] =>
    Array.from({ length: 100 }, (_, groupIndex) => ({
        id: `group-${groupIndex}`,
        name: `Group ${groupIndex + 1}`,
        children: Array.from({ length: 10 }, (_, subIndex) => ({
            id: `group-${groupIndex}-sub-${subIndex}`,
            name: `Category ${groupIndex + 1}.${subIndex + 1}`,
            children: Array.from({ length: 9 }, (_, leafIndex) => ({
                id: `group-${groupIndex}-sub-${subIndex}-item-${leafIndex}`,
                name: `Item ${groupIndex + 1}.${subIndex + 1}.${leafIndex + 1}`
            }))
        }))
    }));

/**
 * @title Tree virtual scroll
 */
@Component({
    selector: 'tree-virtual-scroll-example',
    imports: [
        FormsModule,
        ScrollingModule,
        KbqFormFieldModule,
        KbqInputModule,
        KbqIconModule,
        KbqScrollbarViewport,
        KbqTreeModule,
        KbqHighlightModule
    ],
    template: `
        <kbq-form-field class="example-tree-virtual-scroll__search">
            <i kbqPrefix kbq-icon="kbq-magnifying-glass_16"></i>
            <input
                kbqInput
                type="text"
                [placeholder]="t().searchPlaceholder"
                [ngModel]="filterValue"
                (ngModelChange)="onFilterChange($event)"
            />
            <kbq-cleaner />
        </kbq-form-field>

        <cdk-virtual-scroll-viewport kbqScrollbarViewport itemSize="32" class="example-tree-virtual-scroll__viewport">
            <kbq-tree-selection
                multiple="checkbox"
                [selectAll]="true"
                [dataSource]="dataSource"
                [treeControl]="treeControl"
                [attr.aria-label]="t().treeAriaLabel"
                [(ngModel)]="selected"
            >
                <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                    <span
                        [innerHTML]="treeControl.getViewValue(node) | kbqHighlightBackground: treeControl.filterQuery"
                    ></span>
                </kbq-tree-option>

                <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                    <kbq-tree-node-toggle [node]="node" />
                    <span
                        [innerHTML]="treeControl.getViewValue(node) | kbqHighlightBackground: treeControl.filterQuery"
                    ></span>
                </kbq-tree-option>
            </kbq-tree-selection>
        </cdk-virtual-scroll-viewport>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: column;
            gap: var(--kbq-size-s);
        }

        .example-tree-virtual-scroll__search {
            max-width: 320px;
        }

        .example-tree-virtual-scroll__viewport {
            height: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TreeVirtualScrollExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly treeControl = new FlatTreeControl<FlatNode, string>(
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
        new KbqTreeFlattener<TreeNode, FlatNode>(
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
        buildTreeData()
    );
    filterValue = '';
    selected: string[] = ['group-0'];

    constructor() {
        this.treeControl.expandAll();
    }

    hasChild = (_: number, node: FlatNode): boolean => node.expandable;

    onFilterChange(value: string | null): void {
        this.filterValue = value ?? '';
        this.treeControl.applyFilter(this.filterValue);
    }
}
