import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { type Observable, of } from 'rxjs';
import { KBQ_LOCALE_ID, kbqLocaleServiceProvider } from '@koobiq/components/core';
import { KbqFormField } from '@koobiq/components/form-field';
import { FlatTreeControl, KbqTreeFlatDataSource, KbqTreeFlattener, KbqTreeModule } from '@koobiq/components/tree';
import { KbqTreeSelect } from '@koobiq/components/tree-select';
import { KbqInlineEdit } from '../inline-edit';
import { KbqInlineEditTreeSelect } from './inline-edit-tree-select';

const setup = <T>(component: Type<T>, localeId = 'ru-RU'): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component],
        providers: [kbqLocaleServiceProvider(), { provide: KBQ_LOCALE_ID, useValue: localeId }]
    });

    const fixture = TestBed.createComponent(component);

    fixture.autoDetectChanges();

    return fixture;
};

const viewText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('.kbq-inline-edit-tree-select__text')?.textContent?.trim() ?? '';

const placeholderText = (fixture: ComponentFixture<unknown>): string =>
    fixture.nativeElement.querySelector('[kbqInlineEditPlaceholder]')?.textContent?.trim() ?? '';

class FileNode {
    children?: FileNode[];
    name = '';
    type: unknown;
}

class FileFlatNode {
    name = '';
    type: unknown;
    level = 0;
    expandable = false;
    parent: FileFlatNode | null = null;
}

function buildFileTree(value: Record<string, unknown>, level: number): FileNode[] {
    const data: FileNode[] = [];

    for (const key of Object.keys(value)) {
        const node = new FileNode();

        node.name = key;

        const child = value[key];

        if (child !== null && typeof child === 'object') {
            node.children = buildFileTree(child as Record<string, unknown>, level + 1);
        } else {
            node.type = child;
        }

        data.push(node);
    }

    return data;
}

const transformer = (node: FileNode, level: number, parent: FileFlatNode | null): FileFlatNode => {
    const flatNode = new FileFlatNode();

    flatNode.name = node.name;
    flatNode.parent = parent;
    flatNode.type = node.type;
    flatNode.level = level;
    flatNode.expandable = !!node.children?.length;

    return flatNode;
};

const getLevel = (node: FileFlatNode) => node.level;

const getValue = (node: FileFlatNode) => node.name;

const isExpandable = (node: FileFlatNode) => node.expandable;

const getChildren = (node: FileNode): Observable<FileNode[]> => of(node.children ?? []);

const treeImports = [
    ReactiveFormsModule,
    KbqFormField,
    KbqTreeModule,
    KbqTreeSelect,
    KbqInlineEdit,
    KbqInlineEditTreeSelect
];

const SINGLE_TREE = { Alpha: 'file', Beta: 'file' };

abstract class TreeHostBase {
    readonly treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    readonly treeFlattener = new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren);
    readonly dataSource = new KbqTreeFlatDataSource(this.treeControl, this.treeFlattener);

    constructor() {
        this.dataSource.data = buildFileTree(SINGLE_TREE, 0);
    }
}

@Component({
    imports: treeImports,
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-tree-select kbqInlineEditTreeSelect [formControl]="control">
                    <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                        <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                            {{ treeControl.getViewValue(node) }}
                        </kbq-tree-option>
                    </kbq-tree-selection>
                </kbq-tree-select>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class SingleHost extends TreeHostBase {
    readonly control = new FormControl<string | null>('Alpha');
}

@Component({
    imports: treeImports,
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-tree-select kbqInlineEditTreeSelect [formControl]="control">
                    <kbq-tree-selection [dataSource]="dataSource" [treeControl]="treeControl">
                        <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                            {{ treeControl.getViewValue(node) }}
                        </kbq-tree-option>
                    </kbq-tree-selection>
                </kbq-tree-select>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class EmptyHost extends TreeHostBase {
    readonly control = new FormControl<string | null>(null);
}

describe('KbqInlineEditTreeSelect', () => {
    it('should show the localized empty label for an empty control', () => {
        const fixture = setup(EmptyHost);

        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should show the tree node view text for the selected value', () => {
        const fixture = setup(SingleHost);

        expect(viewText(fixture)).toBe('Alpha');
        expect(viewText(fixture)).not.toBe('file');
    });
});
