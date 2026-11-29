import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import {
    ANIMATION_MODULE_TYPE,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    Directive,
    ElementRef,
    inject,
    Injector,
    type OnDestroy,
    type OnInit,
    type Signal,
    signal,
    TemplateRef,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, take } from 'rxjs';
import {
    KBQ_ANIMATIONS_CONFIG,
    kbqAfterAnimations,
    kbqAnimationsDisabled,
    kbqInjectA11yLocaleConfiguration,
    KbqReadStateDirective
} from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqTitleModule } from '@koobiq/components/title';
import { KBQ_TOAST_STACK, KbqToastData, KbqToastStyle } from './toast.type';

@Directive({
    selector: '[kbq-toast-close-button]',
    host: {
        class: 'kbq-toast__close-button'
    }
})
export class KbqToastCloseButton {}

let id = 0;

/** Glyph rendered by the built-in icon of every style. A style outside the map renders no default icon. */
const defaultIcons: { [style: string]: string | undefined } = {
    [KbqToastStyle.Contrast]: 'kbq-circle-info_16',
    [KbqToastStyle.Success]: 'kbq-circle-check_16',
    [KbqToastStyle.Warning]: 'kbq-triangle-exclamation_16',
    [KbqToastStyle.Error]: 'kbq-triangle-exclamation_16'
};

/** Styles whose message interrupts the user instead of waiting for the next graceful moment. */
const assertiveStyles: string[] = [KbqToastStyle.Warning, KbqToastStyle.Error];

@Component({
    selector: 'kbq-toast',
    imports: [
        NgTemplateOutlet,
        KbqIconModule,
        KbqTitleModule,
        KbqToastCloseButton
    ],
    templateUrl: './toast.component.html',
    styleUrls: ['./toast.component.scss', './toast-tokens.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-toast',
        '[class]': 'styleClass',
        '[class.kbq-toast_dismissible]': 'closeButton',
        // A toast is inserted into an already rendered page, so the toast itself has to be the live region:
        // screen readers announce a node inserted with `role="alert"`/`role="status"`, while an `aria-live`
        // wrapper has to be in the accessibility tree before its content changes.
        '[attr.role]': 'role',
        'aria-atomic': 'true',
        '[class.kbq-toast_leaving]': 'leavingHeight() !== null',
        '[style.--kbq-toast-leaving-height.px]': 'leavingHeight()',
        '[class.kbq-animations-explicitly-disabled]': 'animationsDisabledExplicitly',
        '[class.kbq-animations-disabled]': 'animationsDisabled',
        '(mouseenter)': 'setHovered(true)',
        '(mouseleave)': 'setHovered(false)',
        '(keydown.esc)': 'close()'
    },
    hostDirectives: [KbqReadStateDirective]
})
export class KbqToastComponent implements OnInit, OnDestroy {
    readonly data = inject(KbqToastData);
    private readonly stack = inject(KBQ_TOAST_STACK);
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly injector = inject(Injector);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly readStateDirective = inject(KbqReadStateDirective, { host: true });
    protected readonly a11yLocaleConfiguration = kbqInjectA11yLocaleConfiguration();

    protected readonly animationsDisabledExplicitly =
        inject(KBQ_ANIMATIONS_CONFIG, { optional: true })?.animationsDisabled ||
        inject(ANIMATION_MODULE_TYPE, { optional: true }) === 'NoopAnimations';

    private readonly _hovered = signal(false);
    private readonly _focused = signal(false);

    /** Whether the toast appears and leaves without motion. */
    protected readonly animationsDisabled = kbqAnimationsDisabled();

    /** Height the exit animation collapses from, set once the toast leaves. */
    protected readonly leavingHeight = signal<number | null>(null);

    /** Whether the pointer is over the toast. */
    readonly hovered: Signal<boolean> = this._hovered.asReadonly();

    /** Whether the toast or an element inside it holds the focus. */
    readonly focused: Signal<boolean> = this._focused.asReadonly();
    id = id++;

    /** Context of the templates a consumer passes through `KbqToastData`. */
    readonly $implicit: this = this;

    // The injected data belongs to the caller, so every default lives here instead of being written back into it.
    protected readonly style = this.data.style || KbqToastStyle.Contrast;
    protected readonly styleClass = `kbq-toast_${this.style}`;
    protected readonly role = assertiveStyles.includes(this.style) ? 'alert' : 'status';
    protected readonly closeButton = this.data.closeButton !== undefined ? this.data.closeButton : true;
    protected readonly icon = this.data.icon !== undefined ? this.data.icon : true;
    protected readonly defaultIcon: string | null = defaultIcons[this.style] ?? null;

    // The slot templates are fixed once the toast is created, so they are resolved once instead of on every
    // change detection cycle.
    protected readonly iconTemplate = this.asTemplateRef(this.icon);
    protected readonly titleTemplate = this.asTemplateRef(this.data.title);
    protected readonly captionTemplate = this.asTemplateRef(this.data.caption);
    protected readonly contentTemplate = this.asTemplateRef(this.data.content);
    protected readonly actionsTemplate = this.asTemplateRef(this.data.actions);
    protected readonly closeButtonTemplate = this.asTemplateRef(this.closeButton);

    private alreadyRead = false;

    // TODO: nothing in the library uses it; kept as public API at the DS-2196 review. Document or deprecate it.
    get isFocusedOrHovered(): boolean {
        return this.hovered() || this.focused();
    }

    /** @docs-private */
    ngOnInit(): void {
        // Deferred out of the constructor so that a subclass throwing during field injection never leaves
        // a detached host element registered with `FocusMonitor` or subscribed to `readStateDirective`.
        this.runFocusMonitor(this.destroyRef);

        // `read` is a `BehaviorSubject` re-emitted by every hover long enough to count as read, while a toast
        // is read exactly once.
        this.readStateDirective.read
            .pipe(filter(Boolean), take(1), takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.markAsRead());
    }

    ngOnDestroy() {
        this.stopFocusMonitor();

        this.stack.setHovered(this.id, false);
        this.stack.setFocused(this.id, null);
    }

    close(): void {
        this.markAsRead();
        this.stack.hide(this.id);
    }

    /**
     * Plays the exit animation of a toast taken off the stack, then calls `done`.
     *
     * @docs-private
     */
    leave(done: () => void): void {
        const element = this.elementRef.nativeElement;
        const destroyRef = this.injector.get(DestroyRef);

        // Resolve `auto` to the measured height before the leaving class transitions the stack item to zero.
        const height = element.offsetHeight;

        element.style.setProperty('--kbq-toast-leaving-height', `${height}px`);

        void element.offsetHeight;
        this.leavingHeight.set(height);

        // Raising the stack without `moveBefore()` takes it out of the DOM, which cancels the exit animation and
        // starts it over: the one that runs then is waited for as well.
        const afterExit = (awaited: Animation[]): void => {
            const running = (element.getAnimations?.() ?? []).filter(
                (animation) =>
                    animation.playState === 'running' &&
                    !awaited.includes(animation) &&
                    animation.effect?.getComputedTiming().endTime !== Infinity
            );

            if (!running.length) return done();

            void Promise.allSettled(running.map(({ finished }) => finished)).then(() => {
                if (!destroyRef.destroyed) afterExit(running);
            });
        };

        kbqAfterAnimations(
            () => element,
            () => afterExit([]),
            this.injector
        );
    }

    /** @docs-private */
    protected setHovered(hovered: boolean): void {
        this._hovered.set(hovered);
        this.stack.setHovered(this.id, hovered);
    }

    private markAsRead(): void {
        if (this.alreadyRead) {
            return;
        }

        this.alreadyRead = true;
        this.stack.read.next(this.data);
    }

    private asTemplateRef(value: unknown): TemplateRef<{ $implicit: KbqToastComponent }> | null {
        return value instanceof TemplateRef ? value : null;
    }

    private runFocusMonitor(destroyRef: DestroyRef) {
        this.focusMonitor
            .monitor(this.elementRef.nativeElement, true)
            .pipe(takeUntilDestroyed(destroyRef))
            .subscribe((origin: FocusOrigin) => {
                this._focused.set(!!origin);
                this.stack.setFocused(this.id, origin);
            });
    }

    private stopFocusMonitor() {
        this.focusMonitor.stopMonitoring(this.elementRef.nativeElement);
    }
}
