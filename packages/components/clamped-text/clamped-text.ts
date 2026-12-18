import { _IdGenerator } from '@angular/cdk/a11y';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import { Platform } from '@angular/cdk/platform';
import {
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    ElementRef,
    inject,
    input,
    model,
    numberAttribute,
    type OnChanges,
    type Signal,
    signal,
    type SimpleChanges,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounce, timer } from 'rxjs';
import { KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqIcon } from '@koobiq/components/icon';
import { KbqLink, KbqLinkPrefix } from '@koobiq/components/link';
import { KbqClampedListTrigger } from './clamped-list';
import { kbqInjectCollapseAnimation } from './collapse-animation';
import {
    type KbqClamped,
    KbqClampedRoot,
    kbqClampedTextDefaultMaxRows,
    kbqInjectClampedTextLocaleConfiguration
} from './constants';

/**
 * Clamps projected text to `rows` lines and offers a disclosure control that reveals the rest.
 * The control only appears once a measurement has shown the content does not fit.
 */
@Component({
    selector: 'kbq-clamped-text',
    imports: [
        KbqIcon,
        KbqLink,
        KbqLinkPrefix,
        KbqClampedListTrigger
    ],
    template: `
        <div
            #textContainer
            class="kbq-clamped-text__content"
            [id]="contentId"
            [style.--kbq-clamped-text-line-clamp]="rows()"
            [class.kbq-clamped-text__content_collapsed]="collapsedState()"
        >
            <span #text>
                <ng-content />
            </span>
        </div>

        @if (hasToggle()) {
            <span class="kbq-clamped-text__toggle" kbqLink size="normal" kbqClampedListTrigger>
                @let config = localeConfiguration();

                <i kbqLinkPrefix [kbq-icon]="collapsedState() ? 'kbq-chevron-down_16' : 'kbq-chevron-up_16'"></i>
                {{ collapsedState() ? config.openText : config.closeText }}
            </span>
        }
    `,
    styleUrl: './clamped-text.scss',
    providers: [
        { provide: KbqClampedRoot, useExisting: KbqClampedText }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-clamped-text'
    },
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }
    ],
    exportAs: 'kbqClampedText'
})
export class KbqClampedText implements KbqClamped, AfterViewInit, OnChanges {
    /** Id of the clamped region, published by the toggle as its `aria-controls`. */
    readonly contentId = inject(_IdGenerator).getId('kbq-clamped-text-content-');

    /**
     * Max rows before text is clamped. Defaults to `kbqClampedTextDefaultMaxRows`.
     */
    readonly rows = input(kbqClampedTextDefaultMaxRows, { transform: numberAttribute });

    /**
     * Collapsed state: `true` = collapsed, `false` = expanded, `undefined` = auto.
     * Writable half of the `[(isCollapsed)]` two-way binding — written when the user operates the
     * toggle, never by the component's own measurement.
     */
    readonly isCollapsed = model<boolean | undefined>(undefined);

    /**
     * Debounce time on resize observer when recalculating toggle and text visibility. Defaults to `0`.
     */
    readonly debounceTime = input(0, { transform: numberAttribute });

    /**
     * Whether collapsing scrolls the component back into view. Defaults to `true`.
     */
    readonly scrollOnCollapse = input(true, { transform: booleanAttribute });

    /**
     * Duration of the expand and collapse animation in milliseconds.
     * Only state changes made through the disclosure toggle animate: programmatic writes of
     * `isCollapsed` and re-measurements switch instantly. Defaults to `100`.
     */
    readonly duration = input<number, number | string | null | undefined>(100, { transform: numberAttribute });

    /** @docs-private */
    protected readonly text = viewChild.required<ElementRef<HTMLSpanElement>>('text');

    /** @docs-private */
    protected readonly textContainer = viewChild.required<ElementRef<HTMLDivElement>>('textContainer');

    private readonly hasToggleState = signal(false);
    /** Whether the content overflows `rows` lines by enough to be worth a toggle. */
    readonly hasToggle: Signal<boolean> = this.hasToggleState.asReadonly();

    private readonly destroyRef = inject(DestroyRef);
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly resizeObserver = inject(SharedResizeObserver);
    private readonly platform = inject(Platform);
    private readonly animateCollapse = kbqInjectCollapseAnimation();

    /**
     * Clamped text locale configuration.
     *
     * @docs-private
     */
    readonly localeConfiguration = kbqInjectClampedTextLocaleConfiguration();

    private durationWasSupplied = false;

    /** Whether the content has been measured at least once. */
    private readonly measured = signal(false);

    /**
     * Rendered collapsed state, which drives the css class and the toggle's `aria-expanded`.
     *
     * Before the first measurement nothing is known about the content, so the requested state is
     * applied as-is: the server and the first paint clamp the text rather than flashing all of it.
     *
     * @docs-private
     */
    protected readonly collapsedState = computed(() => {
        const collapsed = this.isCollapsed() ?? true;

        return this.measured() ? this.hasToggle() && collapsed : collapsed;
    });

    /** @docs-private */
    ngOnChanges(changes: SimpleChanges): void {
        if (changes['duration']) this.durationWasSupplied = true;
    }

    ngAfterViewInit(): void {
        if (!this.platform.isBrowser) return;

        const textContainer = this.textContainer().nativeElement;

        this.resizeObserver
            .observe(textContainer)
            // `debounce` re-reads the input on every delivery, so a later `[debounceTime]` applies.
            .pipe(
                debounce(() => timer(this.debounceTime())),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => this.updateToggleVisibilityState());
    }

    /** Flips the collapsed state. Stops event propagation. */
    toggle(event: Event): void {
        event.stopPropagation();

        // Untracked: called from a consumer's `effect()`, the collapsed state read here would make the effect toggle
        // again on every change it makes.
        untracked(() => {
            const duration = this.durationWasSupplied ? this.duration() : undefined;
            const settled = this.animateCollapse(this.textContainer().nativeElement, duration, () =>
                this.isCollapsed.update((state) => !(state ?? true))
            );

            if (this.scrollOnCollapse() && this.collapsedState()) {
                void settled.then(() =>
                    this.elementRef.nativeElement.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                );
            }
        });
    }

    private updateToggleVisibilityState(): void {
        this.hasToggleState.set(this.getRowsCount() > this.rows() + 1);
        this.measured.set(true);
    }

    private getRowsCount(): number {
        const rects = Array.from(this.text().nativeElement.getClientRects());

        return [...new Set(rects.map(({ top }) => top))].length;
    }
}
