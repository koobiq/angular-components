import { ScrollingModule } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { KbqHighlightModule } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { FlatTreeControl, KbqTreeFlatDataSource, KbqTreeFlattener, KbqTreeModule } from '@koobiq/components/tree';
import { KbqTreeSelectModule } from '@koobiq/components/tree-select';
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
            id: `group-${groupIndex}-item-${subIndex}`,
            name: `Item ${groupIndex + 1}.${subIndex + 1}`
        }))
    }));

/**
 * @title Tree select virtual scroll
 */
@Component({
    selector: 'tree-select-virtual-scroll-example',
    imports: [
        FormsModule,
        ReactiveFormsModule,
        ScrollingModule,
        KbqFormFieldModule,
        KbqInputModule,
        KbqIconModule,
        KbqScrollbarViewport,
        KbqTreeModule,
        KbqTreeSelectModule,
        KbqHighlightModule
    ],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().label }}</kbq-label>
            <kbq-tree-select [multiple]="true" [placeholder]="t().placeholder" [(ngModel)]="selected">
                <kbq-form-field kbqFormFieldWithoutBorders kbqSelectSearch>
                    <i kbqPrefix kbq-icon="kbq-magnifying-glass_16"></i>
                    <input
                        kbqInput
                        type="text"
                        autocomplete="off"
                        [placeholder]="t().searchPlaceholder"
                        [formControl]="searchControl"
                    />
                    <kbq-cleaner />
                </kbq-form-field>

                <div kbq-select-search-empty-result>{{ t().nothingFound }}</div>

                <cdk-virtual-scroll-viewport kbqScrollbarViewport itemSize="32">
                    <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                        <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                            <span
                                [innerHTML]="
                                    treeControl.getViewValue(node) | kbqHighlightBackground: treeControl.filterQuery
                                "
                            ></span>
                        </kbq-tree-option>

                        <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                            <kbq-tree-node-toggle [node]="node" />
                            <span
                                [innerHTML]="
                                    treeControl.getViewValue(node) | kbqHighlightBackground: treeControl.filterQuery
                                "
                            ></span>
                        </kbq-tree-option>
                    </kbq-tree-selection>
                </cdk-virtual-scroll-viewport>

                <kbq-cleaner #kbqSelectCleaner />
            </kbq-tree-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            justify-content: center;
            padding: var(--kbq-size-l);
        }

        .kbq-form-field {
            width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TreeSelectVirtualScrollExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly searchControl = new FormControl('');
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
    selected: string[] = ['group-0-item-0'];

    constructor() {
        this.treeControl.expandAll();
        this.searchControl.valueChanges.subscribe((value) => {
            this.treeControl.applyFilter(value ?? '');
        });
    }

    hasChild = (_: number, node: FlatNode): boolean => node.expandable;
}
