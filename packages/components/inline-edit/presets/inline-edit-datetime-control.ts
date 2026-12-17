import {
    ChangeDetectionStrategy,
    Component,
    type ComponentRef,
    createComponent,
    DestroyRef,
    Directive,
    effect,
    EnvironmentInjector,
    inject,
    Injector,
    type OnInit,
    signal,
    type TemplateRef,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { DateAdapter, KbqAbsoluteLongDateTimePipe, KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqDatetime } from '@koobiq/components/datetime';
import {
    KbqInlineEdit,
    KbqInlineEditPlaceholder,
    type KbqInlineEditValue,
    type KbqInlineEditViewContext
} from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Placeholder and empty label the datetime control view template reads. */
class KbqInlineEditDatetimeControlViewState {
    readonly placeholder = signal('');
    readonly empty = signal('');
}

/** Default View Mode of `kbqInlineEditDatetime` on `kbq-datetime`. Not exported: created only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-datetime-control-view',
    imports: [KbqAbsoluteLongDateTimePipe, KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            @if (datetime(value); as shown) {
                <span class="kbq-inline-edit-datetime__text">{{ shown | kbqAbsoluteLongDateTime }}</span>
            } @else {
                <span class="kbq-inline-edit-datetime__text" kbqInlineEditPlaceholder>
                    {{ state.placeholder() || state.empty() }}
                </span>
            }
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditDatetimeControlView<D> {
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter);
    readonly state = inject(KbqInlineEditDatetimeControlViewState);

    readonly view = viewChild.required<TemplateRef<unknown>>('view');

    protected datetime(value: unknown): D | null {
        return this.adapter.isDateInstance(value) && this.adapter.isValid(value as D) ? (value as D) : null;
    }
}

/**
 * Default View Mode for `kbq-datetime` inside `kbq-inline-edit`.
 * The datetime keeps `formControl` / `formControlName`. This directive only registers the view.
 * Needs a date adapter and a `DateFormatter` provider above the control.
 */
@Directive({
    selector: 'kbq-datetime[kbqInlineEditDatetime]',
    hostDirectives: [KbqLocaleOverridesDirective]
})
export class KbqInlineEditDatetimeControl implements OnInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly datetime = inject(KbqDatetime);
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    private readonly state = new KbqInlineEditDatetimeControlViewState();
    private viewRef: ComponentRef<KbqInlineEditDatetimeControlView<unknown>> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditDatetimeControlView, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditDatetimeControlViewState, useValue: this.state }],
                parent: this.injector
            })
        });
        this.destroyRef.onDestroy(() => this.viewRef?.destroy());

        effect(() => {
            this.state.empty.set(this.locale().empty);
            this.state.placeholder.set(this.datetime.placeholder() ?? '');
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control || !this.viewRef) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        this.viewRef.changeDetectorRef.detectChanges();

        const release = this.inlineEdit.registerPreset(
            this.viewRef.instance.view() as TemplateRef<KbqInlineEditViewContext>,
            () => current() as KbqInlineEditValue,
            (value) => control.setValue(value)
        );

        this.destroyRef.onDestroy(release);
    }
}
