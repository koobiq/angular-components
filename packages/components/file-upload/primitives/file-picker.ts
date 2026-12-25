import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    Directive,
    type ElementRef,
    inject,
    input,
    model,
    output,
    untracked,
    viewChild
} from '@angular/core';
import { KbqTestId } from '@koobiq/components/core';

/**
 * File upload context.
 */
@Directive({
    selector: '[kbqFileUploadContext]',
    exportAs: 'kbqFileUploadContext'
})
export class KbqFileUploadContext {
    /** id for file input */
    readonly id = input<string | null>(null);

    /** Whether file input selectable or not */
    readonly disabled = model<boolean | null>(null);

    /** Selection mode for file input */
    readonly multiple = input(null, { transform: booleanAttribute });

    /** File type specifiers */
    readonly accept = input<string | null>(null);

    /**
     * Reflects webkitdirectory attribute, which indicates that elements can only select directories instead of files.
     */
    readonly onlyDirectory = input<boolean | null>(null);
}

/**
 * Loader component to trigger Browser API.
 */
@Component({
    selector: '[kbqFileLoader]',
    imports: [KbqTestId],
    template: `
        <ng-content />
        <input
            #input
            tabindex="0"
            type="file"
            kbqTestId="file-upload-input"
            class="cdk-visually-hidden"
            [attr.aria-describedby]="describedBy()"
            [attr.aria-labelledby]="labelledBy()"
            [attr.aria-required]="required() || null"
            [attr.aria-invalid]="invalid() || null"
            [attr.multiple]="innerMultiple() || null"
            [attr.webkitdirectory]="innerOnlyDirectory() || null"
            [accept]="innerAccept()"
            [disabled]="innerDisabled()"
            [id]="innerFor()"
            (change)="fileChange.emit($event)"
        />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-file-loader'
    },
    exportAs: 'kbqFileLoader'
})
export class KbqFileLoader {
    private fileUploadContext = inject(KbqFileUploadContext, { optional: true });

    /** Whether file input selectable or not */
    readonly disabled = input<boolean>(false);

    /** Selection mode for file input */
    readonly multiple = input<boolean | null>(null);

    /** File type specifiers */
    readonly accept = input<string | null>(null);

    /** id for file input  */
    readonly for = input<string | null>(null);

    /**
     * Reflects webkitdirectory attribute,
     * which indicates that elements can only select directories instead of files.
     * See [`HTMLInputElement: webkitdirectory property`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/webkitdirectory).
     */
    readonly onlyDirectory = input<boolean | null>(null);

    /** Ids of the elements describing the file input, written to its `aria-describedby`. */
    readonly describedBy = input<string | null>(null);

    /** Id of the element that names the file input, written to its `aria-labelledby`. */
    readonly labelledBy = input<string | null>(null);

    /** Whether the file input holds a value the form rejects, reported through `aria-invalid`. */
    readonly invalid = input(false, { transform: booleanAttribute });

    /** Whether the file input is required, reported through `aria-required`. Defaults to `false`. */
    readonly required = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** Event fires when file selected in file-picker. */
    readonly fileChange = output<Event>();

    /** Underlying file input element */
    readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

    /** @docs-private */
    protected readonly innerDisabled = computed(() => this.fileUploadContext?.disabled() ?? this.disabled());

    /** @docs-private */
    protected readonly innerMultiple = computed(() => this.fileUploadContext?.multiple() ?? this.multiple());

    /** @docs-private */
    protected readonly innerAccept = computed(() => this.fileUploadContext?.accept() ?? this.accept());

    /** @docs-private */
    protected readonly innerFor = computed(() => this.for() ?? this.fileUploadContext?.id() ?? null);

    /** @docs-private */
    protected readonly innerOnlyDirectory = computed(
        () => this.fileUploadContext?.onlyDirectory() ?? this.onlyDirectory()
    );
}

/**
 * Responsible for list update (add/remove)
 */
@Directive({
    selector: '[kbqFileList]',
    host: {
        class: 'kbq-file-list'
    },
    exportAs: 'kbqFileList'
})
export class KbqFileList<T> {
    /** Current list of items. */
    readonly list = model<T[]>([]);

    /**
     * Emits an event containing a tuple of file and file's index when removed from the file list.
     * Useful when handle removed files, skipping filtering file list.
     */
    readonly itemRemoved = output<[T, number]>();

    /** Emits array of items that were added to the list. */
    readonly itemsAdded = output<T[]>();

    /** Adds a single item to the list and emits event */
    add(item: T): void {
        this.update((current) => [...current, item]);
        this.itemsAdded.emit([item]);
    }

    /** Adds multiple items to the list and emits event */
    addArray(items: T[]): void {
        this.update((current) => [...current, ...items]);
        this.itemsAdded.emit(items);
    }

    /** Replaces the current list with the specified items and emits event. */
    replace(items: T[]): void {
        this.update(() => items);
        this.itemsAdded.emit(items);
    }

    /** Removes the first occurrence of the specified item. Returns removed items and emits event. */
    remove(item: T): T[] {
        // Untracked, as in `removeAt()`: called from a consumer's `effect()`, the list read here would make the effect
        // run again on every change it makes — and remove the next item.
        const index = untracked(this.list).indexOf(item);

        return index === -1 ? [] : this.removeAt(index);
    }

    /**
     * Removes item at specified index. Returns removed items and emits event.
     * An index outside the list removes nothing, emits nothing and leaves the list untouched.
     */
    removeAt(index: number): T[] {
        // `splice` silently does nothing for an index past either end. Without this guard the list
        // was still rewritten with a fresh array — waking every `list()` consumer for a no-op — and
        // `itemRemoved` fired carrying `undefined` in a tuple typed `[T, number]`.
        if (index < 0 || index >= untracked(this.list).length) return [];

        const removed: T[] = [];

        this.update((current) => {
            const copy = [...current];

            removed.push(...copy.splice(index, 1));

            return copy;
        });
        this.itemRemoved.emit([removed[0]!, index]);

        return removed;
    }

    private update(fn: (current: T[]) => T[]): void {
        this.list.update(fn);
    }
}
