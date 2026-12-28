import { ScrollingModule } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { KBQ_LOCALE_SERVICE, KbqHighlightModule, KbqLocaleService } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { FlatTreeControl, KbqTreeFlatDataSource, KbqTreeFlattener, KbqTreeModule } from '@koobiq/components/tree';
import { KbqTreeSelectModule } from '@koobiq/components/tree-select';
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
        KbqTreeModule,
        KbqTreeSelectModule,
        KbqHighlightModule
    ],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().label }}</kbq-label>
            <kbq-tree-select [multiple]="true" [placeholder]="t().placeholder" [(ngModel)]="selected">
                <kbq-form-field noBorders kbqSelectSearch>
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

                <cdk-virtual-scroll-viewport itemSize="32">
                    <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                        <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                            <span
                                [innerHTML]="
                                    treeControl.getViewValue(node)
                                        | kbqHighlightBackground: treeControl.filterValue.value
                                "
                            ></span>
                        </kbq-tree-option>

                        <kbq-tree-option *kbqTreeNodeDef="let node; when: hasChild" kbqTreeNodePadding>
                            <kbq-tree-node-toggle [node]="node" />
                            <span
                                [innerHTML]="
                                    treeControl.getViewValue(node)
                                        | kbqHighlightBackground: treeControl.filterValue.value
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
    protected readonly t = signal<ExampleTranslation>(TRANSLATIONS.default);
    readonly searchControl = new FormControl('');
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
    selected: string[] = ['group-0-item-0'];

    constructor(
        private changeDetectorRef: ChangeDetectorRef,
        @Inject(KBQ_LOCALE_SERVICE) private localeService: KbqLocaleService
    ) {
        this.treeControl.expandAll();

        this.searchControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
            this.treeControl.filterNodes(value ?? '');
        });

        this.localeService.changes
            .pipe(distinctUntilChanged(), delay(0), takeUntilDestroyed())
            .subscribe(this.onLocaleChange);
    }

    hasChild = (_: number, node: FlatNode): boolean => node.expandable;

    private onLocaleChange = (locale: string) => {
        this.t.set(TRANSLATIONS[locale] ?? TRANSLATIONS.default);

        this.changeDetectorRef.markForCheck();
    };
}
