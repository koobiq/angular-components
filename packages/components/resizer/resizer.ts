import { coerceCssPixelValue } from '@angular/cdk/coercion';
import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    booleanAttribute,
    computed,
    DestroyRef,
    Directive,
    effect,
    inject,
    input,
    NgZone,
    output,
    Renderer2,
    signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import {
    KBQ_POINTER_INTERACTION,
    KBQ_WINDOW,
    kbqInjectNativeElement,
    type KbqPointerInteractionRef
} from '@koobiq/components/core';

/**
 * Directions for resizing.
 *
 * Horizontal direction (x):
 * - Left: -1
 * - None: 0
 * - Right: 1
 *
 * Vertical direction (y):
 * - Up: -1
 * - None: 0
 * - Down: 1
 */
export type KbqResizerDirection = [x: -1 | 0 | 1, y: -1 | 0 | 1];

/**
 * Event emitted when the size of the resizable element changes.
 */
export type KbqResizerSizeChangeEvent = {
    width: number;
    height: number;
};

/**
 * Directive (container) sets whether the element is resizable.
 *
 * @example
 *
 * ```html
 * <div kbqResizable>
 *     <div [kbqResizer]="[-1, 0]"></div>
 * </div>
 * ```
 */
@Directive({
    selector: '[kbqResizable]',
    host: {
        class: 'kbq-resizable'
    },
    exportAs: 'kbqResizable'
})
export class KbqResizable {
    /**
     * @docs-private
     */
    readonly element = kbqInjectNativeElement();
}

/**
 * Directive which defines element resizing direction.
 */
@Directive({
    selector: '[kbqResizer]',
    host: {
        class: 'kbq-resizer',
        '[style.cursor]': 'resolvedCursor()'
    },
    exportAs: 'kbqResizer'
})
export class KbqResizer {
    private readonly element = kbqInjectNativeElement();
    private readonly resizable = inject(KbqResizable);
    private readonly zone = inject(NgZone);
    private readonly document = inject<Document>(DOCUMENT);
    private readonly destroyRef = inject(DestroyRef);
    private readonly renderer = inject(Renderer2);
    private readonly window = inject(KBQ_WINDOW);
    private readonly interaction = inject(KBQ_POINTER_INTERACTION);

    /**
     * Direction of element resizing.
     */
    readonly direction = input.required<KbqResizerDirection>({ alias: 'kbqResizer' });

    /**
     * Overrides the cursor that is otherwise derived from the resizing direction.
     */
    readonly cursor = input<string | null>(null);

    /**
     * Stops the directive from writing the new size onto the resizable element, leaving the host in
     * control: {@link resizeStart} and {@link sizeChange} still report the size the drag asks for, and the
     * host decides what to apply. Use it when the element's size is owned by a layout the directive must
     * not fight — `KbqSplitter` sizes its panels through a grid template on their common parent.
     *
     * The reported size stays measured from where the drag started rather than from the element, so a host
     * that clamps or ignores a move does not accumulate drift over the rest of the drag.
     */
    readonly disableSizeUpdate = input(false, { transform: booleanAttribute });

    /**
     * Emits the element size when a pointer drag begins, after the directive has committed to the resize.
     */
    readonly resizeStart = output<KbqResizerSizeChangeEvent>();

    /**
     * Emits the new size of the element after resizing.
     */
    readonly sizeChange = output<KbqResizerSizeChangeEvent>();

    private x = 0;
    private y = 0;
    private width = 0;
    private height = 0;
    private readonly gesture = signal<KbqPointerInteractionRef | undefined>(undefined);
    private activePointerId: number | null = null;

    /**
     * @docs-private
     */
    protected readonly resolvedCursor = computed(() => {
        const cursor = this.cursor();

        if (cursor) return cursor;

        const [x, y] = this.direction();

        if (x === 0 && y === 0) return 'default';
        if (!x) return 'ns-resize';
        if (!y) return 'ew-resize';
        if (x * y > 0) return 'nwse-resize';

        return 'nesw-resize';
    });

    constructor() {
        effect(() => {
            this.gesture()?.setCursor(this.resolvedCursor());
        });

        this.destroyRef.onDestroy(() => this.gesture()?.end());

        afterNextRender(() => {
            this.zone.runOutsideAngular(() => {
                fromEvent<PointerEvent>(this.element, 'pointerdown')
                    .pipe(takeUntilDestroyed(this.destroyRef))
                    .subscribe((event) => this.handleElementPointerDown(event));

                fromEvent<PointerEvent>(this.document, 'pointermove')
                    .pipe(takeUntilDestroyed(this.destroyRef))
                    .subscribe((event) => this.handleDocumentPointerMove(event));

                fromEvent<PointerEvent>(this.document, 'pointerup')
                    .pipe(takeUntilDestroyed(this.destroyRef))
                    .subscribe((event) => this.handleDocumentPointerUp(event));
            });
        });
    }

    private handleElementPointerDown(event: PointerEvent): void {
        const [directionX, directionY] = this.direction();

        // A handle with no direction is not resizable.
        if (!directionX && !directionY) return;
        // Start only on the primary left button, and never begin a second drag while one is active.
        if (event.button !== 0 || event.isPrimary === false || this.activePointerId !== null) return;

        const pointerId = this.getPointerId(event);
        const gesture = this.interaction.start({
            target: this.element,
            pointerId,
            cursor: this.resolvedCursor(),
            onEnd: () => {
                this.activePointerId = null;
                this.gesture.set(undefined);
            }
        });

        if (!gesture) return;

        event.preventDefault();
        this.gesture.set(gesture);
        this.activePointerId = pointerId;
        this.x = event.x;
        this.y = event.y;

        const { width, height } = this.getResizableSize();

        this.width = width;
        this.height = height;

        this.resizeStart.emit({ width, height });
    }

    /**
     * Reads the resizable element in whichever box model `style.width`/`style.height` will be
     * interpreted in when `updateSize()` writes them back.
     *
     * `clientWidth`/`clientHeight` are the padding box, so feeding them straight into `style.width`
     * made the element jump on the first pointer-down — outward by its padding under the default
     * `content-box`, inward by its border under a consuming application's `border-box` reset. The
     * directive ships no stylesheet of its own, so it inherits whatever the host sets and has to ask
     * rather than assume. Same branch as `KbqFieldSizingContent.calculateWidth()`.
     */
    private getResizableSize(): { width: number; height: number } {
        const style = this.window.getComputedStyle(this.resizable.element);

        if (style.boxSizing === 'border-box') {
            const { width, height } = this.resizable.element.getBoundingClientRect();

            return { width, height };
        }

        return { width: parseFloat(style.width) || 0, height: parseFloat(style.height) || 0 };
    }

    private handleDocumentPointerMove(event: PointerEvent): void {
        // Ignore moves from any pointer other than the one that started this drag.
        if (!this.isActivePointer(event)) return;
        // The button was released without a pointerup reaching us (e.g. outside the window) — end the drag.
        if (!event.buttons) return this.handleDocumentPointerUp(event);

        this.updateSize(event);
    }

    private handleDocumentPointerUp(event: PointerEvent): void {
        // Only the pointer that owns the drag can end it.
        if (!this.isActivePointer(event)) return;

        this.gesture()?.end();
    }

    private getPointerId(event: PointerEvent): number {
        return event.pointerId ?? 1;
    }

    private isActivePointer(event: PointerEvent): boolean {
        return this.activePointerId !== null && this.activePointerId === this.getPointerId(event);
    }

    private updateSize({ x, y }: PointerEvent): void {
        const [directionX, directionY] = this.direction();
        const width = this.width + directionX * (x - this.x);
        const height = this.height + directionY * (y - this.y);

        if (!this.disableSizeUpdate()) {
            // Write only the axis this handle resizes; the other keeps the element's current size.
            if (directionX) this.renderer.setStyle(this.resizable.element, 'width', coerceCssPixelValue(width));
            if (directionY) this.renderer.setStyle(this.resizable.element, 'height', coerceCssPixelValue(height));
        }

        this.sizeChange.emit({ width, height });
    }
}
