import { FocusMonitor } from '@angular/cdk/a11y';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    ElementRef,
    HostAttributeToken,
    inject,
    input,
    NgZone,
    Renderer2,
    ViewEncapsulation
} from '@angular/core';
import { supportsNativeDisabled } from '@koobiq/components/core';

const ACTIVATION_KEYS = ['Enter', ' '];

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
        '[class.kbq-disabled]': 'disabled()',
        '[attr.disabled]': 'nativeDisabledAttribute()',
        '[attr.aria-disabled]': 'ariaDisabledAttribute()',
        '[attr.tabindex]': 'hostTabIndex()',
        '(focus)': 'handleFocus()',
        '(blur)': 'handleBlur()'
    },
    preserveWhitespaces: false
})
export class KbqListItem {
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly destroyRef = inject(DestroyRef);
    private readonly ngZone = inject(NgZone);
    private readonly renderer = inject(Renderer2);
    private readonly declaredTabIndex = inject(new HostAttributeToken('tabindex'), { optional: true });

    /** Whether the list item is disabled. Defaults to `false`. */
    readonly disabled = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    private readonly hostSupportsNativeDisabled = supportsNativeDisabled(this.elementRef.nativeElement);

    /** @docs-private */
    protected readonly nativeDisabledAttribute = computed(() =>
        this.disabled() && this.hostSupportsNativeDisabled ? true : null
    );

    /** @docs-private */
    protected readonly ariaDisabledAttribute = computed(() =>
        this.disabled() && !this.hostSupportsNativeDisabled ? true : null
    );

    /** @docs-private */
    protected readonly hostTabIndex = computed(() =>
        this.disabled() && !this.hostSupportsNativeDisabled ? -1 : this.declaredTabIndex
    );

    constructor() {
        void this.focusMonitor.monitor(this.elementRef);
        this.destroyRef.onDestroy(() => this.focusMonitor.stopMonitoring(this.elementRef));
        this.blockActivationWhileDisabled();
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

    private blockActivationWhileDisabled(): void {
        const stopWhileDisabled = (event: Event) => {
            if (!this.disabled()) return;

            if (event instanceof KeyboardEvent && !ACTIVATION_KEYS.includes(event.key)) return;

            event.preventDefault();
            event.stopImmediatePropagation();
        };

        const unlisten = this.ngZone.runOutsideAngular(() =>
            ['click', 'keydown'].map((name) =>
                this.renderer.listen(this.elementRef.nativeElement, name, stopWhileDisabled, { capture: true })
            )
        );

        this.destroyRef.onDestroy(() => unlisten.forEach((remove) => remove()));
    }
}
