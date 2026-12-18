import { FlatTreeControl } from './flat-tree-control';
import { FilterByValues } from './flat-tree-control.filters';

describe('FlatTreeControl', () => {
    let treeControl: FlatTreeControl<TestData>;
    const getLevel = (node: TestData) => node.level;
    const isExpandable = (node: TestData) => node.children && node.children.length > 0;
    const getValue = (node: TestData) => node.name;

    beforeEach(() => {
        treeControl = new FlatTreeControl<TestData>(getLevel, isExpandable, getValue, getValue);
    });

    describe('base tree control actions', () => {
        it('should be able to expand and collapse dataNodes', () => {
            const nodes = generateData(10, 4);
            const secondNode = nodes[1];
            const sixthNode = nodes[5];

            treeControl.dataNodes = nodes;

            treeControl.expand(secondNode);

            expect(treeControl.isExpanded(secondNode)).toBeTruthy();
            expect(treeControl.expansionModel.selected).toContain(secondNode);
            expect(treeControl.expansionModel.selected.length).toBe(1);

            treeControl.toggle(sixthNode);

            expect(treeControl.isExpanded(secondNode)).toBeTruthy();
            expect(treeControl.isExpanded(sixthNode)).toBeTruthy();
            expect(treeControl.expansionModel.selected).toContain(sixthNode);
            expect(treeControl.expansionModel.selected).toContain(secondNode);
            expect(treeControl.expansionModel.selected.length).toBe(2);

            treeControl.collapse(secondNode);

            expect(treeControl.isExpanded(secondNode)).toBeFalsy();
            expect(treeControl.expansionModel.selected.length).toBe(1);
            expect(treeControl.isExpanded(sixthNode)).toBeTruthy();
            expect(treeControl.expansionModel.selected).toContain(sixthNode);
        });

        it('should return correct expandable values', () => {
            const nodes = generateData(10, 4);

            treeControl.dataNodes = nodes;

            for (let i = 0; i < 10; i++) {
                expect(treeControl.isExpandable(nodes[i])).toBeTruthy();

                for (let j = 0; j < 4; j++) {
                    expect(treeControl.isExpandable(nodes[i].children[j])).toBeFalsy();
                }
            }
        });

        it('should return correct levels', () => {
            const numNodes = 10;
            const numChildren = 4;
            const numGrandChildren = 2;
            const nodes = generateData(numNodes, numChildren, numGrandChildren);

            treeControl.dataNodes = nodes;

            for (let i = 0; i < numNodes; i++) {
                expect(treeControl.getLevel(nodes[i])).toBe(1);

                for (let j = 0; j < numChildren; j++) {
                    expect(treeControl.getLevel(nodes[i].children[j])).toBe(2);

                    for (let k = 0; k < numGrandChildren; k++) {
                        expect(treeControl.getLevel(nodes[i].children[j].children[k])).toBe(3);
                    }
                }
            }
        });

        it('should toggle descendants correctly', () => {
            const numNodes = 10;
            const numChildren = 4;
            const numGrandChildren = 2;
            const nodes = generateData(numNodes, numChildren, numGrandChildren);

            const data: TestData[] = [];

            flatten(nodes, data);
            treeControl.dataNodes = data;

            treeControl.expandDescendants(nodes[1]);

            const expandedNodesNum = numChildren + 1 + numChildren * numGrandChildren;

            expect(treeControl.expansionModel.selected.length).toBe(expandedNodesNum);

            expect(treeControl.isExpanded(nodes[1])).toBeTruthy();

            for (let i = 0; i < numChildren; i++) {
                expect(treeControl.isExpanded(nodes[1].children[i])).toBeTruthy();

                for (let j = 0; j < numGrandChildren; j++) {
                    expect(treeControl.isExpanded(nodes[1].children[i].children[j])).toBeTruthy();
                }
            }
        });

        it('should be able to expand/collapse all the dataNodes', () => {
            const numNodes = 10;
            const numChildren = 4;
            const numGrandChildren = 2;
            const nodes = generateData(numNodes, numChildren, numGrandChildren);
            const data: TestData[] = [];

            flatten(nodes, data);
            treeControl.dataNodes = data;

            treeControl.expandDescendants(nodes[1]);

            treeControl.collapseAll();

            expect(treeControl.expansionModel.selected.length).toBe(0);

            treeControl.expandAll();

            const totalNumber = numNodes + numNodes * numChildren + numNodes * numChildren * numGrandChildren;

            expect(treeControl.expansionModel.selected.length).toBe(totalNumber);
        });
    });

    describe('filtering', () => {
        // A filter value set before the first `filterNodes` leaves no saved expansion state to restore
        it('should collapse everything when the filter clears without a saved expansion state', async () => {
            treeControl.dataNodes = [];
            treeControl.filterValue.next('a_0');

            treeControl.filterNodes('');
            // the filter value and then the expansion state are restored in microtasks
            await Promise.resolve();

            // an empty query is a reset
            expect(treeControl.filterValue.value).toBeNull();
            expect(treeControl.expansionModel.selected).toEqual([]);
        });
    });

    describe('lookups over flattened data', () => {
        let control: FlatTreeControl<FlatNode>;
        let nodes: FlatNode[];

        beforeEach(() => {
            nodes = buildFlatNodes();
            control = new FlatTreeControl<FlatNode>(
                (node) => node.level,
                (node) => node.expandable,
                (node) => node.name,
                (node) => node.name
            );
            control.dataNodes = nodes;
        });

        describe('getDescendants', () => {
            it('should return the whole subtree of a branch', () => {
                expect(control.getDescendants(byName(nodes, 'documents')).map((node) => node.name)).toEqual([
                    'specs',
                    'draft',
                    'readme'
                ]);
            });

            it('should return nothing for a leaf', () => {
                expect(control.getDescendants(byName(nodes, 'readme'))).toEqual([]);
            });
        });

        describe('getParents', () => {
            it('should return the ancestors outermost first', () => {
                expect(control.getParents(byName(nodes, 'draft')).map((node) => node.name)).toEqual([
                    'root',
                    'documents',
                    'specs'
                ]);
            });

            it('should return nothing for a root node', () => {
                expect(control.getParents(byName(nodes, 'root'))).toEqual([]);
            });

            it('should resolve nodes that carry no parent back-reference', () => {
                const draft = byName(nodes, 'draft');

                expect(draft.parent).toBeUndefined();
                expect(control.getParents(draft).map((node) => node.name)).toEqual(['root', 'documents', 'specs']);
            });

            it('should prepend to the collector it is given', () => {
                const collector = [byName(nodes, 'other')];

                expect(control.getParents(byName(nodes, 'images'), collector).map((node) => node.name)).toEqual([
                    'root',
                    'other'
                ]);
            });

            it('should return the collector unchanged for a node outside the data', () => {
                const stranger: FlatNode = { name: 'stranger', level: 2, expandable: false };

                expect(control.getParents(stranger)).toEqual([]);
            });
        });

        describe('position of a node', () => {
            const names = (found: FlatNode[]): string[] => found.map((node) => node.name);

            it('should search dataNodes once for any number of lookups', () => {
                const indexOf = vi.spyOn(nodes, 'indexOf');

                nodes.forEach((node) => {
                    control.getDescendants(node);
                    control.getParents(node);
                });

                expect(indexOf).toHaveBeenCalledTimes(1);
            });

            it('should follow dataNodes changed in place', () => {
                const notes: FlatNode = { name: 'notes', level: 2, expandable: false };

                expect(names(control.getDescendants(byName(nodes, 'documents')))).toEqual(['specs', 'draft', 'readme']);

                nodes.splice(1, 0, { name: 'archive', level: 1, expandable: false });
                nodes.splice(3, 0, notes);

                expect(names(control.getDescendants(byName(nodes, 'documents')))).toEqual([
                    'notes',
                    'specs',
                    'draft',
                    'readme'
                ]);
                expect(names(control.getParents(notes))).toEqual(['root', 'documents']);
                expect(names(control.getParents(byName(nodes, 'draft')))).toEqual(['root', 'documents', 'specs']);
            });

            it('should follow a replaced dataNodes array', () => {
                expect(names(control.getDescendants(byName(nodes, 'documents')))).toEqual(['specs', 'draft', 'readme']);

                control.dataNodes = nodes.filter((node) => node.name !== 'specs' && node.name !== 'draft');

                expect(names(control.getDescendants(byName(nodes, 'documents')))).toEqual(['readme']);
                expect(control.getParents(byName(nodes, 'draft'))).toEqual([]);
            });
        });

        describe('hasValue', () => {
            it('should find the node carrying the value', () => {
                expect(control.hasValue('specs')).toBe(byName(nodes, 'specs'));
            });

            it('should return undefined for an unknown value', () => {
                expect(control.hasValue('nothing')).toBeUndefined();
            });
        });

        describe('filterNodes', () => {
            it('should keep the matches together with their ancestors', () => {
                control.filterNodes('draft');

                expect(control.filterModel.selected.map((node) => node.name)).toEqual([
                    'root',
                    'documents',
                    'specs',
                    'draft'
                ]);
            });

            it('should expand every expandable node it kept', () => {
                control.filterNodes('draft');

                expect(control.expansionModel.selected.map((node) => node.name)).toEqual([
                    'root',
                    'documents',
                    'specs'
                ]);
            });

            it('should publish the query on filterValue', async () => {
                control.filterNodes('draft');

                await Promise.resolve();

                expect(control.filterValue.value).toBe('draft');
            });

            it('should remember the expansion state the filter replaced', () => {
                control.expand(byName(nodes, 'images'));

                control.filterNodes('draft');

                expect(control.expandedItemsBeforeFiltration.map((node) => node.name)).toEqual(['images']);
            });

            it('should restore the remembered expansion state once the query is dropped', async () => {
                control.expand(byName(nodes, 'images'));

                control.filterNodes('draft');
                await Promise.resolve();

                control.filterNodes('');
                await Promise.resolve();

                expect(control.expansionModel.selected.map((node) => node.name)).toEqual(['images']);
            });
        });

        describe('applyFilter', () => {
            it('should keep the matches together with their ancestors', () => {
                control.applyFilter('draft');
                expect(control.filterModel.selected.map((node) => node.name)).toEqual([
                    'root',
                    'documents',
                    'specs',
                    'draft'
                ]);
                expect(control.filterQuery).toBe('draft');
            });

            it('should run preset filters when the query is null', () => {
                const filterByValues = new FilterByValues(control);

                filterByValues.setValues(['draft', 'images']);
                control.setFilters(filterByValues);

                control.applyFilter(null);

                expect(control.filterModel.selected.map((node) => node.name)).toEqual(['draft', 'images']);
                expect(control.filterQuery).toBeNull();
            });

            it('should not overwrite the remembered expansion state on a second application', async () => {
                control.expand(byName(nodes, 'images'));
                control.applyFilter('draft');
                control.applyFilter('specs');
                expect(control.expandedItemsBeforeFiltration.map((node) => node.name)).toEqual(['images']);

                control.resetFilter();
                await Promise.resolve();

                expect(control.expansionModel.selected.map((node) => node.name)).toEqual(['images']);
            });

            it('should treat an empty query as a reset', async () => {
                control.expand(byName(nodes, 'images'));
                control.applyFilter('draft');
                await Promise.resolve();
                control.applyFilter('');
                expect(control.filterModel.selected).toEqual([]);
                expect(control.filterQuery).toBeNull();
                await Promise.resolve();
                expect(control.expansionModel.selected.map((node) => node.name)).toEqual(['images']);
            });

            it('should publish the query on the deprecated filterValue for compatibility', async () => {
                control.applyFilter('draft');
                await Promise.resolve();
                expect(control.filterValue.value).toBe('draft');
            });

            it('should ignore expand and collapse while a filter is active', () => {
                control.applyFilter('draft');
                control.expand(byName(nodes, 'images'));
                expect(control.isExpanded(byName(nodes, 'images'))).toBe(false);
            });

            it('should ignore expand while a zero-match filter is active', () => {
                control.applyFilter('nothing');
                control.expand(byName(nodes, 'images'));
                expect(control.expansionModel.selected).toEqual([]);
            });
        });

        describe('resetFilter', () => {
            it('should clear the filter and restore the expansion state', async () => {
                control.expand(byName(nodes, 'images'));
                control.applyFilter('draft');
                await Promise.resolve();
                control.resetFilter();
                expect(control.filterModel.selected).toEqual([]);
                expect(control.filterQuery).toBeNull();
                await Promise.resolve();
                expect(control.expansionModel.selected.map((node) => node.name)).toEqual(['images']);
            });
        });

        describe('hasActiveFilter', () => {
            it('should be false initially', () => {
                expect(control.hasActiveFilter).toBe(false);
            });

            it('should be true while a matching filter is active', () => {
                control.applyFilter('draft');

                expect(control.hasActiveFilter).toBe(true);
            });

            it('should be true while a zero-match filter is active', () => {
                control.applyFilter('nothing');

                expect(control.filterModel.selected).toEqual([]);
                expect(control.hasActiveFilter).toBe(true);
            });

            it('should be false after the filter is reset', () => {
                control.applyFilter('draft');
                control.resetFilter();

                expect(control.hasActiveFilter).toBe(false);
            });

            it('should be true for a null query that leaves a non-empty selection', () => {
                const filterByValues = new FilterByValues(control);

                filterByValues.setValues(['draft', 'images']);
                control.setFilters(filterByValues);

                control.applyFilter(null);

                expect(control.hasActiveFilter).toBe(true);
            });

            it('should be false for a null query with an empty selection', () => {
                const filterByValues = new FilterByValues(control);

                filterByValues.setValues(['nothing']);
                control.setFilters(filterByValues);

                control.applyFilter(null);

                expect(control.filterModel.selected).toEqual([]);
                expect(control.hasActiveFilter).toBe(false);
            });
        });

        describe('filterNodes (deprecated)', () => {
            it('should delegate to applyFilter', () => {
                const spy = vi.spyOn(control, 'applyFilter');

                control.filterNodes('draft');
                expect(spy).toHaveBeenCalledWith('draft');
                expect(control.filterQuery).toBe('draft');
            });
        });
    });

    describe('with trackBy', () => {
        let control: FlatTreeControl<FlatNode, string>;
        let nodes: FlatNode[];

        beforeEach(() => {
            nodes = buildFlatNodes();
            control = new FlatTreeControl<FlatNode, string>(
                (node) => node.level,
                (node) => node.expandable,
                (node) => node.name,
                (node) => node.name,
                undefined,
                undefined,
                undefined,
                { trackBy: (node) => node.name }
            );
            control.dataNodes = nodes;
        });

        it('should keep a node expanded once the node is rebuilt as a new object', () => {
            control.expand(byName(nodes, 'documents'));

            control.dataNodes = buildFlatNodes();

            expect(control.isExpanded(byName(control.dataNodes, 'documents'))).toBe(true);
        });

        it('should collapse a node through an object rebuilt after it was expanded', () => {
            control.expand(byName(nodes, 'documents'));

            control.collapse(byName(buildFlatNodes(), 'documents'));

            expect(control.expansionModel.selected).toEqual([]);
        });

        it('should hold the keys rather than the nodes in the expansion model', () => {
            control.toggle(byName(nodes, 'root'));

            expect(control.expansionModel.selected).toEqual(['root']);
        });

        it('should expand and collapse all the nodes by key', () => {
            control.expandAll();

            expect(control.expansionModel.selected).toEqual(nodes.map((node) => node.name));

            control.collapseAll();

            expect(control.expansionModel.selected).toEqual([]);
        });

        it('should toggle a subtree by key, also once the subtree is rebuilt', () => {
            control.toggleDescendants(byName(nodes, 'documents'));

            expect(control.expansionModel.selected).toEqual(['documents', 'specs', 'draft', 'readme']);

            control.dataNodes = buildFlatNodes();
            control.toggleDescendants(byName(control.dataNodes, 'documents'));

            expect(control.expansionModel.selected).toEqual([]);
        });

        it('should find the descendants and parents of a node through an object it was rebuilt from', () => {
            const stale = byName(nodes, 'documents');

            control.dataNodes = buildFlatNodes();

            expect(control.getDescendants(stale)).toEqual(
                ['specs', 'draft', 'readme'].map((name) => byName(control.dataNodes, name))
            );
            expect(control.getParents(byName(nodes, 'draft'))).toEqual(
                ['root', 'documents', 'specs'].map((name) => byName(control.dataNodes, name))
            );

            control.expandDescendants(stale);

            expect(control.expansionModel.selected).toEqual(['documents', 'specs', 'draft', 'readme']);
        });

        it('should find no parents of a node before the data nodes are set', () => {
            control.dataNodes = undefined!;

            expect(control.getParents(byName(nodes, 'draft'))).toEqual([]);
        });

        it('should expand the expandable nodes a filter keeps by key', () => {
            control.filterNodes('draft');

            expect(control.expansionModel.selected).toEqual(['root', 'documents', 'specs']);
        });

        it('should restore the keys expanded before a filter once the query is dropped', async () => {
            control.expand(byName(nodes, 'documents'));

            control.filterNodes('draft');
            await Promise.resolve();

            control.filterNodes('');
            await Promise.resolve();

            expect(control.expansionModel.selected).toEqual(['documents']);
        });

        it('should not carry the expansion over to a rebuilt node without trackBy', () => {
            const plain = new FlatTreeControl<FlatNode>(
                (node) => node.level,
                (node) => node.expandable,
                (node) => node.name,
                (node) => node.name
            );

            plain.dataNodes = nodes;
            plain.expand(byName(nodes, 'documents'));

            plain.dataNodes = buildFlatNodes();

            expect(plain.isExpanded(byName(plain.dataNodes, 'documents'))).toBe(false);
            expect(plain.expansionModel.selected).toEqual([byName(nodes, 'documents')]);
        });
    });

    describe('replaceNode', () => {
        it('should transfer expansionModel and expandedItemsBeforeFiltration without trackBy', async () => {
            const plain = new FlatTreeControl<FlatNode>(
                (node) => node.level,
                (node) => node.expandable,
                (node) => node.name,
                (node) => node.name
            );
            const nodes = buildFlatNodes();

            plain.dataNodes = nodes;

            const documents = byName(nodes, 'documents');
            const updatedDocuments: FlatNode = { ...documents };

            plain.expand(documents);
            plain.applyFilter('draft');
            await Promise.resolve();

            plain.replaceNode(documents, updatedDocuments);

            expect(plain.expansionModel.selected).toContain(updatedDocuments);
            expect(plain.expansionModel.selected).not.toContain(documents);
            expect(plain.expandedItemsBeforeFiltration).toEqual([updatedDocuments]);
            expect(plain.filterModel.selected.map((node) => node.name)).toEqual([
                'root',
                'documents',
                'specs',
                'draft'
            ]);
            expect(plain.filterModel.selected[1]).toBe(updatedDocuments);
        });

        it('should leave expansionModel untouched when trackBy key is unchanged and transfer when it changes', () => {
            const keyed = new FlatTreeControl<FlatNode, string>(
                (node) => node.level,
                (node) => node.expandable,
                (node) => node.name,
                (node) => node.name,
                undefined,
                undefined,
                undefined,
                { trackBy: (node) => node.name }
            );
            const nodes = buildFlatNodes();
            const expansionChanges = vi.fn();

            keyed.dataNodes = nodes;

            const documents = byName(nodes, 'documents');

            keyed.expand(documents);
            keyed.expansionModel.changed.subscribe(expansionChanges);

            const sameKeyClone: FlatNode = { ...documents };

            keyed.replaceNode(documents, sameKeyClone);

            expect(expansionChanges).not.toHaveBeenCalled();
            expect(keyed.isExpanded(sameKeyClone)).toBe(true);

            const renamed: FlatNode = { ...documents, name: 'docs' };

            keyed.replaceNode(sameKeyClone, renamed);

            expect(expansionChanges).toHaveBeenCalledTimes(1);
            expect(keyed.isExpanded(renamed)).toBe(true);
            expect(keyed.expansionModel.selected).toEqual(['docs']);
        });
    });
});

/** Flat node in the depth-first order the flattener produces, with 0-based levels. */
interface FlatNode {
    name: string;
    level: number;
    expandable: boolean;
    parent?: FlatNode;
}

/**
 * root
 *   documents
 *     specs
 *       draft
 *     readme
 *   images
 * other
 */
function buildFlatNodes(): FlatNode[] {
    return [
        { name: 'root', level: 0, expandable: true },
        { name: 'documents', level: 1, expandable: true },
        { name: 'specs', level: 2, expandable: true },
        { name: 'draft', level: 3, expandable: false },
        { name: 'readme', level: 2, expandable: false },
        { name: 'images', level: 1, expandable: false },
        { name: 'other', level: 0, expandable: false }
    ];
}

function byName(nodes: FlatNode[], name: string): FlatNode {
    return nodes.find((node) => node.name === name)!;
}

export class TestData {
    a: string;
    b: string;
    c: string;
    level: number;
    name: string;
    children: TestData[];

    constructor(a: string, b: string, c: string, level: number = 1, children: TestData[] = []) {
        this.a = a;
        this.b = b;
        this.c = c;
        this.level = level;
        this.children = children;
    }
}

function generateData(dataLength: number, childLength: number, grandChildLength: number = 0): TestData[] {
    const data = <any>[];
    let nextIndex = 0;

    for (let i = 0; i < dataLength; i++) {
        const children = <any>[];

        for (let j = 0; j < childLength; j++) {
            const grandChildren = <any>[];

            for (let k = 0; k < grandChildLength; k++) {
                grandChildren.push(new TestData(`a_${nextIndex}`, `b_${nextIndex}`, `c_${nextIndex++}`, 3));
            }

            children.push(new TestData(`a_${nextIndex}`, `b_${nextIndex}`, `c_${nextIndex++}`, 2, grandChildren));
        }

        data.push(new TestData(`a_${nextIndex}`, `b_${nextIndex}`, `c_${nextIndex++}`, 1, children));
    }

    return data;
}

function flatten(nodes: TestData[], data: TestData[]) {
    for (const node of nodes) {
        data.push(node);

        if (node.children && node.children.length > 0) {
            flatten(node.children, data);
        }
    }
}
