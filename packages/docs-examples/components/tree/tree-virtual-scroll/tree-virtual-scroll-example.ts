import { ScrollingModule } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { KBQ_LOCALE_SERVICE, KbqHighlightModule, KbqLocaleService } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { FlatTreeControl, KbqTreeFlatDataSource, KbqTreeFlattener, KbqTreeModule } from '@koobiq/components/tree';
import { delay, distinctUntilChanged } from 'rxjs';
import { ExampleTranslation, TRANSLATIONS } from './l10n';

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

        <cdk-virtual-scroll-viewport itemSize="32" class="example-tree-virtual-scroll__viewport">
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
                        [innerHTML]="
                            treeControl.getViewValue(node) | kbqHighlightBackground: treeControl.filterValue.value
                        "
                    ></span>
                </kbq-tree-option>

                <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                    <kbq-tree-node-toggle [node]="node" />
                    <span
                        [innerHTML]="
                            treeControl.getViewValue(node) | kbqHighlightBackground: treeControl.filterValue.value
                        "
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
    protected readonly t = signal<ExampleTranslation>(TRANSLATIONS.default);
    readonly treeControl = new FlatTreeControl<FlatNode>(
        (node) => node.level,
        (node) => node.expandable,
        (node) => node.id,
        (node) => node.name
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

    constructor(
        private changeDetectorRef: ChangeDetectorRef,
        @Inject(KBQ_LOCALE_SERVICE) private localeService: KbqLocaleService
    ) {
        this.treeControl.expandAll();

        this.localeService.changes
            .pipe(distinctUntilChanged(), delay(0), takeUntilDestroyed())
            .subscribe(this.onLocaleChange);
    }

    hasChild = (_: number, node: FlatNode): boolean => node.expandable;

    onFilterChange(value: string | null): void {
        this.filterValue = value ?? '';
        this.treeControl.filterNodes(this.filterValue);
    }

    private onLocaleChange = (locale: string) => {
        this.t.set(TRANSLATIONS[locale] ?? TRANSLATIONS.default);

        this.changeDetectorRef.markForCheck();
    };
}
