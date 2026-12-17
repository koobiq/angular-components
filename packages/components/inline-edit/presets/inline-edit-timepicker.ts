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
import { DateAdapter, KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqTimepicker } from '@koobiq/components/timepicker';
import {
    KbqInlineEdit,
    KbqInlineEditPlaceholder,
    type KbqInlineEditValue,
    type KbqInlineEditViewContext
} from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Placeholder and empty label the timepicker view template reads. */
class KbqInlineEditTimepickerViewState {
    readonly placeholder = signal('');
    readonly empty = signal('');
}

/** Default View Mode of `kbqInlineEditTimepicker`. Not a preset: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-timepicker-view',
    imports: [KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            @if (time(value); as shown) {
                <span class="kbq-inline-edit-timepicker__text">{{ formatTime(shown) }}</span>
            } @else {
                <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
            }
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTimepickerView<D> {
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter);
    private readonly timepicker = inject(KbqTimepicker<D>);
    readonly state = inject(KbqInlineEditTimepickerViewState);

    readonly view = viewChild.required<TemplateRef<unknown>>('view');

    protected time(value: unknown): D | null {
        return this.adapter.isDateInstance(value) && this.adapter.isValid(value as D) ? (value as D) : null;
    }

    /** Same string as the timepicker input (`dateAdapter.format` + active `format`). */
    protected formatTime(value: D): string {
        return this.adapter.format(value, this.timepicker.format());
    }
}

/**
 * Default View Mode for a timepicker input inside `kbq-inline-edit`.
 * The input keeps `formControlName` and `kbqTimepicker`. This directive only registers the view.
 */
@Directive({
    selector: 'input[kbqTimepicker][kbqInlineEditTimepicker]'
})
export class KbqInlineEditTimepicker implements OnInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly timepicker = inject(KbqTimepicker, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    private readonly state = new KbqInlineEditTimepickerViewState();
    private viewRef: ComponentRef<KbqInlineEditTimepickerView<unknown>> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditTimepickerView, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditTimepickerViewState, useValue: this.state }],
                parent: this.injector
            })
        });
        this.destroyRef.onDestroy(() => this.viewRef?.destroy());

        // `placeholderInput` is only the attribute the consumer set. The format mask stays on the editor.
        effect(() => {
            this.state.empty.set(this.locale().empty);
            this.state.placeholder.set(this.timepicker.placeholderInput() ?? '');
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
