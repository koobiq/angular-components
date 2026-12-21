import { DOWN_ARROW, ESCAPE, TAB } from '@angular/cdk/keycodes';
import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { type Observable, of } from 'rxjs';
import { dispatchKeyboardEvent, KBQ_LOCALE_ID, kbqLocaleServiceProvider } from '@koobiq/components/core';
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

const badges = (fixture: ComponentFixture<unknown>): string[] =>
    Array.from(
        fixture.nativeElement.querySelectorAll('.kbq-inline-edit-select__badges kbq-badge'),
        (badge) => (badge as HTMLElement).textContent?.trim() ?? ''
    );

const treeSelect = (fixture: ComponentFixture<unknown>): KbqTreeSelect =>
    fixture.debugElement.query(By.directive(KbqTreeSelect)).componentInstance as KbqTreeSelect;

const openEditMode = async (fixture: ComponentFixture<unknown>): Promise<void> => {
    fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.click();
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
};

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

@Component({
    imports: treeImports,
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-tree-select kbqInlineEditTreeSelect multiple [formControl]="control">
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
class MultipleHost extends TreeHostBase {
    readonly control = new FormControl<string[]>(['Alpha']);
}

@Component({
    imports: treeImports,
    template: `
        <kbq-inline-edit>
            <kbq-form-field>
                <kbq-tree-select kbqInlineEditTreeSelect multiple [formControl]="control">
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
class MultipleEmptyHost extends TreeHostBase {
    readonly control = new FormControl<string[]>([]);
}

@Component({
    imports: treeImports,
    template: `
        <button type="button">before</button>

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

        <button type="button">middle</button>
        <button type="button">after</button>
    `
})
class SingleWithSurroundingControls extends TreeHostBase {
    readonly control = new FormControl<string | null>('Alpha');
}

describe('KbqInlineEditTreeSelect', () => {
    afterEach(() => vi.useRealTimers());

    it('should show the localized empty label for an empty control', () => {
        const fixture = setup(EmptyHost);

        expect(placeholderText(fixture)).toBe('Не заполнено');
    });

    it('should show the tree node view text for the selected value', () => {
        const fixture = setup(SingleHost);

        expect(viewText(fixture)).toBe('Alpha');
        expect(viewText(fixture)).not.toBe('file');
    });

    it('should open the tree-select panel when edit mode starts', async () => {
        vi.useFakeTimers();

        const fixture = setup(SingleHost);

        expect(treeSelect(fixture).panelOpen).toBe(false);

        await openEditMode(fixture);

        expect(treeSelect(fixture).panelOpen).toBe(true);
    });

    it('should keep edit mode when an arrow moves the active node', async () => {
        vi.useFakeTimers();

        const fixture = setup(SingleHost);
        const inlineEdit = fixture.debugElement.query(By.directive(KbqInlineEdit));

        await openEditMode(fixture);

        const panel = document.querySelector<HTMLElement>('.kbq-tree-select__panel');

        expect(panel).toBeTruthy();

        dispatchKeyboardEvent(panel!, 'keydown', DOWN_ARROW);
        fixture.detectChanges();

        expect(inlineEdit.nativeElement.classList.contains('kbq-inline-edit_edit')).toBe(true);
        expect(treeSelect(fixture).panelOpen).toBe(true);
    });

    it('should restore the opened value when Escape closes the tree panel', async () => {
        vi.useFakeTimers();

        const fixture = setup(SingleHost);

        await openEditMode(fixture);

        fixture.componentInstance.control.setValue('Beta');
        fixture.detectChanges();

        const panel = document.querySelector<HTMLElement>('.kbq-tree-select__panel');

        dispatchKeyboardEvent(panel!, 'keydown', ESCAPE, panel!, 'Escape');
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(fixture.componentInstance.control.value).toBe('Alpha');
        expect(fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.classList).not.toContain(
            'kbq-inline-edit_edit'
        );
    });

    it('should save on Cmd+Enter or Ctrl+Enter while the tree panel is open', async () => {
        vi.useFakeTimers();

        const fixture = setup(SingleHost);

        await openEditMode(fixture);

        const panel = document.querySelector<HTMLElement>('.kbq-tree-select__panel');

        panel!.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Enter', metaKey: true, bubbles: true, cancelable: true })
        );
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.classList).not.toContain(
            'kbq-inline-edit_edit'
        );
        expect(fixture.componentInstance.control.value).toBe('Alpha');

        await openEditMode(fixture);

        document
            .querySelector<HTMLElement>('.kbq-tree-select__panel')!
            .dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true })
            );
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.classList).not.toContain(
            'kbq-inline-edit_edit'
        );
    });

    it('should restore the opened value and leave edit mode on Escape in multiple selection', async () => {
        vi.useFakeTimers();

        const fixture = setup(MultipleHost);

        await openEditMode(fixture);

        const beta = Array.from(document.querySelectorAll<HTMLElement>('.kbq-tree-select__panel kbq-tree-option')).find(
            (option) => option.textContent?.trim() === 'Beta'
        )!;

        beta.click();
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(fixture.componentInstance.control.value).toEqual(['Alpha', 'Beta']);

        const panel = document.querySelector<HTMLElement>('.kbq-tree-select__panel')!;

        dispatchKeyboardEvent(panel, 'keydown', ESCAPE, panel, 'Escape');
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(fixture.componentInstance.control.value).toEqual(['Alpha']);
        expect(fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.classList).not.toContain(
            'kbq-inline-edit_edit'
        );
    });

    it('should save and move focus to the next control on Tab from the tree panel', async () => {
        vi.useFakeTimers();

        const fixture = setup(SingleWithSurroundingControls);

        await openEditMode(fixture);

        fixture.componentInstance.control.setValue('Beta');
        fixture.detectChanges();

        const panel = document.querySelector<HTMLElement>('.kbq-tree-select__panel')!;

        dispatchKeyboardEvent(panel, 'keydown', TAB, panel, 'Tab');
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(10);
        fixture.detectChanges();

        expect(fixture.componentInstance.control.value).toBe('Beta');
        expect(fixture.debugElement.query(By.directive(KbqInlineEdit)).nativeElement.classList).not.toContain(
            'kbq-inline-edit_edit'
        );
        expect(document.activeElement).toBe(
            Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find(
                (button) => button.textContent?.trim() === 'middle'
            )
        );
    });

    describe('multiple', () => {
        it('should show a badge per selected node from triggerValues', () => {
            const fixture = setup(MultipleHost);

            expect(badges(fixture)).toEqual(['Alpha']);
        });

        it('should show the placeholder for an empty array', () => {
            const fixture = setup(MultipleEmptyHost);

            expect(badges(fixture)).toEqual([]);
            expect(placeholderText(fixture)).toBe('Не заполнено');
        });

        it('should save on Cmd+Enter without treating Enter as a toggle', async () => {
            vi.useFakeTimers();

            const fixture = setup(MultipleHost);
            const inlineEdit = fixture.debugElement.query(By.directive(KbqInlineEdit));

            await openEditMode(fixture);

            const panel = document.querySelector<HTMLElement>('.kbq-tree-select__panel');

            panel!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(inlineEdit.nativeElement.classList.contains('kbq-inline-edit_edit')).toBe(true);

            panel!.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Enter', metaKey: true, bubbles: true, cancelable: true })
            );
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(inlineEdit.nativeElement.classList.contains('kbq-inline-edit_edit')).toBe(false);
            expect(fixture.componentInstance.control.value).toEqual(['Alpha']);
        });
    });
});
