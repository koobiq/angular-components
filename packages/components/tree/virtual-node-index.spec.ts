import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { FlatTreeControl } from './control/flat-tree-control';
import { KbqTreeModule } from './tree.module';

const createTreeControl = () =>
    new FlatTreeControl<string>(
        () => 0,
        () => false,
        (node) => node,
        (node) => node
    );

const readRows = (fixture: ComponentFixture<unknown>, selector: string) => {
    const host = fixture.nativeElement as HTMLElement;

    return Array.from(host.querySelectorAll<HTMLElement>(selector));
};

@Component({
    imports: [ScrollingModule, KbqTreeModule],
    template: `
        <cdk-virtual-scroll-viewport itemSize="32">
            <kbq-tree aria-label="Indexed tree" [dataSource]="data" [treeControl]="treeControl">
                <kbq-tree-node *kbqTreeNodeDef="let node; let i = index">{{ node }}:{{ i }}</kbq-tree-node>
                <kbq-tree-node *kbqTreeNodeDef="let node; let i = index; when: isSpecial">
                    {{ node }}:{{ i }}:special
                </kbq-tree-node>
            </kbq-tree>
        </cdk-virtual-scroll-viewport>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class IndexedTreeHost {
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);

    readonly treeControl = createTreeControl();
    readonly data = new BehaviorSubject(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);

    readonly isSpecial = (index: number) => index === 3;
}

@Component({
    imports: [ScrollingModule, KbqTreeModule],
    template: `
        <cdk-virtual-scroll-viewport itemSize="32">
            <kbq-tree-selection
                aria-label="Indexed options"
                multiple="checkbox"
                selectAll
                [dataSource]="data"
                [treeControl]="treeControl"
            >
                <kbq-tree-option *kbqTreeNodeDef="let node; let i = index">{{ node }}:{{ i }}</kbq-tree-option>
                <kbq-tree-option *kbqTreeNodeDef="let node; let i = index; when: isSpecial">
                    {{ node }}:{{ i }}:special
                </kbq-tree-option>
            </kbq-tree-selection>
        </cdk-virtual-scroll-viewport>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class IndexedTreeSelectionHost {
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);

    readonly treeControl = createTreeControl();
    readonly data = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

    readonly isSpecial = (index: number) => index === 3;
}

describe('virtual tree node index', () => {
    it('uses the data index for new and retained rows when the rendered range changes', async () => {
        const fixture = TestBed.createComponent(IndexedTreeHost);

        fixture.detectChanges();
        await fixture.whenStable();

        const viewport = fixture.componentInstance.viewport();

        viewport.setRenderedRange({ start: 0, end: 2 });
        viewport.setRenderedRange({ start: 2, end: 5 });
        expect(readRows(fixture, 'kbq-tree-node').map((row) => row.textContent?.trim())).toEqual([
            'c:2',
            'd:3:special',
            'e:4'
        ]);

        const [, retained] = readRows(fixture, 'kbq-tree-node');

        viewport.setRenderedRange({ start: 3, end: 6 });

        const rows = readRows(fixture, 'kbq-tree-node');

        expect(rows.map((row) => row.textContent?.trim())).toEqual(['d:3:special', 'e:4', 'f:5']);
        expect(rows[0]).toBe(retained);
    });

    it('updates both the index and the template of tracked nodes whose logical positions change', async () => {
        const fixture = TestBed.createComponent(IndexedTreeHost);

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.componentInstance.viewport().setRenderedRange({ start: 2, end: 6 });

        const [, oldSpecial, retained] = readRows(fixture, 'kbq-tree-node');
        const data = fixture.componentInstance.data;

        // The data length and rendered range stay fixed, but the nodes move to new indexes.
        data.next(['x', ...data.value.slice(0, -1)]);

        const rows = readRows(fixture, 'kbq-tree-node');

        expect(rows.map((row) => row.textContent?.trim())).toEqual(['b:2', 'c:3:special', 'd:4', 'e:5']);
        expect(rows[2]).not.toBe(oldSpecial);
        expect(rows[3]).toBe(retained);
    });

    it('excludes the select-all row from virtual node template indexes', async () => {
        const fixture = TestBed.createComponent(IndexedTreeSelectionHost);

        fixture.detectChanges();
        await fixture.whenStable();

        const viewport = fixture.componentInstance.viewport();
        const readOptions = () =>
            readRows(fixture, 'kbq-tree-option:not(.kbq-tree-option_select-all)').map((row) => row.textContent?.trim());

        viewport.setRenderedRange({ start: 0, end: 3 });
        expect(readOptions()).toEqual(['a:0', 'b:1']);

        viewport.setRenderedRange({ start: 3, end: 6 });
        expect(readOptions()).toEqual(['c:2', 'd:3:special', 'e:4']);
    });
});
