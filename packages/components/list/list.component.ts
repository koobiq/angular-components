import { FocusMonitor } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, ViewEncapsulation } from '@angular/core';

/**
 * A plain, non-selectable list container.
 *
 * Intentionally carries no ARIA role: it is used both as a semantic list (consumers add
 * `role="list"` themselves, as `kbq-file-upload` does) and as a purely visual grouping.
 * For a selectable listbox use `kbq-list-selection` instead.
 */
@Component({
    selector: 'kbq-list',
    template: '<ng-content />',
    styleUrls: ['./list.scss', './list-tokens.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'kbq-list' }
})
export class KbqList {}

/**
 * A single row of a `kbq-list`.
 *
 * Use `<a kbq-list-item>` for navigation links and `<button kbq-list-item>` for interactive actions;
 * plain `<kbq-list-item>` is non-interactive. For a selectable listbox use `kbq-list-option` inside
 * `kbq-list-selection`.
 */
@Component({
    selector: 'kbq-list-item, a[kbq-list-item], button[kbq-list-item]',
    templateUrl: './list-item.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-list-item',
        '(focus)': 'handleFocus()',
        '(blur)': 'handleBlur()'
    },
    preserveWhitespaces: false
})
export class KbqListItem {
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly destroyRef = inject(DestroyRef);

    constructor() {
        void this.focusMonitor.monitor(this.elementRef);
        this.destroyRef.onDestroy(() => this.focusMonitor.stopMonitoring(this.elementRef));
    }

    getHostElement(): HTMLElement {
        return this.elementRef.nativeElement;
    }

    protected handleFocus(): void {
        this.elementRef.nativeElement.classList.add('kbq-focused');
    }

    protected handleBlur(): void {
        this.elementRef.nativeElement.classList.remove('kbq-focused');
    }
}
