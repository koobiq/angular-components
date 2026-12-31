import {
    ChangeDetectionStrategy,
    Component,
    Directive,
    effect,
    inject,
    type OnInit,
    signal,
    type TemplateRef,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { DateAdapter, KbqAbsoluteLongDatePipe } from '@koobiq/components/core';
import { KbqDatepickerInput } from '@koobiq/components/datepicker';
import { KbqInlineEditPlaceholder } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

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
    providers: [{ provide: KbqInlineEditViewStateToken, useClass: KbqInlineEditViewState }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditDateView<D> {
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter);
    readonly state = inject(KbqInlineEditViewStateToken);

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
    selector: 'input[kbqInlineEditDate]',
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditDateView }]
})
export class KbqInlineEditDate extends KbqInlineEditPresetDirective implements OnInit {
    private readonly dateInput = inject(KbqDatepickerInput, { optional: true, self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });

    constructor() {
        super();

        // `placeholderInput` is only the attribute the consumer set. The format mask stays on the editor.
        effect(() => {
            this.state.placeholder.set(this.dateInput?.placeholderInput() ?? '');
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));

        this.registerView({
            read: () => current(),
            write: (value) => control.setValue(value)
        });
    }
}
