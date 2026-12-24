/**
 * A simple (x, y) coordinate. Picked from the DOM's own `DOMPointReadOnly` rather than hand-rolled, so
 * a plain `{ x, y }` literal (e.g. from a `MouseEvent`) satisfies it without constructing a `DOMPoint` —
 * `DOMPoint` isn't implemented in every runtime (e.g. jsdom).
 */
export type KbqPoint = Pick<DOMPointReadOnly, 'x' | 'y'>;

/** A triangle described by its three vertices. */
export interface KbqTriangle {
    /** First vertex: in a Safe Triangle, the point where the pointer left the trigger. */
    a: KbqPoint;
    /** Second vertex: in a Safe Triangle, a corner of the Protected Pop-up's edge nearest to the trigger. */
    b: KbqPoint;
    /** Third vertex: in a Safe Triangle, the other corner of that edge. */
    c: KbqPoint;
}

/** Whether `point` lies within (or on the edge of) `rect`. */
export function isPointInRect(point: KbqPoint, rect: DOMRect): boolean {
    return point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom;
}

/**
 * Whether `point` lies within (or on the edge of) `triangle`.
 *
 * Uses the sign of the cross product of each triangle edge with the point: the point is inside
 * only if it's consistently on the same side of all three edges.
 */
export function isPointInTriangle(point: KbqPoint, triangle: KbqTriangle): boolean {
    const { a, b, c } = triangle;

    const sign = (p1: KbqPoint, p2: KbqPoint, p3: KbqPoint): number =>
        (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);

    const d1 = sign(point, a, b);
    const d2 = sign(point, b, c);
    const d3 = sign(point, c, a);

    const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;

    return !(hasNegative && hasPositive);
}

/**
 * Builds the Safe Triangle connecting `origin` (typically the pointer position where it left a trigger)
 * to the two corners of `targetRect` (typically a Protected Pop-up) on the edge nearest to `origin`.
 * The Protected Pop-up can open on any side of its trigger, so the side is picked by comparing the
 * horizontal and vertical distances from `origin` to `targetRect`: a pop-up below or above the origin
 * gives its top or bottom corners, otherwise its left or right ones.
 */
export function getSafeTriangleVertices(origin: KbqPoint, targetRect: DOMRect): KbqTriangle {
    const dx = Math.max(targetRect.left - origin.x, origin.x - targetRect.right, 0);
    const dy = Math.max(targetRect.top - origin.y, origin.y - targetRect.bottom, 0);

    if (dy > dx) {
        const nearY =
            Math.abs(targetRect.top - origin.y) <= Math.abs(targetRect.bottom - origin.y)
                ? targetRect.top
                : targetRect.bottom;

        return { a: origin, b: { x: targetRect.left, y: nearY }, c: { x: targetRect.right, y: nearY } };
    }

    const nearX =
        Math.abs(targetRect.left - origin.x) <= Math.abs(targetRect.right - origin.x)
            ? targetRect.left
            : targetRect.right;

    return { a: origin, b: { x: nearX, y: targetRect.top }, c: { x: nearX, y: targetRect.bottom } };
}
