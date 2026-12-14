import type { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';

/** 1-based sibling position and sibling group size for `aria-posinset` / `aria-setsize`. */
export interface KbqTreeNodeAriaPosition {
    readonly posInSet: number;
    readonly setSize: number;
}

/**
 * Returns `true` only when the tree host element is a direct child of the viewport's
 * `.cdk-virtual-scroll-content-wrapper`, preventing an unrelated outer virtual viewport from being hijacked.
 */
export const isDirectChildOfViewport = (hostElement: HTMLElement, viewport: CdkVirtualScrollViewport): boolean => {
    const parent = hostElement.parentElement;

    return (
        !!parent &&
        parent.classList.contains('cdk-virtual-scroll-content-wrapper') &&
        parent.parentElement === viewport.elementRef.nativeElement
    );
};

/**
 * Computes `{ posInSet, setSize }` for every node in a flat visible tree list in a single O(N) pass.
 * Handles arbitrary nesting depth and non-contiguous level jumps without throwing.
 */
export const computeSiblingAriaMetadata = <T>(
    nodes: readonly T[],
    getLevel: (node: T) => number
): Map<T, KbqTreeNodeAriaPosition> => {
    const result = new Map<T, KbqTreeNodeAriaPosition>();

    if (!nodes.length) {
        return result;
    }

    const stack: { level: number; siblings: T[] }[] = [];

    const flushFrame = (frame: { level: number; siblings: T[] }): void => {
        const setSize = frame.siblings.length;

        frame.siblings.forEach((node, index) => {
            result.set(node, { posInSet: index + 1, setSize });
        });
    };

    for (const node of nodes) {
        const level = getLevel(node);

        while (stack.length > 0 && stack[stack.length - 1]!.level > level) {
            flushFrame(stack.pop()!);
        }

        const top = stack[stack.length - 1];

        if (top && top.level === level) {
            top.siblings.push(node);
        } else {
            stack.push({ level, siblings: [node] });
        }
    }

    while (stack.length > 0) {
        flushFrame(stack.pop()!);
    }

    return result;
};

/**
 * Resolves a node's index in `nodes` by object identity first, falling back to `trackBy` key,
 * and finally to `getValue` (SameValueZero).
 */
export const findNodeIndex = <T>(
    nodes: readonly T[],
    target: T,
    getValue?: (node: T) => unknown,
    trackBy?: (node: T) => unknown
): number => {
    const byIdentity = nodes.indexOf(target);

    if (byIdentity !== -1) {
        return byIdentity;
    }

    if (trackBy) {
        const targetKey = trackBy(target);

        for (let i = 0; i < nodes.length; i++) {
            if (Object.is(trackBy(nodes[i]!), targetKey)) {
                return i;
            }
        }
    }

    if (getValue) {
        const targetValue = getValue(target);

        for (let i = 0; i < nodes.length; i++) {
            if (Object.is(getValue(nodes[i]!), targetValue)) {
                return i;
            }
        }
    }

    return -1;
};

/**
 * Finds the next enabled logical index starting at `startIndex` (inclusive) moving by `delta`.
 * Indices `< leadingCount` represent leading virtual rows (such as `selectAll`) and are treated as enabled.
 */
export const findNextEnabledIndex = <T>(
    nodes: readonly T[],
    startIndex: number,
    delta: 1 | -1,
    isDisabled: (node: T) => boolean,
    leadingCount = 0
): number => {
    const totalCount = nodes.length + leadingCount;

    if (totalCount === 0) {
        return -1;
    }

    for (let index = startIndex; index >= 0 && index < totalCount; index += delta) {
        if (index < leadingCount) {
            return index;
        }

        const node = nodes[index - leadingCount];

        if (node !== undefined && !isDisabled(node)) {
            return index;
        }
    }

    return -1;
};

/**
 * Walks backwards from `activeDataIndex` for the closest enabled ancestor in `nodes`.
 * Narrows `level` over disabled ancestors so preceding siblings of a disabled parent are skipped.
 */
export const findAncestorIndex = <T>(
    nodes: readonly T[],
    activeDataIndex: number,
    getLevel: (node: T) => number,
    isDisabled: (node: T) => boolean
): number => {
    if (activeDataIndex <= 0 || activeDataIndex >= nodes.length) {
        return -1;
    }

    let level = getLevel(nodes[activeDataIndex]!);

    for (let index = activeDataIndex - 1; index >= 0; index--) {
        const node = nodes[index]!;
        const nodeLevel = getLevel(node);

        if (nodeLevel >= level) {
            continue;
        }

        if (!isDisabled(node)) {
            return index;
        }

        level = nodeLevel;
    }

    return -1;
};

/**
 * Walks forward from `activeDataIndex` for the first enabled descendant inside the active node's subtree,
 * stopping as soon as the level drops to or below the active node's level.
 */
export const findFirstChildIndex = <T>(
    nodes: readonly T[],
    activeDataIndex: number,
    getLevel: (node: T) => number,
    isDisabled: (node: T) => boolean
): number => {
    if (activeDataIndex < 0 || activeDataIndex >= nodes.length) {
        return -1;
    }

    const level = getLevel(nodes[activeDataIndex]!);

    for (let index = activeDataIndex + 1; index < nodes.length; index++) {
        const node = nodes[index]!;

        if (getLevel(node) <= level) {
            return -1;
        }

        if (!isDisabled(node)) {
            return index;
        }
    }

    return -1;
};

/**
 * Searches `nodes` starting at `(activeDataIndex + 1) % nodes.length` for the next enabled node
 * whose `getViewValue(node)` starts with `query` (case-insensitive).
 */
export const findTypeAheadIndex = <T>(
    nodes: readonly T[],
    activeDataIndex: number,
    query: string,
    getViewValue: (node: T) => string,
    isDisabled: (node: T) => boolean
): number => {
    const normalized = query.trim().toLowerCase();

    if (!normalized || nodes.length === 0) {
        return -1;
    }

    const start = activeDataIndex >= 0 ? (activeDataIndex + 1) % nodes.length : 0;

    for (let offset = 0; offset < nodes.length; offset++) {
        const index = (start + offset) % nodes.length;
        const node = nodes[index]!;

        if (!isDisabled(node) && getViewValue(node).trim().toLowerCase().startsWith(normalized)) {
            return index;
        }
    }

    return -1;
};
