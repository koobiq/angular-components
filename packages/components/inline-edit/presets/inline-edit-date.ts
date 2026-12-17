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
import { DateAdapter, KbqAbsoluteLongDatePipe, KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqDatepickerInput } from '@koobiq/components/datepicker';
import { KbqInlineEdit, KbqInlineEditPlaceholder, type KbqInlineEditViewContext } from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Placeholder and empty label the date view template reads. */
class KbqInlineEditDateViewState {
    readonly placeholder = signal('');
    readonly empty = signal('');
}

/** Default View Mode of `kbqInlineEditDate`. Not a preset: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-date-view',
    imports: [KbqAbsoluteLongDatePipe, KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            <span class="kbq-inline-edit-date__text">
                @if (date(value); as shown) {
                    {{ shown | kbqAbsoluteLongDate }}
                } @else {
                    <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
                }
            </span>
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditDateView<D> {
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter);
    readonly state = inject(KbqInlineEditDateViewState);

    readonly view = viewChild.required<TemplateRef<unknown>>('view');

    protected date(value: unknown): D | null {
        return this.adapter.isDateInstance(value) && this.adapter.isValid(value as D) ? (value as D) : null;
    }
}

/**
 * Default View Mode for a datepicker input inside `kbq-inline-edit`.
 * The input keeps `formControlName` and `[kbqDatepicker]`. This directive only registers the view.
 * Needs a date adapter and a `DateFormatter` provider above the input.
 */
@Directive({
    selector: 'input[kbqInlineEditDate]'
})
export class KbqInlineEditDate implements OnInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly dateInput = inject(KbqDatepickerInput, { optional: true, self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    private readonly state = new KbqInlineEditDateViewState();
    private viewRef: ComponentRef<KbqInlineEditDateView<unknown>> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditDateView, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditDateViewState, useValue: this.state }],
                parent: this.injector
            })
        });
        this.destroyRef.onDestroy(() => this.viewRef?.destroy());

        // `placeholderInput` is only the attribute the consumer set. The format mask stays on the editor.
        effect(() => {
            this.state.empty.set(this.locale().empty);
            this.state.placeholder.set(this.dateInput?.placeholderInput() ?? '');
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
            () => current(),
            (value) => control.setValue(value)
        );

        this.destroyRef.onDestroy(release);
    }
}
