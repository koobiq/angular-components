import type { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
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
