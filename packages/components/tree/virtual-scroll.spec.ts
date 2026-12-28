import { FocusMonitor } from '@angular/cdk/a11y';
import { type CollectionViewer, DataSource } from '@angular/cdk/collections';
import {
    DOWN_ARROW,
    END,
    HOME,
    LEFT_ARROW,
    PAGE_DOWN,
    PAGE_UP,
    RIGHT_ARROW,
    SPACE,
    TAB,
    UP_ARROW
} from '@angular/cdk/keycodes';
import {
    CdkVirtualScrollViewport,
    ScrollingModule,
    VIRTUAL_SCROLL_STRATEGY,
    type VirtualScrollStrategy
} from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, Directive, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import {
    createKeyboardEvent,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    MultipleMode
} from '@koobiq/components/core';
import { axe } from 'jest-axe';
import { BehaviorSubject, map, merge, type Observable, of, Subject } from 'rxjs';
import { FlatTreeControl } from './control/flat-tree-control';
import { NestedTreeControl } from './control/nested-tree-control';
import { KbqTreeFlatDataSource, KbqTreeFlattener } from './data-source/flat-data-source';
import { KbqTreeNestedDataSource } from './data-source/nested-data-source';
import { KbqTree } from './tree';
import { KbqTreeSelection } from './tree-selection.component';
import { KbqTreeModule } from './tree.module';
import {
    computeSiblingAriaMetadata,
    findAncestorIndex,
    findFirstChildIndex,
    findNextEnabledIndex,
    findNodeIndex,
    findTypeAheadIndex,
    isDirectChildOfViewport
} from './virtual-scroll';

interface TestNode {
    id: string;
    name: string;
    level: number;
    disabled?: boolean;
}

const makeNode = (id: string, name: string, level: number, disabled = false): TestNode => ({
    id,
    name,
    level,
    disabled
});

describe('tree virtual scroll helpers', () => {
    describe('computeSiblingAriaMetadata', () => {
        it('should assign 1-based posInSet and setSize for flat root siblings', () => {
            const nodes = [makeNode('1', 'a', 0), makeNode('2', 'b', 0), makeNode('3', 'c', 0)];
            const meta = computeSiblingAriaMetadata(nodes, (node) => node.level);

            expect(meta.get(nodes[0])).toEqual({ posInSet: 1, setSize: 3 });
            expect(meta.get(nodes[1])).toEqual({ posInSet: 2, setSize: 3 });
            expect(meta.get(nodes[2])).toEqual({ posInSet: 3, setSize: 3 });
        });

        it('should compute independent sibling groups for deeply nested trees', () => {
            const rootA = makeNode('rootA', 'rootA', 0);
            const child1 = makeNode('child1', 'child1', 1);
            const grand1 = makeNode('grand1', 'grand1', 2);
            const grand2 = makeNode('grand2', 'grand2', 2);
            const child2 = makeNode('child2', 'child2', 1);
            const rootB = makeNode('rootB', 'rootB', 0);
            const child3 = makeNode('child3', 'child3', 1);
            const nodes = [rootA, child1, grand1, grand2, child2, rootB, child3];

            const meta = computeSiblingAriaMetadata(nodes, (node) => node.level);

            expect(meta.get(rootA)).toEqual({ posInSet: 1, setSize: 2 });
            expect(meta.get(child1)).toEqual({ posInSet: 1, setSize: 2 });
            expect(meta.get(grand1)).toEqual({ posInSet: 1, setSize: 2 });
            expect(meta.get(grand2)).toEqual({ posInSet: 2, setSize: 2 });
            expect(meta.get(child2)).toEqual({ posInSet: 2, setSize: 2 });
            expect(meta.get(rootB)).toEqual({ posInSet: 2, setSize: 2 });
            expect(meta.get(child3)).toEqual({ posInSet: 1, setSize: 1 });
        });

        it('should handle non-contiguous level jumps without throwing', () => {
            const n0 = makeNode('0', 'n0', 0);
            const n1 = makeNode('1', 'n1', 2);
            const n2 = makeNode('2', 'n2', 2);
            const n3 = makeNode('3', 'n3', 1);
            const n4 = makeNode('4', 'n4', 0);
            const meta = computeSiblingAriaMetadata([n0, n1, n2, n3, n4], (node) => node.level);

            expect(meta.get(n0)).toEqual({ posInSet: 1, setSize: 2 });
            expect(meta.get(n1)).toEqual({ posInSet: 1, setSize: 2 });
            expect(meta.get(n2)).toEqual({ posInSet: 2, setSize: 2 });
            expect(meta.get(n3)).toEqual({ posInSet: 1, setSize: 1 });
            expect(meta.get(n4)).toEqual({ posInSet: 2, setSize: 2 });
        });

        it('should return an empty map for an empty array', () => {
            const meta = computeSiblingAriaMetadata<TestNode>([], (node) => node.level);

            expect(meta.size).toBe(0);
        });
    });

    describe('findNodeIndex', () => {
        it('should match by reference first even when two nodes share the same value', () => {
            const first = makeNode('1', 'dup', 0);
            const second = makeNode('2', 'dup', 0);

            expect(
                findNodeIndex(
                    [first, second],
                    second,
                    (node) => node.name,
                    (node) => node.id
                )
            ).toBe(1);
        });

        it('should fall back to trackBy key when node object was replaced', () => {
            const nodes = [makeNode('1', 'dup', 0), makeNode('2', 'dup', 0)];
            const staleTarget = makeNode('2', 'dup', 0);

            expect(
                findNodeIndex(
                    nodes,
                    staleTarget,
                    (node) => node.name,
                    (node) => node.id
                )
            ).toBe(1);
        });

        it('should not substitute the same value for a missing trackBy key', () => {
            const replacement = makeNode('other-key', 'Same label', 0);
            const removed = makeNode('removed-key', 'Same label', 0);

            expect(
                findNodeIndex(
                    [replacement],
                    removed,
                    (node) => node.name,
                    (node) => node.id
                )
            ).toBe(-1);
        });

        it('should fall back to getValue when no trackBy is provided', () => {
            const nodes = [makeNode('1', 'alpha', 0), makeNode('2', 'beta', 0)];
            const staleTarget = makeNode('99', 'beta', 0);

            expect(findNodeIndex(nodes, staleTarget, (node) => node.name)).toBe(1);
        });

        it('should return -1 when target is absent', () => {
            const nodes = [makeNode('1', 'alpha', 0)];

            expect(
                findNodeIndex(
                    nodes,
                    makeNode('2', 'beta', 0),
                    (node) => node.name,
                    (node) => node.id
                )
            ).toBe(-1);
        });
    });

    describe('findNextEnabledIndex', () => {
        const isDisabled = (node: TestNode) => !!node.disabled;

        it('should skip disabled nodes forward and backward', () => {
            const nodes = [
                makeNode('0', 'a', 0, true),
                makeNode('1', 'b', 0, false),
                makeNode('2', 'c', 0, true),
                makeNode('3', 'd', 0, false)
            ];

            expect(findNextEnabledIndex(nodes, 0, 1, isDisabled)).toBe(1);
            expect(findNextEnabledIndex(nodes, 2, 1, isDisabled)).toBe(3);
            expect(findNextEnabledIndex(nodes, 2, -1, isDisabled)).toBe(1);
            expect(findNextEnabledIndex(nodes, 0, -1, isDisabled)).toBe(-1);
        });

        it('should support leadingCount = 1 where index 0 is the enabled selectAll row', () => {
            const nodes = [makeNode('0', 'a', 0, true), makeNode('1', 'b', 0, false)];

            expect(findNextEnabledIndex(nodes, 0, 1, isDisabled, 1)).toBe(0);
            expect(findNextEnabledIndex(nodes, 1, 1, isDisabled, 1)).toBe(2);
            expect(findNextEnabledIndex(nodes, 1, -1, isDisabled, 1)).toBe(0);
        });

        it('should return -1 when all nodes are disabled or list is empty', () => {
            const allDisabled = [makeNode('0', 'a', 0, true), makeNode('1', 'b', 0, true)];

            expect(findNextEnabledIndex(allDisabled, 0, 1, isDisabled)).toBe(-1);
            expect(findNextEnabledIndex(allDisabled, 1, -1, isDisabled)).toBe(-1);
            expect(findNextEnabledIndex([], 0, 1, isDisabled)).toBe(-1);
        });
    });

    describe('findAncestorIndex', () => {
        const getLevel = (node: TestNode) => node.level;
        const isDisabled = (node: TestNode) => !!node.disabled;

        it('should skip a disabled parent and narrow level so preceding siblings of the parent are skipped', () => {
            const nodes = [
                makeNode('root', 'root', 0),
                makeNode('sibling', 'sibling', 1),
                makeNode('disabledParent', 'disabledParent', 1, true),
                makeNode('child', 'child', 2)
            ];

            expect(findAncestorIndex(nodes, 3, getLevel, isDisabled)).toBe(0);
        });

        it('should return -1 when active node is at root level or has no enabled ancestor', () => {
            const nodes = [makeNode('root', 'root', 0, true), makeNode('child', 'child', 1)];

            expect(findAncestorIndex(nodes, 0, getLevel, isDisabled)).toBe(-1);
            expect(findAncestorIndex(nodes, 1, getLevel, isDisabled)).toBe(-1);
        });
    });

    describe('findFirstChildIndex', () => {
        const getLevel = (node: TestNode) => node.level;
        const isDisabled = (node: TestNode) => !!node.disabled;

        it('should skip disabled children and stop as soon as level drops to or below activeLevel', () => {
            const nodes = [
                makeNode('parent', 'parent', 0),
                makeNode('disabledChild', 'disabledChild', 1, true),
                makeNode('enabledChild', 'enabledChild', 1),
                makeNode('nextRoot', 'nextRoot', 0)
            ];

            expect(findFirstChildIndex(nodes, 0, getLevel, isDisabled)).toBe(2);

            const allChildrenDisabled = [
                makeNode('parent', 'parent', 0),
                makeNode('disabledChild', 'disabledChild', 1, true),
                makeNode('nextRoot', 'nextRoot', 0)
            ];

            expect(findFirstChildIndex(allChildrenDisabled, 0, getLevel, isDisabled)).toBe(-1);
        });
    });

    describe('findTypeAheadIndex', () => {
        const getViewValue = (node: TestNode) => node.name;
        const isDisabled = (node: TestNode) => !!node.disabled;

        it('should wrap around from activeDataIndex + 1, match case-insensitively, and skip disabled nodes', () => {
            const nodes = [
                makeNode('0', 'Alpha', 0),
                makeNode('1', 'Beta', 0),
                makeNode('2', 'Alpha disabled', 0, true),
                makeNode('3', 'Zeta', 0)
            ];

            expect(findTypeAheadIndex(nodes, 1, 'alp', getViewValue, isDisabled)).toBe(0);
            expect(findTypeAheadIndex(nodes, 0, 'ZETA', getViewValue, isDisabled)).toBe(3);
            expect(findTypeAheadIndex(nodes, 0, 'missing', getViewValue, isDisabled)).toBe(-1);
            expect(findTypeAheadIndex([], 0, 'a', getViewValue, isDisabled)).toBe(-1);
        });
    });

    describe('isDirectChildOfViewport', () => {
        it('should return true only when host is a direct child of the viewport content wrapper', () => {
            const viewportEl = document.createElement('cdk-virtual-scroll-viewport');
            const wrapperEl = document.createElement('div');
            const hostEl = document.createElement('kbq-tree');

            wrapperEl.classList.add('cdk-virtual-scroll-content-wrapper');
            viewportEl.appendChild(wrapperEl);
            wrapperEl.appendChild(hostEl);

            const viewport = { elementRef: { nativeElement: viewportEl } } as CdkVirtualScrollViewport;

            expect(isDirectChildOfViewport(hostEl, viewport)).toBe(true);
        });

        it('should return false when an intermediate wrapper sits between content wrapper and host', () => {
            const viewportEl = document.createElement('cdk-virtual-scroll-viewport');
            const wrapperEl = document.createElement('div');
            const cardEl = document.createElement('div');
            const hostEl = document.createElement('kbq-tree');

            wrapperEl.classList.add('cdk-virtual-scroll-content-wrapper');
            viewportEl.appendChild(wrapperEl);
            wrapperEl.appendChild(cardEl);
            cardEl.appendChild(hostEl);

            const viewport = { elementRef: { nativeElement: viewportEl } } as CdkVirtualScrollViewport;

            expect(isDirectChildOfViewport(hostEl, viewport)).toBe(false);
        });
    });
});

interface TreeItem {
    id: string;
    name: string;
    disabled?: boolean;
    children?: TreeItem[];
}

interface FlatTreeItem {
    id: string;
    name: string;
    level: number;
    expandable: boolean;
    disabled: boolean;
}

const buildLargeFlatItems = (count: number): TreeItem[] =>
    Array.from({ length: count }, (_, index) => ({
        id: `node-${index}`,
        name: `Node ${index}`
    }));

const buildNestedItems = (): TreeItem[] => [
    {
        id: 'root-a',
        name: 'Root A',
        children: [
            {
                id: 'child-1',
                name: 'Child 1',
                children: [
                    { id: 'grand-1', name: 'Grand 1' },
                    { id: 'grand-2', name: 'Grand 2' }
                ]
            },
            { id: 'child-2', name: 'Child 2' }
        ]
    },
    {
        id: 'root-b',
        name: 'Root B',
        children: [{ id: 'child-3', name: 'Child 3' }]
    }
];

const createTreeControl = () =>
    new FlatTreeControl<FlatTreeItem>(
        (node) => node.level,
        (node) => node.expandable,
        (node) => node.id,
        (node) => node.name,
        undefined,
        undefined,
        (node) => node.disabled
    );

const createFlattener = () =>
    new KbqTreeFlattener<TreeItem, FlatTreeItem>(
        (node, level) => ({
            id: node.id,
            name: node.name,
            level,
            expandable: !!node.children?.length,
            disabled: !!node.disabled
        }),
        (node) => node.level,
        (node) => node.expandable,
        (node) => node.children
    );

const stubViewportGeometry = (viewportEl: HTMLElement, heightRef: { value: number }): void => {
    let scrollTopValue = 0;

    Object.defineProperty(viewportEl, 'clientHeight', {
        configurable: true,
        get(this: HTMLElement) {
            return this.isConnected ? heightRef.value : 0;
        }
    });
    Object.defineProperty(viewportEl, 'offsetHeight', {
        configurable: true,
        get(this: HTMLElement) {
            return this.isConnected ? heightRef.value : 0;
        }
    });
    Object.defineProperty(viewportEl, 'scrollHeight', {
        configurable: true,
        get(this: HTMLElement) {
            if (!this.isConnected) return 0;

            const spacer = this.querySelector<HTMLElement>('.cdk-virtual-scroll-spacer');
            const spacerHeight = spacer ? parseFloat(spacer.style.height) || 0 : 0;

            return Math.max(heightRef.value, spacerHeight);
        }
    });
    Object.defineProperty(viewportEl, 'scrollTop', {
        configurable: true,
        get() {
            return scrollTopValue;
        },
        set(value: number) {
            scrollTopValue = Math.max(0, value);
        }
    });
    viewportEl.scrollTo = ((options?: ScrollToOptions | number, y?: number) => {
        const previous = scrollTopValue;

        if (typeof options === 'number') {
            scrollTopValue = Math.max(0, y ?? 0);
        } else if (options && typeof options.top === 'number') {
            scrollTopValue = Math.max(0, options.top);
        }

        if (scrollTopValue !== previous) {
            viewportEl.dispatchEvent(new Event('scroll'));
        }
    }) as typeof viewportEl.scrollTo;
    viewportEl.getBoundingClientRect = () =>
        ({
            width: viewportEl.isConnected ? 320 : 0,
            height: viewportEl.isConnected ? heightRef.value : 0,
            top: 0,
            left: 0,
            right: viewportEl.isConnected ? 320 : 0,
            bottom: viewportEl.isConnected ? heightRef.value : 0,
            x: 0,
            y: 0,
            toJSON: () => ({})
        }) as DOMRect;
};

@Component({
    imports: [ScrollingModule, KbqTreeModule],
    template: `
        <cdk-virtual-scroll-viewport itemSize="32" style="height: 320px; width: 320px;">
            <kbq-tree aria-label="Virtual tree" [dataSource]="dataSource()" [treeControl]="treeControl">
                <kbq-tree-node *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                    {{ treeControl.getViewValue(node) }}
                </kbq-tree-node>
            </kbq-tree>
        </cdk-virtual-scroll-viewport>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class VirtualTreeHost {
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);
    readonly tree = viewChild.required(KbqTree);

    treeControl = createTreeControl();
    readonly dataSource = signal<KbqTreeFlatDataSource<TreeItem, FlatTreeItem> | null>(
        new KbqTreeFlatDataSource(this.treeControl, createFlattener())
    );
}

@Component({
    imports: [ScrollingModule, KbqTreeModule],
    template: `
        <cdk-virtual-scroll-viewport itemSize="32" style="height: 320px; width: 320px;">
            <div class="card">
                <kbq-tree aria-label="Nested card tree" [dataSource]="dataSource" [treeControl]="treeControl">
                    <kbq-tree-node *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                        {{ treeControl.getViewValue(node) }}
                    </kbq-tree-node>
                </kbq-tree>
            </div>
        </cdk-virtual-scroll-viewport>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class IndirectViewportTreeHost {
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);
    readonly tree = viewChild.required(KbqTree);

    treeControl = createTreeControl();
    dataSource = new KbqTreeFlatDataSource(this.treeControl, createFlattener(), buildNestedItems());
}

describe('KbqTreeBase virtual scroll', () => {
    it('should attach when direct child of viewport, render only a window, and emit real viewChange ranges', async () => {
        const fixture = TestBed.createComponent(VirtualTreeHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;
        const heightRef = { value: 320 };

        stubViewportGeometry(viewportEl, heightRef);
        fixture.componentInstance.dataSource()!.data = buildLargeFlatItems(500);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const tree = fixture.componentInstance.tree();
        const renderedNodes = fixture.nativeElement.querySelectorAll('kbq-tree-node');

        expect(tree.isVirtualScroll).toBe(true);
        expect(renderedNodes.length).toBeGreaterThan(0);
        expect(renderedNodes.length).toBeLessThan(30);
        expect(tree.viewChange.value.end).toBeLessThan(500);
    });

    it('should not attach to an unrelated ancestor cdk-virtual-scroll-viewport', async () => {
        const fixture = TestBed.createComponent(IndirectViewportTreeHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.treeControl.expandAll();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const tree = fixture.componentInstance.tree();
        const renderedNodes = fixture.nativeElement.querySelectorAll('kbq-tree-node');

        expect(tree.isVirtualScroll).toBe(false);
        expect(renderedNodes.length).toBe(7);
        expect(renderedNodes[0]!.getAttribute('aria-posinset')).toBeNull();
        expect(renderedNodes[0]!.getAttribute('aria-setsize')).toBeNull();
    });

    it('should set aria-level, aria-posinset, and aria-setsize accurately and pass axe checks', async () => {
        const fixture = TestBed.createComponent(VirtualTreeHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource()!.data = buildNestedItems();
        fixture.componentInstance.treeControl.expandAll();
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const nodes = Array.from(fixture.nativeElement.querySelectorAll('kbq-tree-node') as NodeListOf<HTMLElement>);

        expect(nodes.length).toBe(7);
        expect(
            nodes.map((el) => [
                el.getAttribute('aria-level'),
                el.getAttribute('aria-posinset'),
                el.getAttribute('aria-setsize')
            ])
        ).toEqual([
            ['1', '1', '2'],
            ['2', '1', '2'],
            ['3', '1', '2'],
            ['3', '2', '2'],
            ['2', '2', '2'],
            ['1', '2', '2'],
            ['2', '1', '1']
        ]);

        expect(await axe(fixture.nativeElement)).toHaveNoViolations();
    }, 15_000);

    it('should clamp rendered range and render remaining nodes when tree shrinks while scrolled deep', async () => {
        const fixture = TestBed.createComponent(VirtualTreeHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource()!.data = buildLargeFlatItems(500);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();

        fixture.componentInstance.viewport().scrollToIndex(400);
        dispatchFakeEvent(viewportEl, 'scroll');
        await new Promise((resolve) => requestAnimationFrame(resolve));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.componentInstance.tree().viewChange.value.start).toBeGreaterThan(300);

        fixture.componentInstance.dataSource()!.data = buildLargeFlatItems(3);
        await fixture.whenStable();
        fixture.detectChanges();

        const renderedNodes = Array.from(
            fixture.nativeElement.querySelectorAll('kbq-tree-node') as NodeListOf<HTMLElement>
        );

        expect(renderedNodes.length).toBe(3);
        expect(renderedNodes.map((el) => el.textContent?.trim())).toEqual(['Node 0', 'Node 1', 'Node 2']);
    });

    it('should recover when container transitions from 0px height to visible via ResizeObserver', async () => {
        const originalResizeObserver = globalThis.ResizeObserver;
        const resizeState: { callback: ResizeObserverCallback | null } = { callback: null };
        const disconnectSpy = jest.fn();

        globalThis.ResizeObserver = class {
            constructor(cb: ResizeObserverCallback) {
                resizeState.callback = cb;
            }

            observe(): void {}

            unobserve(): void {}

            disconnect(): void {
                disconnectSpy();
            }
        } as unknown as typeof ResizeObserver;

        try {
            const fixture = TestBed.createComponent(VirtualTreeHost);
            const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;
            const heightRef = { value: 0 };

            stubViewportGeometry(viewportEl, heightRef);
            fixture.componentInstance.dataSource()!.data = buildLargeFlatItems(100);
            fixture.detectChanges();
            fixture.componentInstance.viewport().checkViewportSize();
            await fixture.whenStable();

            const checkSizeSpy = jest.spyOn(fixture.componentInstance.viewport(), 'checkViewportSize');

            heightRef.value = 320;
            resizeState.callback?.(
                [{ target: viewportEl, contentRect: { width: 320, height: 320 } } as unknown as ResizeObserverEntry],
                {} as ResizeObserver
            );
            await fixture.whenStable();
            fixture.detectChanges();

            expect(checkSizeSpy).toHaveBeenCalled();
            expect(fixture.nativeElement.querySelectorAll('kbq-tree-node').length).toBeGreaterThan(0);

            fixture.destroy();
            expect(disconnectSpy).toHaveBeenCalled();
        } finally {
            globalThis.ResizeObserver = originalResizeObserver;
        }
    });

    it('should scrollToNode immediately and defer scrollToNode when viewport size is 0', async () => {
        const originalResizeObserver = globalThis.ResizeObserver;
        const resizeState: { callback: ResizeObserverCallback | null } = { callback: null };

        globalThis.ResizeObserver = class {
            constructor(cb: ResizeObserverCallback) {
                resizeState.callback = cb;
            }

            observe(): void {}

            unobserve(): void {}

            disconnect(): void {}
        } as unknown as typeof ResizeObserver;

        try {
            const fixture = TestBed.createComponent(VirtualTreeHost);
            const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;
            const heightRef = { value: 0 };

            stubViewportGeometry(viewportEl, heightRef);
            fixture.componentInstance.dataSource()!.data = buildLargeFlatItems(200);
            fixture.detectChanges();
            fixture.componentInstance.viewport().checkViewportSize();
            await fixture.whenStable();

            const viewport = fixture.componentInstance.viewport();
            const scrollToIndexSpy = jest.spyOn(viewport, 'scrollToIndex');
            const targetNode = fixture.componentInstance.treeControl.dataNodes[150]!;

            fixture.componentInstance.tree().scrollToNode(targetNode);
            expect(scrollToIndexSpy).not.toHaveBeenCalled();

            heightRef.value = 320;
            resizeState.callback?.(
                [{ target: viewportEl, contentRect: { width: 320, height: 320 } } as unknown as ResizeObserverEntry],
                {} as ResizeObserver
            );
            await fixture.whenStable();

            expect(scrollToIndexSpy).toHaveBeenCalledWith(150, 'auto');
        } finally {
            globalThis.ResizeObserver = originalResizeObserver;
        }
    });

    it('should clear dataStream on dataSource switch to null and detach viewport on destroy', async () => {
        const fixture = TestBed.createComponent(VirtualTreeHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource()!.data = buildLargeFlatItems(100);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();

        expect(fixture.componentInstance.viewport().getDataLength()).toBe(100);

        fixture.componentInstance.dataSource.set(null);
        fixture.detectChanges();
        await fixture.whenStable();

        expect(fixture.componentInstance.viewport().getDataLength()).toBe(0);

        const detachSpy = jest.spyOn(fixture.componentInstance.viewport(), 'detach');

        fixture.destroy();
        expect(detachSpy).toHaveBeenCalled();
    });
});

@Component({
    imports: [FormsModule, ScrollingModule, KbqTreeModule],
    template: `
        <cdk-virtual-scroll-viewport itemSize="32" style="height: 320px; width: 320px;">
            <kbq-tree-selection
                aria-label="Virtual selection tree"
                [dataSource]="dataSource"
                [treeControl]="treeControl"
                [multiple]="multiple()"
                [selectAll]="selectAll()"
                [noUnselectLast]="noUnselectLast()"
            >
                <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding [disabled]="node.id === disabledOption">
                    @if (node.expandable) {
                        <kbq-tree-node-toggle [disabled]="node.id === disabledToggle" />
                    }
                    {{ treeControl.getViewValue(node) }}
                </kbq-tree-option>
            </kbq-tree-selection>
        </cdk-virtual-scroll-viewport>
        <button type="button">After tree</button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class VirtualTreeSelectionHost {
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);
    readonly tree = viewChild.required<KbqTreeSelection>(KbqTreeSelection);

    readonly multiple = signal<MultipleMode | boolean | undefined>(undefined);
    readonly selectAll = signal(false);
    readonly noUnselectLast = signal<boolean | undefined>(undefined);
    disabledOption?: string;
    disabledToggle?: string;
    treeControl = createTreeControl();
    dataSource = new KbqTreeFlatDataSource(this.treeControl, createFlattener());
}

const scrollViewportToIndex = async (
    viewport: CdkVirtualScrollViewport,
    viewportEl: HTMLElement,
    index: number
): Promise<void> => {
    viewport.scrollToIndex(index);
    dispatchFakeEvent(viewportEl, 'scroll');
    await new Promise((resolve) => requestAnimationFrame(resolve));
};

describe('KbqTreeSelection virtual scroll (DS-5144, selectAll, Shift-range)', () => {
    it('should clear previous selection when scrolling away, scrolling back, and selecting another node (DS-5144)', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(200);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const getOptionByText = (text: string) =>
            Array.from(fixture.nativeElement.querySelectorAll('kbq-tree-option') as NodeListOf<HTMLElement>).find(
                (el) => el.textContent?.trim() === text
            );

        getOptionByText('Node 0')!.click();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(getOptionByText('Node 0')!.classList.contains('kbq-selected')).toBe(true);

        await scrollViewportToIndex(fixture.componentInstance.viewport(), viewportEl, 100);
        await fixture.whenStable();
        fixture.detectChanges();

        await scrollViewportToIndex(fixture.componentInstance.viewport(), viewportEl, 0);
        await fixture.whenStable();
        fixture.detectChanges();

        getOptionByText('Node 1')!.click();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(getOptionByText('Node 0')!.classList.contains('kbq-selected')).toBe(false);
        expect(getOptionByText('Node 1')!.classList.contains('kbq-selected')).toBe(true);
        expect(fixture.componentInstance.tree().selectionModel.selected.map((n) => n.id)).toEqual(['node-1']);
    });

    it('should re-sync selected, focus, value, and checkbox state on trackBy view reuse via refresh()', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.multiple.set(MultipleMode.CHECKBOX);
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(50);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const tree = fixture.componentInstance.tree();
        const firstOption = tree.renderedOptions.first!;

        firstOption.hasFocus = true;
        tree.selectionModel.select(fixture.componentInstance.treeControl.dataNodes[0]!);
        await fixture.whenStable();
        fixture.detectChanges();

        expect(firstOption.selected).toBe(true);

        // Rebuild data with same trackBy keys while clearing selection and active item.
        tree.selectionModel.clear();
        tree.keyManager.setActiveItem(-1);
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(50);
        await fixture.whenStable();
        fixture.detectChanges();

        const reusedOption = tree.renderedOptions.first!;

        expect(reusedOption.selected).toBe(false);
        expect(reusedOption.hasFocus).toBe(false);
        expect(reusedOption.checkboxState).toBe('unchecked');
        expect(reusedOption.value).toBe('node-0');
    });

    it('should synchronize renderedOptions immediately after scroll so an immediate click selects the row', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(200);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        await scrollViewportToIndex(fixture.componentInstance.viewport(), viewportEl, 80);

        const targetEl = Array.from(
            fixture.nativeElement.querySelectorAll('kbq-tree-option') as NodeListOf<HTMLElement>
        ).find((el) => el.textContent?.trim() === 'Node 80');

        expect(targetEl).toBeTruthy();

        targetEl!.click();
        fixture.detectChanges();

        expect(fixture.componentInstance.tree().selectionModel.selected.map((n) => n.id)).toEqual(['node-80']);
    });

    it('should select and deselect across off-screen Shift+Click ranges honoring noUnselectLast', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.multiple.set(MultipleMode.KEYBOARD);
        fixture.componentInstance.noUnselectLast.set(true);
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(200);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const findRow = (label: string) =>
            Array.from(fixture.nativeElement.querySelectorAll('kbq-tree-option') as NodeListOf<HTMLElement>).find(
                (el) => el.textContent?.trim() === label
            );

        findRow('Node 2')!.click();
        await fixture.whenStable();
        fixture.detectChanges();

        await scrollViewportToIndex(fixture.componentInstance.viewport(), viewportEl, 80);
        await fixture.whenStable();
        fixture.detectChanges();

        const row80 = findRow('Node 80')!;

        row80.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
        await fixture.whenStable();
        fixture.detectChanges();

        const tree = fixture.componentInstance.tree();

        expect(tree.selectionModel.selected.length).toBe(79);

        // Ctrl+Click row 80 deselects it and moves anchor to row 80.
        row80.dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.selectionModel.selected.length).toBe(78);

        await scrollViewportToIndex(fixture.componentInstance.viewport(), viewportEl, 0);
        await fixture.whenStable();
        fixture.detectChanges();

        const row2 = findRow('Node 2')!;

        row2.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
        await fixture.whenStable();
        fixture.detectChanges();

        // Honors noUnselectLast: at least 1 item stays selected.
        expect(tree.selectionModel.selected.length).toBe(1);
    });

    it('should resolve Shift+Click anchor by trackBy key after data rebuild with duplicate values', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.multiple.set(MultipleMode.CHECKBOX);

        const buildDuplicateNameItems = (): TreeItem[] =>
            Array.from({ length: 100 }, (_, i) => ({ id: `id-${i}`, name: 'Same Label' }));

        fixture.componentInstance.dataSource.data = buildDuplicateNameItems();
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const tree = fixture.componentInstance.tree();

        tree.renderedOptions.toArray()[3]!.getHostElement().click();
        await fixture.whenStable();
        fixture.detectChanges();

        // Rebuild all node objects while keeping trackBy ids.
        fixture.componentInstance.dataSource.data = buildDuplicateNameItems();
        await fixture.whenStable();
        fixture.detectChanges();

        await scrollViewportToIndex(fixture.componentInstance.viewport(), viewportEl, 50);
        await fixture.whenStable();
        fixture.detectChanges();

        const targetOption = tree.renderedOptions.find((o) => o.data?.id === 'id-50')!;

        targetOption.getHostElement().dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.selectionModel.selected.length).toBe(48);
    });

    it('should coordinate selectAll at virtual index 0, handle dynamic toggle, empty tree, and active filter', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.multiple.set(MultipleMode.CHECKBOX);
        fixture.componentInstance.selectAll.set(true);
        fixture.componentInstance.dataSource.data = [];
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        // Empty virtualized tree does not render selectAll row.
        expect(fixture.nativeElement.querySelector('.kbq-tree-option_select-all')).toBeNull();

        fixture.componentInstance.dataSource.data = buildLargeFlatItems(200);
        await fixture.whenStable();
        fixture.detectChanges();

        const viewport = fixture.componentInstance.viewport();
        const selectAllEl = fixture.nativeElement.querySelector('.kbq-tree-option_select-all') as HTMLElement;

        expect(selectAllEl).not.toBeNull();
        expect(selectAllEl.getAttribute('aria-posinset')).toBeNull();
        expect(selectAllEl.getAttribute('aria-setsize')).toBeNull();
        expect(viewport.getDataLength()).toBe(201);

        // Scroll past index 0: selectAll hides.
        await scrollViewportToIndex(viewport, viewportEl, 50);
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.kbq-tree-option_select-all')).toBeNull();

        // Dynamic toggle of selectAll while scrolled updates dataLength by -1 and +1.
        fixture.componentInstance.selectAll.set(false);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(viewport.getDataLength()).toBe(200);

        fixture.componentInstance.selectAll.set(true);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(viewport.getDataLength()).toBe(201);

        // With active filter matching > viewport size, selectAllOptions selects all matched nodes.
        fixture.componentInstance.treeControl.filterNodes('Node 1');
        await Promise.resolve();
        await fixture.whenStable();
        fixture.detectChanges();

        const matchedCount = fixture.componentInstance.treeControl.filterModel.selected.length;

        expect(matchedCount).toBeGreaterThan(30);
        fixture.componentInstance.tree().selectAllOptions();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.componentInstance.tree().selectionModel.selected.length).toBe(matchedCount);
    });

    it('should report accurate isEmpty and nodesCount even when viewport height is 0', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 0 });
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(500);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();

        const tree = fixture.componentInstance.tree();

        expect(tree.isEmpty).toBe(false);
        expect(tree.nodesCount).toBe(500);
    });
});

const flushAnimationFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));

describe('Virtual tree review regressions', () => {
    const setup = async (configure: (host: VirtualTreeSelectionHost) => void = () => {}) => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const host = fixture.componentInstance;
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        host.dataSource.data = buildLargeFlatItems(100);
        configure(host);
        fixture.detectChanges();
        host.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        return {
            fixture,
            host,
            tree: host.tree(),
            treeEl: viewportEl.querySelector('kbq-tree-selection') as HTMLElement
        };
    };

    it('skips a rendered option disabled by its template on ArrowDown', async () => {
        const { tree, treeEl } = await setup((host) => (host.disabledOption = 'node-1'));

        dispatchKeyboardEvent(treeEl, 'keydown', HOME);
        dispatchKeyboardEvent(treeEl, 'keydown', DOWN_ARROW);

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-2');
        expect(tree.selectionModel.selected.map((node) => node.id)).toEqual(['node-2']);
    });

    it('uses the trackBy key rather than a duplicate value when End targets a different node', async () => {
        const { fixture, tree, treeEl } = await setup((host) => (host.treeControl.getValue = () => 'duplicate'));

        dispatchKeyboardEvent(treeEl, 'keydown', HOME);
        expect(tree.keyManager.activeItem?.data?.id).toBe('node-0');

        dispatchKeyboardEvent(treeEl, 'keydown', END);
        await flushAnimationFrame();
        await fixture.whenStable();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-99');
    });

    it('keeps the only selected node on Shift+Click when noUnselectLast is set', async () => {
        const { fixture, tree } = await setup((host) => {
            host.multiple.set(MultipleMode.CHECKBOX);
            host.noUnselectLast.set(true);
        });
        const first = tree.renderedOptions.first.getHostElement();

        first.click();
        await fixture.whenStable();
        first.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));

        expect(tree.selectionModel.selected.map((node) => node.id)).toEqual(['node-0']);
    });

    it('selects the End target when Space is pressed before it renders', async () => {
        const { fixture, tree, treeEl } = await setup((host) => host.multiple.set(MultipleMode.CHECKBOX));

        dispatchKeyboardEvent(treeEl, 'keydown', HOME);
        const first = tree.keyManager.activeItem!.getHostElement();

        dispatchKeyboardEvent(first, 'keydown', END);
        dispatchKeyboardEvent(first, 'keydown', SPACE);
        await flushAnimationFrame();
        await fixture.whenStable();

        expect(tree.selectionModel.selected.map((node) => node.id)).toEqual(['node-99']);
    });

    it('scrolls to and focuses the first enabled selection', async () => {
        const { fixture, host, tree } = await setup((host) => {
            host.multiple.set(MultipleMode.CHECKBOX);
            const items = buildLargeFlatItems(100);

            items[0]!.disabled = true;
            host.dataSource.data = items;
        });

        tree.setOptionsFromValues(['node-0', 'node-99']);
        tree.scrollToSelected();
        await flushAnimationFrame();
        await fixture.whenStable();

        expect(host.viewport().getRenderedRange().end).toBe(100);

        tree.focus();
        await flushAnimationFrame();
        await fixture.whenStable();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-99');
    });

    it.each([false, true])('honors an explicitly disabled toggle (expanded: %s)', async (expanded) => {
        const { tree, treeEl } = await setup((host) => {
            host.disabledToggle = 'branch';
            host.dataSource.data = [
                { id: 'root', name: 'Root', children: [
                        { id: 'branch', name: 'Branch', children: [{ id: 'leaf', name: 'Leaf' }] }
                    ] }
            ];

            if (expanded) {
                host.treeControl.expandAll();
            } else {
                host.treeControl.expand(host.treeControl.dataNodes[0]!);
            }
        });
        const branch = tree.renderedOptions.find((option) => option.data?.id === 'branch')!;

        branch.getHostElement().focus();
        dispatchKeyboardEvent(treeEl, 'keydown', expanded ? LEFT_ARROW : RIGHT_ARROW);

        expect(branch.isExpanded).toBe(expanded);
        expect(tree.keyManager.activeItem?.data?.id).toBe(expanded ? 'root' : 'branch');
    });

    it('does not steal focus after the user tabs away during the type-ahead debounce', async () => {
        const { fixture, tree, treeEl } = await setup((host) => {
            const items = buildLargeFlatItems(100);

            items[99] = { id: 'zeta', name: 'Zeta' };
            host.dataSource.data = items;
        });
        const nextControl = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

        treeEl.focus();
        const activeOption = tree.keyManager.activeItem!.getHostElement();

        jest.useFakeTimers();

        try {
            dispatchEvent(activeOption, createKeyboardEvent('keydown', 90, undefined, 'z'));
            dispatchKeyboardEvent(activeOption, 'keydown', TAB);
            nextControl.focus();
            await jest.advanceTimersByTimeAsync(250);
        } finally {
            jest.useRealTimers();
        }

        await flushAnimationFrame();
        await fixture.whenStable();

        expect(document.activeElement).toBe(nextControl);
    });
});

describe('KbqTreeSelection virtual keyboard navigation, focus continuity & scrollToSelected', () => {
    it('should navigate Home and End across a 500-node virtualized tree using FocusMonitor.focusVia', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;
        const focusMonitor = TestBed.inject(FocusMonitor);
        const focusViaSpy = jest.spyOn(focusMonitor, 'focusVia');

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(500);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const treeEl = fixture.nativeElement.querySelector('kbq-tree-selection') as HTMLElement;

        dispatchKeyboardEvent(treeEl, 'keydown', END);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        const tree = fixture.componentInstance.tree();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-499');
        expect(focusViaSpy).toHaveBeenCalledWith(tree.keyManager.activeItem!.getHostElement(), 'keyboard', {
            preventScroll: true
        });

        dispatchKeyboardEvent(treeEl, 'keydown', HOME);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-0');
    });

    it('should jump by pageSize on PageDown and PageUp while skipping disabled rows', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        const items = buildLargeFlatItems(100);

        items[10]!.disabled = true;
        fixture.componentInstance.dataSource.data = items;
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const treeEl = fixture.nativeElement.querySelector('kbq-tree-selection') as HTMLElement;
        const tree = fixture.componentInstance.tree();

        dispatchKeyboardEvent(treeEl, 'keydown', HOME);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-0');

        // 320 / 32 = 10; node-10 is disabled so PageDown lands on node-11.
        dispatchKeyboardEvent(treeEl, 'keydown', PAGE_DOWN);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-11');

        dispatchKeyboardEvent(treeEl, 'keydown', PAGE_UP);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-1');
    });

    it('should step across window boundaries with ArrowDown/ArrowUp and select across off-screen Shift+End', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.multiple.set(MultipleMode.KEYBOARD);
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(100);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const treeEl = fixture.nativeElement.querySelector('kbq-tree-selection') as HTMLElement;
        const tree = fixture.componentInstance.tree();

        dispatchKeyboardEvent(treeEl, 'keydown', HOME);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.selectionModel.selected.map((n) => n.id)).toEqual(['node-0']);

        const shiftEnd = createKeyboardEvent('keydown', END);

        Object.defineProperty(shiftEnd, 'shiftKey', { get: () => true });

        dispatchEvent(treeEl, shiftEnd);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-99');
        expect(tree.selectionModel.selected.length).toBe(100);

        dispatchKeyboardEvent(treeEl, 'keydown', UP_ARROW);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-98');
    });

    it('should navigate ArrowLeft to an off-screen parent and ArrowRight to first child', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        const children: TreeItem[] = Array.from({ length: 100 }, (_, i) => ({
            id: `child-${i}`,
            name: `Child ${i}`
        }));

        fixture.componentInstance.dataSource.data = [{ id: 'parent-0', name: 'Parent 0', children }];
        fixture.componentInstance.treeControl.expandAll();
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const treeEl = fixture.nativeElement.querySelector('kbq-tree-selection') as HTMLElement;
        const tree = fixture.componentInstance.tree();

        // Jump to last child (index 100); parent-0 at index 0 is scrolled out of view.
        dispatchKeyboardEvent(treeEl, 'keydown', END);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('child-99');

        dispatchKeyboardEvent(treeEl, 'keydown', LEFT_ARROW);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('parent-0');

        dispatchKeyboardEvent(treeEl, 'keydown', RIGHT_ARROW);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('child-0');
    });

    it('should scroll and focus off-screen nodes via virtual type-ahead', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        const items = buildLargeFlatItems(500);

        items[450] = { id: 'zeta-450', name: 'Zeta 450' };
        fixture.componentInstance.dataSource.data = items;
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        jest.useFakeTimers();

        try {
            const treeEl = fixture.nativeElement.querySelector('kbq-tree-selection') as HTMLElement;

            for (const ch of ['z', 'e', 't', 'a']) {
                dispatchEvent(treeEl, createKeyboardEvent('keydown', ch.toUpperCase().charCodeAt(0), undefined, ch));
            }

            await jest.advanceTimersByTimeAsync(250);
        } finally {
            jest.useRealTimers();
        }

        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.componentInstance.tree().keyManager.activeItem?.data?.id).toBe('zeta-450');
    });

    it('should preserve host focus and continue from activeNode when active row scrolls out of view', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(300);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const treeEl = fixture.nativeElement.querySelector('kbq-tree-selection') as HTMLElement;
        const tree = fixture.componentInstance.tree();

        // Click row 5 to focus it.
        const row5 = tree.renderedOptions.find((o) => o.data?.id === 'node-5')!;

        row5.getHostElement().click();
        await fixture.whenStable();
        fixture.detectChanges();

        // Scroll far away so row 5's DOM view is destroyed.
        await scrollViewportToIndex(fixture.componentInstance.viewport(), viewportEl, 200);
        await fixture.whenStable();
        fixture.detectChanges();

        expect(document.activeElement).toBe(treeEl);

        // Next ArrowDown continues to node-6, not node-0 or node-200.
        dispatchKeyboardEvent(treeEl, 'keydown', DOWN_ARROW);
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-6');
    });

    it('should scroll to selected node on sync/async writeValue and focus()', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();

        const tree = fixture.componentInstance.tree();
        const scrollToIndexSpy = jest.spyOn(fixture.componentInstance.viewport(), 'scrollToIndex');

        // Async writeValue before data arrives.
        tree.writeValue('node-400');
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(500);
        await fixture.whenStable();
        fixture.detectChanges();

        expect(scrollToIndexSpy).toHaveBeenCalledWith(400, 'auto');

        // Scroll back to top, then call focus() -> scrolls to and activates node-400.
        await scrollViewportToIndex(fixture.componentInstance.viewport(), viewportEl, 0);
        await fixture.whenStable();
        fixture.detectChanges();

        tree.focus();
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(tree.keyManager.activeItem?.data?.id).toBe('node-400');
    });

    it('should focus the first node when tree host receives DOM focus with nothing selected', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(100);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const treeEl = fixture.nativeElement.querySelector('kbq-tree-selection') as HTMLElement;

        treeEl.focus();
        await fixture.whenStable();
        fixture.detectChanges();

        const firstOptionEl = fixture.nativeElement.querySelector('kbq-tree-option') as HTMLElement;

        expect(fixture.componentInstance.tree().keyManager.activeItem?.data?.id).toBe('node-0');
        expect(firstOptionEl.classList.contains('kbq-focused')).toBe(true);
    });

    it('should cancel stale pendingFocus cleanly if data changes before target renders', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(500);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const treeEl = fixture.nativeElement.querySelector('kbq-tree-selection') as HTMLElement;

        // Press End (queues pendingFocus for node-499), then immediately replace data with 3 unrelated nodes.
        dispatchKeyboardEvent(treeEl, 'keydown', END);
        fixture.componentInstance.dataSource.data = [
            { id: 'x-0', name: 'X 0' },
            { id: 'x-1', name: 'X 1' },
            { id: 'x-2', name: 'X 2' }
        ];
        await flushAnimationFrame();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.componentInstance.tree().keyManager.activeItem?.data?.id).not.toBe('node-499');
    });

    it('should safely ignore keyboard navigation on empty or all-disabled virtualized trees', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource.data = [];
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();

        const treeEl = fixture.nativeElement.querySelector('kbq-tree-selection') as HTMLElement;

        for (const keyCode of [HOME, END, PAGE_DOWN, PAGE_UP, DOWN_ARROW, UP_ARROW]) {
            expect(() => dispatchKeyboardEvent(treeEl, 'keydown', keyCode)).not.toThrow();
        }

        fixture.componentInstance.dataSource.data = buildLargeFlatItems(20).map((item) => ({
            ...item,
            disabled: true
        }));
        await fixture.whenStable();
        fixture.detectChanges();

        for (const keyCode of [HOME, END, PAGE_DOWN, PAGE_UP, DOWN_ARROW, UP_ARROW]) {
            expect(() => dispatchKeyboardEvent(treeEl, 'keydown', keyCode)).not.toThrow();
        }
    });

    it('should support navigateVirtual with moveDomFocus: false without stealing DOM focus', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(200);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const externalInput = document.createElement('input');

        document.body.appendChild(externalInput);
        externalInput.focus();

        try {
            const tree = fixture.componentInstance.tree();

            tree.navigateVirtual('last', { moveDomFocus: false });
            await flushAnimationFrame();
            await fixture.whenStable();
            fixture.detectChanges();

            expect(document.activeElement).toBe(externalInput);
            expect(tree.keyManager.activeItem?.data?.id).toBe('node-199');
            expect(tree.keyManager.activeItem?.hasFocus).toBe(true);
        } finally {
            externalInput.remove();
        }
    });
});

@Component({
    imports: [ScrollingModule, KbqTreeModule],
    template: `
        <cdk-virtual-scroll-viewport itemSize="32" style="height: 320px; width: 320px;">
            <kbq-tree
                aria-label="Nested virtual guard"
                [dataSource]="dataSource"
                [treeControl]="treeControl"
                [useStateSaving]="false"
            >
                <kbq-tree-node *kbqTreeNodeDef="let node">
                    {{ node.name }}
                </kbq-tree-node>
            </kbq-tree>
        </cdk-virtual-scroll-viewport>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class NestedInViewportHost {
    readonly tree = viewChild.required(KbqTree);

    readonly treeControl = new NestedTreeControl<TreeItem>((node) => of(node.children ?? []));
    readonly dataSource = new KbqTreeNestedDataSource<TreeItem>();

    constructor() {
        this.dataSource.data = buildNestedItems();
    }
}

class ViewChangeMergingDataSource extends DataSource<FlatTreeItem> {
    private readonly data$ = new BehaviorSubject<FlatTreeItem[]>(
        Array.from({ length: 50 }, (_, i) => ({
            id: `node-${i}`,
            name: `Node ${i}`,
            level: 0,
            expandable: false,
            disabled: false
        }))
    );

    connect(collectionViewer: CollectionViewer): Observable<FlatTreeItem[]> {
        return merge(this.data$, collectionViewer.viewChange).pipe(map(() => this.data$.value));
    }

    disconnect(): void {}
}

@Component({
    imports: [ScrollingModule, KbqTreeModule],
    template: `
        <cdk-virtual-scroll-viewport itemSize="32" style="height: 320px; width: 320px;">
            <kbq-tree aria-label="ViewChange merging tree" [dataSource]="dataSource" [treeControl]="treeControl">
                <kbq-tree-node *kbqTreeNodeDef="let node">
                    {{ treeControl.getViewValue(node) }}
                </kbq-tree-node>
            </kbq-tree>
        </cdk-virtual-scroll-viewport>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ViewChangeMergingHost {
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);
    readonly tree = viewChild.required(KbqTree);

    readonly treeControl = createTreeControl();
    readonly dataSource = new ViewChangeMergingDataSource();
}

class CustomVariableStrategy implements VirtualScrollStrategy {
    private viewport: CdkVirtualScrollViewport | null = null;

    readonly scrolledIndexChange = new Subject<number>();
    readonly scrollToIndexCalls: number[] = [];

    attach(viewport: CdkVirtualScrollViewport): void {
        this.viewport = viewport;
        this.viewport.setTotalContentSize(viewport.getDataLength() * 48);
        this.viewport.setRenderedRange({ start: 0, end: Math.min(10, viewport.getDataLength()) });
    }

    detach(): void {
        this.viewport = null;
        this.scrolledIndexChange.complete();
    }

    onContentScrolled(): void {}

    onDataLengthChanged(): void {
        if (!this.viewport) return;

        this.viewport.setTotalContentSize(this.viewport.getDataLength() * 48);
        this.viewport.setRenderedRange({ start: 0, end: Math.min(10, this.viewport.getDataLength()) });
    }

    onContentRendered(): void {}

    onRenderedOffsetChanged(): void {}

    scrollToIndex(index: number): void {
        this.scrollToIndexCalls.push(index);

        if (!this.viewport) return;

        const len = this.viewport.getDataLength();
        const start = Math.max(0, Math.min(index, len - 10));
        const end = Math.min(len, start + 10);

        this.viewport.setRenderedRange({ start, end });
        this.scrolledIndexChange.next(index);
    }
}

@Directive({
    selector: 'cdk-virtual-scroll-viewport[customVariableStrategy]',
    providers: [{ provide: VIRTUAL_SCROLL_STRATEGY, useFactory: () => new CustomVariableStrategy() }]
})
class CustomVariableStrategyDirective {}

@Component({
    imports: [ScrollingModule, CustomVariableStrategyDirective, KbqTreeModule],
    template: `
        <cdk-virtual-scroll-viewport customVariableStrategy style="height: 320px; width: 320px;">
            <kbq-tree-selection
                aria-label="Custom strategy virtual tree"
                [dataSource]="dataSource"
                [treeControl]="treeControl"
            >
                <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                    {{ treeControl.getViewValue(node) }}
                </kbq-tree-option>
            </kbq-tree-selection>
        </cdk-virtual-scroll-viewport>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class CustomStrategyTreeHost {
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);
    readonly tree = viewChild.required<KbqTreeSelection>(KbqTreeSelection);

    readonly treeControl = createTreeControl();
    readonly dataSource = new KbqTreeFlatDataSource(this.treeControl, createFlattener(), buildLargeFlatItems(100));
}

describe('Virtual scroll review regressions (nested tree, viewChange loop, custom strategy)', () => {
    it('should not attach or recurse infinitely when a NestedTreeControl + KbqTreeNestedDataSource is wrapped in a viewport', async () => {
        const fixture = TestBed.createComponent(NestedInViewportHost);

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.componentInstance.tree().isVirtualScroll).toBe(false);
        expect(fixture.nativeElement.querySelectorAll('kbq-tree-node').length).toBe(2);
    });

    it('should not enter synchronous infinite recursion when a custom DataSource merges collectionViewer.viewChange', async () => {
        const fixture = TestBed.createComponent(ViewChangeMergingHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(fixture.componentInstance.tree().isVirtualScroll).toBe(true);
        expect(fixture.nativeElement.querySelectorAll('kbq-tree-node').length).toBeGreaterThan(0);
    });

    it('should delegate off-screen navigation to viewport.scrollToIndex with a custom non-fixed VirtualScrollStrategy', async () => {
        const fixture = TestBed.createComponent(CustomStrategyTreeHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 320 });
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const viewport = fixture.componentInstance.viewport();
        const scrollToIndexSpy = jest.spyOn(viewport, 'scrollToIndex');
        const tree = fixture.componentInstance.tree();

        tree.navigateVirtual('last', { moveDomFocus: false });
        await fixture.whenStable();
        fixture.detectChanges();

        expect(scrollToIndexSpy).toHaveBeenCalledWith(99);
        expect(tree.keyManager.activeItem?.data?.id).toBe('node-99');
    });

    it('should not scroll back to top when highlighting a rendered virtual option before wrapper transform flushes', async () => {
        const fixture = TestBed.createComponent(VirtualTreeSelectionHost);
        const viewportEl = fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;

        stubViewportGeometry(viewportEl, { value: 256 });
        fixture.componentInstance.dataSource.data = buildLargeFlatItems(500);
        fixture.detectChanges();
        fixture.componentInstance.viewport().checkViewportSize();
        await fixture.whenStable();
        fixture.detectChanges();

        const viewport = fixture.componentInstance.viewport();
        const tree = fixture.componentInstance.tree();
        const targetNode = fixture.componentInstance.treeControl.dataNodes[300]!;

        tree.selectionModel.select(targetNode);
        await scrollViewportToIndex(viewport, viewportEl, 300);
        await fixture.whenStable();
        fixture.detectChanges();

        const contentWrapper = viewportEl.querySelector('.cdk-virtual-scroll-content-wrapper') as HTMLElement;
        const targetOption = tree.renderedOptions.find((option) => option.data === targetNode)!;
        const optionIndexInRange = 300 - viewport.getRenderedRange().start;
        const offsetInsideWrapper = optionIndexInRange * 32;
        const currentScrollTop = viewportEl.scrollTop;

        // Simulate stale `translateY(0px)` before CDK's async `_doChangeDetection()` updates wrapper transform.
        contentWrapper.getBoundingClientRect = () =>
            ({
                width: 320,
                height: tree.renderedOptions.length * 32,
                top: -currentScrollTop,
                bottom: -currentScrollTop + tree.renderedOptions.length * 32,
                left: 0,
                right: 320,
                x: 0,
                y: -currentScrollTop,
                toJSON: () => ({})
            }) as DOMRect;
        targetOption.getHostElement().getBoundingClientRect = () =>
            ({
                width: 320,
                height: 32,
                top: -currentScrollTop + offsetInsideWrapper,
                bottom: -currentScrollTop + offsetInsideWrapper + 32,
                left: 0,
                right: 320,
                x: 0,
                y: -currentScrollTop + offsetInsideWrapper,
                toJSON: () => ({})
            }) as DOMRect;

        const scrollToOffsetSpy = jest.spyOn(viewport, 'scrollToOffset');

        tree.highlightSelectedOption();

        expect(scrollToOffsetSpy).not.toHaveBeenCalled();
        expect(viewportEl.scrollTop).toBe(currentScrollTop);
    });
});
